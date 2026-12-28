'use strict';

// ---- The buildings, one look for each level --------------------------------------------------------
// Level I is timber, II is stone, III is pale stone with gold. A level changes the shape too, so it can be told from afar.
// Towers have one shape at level I and three from level II on, see BRANCHES.
// `userData`: `top` turns to its target, `arm` throws, `glow` flickers. Everything on a plot stays within 0.85 of its middle.
const goldTrim = () => mat(PALETTE.yellow, dark ? 0.8 : 0.15);
const yours = () => mat(COLORS.you), timber = () => mat(COLORS.wood), shade = () => mat(COLORS.shade);
const paleWood = () => mat(mix(COLORS.wood, PALETTE.yellow, 0.35));
const gem = (g, x, y, z, k = 0.1) => put(g, geo('Octahedron', k), goldTrim(), x, y, z);
const around = (n, r, f, from = 0) => { for (let i = 0; i < n; i++) { const a = from + i / n * Math.PI * 2; f(Math.cos(a) * r, Math.sin(a) * r, a, i); } };
// A gabled roof on walls that end at height y; the ridge runs along x, or along z with `turn`.
function gable(g, m, r, length, x, y, z, turn = 0) {
  const o = put(g, geo('Cylinder', r, r, length, 3), m, x, y + r * 0.35, z);
  o.rotation.order = 'YZX'; o.rotation.set(0, turn, Math.PI / 2); o.scale.set(0.7, 1, 1);
  return o;
}
// Four leaning posts with braces, and a floor on top: every timber tower stands on this.
function scaffold(g, m, foot, head, h) {
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    const p = drum(g, m, 0.07, 0.09, h * 1.02, x * (foot + head) / 2, 0, z * (foot + head) / 2, 5), lean = Math.atan((foot - head) / h);
    p.rotation.set(-z * lean, 0, x * lean);
  }
  for (const k of [0.33, 0.7]) { const w = foot + (head - foot) * k; for (const s of [-1, 1]) { box(g, m, w * 2, 0.07, 0.06, 0, h * k, s * w); box(g, m, 0.06, 0.07, w * 2, s * w, h * k, 0); } }
  box(g, m, head * 2 + 0.35, 0.12, head * 2 + 0.35, 0, h, 0);
}
const merlons = (g, m, n, r, y, k = 0.2) => around(n, r, (x, z, a) => box(g, m, k, k * 1.2, k, x, y, z, -a));
const logs = (g, x, z, rows) => rows.forEach((n, row) => { for (let i = 0; i < n; i++) put(g, geo('Cylinder', 0.12, 0.12, 0.95, 7), paleWood(), x + (i - (n - 1) / 2) * 0.25, 0.12 + row * 0.22, z).rotation.x = Math.PI / 2; });

