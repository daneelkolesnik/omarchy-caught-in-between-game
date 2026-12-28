'use strict';

// ---- State of a round --------------------------------------------------------------
let side = Math.min(3, Math.max(0, saved.get('side', 1))), time, gold, wood, stone, food, hunger, blight, truceUntil = 0, fortified = 1, gates = [], watch = [], keeps = [], market = {}, relation = [0, 0, 0, 0], houses, units = [], buildings = [], shots = [], beats, rumour, hall;
// `fortified` is the level of all watchtowers and castles, counted from 0.
// `selected` is a building of yours, `viewed` the number of a house whose castle is open. Never both.
let mode = null, selected = null, viewed = null, cursor = { c: 9, r: 7 }, cursorShown = false, speed = 1, lastSpeed = 1, newsLeft = 0, _nextId = 1;
const foes = (a, b) => a !== b && a !== BANDITS && b !== BANDITS && (lastWar ? opposing(a, b) : houses[a].marches === b || houses[b].marches === a) && houses[a].might > 0 && houses[b].might > 0;
// Armies march only in a war. A house marches on its enemy, or on whoever marches on it, and stays home otherwise.
const atTruce = () => time < truceUntil;
const inWar = (a, b) => b !== null && foes(a, b);
function targetOf(h) {
  if (atTruce() || houses[h].might <= 0) return null;
  if (lastWar) return lastTarget(h);
  if (inWar(h, houses[h].marches)) return houses[h].marches;
  const attacker = houses.findIndex((o, k) => o.marches === h && foes(h, k));
  return attacker < 0 ? null : attacker;
}
const newBonds = h => [0, 1, 2, 3].map(k => BONDS.find(([a, b]) => (a === h && b === k) || (a === k && b === h))?.[2] ?? 0);
function setBond(a, b, value) {      // new lists each time, so a rumour can put the old ones back
  for (const [h, k] of [[a, b], [b, a]]) houses[h].bonds = houses[h].bonds.map((v, i) => i === k ? value : v);
}
const warsOf = h => [0, 1, 2, 3].filter(k => foes(h, k));
const byDay = ([from, more]) => from + more * Math.min(1, time / RULES.storyLength);
const friendly = h => relation[h] >= RULES.friendlyAt;
const anger = h => h === BANDITS ? 3 : relation[h] <= RULES.everythingAt ? 3 : relation[h] <= RULES.towersAt ? 2 : relation[h] <= RULES.hostileAt ? 1 : 0;
const troopsOf = house => units.reduce((n, u) => n + (u.house === house && !u.dead ? u.troops : 0), 0);
const armySize = () => troopsOf(YOU) + buildings.reduce((n, b) => n + (b.held ?? 0), 0);      // those waiting inside count, and eat
const troopRoom = () => buildings.reduce((n, b) => n + (b.type.id === 'barracks' && b.ready <= 0 ? stat(b, 'keeps') : 0), 0);
const foodMade = () => buildings.reduce((n, b) => n + (b.type.food && (b === hall || b.ready <= 0) ? stat(b, 'food') : 0), 0) * blight;
const canFeedMore = () => food + (income('food') - RULES.eats) * RULES.lasts >= -0.01;      // see `lasts` in RULES
// Food is what comes in minus what the soldiers eat, so it can be less than nothing.
const income = what => what === 'food' ? foodMade() - armySize() * RULES.eats : RULES.hallBrings[what] + buildings.reduce((n, b) => n + (b.type.from === what && b.ready <= 0 ? stat(b, 'brings') : 0), 0);
// Prices are bundles like { wood: 40, gold: 5 }.
const stockOf = what => what === 'wood' ? wood : what === 'stone' ? stone : what === 'food' ? food : gold;
const lacking = cost => RESOURCES.filter(k => stockOf(k) < (cost[k] ?? 0));
const canPay = cost => !lacking(cost).length;
function gain(bundle, sign = 1) { wood += sign * (bundle.wood ?? 0); stone += sign * (bundle.stone ?? 0); gold += sign * (bundle.gold ?? 0); food = Math.max(0, food + sign * (bundle.food ?? 0)); }
const pay = cost => gain(cost, -1);
// The stores of a castle. A new list each time, so a rumour can put the old one back.
const goodsIn = h => RESOURCES.reduce((n, r) => n + Math.floor(houses[h].stock[r]), 0);
const withinStock = (h, bundle) => Object.fromEntries(RESOURCES.map(r => [r, Math.min(Math.round(bundle[r] ?? 0), Math.floor(houses[h].stock[r]))]).filter(([, n]) => n > 0));
function stockUp(h, bundle, sign = 1) { houses[h].stock = Object.fromEntries(RESOURCES.map(r => [r, Math.max(0, houses[h].stock[r] + sign * (bundle[r] ?? 0))])); }
const partOf = (bundle, k) => Object.fromEntries(RESOURCES.map(r => [r, Math.round((bundle[r] ?? 0) * k)]).filter(([, n]) => n));
const sumOf = (a, b) => Object.fromEntries(RESOURCES.map(r => [r, (a[r] ?? 0) + (b[r] ?? 0)]).filter(([, n]) => n));
const costWords = cost => RESOURCES.filter(r => cost[r]).map(r => `${cost[r]} ${goodsWord(r)}`).join(', ') || T('nothing', 'нічого');
// Rates as the player's clock runs at 1×.
const perMinute = n => Math.round(n * RULES.pace * 60), perSecond = n => n * RULES.pace;
const buildingAt = (c, r) => buildings.find(b => b.c === c && b.r === r);
const canBuild = (type, c, r) => { const k = c + ',' + r; return !blockedCells.has(k) && !buildingAt(c, r) && (nodeCells.get(k) ?? null) === (type.from ? type.id : null); };

