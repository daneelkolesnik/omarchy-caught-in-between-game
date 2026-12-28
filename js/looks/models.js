'use strict';

// =============================================================================
// LOOKS
// =============================================================================
const mix = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t);
const dark = PALETTE.mode === 'dark';
const COLORS = {
  ground: mix(mix(PALETTE.background, PALETTE.foreground, dark ? 0.07 : 0.1), PALETTE.green, dark ? 0.09 : 0.16),
  land: mix(mix(PALETTE.background, PALETTE.foreground, dark ? 0.12 : 0.03), PALETTE.green, dark ? 0.2 : 0.28),
  road: mix(mix(PALETTE.background, PALETTE.foreground, dark ? 0.42 : 0.2), PALETTE.yellow, 0.24),
  stone: mix(PALETTE.background, PALETTE.foreground, dark ? 0.55 : 0.34),
  shade: mix(PALETTE.background, PALETTE.foreground, dark ? 0.26 : 0.55),
  wood: mix(mix(PALETTE.background, PALETTE.foreground, 0.35), PALETTE.orange, 0.4),
  tree: mix(PALETTE.background, PALETTE.green, dark ? 0.32 : 0.6),
  water: mix(PALETTE.background, PALETTE.cyan, dark ? 0.3 : 0.45),
  you: mix(PALETTE.green, dark ? '#ffffff' : '#000000', dark ? 0.25 : 0.12),
};
COLORS.youHex = '#' + COLORS.you.getHexString(); COLORS.stoneHex = '#' + COLORS.stone.getHexString(); COLORS.roadHex = '#' + COLORS.road.getHexString();
// Plain shapes need no shine, and this kind of material takes far less of a weak graphics chip than MeshStandardMaterial.
const matte = ({ roughness, ...rest } = {}) => new THREE.MeshLambertMaterial(rest);
const _mats = new Map();
function mat(color, glow = 0) {
  const c = new THREE.Color(color), key = c.getHexString() + glow;
  if (!_mats.has(key)) _mats.set(key, matte({ color: c, roughness: 0.85, flatShading: true, emissive: glow ? c : '#000000', emissiveIntensity: glow }));
  return _mats.get(key);
}
const _geos = new Map();
const geo = (kind, ...a) => { const k = kind + a.join(); if (!_geos.has(k)) _geos.set(k, new THREE[kind + 'Geometry'](...finer(kind, a))); return _geos.get(k); };
function put(parent, geometry, material, x = 0, y = 0, z = 0, ry = 0) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}
const box = (p, m, w, h, d, x, y, z, ry) => put(p, geo('Box', w, h, d), m, x, y + h / 2, z, ry);
const drum = (p, m, r1, r2, h, x, y, z, n = 8, ry = 0) => put(p, geo('Cylinder', r1, r2, h, n), m, x, y + h / 2, z, ry);
const roof = (p, m, r, h, x, y, z, n = 8, ry = 0) => put(p, geo('Cone', r, h, n), m, x, y + h / 2, z, ry);
const windows = () => mat(PALETTE.yellow, dark ? 1.3 : 0.2);

function makeFlag(color) {
  const g = new THREE.Group();
  put(g, geo('Cylinder', 0.05, 0.06, 2.5, 6), mat(COLORS.wood), 0, 1.25, 0);
  const cloth = put(g, new THREE.PlaneGeometry(1.15, 0.72, 8, 1), matte({ color, side: THREE.DoubleSide, emissive: color, emissiveIntensity: dark ? 0.45 : 0.1 }), 0.6, 2.1, 0);
  g.userData.cloth = cloth;
  put(g, geo('Torus', 0.62, 0.05, 5, 24), mat(COLORS.you, 0.5), 0, 0.06, 0).rotation.x = Math.PI / 2;
  flags.push(cloth);
  return g;
}
const flags = [];
function banner(p, color, x, y, z, size = 1) {
  drum(p, mat(COLORS.wood), 0.04 * size, 0.05 * size, 1.5 * size, x, y, z, 5);
  const cloth = put(p, new THREE.PlaneGeometry(0.95 * size, 0.55 * size, 6, 1), matte({ color, side: THREE.DoubleSide, emissive: color, emissiveIntensity: dark ? 0.35 : 0.05 }), x + 0.5 * size, y + 1.2 * size, z);
  flags.push(cloth);
}
function crenels(p, m, w, d, x, y, z, n) { for (let i = 0; i < n; i++) box(p, m, w / n * 0.55, 0.32, d, x - w / 2 + (i + 0.5) * w / n, y, z); }