const models = {
  // A simple tower: a lookout on a timber frame, with a pile of rocks to throw.
  tower() {
    const g = new THREE.Group(), w = timber(), top = new THREE.Group(), arm = new THREE.Group();
    scaffold(g, w, 0.6, 0.48, 1.25);
    for (const s of [-1, 1]) { box(g, w, 1.2, 0.26, 0.07, 0, 1.37, s * 0.58); box(g, w, 0.07, 0.26, 1.2, s * 0.58, 1.37, 0); }
    for (const [x, y, z, k] of [[-0.36, 1.45, -0.34, 0.15], [-0.14, 1.44, -0.42, 0.13], [-0.4, 1.44, -0.1, 0.13], [-0.28, 1.62, -0.26, 0.13]]) put(g, geo('Dodecahedron', k, 0), mat(COLORS.stone), x, y, z, x * 9);
    for (const [x, z, k] of [[0.72, 0.6, 0.15], [0.56, 0.76, 0.12], [-0.7, 0.66, 0.13]]) put(g, geo('Dodecahedron', k, 0), mat(COLORS.stone), x, k * 0.6, z, x);
    top.position.y = 1.37; g.add(top); g.userData.top = top;
    drum(top, yours(), 0.13, 0.22, 0.5, 0, 0, 0, 6); put(top, geo('Sphere', 0.14, 7, 5), mat(mix(PALETTE.foreground, COLORS.stone, 0.4)), 0, 0.62, 0);
    arm.position.set(0.18, 0.42, 0); top.add(arm); g.userData.arm = arm;
    box(arm, yours(), 0.08, 0.42, 0.08, 0, 0, 0); put(arm, geo('Dodecahedron', 0.13, 0), mat(COLORS.stone), 0, 0.5, 0);
    banner(g, COLORS.you, 0.52, 1.4, -0.52, 0.5);
    return g;
  },
  archer(level = 1) {
    const g = new THREE.Group(), s = frameOf(level), w = timber();
    if (level === 1) {
      drum(g, s, 0.5, 0.66, 1.75, 0, 0, 0, 8); drum(g, w, 0.74, 0.58, 0.24, 0, 1.75, 0, 8);
      around(4, 0.54, (x, z) => box(g, w, 0.09, 0.5, 0.09, x, 1.98, z), 0.78); roof(g, yours(), 0.88, 0.78, 0, 2.45, 0, 8);
      box(g, windows(), 0.14, 0.3, 0.06, 0, 0.95, 0.56);
    } else {
      drum(g, s, 0.72, 0.82, 0.5, 0, 0, 0, 8); drum(g, s, 0.5, 0.62, 1.9, 0, 0.5, 0, 8); drum(g, shade(), 0.78, 0.56, 0.26, 0, 2.3, 0, 8); merlons(g, s, 8, 0.7, 2.56);
      drum(g, s, 0.36, 0.4, 0.7, 0, 2.5, 0, 8); roof(g, yours(), 0.58, 0.95, 0, 3.15, 0, 8); gem(g, 0, 4.18, 0, 0.12);
      around(4, 0.58, (x, z, a) => box(g, windows(), 0.13, 0.34, 0.07, x, 1.3, z, -a + Math.PI / 2), 0.78);
    }
    return g;
  },
  ballista(level = 1) {
    const g = new THREE.Group(), w = timber(), s = frameOf(level), top = new THREE.Group(), high = [0, 1.55, 2.05][level], k = [0, 1, 1.18][level];
    box(g, s, 1.15, high - 0.2, 1.15, 0, 0, 0); box(g, shade(), 1.35, 0.2, 1.35, 0, high - 0.2, 0);
    if (level === 1) box(g, windows(), 0.3, 0.3, 0.06, 0, 0.6, 0.57);
    else { box(g, s, 1.5, 0.55, 1.5, 0, 0, 0); for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { box(g, s, 0.3, high + 0.32, 0.3, x * 0.62, 0, z * 0.62); gem(g, x * 0.62, high + 0.43, z * 0.62); } box(g, yours(), 0.5, 0.75, 0.05, 0, 0.7, 0.6); }
    top.position.y = high + 0.32; top.scale.setScalar(k); g.add(top); g.userData.top = top;
    box(top, w, 0.18, 0.18, 1.5, 0, -0.1, 0.1); drum(top, shade(), 0.16, 0.22, 0.25, 0, -0.32, 0, 6);
    for (const x of [-1, 1]) { box(top, yours(), 0.85, 0.12, 0.12, x * 0.36, -0.06, 0.55, x * -0.4); if (level === 2) gem(top, x * 0.74, 0, 0.4, 0.09); }
    box(top, w, 0.7, 0.45, 0.07, 0, -0.05, 0.86);
    return g;
  },
  mangonel(level = 1) {
    const g = new THREE.Group(), w = timber(), s = frameOf(level), top = new THREE.Group(), arm = new THREE.Group(), high = [0, 0.8, 1.15][level];
    if (level === 1) { drum(g, s, 0.78, 0.86, high, 0, 0, 0, 6); }
    else { drum(g, s, 0.8, 0.88, high, 0, 0, 0, 8); drum(g, shade(), 0.86, 0.82, 0.12, 0, high - 0.12, 0, 8); merlons(g, s, 8, 0.77, high, 0.2); around(4, 0.84, (x, z) => gem(g, x, 0.65, z), 0.4); }
    top.position.y = high; top.scale.setScalar(level === 2 ? 1.15 : 1); g.add(top); g.userData.top = top;
    for (const x of [-0.38, 0.38]) box(top, w, 0.14, 0.7, 0.9, x, 0, 0); box(top, w, 0.9, 0.12, 0.12, 0, 0.62, 0);
    for (const x of [-0.38, 0.38]) box(top, shade(), 0.18, 0.12, 0.96, x, 0.3, 0);
    arm.position.y = 0.5; top.add(arm); g.userData.arm = arm;
    box(arm, w, 0.12, 0.12, 1.5, 0, 0, -0.35); drum(arm, yours(), 0.26, 0.16, 0.2, 0, 0.04, -1.05, 7); if (level === 2) box(arm, goldTrim(), 0.17, 0.17, 0.12, 0, 0, 0.3);
    return g;
  },
  tar(level = 0) {
    const g = new THREE.Group(), s = frameOf(level), hot = () => mat(PALETTE.orange, 1.1);
    const pot = (x, y, z, k) => { drum(g, shade(), 0.36 * k, 0.26 * k, 0.42 * k, x, y, z, 8); return drum(g, hot(), 0.3 * k, 0.3 * k, 0.05, x, y + 0.4 * k, z, 8); };
    if (level === 0) {
      drum(g, shade(), 0.7, 0.7, 0.05, 0, 0, 0, 10); around(9, 0.72, (x, z, a, i) => put(g, geo('Dodecahedron', 0.15 + i % 3 * 0.03, 0), mat(COLORS.stone), x, 0.08, z, a));
      for (let i = 0; i < 3; i++) { const a = i * 2.09, leg = drum(g, timber(), 0.05, 0.05, 1.5, Math.cos(a) * 0.36, 0.05, Math.sin(a) * 0.36, 5); leg.rotation.set(Math.sin(a) * -0.42, 0, Math.cos(a) * 0.42); }
      g.userData.glow = pot(0, 0.5, 0, 0.9);
    } else if (level === 1) {
      drum(g, s, 0.76, 0.84, 0.5, 0, 0, 0, 10); drum(g, hot(), 0.6, 0.6, 0.05, 0, 0.47, 0, 10);
      for (const x of [-0.62, 0.62]) box(g, timber(), 0.12, 1.55, 0.12, x, 0.3, 0); box(g, timber(), 1.4, 0.12, 0.12, 0, 1.8, 0); box(g, shade(), 0.04, 0.5, 0.04, 0, 1.35, 0);
      g.userData.glow = pot(0, 0.95, 0, 1);
    } else {
      drum(g, s, 0.84, 0.86, 0.45, 0, 0, 0, 12); drum(g, hot(), 0.72, 0.72, 0.05, 0, 0.42, 0, 12); drum(g, s, 0.34, 0.42, 1.15, 0, 0.2, 0, 8);
      around(4, 0.74, (x, z) => { box(g, s, 0.2, 0.85, 0.2, x, 0, z); roof(g, hot(), 0.13, 0.34, x, 0.85, z, 5); }, 0.78);
      drum(g, goldTrim(), 0.52, 0.52, 0.07, 0, 1.74, 0, 10); g.userData.glow = pot(0, 1.32, 0, 1.35);
    }
    return g;
  },
  beacon(level = 0) {
    const g = new THREE.Group(), s = frameOf(level), fire = (y, k) => { g.userData.glow = roof(g, mat(PALETTE.orange, 1.6), 0.38 * k, 0.85 * k, 0, y, 0, 6); };
    if (level === 0) {
      around(7, 0.34, (x, z, a) => { const l = drum(g, timber(), 0.06, 0.08, 1.35, x, 0, z, 5); l.rotation.set(-Math.sin(a) * 0.24, 0, Math.cos(a) * 0.24); });
      drum(g, shade(), 0.32, 0.24, 0.18, 0, 1.2, 0, 7); fire(1.32, 0.9); around(6, 0.66, (x, z, a) => put(g, geo('Dodecahedron', 0.13, 0), mat(COLORS.stone), x, 0.07, z, a));
    } else if (level === 1) { drum(g, s, 0.36, 0.64, 1.95, 0, 0, 0, 6); drum(g, shade(), 0.6, 0.36, 0.3, 0, 1.95, 0, 6); fire(2.2, 1); }
    else {
      drum(g, s, 0.74, 0.84, 0.4, 0, 0, 0, 8); drum(g, s, 0.4, 0.6, 2.1, 0, 0.4, 0, 8); drum(g, goldTrim(), 0.47, 0.5, 0.1, 0, 1.4, 0, 8); drum(g, shade(), 0.68, 0.42, 0.26, 0, 2.5, 0, 8);
      fire(2.74, 0.95); around(4, 0.52, (x, z) => box(g, s, 0.1, 0.95, 0.1, x, 2.76, z), 0.78); roof(g, yours(), 0.76, 0.55, 0, 3.7, 0, 8); gem(g, 0, 4.35, 0, 0.11);
    }
    return g;
  },
  farm(level = 0) {
    const g = new THREE.Group(), s = frameOf(level), crop = mat(mix(PALETTE.yellow, COLORS.land, 0.25));
    box(g, mat(mix(COLORS.wood, COLORS.land, 0.5)), 1.66, 0.07, 1.66, 0, 0, 0);
    if (level === 0) { for (let i = 0; i < 4; i++) box(g, crop, 0.16, 0.22, 1.35, -0.02 + i * 0.23, 0.07, 0); box(g, s, 0.55, 0.42, 0.62, -0.46, 0.05, -0.25); gable(g, paleWood(), 0.42, 0.75, -0.46, 0.46, -0.25, Math.PI / 2); }
    else if (level === 1) {
      for (let i = 0; i < 3; i++) box(g, crop, 0.18, 0.3, 1.4, 0.24 + i * 0.24, 0.07, 0);
      box(g, s, 0.72, 0.6, 1.05, -0.42, 0.05, -0.2); gable(g, yours(), 0.55, 1.2, -0.42, 0.64, -0.2, Math.PI / 2); box(g, timber(), 0.3, 0.42, 0.06, -0.42, 0.06, 0.34);
      drum(g, s, 0.2, 0.22, 1.05, -0.55, 0.05, 0.6, 8); roof(g, yours(), 0.28, 0.32, -0.55, 1.1, 0.6, 8);
    } else {
      for (let i = 0; i < 3; i++) box(g, crop, 0.17, 0.36, 0.95, 0.24 + i * 0.23, 0.07, 0.32);
      box(g, s, 0.75, 0.85, 1.1, -0.42, 0.05, 0.2); gable(g, yours(), 0.57, 1.25, -0.42, 0.89, 0.2, Math.PI / 2); box(g, windows(), 0.16, 0.2, 0.06, -0.42, 0.5, 0.75);
      drum(g, s, 0.26, 0.4, 1.6, 0.38, 0.05, -0.45, 8); roof(g, yours(), 0.38, 0.42, 0.38, 1.65, -0.45, 8); gem(g, 0.38, 2.14, -0.45, 0.08);
      const sails = new THREE.Group(); sails.position.set(0.38, 1.5, -0.1); g.add(sails); for (let i = 0; i < 4; i++) { const b = box(sails, i % 2 ? paleWood() : mat(COLORS.stone), 0.16, 0.8, 0.04, 0, 0, 0); b.position.set(Math.sin(i * 1.57 + 0.5) * 0.42, Math.cos(i * 1.57 + 0.5) * 0.42, 0); b.rotation.z = -(i * 1.57 + 0.5); } put(sails, geo('Octahedron', 0.1), goldTrim());
    }
    return g;
  },
  mine(level = 0) {
    const g = new THREE.Group(), w = timber(), s = frameOf(level), ore = (x, y, z, k = 0.15) => put(g, geo('Octahedron', k), mat(PALETTE.yellow, dark ? 0.7 : 0.15), x, y, z);
    const hill = put(g, geo('Dodecahedron', 0.78, 0), shade(), 0, 0.3, -0.12); hill.scale.set(1.05, [0.8, 0.95, 1.1][level], 0.9);
    const frame = level === 2 ? s : w, tall = [0.6, 0.72, 0.85][level];
    for (const x of [-0.3, 0.3]) box(g, frame, 0.14, tall, 0.16, x, 0, 0.62); box(g, frame, 0.86, 0.15, 0.2, 0, tall, 0.62); box(g, mat(PALETTE.background), 0.5, tall, 0.1, 0, 0, 0.58);
    ore(0.52, 0.55, 0.2); ore(-0.5, 0.65, 0.1);
    if (level) {
      for (const x of [-0.16, 0.16]) box(g, shade(), 0.05, 0.04, 0.35, x, 0, 0.8); ore(0.1, 1.02, -0.1);
      for (const s2 of [-1, 1]) { const leg = box(g, level === 2 ? s : w, 0.1, 1.5, 0.1, s2 * 0.3, 0.7, -0.2); leg.rotation.z = s2 * 0.24; }
      put(g, geo('Torus', 0.22, 0.05, 6, 14), level === 2 ? goldTrim() : shade(), 0, 2.15, -0.2);
    }
    if (level === 2) { box(g, s, 0.55, 0.6, 0.55, -0.55, 0, 0.42); roof(g, yours(), 0.5, 0.42, -0.55, 0.6, 0.42, 4, Math.PI / 4); box(g, shade(), 0.34, 0.2, 0.28, 0.6, 0.06, 0.6); for (const [x, z] of [[0.52, 0.55], [0.68, 0.62], [0.6, 0.68]]) ore(x, 0.33, z, 0.12); }
    return g;
  },
  barracks(level = 0) {
    const g = new THREE.Group(), s = frameOf(level), w = timber();
    if (level === 0) {           // a camp behind a fence of stakes
      for (const [x, z, r, l] of [[-0.35, -0.3, 0.52, 0.85], [0.42, -0.28, 0.44, 0.75]]) { const t = gable(g, yours(), r, l, x, 0.02, z, Math.PI / 2); t.scale.set(1, 1, 1); t.position.y = r * 0.5; }
      for (let i = 0; i < 8; i++) if (i !== 3 && i !== 4) { drum(g, w, 0.06, 0.07, 0.5, -0.77 + i * 0.22, 0, 0.72, 5); roof(g, w, 0.07, 0.12, -0.77 + i * 0.22, 0.5, 0.72, 5); }
      for (const x of [-0.8, 0.8]) for (let i = 0; i < 6; i++) drum(g, w, 0.05, 0.07, 0.5, x, 0, -0.75 + i * 0.25, 5);
      banner(g, COLORS.you, 0.05, 0.1, 0.3, 0.75);
    } else if (level === 1) {
      box(g, s, 1.55, 0.85, 1.1, 0, 0, -0.1); gable(g, yours(), 0.72, 1.7, 0, 0.84, -0.1);
      box(g, w, 0.4, 0.58, 0.08, 0, 0, 0.46); for (const x of [-0.5, 0.5]) { box(g, windows(), 0.18, 0.2, 0.06, x, 0.4, 0.45); box(g, w, 0.08, 0.85, 0.08, x * 1.5, 0, 0.47); }
    } else {
      box(g, s, 1.4, 1.15, 1.05, 0, 0, -0.1); crenels(g, s, 1.4, 1.05, 0, 1.15, -0.1, 5); box(g, s, 0.7, 0.7, 0.6, 0, 1.15, -0.15); roof(g, yours(), 0.62, 0.6, 0, 1.85, -0.15, 4, Math.PI / 4);
      for (const x of [-0.68, 0.68]) { drum(g, s, 0.25, 0.28, 1.7, x, 0, 0.42, 8); roof(g, yours(), 0.36, 0.55, x, 1.7, 0.42, 8); gem(g, x, 2.32, 0.42, 0.08); }
      box(g, w, 0.42, 0.66, 0.08, 0, 0, 0.46); box(g, goldTrim(), 0.52, 0.07, 0.1, 0, 0.68, 0.46); for (const x of [-0.33, 0.33]) box(g, windows(), 0.14, 0.24, 0.06, x, 0.78, 0.43);
    }
    return g;
  },
  lumber(level = 0) {
    const g = new THREE.Group(), w = timber(), s = frameOf(level);
    const tree = (x, z) => { drum(g, w, 0.05, 0.07, 0.3, x, 0, z, 5); roof(g, mat(COLORS.tree), 0.3, 0.85, x, 0.25, z, 6); };
    const stump = (x, z) => { drum(g, w, 0.17, 0.2, 0.22, x, 0, z, 7); box(g, w, 0.05, 0.5, 0.05, x, 0.2, z).rotation.z = -0.5; box(g, shade(), 0.2, 0.13, 0.05, x + 0.13, 0.6, z); };
    tree(-0.68, 0.58);
    if (level === 0) {           // a lean-to and a stump
      for (const x of [-0.65, 0]) { box(g, w, 0.07, 0.75, 0.07, x, 0, -0.1); box(g, w, 0.07, 0.4, 0.07, x, 0, -0.65); } const r = box(g, yours(), 0.85, 0.07, 0.85, -0.32, 0.56, -0.38); r.rotation.x = -0.52;
      logs(g, 0.35, 0.42, [2]); stump(0.5, -0.45); tree(0.15, -0.72);
    } else if (level === 1) { box(g, s, 0.85, 0.62, 0.72, -0.35, 0, -0.35); gable(g, yours(), 0.52, 1, -0.35, 0.6, -0.35); box(g, w, 0.22, 0.4, 0.05, -0.35, 0, 0.03); logs(g, 0.35, 0.42, [3, 2, 1]); stump(0.5, -0.5); }
    else {                       // a sawmill with its blade
      box(g, s, 1.35, 0.8, 0.8, -0.05, 0, -0.38); gable(g, yours(), 0.6, 1.5, -0.05, 0.78, -0.38); box(g, windows(), 0.2, 0.22, 0.05, -0.42, 0.35, 0.04); drum(g, s, 0.1, 0.12, 0.7, 0.42, 1.05, -0.5, 6);
      box(g, w, 0.95, 0.3, 0.3, 0.2, 0, 0.3); const blade = put(g, geo('Cylinder', 0.3, 0.3, 0.04, 14), mat(COLORS.stone, 0.15), 0.2, 0.42, 0.3); blade.rotation.x = Math.PI / 2; gem(g, 0.2, 0.42, 0.34, 0.07);
      for (const [x, y] of [[-0.1, 0.12], [0.16, 0.12], [0.42, 0.12], [0.03, 0.34], [0.29, 0.34]]) put(g, geo('Cylinder', 0.12, 0.12, 0.9, 7), paleWood(), x + 0.1, y, 0.7).rotation.z = Math.PI / 2;
    }
    return g;
  },
  quarry(level = 0) {
    const g = new THREE.Group(), w = timber(), pale = mat(mix(COLORS.stone, PALETTE.foreground, 0.35)), block = (x, y, z) => box(g, pale, 0.29, 0.23, 0.25, x, y, z);
    for (const [x, z, k] of [[-0.45, -0.4, 0.55], [0.35, -0.5, 0.42], [-0.62, 0.25, 0.3]]) put(g, geo('Dodecahedron', k, 0), shade(), x, k * 0.45, z, x);
    for (const [x, y, z] of [[0.3, 0, 0.35], [0.62, 0, 0.35], ...(level ? [[0.45, 0.24, 0.38], [0.2, 0, 0.66]] : [])]) block(x, y, z);
    if (level === 0) { const pick = box(g, w, 0.05, 0.6, 0.05, -0.1, 0.05, 0.5); pick.rotation.z = 0.5; box(g, shade(), 0.42, 0.06, 0.06, -0.28, 0.56, 0.5, 0).rotation.z = 0.5; box(g, w, 0.5, 0.05, 0.9, 0.42, 0.24, -0.05).rotation.x = 0.12; return g; }
    const m = level === 2 ? frameOf(2) : w, h = level === 2 ? 2.15 : 1.7;
    drum(g, m, 0.08, level === 2 ? 0.2 : 0.1, h, -0.05, 0, 0.05, 6); box(g, w, 1.3, 0.1, 0.1, 0.24, h - 0.1, 0.05).rotation.z = 0.18; box(g, shade(), 0.03, h - 0.9, 0.03, 0.75, 0.95, 0.05); block(0.75, 0.74, 0.05);
    if (level === 2) {
      put(g, geo('Torus', 0.3, 0.05, 6, 14), goldTrim(), -0.05, 0.75, 0.24); gem(g, -0.05, h + 0.12, 0.05);
      box(g, frameOf(2), 0.55, 0.5, 0.5, -0.5, 0, 0.55); gable(g, yours(), 0.38, 0.68, -0.5, 0.48, 0.55); for (const [x, y, z] of [[0.5, 0, 0.66], [0.6, 0.24, 0.62], [0.3, 0.24, 0.66]]) block(x, y, z);
    }
    return g;
  },
  hall(level = 0) {
    const g = new THREE.Group(), s = frameOf(level), r = yours(), w = timber(), corners = [[-1.35, -1.35], [1.35, -1.35], [-1.35, 1.35], [1.35, 1.35]];
    box(g, shade(), 3.1, [0.14, 0.3, 0.42][level], 3.1, 0, 0, 0);
    if (level === 0) {           // a longhouse of timber
      box(g, s, 2.3, 1.05, 1.5, -0.1, 0.14, -0.2); gable(g, r, 1.05, 2.6, -0.1, 1.17, -0.2); box(g, s, 0.95, 0.9, 0.7, -0.1, 0.14, 0.75); gable(g, r, 0.66, 0.95, -0.1, 1.02, 0.7, Math.PI / 2);
      box(g, w, 0.42, 0.68, 0.08, -0.1, 0.14, 1.1); for (const x of [-0.85, 0.65]) box(g, windows(), 0.2, 0.3, 0.06, x, 0.6, 0.56);
      for (const [x, z] of corners) { drum(g, w, 0.09, 0.11, 0.75, x, 0.1, z, 5); } for (const z of [-1.35, 1.35]) if (z < 0) box(g, w, 2.7, 0.08, 0.08, 0, 0.55, z); banner(g, COLORS.you, 1.15, 0.2, 1, 1.35);
    } else if (level === 1) {
      box(g, s, 1.7, 1.5, 1.5, -0.2, 0.3, -0.2); roof(g, r, 1.35, 1.1, -0.2, 1.8, -0.2, 4, Math.PI / 4); drum(g, s, 0.5, 0.56, 2.6, 0.95, 0.3, 0.75, 8); roof(g, r, 0.72, 1, 0.95, 2.9, 0.75, 8);
      box(g, w, 0.5, 0.8, 0.1, -0.3, 0.3, 0.58); for (const x of [-0.75, 0.2]) box(g, windows(), 0.2, 0.32, 0.06, x, 1.05, 0.56); box(g, windows(), 0.14, 0.34, 0.06, 0.95, 1.9, 1.26);
      for (const [x, z] of corners) box(g, s, 0.36, 0.7, 0.36, x, 0.2, z); banner(g, COLORS.you, 0.95, 3.8, 0.75, 0.9);
    } else {                     // a keep with a tower at every corner
      box(g, s, 2.2, 1.35, 2.2, 0, 0.42, 0); crenels(g, s, 2.2, 0.25, 0, 1.77, 1, 6); crenels(g, s, 2.2, 0.25, 0, 1.77, -1, 6); box(g, s, 1.25, 1.5, 1.25, 0, 1.77, -0.1); box(g, goldTrim(), 1.35, 0.1, 1.35, 0, 3.2, -0.1); roof(g, r, 1.1, 1.25, 0, 3.28, -0.1, 4, Math.PI / 4); gem(g, 0, 4.65, -0.1, 0.17);
      for (const [x, z] of corners) { drum(g, s, 0.4, 0.46, 2.3, x * 0.88, 0.2, z * 0.88, 8); roof(g, r, 0.58, 0.9, x * 0.88, 2.5, z * 0.88, 8); gem(g, x * 0.88, 3.5, z * 0.88); }
      box(g, w, 0.6, 0.95, 0.1, 0, 0.42, 1.1); box(g, goldTrim(), 0.76, 0.09, 0.14, 0, 1.38, 1.1); for (const x of [-0.6, 0.6]) box(g, windows(), 0.18, 0.4, 0.06, x, 1, 1.1); for (const x of [-0.3, 0.3]) box(g, windows(), 0.18, 0.4, 0.06, x, 2.3, 0.53);
      banner(g, COLORS.you, -1.19, 3.3, 1.19, 0.75); banner(g, COLORS.you, 1.19, 3.3, 1.19, 0.75);
    }
    return g;
  },
};

