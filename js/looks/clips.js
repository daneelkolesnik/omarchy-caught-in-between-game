'use strict';

// ---- Moving pictures: what happens in the scenes of pictures.js --------------------------------------
// A clip is a scene that keeps playing while a card or an event of the timeline is open. Nothing is recorded: every frame is drawn from
// the seconds since it opened, `t`, so it fits any theme, house and screen, has no end and no seam, and costs no files.
// Fires, flags, water, people and animals move by themselves (the functions right below, called while a scene is built). ACTS says what
// is special about a scene. Every movement is a function of t alone, so a still picture is simply the clip at STILL seconds.
const TAU = Math.PI * 2, STILL = 6.2;
let movers = [], cast = null;
const newCast = () => ({ people: [], ships: [], horses: [], wagons: [], pines: [], props: {} });
const moves = f => { movers.push(f); };
const prop = (name, o) => { (cast.props[name] ??= []).push(o); return o; };
const swing = (t, period, off = 0) => Math.sin(TAU * (t / period + off));                       // back and forth, -1 to 1
const lap = (t, period, off = 0) => { const p = t / period + off; return p - Math.floor(p); };    // 0 to 1, then again
const ease = (p, a, b) => { const k = Math.max(0, Math.min(1, (p - a) / (b - a))); return k * k * (3 - 2 * k); };
const during = (p, a, b, c, d) => ease(p, a, b) - ease(p, c, d);                                // rises from a to b, holds, falls from c to d
const shiver = (t, off = 0) => (Math.sin(t * 11 + off * 7) + Math.sin(t * 17.3 + off * 3) + Math.sin(t * 6.1 + off * 5)) / 3;

// ---- What moves by itself ---------------------------------------------------------------------------
function idle(o) {
  const n = cast.people.length * 0.37, turn = o.body.rotation.z;
  moves(t => { o.body.scale.y = 1 + 0.012 * swing(t, 3.4, n); o.body.rotation.z = turn + 0.014 * swing(t, 5.3, n); if (!o.stare) o.skull.rotation.y = 0.16 * swing(t, 7.1, n) * swing(t, 4.3, n * 2); });
}
function rest(o) { const n = cast.horses.length * 0.4; moves(t => { o.nod.rotation.x = 0.07 * swing(t, 3.7, n) + 0.28 * during(lap(t, 9, n), 0.5, 0.58, 0.7, 0.8); o.tail.rotation.z = 0.3 * swing(t, 1.6, n) * during(lap(t, 5, n), 0, 0.2, 0.5, 0.7); }); }
function afloat(o) {
  const n = cast.ships.length * 0.31; let y, z;
  moves(t => { y ??= o.position.y; z ??= o.rotation.z; o.position.y = y + 0.06 * swing(t, 3.6, n); o.rotation.z = z + 0.035 * swing(t, 4.4, n + 0.2); o.rotation.x = 0.025 * swing(t, 5.2, n); if (o.sail) o.sail.scale.z = 1 + 0.12 * swing(t, 2.7, n); });
}
function sways(o, much) { const n = o.position.x * 0.13; moves(t => { o.rotation.z = much * (swing(t, 4.2, n) + 0.5 * swing(t, 2.3, n)); }); }
function laps(waves) { const at0 = waves.map(w => w.position.x); moves(t => waves.forEach((w, i) => { w.position.x = at0[i] + 0.4 * swing(t, 6.5, i * 0.17); w.scale.x = 0.25 + 0.75 * (0.5 + 0.5 * swing(t, 3.4, i * 0.29)); })); }
function flickers(flame, halo) { const n = flame.position.x * 1.7 + flame.position.z, size = halo.scale.x; moves(t => { const k = shiver(t, n); flame.scale.set(1 - 0.1 * k, 1 + 0.25 * k, 1); flame.rotation.z = 0.12 * swing(t, 1.9, n); halo.scale.setScalar(size * (1 + 0.07 * k)); }); }
function burns(g, flames, halo, x, y, z, k) {
  const size = halo.scale.x, tall = flames.map(f => f.geometry.parameters.height), foot = flames.map((f, i) => f.position.y - tall[i] / 2), n = x + z;
  moves(t => { flames.forEach((f, i) => { const s = 1 + 0.24 * shiver(t * 0.8, i * 1.3 + n); f.scale.set(1, s, 1); f.position.y = foot[i] + tall[i] * s / 2; f.rotation.z = 0.1 * shiver(t * 0.6, i + n); f.rotation.y = t * 0.7 + i; }); halo.scale.setScalar(size * (1 + 0.06 * shiver(t * 0.7, n))); });
  swarm(g, 10, 0.045 * Math.sqrt(k), mat(PALETTE.orange, 1.3), (i, o, t) => { const p = lap(t, 2.2 + (i % 4) * 0.45, i * 0.37); o.position.set(x + (Math.sin(i * 5.1) * 0.3 + 0.25 * Math.sin(p * 5 + i)) * k, y + (0.4 + p * 2.6) * k, z + (0.2 + Math.cos(i * 3.7) * 0.25) * k); o.scale.setScalar(1 - p); });
}
function rises(puffs, x, y, k) { moves(t => puffs.forEach((m, i) => { const p = lap(t, 9, i / puffs.length); m.position.set(x + (0.16 * p * 7 + Math.sin(i * 1.7 + p * 3) * 0.25) * k, y + p * 4.2 * k, m.position.z); m.scale.setScalar(k * (0.5 + p * 1.5) * during(p, 0, 0.12, 0.72, 1)); m.rotation.y = i + t * 0.2; })); }

