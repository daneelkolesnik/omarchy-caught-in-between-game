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
  setFog();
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

// Smooths the edges in the finished picture (FXAA). Drawing every pixel four times looks a little better, but takes a third of the
// time of a frame on a weak graphics chip, so only high quality does that.
function smoothEdges() {
  const uniforms = { shown: { value: null }, texel: { value: new THREE.Vector2() } };
  const material = new THREE.ShaderMaterial({
    uniforms, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 vAt; void main() { vAt = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `uniform sampler2D shown; uniform vec2 texel; varying vec2 vAt;
      float light(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }
      void main() {
        vec3 here = texture2D(shown, vAt).rgb; float m = light(here), nw = light(texture2D(shown, vAt - texel).rgb), se = light(texture2D(shown, vAt + texel).rgb), ne = light(texture2D(shown, vAt + vec2(texel.x, -texel.y)).rgb), sw = light(texture2D(shown, vAt + vec2(-texel.x, texel.y)).rgb);
        float low = min(m, min(min(nw, ne), min(sw, se))), high = max(m, max(max(nw, ne), max(sw, se)));
        if (high - low < max(0.03, high * 0.1)) { gl_FragColor = vec4(here, 1.0); return; }
        vec2 way = vec2(sw + se - nw - ne, nw + sw - ne - se);
        way = clamp(way / (min(abs(way.x), abs(way.y)) + max((nw + ne + sw + se) * 0.03, 0.008)), -8.0, 8.0) * texel;
        vec3 a = 0.5 * (texture2D(shown, vAt - way / 6.0).rgb + texture2D(shown, vAt + way / 6.0).rgb), b = a * 0.5 + 0.25 * (texture2D(shown, vAt - way * 0.5).rgb + texture2D(shown, vAt + way * 0.5).rgb);
        float l = light(b); gl_FragColor = vec4(l < low || l > high ? a : b, 1.0);
      }`,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material), stage = new THREE.Scene(), eye = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.frustumCulled = false; stage.add(quad);
  // What the composer expects of a pass.
  return {
    enabled: true, needsSwap: true, clear: false, renderToScreen: true, setSize: () => {}, dispose: () => {},
    render(renderer, write, read) { uniforms.shown.value = read.texture; uniforms.texel.value.set(1 / read.width, 1 / read.height); renderer.setRenderTarget(this.renderToScreen ? null : write); renderer.render(stage, eye); },
  };
}

// Shadows are drawn anew every other frame, or at once when the view has moved, since they follow it.
let _shadowTurn = false, _shadowsAt = '', _still = 0;
function renderScene() {
  if (state !== 'paused' && !atPictures()) _still = 0; else if (_still++ % 6) return;      // nothing moves in a pause or behind a card, so spare the fan
  const at = [view.x, view.z, view.zoom].join();
  renderer.shadowMap.autoUpdate = false; _shadowTurn = !_shadowTurn;
  if (_shadowTurn || at !== _shadowsAt) renderer.shadowMap.needsUpdate = true;
  _shadowsAt = at;
  if (composer) composer.render(); else renderer.render(scene, camera);
}
