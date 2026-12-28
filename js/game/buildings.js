'use strict';

// ---- Buildings ------------------------------------------------------------------------
function hurtBuilding(b, amount, by) {
  if (b.dealt) b.dealt[by] = (b.dealt[by] ?? 0) + Math.min(amount, b.hp);
  b.hp -= amount; b.calm = 0; b.shaken = 0.15;
  if (random() < 0.25) noise(0.08, 0.07, 700);
  if (b.hp <= 0) destroy(b, by);
}

function destroy(b, by) {
  if (b.type === CAMP_TYPE) return burnCamp(b);
  if (b.type === GATE_TYPE) return breakGate(b);
  if (b.type === WATCH_TYPE) return fellWatch(b, by);
  if (b.type === KEEP_TYPE) return fellKeep(b, by);
  burst(b.x, 0.8, b.z, COLORS.stoneHex, 26, 4.5); burst(b.x, 0.8, b.z, PALETTE.orange, 12, 4);
  noise(0.6, 0.35, 500); shake = Math.max(shake, b === hall ? 0.8 : 0.3);
  removeBuilding(b);
  note(() => `lost ${b === hall ? 'the hall' : label(b)}`);
  if (b === hall) {
    scene.remove(hall.model);
    endRound(false, { title: T('Your hall has fallen', 'Твоя ратуша впала'), detail: T(`You held the Crossing for ${warClock()}. The war goes on without you, as wars do.`, `Перехрестя протрималося ${warClock()}. Війна триває без тебе, як і всі війни.`) });
  }
}

function removeBuilding(b) {
  if (b.held) release(b);                      // whoever waited inside gets out
  buildings = buildings.filter(o => o !== b);
  if (b !== hall) scene.remove(b.model);
  if (b.flag) scene.remove(b.flag);
  if (selected === b) { selected = null; if (mode && mode.kind !== 'build') mode = null; }
  if (b.type.id === 'barracks') {              // its soldiers find another flag, or hold where they stand
    const next = buildings.find(o => o.type.id === 'barracks') ?? { home: { ...b.home } };
    for (const u of units) if (u.barracks === b) u.barracks = next;
  }
}

// ---- Gates ----------------------------------------------------------------------------
// You choose which passages to close. A gate that falls is gone for good: the passage is open until you build a new one.
const openPassage = g => Object.assign(g, { hp: 0, broken: true, level: 0, max: stat({ type: GATE_TYPE, level: 0 }, 'hp'), ready: 0, spent: {} });
function breakGate(g) {
  note(() => `lost ${label(g)}, level ${['I', 'II', 'III'][g.level]}`);
  openPassage(g); g.fell = true;
  burst(g.x, 0.8, g.z, COLORS.stoneHex, 26, 4.5); burst(g.x, 0.8, g.z, '#' + COLORS.wood.getHexString(), 18, 4);
  noise(0.6, 0.35, 420); shake = Math.max(shake, 0.4);
  announce('news', T(`The ${label(g)} has fallen`, `Упала ${gateName(g)}`), T('The passage is open to everyone. Click it to build a new gate.', 'Прохід відчинений для всіх. Клацни по ньому, щоб поставити нову браму.'), 6);
}
function raiseGate(g) {
  const cost = GATE_TYPE.cost[0];
  if (units.some(u => isThreat(u) && !u.dead && dist(u, g) < RULES.gateRoom)) return refuse(g, T('Enemies are too close', 'Вороги надто близько'));
  if (!canPay(cost)) return refuse(g, notEnough(cost));
  pay(cost);
  Object.assign(g, { hp: g.max, broken: false, fell: false, calm: 99, ready: 1.6, readyFrom: 1.6, spent: { ...cost } });
  burst(g.x, 0.2, g.z, COLORS.roadHex, 8, 2); noise(0.12, 0.15, 500);
  note(() => `built ${label(g)}`);
}
function updateGates(dt) {
  for (const g of gates) {
    g.calm += dt; g.shaken = Math.max(0, (g.shaken ?? 0) - dt); g.ready = Math.max(0, g.ready - dt);
    if (!g.broken && g.calm >= RULES.gateRest) g.hp = Math.min(g.max, g.hp + g.max * stat(g, 'heals') * dt);
  }
}