// Many small things in one draw call. place(i, o, t) puts one of them where it is at that moment.
const _dummy = new THREE.Object3D();
function swarm(g, n, size, material, place, shape = geo('Box', 1, 1, 1)) {
  const m = new THREE.InstancedMesh(shape, material, n); m.frustumCulled = false; g.add(m);
  moves(t => { for (let i = 0; i < n; i++) { _dummy.position.set(0, 0, 0); _dummy.rotation.set(0, 0, 0); _dummy.scale.set(1, 1, 1); place(i, _dummy, t); _dummy.scale.multiplyScalar(size); _dummy.updateMatrix(); m.setMatrixAt(i, _dummy.matrix); } m.instanceMatrix.needsUpdate = true; });
  return m;
}
const scatter = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5; return v - Math.floor(v); };   // always the same for the same i and k
// Petals, ash or snow that come down over the whole scene.
function falling(g, color, n = 30, { period = 8, wind = 0.6, size = 0.07, glowing = 0, z = 1.5, depth = 7 } = {}) {
  swarm(g, n, size, mat(color, glowing), (i, o, t) => { const p = lap(t, period * (0.8 + scatter(i, 1) * 0.5), scatter(i, 2)); o.position.set((scatter(i, 3) - 0.5) * 7 + wind * (p - 0.5) * 3 + 0.25 * swing(t, 2.6, scatter(i, 4)), 5.2 * (1 - p), z - scatter(i, 5) * depth); o.rotation.set(t * 1.3 + i, t + i * 2, 0); o.scale.set(1, 0.25, 1); });
}
function rain(g) { swarm(g, 90, 1, mat(mix(SEA_BLUE, '#ffffff', 0.45)), (i, o, t) => { const p = lap(t, 0.7, scatter(i, 1)); o.position.set((scatter(i, 2) - 0.5) * 9 - p * 0.7, 6.5 * (1 - p), 3 - scatter(i, 3) * 10); o.rotation.z = -0.11; o.scale.set(0.012, 0.34, 0.012); }); }
function stars(g) { swarm(g, 46, 0.075, _starStuff ??= new THREE.MeshBasicMaterial({ color: LINEN, fog: false }), (i, o, t) => { o.position.set((scatter(i, 1) - 0.5) * 34, 5 + scatter(i, 2) * 12, -26); o.rotation.z = 0.78; o.scale.setScalar(0.7 + 0.5 * swing(t, 2 + scatter(i, 3) * 3, scatter(i, 4))); }); }
let _starStuff = null;
// A bird flies where path(t) says: { x, y, z, turn, flap }. flap 0 glides.
function bird(g, color, k, path) {
  const o = new THREE.Group(), m = mat(color); o.scale.setScalar(k); g.add(o);
  const body = put(o, geo('Sphere', 0.16, 7, 5), m); body.scale.set(0.7, 0.65, 1.7); put(o, geo('Sphere', 0.1, 7, 5), m, 0, 0.07, 0.27); roof(o, mat(PALETTE.orange), 0.04, 0.14, 0, 0, 0.4, 4).rotation.x = Math.PI / 2;
  const wings = [-1, 1].map(s => { const w = new THREE.Group(); w.position.set(s * 0.07, 0.04, 0); o.add(w); box(w, m, 0.5, 0.025, 0.2, s * 0.25, 0, 0); return w; });
  moves(t => { const p = path(t), beat = p.flap === 0 ? 0.12 : 0.65 * Math.sin(t * (p.flap ?? 11)); o.position.set(p.x, p.y, p.z); o.rotation.y = p.turn ?? 0; wings.forEach((w, i) => { const side = i ? 1 : -1; w.rotation.set(0, side * (p.sit ? 1.35 : 0), side * (p.sit ? -0.2 : beat)); w.scale.setScalar(p.sit ? 0.8 : 1); }); });
  return o;
}
const circling = (g, n, color, { y = 4, z = -5, r = 2.2, k = 1, period = 9 } = {}) => { for (let i = 0; i < n; i++) bird(g, color, k, t => { const a = TAU * lap(t, period + i, i / n); return { x: Math.cos(a) * r * (1 + i * 0.12), y: y + i * 0.3 + 0.25 * swing(t, 3.1, i * 0.4), z: z + Math.sin(a) * r * 0.7, turn: -a, flap: lap(t, 4.5, i * 0.3) < 0.45 ? 0 : 10 }; }); };
const passing = (g, n, color, { y = 4.2, z = -9, k = 1, period = 14, off = 0 } = {}) => { for (let i = 0; i < n; i++) bird(g, color, k, t => ({ x: -9 + 18 * lap(t, period, off - i * 0.03), y: y + (i % 2) * 0.35 + 0.3 * i % 0.7 + 0.15 * swing(t, 2, i * 0.3), z: z - i * 0.5, turn: Math.PI / 2, flap: 9 + i % 3 })); };

