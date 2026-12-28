'use strict';

// ---- The map: a small country. Your land lies round the crossing, a house in every corner ----------------
// GAP is the strip of no man's land between two houses: a little more than the longest tower can shoot. WILDS is the wider one all
// round your land, which belongs to nobody.
const GAP = 9.2, WILDS = 15, REALM = { x: 72, z: 50.5 };
const LAND = { x: 17.5, z: 12.25 }, CELL = 1.75, COLS = 20, ROWS = 14;      // the grid of plots, over all your territory
const WALL = { x: 8.75, z: 5.25 };                                         // half the size of the walled town
// The market square, whole plots long and wide, with the hall on its north side. All four roads meet in its middle. They leave
// it at the corners and run straight through the wall along the plots, so no plot inside is lost to a slanting road.
const SQUARE = { x: 0, z: 0.875, w: 5.25, d: 2.625 }, STREET = 4.375;      // its middle, half its size, and how far the streets lie to each side
const MEET = [SQUARE.x, SQUARE.z], street = (sx, sz) => [MEET, [sx * 2.2, SQUARE.z + sz * 1.1], [sx * (STREET - 0.35), sz < 0 ? -1.3 : 2.9], [sx * STREET, sz < 0 ? -2.4 : 3.8], [sx * STREET, sz * 4.6], [sx * STREET, sz * 5.9]];
const ARMS = [
  [...street(-1, 1), [-6.4, 7.9], [-11.6, 10.4], [-18, 13], [-26, 17], [-34.3, 21.7], [-42.6, 26.2], [-46.6, 28.2]],
  [...street(1, -1), [6, -8.2], [11, -10.6], [18, -13], [26, -16.5], [34.5, -21.2], [43.1, -26.4], [47.1, -28.8]],
  [...street(1, 1), [6, 8.2], [10.5, 11], [17, 13.5], [25, 17], [33.3, 21.5], [41.6, 26.4], [45.6, 28.6]],
  [...street(-1, -1), [-5.6, -8.2], [-10, -11], [-16, -13.5], [-24, -17], [-32.5, -21.5], [-41.1, -26.4], [-45.6, -28.6]],
].map(points => new THREE.CatmullRomCurve3(points.map(([x, z]) => new THREE.Vector3(x, 0, z))).getSpacedPoints(138).map(p => ({ x: p.x, z: p.z })));
// Halvern has the desert in the south west, Greymarch the snow in the north east, Thornspire the meadows in the south east and
// Saltreach the warm coast in the north west.
const CASTLES = [[-52.8, 30], [48.4, -31.2], [50.1, 30.9], [-49.7, -30.6]], SEA = [[-65.7, -31.4, 12.75, 13.5], [-78, -43.4, 22, 19], [-82, -22.4, 17, 15]];      // the sea is a few ovals: middle and half size
// The ground a castle covers, the same as its model stands on (buildCastle), so nobody walks through its walls. `turn` is how the model
// is turned and `gate` the side its gate is on; a body is a circle of radius r, or a box from its left back to its right front corner.
const CASTLE_SIZE = 1.05, CASTLE_BODY = [
  { turn: 1.85, gate: 1, r: 4.7, front: 4.7 },
  { turn: -0.5, gate: 1, box: [-5.35, -9, 5.35, 1.15], front: 1.15 },
  { turn: 1.1, gate: -1, r: 3.6, front: 3.6 },
  { turn: -1.95, gate: -1, box: [-3.7, -2, 3.7, 2.6], front: 2, mirror: -1 },
];
// A point beside the castle of h, `ahead` in front of its middle towards the gate and `aside` of it.
function byCastle(h, ahead, aside = 0) {
  const { turn, gate } = CASTLE_BODY[h], s = Math.sin(turn) * gate, c = Math.cos(turn) * gate;
  return { x: CASTLES[h][0] + s * ahead + c * aside, z: CASTLES[h][1] + c * ahead - s * aside };
}
const CASTLE_GATES = CASTLES.map((_, h) => byCastle(h, CASTLE_BODY[h].front * CASTLE_SIZE));
// How far p is from the walls of the castle of h, below zero inside, and the way out as [x, z].
function castleGap(h, p) {
  const { turn, r, box, mirror = 1 } = CASTLE_BODY[h], s = Math.sin(turn), c = Math.cos(turn), dx = p.x - CASTLES[h][0], dz = p.z - CASTLES[h][1];
  const x = dx * c - dz * s, z = dx * s + dz * c, k = CASTLE_SIZE;
  let d, nx, nz;
  if (r) { const l = Math.hypot(x, z) || 1; d = l - r * k; nx = x / l; nz = z / l; }
  else {
    const [x0, z0, x1, z1] = (mirror < 0 ? [-box[2], box[1], -box[0], box[3]] : box).map(v => v * k), ox = x < x0 ? x - x0 : x > x1 ? x - x1 : 0, oz = z < z0 ? z - z0 : z > z1 ? z - z1 : 0;
    if (ox || oz) { d = Math.hypot(ox, oz); nx = ox / d; nz = oz / d; }
    else { const [least, a, b] = [[x - x0, -1, 0], [x1 - x, 1, 0], [z - z0, 0, -1], [z1 - z, 0, 1]].sort((a, b) => a[0] - b[0])[0]; d = -least; nx = a; nz = b; }
  }
  return { d, out: [nx * c + nz * s, -nx * s + nz * c] };
}
// The towers a castle gets around it from level II on, clear of its road and its gate.
const outworkSpots = (h, level) => Array.from({ length: [0, 5, 7][level] }, (_, i) => { const a = 0.3 + i / [0, 5, 7][level] * Math.PI * 2; return { x: CASTLES[h][0] + Math.cos(a) * 5, z: CASTLES[h][1] + Math.sin(a) * 5 }; })
  .filter(p => dist(p, ARMS[h].at(-1)) > 2.6 && dist(p, ARMS[h].at(-6)) > 2.2 && dist(p, CASTLE_GATES[h]) > 2.8);
