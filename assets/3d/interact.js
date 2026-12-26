// Hover and tap labels plus family highlighting for the 3D board.
import * as THREE from 'three';

const LIFT = 3;
const HIGHLIGHT_MS = 2600;

export function setupInteraction({ data, stage, canvas, camera, partsGroup, state, requestRender }) {
  const tip = document.getElementById('tip');
  const root = document.documentElement;
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const groups = partsGroup.children;

  // Per part: local bounding box, cloned materials (so dimming is per part), lazy outline.
  groups.forEach(g => {
    g.updateWorldMatrix(true, true);
    const box = new THREE.Box3().setFromObject(g).applyMatrix4(g.matrixWorld.clone().invert());
    g.userData.box = box;
    g.traverse(o => {
      if (o.isMesh) {
        o.material = o.material.clone();
        o.userData.base = o.material.color.clone();
      }
    });
  });

  function famColor(fam) {
    return new THREE.Color(getComputedStyle(root).getPropertyValue('--f-' + fam).trim() || '#ffffff');
  }
  function outline(g, on) {
    if (on && !g.userData.outline) {
      const b = g.userData.box, size = new THREE.Vector3(), c = new THREE.Vector3();
      b.getSize(size); b.getCenter(c);
      const geo = new THREE.EdgesGeometry(new THREE.BoxGeometry(size.x + 6, size.y + 4, size.z + 6));
      const line = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: famColor(g.userData.fam), depthTest: false, transparent: true }));
      line.position.copy(c);
      line.renderOrder = 10;
      g.add(line);
      g.userData.outline = line;
    }
    if (g.userData.outline) g.userData.outline.visible = on;
  }
  const bg = () => new THREE.Color(getComputedStyle(document.body).backgroundColor);
  function dim(g, on) {
    const toward = bg();
    g.traverse(o => {
      if (o.isMesh && o.userData.base) {
        o.material.color.copy(o.userData.base);
        if (on) o.material.color.lerp(toward, 0.62);
      }
    });
  }
  function clearAll() {
    groups.forEach(g => { outline(g, false); dim(g, false); g.position.y = 0; });
  }

  let hovered = null, pinned = false, famTimer = null;

  function placeTip(g, instant) {
    const b = g.userData.box;
    const top = new THREE.Vector3((b.min.x + b.max.x) / 2, b.max.y + LIFT, (b.min.z + b.max.z) / 2);
    g.localToWorld(top);
    top.project(camera);
    const cr = canvas.getBoundingClientRect(), sr = stage.getBoundingClientRect();
    let x = (top.x + 1) / 2 * cr.width + cr.left - sr.left;
    const y = (1 - top.y) / 2 * cr.height + cr.top - sr.top;
    const tw = tip.offsetWidth || 260, th = tip.offsetHeight || 120, W = stage.offsetWidth;
    x = Math.max(tw / 2 + 10, Math.min(W - tw / 2 - 10, x));
    const below = y - th - 18 < 6;
    if (instant) tip.classList.add('instant');
    tip.classList.toggle('below', below);
    tip.style.left = x + 'px';
    tip.style.top = (below ? y + 24 : y) + 'px';
    if (instant) { void tip.offsetWidth; tip.classList.remove('instant'); }
  }
  function show(g) {
    if (hovered && hovered !== g) { outline(hovered, false); hovered.position.y = 0; }
    clearTimeout(famTimer);
    clearAll();
    hovered = g;
    g.position.y = LIFT;
    outline(g, true);
    const wasHidden = !tip.classList.contains('show');
    tip.innerHTML = data.tipHTML(g.userData.i);
    tip.hidden = false;
    placeTip(g, wasHidden);
    requestAnimationFrame(() => tip.classList.add('show'));
    canvas.style.cursor = 'pointer';
    requestRender();
  }
  function hide() {
    tip.classList.remove('show');
    if (hovered) { outline(hovered, false); hovered.position.y = 0; }
    hovered = null; pinned = false;
    canvas.style.cursor = '';
    requestRender();
  }
  function pick(e) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    const hit = raycaster.intersectObjects(groups, true).find(h => h.object.isMesh);
    let o = hit && hit.object;
    while (o && o.parent !== partsGroup) o = o.parent;
    return o || null;
  }

  // Keep the label on its part while the camera moves.
  state.onRender.push(() => { if (hovered && tip.classList.contains('show')) placeTip(hovered, true); });

  let down = null, dragging = false;
  canvas.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY }; dragging = false; });
  canvas.addEventListener('pointermove', e => {
    if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5) dragging = true;
    if (e.pointerType !== 'mouse' || pinned || (down && dragging)) return;
    const g = pick(e);
    if (g && g !== hovered) show(g);
    else if (!g && hovered) hide();
  });
  canvas.addEventListener('pointerup', () => { down = null; });
  canvas.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && !pinned) hide(); });
  canvas.addEventListener('click', e => {
    e.stopPropagation();              // keep the SVG board's document handler from hiding it
    if (dragging) { dragging = false; return; }
    const g = pick(e);
    if (!g || (g === hovered && pinned)) { hide(); return; }
    pinned = true;
    show(g);
  });
  document.addEventListener('click', e => { if (!canvas.contains(e.target) && hovered) hide(); });

  // Keyboard: focus the board, then arrow keys step through parts in table order.
  canvas.tabIndex = 0;
  canvas.setAttribute('role', 'application');
  canvas.setAttribute('aria-label', '3D circuit board. Use the arrow keys to step through its parts.');
  canvas.addEventListener('keydown', e => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft' && e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    const step = (e.key === 'ArrowRight' || e.key === 'ArrowDown') ? 1 : -1;
    const i = hovered ? hovered.userData.i : (step > 0 ? -1 : 0);
    pinned = true;
    show(groups[(i + step + groups.length) % groups.length]);
  });
  canvas.addEventListener('blur', () => { if (hovered) hide(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') hide(); });

  function markFamily(fam) {
    groups.forEach(g => {
      const on = g.userData.fam === fam;
      outline(g, on);
      dim(g, !on);
    });
    requestRender();
  }

  // Same names and behaviour as the SVG board's API, used by the color key and family tiles.
  Object.assign(window.PCBBoard, {
    previewFamily(fam) {
      if (pinned) return;
      tip.classList.remove('show');
      hovered = null;
      clearTimeout(famTimer);
      clearAll();
      if (fam) markFamily(fam);
      requestRender();
    },
    highlightFamily(fam) {
      hide();
      clearTimeout(famTimer);
      clearAll();
      markFamily(fam);
      famTimer = setTimeout(() => { clearAll(); requestRender(); }, HIGHLIGHT_MS);
    }
  });
}