// ---- What an act can ask of someone -----------------------------------------------------------------
const arm = (o, i, f) => moves(t => { o.arms[i].rotation.x = -f(t); });
const looks = (o, f) => { o.stare = true; moves(t => { const [y, x = 0] = f(t); o.skull.rotation.set(x, y, 0); }); };
const leans = (o, f) => { const from = o.body.rotation.x; moves(t => { o.body.rotation.x = from + f(t); }); };
const hops = (o, f) => { const y = o.position.y; moves(t => { o.position.y = y + f(t); }); };
const talks = (o, i, off = 0) => { const at0 = -o.arms[i].rotation.x; arm(o, i, t => at0 + 0.35 * during(lap(t, 5, off), 0, 0.12, 0.4, 0.55) * (1 + 0.5 * swing(t, 0.9))); looks(o, t => [0.12 * swing(t, 5, off), 0.09 * during(lap(t, 5, off), 0, 0.1, 0.45, 0.55) * swing(t, 0.7)]); };
// Walking on the spot. The ground has to pass by, see ground().
const walks = (o, pace = 0.95, off = 0) => { const y = o.position.y; moves(t => { o.position.y = y + 0.05 * Math.abs(swing(t, pace * 2, off)); o.body.rotation.y = 0.09 * swing(t, pace * 2, off); if (!o.busy) o.arms.forEach((a, i) => { a.rotation.x = -0.12 + (i ? 0.38 : -0.38) * swing(t, pace * 2, off); }); }); };
const steps = (o, pace = 1.1) => { const y = o.position.y; moves(t => { o.legs.forEach((l, i) => { l.rotation.x = 0.42 * swing(t, pace, [0, 0.5, 0.75, 0.25][i]); }); o.position.y = y + 0.035 * swing(t, pace / 2); o.nod.rotation.x = 0.1 * swing(t, pace / 2, 0.2); o.tail.rotation.z = 0.2 * swing(t, pace); }); };
// Stones and tufts that stay behind, so that whoever walks towards us seems to come closer.
function ground(g, speed = 1, half = 1.5) {
  const far = 26, slide = (i, t, k) => 7 - (scatter(i, k) * far + t * speed) % far;
  swarm(g, 44, 0.1, mat(mix(INK, ROCK, 0.7)), (i, o, t) => { o.position.set((scatter(i, 1) - 0.5) * 2 * half, 0.02, slide(i, t, 2)); o.rotation.y = i; o.scale.setScalar(0.4 + scatter(i, 3) * 0.7); }, geo('Dodecahedron', 0.8, 0));
  swarm(g, 60, 1, mat(mix(INK, PALETTE.green, 0.5)), (i, o, t) => { const s = i % 2 ? 1 : -1; o.position.set(s * (half + 0.2 + scatter(i, 1) * 4), 0.09, slide(i, t, 2)); o.rotation.z = 0.1 * swing(t, 2, i * 0.3); o.scale.set(0.05, 0.16 + 0.16 * scatter(i, 3), 0.05); }, geo('Cone', 1, 1, 4));
  const z = cast.pines.map(p => p.position.z), side = cast.pines.map(p => Math.sign(p.position.x || 1) * Math.max(half + 1, Math.abs(p.position.x)));
  moves(t => cast.pines.forEach((p, i) => { p.position.set(side[i], 0, 7 - ((7 - z[i]) + t * speed) % far); }));
}
const dusty = (g, n = 14, z = 0.4, w = 2.6, color = mix(INK, PALETTE.yellow, 0.4)) => swarm(g, n, 0.16, mat(color), (i, o, t) => { const p = lap(t, 1.8 + (i % 3) * 0.4, i * 0.31); o.position.set((scatter(i, 1) - 0.5) * w, 0.05 + p * 0.45, z - scatter(i, 2) * 3); o.scale.setScalar(during(p, 0, 0.2, 0.3, 1) * 0.7); o.rotation.y = i; }, geo('Dodecahedron', 0.8, 0));
// Something in a hand. It stays upright whatever the arm does, unless `tilt` says otherwise.
function holds(o, i, make, tilt = 0) { const h = new THREE.Group(); h.position.set(0, -0.68, 0); make(h); o.arms[i].add(h); moves(() => { h.rotation.x = -o.arms[i].rotation.x + tilt; }); return h; }
function mist(g, n = 5, y = 0.35, z = 1) { for (let i = 0; i < n; i++) { const s = glow(g, 0, y + (i % 2) * 0.2, z - i * 1.5, 4.5, mix(INK, LINEN, 0.55), 0.16), x = (scatter(i, 1) - 0.5) * 5; s.scale.y = 1.4; moves(t => { s.position.x = x + 1.3 * swing(t, 19, i * 0.23); }); } }