const HALL = { x: 0, z: -3.5 };
// Plots that hold something worth gathering, by the building that gathers it. All of them lie outside the wall.
const NODES = {
  lumber: [[1, 5], [1, 6], [8, 1], [9, 1], [18, 8], [18, 9], [8, 12], [9, 12]],
  quarry: [[3, 4], [17, 5], [11, 11]],
  mine: [[2, 8], [11, 2], [16, 9]],
};
const nodeCells = new Map(Object.entries(NODES).flatMap(([id, cells]) => cells.map(([c, r]) => [c + ',' + r, id])));

const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const cellAt = (x, z) => { const c = Math.floor((x + LAND.x) / CELL), r = Math.floor((z + LAND.z) / CELL); return c >= 0 && r >= 0 && c < COLS && r < ROWS ? { c, r } : null; };
const cellPos = (c, r) => ({ x: -LAND.x + (c + 0.5) * CELL, z: -LAND.z + (r + 0.5) * CELL });

// ---- Territories -----------------------------------------------------------------------------------------
// Yours is a rounded shape. A house owns what is WILDS away from you and half a GAP from the lines that part the houses.
const OVAL = { x: 18.4, z: 13, n: 2.6 };
const inLand = (x, z) => (Math.abs(x) / OVAL.x) ** OVAL.n + (Math.abs(z) / OVAL.z) ** OVAL.n <= 1;
const YOUR_BORDER = Array.from({ length: 180 }, (_, i) => {
  const a = i / 180 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
  return { x: Math.sign(c) * Math.abs(c) ** (2 / OVAL.n) * OVAL.x, z: Math.sign(s) * Math.abs(s) ** (2 / OVAL.n) * OVAL.z };
});
const softMin = (a, b, k = 5) => { const h = Math.max(0, k - Math.abs(a - b)) / k; return Math.min(a, b) - h * h * k / 4; };
// How deep inside the territory of house h a point lies; below zero is outside.
function depthIn(h, p) {
  if (inLand(p.x, p.z)) return -GAP;
  const sx = CASTLES[h][0] > 0 ? 1 : -1, sz = CASTLES[h][1] > 0 ? 1 : -1;
  const fromYou = Math.min(...YOUR_BORDER.map(q => dist(p, q))) - WILDS;
  const fromX = sx * (p.x - Math.sin(p.z * 0.16) * 1.6) - GAP / 2 - 0.4, fromZ = sz * (p.z - Math.sin(p.x * 0.14) * 1.3) - GAP / 2 - 0.4;
  return softMin(fromYou, softMin(fromX, fromZ));
}
// The outline of each house, seen from its castle. `edge` marks points where the country ends, not the territory.
const BORDERS = CASTLES.map(([cx, cz], h) => Array.from({ length: 240 }, (_, i) => {
  const a = i / 240 * Math.PI * 2, at = d => ({ x: cx + Math.cos(a) * d, z: cz + Math.sin(a) * d }), out = p => Math.abs(p.x) > REALM.x || Math.abs(p.z) > REALM.z;
  let d = 0;
  while (!out(at(d + 0.6)) && depthIn(h, at(d + 0.6)) > 0) d += 0.6;
  if (out(at(d + 0.6))) return { ...at(d), edge: true };
  let far = d + 0.6;
  for (let n = 0; n < 8; n++) { const mid = (d + far) / 2; if (depthIn(h, at(mid)) > 0) d = mid; else far = mid; }
  return at(d);
}));