// ---- The watchtowers of the houses ------------------------------------------------------
// Your raiders can tear them down for the spoils, and so can every army at war with the house. The house rebuilds them one at a time, from the castle outwards. Nobody
// mans or rebuilds them once it has fallen.
const watchHates = (h, u) => u.house === YOU ? u.raid === h && !friendly(h) : u.house !== h && !atTruce() && foes(h, u.house);
// The prize for a tower or a castle is split between everyone who struck it since it was last whole, by how much damage each did (`dealt`).
// Whoever made peace with its house in the meantime is out, and their part goes to the others.
function keepScores(b) {
  if (b.hp >= b.max) { for (const by in b.dealt) delete b.dealt[by]; return; }
  for (const by of Object.keys(b.dealt).map(Number)) if (by === YOU ? friendly(b.h) : !foes(by, b.h)) delete b.dealt[by];
}
// Whose part is how big, as [[who, part from 0 to 1], ...], the biggest first.
function sharesOf(b, last) {
  keepScores(b);
  const all = Object.entries(b.dealt).map(([by, n]) => [Number(by), n]), sum = all.reduce((n, [, d]) => n + d, 0);
  b.dealt = {};
  return sum > 0 ? all.map(([by, n]) => [by, n / sum]).sort((a, b) => b[1] - a[1]) : [[last, 1]];
}
const partOfYours = shares => shares.find(([by]) => by === YOU)?.[1] ?? 0;
const whoBroke = shares => list(shares.map(([by, part]) => `${by === YOU ? 'you' : HOUSES[by].name} (${Math.round(part * 100)}%)`), 'and');
// The houses put their part into their stores, and you get yours. Returns what you got.
function shareOut(prize, shares) {
  for (const [by, part] of shares) if (by !== YOU && houses[by].might > 0) stockUp(by, partOf(prize, part));
  const mine = partOf(prize, partOfYours(shares));
  gain(mine);
  return mine;
}
function fellWatch(w, by = YOU) {
  const { name } = HOUSES[w.h], before = relation[w.h];
  w.hp = 0;
  const shares = sharesOf(w, by), mine = partOfYours(shares), spoils = shareOut(WATCH_TYPE.spoils[w.level], shares);
  w.broken = true; w.back = 0;
  burst(w.x, 1, w.z, COLORS.stoneHex, 18, 4); noise(0.4, mine ? 0.3 : 0.12, 450);
  if (!mine) return note(() => `${whoBroke(shares)} tore down a watchtower of ${name}`);      // none of the spoils are yours, and none of the anger
  score += Math.round(60 * (w.level + 1) * mine);
  popGoods(w, spoils);
  sound(523, 0.2, 'triangle', 784, 0.12);
  shift(w.h, -RULES.watchAnger * mine);
  houses[w.h].grudge = (houses[w.h].grudge ?? 0) + before - relation[w.h]; houses[w.h].quiet = 0;
  note(() => `tore down a level ${['I', 'II', 'III'][w.level]} watchtower of ${name}: ${mine < 1 ? `${whoBroke(shares)}, your part ` : ''}${costWords(spoils)}`);
}
function raiseWatch(w, level) { const was = w.max; w.level = level; w.max = stat(w, 'hp'); w.hp = w.broken ? w.max : w.hp + w.max - was; }
// The houses mend, rebuild and strengthen nothing any more. You still can.
const loreOver = () => Boolean(lastWar);
// Only the innermost gap has a clock (`back`). If a tower nearer to the castle falls, the clock starts anew there.
function planRebuilding(dt) {
  if (loreOver()) return;                       // nothing is built up again, so every tower that falls counts
  houses.forEach((house, h) => {
    const next = house.might > 0 ? watch.findLast(w => w.h === h && w.broken) : null;
    for (const w of watch) if (w.h === h && w !== next) w.back = 0;
    if (!next) return;
    next.back ||= time + RULES.watchRebuild;
    if (units.some(u => !u.dead && (u.house === YOU || watchHates(h, u)) && dist(u, next) < 5)) next.back += dt;      // nobody builds next to enemies
  });
}
function updateWatch(dt) {
  planRebuilding(dt);
  watch.forEach(w => {
    keepScores(w);
    w.calm += dt; w.shaken = Math.max(0, (w.shaken ?? 0) - dt);
    if (houses[w.h].might <= 0) return;
    if (w.broken) {
      if (!w.back || time < w.back) return;
      raiseWatch(w, fortified); w.broken = false; w.back = 0; w.calm = 99;
      stockUp(w.h, RULES.watchCost, -1);
    } else if (w.calm > 8 && !loreOver()) {
      if (w.level < fortified) raiseWatch(w, w.level + 1);
      w.hp = Math.min(w.max, w.hp + w.max * 0.012 * dt);
    }
    if ((w.cool -= dt) > 0) return;
    let target = null, near = stat(w, 'range');
    for (const u of units) if (!u.dead && watchHates(w.h, u)) { const d = dist(w, u); if (d < near) { near = d; target = u; } }
    if (!target) { w.cool = 0.15; return; }
    w.cool = stat(w, 'every') / crewOf(w.h);
    shots.push({ kind: 0, by: w.h, from: { x: w.x, y: 2.6, z: w.z }, target, x: target.x, z: target.z, t: 0, life: near / 15, dmg: stat(w, 'dmg'), hits: stat(w, 'hits') });
  });
}

