import assert from 'assert';
import * as L from '../assets/3d/layout.js';

let n = 0;
function test(name, fn) { fn(); n++; }
const close = (a, b) => Math.abs(a - b) < 1e-9;

test('assembled layers touch, in order', () => {
  const s = L.layerStack(0);
  assert.deepStrictEqual(s.map(l => l.name), L.LAYERS);
  for (let i = 0; i < s.length - 1; i++) {
    assert.ok(close(s[i + 1].y, s[i].y + L.THICKNESS[L.LAYERS[i]]), `gap after ${s[i].name}`);
  }
});

test('fully exploded adds 60 per gap', () => {
  const s = L.layerStack(1);
  for (let i = 0; i < s.length - 1; i++) {
    assert.ok(close(s[i + 1].y - s[i].y, L.THICKNESS[L.LAYERS[i]] + 60));
  }
});

test('half exploded adds 30 per gap', () => {
  const s = L.layerStack(0.5);
  for (let i = 0; i < s.length - 1; i++) {
    assert.ok(close(s[i + 1].y - s[i].y, L.THICKNESS[L.LAYERS[i]] + 30));
  }
});

test('stack is centred on y = 0', () => {
  for (const t of [0, 0.5, 1]) {
    const s = L.layerStack(t);
    const top = s[s.length - 1].y + L.THICKNESS[L.LAYERS[L.LAYERS.length - 1]];
    assert.ok(close(s[0].y + top, 0), `t=${t}`);
  }
});

test('toWorld centres the board', () => {
  assert.deepStrictEqual(L.toWorld(500, 300), { x: 0, z: 0 });
  assert.deepStrictEqual(L.toWorld(20, 20), { x: -480, z: -280 });
});

test('partHeight', () => {
  assert.strictEqual(L.partHeight('elcap'), 46);
  assert.strictEqual(L.partHeight('nope'), 6);
});

console.log('ok ' + n);