// ---- The river and the ridge ------------------------------------------------------------------------------
// They cross in the town and split everything outside the wall into four zones, one for each passage. Nobody crosses them, so
// the only way from one zone to another is through the town. Both take one row or column of plots; the rules see them as
// straight lines (DIVIDE), and only the pictures bend, far outside your land.
const DIVIDE = { x: 0.875, z: 0.875, bank: 0.85 };
const smooth = (points, n) => new THREE.CatmullRomCurve3(points.map(([x, z]) => new THREE.Vector3(x, 0, z))).getSpacedPoints(n).map(p => ({ x: p.x, z: p.z }));
// Both parts run the way the water flows: from the east under the town into the sea.
const RIVER = [
  smooth([[112, -2], [75, -1], [60, 1.6], [48, -0.6], [36, 1.8], [26, 0.3], [19, 0.875], [14, 0.875], [WALL.x + 0.1, 0.875]], 160),
  smooth([[-WALL.x - 0.1, 0.875], [-14, 0.875], [-19, 0.875], [-26, 0], [-34, 1.7], [-42, 0], [-51, 0.4], [-58.6, -5], [-62.6, -12], [-64.5, -20.5]], 135),
];
const RIDGE = [-1, 1].map(s => smooth([[0.875, s * 5.9], [0.875, s * 9], [0.875, s * 13], [1.8, s * 20], [-0.4, s * 28], [1.4, s * 38], [0.2, s * 54]], 90));
function nearAny(lines, p) { let d = Infinity; for (const line of lines) for (const q of line) d = Math.min(d, (p.x - q.x) ** 2 + (p.z - q.z) ** 2); return Math.sqrt(d); }
// Is the river or the ridge between two points? Inside the wall there is neither.
function apart(p, q) {
  const a = (DIVIDE.z - p.z) / (q.z - p.z), b = (DIVIDE.x - p.x) / (q.x - p.x);
  return (a > 0 && a < 1 && Math.abs(p.x + (q.x - p.x) * a) > WALL.x) || (b > 0 && b < 1 && Math.abs(p.z + (q.z - p.z) * b) > WALL.z);
}
// Moves a point out of the water and off the rocks, to the side on which `from` lies.
function onDryLand(p, from = p) {
  if (Math.abs(p.x) < WALL.x && Math.abs(p.z) < WALL.z) return p;
  const s = from.z < DIVIDE.z ? -1 : 1, t = from.x < DIVIDE.x ? -1 : 1;
  if (Math.abs(p.x) >= WALL.x && s * (p.z - DIVIDE.z) < DIVIDE.bank) p.z = DIVIDE.z + s * DIVIDE.bank;
  if (Math.abs(p.z) >= WALL.z && t * (p.x - DIVIDE.x) < DIVIDE.bank) p.x = DIVIDE.x + t * DIVIDE.bank;
  return p;
}
// The number of the passage, and of the house, whose zone a point lies in.
const zoneOf = p => p.z < DIVIDE.z ? p.x < DIVIDE.x ? 3 : 1 : p.x < DIVIDE.x ? 0 : 2;

// ---- Roads -----------------------------------------------------------------------------------------------
// `reach`: only roads you can get to without going round the river, the ridge or through the town.
function nearestRoad(p, landOnly, reach) {
  let bestHit = null;
  ARMS.forEach((arm, a) => arm.forEach((q, i) => {
    if (landOnly && !inLand(q.x, q.z)) return;
    const d = dist(p, q);
    if ((!bestHit || d < bestHit.d) && !(reach && apart(p, q))) bestHit = { d, a, i, x: q.x, z: q.z };
  }));
  return bestHit;
}
const routeFrom = (house, target) => [...ARMS[house]].reverse().concat(ARMS[target].slice(1));
function routeTo(p, target) {
  const near = nearestRoad(p, false, true);
  return near.a === target ? ARMS[target].slice(near.i) : ARMS[near.a].slice(0, near.i + 1).reverse().concat(ARMS[target].slice(1));
}
// From wherever p is, back along its road to the crossing.
function routeHome(p) { const near = nearestRoad(p, false, true); return ARMS[near.a].slice(0, near.i + 1).reverse(); }
// The watchtowers of the houses: three along every road, on alternating sides, the first a little behind
// the border and the last far enough from the castle that they do not stand in one heap.
const WATCHTOWERS = ARMS.flatMap((arm, h) => {
  const first = arm.findIndex(p => depthIn(h, p) > 1.2), last = arm.length - 15;
  return [0, 1, 2].map(n => {
    const i = Math.round(first + (last - first) * n / 2), p = arm[i], q = arm[i + 1], d = dist(p, q), s = n % 2 ? -1.75 : 1.75;
    return { h, x: p.x - (q.z - p.z) / d * s, z: p.z + (q.x - p.x) / d * s };
  });
});

