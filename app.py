"""MathMind website: serves the sales page and saves masterclass sign-ups.

Storage: Postgres when DATABASE_URL is set (Railway), otherwise a local SQLite
file for testing. Sign-ups can be downloaded as CSV from /admin/signups.csv,
which only exists once ADMIN_PASSWORD is set.
"""
import csv
import hmac
import io
import os
import re
import sqlite3
import threading
import time
from collections import defaultdict, deque
from pathlib import Path

from flask import Flask, Response, abort, jsonify, redirect, request, send_from_directory
from werkzeug.middleware.proxy_fix import ProxyFix

BASE = Path(__file__).resolve().parent
STATIC = BASE / "static"

app = Flask(__name__, static_folder=None)
app.config["MAX_CONTENT_LENGTH"] = 4 * 1024  # sign-ups are tiny; refuse anything big
app.wsgi_app = ProxyFix(app.wsgi_app, x_for=1, x_proto=1)  # Railway sits in front

DATABASE_URL = os.environ.get("DATABASE_URL", "")
YEARS = {"Year 9", "Year 10", "Year 11"}
TIERS = {"Foundation", "Higher", "Not sure yet"}
NAME_RE = re.compile(r"^[A-Za-zÀ-ÖØ-öø-ÿ' -]{1,40}$")
EMAIL_RE = re.compile(r"^[^@\s]{1,64}@[^@\s]+\.[^@\s]{2,}$")

# ---------- storage ----------

def _pg():
    import psycopg
    return psycopg.connect(DATABASE_URL, autocommit=True)


def _sqlite():
    return sqlite3.connect(BASE / "local-signups.db")


def init_db():
    sql = """CREATE TABLE IF NOT EXISTS signups (
        id {pk},
        student_name TEXT NOT NULL,
        parent_email TEXT NOT NULL UNIQUE,
        school_year TEXT NOT NULL,
        consent BOOLEAN NOT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    )"""
    if DATABASE_URL:
        with _pg() as c:
            c.execute(sql.format(pk="SERIAL PRIMARY KEY"))
            c.execute("ALTER TABLE signups ADD COLUMN IF NOT EXISTS tier TEXT")
    else:
        with _sqlite() as c:
            c.execute(sql.format(pk="INTEGER PRIMARY KEY AUTOINCREMENT"))
            cols = [r[1] for r in c.execute("PRAGMA table_info(signups)")]
            if "tier" not in cols:
                c.execute("ALTER TABLE signups ADD COLUMN tier TEXT")


def save_signup(name, email, year, tier):
    """Insert, or refresh the details if this email already signed up."""
    if DATABASE_URL:
        with _pg() as c:
            c.execute(
                """INSERT INTO signups (student_name, parent_email, school_year, tier, consent)
                   VALUES (%s, %s, %s, %s, TRUE)
                   ON CONFLICT (parent_email) DO UPDATE
                   SET student_name = EXCLUDED.student_name, school_year = EXCLUDED.school_year,
                       tier = EXCLUDED.tier""",
                (name, email, year, tier),
            )
    else:
        with _sqlite() as c:
            c.execute(
                """INSERT INTO signups (student_name, parent_email, school_year, tier, consent)
                   VALUES (?, ?, ?, ?, 1)
                   ON CONFLICT(parent_email) DO UPDATE
                   SET student_name = excluded.student_name, school_year = excluded.school_year,
                       tier = excluded.tier""",
                (name, email, year, tier),
            )


def all_signups():
    q = "SELECT created_at, student_name, parent_email, school_year, tier FROM signups ORDER BY created_at"
    if DATABASE_URL:
        with _pg() as c:
            return c.execute(q).fetchall()
    with _sqlite() as c:
        return c.execute(q).fetchall()


# ---------- rate limiting (per IP, in memory; one replica is enough here) ----------

_hits = defaultdict(deque)
_lock = threading.Lock()
LIMIT, WINDOW = 5, 3600  # 5 sign-ups per IP per hour


def rate_limited(ip):
    now = time.time()
    with _lock:
        q = _hits[ip]
        while q and now - q[0] > WINDOW:
            q.popleft()
        if len(q) >= LIMIT:
            return True
        q.append(now)
        if len(_hits) > 10000:  # stop the table growing forever
            _hits.clear()
        return False


