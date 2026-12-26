// Pure layout math for the 3D board. No three.js import, so Node can test it.

export const BOARD = { w: 960, h: 560, x0: 20, y0: 20 };

// Bottom to top.
export const LAYERS = ['bottomMask', 'bottomCopper', 'core', 'topCopper', 'topMask'];

export const THICKNESS = { bottomMask: 1, bottomCopper: 0.6, core: 12, topCopper: 0.6, topMask: 1 };

export const MAX_GAP = 60;

// t: 0 = assembled, 1 = fully exploded. Each entry's y is the layer's bottom face.
export function layerStack(t) {
  const gap = MAX_GAP * Math.min(1, Math.max(0, t));
  let y = 0;
  const out = LAYERS.map((name, i) => {
    const entry = { name, y };
    y += THICKNESS[name] + (i < LAYERS.length - 1 ? gap : 0);
    return entry;
  });
  const mid = y / 2;
  out.forEach(l => { l.y -= mid; });
  return out;
}

// Board drawing coordinates (1000 x 600 viewBox) to scene x/z, board centred.
export function toWorld(px, py) {
  return { x: px - 500, z: py - 300 };
}

const HEIGHTS = {
  chip: 6, qfp: 10, soic: 9, sot223: 10, sot23: 6, dpak: 12, elcap: 46, inductor: 22,
  crystal: 12, usbc: 22, header: 60, terminal: 70, tactile: 26, dip: 16, led: 5, sma: 9, fuse: 7
};

export function partHeight(type) {
  return HEIGHTS[type] || 6;
}
