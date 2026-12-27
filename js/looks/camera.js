'use strict';

// The camera looks at (x, z) from `_fit` away, the distance that shows the whole map, divided by the zoom.
// `view` glides toward `goal`. Dragging moves both at once, so the ground stays under the pointer.
const TILT = 0.93, MAX_ZOOM = 7.3, HOME_ZOOM = 2.32, view = { x: 0, z: 0, zoom: HOME_ZOOM }, goal = { x: 0, z: 0, zoom: HOME_ZOOM };
// Z: from anywhere to your own land, and from there to the whole country.
function toggleCountry() {
  const home = Math.abs(goal.zoom - HOME_ZOOM) < 0.05 && Math.hypot(goal.x, goal.z) < 1;
  Object.assign(goal, { x: 0, z: 0, zoom: home ? 1 : HOME_ZOOM });
}
let _fit = 60, _drag = null, _rightClick = false;
function applyView() {
  const d = _fit / view.zoom;
  camera.position.set(view.x, d * Math.sin(TILT), view.z + d * Math.cos(TILT)); camera.lookAt(view.x, 0, view.z); camera.updateMatrixWorld();
  scene.fog.near = d + 40; scene.fog.far = d + 130;
  const s = THREE.MathUtils.clamp(80 / view.zoom, 20, 80), c = sun.shadow.camera;
  sun.target.position.set(view.x, 0, view.z); sun.position.set(view.x - 28, 52, view.z + 28);
  Object.assign(c, { left: -s, right: s, top: s * 0.85, bottom: -s * 0.85, near: 1, far: 150 }); c.updateProjectionMatrix();
  if (_hover && !cursorShown) _pointerMoved = true;      // the plot under a still pointer changed
}
function keepOnMap(v) {
  const free = Math.min(1, (1 - 1 / v.zoom) * 1.8);          // enough to pull a corner out from behind the panels
  v.x = THREE.MathUtils.clamp(v.x, -52 * free, 52 * free); v.z = THREE.MathUtils.clamp(v.z, -33 * free, 33 * free);
}
function zoomTo(zoom, at) {
  const before = goal.zoom;
  goal.zoom = THREE.MathUtils.clamp(zoom, 1, MAX_ZOOM);
  if (at) { const k = before / goal.zoom; goal.x = at.x + (goal.x - at.x) * k; goal.z = at.z + (goal.z - at.z) * k; }
  keepOnMap(goal);
}
function glideView(dt) {
  const k = 1 - Math.exp(-dt * 14);
  if (Math.abs(goal.x - view.x) + Math.abs(goal.z - view.z) + Math.abs(goal.zoom - view.zoom) < 1e-4) return;
  for (const key of ['x', 'z', 'zoom']) view[key] = Math.abs(goal[key] - view[key]) < 1e-4 ? goal[key] : view[key] + (goal[key] - view[key]) * k;
  applyView();
}
// The keyboard cursor pulls the view along when it nears the edge.
function followCursor() {
  const p = cellPos(cursor.c, cursor.r), w = 22 / goal.zoom, h = 14 / goal.zoom;
  goal.x = THREE.MathUtils.clamp(goal.x, p.x - w, p.x + w); goal.z = THREE.MathUtils.clamp(goal.z, p.z - h, p.z + h);
  keepOnMap(goal);
}
function listenForView(canvas) {
  canvas.addEventListener('wheel', e => {
    e.preventDefault();
    if (state !== 'playing') return;
    const turn = THREE.MathUtils.clamp(e.deltaY * (e.deltaMode ? 16 : 1), -160, 160);
    zoomTo(goal.zoom * Math.exp(-turn * 0.0018), pickPlane(0));
  }, { passive: false });
  canvas.addEventListener('pointerdown', e => {
    if (e.button === 0 || state !== 'playing') return;
    e.preventDefault(); canvas.setPointerCapture(e.pointerId);
    _drag = { x: e.clientX, y: e.clientY, button: e.button, ground: pickPlane(0), moved: false };
  });
  canvas.addEventListener('pointermove', e => {
    if (!_drag) return;
    if (!_drag.moved && Math.hypot(e.clientX - _drag.x, e.clientY - _drag.y) < 6) return;
    _drag.moved = true;
    const p = pickPlane(0);
    if (!p || !_drag.ground) return;
    Object.assign(goal, { x: view.x + _drag.ground.x - p.x, z: view.z + _drag.ground.z - p.z, zoom: view.zoom });
    keepOnMap(goal); Object.assign(view, goal); applyView();
  });
  canvas.addEventListener('pointerup', () => { if (_drag && !_drag.moved && _drag.button === 2) _rightClick = true; _drag = null; });
  canvas.addEventListener('pointercancel', () => { _drag = null; });
}

// Fit the map into the part of the window the panels leave free.
function resized() {
  const w = innerWidth, h = innerHeight, small = h <= 560 || w <= 1000, pad = small ? { l: 184, r: 8, t: 34, b: 66 } : { l: 270, r: 14, t: 74, b: 128 };
  const uw = w - pad.l - pad.r, uh = h - pad.t - pad.b, tilt = TILT, target = new THREE.Vector3(0, 0, 0);
  camera.clearViewOffset(); camera.fov = 32; camera.aspect = w / h; camera.updateProjectionMatrix();
  const corners = [[-54, 0, 34.4], [54, 0, 34.4], [-54.6, 0, -33.4], [54.6, 0, -33.4], [-49.7, 7, -30.6], [48, 7, -33.4]].map(p => new THREE.Vector3(...p));
  let near = 10, far = 400;
  for (let i = 0; i < 40; i++) {
    const d = (near + far) / 2;
    camera.position.set(0, d * Math.sin(tilt), d * Math.cos(tilt)); camera.lookAt(target); camera.updateMatrixWorld();
    const ok = corners.every(c => { const p = c.clone().project(camera); return Math.abs(p.x) <= uw / w && Math.abs(p.y) <= uh / h; });
    if (ok) far = d; else near = d;
  }
  camera.setViewOffset(w, h, -(pad.l + uw / 2 - w / 2), -(pad.t + uh / 2 - h / 2), w, h);
  camera.far = far + 200; camera.updateProjectionMatrix();
  _fit = far; applyView();
  composer?.setSize(w, h);
}

function renderScene() { if (composer) composer.render(); else renderer.render(scene, camera); }
