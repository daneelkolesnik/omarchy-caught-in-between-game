'use strict';

// ---- Pictures for the cards -------------------------------------------------------------------
// Small still scenes, built from the same shapes and theme colours as the game and rendered once when a card
// opens. A scene fills `g` and returns its mood and, if it needs to, where the camera stands and looks.
const INK = dark ? PALETTE.background : PALETTE.foreground;
const MOOD_SKIES = {          // top, bottom, ground, daylight
  night: [mix(INK, '#000000', 0.35), mix(INK, PALETTE.blue, 0.4), mix(INK, PALETTE.green, 0.14), 0.55],
  dusk: [mix(INK, PALETTE.magenta, 0.3), mix(INK, PALETTE.orange, 0.75), mix(INK, PALETTE.green, 0.24), 1.1],
  day: [mix(INK, PALETTE.blue, 0.45), mix(PALETTE.blue, '#ffffff', 0.45), mix(INK, PALETTE.green, 0.42), 1.6],
  fire: [mix(INK, '#000000', 0.4), mix(INK, PALETTE.red, 0.65), mix(INK, PALETTE.orange, 0.16), 0.7],
  gloom: [mix(INK, PALETTE.foreground, 0.12), mix(INK, PALETTE.yellow, 0.42), mix(INK, PALETTE.yellow, 0.16), 0.9],
  room: [mix(INK, '#000000', 0.45), mix(INK, PALETTE.orange, 0.16), mix(INK, PALETTE.orange, 0.2), 0.35],
};
const SKIN = mix(PALETTE.orange, '#ffffff', 0.45), LINEN = mix(PALETTE.foreground, '#ffffff', dark ? 0.75 : 0.9), STEEL = mix(PALETTE.foreground, '#ffffff', 0.4), BLACK = mix(INK, '#000000', 0.45);
const WOOD = mix(INK, PALETTE.orange, 0.42), ROCK = mix(INK, '#ffffff', 0.32), GRAIN = mix(PALETTE.yellow, INK, 0.2), SEA_BLUE = mix(INK, PALETTE.cyan, 0.5);
const houseColor = h => h === undefined ? WOOD : HOUSES[h].color === SOOT ? mix(SOOT, '#ffffff', 0.12) : HOUSES[h].color;

let _glowMap = null;
function glow(g, x, y, z, size, color = PALETTE.orange, strength = 0.8) {
  if (!_glowMap) {
    const c = document.createElement('canvas'), k = c.getContext('2d'); c.width = c.height = 64;
    const fade = k.createRadialGradient(32, 32, 0, 32, 32, 32); fade.addColorStop(0, '#fff'); fade.addColorStop(0.35, '#ffffff66'); fade.addColorStop(1, '#ffffff00');
    k.fillStyle = fade; k.fillRect(0, 0, 64, 64); _glowMap = new THREE.CanvasTexture(c);
  }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: _glowMap, color, transparent: true, opacity: strength, blending: THREE.AdditiveBlending, depthWrite: false }));
  s.position.set(x, y, z); s.scale.setScalar(size); g.add(s);
}
const lamps = [];                 // at most two lights of its own per scene
const lamp = (x, y, z, power, color = PALETTE.orange) => lamps.push({ x, y, z, power, color });
function at(g, x, z, turn = 0, k = 1) { const o = new THREE.Group(); o.position.set(x, 0, z); o.rotation.y = turn; o.scale.setScalar(k); g.add(o); return o; }

