// SmartPOS docs: mobile menu toggle and "On this page" highlighting.
(function () {
  'use strict';

  var side = document.querySelector('.docs-side');
  var btn = document.querySelector('.docs-menu-btn');
  if (side && btn) {
    btn.addEventListener('click', function () {
      var open = side.classList.toggle('open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  var links = document.querySelectorAll('.docs-toc a');
  if (!links.length || !('IntersectionObserver' in window)) return;
  var map = {};
  links.forEach(function (a) {
    map[a.getAttribute('href').slice(1)] = a;
  });
  var current = null;
  var io = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        if (current) current.classList.remove('active');
        current = map[e.target.id];
        if (current) current.classList.add('active');
      });
    },
    { rootMargin: '-80px 0px -70% 0px' }
  );
  Object.keys(map).forEach(function (id) {
    var el = document.getElementById(id);
    if (el) io.observe(el);
  });
})();
