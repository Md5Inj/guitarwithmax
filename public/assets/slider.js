// Hero photo slider: one text, photos cross-fade every 5 s.
(function () {
  var root = document.querySelector("[data-slider]");
  if (!root) return;
  var slides = root.querySelectorAll(".slide");
  var dots = root.querySelectorAll(".slider-dots button");
  if (slides.length < 2) return;
  var i = 0, timer = null;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function show(n) {
    i = (n + slides.length) % slides.length;
    slides.forEach(function (s, k) { s.classList.toggle("is-active", k === i); });
    dots.forEach(function (d, k) {
      d.classList.toggle("is-active", k === i);
      if (k === i) d.setAttribute("aria-current", "true"); else d.removeAttribute("aria-current");
    });
  }
  function start() { if (!reduce && !timer) timer = setInterval(function () { show(i + 1); }, 5000); }
  function stop() { clearInterval(timer); timer = null; }

  dots.forEach(function (d, k) { d.addEventListener("click", function () { stop(); show(k); start(); }); });
  root.addEventListener("mouseenter", stop);
  root.addEventListener("mouseleave", start);
  document.addEventListener("visibilitychange", function () { document.hidden ? stop() : start(); });
  start();
})();