// arms: how far each arm is raised, left and right, in radians · low: kneeling or sitting · down: lying on the ground
function person(g, color, x, z, { turn = 0, k = 1, hood, crown, helmet, veil, hair = WOOD, arms = [0.25, 0.25], low = 0, down, spear, y = 0 } = {}) {
  const o = at(g, x, z, turn, k), p = new THREE.Group(), c = mat(color); o.position.y = y; o.add(p);
  drum(p, c, 0.2, 0.42, 1.2, 0, 0, 0, 9); put(p, geo('Sphere', 0.27, 10, 7), c, 0, 1.2, 0).scale.y = 0.62;
  drum(p, mat(BLACK), 0.25, 0.27, 0.07, 0, 0.78, 0, 9);
  put(p, geo('Sphere', 0.19, 12, 9), mat(SKIN), 0, 1.57, 0);
  [-1, 1].forEach((s, i) => { const a = new THREE.Group(); a.position.set(s * 0.25, 1.24, 0); a.rotation.set(-arms[i], 0, s * 0.18); p.add(a); drum(a, c, 0.085, 0.11, 0.6, 0, -0.6, 0, 6); put(a, geo('Sphere', 0.08, 7, 5), mat(SKIN), 0, -0.64, 0); });
  if (hood) { put(p, geo('Sphere', 0.27, 10, 8), c, 0, 1.6, -0.09).scale.set(0.95, 1.08, 1); drum(p, c, 0.2, 0.3, 0.2, 0, 1.24, -0.03, 9); }
  else if (helmet) { put(p, geo('Sphere', 0.215, 10, 7), mat(STEEL), 0, 1.62, -0.02); roof(p, mat(STEEL), 0.07, 0.22, 0, 1.78, -0.02, 6); }
  else put(p, geo('Sphere', 0.2, 10, 7), mat(hair), 0, 1.62, -0.045);
  for (const s of [-0.07, 0.07]) put(p, geo('Sphere', 0.024, 6, 5), mat(BLACK), s, 1.59, 0.178);
  if (veil) { const v = roof(p, mat(LINEN), 0.4, 1.35, 0, 0.62, -0.16, 10); v.rotation.x = 0.1; }
  if (crown) { drum(p, mat(PALETTE.yellow, 0.35), 0.19, 0.17, 0.09, 0, 1.72, -0.02, 10); for (let i = 0; i < 6; i++) roof(p, mat(PALETTE.yellow, 0.35), 0.045, 0.13, Math.cos(i * 1.047) * 0.17, 1.8, Math.sin(i * 1.047) * 0.17 - 0.02, 4); }
  if (spear) { drum(p, mat(WOOD), 0.025, 0.025, 2.3, 0.42, 0, 0.12, 5); roof(p, mat(STEEL), 0.06, 0.24, 0.42, 2.3, 0.12, 4); }
  p.position.y = -low;
  if (down) { p.rotation.z = Math.PI / 2; p.position.set(0.8, 0.3, 0); }
  return o;
}
function horse(g, x, z, turn, color) {
  const o = at(g, x, z, turn), m = mat(color);
  const body = put(o, geo('Cylinder', 0.3, 0.32, 1.25, 8), m, 0, 0.98, 0); body.rotation.x = Math.PI / 2;
  for (const [a, b] of [[-0.18, 0.45], [0.18, 0.5], [-0.18, -0.45], [0.18, -0.4]]) drum(o, m, 0.09, 0.06, 0.85, a, 0, b, 6);
  const neck = drum(o, m, 0.13, 0.23, 0.8, 0, 1.05, 0.68, 7); neck.rotation.x = 0.5;
  const head = box(o, m, 0.2, 0.22, 0.52, 0, 1.68, 1.02); head.rotation.x = 0.45;
  for (const s of [-0.07, 0.07]) roof(o, m, 0.05, 0.16, s, 1.9, 0.86, 4);
  const tail = drum(o, mat(BLACK), 0.05, 0.1, 0.75, 0, 0.45, -0.72, 5); tail.rotation.x = 0.25;
  return o;
}
function ship(g, x, z, turn, k, color, { y = 0, tilt = 0, sail = true } = {}) {
  const o = at(g, x, z, turn, k), w = mat(WOOD); o.position.y = y; o.rotation.z = tilt;
  const hull = put(o, geo('Cylinder', 0.75, 0.42, 3.6, 7), w, 0, 0.2, 0); hull.rotation.set(Math.PI / 2, 0, 0); hull.scale.set(1, 1, 0.62);
  for (const s of [-1, 1]) { const p = drum(o, w, 0.07, 0.17, 1.6, 0, 0.2, s * 1.85, 5); p.rotation.x = s * 0.35; put(o, geo('Dodecahedron', 0.17, 0), w, 0, 1.75, s * 2.15); }
  for (let i = -2; i < 3; i++) for (const s of [-1, 1]) { const d = drum(o, mat(i % 2 ? color : LINEN), 0.22, 0.22, 0.06, s * 0.76, 0.35, i * 0.55, 9); d.rotation.z = Math.PI / 2; }
  drum(o, w, 0.06, 0.08, 3.4, 0, 0.3, 0, 6);
  if (sail) { box(o, w, 2.3, 0.08, 0.08, 0, 3.25, 0); const s = put(o, geo('Cylinder', 2.2, 2.2, 1.9, 8, 1, true, -0.5, 1), matte({ color, side: THREE.DoubleSide, roughness: 0.9, flatShading: true }), 0, 2.25, -1.9); s.castShadow = true; }
  return o;
}
function wagon(g, x, z, turn, load = WOOD, broken = false) {
  const o = at(g, x, z, turn), w = mat(WOOD), b = new THREE.Group(); o.add(b);
  box(b, w, 1.1, 0.1, 1.9, 0, 0.55, 0); for (const s of [-0.55, 0.55]) box(b, w, 0.08, 0.35, 1.9, s, 0.62, 0);
  for (const [a, c] of [[-0.35, -0.5], [0.3, -0.35], [-0.1, 0.25], [0.3, 0.55]]) { const m = put(b, geo('Sphere', 0.32, 7, 5), mat(load), a, 0.84, c); m.scale.y = 0.8; }
  for (const [s, c] of [[-1, -0.6], [1, -0.6], [-1, 0.6], [1, 0.6]]) { if (broken && s === 1 && c > 0) continue; const m = put(o, geo('Torus', 0.4, 0.06, 5, 14), w, s * 0.66, 0.42, c); m.rotation.y = Math.PI / 2; const spoke = box(o, w, 0.05, 0.76, 0.05, s * 0.66, 0.04, c); spoke.rotation.x = 0.6; }
  if (broken) { b.rotation.set(0.16, 0, -0.26); const m = put(o, geo('Torus', 0.4, 0.06, 5, 14), w, 1.35, 0.08, 0.9); m.rotation.x = Math.PI / 2; }
  return o;
}
function fire(g, x, z, k = 1, y = 0) {
  for (const [a, c, h, s] of [[0, 0, 1.1, 0.34], [0.24, 0.1, 0.75, 0.24], [-0.22, 0.08, 0.8, 0.26], [0.05, 0.22, 0.5, 0.2]]) roof(g, mat(PALETTE.orange, 1.1), s * k, h * k, x + a * k, y, z + c * k, 6);
  roof(g, mat(PALETTE.yellow, 1.3), 0.17 * k, 0.6 * k, x, y, z + 0.28 * k, 6);
  glow(g, x, y + 0.6 * k, z + 0.3, 3.4 * k);
}
function smoke(g, x, y, z, k = 1) { for (let i = 0; i < 6; i++) put(g, geo('Dodecahedron', 0.5, 0), mat(mix(INK, ROCK, 0.35 + i * 0.05)), x + Math.sin(i * 1.7) * 0.3 * k + i * 0.16 * k, y + i * 0.62 * k, z, i).scale.setScalar(k * (0.65 + i * 0.2)); }
function candle(g, x, y, z) { drum(g, mat(LINEN), 0.045, 0.05, 0.24, x, y, z, 7); roof(g, mat(PALETTE.yellow, 1.5), 0.035, 0.12, x, y + 0.25, z, 6); glow(g, x, y + 0.32, z, 0.95, PALETTE.yellow, 0.7); }
function goblet(g, x, y, z, fallen) { const o = at(g, x, z); o.position.y = y; const c = mat(PALETTE.yellow, 0.1); drum(o, c, 0.08, 0.03, 0.12, 0, 0.1, 0, 8); drum(o, c, 0.02, 0.06, 0.1, 0, 0, 0, 7); if (fallen) { o.rotation.z = 1.5; o.position.y += 0.07; } }
function board(g, w, d, z = 0, cloth) { box(g, mat(cloth ?? WOOD), w, 0.09, d, 0, 0.82, z); if (cloth) box(g, mat(cloth), w * 1.01, 0.4, 0.05, 0, 0.46, z + d / 2); for (const [x, c] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(g, mat(WOOD), 0.12, 0.82, 0.12, x * (w / 2 - 0.12), 0, z + c * (d / 2 - 0.12)); }
function room(g, z = -2.2, window = true) {      // a stone wall with a window, for scenes indoors
  box(g, mat(mix(INK, '#ffffff', 0.09)), 12, 7, 0.3, 0, 0, z);
  for (let i = 0; i < 26; i++) box(g, mat(mix(INK, '#ffffff', 0.11 + (i % 4) * 0.02)), 0.75, 0.3, 0.08, -3 + (i % 6) * 1.15 + (i % 2) * 0.4, 0.3 + Math.floor(i / 6) * 0.95 + (i % 3) * 0.12, z + 0.16);
  if (window) { box(g, mat(ROCK), 0.95, 1.6, 0.12, -1.05, 2.2, z + 0.18); box(g, mat(mix(INK, PALETTE.blue, 0.65), 0.6), 0.7, 1.35, 0.06, -1.05, 2.32, z + 0.24); box(g, mat(ROCK), 0.06, 1.35, 0.06, -1.05, 2.32, z + 0.28); }
}
function hang(g, h, x, y, z, k = 1) { box(g, mat(houseColor(h)), 0.85 * k, 1.7 * k, 0.05, x, y, z); const t = put(g, geo('Cylinder', 0.6 * k, 0.6 * k, 0.05, 3), mat(houseColor(h)), x, y, z); t.rotation.set(Math.PI / 2, 0, 0); t.scale.set(0.82, 1, 0.6); box(g, mat(PALETTE.yellow), 0.95 * k, 0.07, 0.09, x, y + 1.7 * k, z); }
function pole(g, h, x, z, k = 1) { drum(g, mat(WOOD), 0.035, 0.05, 2 * k, x, 0, z, 5); banner(g, houseColor(h), x, 2 * k - 0.95, z, 0.75); }
function pine(g, x, z, k = 1, dead = false) { drum(g, mat(WOOD), 0.09 * k, 0.14 * k, (dead ? 2 : 0.7) * k, x, 0, z, 5); if (dead) for (let i = 0; i < 4; i++) { const b = drum(g, mat(WOOD), 0.03 * k, 0.06 * k, 0.9 * k, x + (i % 2 ? 0.25 : -0.25) * k, (0.9 + i * 0.28) * k, z, 4); b.rotation.z = i % 2 ? -0.85 : 0.85; } else for (let i = 0; i < 3; i++) roof(g, mat(mix(INK, PALETTE.green, 0.36 + i * 0.05)), (0.85 - i * 0.2) * k, 1.15 * k, x, (0.55 + i * 0.6) * k, z, 7); }
function water(g, z = -30, depth = 56, y = 0.02) { const m = put(g, new THREE.PlaneGeometry(80, depth), matte({ color: SEA_BLUE, roughness: 0.3 }), 0, y, z); m.rotation.x = -Math.PI / 2; for (let i = 0; i < 34; i++) box(g, mat(mix(SEA_BLUE, '#ffffff', 0.3)), 0.5 + (i % 4) * 0.25, 0.02, 0.05, Math.sin(i * 2.4) * (2 + i * 0.25), y, z + depth / 2 - 0.6 - i * 0.55); }
function troop(g, h, x, z, turn, rows, cols = 3, gap = 0.75) { const o = at(g, x, z, turn); for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) person(o, houseColor(h), (c - (cols - 1) / 2) * gap + (r % 2) * 0.12, -r * 0.85, { helmet: true, spear: true, k: 0.92 }); return o; }
function keep(g, h, x, z, k, turn = 0) { const c = buildCastle(h), o = at(g, x, z, turn, k); c.position.set(0, 0, 0); c.rotation.y = [1.05, -0.5, 1.1, -1.1][h]; c.scale.setScalar(1.05); o.add(c); return o; }
function road(g, w = 1.7, turn = 0) { const m = put(g, new THREE.PlaneGeometry(w, 40), mat(mix(INK, PALETTE.yellow, 0.34)), 0, 0.015, -10); m.rotation.set(-Math.PI / 2, 0, turn); }
function house(g, x, z, turn = 0, k = 1) { const o = at(g, x, z, turn, k); box(o, mat(ROCK), 1.7, 1.1, 1.3, 0, 0, 0); const r = put(o, geo('Cylinder', 0.95, 0.95, 1.9, 3), mat(WOOD), 0, 1.45, 0); r.rotation.set(0, Math.PI / 2, 0); r.rotation.order = 'YXZ'; r.rotation.set(Math.PI / 2, Math.PI / 2, 0); r.scale.set(0.95, 1, 0.75); box(o, mat(BLACK), 0.4, 0.75, 0.06, 0, 0, 0.66); return o; }
const mug = (g, x, y, z) => { drum(g, mat(WOOD), 0.09, 0.1, 0.2, x, y, z, 8); drum(g, mat(LINEN), 0.095, 0.095, 0.05, x, y + 0.19, z, 8); };

