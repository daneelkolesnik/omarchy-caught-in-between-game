'use strict';

// ---- State of a round --------------------------------------------------------------
let side = Math.min(3, Math.max(0, saved.get('side', 1))), time, gold, blight, relation = [0, 0, 0, 0], houses, units = [], buildings = [], shots = [], beats, rumour, hall;
// `selected` is a building of yours, `viewed` the number of a house whose castle is open. Never both.
let mode = null, selected = null, viewed = null, cursor = { c: 5, r: 3 }, cursorShown = false, speed = 1, lastSpeed = 1, newsLeft = 0, _nextId = 1;
const foes = (a, b) => a !== b && (houses[a].marches === b || houses[b].marches === a) && houses[a].might > 0 && houses[b].might > 0;
const byDay = ([from, more]) => from + more * Math.min(1, time / RULES.storyLength);
const friendly = h => relation[h] >= RULES.friendlyAt;
const anger = h => relation[h] <= RULES.everythingAt ? 3 : relation[h] <= RULES.towersAt ? 2 : relation[h] <= RULES.hostileAt ? 1 : 0;
const troopsOf = house => units.reduce((n, u) => n + (u.house === house && !u.dead ? u.troops : 0), 0);
const armySize = () => troopsOf(YOU) + buildings.reduce((n, b) => n + (b.held ?? 0), 0);      // those waiting inside eat too
const armyLimit = () => Math.max(0, Math.floor((RULES.hallFood + buildings.reduce((n, b) => n + (b.type.id === 'farm' && b.ready <= 0 ? stat(b, 'feeds') : 0), 0)) * blight) + mealsNow());
const income = () => RULES.hallIncome + buildings.reduce((n, b) => n + (b.type.id === 'mine' && b.ready <= 0 ? stat(b, 'brings') : 0), 0);
const buildingAt = (c, r) => buildings.find(b => b.c === c && b.r === r);
const canBuild = (type, c, r) => { const k = c + ',' + r; return !blockedCells.has(k) && !buildingAt(c, r) && (type.id === 'mine') === oreCells.has(k); };

const bitter = house => houses[house].bitter > time;       // the news turned it against you not long ago
const cheer = (house, amount) => { if (!bitter(house) && relation[house] < RULES.cheerLimit) shift(house, Math.min(amount, RULES.cheerLimit - relation[house])); };
function shift(house, amount) {
  relation[house] = THREE.MathUtils.clamp(relation[house] + amount, house === side ? RULES.swornFloor : -100, 100);
}

// What a beat really does to you, given the side you took. The rumour shows the same numbers.
function outcome(beat) {
  const push = [0, 0, 0, 0];
  for (const [h, v] of Object.entries(beat.push ?? {})) push[h] += v;
  for (const [h, target] of Object.entries(beat.march ?? {}).map(([h, t]) => [Number(h), t])) {
    if (h === side) { push[target] -= houses[h].marches === target ? 0 : 35; continue; }
    if (target === side) push[h] -= houses[h].marches === side ? 0 : 40;
    else if (houses[h].marches === side) push[h] += 25;
    else if (target === houses[side].marches && houses[h].marches !== target) push[h] += 20;
  }
  push[side] = 0;
  return push;
}

function reset() {
  for (const b of buildings) scene.remove(b.model);
  for (const b of buildings) if (b.flag) scene.remove(b.flag);
  time = 0; gold = RULES.startGold; blight = 1; units = []; buildings = []; shots = []; score = 0;
  mode = null; selected = null; viewed = null; speed = lastSpeed = 1; newsLeft = 0; rumour = null; card = null; chronicle = []; ravens = newRavens();
  houses = HOUSES.map((h, i) => ({ marches: h.marches, might: [1, 1, 0.8, 0.8][i], timer: 3 + i * 7, store: RULES.store, ruler: 0 }));
  relation = [0, 5, -5, -10];
  for (let h = 0; h < 4; h++) if (houses[h].marches === side) relation[h] = -36;
  relation[houses[side].marches] = -42;
  relation[side] = 70;
  beats = STORY.map((beat, i) => ({ at: beat.at + (beat.steady ? 0 : (random() * 2 - 1) * 12), story: i, way: Math.floor(random() * beat.ways.length) }));
  hall = { id: 0, type: { id: 'hall', name: 'Your hall', hp: RULES.hallHp }, x: HALL.x, z: HALL.z, hp: RULES.hallHp, max: RULES.hallHp, level: 0, ready: 0, calm: 99, size: 1.7, model: hallModel };
  hallModel.visible = true; scene.add(hallModel);
  buildings.push(hall);
  const first = addBuilding(TYPE.barracks, 7, 3); first.ready = 0;
  addBuilding(TYPE.farm, 0, 5).ready = 0;
  addBuilding(TYPE.archer, 5, 4).ready = 0;
  for (const p of particles) p.life = 0;
  report = newReport();
  announce('news', 'The king is dead', `You are sworn to ${HOUSES[side].name}. ${HOUSES[houses[side].marches].name} is its enemy, so it is yours too. Everyone will use your road.`, 9);
}

