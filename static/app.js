(function () {
  var form = document.getElementById('signup');
  if (!form) return;
  var err = document.getElementById('err');
  var done = document.getElementById('done');
  var btn = document.getElementById('submit');

  function showError(msg) {
    err.textContent = msg;
    err.hidden = false;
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

    btn.disabled = true;
    btn.textContent = 'Saving...';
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
        if (res.ok && res.body.ok) {
          form.hidden = true;
          done.hidden = false;
          done.focus();
        } else {
          showError(res.body.error || 'Something went wrong. Please try again.');
        }
      })
      .catch(function () { showError("Couldn't connect. Check your internet and try again."); })
      .then(function () { btn.disabled = false; btn.textContent = 'Save my free place'; });
  });
})();