const PICTURES = {
  // The news
  wedding(g) {
    water(g, -31); ship(g, 0.4, -6.5, 0.9, 1, houseColor(SALT));
    for (const s of [-1, 1]) { drum(g, mat(WOOD), 0.07, 0.09, 2.7, s * 1.15, 0, -0.5, 6); pole(g, s < 0 ? CROWN : SALT, s * 1.75, -1.6, 1.5); }
    const arch = put(g, geo('Torus', 1.15, 0.09, 6, 20, Math.PI), mat(WOOD), 0, 2.65, -0.5); arch.castShadow = true;
    for (let i = 0; i < 11; i++) put(g, geo('Dodecahedron', 0.14, 0), mat(i % 3 ? LINEN : PALETTE.red), Math.cos(i * 0.314) * 1.15, 2.68 + Math.sin(i * 0.314) * 1.15, -0.42, i);
    person(g, LINEN, -0.42, 0.2, { turn: 0.9, veil: true, arms: [0.3, 0.9] }); person(g, houseColor(CROWN), 0.45, 0.2, { turn: -0.9, k: 1.06, arms: [0.9, 0.3] });
    return { sky: 'dusk' };
  },
  wreck(g) {
    water(g, -24, 60, 0.02); ship(g, 0.3, -4.2, 0.7, 1.25, LINEN, { y: -0.35, tilt: 0.55 });
    const w = put(g, geo('Torus', 0.42, 0.1, 6, 14), mat(LINEN), -0.35, 0.08, 1.9); w.rotation.x = Math.PI / 2;
    for (let i = 0; i < 7; i++) put(g, geo('Dodecahedron', 0.12, 0), mat(i % 2 ? LINEN : PALETTE.red), -0.35 + Math.cos(i * 0.9) * 0.42, 0.15, 1.9 + Math.sin(i * 0.9) * 0.42, i);
    for (const [x, z, t] of [[1.2, 0.8, 0.4], [-1.4, -0.4, 1.2], [0.9, 2.5, 2]]) box(g, mat(WOOD), 1, 0.08, 0.2, x, 0.02, z, t);
    return { sky: 'night', from: [0, 3, 8.5], look: [0, 1, -1] };
  },
  convoy(g, h) {
    road(g, 2.6, 0.1); wagon(g, -0.1, -0.3, 0.75, GRAIN, true);
    for (const [x, z] of [[1.2, 1.1], [0.75, 1.55], [-1.2, 1.2]]) put(g, geo('Sphere', 0.3, 7, 5), mat(GRAIN), x, 0.2, z).scale.y = 0.7;
    roof(g, mat(PALETTE.yellow), 0.55, 0.3, 0.2, 0, 1.7, 9);
    pole(g, h, -1.35, -1.2, 1.25); for (const [x, z, k] of [[-2.6, -5, 1.7], [2.3, -4.4, 1.5], [0.8, -7, 1.9], [-0.9, -8, 1.8]]) pine(g, x, z, k);
    for (const [x, y] of [[-0.6, 3.3], [0.5, 3.7], [1.1, 3.1]]) for (const s of [-1, 1]) { const b = box(g, mat(BLACK), 0.34, 0.04, 0.12, x + s * 0.15, y, -1); b.rotation.z = s * 0.4; }
    return { sky: 'gloom' };
  },
  well(g, h) {
    drum(g, mat(ROCK), 0.8, 0.88, 0.8, 0, 0, -0.3, 11); drum(g, mat(mix(PALETTE.green, INK, 0.45), 0.5), 0.62, 0.62, 0.04, 0, 0.79, -0.3, 11); glow(g, 0, 1, -0.2, 2.4, PALETTE.green, 0.45);
    for (const s of [-0.75, 0.75]) box(g, mat(WOOD), 0.12, 2, 0.12, s, 0.3, -0.3); const r = put(g, geo('Cylinder', 0.75, 0.75, 1.9, 3), mat(WOOD), 0, 2.45, -0.3); r.rotation.order = 'YXZ'; r.rotation.set(Math.PI / 2, Math.PI / 2, 0); r.scale.set(1, 1, 0.5);
    person(g, houseColor(h), -0.75, 1.5, { down: true, turn: 2.9, helmet: true }); person(g, houseColor(h), 1.35, 0.7, { turn: -1.1, low: 0.5, helmet: true, arms: [1.3, 0.7] });
    pine(g, -2.4, -4, 1.6, true); pine(g, 2, -5, 1.8, true); house(g, 0.9, -6.5, -0.3, 1.3);
    return { sky: 'gloom' };
  },
  landing(g) {
    water(g, -31.5); ship(g, -1.2, -4.8, 0.5, 1, houseColor(THORN)); ship(g, 2.1, -8.5, 0.5, 1, houseColor(THORN)); ship(g, -2.6, -12, 0.5, 1, houseColor(THORN));
    troop(g, THORN, 0.75, 0.2, -0.35, 3, 3); person(g, houseColor(THORN), -0.75, 1.5, { turn: 0.3, crown: true, hair: LINEN, arms: [0.2, 1.7], k: 1.08 }); pole(g, THORN, -1.5, 0.6, 1.7);
    return { sky: 'dusk', from: [0, 2.7, 8.4] };
  },
  burning(g) {
    road(g, 2, -0.12); house(g, -1.1, -1.8, 0.5, 1.25); fire(g, -1.2, -1.4, 1.1, 1.5); fire(g, -0.4, -0.8, 0.7); smoke(g, -1.2, 3.2, -2.2, 0.9); lamp(-0.6, 2.4, 1.6, 9);
    troop(g, THORN, 1.1, 1, 0.1, 4, 2); pole(g, THORN, 0.55, -0.4, 1.7);
    for (let i = 0; i < 5; i++) box(g, mat(GRAIN), 0.12, 0.3, 1.6, -2 + i * 0.28, 0, 1.4);
    return { sky: 'fire' };
  },
  council(g) {
    room(g); hang(g, CROWN, -0.05, 2.2, -1.95, 0.9); hang(g, THORN, 1.15, 2.2, -1.95, 0.9); board(g, 2.7, 1.1, 0.5);
    person(g, houseColor(CROWN), -0.75, -0.55, { crown: true, turn: 0.5, arms: [0.9, 0.9] }); person(g, houseColor(THORN), 0.75, -0.55, { hair: LINEN, turn: -0.5, arms: [0.9, 0.9] });
    candle(g, -1, 0.91, 0.5); candle(g, 1.05, 0.91, 0.35); goblet(g, -0.45, 0.91, 0.75); goblet(g, 0.5, 0.91, 0.65);
    const blade = roof(g, mat(STEEL, 0.15), 0.07, 0.5, 0.05, 0.86, 0.6, 4); blade.rotation.z = Math.PI; box(g, mat(PALETTE.yellow), 0.24, 0.05, 0.06, 0.05, 1.34, 0.6); box(g, mat(BLACK), 0.06, 0.2, 0.06, 0.05, 1.38, 0.6); lamp(0, 1.9, 1.1, 9);
    return { sky: 'room', from: [0, 2.7, 6.6], look: [0, 1.45, 0] };
  },
  oath(g) {
    keep(g, GREY, 0.6, -9, 0.75, 0.35); for (let i = 0; i < 3; i++) box(g, mat(ROCK), 2.8 - i * 0.5, 0.16, 1.7 - i * 0.4, 0.55, i * 0.16, -0.6);
    person(g, houseColor(THORN), 0.6, -0.6, { crown: true, hair: LINEN, turn: -0.35, y: 0.48, arms: [0.2, 1.1] }); person(g, houseColor(GREY), -0.55, 0.9, { low: 0.48, turn: 2.5, arms: [1.2, 1.2] });
    const sword = box(g, mat(STEEL, 0.1), 0.07, 0.03, 1.2, -0.1, 0.72, 0.55, 0.9); sword.castShadow = true; pole(g, GREY, -1.6, -0.6, 1.6); pole(g, THORN, 1.6, -1.2, 1.6);
    return { sky: 'dusk', from: [-0.6, 2.4, 7.6] };
  },
  harvest(g) {
    for (let r = 0; r < 7; r++) for (let i = 0; i < 9; i++) { const b = drum(g, mat((i + r) % 4 ? BLACK : mix(PALETTE.yellow, INK, 0.65)), 0.02, 0.04, 0.55 + ((i * 7 + r) % 4) * 0.1, -2.2 + i * 0.55 + (r % 2) * 0.2, 0, 1.6 - r * 0.8, 4); b.rotation.z = Math.sin(i * 3 + r) * 0.45; }
    box(g, mat(WOOD), 0.12, 2.3, 0.12, 0.3, 0, 0.2); box(g, mat(WOOD), 1.7, 0.1, 0.1, 0.3, 1.55, 0.2); const c = drum(g, mat(mix(WOOD, INK, 0.4)), 0.2, 0.42, 0.9, 0.3, 0.8, 0.2, 7); c.scale.z = 0.6; put(g, geo('Sphere', 0.24, 8, 6), mat(GRAIN), 0.3, 1.98, 0.2); roof(g, mat(BLACK), 0.42, 0.45, 0.3, 2.1, 0.2, 8);
    box(g, mat(BLACK), 0.12, 0.14, 0.32, 1, 1.65, 0.2); roof(g, mat(BLACK), 0.05, 0.14, 1, 1.72, 0.42, 4);
    house(g, -1.3, -5, 0.4, 1.2); pine(g, 2, -5.5, 1.7, true);
    return { sky: 'gloom', from: [0, 2.2, 7.4] };
  },
  murder(g) {
    room(g); hang(g, CROWN, 0.7, 2.1, -1.95, 1); box(g, mat(WOOD), 0.95, 2.3, 0.16, 0, 0, -0.95); for (const s of [-0.42, 0.42]) roof(g, mat(PALETTE.yellow, 0.2), 0.1, 0.3, s, 2.3, -0.95, 5);
    board(g, 2.9, 1.1, 0.35, LINEN);
    const p = person(g, houseColor(CROWN), 0, -0.55, { arms: [2.5, 2.7], hair: GRAIN }); p.children[0].rotation.x = 0.8; p.children[0].position.set(0.05, 0.12, -0.12); p.children[0].rotation.z = -0.15;
    const crown = at(g, 0.75, 0.75); crown.position.y = 0.93; drum(crown, mat(PALETTE.yellow, 0.35), 0.19, 0.17, 0.09, 0, 0, 0, 10); for (let i = 0; i < 6; i++) roof(crown, mat(PALETTE.yellow, 0.35), 0.045, 0.13, Math.cos(i * 1.047) * 0.17, 0.08, Math.sin(i * 1.047) * 0.17, 4);
    goblet(g, -0.62, 0.91, 0.6, true); const wine = drum(g, mat(mix(PALETTE.red, INK, 0.45)), 0.27, 0.27, 0.012, -0.88, 0.912, 0.64, 12); wine.scale.z = 0.6; box(g, mat(mix(PALETTE.red, INK, 0.45)), 0.09, 0.32, 0.02, -0.9, 0.56, 0.93);
    candle(g, 1.2, 0.91, 0.25); candle(g, -1.25, 0.91, 0.2); lamp(0.4, 2, 1.4, 9);
    return { sky: 'room', from: [0, 2.8, 6.4], look: [0, 1.35, 0] };
  },
  crown(g) {
    keep(g, CROWN, 0.2, -8.5, 0.62, 0); for (let i = 0; i < 3; i++) box(g, mat(ROCK), 3.4 - i * 0.6, 0.18, 2 - i * 0.45, 0, i * 0.18, -0.4);
    person(g, houseColor(CROWN), 0, -0.4, { crown: true, y: 0.54, k: 1.1, arms: [2.4, 0.3] }); for (const s of [-1, 1]) { pole(g, CROWN, s * 1.5 - 0.2, -1.3, 1.7); person(g, WOOD, s * 1.05, 1.6, { turn: Math.PI + s * 0.4, arms: [2.5, 2.3], k: 0.95 }); }
    return { sky: 'day', from: [0, 2.3, 8] };
  },
  raven(g, h) {
    const stone = mat(ROCK), feather = mat(mix(BLACK, PALETTE.blue, 0.14)), bird = new THREE.Group();
    keep(g, h, 1.2, -9, 0.6, 0);
    box(g, stone, 5, 0.75, 1, 0, 0, 0.5); for (const x of [-1.75, 1.75]) box(g, stone, 0.9, 0.7, 1, x, 0.75, 0.5);
    bird.position.set(0, 0.75, 0.55); bird.rotation.y = 0.75; g.add(bird);
    const body = put(bird, geo('Sphere', 0.42, 10, 8), feather, 0, 0.72, 0); body.scale.set(0.8, 0.95, 1.35); body.rotation.x = -0.5;
    const tail = box(bird, feather, 0.34, 0.07, 0.85, 0, 0.3, -0.75); tail.rotation.x = -0.45;
    for (const s of [-1, 1]) { const wing = put(bird, geo('Sphere', 0.4, 8, 6), mat(BLACK), s * 0.27, 0.72, -0.18); wing.scale.set(0.3, 0.75, 1.45); wing.rotation.x = -0.6; drum(bird, mat(WOOD), 0.03, 0.03, 0.4, s * 0.13, 0, 0.05, 5); }
    put(bird, geo('Sphere', 0.27, 10, 8), feather, 0, 1.28, 0.4); const beak = put(bird, geo('Cone', 0.1, 0.42, 6), mat(mix(INK, '#ffffff', 0.4)), 0, 1.25, 0.78); beak.rotation.x = Math.PI / 2 + 0.12;
    for (const s of [-1, 1]) put(bird, geo('Sphere', 0.045, 6, 5), mat(PALETTE.yellow, 0.8), s * 0.17, 1.36, 0.58);
    const letter = put(bird, geo('Cylinder', 0.085, 0.085, 0.42, 8), mat(LINEN), 0.13, 0.2, 0.1); letter.rotation.z = Math.PI / 2; put(bird, geo('Cylinder', 0.092, 0.092, 0.08, 8), mat(houseColor(h)), 0.13, 0.2, 0.1).rotation.z = Math.PI / 2;
    lamp(1.6, 3, 3, 9); glow(g, -1.1, 4.3, -8, 3.4, LINEN, 0.5);
    return { sky: 'night', from: [0, 2.1, 5.2], look: [0, 1.75, 0] };
  },
  scroll(g, h) {
    room(g); hang(g, h, 0.85, 2.2, -1.95, 0.95); board(g, 2.6, 1.15, 0.45); person(g, houseColor(h), 0.1, -0.5, { arms: [1.05, 1.15], hair: BLACK });
    box(g, mat(LINEN), 0.8, 0.02, 0.95, 0, 0.92, 0.5); const fall = box(g, mat(LINEN), 0.8, 0.62, 0.02, 0, 0.3, 1.05); fall.rotation.x = -0.06; const roll = put(g, geo('Cylinder', 0.09, 0.09, 0.9, 8), mat(LINEN), 0, 0.28, 1.1); roll.rotation.z = Math.PI / 2;
    for (let i = 0; i < 5; i++) box(g, mat(i === 1 || i === 3 ? PALETTE.red : BLACK), 0.36 + (i % 3) * 0.1, 0.035, 0.02, -0.06, 0.42 + i * 0.1, 1.08); for (let i = 0; i < 5; i++) box(g, mat(i === 2 ? PALETTE.red : BLACK), 0.42 + (i % 2) * 0.12, 0.012, 0.035, -0.04, 0.935, 0.2 + i * 0.15);
    candle(g, -0.85, 0.91, 0.4); candle(g, 0.9, 0.91, 0.3); drum(g, mat(BLACK), 0.08, 0.1, 0.13, 0.62, 0.91, 0.7, 8); lamp(-0.4, 1.9, 1.3, 9);
    return { sky: 'room', from: [0, 2.8, 6.2], look: [0, 1.35, 0] };
  },
  march(g) {
    [[GREY, 1.35, -3.4, -0.1, 1.95], [CROWN, -1.35, -3.4, 0.1, 1.95], [THORN, 0.85, 0.6, -0.12, 1.6], [SALT, -0.85, 0.6, 0.12, 1.6]].forEach(([h, x, z, t, k]) => { troop(g, h, x, z, t, 3, 2, 0.72); pole(g, h, x - 0.35, z - 0.5, k); });
    for (const [x, z, k] of [[-4, -13, 6], [1, -16, 8], [5, -13, 6]]) roof(g, mat(mix(INK, PALETTE.red, 0.22)), k * 0.7, k * 0.8, x, 0, z, 5, x); glow(g, 0, 1.6, -9, 7, PALETTE.red, 0.3);
    return { sky: 'fire', from: [0, 3.3, 8.6], look: [0, 1.5, -1] };
  },
  // Those who bring the rumours
  whisper(g, h) {
    room(g, -2.4, false); const a = put(g, geo('Torus', 0.95, 0.16, 6, 16, Math.PI), mat(ROCK), -0.2, 2, -2.1); for (const s of [-0.95, 0.95]) box(g, mat(ROCK), 0.3, 2, 0.3, s - 0.2, 0, -2.1); box(g, mat(BLACK), 1.65, 2.4, 0.05, -0.2, 0, -2.2); a.castShadow = false;
    person(g, houseColor(h), -0.5, 0.2, { hood: true, turn: 1, arms: [0.3, 1.2] }); person(g, WOOD, 0.62, 0.3, { turn: -1.1, arms: [1, 0.3], k: 1.04, hair: BLACK });
    drum(g, mat(WOOD), 0.03, 0.03, 0.9, 1.35, 2.3, -1.6, 4); box(g, mat(PALETTE.yellow, 1.2), 0.2, 0.3, 0.2, 1.35, 2, -1.6); box(g, mat(BLACK), 0.28, 0.06, 0.28, 1.35, 2.3, -1.6); glow(g, 1.35, 2.15, -1.4, 2.6, PALETTE.yellow, 0.7); lamp(1, 2.3, 0.5, 9, PALETTE.yellow);
    return { sky: 'room', from: [0.1, 2.1, 6.6], look: [0.1, 1.35, 0] };
  },
  dress(g, h) {
    room(g); hang(g, h, 1.15, 2.3, -1.95, 0.8); drum(g, mat(WOOD), 0.05, 0.3, 0.5, 0.5, 0, -0.2, 8); drum(g, mat(LINEN), 0.2, 0.75, 1.15, 0.5, 0.35, -0.2, 12); put(g, geo('Sphere', 0.25, 10, 7), mat(LINEN), 0.5, 1.55, -0.2).scale.y = 0.9; drum(g, mat(WOOD), 0.05, 0.06, 0.25, 0.5, 1.75, -0.2, 6); drum(g, mat(houseColor(h)), 0.26, 0.28, 0.09, 0.5, 1.33, -0.2, 10);
    person(g, WOOD, -0.65, 0.5, { turn: 1.9, low: 0.35, arms: [1.4, 1.1], hair: ROCK }); board(at(g, -1.35, -1.1), 0.9, 0.7); candle(g, -1.35, 0.91, -1.1); lamp(-0.7, 2.1, 0.9, 9);
    return { sky: 'room', from: [0, 2.3, 6.2], look: [0, 1.3, 0] };
  },
  shore(g) {
    water(g, -30.4); const b = ship(g, -0.7, -1.9, 0.9, 0.75, WOOD, { sail: false }); b.position.y = 0.05;
    person(g, SEA_BLUE, 0.55, 0.6, { turn: -0.5, hair: ROCK, arms: [1.2, 1.2] }); const net = put(g, geo('Icosahedron', 0.4, 1), matte({ color: GRAIN, wireframe: true }), -0.65, 0.2, 1.4); net.scale.set(1.3, 0.5, 1);
    const veil = roof(g, mat(LINEN), 0.34, 0.75, 0.32, 0.45, 1.12, 8); veil.rotation.x = 0.2; ship(g, 2.4, -14, 0.8, 1, houseColor(SALT));
    return { sky: 'dusk' };
  },
  bandits(g) {
    const rag = mix(BANDIT_COLOR, INK, 0.25); roof(g, mat(HIDE), 1.4, 1.9, -1.1, 0, -2.6, 5, 0.4); roof(g, mat(BLACK), 0.45, 1, -0.85, 0, -1.65, 3, 0.2); roof(g, mat(mix(HIDE, INK, 0.3)), 1.1, 1.6, 1.7, 0, -3.4, 5, 0.9); fire(g, 0.2, 0.5, 0.7); lamp(0.2, 1.1, 1.2, 12);
    person(g, rag, -0.95, 0.7, { turn: 1.1, arms: [1, 1.3], hood: true }); person(g, mix(rag, WOOD, 0.5), 1.15, 0.3, { turn: -0.9, arms: [0.4, 1.9], hair: BLACK }); person(g, mix(rag, INK, 0.3), 0.35, -0.8, { turn: 0.1, arms: [0.3, 0.3], hood: true });
    box(g, mat(WOOD), 0.6, 0.4, 0.42, -0.35, 0, 1.75, 0.4); put(g, geo('Icosahedron', 0.27, 0), mat(GRAIN), 0.45, 0.22, 1.7); put(g, geo('Icosahedron', 0.24, 0), mat(GRAIN), 0.9, 0.2, 1.5); box(g, mat(STEEL), 0.07, 0.04, 1, 1.3, 0.02, 1.6, 0.8);
    for (const [x, z, k] of [[-2.3, -4.6, 2.2], [0.2, -5.5, 2.3], [2.5, -5.2, 2.1], [-0.9, -7.2, 2.5]]) pine(g, x, z, k);
    return { sky: 'night', look: [0, 1.15, 0] };
  },
  camp(g, h) {
    const t = roof(g, mat(houseColor(h)), 1.5, 2.2, 1, 0, -2.4, 5, 0.3); t.castShadow = true; roof(g, mat(BLACK), 0.5, 1.2, 0.75, 0, -1.35, 3, 0.2); fire(g, 0.35, 0.8, 0.6); for (const a of [0, 1.05, 2.1]) { const l = put(g, geo('Cylinder', 0.07, 0.07, 0.9, 5), mat(WOOD), 0.35, 0.07, 0.8); l.rotation.set(Math.PI / 2, 0, a); } lamp(0.3, 1.1, 1.4, 12);
    person(g, houseColor(h), -0.7, 0.5, { turn: 0.9, arms: [1, 1.2], low: 0.4 }); put(g, geo('Sphere', 0.215, 10, 7), mat(STEEL), -1.1, 0.16, 1.4); box(g, mat(STEEL), 0.08, 0.04, 1.1, -0.45, 0.02, 1.7, 1.2);
    for (const [x, z, k] of [[-2.2, -4, 2], [-0.8, -5.5, 2.2], [2.8, -5, 2.1], [0.8, -7, 2.4]]) pine(g, x, z, k);
    return { sky: 'night', look: [0, 1.2, 0] };
  },
  cart(g, h) { road(g, 2.4, -0.12); horse(g, 0.75, 0.5, -0.5, WOOD); wagon(g, 1.65, -1.6, -0.55, GRAIN); person(g, GRAIN, -0.75, 1, { turn: 0.5, arms: [0.2, 1.5] }); pole(g, h, -1.7, -2.5, 1.5); house(g, -1.6, -6, 0.4, 1.2); pine(g, 0.6, -7, 2); return { sky: 'day' }; },
  inn(g, h) {
    room(g); board(g, 2.6, 1, 0.55); person(g, houseColor(h), -0.7, -0.4, { turn: 0.35, arms: [0.8, 2.5], hair: WOOD }); mug(g, -0.33, 1.85, -0.1); person(g, houseColor(h), 0.75, -0.4, { turn: -0.6, arms: [1, 0.8], hair: BLACK }); mug(g, 0.45, 0.91, 0.6); mug(g, -0.95, 0.91, 0.75); mug(g, 1.05, 0.91, 0.8);
    for (const x of [0.6, 1.4]) { const b = put(g, geo('Cylinder', 0.36, 0.36, 0.8, 10), mat(WOOD), x, 0.4, -1.6); b.rotation.x = Math.PI / 2; } candle(g, 0, 0.91, 0.5); hang(g, h, 0.9, 2.4, -1.95, 0.75); lamp(0.1, 2, 1.2, 10);
    return { sky: 'room', from: [0, 2.6, 6.4], look: [0, 1.35, 0] };
  },
  sickbed(g, h) {
    room(g); box(g, mat(WOOD), 2.4, 0.4, 1, 0.1, 0.1, 0.6); box(g, mat(LINEN), 2.3, 0.16, 0.95, 0.1, 0.5, 0.6); const o = person(g, houseColor(h), 1, 0.6, { hair: BLACK }); o.children[0].rotation.z = Math.PI / 2; o.children[0].position.y = 0.88; box(g, mat(LINEN), 0.5, 0.18, 0.7, -0.75, 0.62, 0.6);
    person(g, mix(PALETTE.green, INK, 0.45), -0.3, -0.6, { turn: 0.1, arms: [1, 1.1], hair: ROCK }); drum(g, mat(PALETTE.green, 0.5), 0.09, 0.09, 0.2, -0.12, 1.28, 0.02, 7); candle(g, 1.35, 1, -0.9); board(at(g, 1.35, -0.9), 0.6, 0.5); hang(g, h, 0.55, 2.4, -1.95, 0.75); lamp(0.8, 2, 1.2, 9);
    return { sky: 'room', from: [0, 2.7, 6.2], look: [0, 1.25, 0] };
  },
  graves(g, h) {
    for (let r = 0; r < 4; r++) for (let i = 0; i < 4; i++) { if (r === 0 && i > 1) continue; const x = -1.7 + i * 1.1 + (r % 2) * 0.35, z = 0.9 - r * 1.5; box(g, mat(ROCK), 0.42, 0.6 + (i % 2) * 0.14, 0.13, x, 0, z).rotation.z = Math.sin(i * 5 + r) * 0.1; const m = put(g, geo('Sphere', 0.4, 8, 5), mat(mix(WOOD, INK, 0.3)), x, 0, z + 0.55); m.scale.set(0.7, 0.35, 1.2); }
    person(g, WOOD, 0.75, 0.7, { turn: -0.5, arms: [0.9, 1.1], hood: true }); const s = drum(g, mat(WOOD), 0.03, 0.03, 1.4, 0.5, 0.1, 1.2, 5); s.rotation.z = 0.25; box(g, mat(STEEL), 0.26, 0.36, 0.04, 0.68, 0, 1.2); pole(g, h, -1.75, 0.3, 1.3); pine(g, 2.2, -5, 2, true); pine(g, -2.2, -6.5, 2.2, true);
    glow(g, 1.1, 4.6, -12, 3.4, LINEN, 0.6); put(g, geo('Sphere', 0.6, 14, 10), mat(LINEN, 0.9), 1.1, 4.6, -12).castShadow = false;
    return { sky: 'night' };
  },
  sails(g) { water(g, -29.5); ship(g, -0.5, -3.2, 0.45, 1.15, houseColor(THORN)); ship(g, 1.9, -7.5, 0.45, 1.1, houseColor(THORN)); ship(g, -2.4, -11, 0.45, 1.1, houseColor(THORN)); ship(g, 1.2, -16, 0.45, 1.1, houseColor(THORN)); person(g, WOOD, 0.95, 1.2, { turn: 2.7, arms: [0.3, 2.3] }); return { sky: 'day', from: [0, 2.6, 8] }; },
  door(g, h, k) {
    room(g, -2.4, false); board(at(g, 0.55, -1.4), 1.5, 0.6); person(g, houseColor(h), 0.1, -1.75, { crown: true, turn: 0.5, k: 0.9 }); person(g, houseColor(k), 1.05, -1.75, { hair: LINEN, turn: -0.5, k: 0.9 }); candle(g, 0.55, 0.91, -1.3);
    box(g, mat(mix(INK, '#ffffff', 0.13)), 2, 5, 0.3, -1.45, 0, 0.1); box(g, mat(mix(INK, '#ffffff', 0.13)), 1.2, 5, 0.3, 2.1, 0, 0.1); box(g, mat(mix(INK, '#ffffff', 0.13)), 3, 2, 0.3, 0.5, 2.75, 0.1); box(g, mat(WOOD), 0.14, 2.75, 0.4, -0.42, 0, 0.1); box(g, mat(WOOD), 0.14, 2.75, 0.4, 1.46, 0, 0.1);
    person(g, GRAIN, -0.85, 0.75, { turn: 1.9, arms: [0.4, 1.7], hair: WOOD }); lamp(0.55, 2, -0.6, 9);
    return { sky: 'room', from: [0, 1.9, 6.3], look: [0, 1.35, 0] };
  },
  rider(g, h) { road(g, 2.6, 0.15); horse(g, 0.1, 0.2, -0.75, mix(WOOD, INK, 0.35)); person(g, houseColor(h), 0.13, 0.12, { turn: -0.75, y: 1.02, k: 0.8, helmet: true, arms: [0.9, 0.9] }); drum(g, mat(WOOD), 0.03, 0.03, 1.4, 0.55, 1.2, -0.1, 5); banner(g, houseColor(h), 0.55, 2, -0.1, 0.75); for (const [x, z, k] of [[-2.2, -4, 1.9], [2.2, -3.5, 1.8], [-1.2, -7, 2.2], [1.4, -8, 2.3]]) pine(g, x, z, k); keep(g, h, 0.1, -19, 0.8, 0); return { sky: 'dusk', from: [0, 2.1, 7.4], look: [0, 1.5, 0] }; },
  refugees(g, burning) {
    road(g, 2.4, 0.08); if (burning) { house(g, -1.6, -5.5, 0.4, 1.3); fire(g, -1.6, -5, 1.4, 1.2); smoke(g, -1.5, 3.4, -6, 1.1); house(g, 1.9, -8, -0.3, 1.2); fire(g, 1.9, -7.5, 1.2, 1.1); } else { pine(g, -2.1, -4.5, 2, true); pine(g, 1.9, -6, 2.1, true); house(g, 0, -8, 0.2, 1.3); }
    person(g, WOOD, -0.65, 1, { turn: 0.25, arms: [0.3, 1.1], hair: ROCK }); person(g, GRAIN, 0.2, 0.7, { turn: -0.1, hood: true }); person(g, mix(PALETTE.green, INK, 0.5), 0.75, 1.4, { k: 0.62, turn: -0.1 }); person(g, LINEN, -0.2, 1.7, { k: 0.52, turn: 0.2, hair: BLACK }); wagon(g, 0.9, -1.3, 0.15, LINEN);
    return { sky: burning ? 'fire' : 'gloom' };
  },
  mill(g) {
    drum(g, mat(ROCK), 0.75, 1.15, 3, 0.4, 0, -2, 9); roof(g, mat(WOOD), 0.98, 0.95, 0.4, 3, -2, 9); box(g, mat(BLACK), 0.45, 0.85, 0.1, 0.4, 0, -0.95); for (let i = 0; i < 4; i++) { const a = new THREE.Group(); a.position.set(0.4, 2.75, -0.95); a.rotation.z = i * Math.PI / 2 + 0.4; g.add(a); box(a, mat(WOOD), 0.08, 1.75, 0.06, 0, 0, 0); box(a, mat(LINEN), 0.42, 1.3, 0.03, 0.22, 0.38, 0); }
    person(g, LINEN, -0.75, 1, { turn: 0.4, arms: [0.8, 1], hair: ROCK }); put(g, geo('Sphere', 0.32, 7, 5), mat(GRAIN), 0.35, 0.24, 1.2); put(g, geo('Sphere', 0.32, 7, 5), mat(BLACK), 0.95, 0.24, 1); for (let i = 0; i < 12; i++) drum(g, mat(BLACK), 0.02, 0.04, 0.5, -2.2 + (i % 6) * 0.25, 0, -0.6 - Math.floor(i / 6) * 0.7, 4).rotation.z = Math.sin(i * 3) * 0.4;
    return { sky: 'gloom', from: [0, 2.2, 8.2], look: [0, 1.7, 0] };
  },
  forge(g) {
    room(g, -2.2, false); box(g, mat(ROCK), 1.7, 1, 0.9, 0.7, 0, -1.5); box(g, mat(ROCK), 1.7, 2.6, 0.5, 0.7, 2, -1.7); fire(g, 0.7, -1.3, 0.65, 1); lamp(0.5, 1.9, 0.4, 8);
    drum(g, mat(WOOD), 0.3, 0.34, 0.6, 0.25, 0, 0.8, 8); box(g, mat(STEEL), 0.8, 0.22, 0.32, 0.25, 0.68, 0.8); box(g, mat(STEEL), 0.34, 0.1, 0.24, 0.25, 0.59, 0.8); box(g, mat(PALETTE.orange, 1.2), 0.75, 0.05, 0.09, 0.45, 0.9, 0.8); glow(g, 0.45, 0.95, 0.9, 1.1);
    person(g, WOOD, -0.6, 0.6, { turn: 1.2, arms: [0.8, 2.3], hair: BLACK, k: 1.08 }); drum(g, mat(WOOD), 0.03, 0.03, 0.5, -0.33, 1.95, 0.25, 5); box(g, mat(STEEL), 0.3, 0.18, 0.18, -0.33, 2.4, 0.25);
    HOUSES.forEach((_, h) => { const s = drum(g, mat(houseColor(h)), 0.3, 0.3, 0.07, -1.55 + (h % 2) * 0.72, 2 + Math.floor(h / 2) * 0.75, -1.98, 12); s.rotation.x = Math.PI / 2; });
    return { sky: 'room', from: [0, 2.1, 6.6], look: [0, 1.45, 0] };
  },
  // A castle you broke, and the same castle under repair
  ruin(g, h) {
    const k = keep(g, h, 0.1, -5.4, 0.62, 0); k.scale.y *= 0.42; k.rotation.z = 0.06; fire(g, -1.3, -3, 1.1, 0.6); fire(g, 1.2, -2.6, 0.8, 0.3); smoke(g, -1.3, 2.4, -3.8, 1); smoke(g, 1.5, 2, -4.4, 0.8); road(g, 1.3);
    for (let i = 0; i < 9; i++) put(g, geo('Dodecahedron', 0.2 + (i % 3) * 0.09, 0), mat(ROCK), Math.sin(i * 2.4) * 2.1, 0.12, -1.6 + Math.cos(i * 1.7) * 1.1, i);
    const mast = at(g, 0.9, 0.9); mast.rotation.z = -1.1; pole(mast, h, 0, 0, 1.7); person(g, SEA_BLUE, -0.6, 1.5, { turn: 2.9, arms: [2.6, 0.3] });
    return { sky: 'fire', from: [0, 2.8, 8.6], look: [0, 1.6, 0] };
  },
  rebuilt(g, h) {
    keep(g, h, 0.2, -5.2, 0.62, 0); road(g, 1.3);
    for (const x of [-1.6, -0.8, 1.4, 2.2]) box(g, mat(WOOD), 0.07, 3.2, 0.07, x, 0, -2.7);
    for (const [x, y] of [[-1.2, 1.1], [-1.2, 2.2], [1.8, 1.3], [1.8, 2.5]]) box(g, mat(WOOD), 1.1, 0.07, 0.5, x, y, -2.7);
    person(g, houseColor(h), 0.1, 0.9, { crown: true, k: 1.1, arms: [2.5, 0.3] }); pole(g, h, 0.75, 0.6, 1.8); person(g, WOOD, -1.2, 1.6, { turn: 2.4, arms: [2.3, 2.1], k: 0.95 });
    for (let i = 0; i < 5; i++) box(g, mat(ROCK), 0.34, 0.22, 0.26, 1.25 + (i % 3) * 0.36, Math.floor(i / 3) * 0.22, 1.7);
    return { sky: 'day', from: [0, 2.6, 8.6], look: [0, 1.6, 0] };
  },
  castle(g, h) { keep(g, h, 0.2, -5, 0.62, 0); glow(g, 0.2, 2.6, -2.2, 5.5, PALETTE.yellow, 0.35); road(g, 1.3); troop(g, h, -0.55, 0.9, Math.PI, 2, 2, 0.6); person(g, houseColor(h), 0.85, 1.6, { turn: 2.7, hood: true, arms: [0.2, 1.4] }); for (const [x, z, k] of [[-2.7, -3, 1.6], [2.9, -3.4, 1.7]]) pine(g, x, z, k); return { sky: 'night', from: [0, 2.8, 8.6], look: [0, 1.7, 0] }; },
};