function addBuilding(type, c, r) {
  const p = cellPos(c, r);
  const b = { id: _nextId++, type, c, r, x: p.x, z: p.z, level: 0, hp: type.hp, max: type.hp, ready: 1.6, readyFrom: 1.6, cool: random(), calm: 99, size: 0.8, spent: type.cost, angle: 0 };
  b.model = models[type.id]();
  b.model.position.set(b.x, 0, b.z);
  scene.add(b.model);
  if (type.id === 'barracks') {
    const spot = nearestRoad(b, true);
    b.home = { x: spot.x, z: spot.z }; b.target = null; b.train = 1.5; b.gather = 0; b.held = 0;
    b.flag = makeFlag(COLORS.you); scene.add(b.flag); placeFlag(b);
  }
  buildings.push(b);
  return b;
}

// `besides`: flags already standing. One that would cover another steps aside, for the eye only: soldiers go to the spot itself.
function placeFlag(b, besides = []) {
  const gate = b.target === null ? null : ARMS[b.target].at(-1), at = b.flag.position;
  if (gate) at.set(gate.x + (gate.x > 0 ? -1.6 : 1.6), 0, gate.z + (gate.z > 0 ? -1.5 : 1.5)); else at.set(b.home.x, 0, b.home.z);
  while (besides.some(o => Math.abs(o.flag.position.x - at.x) < 1.3 && Math.abs(o.flag.position.z - at.z) < 0.9)) at.x += at.x > 0 ? -0.35 : 0.35;
}
// Barracks are numbered from oldest to newest, and close the gap when one is lost.
const allBarracks = () => buildings.filter(b => b.type.id === 'barracks');
let showFlags = saved.get('all-flags', false);
function toggleFlags() { showFlags = !showFlags; saved.set('all-flags', showFlags); }

function setFlag(b, spot) {
  if (spot.house !== undefined) {
    if (friendly(spot.house)) { popAt(b.x, 2, b.z, 'They are friends', PALETTE.orange); return false; }
    b.target = spot.house;
    follow(b);
  } else { b.target = null; b.home = { x: spot.x, z: spot.z }; }
  placeFlag(b); b.wave = 1;
  note(`flag of ${label(b)} to ${b.target === null ? 'your road' : HOUSES[b.target].name}`);
  sound(520, 0.12, 'triangle', 780, 0.12);
  return true;
}
// New soldiers wait inside until `gather` thousand are there, then march to the flag as one stack.
const soldiersOf = b => b.held + units.reduce((n, u) => n + (u.band === b.id && !u.dead ? u.troops : 0), 0);
function release(b) {
  if (!b.held) return;
  const u = addUnit(YOU, b.x, b.z + 0.9, stat(b, 'skill'), b.held);
  u.barracks = b; u.band = b.id; b.held = 0;
  if (b.target !== null) sendRaid(u, b.target);
}
// Checked all the time: an order given once would miss whoever is out of reach just then, and leave them idle for good.
function follow(b) { for (const u of units) if (u.barracks === b && u.raid === null && !u.dead) sendRaid(u, b.target); }
// Everyone who belongs to a barracks: those it trained, and those it took over from a lost one.
const belongs = (u, b) => u.house === YOU && !u.dead && (u.band === b.id || (u.raid === null && u.barracks === b));
function sendRaid(u, house) { report.row.sent[house] += u.troops; u.raid = house; u.route = routeTo(u, house); u.step = 0; }
