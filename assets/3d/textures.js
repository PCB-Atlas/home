// Layer textures for the 3D board, drawn at load from the board data. No image files.
import * as THREE from 'three';
import { BOARD } from './layout.js';

const TEX_W = 2048;
const TEX_H = Math.round(TEX_W * BOARD.h / BOARD.w); // 1195, board aspect 960:560
const SX = TEX_W / BOARD.w;

function canvas() {
  const c = document.createElement('canvas');
  c.width = TEX_W; c.height = TEX_H;
  return c;
}
function finish(c, renderer) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = renderer ? renderer.capabilities.getMaxAnisotropy() : 4;
  return t;
}
// Board drawing coordinates -> texture pixels (board area only, 20..980 x 20..580).
function toTex(ctx) {
  ctx.setTransform(SX, 0, 0, SX, -BOARD.x0 * SX, -BOARD.y0 * SX);
}

// Top solder mask: the bare SVG board (pads, silkscreen, vias) rasterised.
export function maskTexture(svgString, renderer) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const c = canvas(), ctx = c.getContext('2d');
      toTex(ctx);
      ctx.drawImage(img, 0, 0, 1000, 600);
      resolve(finish(c, renderer));
    };
    img.onerror = reject;
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgString);
  });
}

// Copper traces on a transparent layer. layers: [{ paths: string[], width: number }]
export function copperTexture(layers, chamfer, renderer) {
  const c = canvas(), ctx = c.getContext('2d');
  // faint copper sheen so the layer reads as a sheet when exploded
  ctx.fillStyle = 'rgba(201,138,74,0.16)';
  ctx.fillRect(0, 0, c.width, c.height);
  toTex(ctx);
  ctx.strokeStyle = '#d08f4e';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  layers.forEach(({ paths, width, radius }) => {
    ctx.lineWidth = width;
    paths.forEach(d => ctx.stroke(new Path2D(chamfer(d, radius))));
  });
  return finish(c, renderer);
}

// FR4 core: tan laminate with a faint glass-weave.
export function coreTexture(renderer) {
  const c = canvas(), ctx = c.getContext('2d');
  ctx.fillStyle = '#c9b27a';
  ctx.fillRect(0, 0, TEX_W, TEX_H);
  ctx.globalAlpha = 0.07;
  ctx.fillStyle = '#6b5426';
  for (let x = 0; x < TEX_W; x += 12) ctx.fillRect(x, 0, 5, TEX_H);
  for (let y = 0; y < TEX_H; y += 12) ctx.fillRect(0, y, TEX_W, 5);
  return finish(c, renderer);
}

// Soft contact shadow for under the board.
export function shadowTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  // Circular here; the plane it sits on stretches it to the board's shape.
  const g = ctx.createRadialGradient(128, 128, 8, 128, 128, 128);
  g.addColorStop(0, 'rgba(10,30,20,0.38)');
  g.addColorStop(1, 'rgba(10,30,20,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}