// ---- The castles --------------------------------------------------------------------------
const newKeeps = () => HOUSES.map((_, h) => ({ id: 'keep' + h, h, ...CASTLE_GATES[h], type: KEEP_TYPE, level: fortified, hp: KEEP_TYPE.hp[fortified], max: KEEP_TYPE.hp[fortified], dealt: {}, broken: false, cool: 0, calm: 99, size: 1.2, ready: 0, readyFrom: 1 }));
// Where its two ballistas stand: one on each side of the gate, high enough to shoot over it.
const KEEP_TOWERS = CASTLES.map((_, h) => [-1, 1].map(s => ({ ...byCastle(h, CASTLE_BODY[h].front * 0.72, s * [2.5, 4.4, 1.2, 2.8][h]), y: [3.4, 4.3, 6, 3.6][h] })));
const openToAttack = h => houses[h].might > 0 && watch.every(w => w.h !== h || w.broken);
function updateKeeps(dt) {
  for (const k of keeps) {
    keepScores(k);
    k.calm += dt; k.shaken = Math.max(0, (k.shaken ?? 0) - dt);
    if (houses[k.h].might <= 0) continue;
    if (k.calm > RULES.keepRest && !loreOver()) {
      if (k.level < fortified) raiseWatch(k, k.level + 1);
      k.hp = Math.min(k.max, k.hp + k.max * RULES.keepHeals * dt);
    }
    if ((k.cool -= dt) > 0) continue;
    const range = stat(k, 'range'), near = units.filter(u => u.storm && goalOf(u) === k.h && !u.dead && mayStorm(u, k.h) && dist(k, u) < range).sort((a, b) => b.troops - a.troops);
    k.cool = near.length ? stat(k, 'every') / crewOf(k.h) : 0.15;
    // Two bolts at once, one from each side of the gate, at two different stacks if it can.
    if (near.length) KEEP_TOWERS[k.h].forEach((from, i) => {
      const target = near[i] ?? near[0];
      shots.push({ kind: 1, by: k.h, from, target, x: target.x, z: target.z, t: 0, life: dist(from, target) / 22, dmg: stat(k, 'dmg'), hits: stat(k, 'hits') });
      burst(from.x, from.y, from.z, COLORS.stoneHex, 3, 1.2);
    });
    if (near.some(u => u.house === YOU)) sound(150, 0.14, 'sawtooth', 60, 0.08);
  }
}
// A house without a castle has no armies, no goods and no towers under repair, until the story brings it back. Its stores go to those
// who broke it, and it remembers whoever did most of it: `felled` is 'you' or 'war'.
function fellKeep(k, by = YOU) {
  const h = k.h, house = houses[h], { name } = HOUSES[h], was = standing(), stores = withinStock(h, house.stock), thankful = warsOf(h);
  k.hp = 0;
  const shares = sharesOf(k, by), mine = partOfYours(shares), [lead] = shares[0], yours = lead === YOU, winner = yours ? 'You' : HOUSES[lead].name, spoils = shareOut(stores, shares);
  k.broken = true;
  if (yours) for (const t of ravens.tasks) if (t.foe === h) t.done = Math.max(t.done, t.need);      // more than any favour against it asked for
  Object.assign(house, { before: house.might, might: 0, felled: yours ? 'you' : 'war', stock: { wood: 0, stone: 0, food: 0, gold: 0 } });
  if (!yours) house.grudge = 0;
  if (mine) { for (const f of thankful) cheer(f, RULES.keepCheer * mine); score += Math.round(500 * (k.level + 1) * mine); }
  disband(h);
  for (let i = 0; i < 5; i++) burst(CASTLES[h][0] + (random() - 0.5) * 6, 1 + random() * 3, CASTLES[h][1] + (random() - 0.5) * 6, i % 2 ? PALETTE.orange : COLORS.stoneHex, 24, 6);
  noise(1.1, mine ? 0.4 : 0.3, 380); sound(130, 0.9, 'sawtooth', 50, mine ? 0.14 : 0.1); shake = Math.max(shake, mine ? 0.7 : 0.3);
  aimArmies();
  const returns = planComeback(h), lines = both(() => {
    const lines = [];
    if (mine) lines.push(['good', T(`Your part of the stores${mine < 1 ? `, ${Math.round(mine * 100)}%` : ''}: ${costWords(spoils)}`, `Твоя частка комор${mine < 1 ? `, ${Math.round(mine * 100)}%` : ''}: ${costWords(spoils)}`)]);
    for (const [who, part] of shares) if (who !== YOU) lines.push(['plain', T(`${HOUSES[who].name} gets ${mine || shares.length > 1 ? `${Math.round(part * 100)}%: ` : ''}${costWords(partOf(stores, part))}`, `${nm(who)} бере ${mine || shares.length > 1 ? `${Math.round(part * 100)}%: ` : ''}${costWords(partOf(stores, part))}`)]);
    lines.push(...changes(was, [0, 0, 0, 0]));
    if (mine && thankful.length) lines.push(['good', T(`${list(thankful.map(f => HOUSES[f].name), 'and')} will remember who did it`, `${nms(thankful)} ${thankful.length > 1 ? 'пам’ятатимуть' : 'пам’ятатиме'}, хто це зробив`)]);
    return lines;
  });
  record('news', 'ruin', both(() => T(`${winner} broke ${name}`, `${yours ? 'Замок впав від твоєї руки' : `Замок узяв ${nm(lead)}`}: ${nm(h)}`)), both(() => yours ? T(`Your soldiers tore down the castle of ${name}.`, `Твої воїни зруйнували замок ${nm(h)}.`) : T(`The army of ${winner} tore down the castle of ${name}${mine ? ', with your help' : ''}.`, `${nm(lead)} зруйнував замок ${nm(h)}${mine ? ' з твоєю допомогою' : ''}.`)), lines, { picture: ['ruin', h] });
  openCard({ kind: 'news', head: both(() => yours ? T(`${name} is broken`, `${nm(h)} розбитий`) : T(`${winner} breaks ${name}`, `${nm(lead)} розбиває ${nm(h, 'a')}`)), picture: ['ruin', h], lines, body: both(() => yours
    ? T(`Your soldiers are in the halls of ${name}, and whoever could run has run. ${returns ? 'But a house is more than its walls. Sooner or later, somebody will raise its banner again.' : 'Nobody will raise its banner again before this war is over.'}`, `Твої воїни в залах замку ${nm(h)}, а хто міг утекти, той утік. ${returns ? 'Та дім це більше, ніж мури. Рано чи пізно хтось знову підійме його знамено.' : 'До кінця цієї війни вже ніхто не підійме його знамена.'}`)
    : T(`The army of ${winner} stood before the castle until its gate gave way${mine ? ', and your soldiers stood beside it' : ''}. ${returns ? `${name} is scattered, but somebody will gather it again.` : `This war will end without ${name}.`}`, `${nm(lead)} стояв перед замком, доки не піддалася брама${mine ? ', і твої воїни стояли поруч' : ''}. ${returns ? `${nm(h)} розпорошений, але хтось збере його знову.` : `Цю війну ${nm(h)} уже не дочекається.`}`)) });
  note(() => `the castle of ${name} fell to ${whoBroke(shares)}${mine ? `, your part ${costWords(spoils)}` : ''}`);
}
// Its soldiers scatter, and yours turn back home.
function disband(h) {
  for (const u of units) {
    if (u.house === h) { u.dead = true; burst(u.x, 0.5, u.z, HOUSES[h].color, 5, 2); }
    else if (u.house === YOU && u.raid === h) comeHome(u);
  }
}
function restoreKeep(h) {
  const k = keeps[h];
  k.broken = false; k.level = fortified; k.max = stat(k, 'hp'); k.hp = k.max; k.calm = 99; k.dealt = {};
  houses[h].felled = null;
}