// What a building is made of says its level: timber, then stone, then pale stone with gold at the corners.
const frameOf = level => mat([mix(COLORS.wood, PALETTE.background, dark ? 0.28 : 0.1), COLORS.stone, mix(COLORS.stone, PALETTE.foreground, 0.4)][level]);
function buildRuin(h) {
  const g = new THREE.Group(), s = mat(mix(COLORS.stone, HOUSES[h].color, 0.2)), w = mat(COLORS.wood);
  drum(g, s, 0.6, 0.68, 0.4, 0, 0, 0, 6);
  for (const [x, z, k] of [[-0.8, 0.4, 0.26], [0.75, 0.5, 0.22], [0.3, -0.85, 0.3]]) put(g, geo('Dodecahedron', k, 0), s, x, k * 0.4, z, x);
  for (const [x, z, r] of [[-0.5, -0.6, 0.6], [0.7, -0.1, -0.7]]) box(g, w, 1, 0.09, 0.14, x, 0.05, z, r);
  return g;
}
// What lies around a castle you broke. The castle itself is only pressed flat, see drawKeeps().
function buildRubble(h) {
  const g = new THREE.Group(), s = mat(mix(COLORS.stone, HOUSES[h].color, 0.13)), w = mat(COLORS.wood);
  for (let i = 0; i < 16; i++) { const a = i * 2.4, d = 2.6 + (i % 4) * 0.8, k = 0.35 + (i % 3) * 0.2; put(g, geo('Dodecahedron', k, 0), s, Math.cos(a) * d, k * 0.4, Math.sin(a) * d, i); }
  const soot = mat(mix(COLORS.shade, '#000000', 0.45)), ember = mat(PALETTE.orange, 1.1);
  for (let i = 0; i < 20; i++) { const a = i * 2.4, d = 0.4 + (i % 5) * 0.62, k = 0.5 + (i % 4) * 0.2; put(g, geo('Dodecahedron', k, 0), i % 3 ? soot : s, Math.cos(a) * d, 1.35 - d * 0.28, Math.sin(a) * d, i); }
  for (let i = 0; i < 7; i++) { const a = i * 0.9, b = box(g, soot, 0.16, 2.3, 0.16, Math.cos(a) * (1 + i % 3), 0.7, Math.sin(a) * (1 + i % 3)); b.rotation.set(Math.sin(i * 2) * 0.7, 0, Math.cos(i * 3) * 0.7); }
  for (let i = 0; i < 6; i++) put(g, geo('Octahedron', 0.2), ember, Math.cos(i * 1.05 + 0.4) * 2.1, 1.15, Math.sin(i * 1.05 + 0.4) * 2.1, i);
  for (let i = 0; i < 6; i++) box(g, w, 1.8, 0.12, 0.18, Math.cos(i * 1.9) * 3, 0.1, Math.sin(i * 1.9) * 3, i);
  g.position.set(CASTLES[h][0], 0, CASTLES[h][1]);
  return g;
}
function buildCottage(h) {
  const g = new THREE.Group();
  box(g, mat(mix(COLORS.stone, HOUSES[h].color, 0.1)), 0.95, 0.55, 0.75, 0, 0, 0);
  const r = put(g, geo('Cylinder', 0.58, 0.58, 1.1, 3), mat(mix(HOUSES[h].color, PALETTE.background, 0.25)), 0, 0.76, 0); r.rotation.order = 'YZX'; r.rotation.set(0, 0, Math.PI / 2); r.scale.set(0.7, 1, 1);
  box(g, windows(), 0.16, 0.18, 0.05, 0.2, 0.18, 0.37);
  return g;
}