const bitter = house => houses[house].bitter > time;       // the news turned it against you not long ago
const cheer = (house, amount) => { if (!bitter(house) && relation[house] < RULES.cheerLimit) shift(house, Math.min(amount, RULES.cheerLimit - relation[house])); };
function shift(house, amount) {
  relation[house] = holdSide(house, THREE.MathUtils.clamp(relation[house] + amount, house === side ? RULES.swornFloor : -100, 100));
}

// What a beat really does to you, given the side you took. The rumour shows the same numbers.
function outcome(beat) {
  const push = [0, 0, 0, 0];
  for (const [h, v] of Object.entries(beat.push ?? {})) push[h] += v;
  for (const [h, target] of Object.entries(beat.march ?? {}).map(([h, t]) => [Number(h), t])) {
    if (h === side) { push[target] -= houses[h].marches === target ? 0 : 35; continue; }
    if (target === side) push[h] -= houses[h].marches === side ? 0 : 40;
    else if (houses[h].marches === side) push[h] += 25;
    else if (target === HOUSES[side].rival && houses[h].marches !== target) push[h] += 20;
  }
  push[side] = 0;
  return push;
}

function reset() {
  for (const b of buildings) scene.remove(b.model);
  for (const b of buildings) if (b.flag) scene.remove(b.flag);
  time = 0; ({ wood, stone, food, gold } = RULES.start); hunger = { wait: 0, left: 0, told: false }; blight = 1; truceUntil = 0; units = []; buildings = []; shots = []; score = 0;
  mode = null; selected = null; viewed = null; speed = lastSpeed = 1; newsLeft = 0; rumour = null; card = null; chronicle = []; logOpen = false; ravens = newRavens(); carts = []; stalls = [{}, {}, {}, {}]; lastWar = null; fortified = 1; camps = [];
  houses = HOUSES.map((h, i) => ({ marches: h.marches, might: 1, timer: RULES.firstMarch + i * 6, stock: { ...h.stock }, ruler: 0, felled: null, bonds: newBonds(i) }));      // felled: who brought it down, 'story' or 'you'
  relation = [0, 5, -5, -10];
  for (let h = 0; h < 4; h++) if (HOUSES[h].rival === side) relation[h] = -36;
  relation[HOUSES[side].rival] = -42;
  relation[side] = 70;
  beats = STORY.map((beat, i) => ({ at: beat.at + (beat.steady ? 0 : (random() * 2 - 1) * 12), story: i, way: Math.floor(random() * beat.ways.length) }));
  hall = { id: 0, type: HALL_TYPE, x: HALL.x, z: HALL.z, hp: HALL_TYPE.hp[0], max: HALL_TYPE.hp[0], level: 0, ready: 0, readyFrom: 1, calm: 99, size: 1.7, spent: {} };
  dress(hall);
  buildings.push(hall);
  // `broken`: nothing stands in the passage, whether a gate fell there (`fell`) or none was built yet.
  gates = GATES.map(g => ({ id: 'gate' + g.a, type: GATE_TYPE, x: g.x, z: g.z, level: 0, hp: 0, max: stat({ type: GATE_TYPE, level: 0 }, 'hp'), broken: true, fell: false, ready: 0, readyFrom: 1, calm: 99, size: 1.15, spent: {} }));
  watch = WATCHTOWERS.map(({ h, x, z }, i) => ({ id: 'watch' + i, h, x, z, type: WATCH_TYPE, level: fortified, hp: WATCH_TYPE.hp[fortified], max: WATCH_TYPE.hp[fortified], dealt: {}, broken: false, back: 0, cool: 0, calm: 99, size: 0.95, ready: 0, readyFrom: 1 }));
  keeps = newKeeps();
  market = { wood: 0, stone: 0, food: 0 };
  const free = (type, near, inside) => {             // the free plot nearest to a place, inside the wall or out
    const spots = [];
    for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) if (canBuild(type, c, r) && inWalls(cellPos(c, r)) === inside) spots.push({ c, r, d: dist(cellPos(c, r), near) });
    return spots.sort((a, b) => a.d - b.d)[0];
  };
  const start = (type, near, inside) => { const { c, r } = free(type, near, inside); addBuilding(type, c, r).ready = 0; };
  start(TYPE.tower, gates[HOUSES[side].rival], true);      // the one tower looks at the first enemy
  start(TYPE.barracks, { x: 3, z: 0 }, true);
  start(TYPE.farm, { x: -9.7, z: 3 }, false);
  start(TYPE.lumber, HALL, false);
  banditry = newBanditry();
  for (const p of particles) p.life = 0;
  report = newReport();
  record('news', 'crown', both(() => T('The king is dead', 'Король мертвий')), both(() => T(`Nobody was named to follow him, and four houses called their banners. You are sworn to ${HOUSES[side].name}.`, `Наступника він не назвав, і чотири доми скликали знамена. Твоя присяга належить дому ${nm(side)}.`)), [], { picture: ['king'] });
  recordWars([null, null, null, null]);
  announce('news', T('The king is dead', 'Король мертвий'), T(`You are sworn to ${HOUSES[side].name}. ${HOUSES[HOUSES[side].rival].name} is its enemy, so it is yours too. Every passage in your wall is open: click one to build a gate. Wood, stone and gold lie outside.`, `Твоя присяга належить дому ${nm(side)}. Його ворог ${nm(HOUSES[side].rival)}, тож він і твій. Усі проходи в мурі відчинені: клацни по проходу, щоб поставити браму. Дерево, камінь і золото лежать зовні.`), 12);
}

