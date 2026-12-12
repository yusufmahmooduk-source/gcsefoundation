// Runs before the page paints so animated elements start hidden (no flash).
// Without JavaScript nothing is hidden, so the page still works.
document.documentElement.classList.add('js');
