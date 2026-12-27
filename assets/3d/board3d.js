// PCB Atlas: 3D board. Replaces the SVG board when WebGL is available;
// otherwise the SVG board in assets/board.js stays as it is.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { BOARD, LAYERS, THICKNESS, layerStack } from './layout.js';
import { maskTexture, copperTexture, coreTexture, shadowTexture } from './textures.js';
import { buildPart } from './parts3d.js';
import { setupInteraction } from './interact.js';
import { setupControls } from './controls.js';

const data = window.PCBData;
const stage = document.getElementById('stage');
const host = document.getElementById('board3d');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch (e) { return false; }
}

export const state = {
  t: 0,              // explode amount, 0 (assembled) .. 1
  layers: {},        // name -> mesh
  parts: null,       // THREE.Group of components (Task 4)
  onRender: []       // hooks run before each frame
};

let renderer, scene, camera, controls, shadow;
let frameQueued = false, visible = true;
export const DEFAULT_VIEW = { polar: 0.92, azimuth: -0.62, distance: 0 };

export function requestRender() {
  if (frameQueued || !visible) return;
  frameQueued = true;
  requestAnimationFrame(frame);
}
function frame() {
  frameQueued = false;
  const moving = controls.update();
  state.onRender.forEach(fn => fn());
  renderer.render(scene, camera);
  if (moving) requestRender();
}

export function setExplode(t) {
  state.t = t;
  const stack = layerStack(t);
  stack.forEach(({ name, y }) => {
    const m = state.layers[name];
    if (m) m.position.y = y + THICKNESS[name] / 2;
  });
  const top = stack[stack.length - 1];
  if (state.parts) state.parts.position.y = top.y + THICKNESS.topMask;
  shadow.position.y = stack[0].y - 24 - 30 * t;
  requestRender();
}

// Camera distance at which the exploded board fills the frame: about 76% of the
// width on wide screens and 94% on phones, never more than 92% of the height.
const FIT = { wide: 0.76, narrow: 0.94, height: 0.92, narrowBelow: 560 };
const CORNERS = [];
[-480, 480].forEach(x => [-280, 280].forEach(z => [-40, 100].forEach(y => CORNERS.push(new THREE.Vector3(x, y, z)))));
function fillAt(d) {
  const cam = camera.clone();
  cam.position.setFromSphericalCoords(d, DEFAULT_VIEW.polar, DEFAULT_VIEW.azimuth);
  cam.lookAt(0, 0, 0);
  cam.updateMatrixWorld();
  const xs = [], ys = [];
  CORNERS.forEach(c => { const v = c.clone().project(cam); xs.push(v.x); ys.push(v.y); });
  return { x: (Math.max(...xs) - Math.min(...xs)) / 2, y: (Math.max(...ys) - Math.min(...ys)) / 2 };
}
export function fitDistance() {
  const target = host.clientWidth < FIT.narrowBelow ? FIT.narrow : FIT.wide;
  let d = 2000;
  for (let i = 0; i < 4; i++) {
    const f = fillAt(d);
    d *= Math.max(f.x / target, f.y / FIT.height);
  }
  return d;
}

export function resetView() {
  const d = DEFAULT_VIEW.distance;
  const p = new THREE.Vector3().setFromSphericalCoords(d, DEFAULT_VIEW.polar, DEFAULT_VIEW.azimuth);
  camera.position.copy(p);
  controls.target.set(0, 0, 0);
  controls.update();
  requestRender();
}

// A resolution query only matches one pixel ratio, so re-arm it at the new
// ratio every time it changes (browser zoom, moving to another screen).
function watchPixelRatio() {
  matchMedia('(resolution: ' + (window.devicePixelRatio || 1) + 'dppx)')
    .addEventListener('change', () => { resize(); watchPixelRatio(); }, { once: true });
}

function resize() {
  const w = host.clientWidth, h = host.clientHeight;
  if (!w || !h) return;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  if (controls && DEFAULT_VIEW.distance) {
    // Refit when the frame changes shape; keep the user's zoom ratio.
    const ratio = camera.position.distanceTo(controls.target) / (DEFAULT_VIEW.distance || 1);
      const off = camera.position.clone().sub(controls.target);
    camera.position.copy(controls.target).add(off.setLength(DEFAULT_VIEW.distance * ratio));
    controls.update();
  }
  requestRender();
}

