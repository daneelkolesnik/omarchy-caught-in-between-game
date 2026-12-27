'use strict';

// ---- Animals: looks only. Nobody can hunt them, and they keep out of everybody's way ------------------------
// Each kind is one draw call. They graze, wander off a little and run from soldiers. Birds circle over their own land.
const BARK = mix(PALETTE.background, '#8a5a30', dark ? 0.8 : 0.9);      // some themes have a pink orange, so brown is a fixed one
const FUR = { hare: mix(BARK, PALETTE.foreground, 0.3), white: mix(SNOW, '#ffffff', 0.4), deer: mix(BARK, '#b87a42', 0.45), rat: mix(PALETTE.background, PALETTE.foreground, dark ? 0.34 : 0.6), hoof: mix(BARK, dark ? '#000000' : PALETTE.foreground, 0.5) };
// A body on four legs, facing +z: width, height and length of the body, how long its legs and neck are.
function beast({ w, h, l, legs, neck = 0, head = w * 0.75, fur, face = fur, ear = 0, extra = [] }) {
  const cube = geo('Box', 1, 1, 1), y = legs + h / 2, up = y + h * 0.3 + neck, z = l / 2 + head * 0.3, parts = [[geo('Icosahedron', 0.5, 1), fur, 0, y, 0, w * 1.15, h * 1.15, l * 1.15], [cube, face, 0, up, z + head * 0.25, head * 0.75, head * 0.75, head * 1.25]];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) if (legs > 0.03) parts.push([cube, FUR.hoof, sx * w * 0.28, legs / 2 + 0.01, sz * l * 0.3, w * 0.2, legs + 0.04, w * 0.2]);
  if (neck) parts.push([cube, fur, 0, (y + up) / 2, l / 2, w * 0.4, neck + h * 0.5, w * 0.4, 0.3]);
  if (ear) for (const sx of [-1, 1]) parts.push([cube, face, sx * head * 0.25, up + head * 0.35 + ear / 2, z, head * 0.2, ear, head * 0.16, -0.25]);
  return [...parts, ...extra];
}
const horn = (x, y, z, h, tilt) => [geo('Cone', 0.5, 1, 5), LIMESTONE, x, y, z, 0.05, h, 0.05, -0.3, 0, tilt];
// `land` is where they live, `gait` how they move: hop, dart or walk. `pace` in units a second, `rest` in seconds.
const KINDS = [
  { land: FOREST, n: 9, gait: 'hop', pace: 1.7, rest: [2, 8], shape: () => beast({ w: 0.2, h: 0.2, l: 0.32, legs: 0.02, head: 0.17, fur: FUR.hare, ear: 0.17, extra: [[geo('Icosahedron', 0.5, 0), '#ffffff', 0, 0.13, -0.19, 0.1]] }) },
  { land: GREY, n: 7, gait: 'hop', pace: 1.9, rest: [2, 7], shape: () => beast({ w: 0.21, h: 0.2, l: 0.33, legs: 0.02, head: 0.17, fur: FUR.white, ear: 0.18 }) },
  { land: FOREST, n: 6, gait: 'walk', pace: 0.8, rest: [4, 12], shape: () => beast({ w: 0.26, h: 0.28, l: 0.62, legs: 0.36, neck: 0.26, head: 0.17, fur: FUR.deer, ear: 0.08, extra: [horn(-0.1, 1.08, 0.33, 0.34, 0.45), horn(0.1, 1.08, 0.33, 0.34, -0.45)] }) },
  { land: THORN, n: 9, gait: 'walk', pace: 0.45, rest: [5, 14], shape: () => beast({ w: 0.4, h: 0.38, l: 0.56, legs: 0.16, head: 0.2, fur: mix(PALETTE.foreground, '#ffffff', 0.45), face: FUR.hoof }) },
  { land: SALT, n: 5, gait: 'walk', pace: 0.6, rest: [4, 11], shape: () => beast({ w: 0.27, h: 0.28, l: 0.5, legs: 0.24, neck: 0.1, head: 0.18, fur: mix(LIMESTONE, COLORS.wood, 0.3), extra: [horn(-0.07, 0.8, 0.28, 0.22, 0.2), horn(0.07, 0.8, 0.28, 0.22, -0.2)] }) },
  { land: CROWN, n: 7, gait: 'dart', pace: 3.2, rest: [2, 7], shape: () => beast({ w: 0.14, h: 0.08, l: 0.34, legs: 0.03, head: 0.12, fur: mix(CLAY, PALETTE.green, 0.25), extra: [[geo('Cone', 0.5, 1, 5), CLAY, 0, 0.06, -0.33, 0.08, 0.36, 0.08, -Math.PI / 2]] }) },
  { land: 'town', n: 4, gait: 'dart', pace: 2.1, rest: [2, 9], shape: () => beast({ w: 0.12, h: 0.11, l: 0.24, legs: 0.02, head: 0.1, fur: FUR.rat, ear: 0.05, extra: [[geo('Box', 1, 1, 1), mix(FUR.rat, PALETTE.red, 0.4), 0, 0.04, -0.24, 0.025, 0.025, 0.26]] }) },
];
const FLOCKS = [                                       // land, how many, where, circle, height, pace, size, how often they beat their wings
  { n: 5, at: [-61, -24], r: [7, 4.5], y: 5, pace: 2.6, k: 0.62, beat: 7, color: () => mix(PALETTE.foreground, '#ffffff', 0.6) },
  { n: 5, at: [15, 14], r: [11, 7], y: 5.5, pace: 2.9, k: 0.55, beat: 9, color: () => dark ? mix(PALETTE.background, '#000000', 0.4) : PALETTE.foreground },
  { n: 5, at: [36, 27], r: [8, 5], y: 3.4, pace: 4.4, k: 0.36, beat: 14, color: () => mix(PALETTE.blue, PALETTE.background, dark ? 0.45 : 0.2) },
  { n: 2, at: [-38, 30], r: [9, 6], y: 7.5, pace: 1.9, k: 1.05, beat: 3, color: () => mix(BARK, PALETTE.background, 0.35) },
  { n: 1, at: [38, -28], r: [12, 7], y: 8, pace: 2.4, k: 1.1, beat: 3, color: () => mix(BARK, PALETTE.foreground, 0.15) },
];
let herds = [], flock = null;
const birds = [];
const onWall = s => { const w = WALL.x - 0.3, d = WALL.z - 0.3, round = 4 * (w + d); s = (s % round + round) % round; return s < 2 * w ? { x: s - w, z: -d } : (s -= 2 * w) < 2 * d ? { x: w, z: s - d } : (s -= 2 * d) < 2 * w ? { x: w - s, z: d } : { x: -w, z: d - (s - 2 * w) }; };
const livesHere = (land, p) => biomeAt(p.x, p.z)[land] > 0.6 && !inLand(p.x * 0.97, p.z * 0.97) && Math.abs(p.x) < 68 && Math.abs(p.z) < 47 && wildFree(p, 0.3);
function buildAnimals() {
  const material = matte({ roughness: 1, flatShading: true, vertexColors: true });
  herds = KINDS.map(kind => {
    const mesh = instanced(moulded(kind.shape()), material, kind.n, false), list = [];
    for (let tries = 0; tries < 4000 && list.length < kind.n; tries++) {
      if (kind.land === 'town') { const s = Math.random() * 50; list.push({ ...onWall(s), s, turn: 0, wait: between(...kind.rest), t: 0 }); continue; }
      // Half of them join one that is there already, so they stand in small groups.
      const friend = list.length % 3 ? list.at(-1) : null, p = friend ? { x: friend.x + between(-2.5, 2.5), z: friend.z + between(-2, 2) } : { x: between(-62, 62), z: between(-42, 42) };
      if (livesHere(kind.land, p)) list.push({ ...p, turn: Math.random() * 6, wait: between(...kind.rest), t: 0 });
    }
    return { kind, mesh, list };
  });
  for (const f of FLOCKS) for (let i = 0; i < f.n; i++) birds.push({ f, i, color: new THREE.Color(f.color()), at: i * 0.32 + (f.n < 3 ? i * 2.8 : 0), wide: 1 + (i % 3) * 0.09, high: (i % 2) * 0.5 });
  const cone = geo('Cone', 0.5, 1, 5), wing = new THREE.BufferGeometry(); wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.22, 0, 0, -0.2, 0.62, 0, 0.12, 0.62, 0, 0.12, 0, 0, -0.2, 1.15, 0, -0.18], 3)); wing.computeVertexNormals();
  const feather = matte({ roughness: 1, flatShading: true, side: THREE.DoubleSide });
  flock = { body: instanced(moulded([[cone, '#ffffff', 0, 0, 0.05, 0.26, 0.95, 0.2, Math.PI / 2], [cone, '#ffffff', 0, 0, -0.45, 0.3, 0.4, 0.06, Math.PI / 2]]), feather, birds.length), wings: instanced(wing, feather, birds.length * 2) };
  birds.forEach((b, i) => { flock.body.setColorAt(i, b.color); flock.wings.setColorAt(i * 2, b.color); flock.wings.setColorAt(i * 2 + 1, b.color); });
}
// A place nearby that can be reached in a straight line, or null.
function strollTo(a, kind, far, from = null) {
  for (let i = 0; i < 8; i++) {
    const way = from ? Math.atan2(a.x - from.x, a.z - from.z) + between(-0.8, 0.8) : Math.random() * 6.28, d = far * between(0.5, 1), step = t => ({ x: a.x + Math.sin(way) * d * t, z: a.z + Math.cos(way) * d * t });
    if ([0.33, 0.66, 1].every(t => livesHere(kind.land, step(t)))) return step(1);
  }
  return null;
}
let _scareAt = 0;
function drawAnimals(dt) {
  const on = extras.animals, scare = clockOf.value > _scareAt;
  if (scare) _scareAt = clockOf.value + 0.4;
  for (const { kind, mesh, list } of herds) {
    mesh.visible = on;
    if (!on) continue;
    list.forEach((a, i) => {
      const { gait } = kind;
      if (kind.land === 'town') {
        if (a.wait > 0) { if ((a.wait -= dt) <= 0) a.run = between(2, 7) * (Math.random() < 0.5 ? -1 : 1); }
        else if (a.run) {
          const s = Math.sign(a.run) * Math.min(Math.abs(a.run), kind.pace * dt), was = { x: a.x, z: a.z }; a.s += s; a.run -= s; Object.assign(a, onWall(a.s)); a.t += dt;
          if (dt) a.turn = Math.atan2(a.x - was.x, a.z - was.z);
          if (Math.abs(a.run) < 0.01) { a.run = 0; a.wait = between(...kind.rest); }
        }
      } else {
        if (scare && !a.fear) { const u = units.find(u => Math.abs(u.x - a.x) < 3.2 && Math.abs(u.z - a.z) < 3.2); if (u) { a.to = strollTo(a, kind, 5, u); a.fear = Boolean(a.to); if (a.to) a.wait = 0; } }
        if (a.wait > 0) { if ((a.wait -= dt) <= 0) { a.to = strollTo(a, kind, gait === 'walk' ? 3 : 4); if (!a.to) a.wait = 2; } }
        else if (a.to) {
          const dx = a.to.x - a.x, dz = a.to.z - a.z, d = Math.hypot(dx, dz), go = Math.min(d, kind.pace * (a.fear ? 2.2 : 1) * dt);
          if (d < 0.05) { a.to = null; a.fear = false; a.wait = between(...kind.rest); }
          else { a.x += dx / d * go; a.z += dz / d * go; a.t += dt * (a.fear ? 1.8 : 1); const turn = Math.atan2(dx, dz) - a.turn; a.turn += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 8); }
        } else a.wait = 1;
      }
      const moving = a.wait <= 0, leap = moving ? Math.abs(Math.sin(a.t * (gait === 'hop' ? 7 : 9))) : 0;
      _e.set(gait === 'hop' && moving ? Math.cos(a.t * 14) * -0.25 : gait === 'walk' && !moving && (clockOf.value * 0.2 + i * 0.37) % 1 < 0.6 ? 0.16 : 0, a.turn, 0, 'YXZ');
      mesh.setMatrixAt(i, _m.compose(_p.set(a.x, 0.03 + leap * (gait === 'hop' ? 0.24 : gait === 'walk' ? 0.05 : 0.01), a.z), _q.setFromEuler(_e), _s.setScalar(1.15)));
    });
    mesh.count = list.length; mesh.instanceMatrix.needsUpdate = true;
  }
  flock.body.visible = flock.wings.visible = on;
  if (!on) return;
  birds.forEach((b, i) => {
    const { f } = b, t = clockOf.value, a = t * f.pace / f.r[0] + b.at, sway = Math.sin(t * 0.11 + f.at[0]) * 4, rx = f.r[0] * b.wide, rz = f.r[1] * b.wide;
    const x = f.at[0] + sway + Math.cos(a) * rx, z = f.at[1] + Math.sin(a) * rz, y = f.y + b.high + Math.sin(t * 0.7 + i) * 0.35, turn = Math.atan2(-Math.sin(a) * rx, Math.cos(a) * rz);
    const beat = Math.sin(t * f.beat + i * 1.7) * 0.6 * THREE.MathUtils.smoothstep(Math.sin(t * 0.8 + i * 0.9), -0.5, 0.1) + 0.12;      // they beat their wings, then glide
    _e.set(0, turn, 0.22, 'YXZ'); _q.setFromEuler(_e); _m.compose(_p.set(x, y, z), _q, _s.setScalar(f.k)); flock.body.setMatrixAt(i, _m);
    for (const side of [0, 1]) { _e.set(0, turn, 0.22 + (side ? -beat : beat), 'YXZ'); _s.set(side ? -f.k : f.k, f.k, f.k); flock.wings.setMatrixAt(i * 2 + side, _m.compose(_p, _q.setFromEuler(_e), _s)); }
  });
  flock.body.count = birds.length; flock.wings.count = birds.length * 2; flock.body.instanceMatrix.needsUpdate = flock.wings.instanceMatrix.needsUpdate = true;
}
