(function () {
  var bar = document.querySelector('[data-ap-filters]');
  if (!bar) return;
  var tiles = document.querySelectorAll('[data-cat]');
  var count = document.querySelector('[data-ap-count]');
  bar.hidden = false;
  bar.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-filter]');
    if (!b) return;
    var f = b.getAttribute('data-filter'), n = 0;
    bar.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
    tiles.forEach(function (t) {
      var show = f === 'all' || t.getAttribute('data-cat') === f;
      t.hidden = !show; if (show) n++;
    });
    if (count) count.textContent = n + (n === 1 ? ' app' : ' apps');
  });
})();
