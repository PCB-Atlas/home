(function () {
  "use strict";
  var root = document.documentElement;
  root.classList.add("js");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Smooth scrolling */
  var lenis = null;
  if (!reduce && window.Lenis) {
    lenis = new window.Lenis({ duration: 1.15, easing: function (t) { return 1 - Math.pow(1 - t, 4); }, smoothWheel: true });
    (function raf(t) { lenis.raf(t); requestAnimationFrame(raf); })(performance.now());
  }
  function scrollToEl(el) {
    if (!el) return;
    if (lenis) lenis.scrollTo(el, { offset: -72 });
    else el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  }
  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    a.addEventListener("click", function (e) {
      var id = a.getAttribute("href");
      var el = id === "#top" ? document.body : document.querySelector(id);
      if (!el) return;
      e.preventDefault();
      if (id === "#top") { lenis ? lenis.scrollTo(0) : window.scrollTo({ top: 0, behavior: "smooth" }); }
      else scrollToEl(el);
    });
  });

  /* Nav border once scrolled */
  var nav = document.getElementById("nav");
  function onScroll() {
    var y = window.scrollY;
    nav.classList.toggle("scrolled", y > 8);
    stageScale();
  }

  /* Board card grows to full size as it scrolls into place */
  var stage = document.getElementById("stage");
  function stageScale() {
    if (reduce || !stage) return;
    var r = stage.getBoundingClientRect(), vh = window.innerHeight;
    var p = Math.min(1, Math.max(0, (vh - r.top) / (vh * .55)));
    var s = .94 + .06 * p;
    stage.style.transform = s >= .9995 ? "none" : "scale(" + s.toFixed(4) + ")";
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", stageScale);

  /* Family tiles */
  var grid = document.getElementById("fam-grid");
  if (grid && window.PCBBoard) {
    window.PCBBoard.FAMILIES.forEach(function (f, i) {
      var n = window.PCBBoard.count(f.key);
      var li = document.createElement("li");
      li.className = "reveal";
      li.style.setProperty("--d", String(i % 5));
      li.innerHTML =
        '<button type="button" class="fam-item" style="--c:var(--f-' + f.key + ')" aria-label="' + f.name + ', show on board">' +
        '<span class="fam-sw"></span><span class="fam-name">' + f.name + '</span><span class="fam-inc">' + f.inc + "</span>" +
        '<span class="fam-count">' + n + (n === 1 ? " part" : " parts") + " on the board above</span></button>";
      li.querySelector("button").addEventListener("click", function () {
        scrollToEl(stage);
        setTimeout(function () { window.PCBBoard.highlightFamily(f.key); }, lenis ? 650 : 50);
      });
      grid.appendChild(li);
    });
  }

  /* Reveal on scroll */
  var items = document.querySelectorAll(".reveal");
  if (reduce || !("IntersectionObserver" in window)) {
    items.forEach(function (el) { el.classList.add("in"); });
  } else {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -8% 0px", threshold: .08 });
    items.forEach(function (el) { io.observe(el); });
  }

  onScroll();
})();