// ---- The acts -----------------------------------------------------------------------------------------
// Each gets the scene and the cast. Things are listed in the order in which the scene builds them.
const ACTS = {
  wedding(g, { people: [bride, groom] }) {
    falling(g, PALETTE.red, 16); falling(g, LINEN, 26); passing(g, 3, LINEN, { k: 1.2 });
    const close = t => during(lap(t, 10), 0.1, 0.35, 0.75, 0.95);
    leans(bride, t => 0.13 * close(t)); leans(groom, t => 0.13 * close(t)); arm(bride, 1, t => 0.7 + 0.5 * close(t)); arm(groom, 0, t => 0.7 + 0.5 * close(t)); looks(bride, () => [0]); looks(groom, () => [0]);
  },
  wreck(g, { ships: [ship], props: { afloat } }) {
    rain(g); afloat.forEach((o, i) => { const y = o.position.y, a = o.rotation.y; moves(t => { o.position.y = y + 0.05 * swing(t, 2.6, i * 0.3); o.rotation.set(0.07 * swing(t, 3.1, i * 0.2), a + 0.15 * swing(t, 9, i * 0.3), 0.07 * swing(t, 2.3, i * 0.4)); }); });
    moves(t => { ship.rotation.z += 0.05 * swing(t, 5.1); ship.position.y -= 0.12 * (0.5 - 0.5 * swing(t, 10, 0.25)); });
    moves(t => { const p = lap(t, 7, 0.35); stage.flash = p < 0.02 || (p > 0.04 && p < 0.055) ? 2.4 : 0; });
  },
  convoy(g, { wagons: [wagon] }) {
    circling(g, 3, BLACK, { y: 3.4, z: -2, r: 1.7, k: 1.1 }); moves(t => { wagon.wheels[0].rotation.x = 0.6 + 0.12 * swing(t, 3); wagon.bed.rotation.x = 0.16 + 0.012 * swing(t, 2.4); });
    bird(g, BLACK, 1.05, t => { const p = lap(t, 11), up = during(p, 0.55, 0.65, 0.88, 0.98); return { x: 0.75 + up * 1.4, y: 0.5 + up * 2.6 + (up ? 0 : 0.05 * Math.max(0, swing(t, 0.9))), z: 1.55 - up * 2, turn: -0.9 + up * 2, sit: up < 0.03 }; });
  },
  well(g, { people: [, sick] }) {
    swarm(g, 12, 0.11, mat(PALETTE.green, 0.6), (i, o, t) => { const p = lap(t, 3.4, i * 0.29); o.position.set(Math.sin(i * 2.4) * 0.42 + 0.15 * swing(t, 2, i), 0.82 + p * 1.4, -0.3 + Math.cos(i * 1.9) * 0.4); o.scale.setScalar(during(p, 0, 0.15, 0.5, 1)); }, geo('Sphere', 0.5, 8, 6));
    leans(sick, t => 0.2 + 0.28 * during(lap(t, 5), 0.2, 0.3, 0.45, 0.6) + 0.03 * swing(t, 0.6)); looks(sick, t => [0, 0.35 * during(lap(t, 5), 0.2, 0.3, 0.45, 0.6)]); passing(g, 2, BLACK, { y: 3.6 });
  },
  landing(g, { people }) {
    passing(g, 3, LINEN, { y: 4.2, z: -7, k: 1.2 }); people.slice(0, 9).forEach((o, i) => { o.busy = true; walks(o, 0.6, Math.floor(i / 3) * 0.5); });
    const lord = people[9]; arm(lord, 1, t => 1.45 + 0.4 * during(lap(t, 6), 0.1, 0.2, 0.6, 0.75)); looks(lord, t => [0.4 * swing(t, 6)]);
  },
  burning(g, { people }) { people.forEach((o, i) => { o.busy = true; walks(o, 0.6, Math.floor(i / 2) * 0.5); }); falling(g, mix(INK, ROCK, 0.6), 30, { wind: 1.4, period: 9 }); holds(people[0], 0, h => fire(h, 0, 0, 0.26, 0.1)); arm(people[0], 0, t => 2.2 + 0.25 * swing(t, 2.4)); },
  council(g, { people: [queen, guest] }) {
    talks(queen, 1); talks(guest, 0, 0.5); arm(guest, 1, t => 0.9 + 0.35 * during(lap(t, 10), 0.3, 0.45, 0.55, 0.62)); leans(guest, t => 0.1 * during(lap(t, 10), 0.3, 0.45, 0.55, 0.62));
    const glint = glow(g, 0.05, 1.3, 0.68, 0.7, LINEN, 0); moves(t => { glint.material.opacity = 0.9 * during(lap(t, 4), 0.4, 0.46, 0.48, 0.58); });
  },
  oath(g, { people: [lord, knight], props: { sword: [sword] } }) {
    const lift = t => 0.14 * during(lap(t, 9), 0.1, 0.3, 0.7, 0.9), y = sword.position.y; moves(t => { sword.position.y = y + lift(t); }); arm(knight, 0, t => 1.2 + lift(t) * 2); arm(knight, 1, t => 1.2 + lift(t) * 2);
    looks(knight, t => [0, 0.3 - lift(t) * 3]); arm(lord, 1, t => 0.9 + lift(t) * 4); looks(lord, () => [0, 0.2]); passing(g, 4, BLACK, { y: 4.8, z: -12 });
  },
  harvest(g, { props: { stalk } }) {
    const lean = stalk.map(b => b.rotation.z); moves(t => stalk.forEach((b, i) => { b.rotation.z = lean[i] + 0.09 * swing(t, 2.8, b.position.x * 0.12) + 0.03 * swing(t, 1.1, i * 0.3); })); falling(g, BLACK, 34, { wind: 2, period: 7 });
    bird(g, BLACK, 1.5, t => { const p = lap(t, 12), off = during(p, 0.6, 0.72, 0.86, 0.97); return { x: 0.98 + off * 2.6, y: 1.8 + off * 1.8, z: 0.2 - off * 2, turn: 0.4 * swing(t, 4) + (off ? 1.6 * off : 0), sit: off < 0.03 }; }); passing(g, 3, BLACK, { y: 4 });
  },
  murder(g, { people: [dead], props: { crown: [crown], cup: [cup], wine: [wine] } }) {
    const y = crown.position.y; moves(t => { const p = Math.min(1, t / 3.2), left = 1 - p; crown.rotation.y = 9 * (1 - left * left); crown.rotation.z = 0.16 * left * Math.sin(t * 13); crown.position.y = y + 0.05 * left * Math.abs(Math.sin(t * 13)); cup.rotation.y = 0.35 * swing(t, 1.7) * Math.exp(-t * 0.5); const s = 0.4 + 0.75 * ease(t, 0, 6); wine.scale.set(s, 1, s * 0.6); });
    swarm(g, 4, 0.055, mat(mix(PALETTE.red, INK, 0.35), 0.1), (i, o, t) => { const p = lap(t, 2.4, i * 0.25); o.position.set(-0.9 + 0.02 * i, 0.6 - p * p * 0.6, 0.96); o.scale.set(0.7, 1.4, 0.7); }, geo('Sphere', 0.5, 7, 5)); moves(t => { dead.arms[1].rotation.z = 0.18 + 0.05 * Math.exp(-t) * Math.sin(t * 9); });
  },
  crown(g, { people: [king, ...folk] }) {
    arm(king, 0, t => 2.4 + 0.22 * swing(t, 1.5)); looks(king, t => [0.5 * swing(t, 7)]); folk.forEach((o, i) => { arm(o, 0, t => 2.5 + 0.35 * swing(t, 0.8, i * 0.3)); arm(o, 1, t => 2.3 + 0.35 * swing(t, 0.8, 0.5 + i * 0.3)); hops(o, t => 0.16 * Math.max(0, swing(t, 0.8, i * 0.4))); });
    falling(g, PALETTE.yellow, 22); falling(g, houseColor(CROWN), 14, { period: 7 }); passing(g, 4, LINEN, { y: 4.4 });
  },
  raven(g, { props: { bird: [raven], beak: [head], wing, eye } }) {
    stars(g); const y = raven.position.y, w = wing.map(o => o.rotation.z);
    // Birds do not turn their head slowly: it jumps from one side to the next and waits there.
    moves(t => { const n = Math.floor(t / 1.3), p = ease(t / 1.3 - n, 0, 0.13), to = i => (scatter(i, 1) - 0.5) * 1.5, tip = i => (scatter(i, 2) - 0.5) * 0.6; head.rotation.y = to(n - 1) + (to(n) - to(n - 1)) * p; head.rotation.z = tip(n - 1) + (tip(n) - tip(n - 1)) * p;
      const hop = lap(t, 6.5, 0.3), up = Math.max(0, Math.sin(ease(hop, 0.9, 1) * Math.PI)); raven.position.y = y + 0.16 * up; raven.scale.y = 1 + 0.015 * swing(t, 2.4); wing.forEach((o, i) => { o.rotation.z = w[i] + (i ? 1 : -1) * (0.7 * up + 0.12 * during(lap(t, 5), 0.4, 0.45, 0.55, 0.62) * Math.abs(swing(t, 0.25))); }); const shut = lap(t, 3.7) > 0.965; eye.forEach(o => { o.scale.y = shut ? 0.1 : 1; }); });
  },
  scroll(g, { people: [reader] }) { looks(reader, t => { const line = lap(t, 2.2); return [0.22 - 0.44 * ease(line, 0, 0.85) + 0.44 * ease(line, 0.88, 1), 0.36]; }); arm(reader, 0, t => 1.05 + 0.05 * swing(t, 2.2)); arm(reader, 1, t => 1.1 + 0.12 * lap(t, 2.2)); leans(reader, t => 0.08 + 0.04 * swing(t, 8)); },
  march(g, { people }) { people.forEach((o, i) => { o.busy = true; walks(o, 0.55, Math.floor(i / 2) % 2 * 0.5); }); ground(g, 1.1, 2.6); dusty(g, 26, 1.6, 4.4, mix(INK, PALETTE.red, 0.3)); falling(g, PALETTE.orange, 20, { glowing: 1, size: 0.035, wind: 2 }); },
  whisper(g, { people: [stranger, friend], props: { lantern: [lantern] } }) {
    moves(t => { lantern.rotation.z = 0.12 * swing(t, 3.1); lantern.rotation.x = 0.05 * swing(t, 2.3); }); const near = t => during(lap(t, 8), 0.05, 0.2, 0.6, 0.75); leans(stranger, t => 0.16 * near(t)); leans(friend, t => 0.1 * near(t)); talks(stranger, 1);
    looks(friend, t => { const p = during(lap(t, 8), 0.72, 0.77, 0.9, 0.95); return [p * (1.1 * swing(t, 2.4) + 0.5), 0.12 * near(t)]; }); arm(friend, 0, t => 1 + 0.2 * near(t));
  },
  dress(g, { people: [maid], props: { gown: [gown] } }) { moves(t => { gown.rotation.y = 0.55 * swing(t, 14); }); arm(maid, 0, t => 1.35 + 0.3 * swing(t, 1.7)); arm(maid, 1, t => 1.15 + 0.12 * swing(t, 1.7, 0.4)); looks(maid, t => [0.12 * swing(t, 3.4), 0.15]); holds(maid, 0, h => { box(h, mat(STEEL, 0.4), 0.02, 0.02, 0.18, 0, 0, 0.08); }); },
  shore(g, { people: [man], ships: [, ship], props: { net: [net] } }) {
    passing(g, 2, LINEN, { y: 3.9, z: -5, k: 1.3 }); arm(man, 0, t => 1.1 + 0.4 * swing(t, 2.2)); arm(man, 1, t => 1.1 + 0.4 * swing(t, 2.2, 0.5)); leans(man, t => 0.1 + 0.07 * swing(t, 1.1)); looks(man, () => [0, 0.2]); moves(t => { net.scale.set(1.3 + 0.08 * swing(t, 2.2), 0.5 + 0.06 * swing(t, 1.1), 1); net.rotation.y = 0.1 * swing(t, 2.2); const p = lap(t, 60, 0.35); ship.position.x = 7 - p * 14; });
    bird(g, LINEN, 1.1, t => ({ x: -1.25, y: 0.13 + 0.03 * Math.max(0, swing(t, 0.8)), z: 1.7, turn: 0.8 + 0.5 * Math.sign(swing(t, 5)), sit: true }));
  },
  bandits(g, { people: [one, two, three] }) { stars(g); talks(one, 0); talks(two, 1, 0.5); hops(two, t => 0.03 * during(lap(t, 5, 0.5), 0.5, 0.55, 0.8, 0.9) * Math.abs(swing(t, 0.35))); looks(three, t => [0.7 * swing(t, 9)]); },
  razed(g, { people: [captain, second] }) { stars(g); arm(captain, 0, t => 2.55 + 0.35 * swing(t, 0.9)); hops(captain, t => 0.08 * Math.max(0, swing(t, 0.9))); arm(second, 1, t => 2.4 + 0.35 * swing(t, 0.9, 0.4)); hops(second, t => 0.1 * Math.max(0, swing(t, 0.9, 0.4))); falling(g, PALETTE.orange, 16, { glowing: 1, size: 0.035 }); },
  camp(g, { people: [guard] }) { stars(g); mist(g, 4, 0.3, -1.5); const rub = t => during(lap(t, 6), 0.1, 0.2, 0.5, 0.6); arm(guard, 0, t => 1.05 + 0.1 * rub(t) * swing(t, 0.5)); arm(guard, 1, t => 1.15 - 0.1 * rub(t) * swing(t, 0.5)); looks(guard, t => [0.9 * during(lap(t, 11), 0.6, 0.66, 0.82, 0.9), 0.1]); },
  cart(g, { people: [trader], horses: [horse] }) {
    arm(trader, 1, t => 1.5 + 0.55 * during(lap(t, 5), 0.05, 0.15, 0.5, 0.65) + 0.15 * swing(t, 0.8)); looks(trader, t => [0.45 * swing(t, 8), 0.05]); moves(t => { horse.legs[1].rotation.x = -0.45 * during(lap(t, 4.5), 0.3, 0.36, 0.42, 0.48) - 0.35 * during(lap(t, 4.5), 0.5, 0.55, 0.58, 0.64); }); passing(g, 4, BLACK, { y: 4.3 });
    circling(g, 2, PALETTE.yellow, { y: 0.8, z: 1.2, r: 0.9, k: 0.22, period: 6 });
  },
  inn(g, { people: [drinker, other] }) {
    const sip = t => during(lap(t, 7), 0.45, 0.55, 0.7, 0.8), cheer = t => during(lap(t, 7), 0.05, 0.15, 0.35, 0.45); holds(drinker, 1, h => mug(h, 0.02, -0.04, 0.1)); arm(drinker, 1, t => 1.35 + 0.95 * cheer(t) + 0.75 * sip(t)); moves(t => { drinker.arms[1].rotation.z = 0.18 - 0.55 * sip(t); }); looks(drinker, t => [0.1 * swing(t, 3), -0.3 * sip(t)]);
    talks(other, 0, 0.3); hops(other, t => 0.03 * cheer(t) * Math.abs(swing(t, 0.4))); leans(other, t => 0.1 * cheer(t) * swing(t, 0.8));
  },
  sickbed(g, { people: [sick, healer] }) {
    moves(t => { sick.body.scale.x = 1 + 0.035 * swing(t, 2.6); }); const give = t => during(lap(t, 8), 0.2, 0.35, 0.65, 0.8); leans(healer, t => 0.17 * give(t)); arm(healer, 0, t => 1 + 0.12 * swing(t, 3)); looks(healer, t => [0.1 * swing(t, 4), 0.2]);
    swarm(g, 7, 0.09, mat(mix(INK, LINEN, 0.6)), (i, o, t) => { const p = lap(t, 2.8, i / 7); o.position.set(-0.12 + 0.06 * Math.sin(p * 6 + i), 1.5 + p * 0.7, 0.02); o.scale.setScalar(during(p, 0, 0.2, 0.4, 1)); }, geo('Sphere', 0.5, 7, 5));
  },
  graves(g, { people: [digger], props: { spade: [spade] } }) {
    stars(g); mist(g, 6, 0.25, 1.5); const dig = t => during(lap(t, 3.4), 0.1, 0.3, 0.42, 0.6), toss = t => during(lap(t, 3.4), 0.42, 0.58, 0.7, 0.9), y = spade.position.y; moves(t => { spade.position.y = y + 0.12 - 0.2 * dig(t) + 0.3 * toss(t); spade.rotation.z = 0.2 + 0.5 * toss(t); }); leans(digger, t => 0.1 + 0.22 * dig(t)); arm(digger, 0, t => 0.9 - 0.2 * dig(t) + 0.5 * toss(t)); arm(digger, 1, t => 1.1 - 0.2 * dig(t) + 0.5 * toss(t)); looks(digger, () => [0, 0.25]);
    swarm(g, 7, 0.09, mat(mix(WOOD, INK, 0.3)), (i, o, t) => { const p = Math.max(0, Math.min(1, (lap(t, 3.4) - 0.52) / 0.3)); o.position.set(0.75 + p * (0.7 + i * 0.06), 0.4 + Math.sin(p * Math.PI) * (0.55 + (i % 3) * 0.12) - p * 0.35, 1.2 + (scatter(i, 1) - 0.5) * 0.4); o.scale.setScalar(p > 0 && p < 1 ? 1 : 0); }, geo('Dodecahedron', 0.5, 0)); passing(g, 2, BLACK, { y: 4, z: -7 });
  },
  sails(g, { people: [watchman], ships }) { ships.forEach((s, i) => { const { x, z } = s.position; moves(t => { const come = 0.9 * ease(t, 0, 25); s.position.x = x - come * 0.2 + 0.1 * swing(t, 9, i * 0.3); s.position.z = z + come * (1 + i * 0.4); }); }); passing(g, 4, LINEN, { y: 4.4, k: 1.1 }); arm(watchman, 1, t => 2.1 + 0.45 * swing(t, 0.9)); hops(watchman, t => 0.12 * Math.max(0, swing(t, 0.9)) * during(lap(t, 5), 0, 0.1, 0.5, 0.6)); },
  door(g, { people: [lord, guest, spy] }) { talks(lord, 1); talks(guest, 0, 0.5); const peek = t => during(lap(t, 7), 0.08, 0.25, 0.62, 0.7), x = spy.position.x; moves(t => { spy.position.x = x + 0.2 * peek(t); }); leans(spy, t => 0.16 * peek(t)); arm(spy, 1, t => 1.3 + 0.7 * peek(t)); looks(spy, t => [-1.5 * during(lap(t, 7), 0.74, 0.78, 0.9, 0.95)]); },
  rider(g, { people: [man], horses: [horse] }) {
    steps(horse, 0.62); hops(man, t => 0.05 * Math.abs(swing(t, 0.62))); leans(man, t => 0.1 + 0.05 * swing(t, 0.62)); const y = horse.position.y; moves(t => { horse.position.y = y + 0.07 * Math.abs(swing(t, 0.62)); horse.rotation.x = 0.03 * swing(t, 0.62); }); ground(g, 3.4, 1.9); dusty(g, 16, 0.3, 1.4); arm(man, 0, t => 0.9 + 0.08 * swing(t, 0.62)); arm(man, 1, t => 0.9 + 0.08 * swing(t, 0.62));
  },
  refugees(g, { people, wagons: [wagon] }) { people.forEach((o, i) => walks(o, i < 2 ? 0.85 : 0.6, i * 0.37)); looks(people[1], t => [2.2 * during(lap(t, 10), 0.3, 0.4, 0.55, 0.65)]); ground(g, 0.55, 1.5); moves(t => { wagon.wheels.forEach(w => { w.rotation.x = 0.6 + t * 1.3; }); wagon.bed.rotation.z = 0.015 * swing(t, 1.3); }); falling(g, mix(INK, ROCK, 0.6), 24, { wind: 1.2, period: 10 }); },
  mill(g, { people: [miller], props: { sails: [hub] } }) { moves(t => { hub.rotation.z = -t * 0.55; }); talks(miller, 0); arm(miller, 1, t => 1 + 0.5 * during(lap(t, 6), 0.3, 0.4, 0.6, 0.7)); looks(miller, t => [0.28 * swing(t, 1.1) * during(lap(t, 6), 0.35, 0.42, 0.65, 0.75), 0.15]); circling(g, 3, BLACK, { y: 4.2, z: -3, r: 2 }); },
  forge(g, { people: [smith] }) {
    // Up slowly, down in a blink. The sparks fly from the moment it lands.
    const hit = 0.62, lift = t => { const p = lap(t, 1.5); return p < 0.5 ? ease(p, 0, 0.5) : 1 - ((p - 0.5) / (hit - 0.5)) ** 2 * (p < hit ? 1 : 0) - (p >= hit ? 1 : 0); };
    holds(smith, 1, h => { const w = new THREE.Group(); h.add(w); drum(w, mat(WOOD), 0.03, 0.03, 0.42, 0, 0, 0, 5); box(w, mat(STEEL), 0.17, 0.17, 0.32, 0, 0.32, 0.02); moves(t => { w.rotation.x = 1.5 - 1.6 * lift(t); }); }); arm(smith, 1, t => 1.28 + 1.1 * lift(t)); leans(smith, t => 0.14 - 0.12 * lift(t)); looks(smith, () => [0, 0.2]);
    swarm(g, 16, 0.045, mat(PALETTE.yellow, 1.5), (i, o, t) => { const p = (lap(t, 1.5) - hit) / 0.34, a = i * 2.4, r = 0.5 + scatter(i, 1) * 0.8; if (p < 0 || p > 1) { o.scale.setScalar(0); return; } o.position.set(0.3 + Math.cos(a) * r * p, 0.95 + (0.9 + scatter(i, 2)) * p - 1.7 * p * p, 0.8 + Math.sin(a) * r * p); o.scale.setScalar(1 - p); });
    const heat = glow(g, 0.3, 1, 0.95, 1.6, PALETTE.yellow, 0); moves(t => { const p = lap(t, 1.5) - hit; heat.material.opacity = p > 0 ? Math.max(0, 0.9 - p * 5) : 0; });
  },
  ruin(g, { people: [man] }) { arm(man, 0, t => 2.6 + 0.3 * swing(t, 1)); hops(man, t => 0.09 * Math.max(0, swing(t, 1))); falling(g, mix(INK, ROCK, 0.7), 34, { wind: 1.6, period: 9 }); circling(g, 3, BLACK, { y: 4.4, z: -5, r: 2.4 }); },
  rebuilt(g, { people: [lord, worker] }) {
    arm(lord, 0, t => 2.4 + 0.25 * swing(t, 1.7)); looks(lord, t => [0.4 * swing(t, 8)]); arm(worker, 0, t => 2.1 + 0.4 * swing(t, 1.1)); arm(worker, 1, t => 2.1 + 0.4 * swing(t, 1.1, 0.5)); passing(g, 4, LINEN, { y: 4.6 });
    const load = at(g, 1.8, -2.35), rope = drum(g, mat(WOOD), 0.015, 0.015, 1, 1.8, 0, -2.35, 4); box(load, mat(ROCK), 0.42, 0.3, 0.32, 0, 0, 0); moves(t => { const y = 0.3 + 2 * during(lap(t, 11), 0.05, 0.5, 0.65, 0.95); load.position.y = y; load.rotation.y = 0.3 * swing(t, 5); rope.scale.y = 3.2 - y - 0.3; rope.position.y = (3.2 + y + 0.3) / 2; });
  },
  castle(g, { people }) { stars(g); const spy = people.at(-1); talks(spy, 1); leans(spy, t => 0.08 + 0.04 * swing(t, 4)); mist(g, 5, 0.3, 0); passing(g, 3, BLACK, { y: 4.6, z: -8 }); },
  king(g, { people: [, ...lords] }) {
    lords.forEach((o, i) => { const bow = t => during(lap(t, 12, i * 0.21), 0.1, 0.22, 0.45, 0.6); leans(o, t => 0.04 + 0.13 * bow(t)); looks(o, t => [(lap(t, 12, i * 0.21) > 0.65 ? 0.45 * during(lap(t, 12, i * 0.21), 0.68, 0.72, 0.9, 0.96) * (i % 2 ? 1 : -1) : 0), 0.15 + 0.2 * bow(t)]); });
    swarm(g, 26, 0.022, mat(PALETTE.yellow, 0.6), (i, o, t) => { o.position.set((scatter(i, 1) - 0.5) * 4 + 0.3 * swing(t, 11, scatter(i, 2)), 0.6 + 3 * lap(t, 26, scatter(i, 3)), 1.6 - scatter(i, 4) * 3); });
  },
  battle(g, { people }) {
    // Each side has nine, front rank first. The ranks that touch take turns to strike.
    people.forEach((o, i) => { const row = Math.floor(i % 9 / 3), n = (i % 3) * 0.33 + (i < 9 ? 0 : 0.5), z = o.position.z, blow = t => row ? 0 : during(lap(t, 1.6, n), 0.05, 0.16, 0.2, 0.45); moves(t => { o.position.z = z + 0.24 * blow(t); }); leans(o, t => 0.08 + 0.22 * blow(t)); arm(o, 1, t => 1 + 0.8 * blow(t) + (row ? 0.3 * swing(t, 0.9, n) : 0)); arm(o, 0, t => 0.9 + 0.2 * swing(t, 1.6, n)); hops(o, t => row ? 0.06 * Math.max(0, swing(t, 0.9, n)) : 0); });
    swarm(g, 18, 0.04, mat(PALETTE.yellow, 1.4), (i, o, t) => { const p = lap(t, 0.8, Math.floor(i / 6) * 0.33), a = i * 2.4 + Math.floor(t / 0.8 + Math.floor(i / 6) * 0.33); if (p > 0.45) { o.scale.setScalar(0); return; } o.position.set(Math.cos(a) * p * 1.1, 1.2 + Math.sin(a) * p * 0.9 - p * p, (Math.floor(i / 6) - 1) * 0.75 + 0.5); o.scale.setScalar(1 - p * 2.2); });
    swarm(g, 14, 1, mat(BLACK), (i, o, t) => { const p = lap(t, 2.1, scatter(i, 1)), s = i % 2 ? 1 : -1, rise = Math.cos(p * Math.PI); o.position.set(s * (4 - 8 * p), 1 + 2.7 * Math.sin(p * Math.PI), -1.2 - scatter(i, 2) * 2); o.rotation.z = -s * rise * 0.9; o.scale.set(0.5, 0.022, 0.022); }); dusty(g, 20, 1.2, 3.4, mix(INK, PALETTE.red, 0.3));
  },
};

