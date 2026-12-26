'use strict';

// ---- The map: four arms of road from the crossing to the castles ----------------
const LAND = { x: 10.5, z: 7 }, CELL = 1.75, COLS = 12, ROWS = 8;
const ARMS = [
  [[0, 0], [-2.2, -1.1], [-4.2, -3.2], [-5.2, -5.8], [-6.8, -8.2], [-9.4, -9.5], [-13.2, -11.2], [-17.4, -12.6]],
  [[0, 0], [0.6, -2], [1.8, -4.4], [4, -6.6], [6.6, -8.7], [10.4, -9.5], [15, -11.1], [19.2, -12.7]],
  [[0, 0], [2.6, 0.8], [5, 2.6], [6.2, 5.2], [7.6, 7.8], [10, 9.3], [13.6, 11.2], [17.6, 12.6]],
  [[0, 0], [-0.5, 2.2], [-2, 4.4], [-4.6, 6.3], [-7.6, 8.3], [-10.6, 9.3], [-14.4, 11], [-18.2, 12.2]],
].map(points => new THREE.CatmullRomCurve3(points.map(([x, z]) => new THREE.Vector3(x, 0, z))).getSpacedPoints(60).map(p => ({ x: p.x, z: p.z })));
// The gates stand further from your land than any tower can shoot.
const CASTLES = [[-20.6, -14.2], [19.9, -14.2], [19.9, 13.7], [-20.1, 13.1]], SEA = { x: -34, z: 12 };
const HALL = { x: -5.25, z: 1.75 };
const ORE = [[1, 1], [10, 2], [6, 6]];
const inLand = (x, z) => Math.abs(x) < LAND.x + 0.4 && Math.abs(z) < LAND.z + 0.4;
const cellAt = (x, z) => { const c = Math.floor((x + LAND.x) / CELL), r = Math.floor((z + LAND.z) / CELL); return c >= 0 && r >= 0 && c < COLS && r < ROWS ? { c, r } : null; };
const cellPos = (c, r) => ({ x: -LAND.x + (c + 0.5) * CELL, z: -LAND.z + (r + 0.5) * CELL });
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
function nearestRoad(p, landOnly) {
  let bestHit = null;
  ARMS.forEach((arm, a) => arm.forEach((q, i) => {
    if (landOnly && !(Math.abs(q.x) < LAND.x && Math.abs(q.z) < LAND.z)) return;
    const d = dist(p, q);
    if (!bestHit || d < bestHit.d) bestHit = { d, a, i, x: q.x, z: q.z };
  }));
  return bestHit;
}
const blockedCells = new Set(), oreCells = new Set(ORE.map(([c, r]) => c + ',' + r));
for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) {
  const p = cellPos(c, r);
  if (nearestRoad(p).d < 1.42 || (Math.abs(p.x - HALL.x) < 1.7 && Math.abs(p.z - HALL.z) < 1.7)) blockedCells.add(c + ',' + r);
}
const routeFrom = (house, target) => [...ARMS[house]].reverse().concat(ARMS[target].slice(1));
function routeTo(p, target) {
  const near = nearestRoad(p);
  return near.a === target ? ARMS[target].slice(near.i) : ARMS[near.a].slice(0, near.i + 1).reverse().concat(ARMS[target].slice(1));
}
