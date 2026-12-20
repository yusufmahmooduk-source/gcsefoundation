# MathMind: GCSE Foundation maths site

Sales page with a free masterclass sign-up form. Sign-ups are saved to Postgres.

- `app.py`: Flask server (pages, `/api/signup`, `/admin/signups.csv`, `/health`)
- `static/grade-check.*`: the 10-question "what grade am I?" check at `/grade-check`
- `static/`: the page, privacy notice, styles and form script
- `static/booklets/foundation/`: Foundation tier booklet covers, named F01 to F10
  (for example `F03-fractions-percentages-and-money.webp`), plus the free sample topic
- Higher tier booklets (H1 to H10) aren't written yet. Their covers on the page are drawn
  in code. When they're ready, put them in `static/booklets/higher/` named H01 to H10.
- Hosted on Railway. `DATABASE_URL` comes from the Railway Postgres service.

## Download sign-ups
Set `ADMIN_PASSWORD` (12+ characters) on the Railway `web` service, then open
`/admin/signups.csv`. Any username works; the password is the one you set.
Without that variable the download page doesn't exist.

## Run locally
```
pip install -r requirements.txt
python app.py
```
Without `DATABASE_URL` it saves to a local `local-signups.db` file instead.