// ---- The stage --------------------------------------------------------------------------------------------
// A second, small canvas with a renderer of its own. It moves between the card and the timeline, since only one of them is ever open.
const stage = { ready: null, flash: 0, shown: '', host: null, t: 0, g: null, drawn: '' };
function buildStage() {
  try {
    const r = new THREE.WebGLRenderer({ antialias: true }); r.outputColorSpace = THREE.SRGBColorSpace; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.domElement.setAttribute('aria-hidden', 'true');
    const s = new THREE.Scene(), hemi = new THREE.HemisphereLight('#ffffff', INK, 1), key = new THREE.DirectionalLight('#ffffff', 1);
    key.position.set(-5, 8, 6); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.normalBias = 0.03; key.shadow.bias = -0.001;
    Object.assign(key.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 30 });
    const points = [0, 1].map(() => new THREE.PointLight('#ffffff', 0, 14, 1.6));
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), matte({ roughness: 1 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
    s.add(hemi, key, floor, ...points); s.fog = new THREE.Fog('#000000', 9, 34);
    const paper = document.createElement('canvas'); paper.width = 2; paper.height = 256;
    s.background = new THREE.CanvasTexture(paper); s.background.colorSpace = THREE.SRGBColorSpace;
    Object.assign(stage, { ready: true, r, s, hemi, key, points, floor, paper, eye: new THREE.PerspectiveCamera(35, 1, 0.1, 80) });
  } catch { stage.ready = false; }                    // no second canvas to be had: cards do without pictures
  return stage.ready;
}
const hasClip = picture => Boolean(PICTURES[picture?.[0]]) && (stage.ready ?? buildStage());
// Shows the clip of `picture` in the element `host`, from the start. Without a picture the host is hidden.
function showClip(host, picture) {
  const known = hasClip(picture); host.hidden = !known;
  if (!known) return;
  const key = picture.join() + host.id;
  if (stage.host === host && stage.shown === key && stage.g) return;
  endClip();
  Object.assign(stage, { host, shown: key, t: 0, drawn: '', flash: 0 });
  const { s, hemi, key: beam, points, floor, paper } = stage, [name, ...who] = picture, g = new THREE.Group(), waving = flags.length;
  lamps.length = 0; movers = []; cast = newCast();
  const { sky, from = [0, 2.4, 7.8], look = [0, 1.45, 0] } = PICTURES[name](g, ...who);
  ACTS[name]?.(g, cast, ...who);
  const cloths = flags.splice(waving), [top, low, ground, sunlight] = MOOD_SKIES[sky], k = paper.getContext('2d'), fade = k.createLinearGradient(0, 0, 0, 256);
  cloths.forEach((cloth, n) => moves(t => { const p = cloth.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setZ(i, Math.sin(x * 5 - t * 5 + n) * 0.09 * (x + 0.6)); } p.needsUpdate = true; }));
  fade.addColorStop(0, '#' + top.getHexString()); fade.addColorStop(0.62, '#' + low.getHexString()); fade.addColorStop(1, '#' + low.getHexString());
  k.fillStyle = fade; k.fillRect(0, 0, 2, 256); s.background.needsUpdate = true;
  s.fog.color.copy(low); floor.material.color.copy(ground); hemi.intensity = 0.35 + sunlight * 0.45; beam.intensity = sunlight * 1.5; beam.color.copy(mix('#ffffff', low, 0.25));
  points.forEach((p, i) => { const l = lamps[i]; p.intensity = l?.power ?? 0; if (l) { p.position.set(l.x, l.y, l.z); p.color.set(l.color); } });
  Object.assign(stage, { g, movers, from, look, lit: hemi.intensity, power: points.map(p => p.intensity) });
  s.add(g); host.append(stage.r.domElement);
}
function endClip() {
  const { g, s } = stage; if (!g) return;
  s.remove(g); const sharedGeo = new Set(_geos.values()), sharedMat = new Set([..._mats.values(), _starStuff, ..._keepers]);
  g.traverse(o => { if (o.isInstancedMesh) o.dispose(); if (o.isMesh && !sharedGeo.has(o.geometry)) o.geometry.dispose(); if (o.material && !sharedMat.has(o.material)) o.material.dispose(); });
  Object.assign(stage, { g: null, host: null, shown: '', movers: [] });
}
// The graphics chip has to prepare for a second canvas, which takes over half a second. That happens on the title screen, once it has been
// drawn, or else the first card of a war would come with a jerk. These two scenes use every kind of material there is.
let _warm = 0;
const _keepers = new Set();            // the chip forgets what it prepared once the last material of a kind is gone, so these stay
function warmUp() {
  if (stage.g || ++_warm !== 20) return;
  const host = document.createElement('div');
  for (const picture of [['razed'], ['wedding']]) {
    showClip(host, picture); if (!stage.g) return;
    stage.r.setSize(8, 8); for (const f of stage.movers) f(1);
    stage.g.traverse(o => { o.frustumCulled = false; if (o.material) _keepers.add(o.material); });
    stage.r.render(stage.s, stage.eye); endClip();
  }
}
// Time stands still behind an open card or timeline, so the map need not be drawn anew. See renderScene().
const atPictures = () => state === 'playing' && Boolean(card || logOpen);
// Called for every frame. With moving pictures switched off, a scene is drawn once and again only when its size changes.
function drawClip(dt) {
  if (_warm < 20 && (state === 'title' || state === 'paused')) warmUp();
  if (stage.g && !card && !logOpen) endClip();
  const { g, host, r, s, eye, points, hemi, from, look } = stage;
  if (!g || !atPictures()) return;                    // in a pause it waits for the player to come back
  const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
  const live = extras.clips, size = [w, h, devicePixelRatio, live].join();
  if (!live && stage.drawn === size) return;
  if (stage.drawn !== size) { r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.setSize(w, h); stage.drawn = size; }
  stage.t += Math.min(dt, 0.1); const t = live ? stage.t : STILL;
  for (const f of stage.movers) f(t);
  points.forEach((p, i) => { p.intensity = stage.power[i] * (1 + 0.07 * shiver(t * 0.7, i)); }); hemi.intensity = stage.lit + stage.flash;
  // Scenes are composed for a tall picture; a wide one sees the same height, a narrow one steps back. The camera comes a little closer
  // as the clip opens, then drifts, which shows how deep the scene is.
  const near = 0.55 * (1 - ease(t, -1, 4));
  eye.aspect = w / h; eye.position.set(from[0] + 0.26 * swing(t, 17), from[1] + 0.07 * swing(t, 13, 0.2), from[2] + near - 0.12 * swing(t, 23)); eye.lookAt(...look); eye.fov = eye.aspect < 0.72 ? 2 * Math.atan(Math.tan(0.3054) * 0.72 / eye.aspect) * 57.2958 : 35; eye.updateProjectionMatrix();
  r.render(s, eye);
}
