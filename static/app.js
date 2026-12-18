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
  mark('main section:not(.hero-scene) h2');
  mark('main section:not(.hero-scene) .lead');
  mark('main section:not(.hero-scene) .kicker');
  mark('.mc ul, .mc .small');
  mark('.formcard', 'reveal-right');
  mark('.pricecard', 'reveal-right');
  mark('.photo', 'reveal-left');
  mark('.sample');
  mark('.cta');
  // groups: each child waits a little longer than the one before
  document.querySelectorAll('.grid, .faq, .bookgrid').forEach(function (group) {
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

  /* ---------- hero: scroll to fix the mistakes ----------
     Turns the scroll position into --p (0 = all wrong, 1 = all fixed).
     The CSS does the drawing; this only measures and sets one number. */
  var scene = document.querySelector('.hero-scene');
  var stage = scene && scene.querySelector('.hero-stage');
  if (stage) {
    var heroContent = stage.querySelector('.hero');
    var fixes = Array.prototype.slice.call(stage.querySelectorAll('.clean .frag'));
    var pinQuery = window.matchMedia('(min-width: 900px) and (min-height: 640px)');
    var hh = 0, heroTicking = false;

    var layoutHero = function () {
      hh = header ? header.offsetHeight : 0;
      scene.style.setProperty('--hh', hh + 'px');
      scene.classList.toggle('pin', !reduceMotion && pinQuery.matches);
      // if the hero is too tall to hold still on this screen, let it scroll normally
      if (scene.classList.contains('pin') && heroContent.offsetHeight > stage.clientHeight) {
        scene.classList.remove('pin');
      }
      // where each answer's tick sits, as a share of the width (the line reaches it at that --p)
      var w = stage.clientWidth || 1;
      fixes.forEach(function (f) { f._at = (f.offsetLeft + f.offsetWidth) / w; });
      updateHero();
    };

    var updateHero = function () {
      heroTicking = false;
      if (reduceMotion) { fixes.forEach(function (f) { f.classList.add('done'); }); return; }
      var r = scene.getBoundingClientRect();
      var pinned = scene.classList.contains('pin');
      // pinned: finish the fix a little before the hero lets go, so the clean page rests for a moment
      var distance = pinned ? (scene.offsetHeight - stage.offsetHeight) * 0.85 : scene.offsetHeight * 0.6;
      var p = distance > 0 ? (hh - r.top) / distance : 1;
      p = Math.max(0, Math.min(1, p));
      stage.style.setProperty('--p', p.toFixed(4));
      stage.classList.toggle('wiping', p > 0.002 && p < 0.998);
      fixes.forEach(function (f) { f.classList.toggle('done', p >= f._at); });
    };

    window.addEventListener('scroll', function () {
      if (heroTicking) return;
      heroTicking = true;
      requestAnimationFrame(updateHero);
    }, { passive: true });
    window.addEventListener('resize', layoutHero);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(layoutHero);
    layoutHero();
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
    var tier = document.getElementById('tier').value;
    var consent = document.getElementById('consent').checked;

    if (!name) return showError("Please put the student's first name.");
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(email)) return showError("That email doesn't look right. Please check it.");
    if (!year) return showError('Please pick a school year.');
    if (!tier) return showError('Please pick a tier. Choose Not sure yet if you don\'t know.');
    if (!consent) return showError('A parent needs to be happy with this. Please tick the box.');

    setBusy(true);
    fetch('/api/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: name, email: email, year: year, tier: tier, consent: consent,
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
