// View controls for the 3D board: assembled/exploded, layer spacing, zoom, reset, intro.

const ease = t => 1 - Math.pow(1 - t, 3);

export function setupControls({ host, state, setExplode, camera, controls, resetView, requestRender, defaultT, reduceMotion }) {
  const bar = document.getElementById('b3-controls');
  const slider = document.getElementById('b3-spacing');
  const viewBtns = bar.querySelectorAll('[data-view]');
  let anim = 0;

  function tweenT(to, ms) {
    cancelAnimationFrame(anim);
    if (reduceMotion || ms <= 0) { setExplode(to); return; }
    const from = state.t, start = performance.now();
    const step = now => {
      const k = Math.min(1, (now - start) / ms);
      setExplode(from + (to - from) * ease(k));
      if (k < 1) anim = requestAnimationFrame(step);
    };
    anim = requestAnimationFrame(step);
  }
  function setView(view) {
    viewBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.view === view)));
    tweenT(view === 'assembled' ? 0 : slider.value / 100, 600);
  }

  viewBtns.forEach(b => b.addEventListener('click', () => setView(b.dataset.view)));
  slider.addEventListener('input', () => {
    viewBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.view === 'exploded')));
    cancelAnimationFrame(anim);
    setExplode(slider.value / 100);
  });

  // Zoom by buttons only; the wheel always scrolls the page.
  const baseDistance = camera.position.distanceTo(controls.target);
  function zoom(factor) {
    const off = camera.position.clone().sub(controls.target);
    const d = Math.min(baseDistance * 1.6, Math.max(baseDistance * 0.6, off.length() * factor));
    camera.position.copy(controls.target).add(off.setLength(d));
    controls.update();
    requestRender();
  }
  bar.querySelector('[data-zoom="out"]').addEventListener('click', () => zoom(1.18));
  bar.querySelector('[data-zoom="in"]').addEventListener('click', () => zoom(0.85));
  bar.querySelector('[data-zoom="reset"]').addEventListener('click', () => {
    resetView();
    slider.value = Math.round(defaultT * 100);
    setView('exploded');
  });

  // Intro: the first time the board is seen, it eases from assembled to exploded.
  slider.value = Math.round(defaultT * 100);
  if (reduceMotion) { setExplode(defaultT); return; }
  setExplode(0);
  const io = new IntersectionObserver(es => {
    if (!es[0].isIntersecting) return;
    io.disconnect();
    setTimeout(() => tweenT(defaultT, 1000), 250);
  }, { threshold: 0.35 });
  io.observe(host);
}