async function buildLayers() {
  const edgeMask = new THREE.MeshStandardMaterial({ color: 0x0e3b27, roughness: 0.6 });
  const edgeCore = new THREE.MeshStandardMaterial({ color: 0xb89a5a, roughness: 0.8 });
  const clear = new THREE.MeshStandardMaterial({ transparent: true, opacity: 0 });
  const tex = {
    topMask: await maskTexture(data.maskSVG(), renderer),
    copper: copperTexture([
      { paths: data.POWER, width: 7, radius: 10 },
      { paths: data.SIGNAL, width: 2.6, radius: 7 }
    ], data.chamfer, renderer),
    core: coreTexture(renderer)
  };
  const top = {
    topMask: new THREE.MeshStandardMaterial({ map: tex.topMask, roughness: 0.42, metalness: 0.05 }),
    topCopper: new THREE.MeshStandardMaterial({ map: tex.copper, transparent: true, roughness: 0.32, metalness: 0.85, depthWrite: false }),
    core: new THREE.MeshStandardMaterial({ map: tex.core, roughness: 0.85 }),
    bottomCopper: new THREE.MeshStandardMaterial({ map: tex.copper, transparent: true, roughness: 0.32, metalness: 0.85, depthWrite: false }),
    bottomMask: new THREE.MeshStandardMaterial({ color: 0x16603f, roughness: 0.45 })
  };
  LAYERS.forEach(name => {
    const copper = name.endsWith('Copper');
    const side = copper ? clear : (name === 'core' ? edgeCore : edgeMask);
    const bottom = copper ? clear : side;
    // BoxGeometry face order: +x, -x, +y, -y, +z, -z
    const mats = [side, side, top[name], bottom, side, side];
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(BOARD.w, THICKNESS[name], BOARD.h), mats);
    mesh.renderOrder = copper ? 1 : 0;
    state.layers[name] = mesh;
    scene.add(mesh);
  });
}

async function init() {
  if (!data || !stage || !host || !hasWebGL()) { document.documentElement.classList.remove('b3-wait'); return; }

  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;
  host.appendChild(renderer.domElement);

  scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;
  const sun = new THREE.DirectionalLight(0xffffff, 1.4);
  sun.position.set(-400, 900, 300);
  scene.add(sun, new THREE.AmbientLight(0xffffff, 0.25));

  camera = new THREE.PerspectiveCamera(30, 1000 / 620, 10, 8000);

  shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(BOARD.w * 1.5, BOARD.h * 1.6),
    new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  scene.add(shadow);

  await buildLayers();
  state.parts = new THREE.Group();
  data.PARTS.forEach((p, i) => state.parts.add(buildPart(p, i)));
  scene.add(state.parts);

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableZoom = false;   // the wheel always scrolls the page
  controls.enablePan = false;
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.rotateSpeed = 0.6;
  controls.minPolarAngle = 0.25;
  controls.maxPolarAngle = 1.25;
  controls.addEventListener('change', requestRender);
  // OrbitControls sets touch-action: none; restore pan-y so vertical swipes scroll the page.
  renderer.domElement.style.touchAction = 'pan-y';

  stage.classList.add('is-3d');
  new ResizeObserver(resize).observe(host);
  watchPixelRatio();
  new IntersectionObserver(es => {
    visible = es[0].isIntersecting;
    if (visible) requestRender();
  }).observe(host);

  resize();
  DEFAULT_VIEW.distance = fitDistance();
  resetView();
  setExplode(state.t);
  setupInteraction({ data, stage, canvas: renderer.domElement, camera, partsGroup: state.parts, state, requestRender });
  setupControls({ state, setExplode, camera, controls, resetView, requestRender, defaultT: 0.6, reduceMotion, baseDistance: () => DEFAULT_VIEW.distance });
  window.PCB3D = { state, setExplode, resetView, requestRender, camera, controls, scene, THREE, fitDistance, DEFAULT_VIEW };
}

init().catch(err => {
  // Anything goes wrong: leave the SVG board in place.
  console.warn('3D board unavailable, using the flat board.', err);
  stage && stage.classList.remove('is-3d');
  document.documentElement.classList.remove('b3-wait');
});
