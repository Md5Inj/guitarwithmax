// Hero photo slider: native swipe on touch, drag with a mouse, auto-advance every 5 s.
// On desktop the photos cross-fade, on phones they slide.
(function () {
  var root = document.querySelector("[data-slider]");
  if (!root) return;
  var track = root.querySelector(".slider-track");
  var dots = root.querySelectorAll(".slider-dots button");
  var count = dots.length;
  if (count < 2) return;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var timer = null, settle = null, touched = false;

  // Copies of the edge photos on both sides make the strip endless: 5 | 1 2 3 4 5 | 1
  function copyOf(slide) {
    var copy = slide.cloneNode(true), img = copy.querySelector("img");
    img.alt = "";
    img.loading = "lazy";
    img.removeAttribute("fetchpriority");
    copy.setAttribute("aria-hidden", "true");
    return copy;
  }
  var head = copyOf(track.lastElementChild), tail = copyOf(track.firstElementChild);
  track.insertBefore(head, track.firstElementChild);
  track.appendChild(tail);

  function width() { return track.clientWidth; }
  function index() { return Math.round(track.scrollLeft / width()); }
  function go(n, instant) { track.scrollTo({ left: n * width(), behavior: instant || reduce ? "instant" : "smooth" }); }
  function mark(n) {
    var current = n === undefined ? (index() - 1 + count) % count : n;
    dots.forEach(function (d, k) {
      if (k === current) d.setAttribute("aria-current", "true"); else d.removeAttribute("aria-current");
    });
  }
  // From a copy, jump without animation to the same real photo.
  function loop() {
    if (index() === 0) go(count, true);
    else if (index() > count) go(1, true);
  }
  var desktop = window.matchMedia("(min-width: 900px)"), fading = null;
  function endFade() {
    if (!fading) return;
    var f = fading;
    fading = null;
    clearTimeout(f.timer);
    go(f.to, true);
    f.photo.remove();
  }
  function change(n) {
    endFade();
    if (!desktop.matches || reduce) return go(n);
    if (n > count) n = 1;
    if (n === index()) return;
    var photo = copyOf(track.children[n]);
    photo.classList.add("slider-fade");
    track.after(photo);
    photo.offsetWidth;
    photo.style.opacity = 1;
    fading = { photo: photo, to: n, timer: setTimeout(endFade, 900) };
    mark(n - 1);
  }
  function start() { if (!reduce && !touched && !timer) timer = setInterval(function () { change(index() + 1); }, 5000); }
  function stop() { clearInterval(timer); timer = null; }
  function take() { touched = true; stop(); }

  track.addEventListener("scroll", function () {
    mark();
    clearTimeout(settle);
    settle = setTimeout(function () { if (!drag) loop(); }, 120);
  }, { passive: true });
  track.addEventListener("touchstart", function () { take(); endFade(); loop(); }, { passive: true });
  dots.forEach(function (d, k) { d.addEventListener("click", function () { take(); change(k + 1); }); });

  var drag = null;
  track.addEventListener("pointerdown", function (e) {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    take();
    endFade();
    loop();
    drag = { x: e.clientX, left: track.scrollLeft, from: index() };
    track.setPointerCapture(e.pointerId);
    track.setAttribute("data-dragging", "");
  });
  track.addEventListener("pointermove", function (e) {
    if (drag) track.scrollLeft = drag.left - (e.clientX - drag.x);
  });
  function drop(e) {
    if (!drag) return;
    var dx = e.clientX - drag.x;
    var to = Math.abs(dx) > 50 ? drag.from + (dx < 0 ? 1 : -1) : drag.from;
    drag = null;
    go(to);
    setTimeout(function () { if (!drag) track.removeAttribute("data-dragging"); }, 600);
  }
  track.addEventListener("pointerup", drop);
  track.addEventListener("pointercancel", drop);

  // Load the other photos in advance, otherwise the first swipe shows an empty frame.
  window.addEventListener("load", function () {
    track.querySelectorAll("img").forEach(function (img) { img.loading = "eager"; });
  });
  root.addEventListener("mouseenter", stop);
  root.addEventListener("mouseleave", start);
  document.addEventListener("visibilitychange", function () { document.hidden ? stop() : start(); });
  var last = width();
  new ResizeObserver(function () {
    if (width() === last) return;
    var n = Math.round(track.scrollLeft / last);
    last = width();
    go(n, true);
  }).observe(track);
  go(1, true);
  start();
})();
