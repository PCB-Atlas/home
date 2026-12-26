// 3D component builders. Each part is a Group centred on its footprint,
// sitting on the board surface (y = 0), +y up. Board drawing x -> scene x, drawing y -> scene z.
import * as THREE from 'three';
import { toWorld, partHeight } from './layout.js';

const std = (color, roughness, metalness = 0, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });

export const MATERIALS = {
  plastic: std(0x1d1f22, 0.55),
  plasticSoft: std(0x2a2c2e, 0.75),
  metal: std(0xd4d8dc, 0.28, 1),
  tin: std(0xc9ced3, 0.38, 1),
  gold: std(0xe0bd6c, 0.3, 1),
  ceramic: std(0xb4875a, 0.6),
  white: std(0xeceee9, 0.5),
  red: std(0xc4322f, 0.5),
  blue: std(0x2c6db0, 0.5),
  yellow: std(0xd6c14b, 0.55),
  band: std(0x1b2442, 0.5),
  grey: std(0xa9b0b6, 0.5)
};
const M = MATERIALS;

const boxGeo = new THREE.BoxGeometry(1, 1, 1);
const cylGeo = new THREE.CylinderGeometry(1, 1, 1, 40);

// Box with its base at y0.
function box(g, sx, sy, sz, mat, x = 0, y0 = 0, z = 0) {
  const m = new THREE.Mesh(boxGeo, mat);
  m.scale.set(sx, sy, sz);
  m.position.set(x, y0 + sy / 2, z);
  g.add(m);
  return m;
}
function cyl(g, r, h, mat, x = 0, y0 = 0, z = 0) {
  const m = new THREE.Mesh(cylGeo, mat);
  m.scale.set(r, h, r);
  m.position.set(x, y0 + h / 2, z);
  g.add(m);
  return m;
}
// Gull-wing pins along one side. axis 'x' => pins spread along x, leaving the body in +/-z.
function pins(g, n, span, along, len, side, offset, mat) {
  const step = n > 1 ? span / (n - 1) : 0;
  for (let i = 0; i < n; i++) {
    const p = -span / 2 + i * step;
    if (along === 'x') {
      box(g, 2.6, 1.6, len, mat, p, 0, side * offset);
    } else {
      box(g, len, 1.6, 2.6, mat, side * offset, 0, p);
    }
  }
}