// ---- The wall and its passages -------------------------------------------------------------------------------
const inWalls = p => Math.abs(p.x) < WALL.x && Math.abs(p.z) < WALL.z;
const GATE_HALF = 1.15;             // half the width of the opening
// One passage per road, where it meets the wall. It is open until you build a gate in it. `out` is the direction away from the town.
const GATES = ARMS.map((arm, a) => {
  const i = arm.findIndex(p => Math.abs(p.z) >= WALL.z), p = arm[i - 1], q = arm[i], k = (WALL.z - Math.abs(p.z)) / (Math.abs(q.z) - Math.abs(p.z));
  return { a, x: p.x + (q.x - p.x) * k, z: Math.sign(q.z) * WALL.z, out: Math.sign(q.z) };
});
// Does the straight way from p to q run into the wall, the river or the ridge? Through a gate is fine.
function wallBetween(p, q) {
  if (apart(p, q)) return true;
  const dx = q.x - p.x, dz = q.z - p.z;
  for (const s of [-1, 1]) {
    if (dx) { const t = (s * WALL.x - p.x) / dx; if (t > 0 && t < 1 && Math.abs(p.z + dz * t) <= WALL.z) return true; }
    if (dz) { const t = (s * WALL.z - p.z) / dz, x = p.x + dx * t; if (t > 0 && t < 1 && Math.abs(x) <= WALL.x && !GATES.some(g => g.out === s && Math.abs(x - g.x) < GATE_HALF)) return true; }
  }
  return false;
}
// The ways round the wall: past its four corners, and through each gate. All shortest ways between them are known beforehand.
const WAYPOINTS = [...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => ({ x: x * (WALL.x + 0.9), z: z * (WALL.z + 0.9) })), ...GATES.flatMap(g => [{ x: g.x, z: g.z - g.out }, { x: g.x, z: g.z + g.out }])];
function shortestWays(points) {
  const far = points.map(p => points.map(q => wallBetween(p, q) ? Infinity : dist(p, q))), next = points.map(() => points.map((_, j) => j));
  points.forEach((_, k) => points.forEach((_, i) => points.forEach((_, j) => { if (far[i][k] + far[k][j] < far[i][j]) { far[i][j] = far[i][k] + far[k][j]; next[i][j] = next[i][k]; } })));
  return { points, far, next };
}
const WAYS = { all: shortestWays(WAYPOINTS), round: shortestWays(WAYPOINTS.slice(0, 4)) };       // `round` never enters the town
// Where to walk next to get from p to q without climbing the wall.
function wayAround(p, q, { points, far, next }) {
  if (!wallBetween(p, q)) return q;
  const from = points.map(w => wallBetween(p, w) ? Infinity : dist(p, w)), to = points.map(w => wallBetween(w, q) ? Infinity : dist(w, q));
  let least = Infinity, i = -1, j = -1;
  from.forEach((a, n) => to.forEach((b, m) => { const d = a + far[n][m] + b; if (d < least - 1e-6) { least = d; i = n; j = m; } }));
  if (i < 0) return q;
  if (from[i] > 0.35) return points[i];
  return i === j ? q : points[next[i][j]];
}

// Where bandits may settle: two glades in the woods of every zone, one on each side of the road and about 6 from it, 4 or more outside
// your land, clear of the houses, the river and the ridge. Nothing grows there. Move them if the roads move.
const GLADES = [[-12, 17], [-22.5, 8.5], [12, -17], [22.5, -8], [22, 9], [10.5, 17.5], [-22, -9.5], [-10, -17.5]].map(([x, z]) => ({ x, z }));

const inSquare = p => Math.abs(p.x - SQUARE.x) < SQUARE.w && Math.abs(p.z - SQUARE.z) < SQUARE.d;
const blockedCells = new Set();
for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) {
  const p = cellPos(c, r), corner = [-1, 1].some(x => [-1, 1].some(z => !inLand(p.x + x * CELL * 0.4, p.z + z * CELL * 0.4)));
  if (corner || nearestRoad(p).d < 1.42 || inSquare(p) || (!inWalls(p) && (Math.abs(p.z - DIVIDE.z) < 0.1 || Math.abs(p.x - DIVIDE.x) < 0.1)) || (Math.abs(p.x - HALL.x) < 1.7 && Math.abs(p.z - HALL.z) < 1.7)) blockedCells.add(c + ',' + r);
}