function addBuilding(type, c, r) {
  const p = cellPos(c, r);
  const b = { id: _nextId++, type, c, r, x: p.x, z: p.z, level: 0, hp: stat({ type, level: 0 }, 'hp'), max: stat({ type, level: 0 }, 'hp'), ready: 1.6, readyFrom: 1.6, cool: random(), calm: 99, size: 0.8, spent: { ...type.cost[0] }, angle: 0 };
  dress(b);
  if (type.id === 'barracks') {
    const spot = nearestRoad(b, true, true);
    b.home = { x: spot.x, z: spot.z }; b.target = null; b.train = 1.5; b.held = 0; b.inside = false;
    b.flag = makeFlag(COLORS.you); scene.add(b.flag); placeFlag(b);
  }
  buildings.push(b);
  if (type.id === 'barracks') for (const u of units) if (u.house === YOU && u.barracks?.id === undefined) u.barracks = b;      // whoever lost their barracks joins the new one
  return b;
}

// The highest level anything in town may reach. A hall under construction does not count yet.
const hallTier = () => hall.ready > 0 ? hall.level - 1 : hall.level;

// Timber at level I, stone at II, stone trimmed with gold at III.
function dress(b) {
  if (b.model) scene.remove(b.model);
  b.model = models[b.type.id](b.level);
  b.model.position.set(b.x, 0, b.z);
  scene.add(b.model);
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
  const camp = spot.camp ?? null, before = !camp ? null : b.camp ? b.before : b.target === null ? { ...b.home } : (({ x, z }) => ({ x, z }))(nearestRoad(b, true, true));      // where the flag returns to once the camp is gone
  if (spot.house !== undefined) {
    if (friendly(spot.house)) { popAt(b.x, 2, b.z, T('They are friends', 'Це друзі'), PALETTE.orange); return false; }
    if (houses[spot.house].might <= 0) { popAt(b.x, 2, b.z, T('Nobody is left there', 'Там нікого не лишилося'), PALETTE.orange); return false; }
    b.target = spot.house;
  } else { b.target = null; b.home = { x: spot.x, z: spot.z }; }
  b.camp = camp; b.before = before;
  if (b.inside) { b.inside = false; release(b); }
  follow(b); placeFlag(b); b.wave = 1;
  note(() => `flag of ${label(b)} to ${camp ? 'a bandit camp' : b.target === null ? `your land at ${Math.round(b.home.x)},${Math.round(b.home.z)}` : HOUSES[b.target].name}`);
  sound(520, 0.12, 'triangle', 780, 0.12);
  return true;
}
const soldiersOf = b => b.held + units.reduce((n, u) => n + (belongs(u, b) ? u.troops : 0), 0);
const doorOf = b => { const front = { x: b.x, z: b.z + 0.9 }; return inWalls(front) === inWalls(b) && !apart(b, front) ? front : { x: b.x, z: b.z - 0.9 }; };
// Every thousand marches to the flag as soon as it is trained. Only a recall keeps soldiers inside, and the flag sends them out as one stack.
function release(b) {
  if (!b.held) return;
  const door = doorOf(b), u = addUnit(YOU, door.x, door.z, stat(b, 'skill'), b.held);
  u.barracks = b; u.band = b.id; b.held = 0;
  if (b.target !== null) sendRaid(u, b.target);
}
// The flag rules everyone who belongs to a barracks, wherever they are and whatever they are doing. Checked all the time, so nobody
// is missed. They are the soldiers it trained, and those it took over from a lost barracks.
const belongs = (u, b) => u.house === YOU && !u.dead && u.barracks === b;
function follow(b) { for (const u of units) if (belongs(u, b) && u.raid !== b.target) { if (b.target === null) comeHome(u); else sendRaid(u, b.target); } }
const newOrder = { foe: null, prey: null, storm: false, siege: 0, step: 0, think: 0 };      // it drops whatever it was fighting
function sendRaid(u, house) {
  if (u.sent !== house) { report.row.sent[house] += u.troops; u.sent = house; }       // turning back and forth counts once
  Object.assign(u, newOrder, { raid: house, route: routeTo(u, house) });
}
// Back along the road until they stand on your land; from there they find the flag by themselves.
function comeHome(u) { Object.assign(u, newOrder, { raid: null, route: inLand(u.x, u.z) ? null : routeHome(u) }); }
// Recall: everyone walks back into the barracks, and stays there with the new ones until the flag moves or a second recall sends them back out.
function recall(b) {
  if (b.inside) {
    b.inside = false; release(b); placeFlag(b); b.wave = 1;
    note(() => `${label(b)} sends its soldiers back to the flag`); sound(392, 0.12, 'sawtooth', 587, 0.08);
    return;
  }
  b.inside = true; b.target = null;
  follow(b); placeFlag(b);
  note(() => `${label(b)} calls its soldiers back`); sound(587, 0.12, 'sawtooth', 392, 0.08);
}
function goInside(u) { u.barracks.held += u.troops; u.dead = true; }