// ---- What gold buys ---------------------------------------------------------------------
const lotPrice = what => Math.round(RULES.trade[what] * famine(what) * (1 + RULES.trade.dearer * market[what]));
function updateMarket(dt) { for (const what in market) market[what] = Math.max(0, market[what] - dt / RULES.trade.calmsIn); }
function buyLot(what) {
  const price = lotPrice(what);
  if (gold < price) return refuse(hall, T('Not enough gold', 'Бракує золота'));
  gold -= price; gain({ [what]: RULES.trade.lot }); market[what]++;
  popAt(HALL.x, 2.6, HALL.z, T(`+${RULES.trade.lot} ${what}`, `+${RULES.trade.lot} ${goodsWord(what)}`), PALETTE.yellow); sound(700, 0.07, 'triangle', 950, 0.06);
  note(() => `bought ${RULES.trade.lot} ${what} for ${price} gold`);
}
// With no food left, soldiers go home one thousand at a time: those inside the barracks first, then the smallest army that is not fighting.
function updateHunger(dt) {
  if (food > 0 || income('food') >= 0) {
    hunger.wait = 0;
    if (canFeedMore()) { if (hunger.left) note(() => `${hunger.left}k soldiers went home hungry`); hunger.left = 0; hunger.told = false; }
    return;
  }
  if (!hunger.told) { hunger.told = true; note(() => 'out of food'); announce('news', T('Your soldiers are hungry', 'Твої воїни голодні'), T('The stores are empty, and soldiers will leave until the rest can eat. Build farms, or buy food at the hall.', 'Комори порожні, і воїни йтимуть геть, доки решті не вистачить їжі. Будуй ферми або купи їжу в ратуші.'), 8); }
  if ((hunger.wait += dt) < RULES.deserts) return;
  hunger.wait = 0;
  const inside = allBarracks().sort((a, b) => b.held - a.held)[0];
  if (inside?.held) { inside.held--; popAt(inside.x, 2.2, inside.z, T('−1k hungry', '−1k з голоду'), PALETTE.orange); }
  else {
    const u = units.filter(o => o.house === YOU && !o.dead).sort((a, b) => inFight(a) - inFight(b) || a.troops - b.troops)[0];
    if (!u) return;
    popAt(u.x, 1.6, u.z, T('−1k hungry', '−1k з голоду'), PALETTE.orange);
    if (u.troops <= 1) u.dead = true; else { u.troops--; u.hp = Math.min(u.hp, u.each * u.troops); }
  }
  hunger.left++;
}
// Mending is at once, but never under blows: gold buys time between two attacks, not a gate that cannot fall.
function repairPrice(b) {
  const all = b === hall ? RULES.repair.hall[b.level] : b.type === GATE_TYPE ? RULES.repair.gate[b.level] : RESOURCES.reduce((n, r) => n + (b.spent[r] ?? 0), 0) * RULES.repair.worth;
  return b.broken || b.hp >= b.max - 0.5 || b.ready > 0 ? 0 : Math.max(1, Math.ceil(all * (1 - b.hp / b.max)));
}
const underBlows = b => b.calm < RULES.repair.calm;
function repair(b) {
  const price = repairPrice(b);
  if (!price) return;
  if (underBlows(b)) return refuse(b, T('Not while it is attacked', 'Не під ударами'));
  if (gold < price) return refuse(b, T('Not enough gold', 'Бракує золота'));
  gold -= price; b.hp = b.max;
  popAt(b.x, 2.4, b.z, T('Repaired', 'Полагоджено'), PALETTE.green); noise(0.12, 0.15, 900); sound(440, 0.15, 'triangle', 660, 0.1);
  note(() => `repaired ${b === hall ? 'the hall' : label(b)} for ${price} gold`);
}