# ---------- security headers ----------

@app.after_request
def headers(resp):
    resp.headers["Content-Security-Policy"] = (
        "default-src 'self'; style-src 'self' https://fonts.googleapis.com; "
        "font-src https://fonts.gstatic.com; img-src 'self' data:; script-src 'self'; "
        "connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'"
    )
    resp.headers["X-Content-Type-Options"] = "nosniff"
    resp.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    resp.headers["X-Frame-Options"] = "DENY"
    if request.headers.get("X-Forwarded-Proto") == "https":
        resp.headers["Strict-Transport-Security"] = "max-age=31536000"
    return resp


# ---------- pages ----------

@app.get("/")
def home():
    return send_from_directory(STATIC, "index.html")


@app.get("/grade-check")
def grade_check():
    return send_from_directory(STATIC, "grade-check.html")


@app.get("/privacy")
def privacy():
    return send_from_directory(STATIC, "privacy.html")


# Booklet files were moved into tier folders. Keep old links working.
OLD_BOOKLET_PATHS = {
    "booklets/MathMind-Free-Sample-Topic.pdf": "booklets/foundation/MathMind-Foundation-Free-Sample-Topic.pdf",
    "booklets/sample-page.webp": "booklets/foundation/F01-sample-page-place-value.webp",
}


@app.get("/static/<path:name>")
def static_files(name):
    if name in OLD_BOOKLET_PATHS:
        return redirect("/static/" + OLD_BOOKLET_PATHS[name], code=301)
    return send_from_directory(STATIC, name)


@app.get("/health")
def health():
    return {"ok": True}


# ---------- sign-up API ----------

@app.post("/api/signup")
def signup():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify(error="Something went wrong. Please try again."), 400

    # Honeypot: real people never fill this hidden field. Pretend it worked.
    if str(data.get("website", "")).strip():
        return jsonify(ok=True)

    if rate_limited(request.remote_addr or "unknown"):
        return jsonify(error="Too many tries. Please wait a bit and try again."), 429

    name = str(data.get("name", "")).strip()
    email = str(data.get("email", "")).strip().lower()
    year = str(data.get("year", "")).strip()
    # Older cached copies of the page don't send a tier, so treat missing as "Not sure yet".
    tier = str(data.get("tier", "") or "Not sure yet").strip()
    consent = data.get("consent") is True

    if not NAME_RE.match(name):
        return jsonify(error="Please put the student's first name (letters only)."), 400
    if len(email) > 254 or not EMAIL_RE.match(email):
        return jsonify(error="That email doesn't look right. Please check it."), 400
    if year not in YEARS:
        return jsonify(error="Please pick a school year."), 400
    if tier not in TIERS:
        return jsonify(error="Please pick Foundation, Higher or Not sure yet."), 400
    if not consent:
        return jsonify(error="A parent needs to be happy with this. Please tick the box."), 400

    try:
        save_signup(name, email, year, tier)
    except Exception:
        app.logger.exception("signup save failed")
        return jsonify(error="Sorry, that didn't save. Please try again in a minute."), 500
    return jsonify(ok=True)


# ---------- admin export ----------

def _safe(v):
    """Stop spreadsheet formula injection when the CSV is opened in Excel."""
    s = str(v)
    return "'" + s if s[:1] in ("=", "+", "-", "@", "\t", "\r") else s


@app.get("/admin/signups.csv")
def export():
    password = os.environ.get("ADMIN_PASSWORD", "")
    if len(password) < 12:
        abort(404)  # export is switched off until a strong password is set
    auth = request.authorization
    if not auth or not hmac.compare_digest((auth.password or "").encode(), password.encode()):
        return Response("Login needed", 401, {"WWW-Authenticate": 'Basic realm="MathMind admin"'})
    out = io.StringIO()
    w = csv.writer(out)
    w.writerow(["Signed up", "Student first name", "Parent email", "School year", "Tier"])
    for row in all_signups():
        w.writerow([_safe("" if x is None else x) for x in row])
    return Response(out.getvalue(), mimetype="text/csv",
                    headers={"Content-Disposition": "attachment; filename=signups.csv",
                             "Cache-Control": "no-store"})


init_db()

if __name__ == "__main__":
    app.run(port=int(os.environ.get("PORT", 5000)))