// A market stall with a striped awning, open to the front, and the well of the town.
function buildStall(color) {
  const g = new THREE.Group(), w = timber(), pale = mat(mix(PALETTE.foreground, color, 0.15));
  for (const x of [-0.5, 0.5]) { box(g, w, 0.06, 0.95, 0.06, x, 0, 0.25); box(g, w, 0.06, 1.15, 0.06, x, 0, -0.25); }
  box(g, w, 1.05, 0.36, 0.4, 0, 0, 0.05);
  for (let i = 0; i < 5; i++) box(g, i % 2 ? pale : mat(color), 0.24, 0.05, 0.8, (i - 2) * 0.24, 1, 0).rotation.x = 0.28;
  for (let i = 0; i < 4; i++) put(g, geo('Dodecahedron', 0.09, 0), mat([PALETTE.orange, PALETTE.green, PALETTE.yellow, PALETTE.red][i]), -0.36 + i * 0.24, 0.42, 0.1);
  return g;
}
function buildWell() {
  const g = new THREE.Group(), w = timber();
  drum(g, mat(COLORS.stone), 0.42, 0.46, 0.4, 0, 0, 0, 10); drum(g, mat(COLORS.water), 0.32, 0.32, 0.03, 0, 0.39, 0, 10);
  for (const x of [-0.38, 0.38]) box(g, w, 0.07, 1.05, 0.07, x, 0.2, 0);
  gable(g, yours(), 0.36, 1, 0, 1.2, 0);
  return g;
}
// The arch in the wall where the river runs under the town. It looks along z, away from the wall.
function buildWaterGate() {
  const g = new THREE.Group(), s = mat(COLORS.stone), iron = shade();
  for (const x of [-0.95, 0.95]) { box(g, s, 0.42, 1.2, 0.7, x, 0, 0); box(g, iron, 0.52, 0.12, 0.8, x, 1.2, 0); }
  box(g, s, 1.6, 0.45, 0.62, 0, 0.72, 0); box(g, mat(PALETTE.background), 1.5, 0.72, 0.3, 0, 0, 0);
  for (let i = 0; i < 6; i++) box(g, iron, 0.06, 0.74, 0.06, -0.6 + i * 0.24, 0, 0.26);
  return g;
}
// An open passage: a low post on either side, and what is left of a gate if one fell here.
function buildPassage(fell) {
  const g = new THREE.Group(), s = mat(COLORS.stone), w = timber();
  for (const x of [-1.75, 1.75]) { box(g, s, 0.55, 1.25, 0.6, x, 0, 0); box(g, shade(), 0.68, 0.14, 0.73, x, 1.25, 0); }
  if (fell) {
    for (const [x, z, k] of [[-1.15, 0.35, 0.24], [1.2, -0.3, 0.28], [0.95, 0.6, 0.16], [-0.9, -0.5, 0.18]]) put(g, geo('Dodecahedron', k, 0), s, x, k * 0.4, z, x);
    for (const [x, z, r] of [[-0.75, 0.1, 0.5], [0.7, 0.2, -0.8]]) box(g, w, 0.9, 0.08, 0.16, x, 0.02, z, r);
  }
  return g;
}
// A gate in the wall: two towers and two leaves that swing toward the town.
function buildGate(level, out) {
  const g = new THREE.Group(), s = frameOf(level), w = timber(), band = level === 2 ? mat(PALETTE.yellow, 0.1) : shade();
  for (const x of [-1.55, 1.55]) {
    if (level === 0) {           // bundles of stakes under a small roof
      for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0]]) { drum(g, w, 0.17, 0.19, 1.7, x + i * 0.22, 0, j * 0.26, 6); } box(g, w, 0.9, 0.12, 1, x, 1.55, 0); roof(g, yours(), 0.62, 0.45, x, 1.7, 0, 4, Math.PI / 4);
    } else if (level === 1) { box(g, s, 0.78, 1.8, 0.95, x, 0, 0); box(g, s, 0.92, 0.2, 1.1, x, 1.8, 0); crenels(g, s, 0.9, 1.05, x, 2, 0, 2); roof(g, yours(), 0.6, 0.65, x, 2.15, 0, 4, Math.PI / 4); }
    else {
      drum(g, s, 0.52, 0.6, 2.5, x, 0, 0, 8); drum(g, shade(), 0.64, 0.54, 0.2, x, 2.5, 0, 8); merlons(g, s, 8, 0.55, 2.7, 0.18); roof(g, yours(), 0.5, 0.95, x, 2.75, 0, 8); gem(g, x, 3.8, 0, 0.12);
      box(g, windows(), 0.14, 0.34, 0.06, x, 1.4, out * 0.56); box(g, yours(), 0.34, 0.7, 0.04, x, 0.45, out * 0.6);
    }
  }
  if (level === 2) { box(g, s, 2.3, 0.4, 0.6, 0, 1.62, 0); crenels(g, s, 2.2, 0.55, 0, 2.02, 0, 5); gem(g, 0, 1.82, out * 0.36, 0.14); }
  g.userData.leaves = [-1, 1].map(s2 => {
    const leaf = new THREE.Group(); leaf.position.x = s2 * 1.16; g.add(leaf);
    box(leaf, w, 1.14, 1.2, 0.14, -s2 * 0.57, 0.02, 0);
    for (const y of [0.25, 0.85]) box(leaf, band, 1.14, 0.1, 0.18, -s2 * 0.57, y, 0);
    return leaf;
  });
  return g;
}
function buildWatchtower(h, level) {
  const g = new THREE.Group(), c = HOUSES[h].color, s = mat(mix(frameOf(level).color, c, 0.2)), w = timber(), r = mat(c);
  if (level === 1) { drum(g, s, 0.5, 0.7, 2.1, 0, 0, 0, 6); drum(g, w, 0.78, 0.56, 0.26, 0, 2.1, 0, 6); around(4, 0.54, (x, z) => box(g, w, 0.09, 0.5, 0.09, x, 2.34, z), 0.78); roof(g, r, 0.92, 0.9, 0, 2.82, 0, 6); banner(g, c, 0, 3.6, 0, 0.65); }
  else {
    drum(g, s, 0.8, 0.92, 0.6, 0, 0, 0, 8); drum(g, s, 0.56, 0.7, 2.2, 0, 0.6, 0, 8); drum(g, shade(), 0.88, 0.62, 0.3, 0, 2.7, 0, 8); merlons(g, s, 8, 0.78, 3, 0.22);
    drum(g, s, 0.42, 0.46, 0.75, 0, 2.95, 0, 8); roof(g, r, 0.68, 1.1, 0, 3.7, 0, 8); around(4, 0.63, (x, z, a) => box(g, windows(), 0.14, 0.36, 0.07, x, 1.6, z, -a + Math.PI / 2), 0.78); banner(g, c, 0, 4.7, 0, 0.75); around(4, 0.84, (x, z) => gem(g, x, 0.72, z, 0.11), 0.78);
  }
  return g;
}
// The towers around a castle, higher and with gold at level III. Where they stand is in outworkSpots(), since nobody walks through them.
function buildOutworks(h, level) {
  const g = new THREE.Group(), c = HOUSES[h].color, s = mat(mix(frameOf(level).color, c, 0.2)), tall = level === 1 ? 1.5 : 2.3;
  for (const { x, z } of outworkSpots(h, level)) {
    const t = new THREE.Group(); t.position.set(x, 0, z); g.add(t);
    drum(t, s, 0.5, 0.6, tall, 0, 0, 0, 6); merlons(t, s, 6, 0.44, tall, 0.2);
    if (level === 2) { roof(t, mat(c), 0.6, 0.9, 0, tall, 0, 6); gem(t, 0, tall + 1.02, 0, 0.13); }
  }
  return g;
}