function hallDone() {
  const tier = ['I', 'II', 'III'][hall.level];
  note(() => `town hall ${tier} is ready`); sound(523, 0.3, 'triangle', 784, 0.12);
  announce('news', T(`Town hall ${tier} is ready`, `Ратуша ${tier} готова`), T(`Everything you own can now be upgraded to level ${tier}.`, `Тепер усе місто можна покращити до рівня ${tier}.`), 7);
}

const inReach = (b, u, range) => isThreat(u) && dist(b, u) <= range;

function updateBuildings(dt) {
  let fed = canFeedMore();
  for (const b of [...buildings]) {
    b.calm += dt; b.shaken = Math.max(0, (b.shaken ?? 0) - dt);
    if (b.ready > 0) { b.ready -= dt; if (b.ready <= 0) { sound(330, 0.09, 'triangle', 500, 0.08); if (b === hall) hallDone(); } continue; }
    if (b.calm > 9 && b.hp < b.max) b.hp = Math.min(b.max, b.hp + b.max * 0.012 * dt);
    if (b.type.id === 'barracks') {
      if (b.target !== null && (friendly(b.target) || houses[b.target].might <= 0)) { b.target = null; placeFlag(b); popAt(b.x, 2.2, b.z, T('Flag back home', 'Прапор удома'), PALETTE.green); }
      if (fed && soldiersOf(b) < stat(b, 'keeps') && (b.train -= dt) <= 0) {
        b.train = stat(b, 'trains'); b.held++; fed = canFeedMore();
      }
      if (!b.inside) release(b);
      follow(b);
    }
    if (!b.type.tower) continue;
    const range = stat(b, 'range');
    b.kick = Math.max(0, (b.kick ?? 0) - dt * 4);
    if (b.type.id === 'beacon') {
      for (const o of [...buildings, ...gates]) if (!o.broken && dist(b, o) <= range) { if (!(o.lit > time) || o.boost < stat(b, 'boost')) o.boost = stat(b, 'boost'); o.lit = time + 0.3; if (o.hp < o.max) o.hp = Math.min(o.max, o.hp + 1.6 * stat(b, 'heal') * dt); }
      for (const u of units) if (u.house === YOU && !u.dead && dist(b, u) <= range) u.hp = Math.min(u.each * u.troops, u.hp + 1.2 * stat(b, 'heal') * u.troops * dt);
      continue;
    }
    b.cool -= dt * (b.lit > time ? b.boost ?? 1.35 : 1);
    if (b.cool > 0) continue;
    if (b.type.id === 'tar') {
      let any = false;
      for (const u of units) if (inReach(b, u, range)) { u.slow = 0.7; hitStack(u, stat(b, 'dmg') * b.type.every); any = true; }
      b.cool = b.type.every; b.busy = any;
      continue;
    }
    let target = null, most = -1;                     // whoever is furthest along the road, so nobody slips by
    for (const u of units) if (inReach(b, u, range)) { const w = (u.prey ? 100 : 0) + u.step - dist(b, u) * 0.1; if (w > most) { most = w; target = u; } }
    if (!target) { b.cool = 0.1; continue; }
    b.cool = stat(b, 'every'); b.angle = Math.atan2(target.x - b.x, target.z - b.z); b.kick = 1;
    const d = dist(b, target), from = { x: b.x, y: 2.1 + b.level * 0.25, z: b.z };
    if (b.type.id === 'tower') { shots.push({ kind: 3, from, target, x: target.x, z: target.z, t: 0, life: 0.25 + d / 11, dmg: stat(b, 'dmg'), hits: stat(b, 'hits') }); noise(0.05, 0.05, 900); }
    if (b.type.id === 'archer') { shots.push({ kind: 0, from, target, x: target.x, z: target.z, t: 0, life: d / 15, dmg: stat(b, 'dmg'), hits: stat(b, 'hits') }); noise(0.04, 0.05, 5200); }
    if (b.type.id === 'ballista') { shots.push({ kind: 1, from, target, x: target.x, z: target.z, t: 0, life: d / 22, dmg: stat(b, 'dmg'), hits: stat(b, 'hits') }); sound(170, 0.12, 'sawtooth', 70, 0.07); }
    if (b.type.id === 'mangonel') {
      const ahead = target.foe || target.prey || !target.route ? target : target.route[Math.min(target.route.length - 1, target.step + 3)];
      shots.push({ kind: 2, from, x: ahead.x, z: ahead.z, t: 0, life: 0.55 + d / 14, dmg: stat(b, 'dmg'), hits: stat(b, 'hits') }); noise(0.12, 0.09, 400);
    }
  }
}