// Renders a scene with the game's own renderer, off to the side, and copies it onto the card.
let _stage = null;
function paintCard(picture) {
  const art = $('cardart'), [name, ...who] = picture ?? [], known = Boolean(PICTURES[name]);
  art.hidden = !known; art.parentElement.classList.toggle('plain', !known);
  if (!known) return;
  if (!_stage) {
    const s = new THREE.Scene(), hemi = new THREE.HemisphereLight('#ffffff', INK, 1), key = new THREE.DirectionalLight('#ffffff', 1);
    key.position.set(-5, 8, 6); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.normalBias = 0.03; key.shadow.bias = -0.001;
    Object.assign(key.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 30 });
    const points = [0, 1].map(() => new THREE.PointLight('#ffffff', 0, 14, 1.6));
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), matte({ roughness: 1 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
    s.add(hemi, key, floor, ...points); s.fog = new THREE.Fog('#000000', 9, 34);
    const paper = document.createElement('canvas'); paper.width = 2; paper.height = 256;
    s.background = new THREE.CanvasTexture(paper); s.background.colorSpace = THREE.SRGBColorSpace;
    _stage = { s, hemi, key, points, floor, paper, eye: new THREE.PerspectiveCamera(35, 1, 0.1, 80) };
  }
  const { s, hemi, key, points, floor, paper, eye } = _stage, g = new THREE.Group(), waving = flags.length;
  lamps.length = 0;
  const { sky, from = [0, 2.4, 7.8], look = [0, 1.45, 0] } = PICTURES[name](g, ...who);
  const [top, low, ground, sunlight] = MOOD_SKIES[sky], k = paper.getContext('2d'), fade = k.createLinearGradient(0, 0, 0, 256);
  fade.addColorStop(0, '#' + top.getHexString()); fade.addColorStop(0.62, '#' + low.getHexString()); fade.addColorStop(1, '#' + low.getHexString());
  k.fillStyle = fade; k.fillRect(0, 0, 2, 256); s.background.needsUpdate = true;
  s.fog.color.copy(low); floor.material.color.copy(ground); hemi.intensity = 0.35 + sunlight * 0.45; key.intensity = sunlight * 1.5; key.color.copy(mix('#ffffff', low, 0.25));
  points.forEach((p, i) => { const l = lamps[i]; p.intensity = l?.power ?? 0; if (l) { p.position.set(l.x, l.y, l.z); p.color.set(l.color); } });
  s.add(g);
  // As large as the card shows it, but never larger than the canvas it is rendered on.
  const canvas = renderer.domElement, dpr = renderer.getPixelRatio(), fit = Math.min(1, innerWidth / art.clientWidth, innerHeight / art.clientHeight), w = Math.floor(art.clientWidth * fit), h = Math.floor(art.clientHeight * fit);
  if (w > 0 && h > 0) {
    // Scenes are composed for a tall picture; a wide one sees the same height, a narrow one steps back.
    eye.aspect = w / h; eye.position.set(...from); eye.lookAt(...look); eye.fov = eye.aspect < 0.72 ? 2 * Math.atan(Math.tan(0.3054) * 0.72 / eye.aspect) * 57.2958 : 35; eye.updateProjectionMatrix();
    renderer.setRenderTarget(null); renderer.setViewport(0, 0, w, h); renderer.setScissor(0, 0, w, h); renderer.setScissorTest(true);
    renderer.render(s, eye);
    art.width = Math.floor(w * dpr); art.height = Math.floor(h * dpr);
    art.getContext('2d').drawImage(canvas, 0, canvas.height - art.height, art.width, art.height, 0, 0, art.width, art.height);
    renderer.setScissorTest(false); renderer.setViewport(0, 0, innerWidth, innerHeight);
  }
  s.remove(g); flags.length = waving;
  const sharedGeo = new Set(_geos.values()), sharedMat = new Set(_mats.values());
  g.traverse(o => { if (o.isMesh && !sharedGeo.has(o.geometry)) o.geometry.dispose(); if (o.material && !sharedMat.has(o.material)) o.material.dispose(); });
}
