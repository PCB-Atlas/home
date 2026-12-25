(function () {
  "use strict";
  var root = document.documentElement;
  root.classList.add("js");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* In-page links: native smooth scroll, offset for the sticky nav */
  function scrollToEl(el) {
    if (!el) return;
    var y = el.getBoundingClientRect().top + window.scrollY - 72;
    window.scrollTo({ top: Math.max(0, y), behavior: reduce ? "auto" : "smooth" });
  }
  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    a.addEventListener("click", function (e) {
      var id = a.getAttribute("href");
      var el = id === "#top" ? document.body : document.querySelector(id);
      if (!el) return;
      e.preventDefault();
      scrollToEl(el);
    });
  });

  /* Nav border once scrolled */
  var nav = document.getElementById("nav");
  var stage = document.getElementById("stage");
  function onScroll() { nav.classList.toggle("scrolled", window.scrollY > 8); }
  window.addEventListener("scroll", onScroll, { passive: true });

  /* Colour key under the board */
  var legend = document.getElementById("legend");
  if (legend && window.PCBBoard) {
    window.PCBBoard.FAMILIES.forEach(function (f) {
      var li = document.createElement("li");
      li.innerHTML = '<button type="button" style="--c:var(--f-' + f.key + ')" aria-pressed="false"><i></i>' + f.name + "</button>";
      var b = li.querySelector("button");
      b.addEventListener("mouseenter", function () { window.PCBBoard.previewFamily(f.key); });
      b.addEventListener("mouseleave", function () { window.PCBBoard.previewFamily(null); });
      b.addEventListener("focus", function () { window.PCBBoard.previewFamily(f.key); });
      b.addEventListener("blur", function () { window.PCBBoard.previewFamily(null); });
      b.addEventListener("click", function (e) { e.stopPropagation(); window.PCBBoard.highlightFamily(f.key); });
      legend.appendChild(li);
    });
  }

  /* Family catalogue */
  var grid = document.getElementById("fam-grid");
  if (grid && window.PCBBoard) {
    window.PCBBoard.FAMILIES.forEach(function (f, i) {
      var n = window.PCBBoard.count(f.key);
      var li = document.createElement("li");
      li.className = "fam-cell reveal";
      li.style.setProperty("--d", String(i % 5));
      li.innerHTML =
        '<button type="button" class="fam-item" title="' + f.inc + '" style="--c:var(--f-' + f.key + ')" aria-label="' + f.name + ": " + f.inc + ', show on board">' +
        '<span class="fam-sw" aria-hidden="true"></span>' +
        '<span class="fam-body"><span class="fam-name">' + f.name + '</span>' +
        '<span class="fam-inc">' + f.inc + "</span></span>" +
        '<span class="fam-count">' + n + "</span></button>";
      li.querySelector("button").addEventListener("click", function () {
        scrollToEl(stage);
        setTimeout(function () { window.PCBBoard.highlightFamily(f.key); }, reduce ? 0 : 500);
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