const build = {
  chip(g, w, d, H, o) {
    const horiz = w >= d, cap = (horiz ? w : d) * 0.22;
    const body = o.body ? M.ceramic : M.plastic;
    if (horiz) {
      box(g, w - cap * 2, H * 0.92, d * 0.96, body);
      box(g, cap, H, d, M.tin, -w / 2 + cap / 2);
      box(g, cap, H, d, M.tin, w / 2 - cap / 2);
    } else {
      box(g, w * 0.96, H * 0.92, d - cap * 2, body);
      box(g, w, H, cap, M.tin, 0, 0, -d / 2 + cap / 2);
      box(g, w, H, cap, M.tin, 0, 0, d / 2 - cap / 2);
    }
  },
  led(g, w, d, H, o) {
    box(g, w, H, d, M.white);
    box(g, w * 0.5, H + 0.4, d * 0.78, std(o.color || 0x41d37a, 0.25, 0, { emissive: o.color || 0x41d37a, emissiveIntensity: 0.25 }));
  },
  fuse(g, w, d, H) {
    const cap = w * 0.2;
    box(g, w - cap * 2, H * 0.92, d * 0.96, M.yellow);
    box(g, cap, H, d, M.tin, -w / 2 + cap / 2);
    box(g, cap, H, d, M.tin, w / 2 - cap / 2);
  },
  qfp(g, w, d, H, o) {
    const L = 12, body = w - 2 * L, n = o.pins || 16, span = body - 14;
    box(g, body, H, body, M.plastic, 0, 0.8);
    pins(g, n, span, 'x', L, -1, body / 2 + L / 2 - 1, M.metal);
    pins(g, n, span, 'x', L, 1, body / 2 + L / 2 - 1, M.metal);
    pins(g, n, span, 'z', L, -1, body / 2 + L / 2 - 1, M.metal);
    pins(g, n, span, 'z', L, 1, body / 2 + L / 2 - 1, M.metal);
    cyl(g, 4, 0.4, M.plasticSoft, -body / 2 + 12, H + 0.6, -body / 2 + 12);
  },
  soic(g, w, d, H, o) {
    const L = 10, depth = d - 2 * L;
    box(g, w, H, depth, M.plastic, 0, 0.8);
    pins(g, o.pins || 4, w - 18, 'x', L, -1, depth / 2 + L / 2 - 1, M.metal);
    pins(g, o.pins || 4, w - 18, 'x', L, 1, depth / 2 + L / 2 - 1, M.metal);
  },
  sot223(g, w, d, H) {
    box(g, w, H, d * 0.56, M.plastic, 0, 0.6, d * 0.02);
    box(g, w * 0.6, 1.6, d * 0.26, M.tin, 0, 0, -d / 2 + d * 0.13);
    [-0.29, 0, 0.29].forEach(k => box(g, w * 0.1, 1.6, d * 0.24, M.tin, k * w, 0, d / 2 - d * 0.12));
  },
  sot23(g, w, d, H) {
    box(g, w, H, d * 0.56, M.plastic, 0, 0.6);
    box(g, w * 0.16, 1.4, d * 0.25, M.tin, 0, 0, -d / 2 + d * 0.125);
    box(g, w * 0.16, 1.4, d * 0.25, M.tin, -w * 0.3, 0, d / 2 - d * 0.125);
    box(g, w * 0.16, 1.4, d * 0.25, M.tin, w * 0.3, 0, d / 2 - d * 0.125);
  },
  dpak(g, w, d, H) {
    box(g, w * 0.84, 2, d * 0.32, M.tin, 0, 0, -d / 2 + d * 0.16);
    box(g, w, H, d * 0.58, M.plastic, 0, 0.6, d * 0.03);
    box(g, w * 0.14, 1.6, d * 0.22, M.tin, -w * 0.27, 0, d / 2 - d * 0.11);
    box(g, w * 0.14, 1.6, d * 0.22, M.tin, w * 0.27, 0, d / 2 - d * 0.11);
  },
  elcap(g, w, d, H) {
    const r = w * 0.47;
    box(g, w * 1.02, 4, w * 1.02, M.plastic);
    cyl(g, r, H - 4, M.tin, 0, 4);
    // polarity band: a dark sector on the top, and a dark stripe down the side
    const sector = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.99, r * 0.99, 0.6, 32, 1, false, Math.PI * 0.62, Math.PI * 0.76), M.band);
    sector.position.y = H + 0.1;
    g.add(sector);
    const stripe = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.005, r * 1.005, H - 6, 32, 1, true, Math.PI * 0.62, Math.PI * 0.76), M.band);
    stripe.position.y = 4 + (H - 6) / 2;
    g.add(stripe);
    const k = r * 0.36;
    box(g, k * 2, 0.5, 2, M.grey, r * 0.18, H, 0);
    box(g, 2, 0.5, k * 2, M.grey, r * 0.18, H, 0);
  },
  inductor(g, w, d, H) {
    box(g, w, H, w, M.plasticSoft);
    cyl(g, w * 0.34, 0.6, M.plastic, 0, H);
    box(g, 6, 3, w * 0.6, M.tin, -w / 2 - 1, 0);
    box(g, 6, 3, w * 0.6, M.tin, w / 2 + 1, 0);
  },
  crystal(g, w, d, H) {
    box(g, w + 4, 2, d - 4, M.plastic);
    box(g, w - 6, H - 2, d, M.metal, 0, 2);
  },
  usbc(g, w, d, H) {
    box(g, w, H, d, M.metal);
    box(g, 2, H * 0.5, d * 0.56, M.plastic, -w / 2 - 0.5, H * 0.25);
    box(g, 2.5, H * 0.16, d * 0.32, M.tin, -w / 2 - 0.2, H * 0.42);
  },
  header(g, w, d, H, o) {
    const cols = o.cols || 10, rows = o.rows || 2, px = w / cols, pz = d / rows;
    box(g, w, 10, d, M.plastic);
    for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
      box(g, 5.2, H, 5.2, M.gold, -w / 2 + px * (c + 0.5), -6, -d / 2 + pz * (r + 0.5));
    }
  },
  terminal(g, w, d, H, o) {
    const n = o.n || 3, step = d / n;
    box(g, w, H, d, M.blue);
    for (let i = 0; i < n; i++) {
      const z = -d / 2 + step * (i + 0.5);
      cyl(g, step * 0.24, 2, M.metal, -w * 0.14, H - 1, z);
      box(g, step * 0.36, 0.8, 3, M.plasticSoft, -w * 0.14, H + 0.9, z);
      box(g, 3, H * 0.4, step * 0.5, M.plastic, w / 2 + 0.6, H * 0.25, z);
    }
  },
  tactile(g, w, d, H) {
    box(g, w, H * 0.42, w, M.metal);
    cyl(g, w * 0.3, H, M.plastic);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => box(g, 6, 2, 6, M.tin, sx * (w / 2 + 2), 0, sz * (w / 2 - 8)));
  },
  dip(g, w, d, H, o) {
    const n = o.n || 4, step = w / n;
    box(g, w, H, d, M.red);
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + step * (i + 0.5);
      box(g, step * 0.5, 0.6, d * 0.6, M.white, x, H);
      box(g, step * 0.4, 3, d * 0.22, M.white, x, H, (i % 2 ? -1 : 1) * d * 0.14);
    }
  },
  sma(g, w, d, H) {
    box(g, 8, 2, d * 0.6, M.tin, -w / 2 - 1);
    box(g, 8, 2, d * 0.6, M.tin, w / 2 + 1);
    box(g, w, H, d, M.plastic);
    box(g, w * 0.1, H + 0.2, d + 0.2, M.grey, w * 0.29);
  }
};

export function buildPart(part, index) {
  const g = new THREE.Group();
  const [x, y, w, d] = part.b;
  const H = partHeight(part.type);
  (build[part.type] || build.chip)(g, w, d, H, part.o || {});
  const c = toWorld(x + w / 2, y + d / 2);
  g.position.set(c.x, 0, c.z);
  g.userData = { i: index, fam: part.fam, ref: part.ref };
  return g;
}
