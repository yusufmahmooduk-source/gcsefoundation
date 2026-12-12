(function () {
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- header shadow, scroll progress bar, active nav link ---------- */
  var header = document.querySelector('header');
  var bar = document.createElement('div');
  bar.className = 'progress';
  bar.setAttribute('aria-hidden', 'true');
  document.body.appendChild(bar);

  var navLinks = Array.prototype.slice.call(document.querySelectorAll('nav a[href^="#"]:not(.btn)'));
  var sections = navLinks.map(function (a) { return document.querySelector(a.getAttribute('href')); });

  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      var y = window.scrollY;
      if (header) header.classList.toggle('scrolled', y > 8);
      var max = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(y / max, 1) : 0) + ')';
      var current = -1;
      sections.forEach(function (s, i) { if (s && s.getBoundingClientRect().top < window.innerHeight * 0.4) current = i; });
      navLinks.forEach(function (a, i) { a.classList.toggle('active', i === current); });
      ticking = false;
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- scroll reveal with a small stagger inside groups ---------- */
  function mark(selector, extra) {
    document.querySelectorAll(selector).forEach(function (el) {
      el.classList.add('reveal');
      if (extra) el.classList.add(extra);
    });
  }
  mark('main section:not(.hero) h2');
  mark('main section:not(.hero) .lead');
  mark('main section:not(.hero) .kicker');
  mark('.mc ul, .mc .small');
  mark('.formcard', 'reveal-right');
  mark('.pricecard', 'reveal-right');
  mark('.photo', 'reveal-left');
  mark('.cta');
  // groups: each child waits a little longer than the one before
  document.querySelectorAll('.grid, .faq').forEach(function (group) {
    var kids = group.querySelectorAll('.fact, .card, details');
    kids.forEach(function (el, i) {
      el.classList.add('reveal');
      el.style.setProperty('--d', (i * 0.09) + 's');
    });
  });

  function countUp(el) {
    var target = parseInt(el.getAttribute('data-to'), 10);
    if (reduceMotion || !target) { el.textContent = target; return; }
    var start = null, dur = 900 + Math.min(target, 300) * 2;
    function step(t) {
      if (!start) start = t;
      var p = Math.min((t - start) / dur, 1);
      el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  document.querySelectorAll('.fact b').forEach(function (b) {
    b.setAttribute('data-to', b.textContent.trim());
  });

  var revealed = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reduceMotion) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('in');
        var n = e.target.querySelector && e.target.querySelector('b[data-to]');
        if (n) countUp(n);
        io.unobserve(e.target);
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
    revealed.forEach(function (el) { io.observe(el); });
  } else {
    revealed.forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------- sign-up form ---------- */
  var form = document.getElementById('signup');
  if (!form) return;
  var err = document.getElementById('err');
  var done = document.getElementById('done');
  var btn = document.getElementById('submit');
  var label = btn.textContent;

  function showError(msg) {
    err.hidden = true;
    void err.offsetWidth; // restart the shake animation each time
    err.textContent = msg;
    err.hidden = false;
  }
  function setBusy(busy) {
    btn.disabled = busy;
    if (busy) {
      btn.textContent = '';
      var s = document.createElement('span');
      s.className = 'spin';
      s.setAttribute('aria-hidden', 'true');
      btn.appendChild(s);
      btn.appendChild(document.createTextNode('Saving...'));
    } else {
      btn.textContent = label;
    }
  }
  function showDone() {
    var swap = function () {
      form.hidden = true;
      done.hidden = false;
      done.focus();
    };
    if (reduceMotion) return swap();
    form.classList.add('leaving');
    setTimeout(swap, 280);
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    err.hidden = true;
    var name = document.getElementById('name').value.trim();
    var email = document.getElementById('email').value.trim();
    var year = document.getElementById('year').value;
    var consent = document.getElementById('consent').checked;

    if (!name) return showError("Please put the student's first name.");
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(email)) return showError("That email doesn't look right. Please check it.");
    if (!year) return showError('Please pick a school year.');
    if (!consent) return showError('A parent needs to be happy with this. Please tick the box.');

    setBusy(true);
    fetch('/api/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: name, email: email, year: year, consent: consent,
        website: document.getElementById('website').value
      })
    })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, body: j }; }); })
      .then(function (res) {
        setBusy(false);
        if (res.ok && res.body.ok) showDone();
        else showError(res.body.error || 'Something went wrong. Please try again.');
      })
      .catch(function () {
        setBusy(false);
        showError("Couldn't connect. Check your internet and try again.");
      });
  });
})();