function updateShots(dt) {
  for (const s of shots) {
    s.t += dt;
    if (s.target?.dead) s.target = living(s.target);
    if (s.target) { s.x = s.target.x; s.z = s.target.z; }
    if (s.t < s.life) continue;
    s.done = true;
    if (s.kind === 2) {
      burst(s.x, 0.2, s.z, COLORS.stoneHex, 9, 3); noise(0.2, 0.12, 380);
      for (const u of units) if (isThreat(u) && dist(u, s) < 1.33 + girth(u)) hitStack(u, s.dmg, s.hits);
    } else if (s.kind === 0 || s.kind === 3) {      // an arrow, or a rock from a simple tower
      if (s.kind === 3) burst(s.x, 0.4, s.z, COLORS.stoneHex, 3, 1.6);
      if (s.target) hitStack(s.target, s.dmg, s.hits, s.by);
    }
    else {
      const dx = s.x - s.from.x, dz = s.z - s.from.z, d = Math.hypot(dx, dz) || 1;     // through the line behind the target
      for (const u of units) {
        if (s.by === undefined ? !isThreat(u) : u.dead || !watchHates(s.by, u)) continue;
        const along = ((u.x - s.from.x) * dx + (u.z - s.from.z) * dz) / d, off = Math.abs((u.x - s.from.x) * dz - (u.z - s.from.z) * dx) / d;
        if (along > d - 0.5 && along < d + 3 && off < 0.28 + girth(u)) hitStack(u, s.dmg, s.hits, s.by);
      }
    }
  }
  shots = shots.filter(s => !s.done);
}