function buildCastle(h) {
  const g = new THREE.Group(), c = HOUSES[h].color, s = mat(mix(COLORS.stone, c, 0.13)), t = mat(COLORS.shade), r = mat(mix(c, PALETTE.background, 0.12)), w = windows();
  const gate = (z, y = 0, k = 1) => { box(g, t, 1.5 * k, 1.75 * k, 0.4, 0, y, z); box(g, mat(PALETTE.background), 0.9 * k, 1.3 * k, 0.46, 0, y, z); };
  if (h === CROWN) {            // tiers of drums, like a crown on a hill
    drum(g, t, 4.3, 4.7, 0.9, 0, 0, 0, 14); drum(g, s, 3.5, 3.7, 1.5, 0, 0.9, 0, 14); drum(g, s, 2.6, 2.75, 1.3, 0, 2.4, 0, 12); drum(g, s, 1.7, 1.85, 1.3, 0, 3.7, 0, 10);
    put(g, new THREE.SphereGeometry(1.35, 12, 7, 0, Math.PI * 2, 0, Math.PI / 2), r, 0, 5, 0); roof(g, r, 0.22, 1.2, 0, 6.2, 0, 6);
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + 0.39; drum(g, s, 0.34, 0.38, 2.1, Math.cos(a) * 3.65, 0.9, Math.sin(a) * 3.65, 6); roof(g, r, 0.5, 0.7, Math.cos(a) * 3.65, 3, Math.sin(a) * 3.65, 6); }
    for (let i = 0; i < 12; i++) { const a = i * 0.5236; box(g, w, 0.16, 0.34, 0.1, Math.sin(a) * 2.68, 2.9, Math.cos(a) * 2.68, a); }
    gate(3.9, 0.3); banner(g, c, -1.6, 2.4, 3.1); banner(g, c, 1.3, 2.4, 3.1);
  } else if (h === GREY) {      // one long wall under a mountain
    for (const [x, z, k] of [[-3.5, -4.4, 1], [0.6, -5.4, 1.35], [4.6, -4.2, 0.95]]) { const m = roof(g, t, 3.6 * k, 6.2 * k, x, -0.3, z, 5, x); const cap = roof(g, mat(mix(PALETTE.foreground, PALETTE.background, dark ? 0 : 0.8)), 1.2 * k, 2.05 * k, x, -0.27 + 4.15 * k, z, 5, x); m.receiveShadow = cap.receiveShadow = false; }
    box(g, s, 8.6, 2.1, 1.5, 0, 0, 0); crenels(g, s, 8.4, 1.5, 0, 2.1, 0, 9);
    for (const x of [-4.4, 4.4]) { box(g, s, 1.8, 3.9, 1.9, x, 0, 0); crenels(g, s, 1.9, 1.95, x, 3.9, 0, 3); box(g, w, 0.24, 0.5, 0.08, x, 2.5, 0.96); }
    box(g, s, 2.4, 3.1, 1.8, 0, 0, 0); roof(g, r, 1.95, 1.2, 0, 3.1, 0, 4, Math.PI / 4);
    for (const x of [-2.6, 2.6]) box(g, w, 0.2, 0.4, 0.08, x, 1.1, 0.76);
    gate(0.95); banner(g, c, -4.4, 4.2, 0, 1.2); banner(g, c, 4.4, 4.2, 0, 1.2);
  } else if (h === THORN) {     // two thin spires on black rock
    for (let i = 0; i < 7; i++) { const a = i * 0.9; const k = put(g, geo('Dodecahedron', 1.5, 0), t, Math.cos(a) * 2.2, 0.1, Math.sin(a) * 2.2 + 0.2, a); k.scale.y = 0.7 + (i % 3) * 0.25; }
    drum(g, s, 1.7, 1.1, 2.6, 0, 1.1, 0, 6); box(g, s, 1.2, 0.7, 1.2, 0, 3.7, 0);
    for (const [x, z, k] of [[-1.15, 0.2, 1], [1.15, -0.2, 1.22]]) { drum(g, s, 0.42, 0.62, 3 * k, x, 3.2, z, 6); roof(g, r, 0.68, 2.5 * k, x, 3.2 + 3 * k, z, 6); box(g, w, 0.16, 0.5, 0.08, x, 4.8, z + 0.52); }
    for (let i = 0; i < 6; i++) { const a = i * 1.047; const th = roof(g, r, 0.2, 1.5, Math.cos(a) * 1.75, 2.9, Math.sin(a) * 1.75, 4); th.rotation.set(Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6); }
    gate(-2.3, 0, 1.05); banner(g, c, -2.4, 1.2, -1.6); banner(g, c, 1.8, 1.2, -1.6);
  } else {                      // a low sea fort with a longship at the quay
    box(g, t, 7.4, 0.5, 4.4, 0, 0, 0.3); box(g, s, 5, 1.5, 3, 0, 0.5, 0.3); crenels(g, s, 5, 0.4, 0, 2, -1, 6);
    for (const [x, z, k] of [[-2.8, -1, 1], [2.8, -1, 1.3], [2.8, 1.7, 0.9]]) { box(g, s, 1.4, 2.4 * k, 1.4, x, 0.5, z); roof(g, r, 1.25, 0.9, x, 0.5 + 2.4 * k, z, 4, Math.PI / 4); box(g, w, 0.2, 0.38, 0.08, x, 0.5 + 1.6 * k, z - 0.71); }
    const hull = put(g, geo('Cylinder', 0.55, 0.3, 3.6, 6), mat(COLORS.wood), -5.4, 0.15, 1.6); hull.rotation.set(Math.PI / 2, 0, 0); hull.scale.x = 1.1;
    drum(g, mat(COLORS.wood), 0.05, 0.06, 2.6, -5.4, 0.3, 1.6, 5); const sail = box(g, r, 1.9, 1.3, 0.07, -5.4, 1.4, 1.6, 0.3); sail.castShadow = false;
    gate(-1.3, 0.1); banner(g, c, -2.8, 3.7, -1); banner(g, c, 2.8, 4.4, -1);
  }
  g.position.set(CASTLES[h][0], 0, CASTLES[h][1]);
  g.rotation.y = CASTLE_BODY[h].turn; g.scale.setScalar(CASTLE_SIZE);      // the gate towards the road
  if (h === SALT) g.scale.x *= -1;                      // and the ship on the side of the sea
  return g;
}
