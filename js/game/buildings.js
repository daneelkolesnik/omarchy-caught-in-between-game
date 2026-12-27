'use strict';

// ---- Buildings ------------------------------------------------------------------------
function hurtBuilding(b, amount, by) {
  b.hp -= amount; b.calm = 0; b.shaken = 0.15;
  if (random() < 0.25) noise(0.08, 0.07, 700);
  if (b.hp <= 0) destroy(b, by);
}

function destroy(b, by) {
  if (b.type === GATE_TYPE) return breakGate(b);
  if (b.type === WATCH_TYPE) return fellWatch(b, by);
  if (b.type === KEEP_TYPE) return fellKeep(b, by);
  burst(b.x, 0.8, b.z, COLORS.stoneHex, 26, 4.5); burst(b.x, 0.8, b.z, PALETTE.orange, 12, 4);
  noise(0.6, 0.35, 500); shake = Math.max(shake, b === hall ? 0.8 : 0.3);
  removeBuilding(b);
  note(`lost ${b === hall ? 'the hall' : label(b)}`);
  if (b === hall) {
    scene.remove(hall.model);
    endRound(false, { title: 'Your hall has fallen', detail: `You held the Crossing for ${warClock()}. The war goes on without you, as wars do.` });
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
  note(`lost ${label(g)}, level ${['I', 'II', 'III'][g.level]}`);
  openPassage(g); g.fell = true;
  burst(g.x, 0.8, g.z, COLORS.stoneHex, 26, 4.5); burst(g.x, 0.8, g.z, '#' + COLORS.wood.getHexString(), 18, 4);
  noise(0.6, 0.35, 420); shake = Math.max(shake, 0.4);
  announce('news', `The ${label(g)} has fallen`, 'The passage is open to everyone. Click it to build a new gate.', 6);
}
function raiseGate(g) {
  const cost = GATE_TYPE.cost[0];
  if (units.some(u => isThreat(u) && !u.dead && dist(u, g) < RULES.gateRoom)) return refuse(g, 'Enemies are too close');
  if (!canPay(cost)) return refuse(g, notEnough(cost));
  pay(cost);
  Object.assign(g, { hp: g.max, broken: false, fell: false, calm: 99, ready: 1.6, readyFrom: 1.6, spent: { ...cost } });
  burst(g.x, 0.2, g.z, COLORS.roadHex, 8, 2); noise(0.12, 0.15, 500);
  note(`built ${label(g)}`);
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
const watchTier = i => Math.max(0, Math.min(2, Math.floor((time - i % 3 * 12) / RULES.storyLength * 3)));
function fellWatch(w, by = YOU) {
  const { name } = HOUSES[w.h], spoils = WATCH_TYPE.spoils[w.level], before = relation[w.h];
  w.hp = 0; w.broken = true; w.back = 0;
  burst(w.x, 1, w.z, COLORS.stoneHex, 18, 4); noise(0.4, by === YOU ? 0.3 : 0.12, 450);
  if (by !== YOU) return note(`${HOUSES[by].name} tore down a watchtower of ${name}`);      // the spoils are theirs, and so is the anger
  gain(spoils); score += 60 * (w.level + 1);
  for (const [i, r] of RESOURCES.filter(r => spoils[r]).entries()) popAt(w.x, 2 + i * 0.9, w.z, `+${spoils[r]} ${r}`, PALETTE.yellow);
  sound(523, 0.2, 'triangle', 784, 0.12);
  shift(w.h, -RULES.watchAnger);
  houses[w.h].grudge = (houses[w.h].grudge ?? 0) + before - relation[w.h]; houses[w.h].quiet = 0;
  note(`tore down a level ${['I', 'II', 'III'][w.level]} watchtower of ${name}: ${costWords(spoils)}`);
}
function raiseWatch(w, level) { const was = w.max; w.level = level; w.max = stat(w, 'hp'); w.hp = w.broken ? w.max : w.hp + w.max - was; }
// Only the innermost gap has a clock (`back`). If a tower nearer to the castle falls, the clock starts anew there.
function planRebuilding(dt) {
  if (lastWar) return;                          // in the last war nothing is built up again, so every tower that falls counts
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
  watch.forEach((w, i) => {
    w.calm += dt; w.shaken = Math.max(0, (w.shaken ?? 0) - dt);
    if (houses[w.h].might <= 0) return;
    if (w.broken) {
      if (!w.back || time < w.back) return;
      raiseWatch(w, watchTier(i)); w.broken = false; w.back = 0; w.calm = 99;
    } else if (w.calm > 8) {
      if (w.level < watchTier(i)) raiseWatch(w, w.level + 1);
      if (!lastWar) w.hp = Math.min(w.max, w.hp + w.max * 0.012 * dt);
    }
    if ((w.cool -= dt) > 0) return;
    let target = null, near = stat(w, 'range');
    for (const u of units) if (!u.dead && watchHates(w.h, u)) { const d = dist(w, u); if (d < near) { near = d; target = u; } }
    if (!target) { w.cool = 0.15; return; }
    w.cool = stat(w, 'every');
    shots.push({ kind: 0, by: w.h, from: { x: w.x, y: 2.6, z: w.z }, target, x: target.x, z: target.z, t: 0, life: near / 15, dmg: stat(w, 'dmg'), hits: 1 });
  });
}

// ---- The castles --------------------------------------------------------------------------
const newKeeps = () => HOUSES.map((_, h) => ({ id: 'keep' + h, h, x: ARMS[h].at(-1).x, z: ARMS[h].at(-1).z, type: KEEP_TYPE, level: 0, hp: KEEP_TYPE.hp[0], max: KEEP_TYPE.hp[0], broken: false, cool: 0, calm: 99, size: 1.2, ready: 0, readyFrom: 1 }));
const openToAttack = h => houses[h].might > 0 && watch.every(w => w.h !== h || w.broken);
function updateKeeps(dt) {
  for (const k of keeps) {
    k.calm += dt; k.shaken = Math.max(0, (k.shaken ?? 0) - dt);
    if (houses[k.h].might <= 0) continue;
    if (k.calm > RULES.keepRest) {
      if (k.level < watchTier(0)) raiseWatch(k, k.level + 1);
      if (!lastWar) k.hp = Math.min(k.max, k.hp + k.max * RULES.keepHeals * dt);
    }
    if ((k.cool -= dt) > 0) continue;
    const near = units.filter(u => u.storm && goalOf(u) === k.h && !u.dead && mayStorm(u, k.h) && dist(k, u) < k.type.range);
    k.cool = near.length ? stat(k, 'every') : 0.15;
    // It shoots from two towers at once, at two different stacks if it can.
    if (near.length) for (const [i, target] of [near[0], near[1] ?? near[0]].entries()) shots.push({ kind: 0, by: k.h, from: { x: k.x + (i ? 1.4 : -1.4), y: 3.4, z: k.z }, target, x: target.x, z: target.z, t: 0, life: 0.2, dmg: stat(k, 'dmg'), hits: 1 });
  }
}
// A house without a castle has no armies, no loot and no towers under repair, until the story brings it back.
function fellKeep(k, by = YOU) {
  if (by !== YOU) return lostToWar(k, by);
  const h = k.h, house = houses[h], { name } = HOUSES[h], was = standing(), spoils = sumOf(k.type.spoils[k.level], { gold: Math.floor(house.store) });
  const thankful = warsOf(h);
  k.hp = 0; k.broken = true;
  for (const t of ravens.tasks) if (t.foe === h) t.done = Math.max(t.done, t.need);      // more than any favour against it asked for
  Object.assign(house, { before: house.might, might: 0, felled: 'you', store: 0 });
  for (const f of thankful) cheer(f, RULES.keepCheer);
  gain(spoils); score += 500 * (k.level + 1);
  disband(h);
  for (let i = 0; i < 5; i++) burst(CASTLES[h][0] + (random() - 0.5) * 6, 1 + random() * 3, CASTLES[h][1] + (random() - 0.5) * 6, i % 2 ? PALETTE.orange : COLORS.stoneHex, 24, 6);
  noise(1.1, 0.4, 380); sound(130, 0.9, 'sawtooth', 50, 0.14); shake = Math.max(shake, 0.7);
  aimArmies();
  const returns = planComeback(h), lines = [['good', `Plunder: ${costWords(spoils)}`], ...changes(was, [0, 0, 0, 0])];
  if (thankful.length) lines.push(['good', `${list(thankful.map(f => HOUSES[f].name), 'and')} will remember who did it`]);
  record('news', 'ruin', `You broke ${name}`, `Your soldiers tore down the castle of ${name}.`, lines);
  openCard({ kind: 'news', head: `${name} is broken`, body: `Your soldiers are in the halls of ${name}, and whoever could run has run. ${returns ? 'But a house is more than its walls. Sooner or later, somebody will raise its banner again.' : 'Nobody will raise its banner again before this war is over.'}`, picture: ['ruin', h], lines });
  note(`broke the castle of ${name}: ${costWords(spoils)}`);
}
// Another house broke it: the plunder is theirs, and whoever comes back has no quarrel with you.
function lostToWar(k, by) {
  const h = k.h, house = houses[h], { name } = HOUSES[h], winner = HOUSES[by].name, was = standing();
  k.hp = 0; k.broken = true;
  Object.assign(house, { before: house.might, might: 0, felled: 'war', store: 0, grudge: 0 });
  disband(h);
  for (let i = 0; i < 5; i++) burst(CASTLES[h][0] + (random() - 0.5) * 6, 1 + random() * 3, CASTLES[h][1] + (random() - 0.5) * 6, i % 2 ? PALETTE.orange : COLORS.stoneHex, 24, 6);
  noise(0.9, 0.3, 380); sound(130, 0.9, 'sawtooth', 50, 0.1); shake = Math.max(shake, 0.3);
  aimArmies();
  const returns = planComeback(h), lines = changes(was, [0, 0, 0, 0]);
  record('news', 'ruin', `${winner} broke ${name}`, `The army of ${winner} tore down the castle of ${name}.`, lines);
  openCard({ kind: 'news', head: `${winner} breaks ${name}`, body: `The army of ${winner} stood before the castle until its gate gave way. ${returns ? `${name} is scattered, but somebody will gather it again.` : `This war will end without ${name}.`}`, picture: ['ruin', h], lines });
  note(`${winner} broke the castle of ${name}`);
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
  k.broken = false; k.level = watchTier(0); k.max = stat(k, 'hp'); k.hp = k.max; k.calm = 99;
  houses[h].felled = null;
}

// ---- What gold buys ---------------------------------------------------------------------
const lotPrice = what => Math.round(RULES.trade[what] * famine(what) * (1 + RULES.trade.dearer * market[what]));
function updateMarket(dt) { for (const what in market) market[what] = Math.max(0, market[what] - dt / RULES.trade.calmsIn); }
function buyLot(what) {
  const price = lotPrice(what);
  if (gold < price) return refuse(hall, 'Not enough gold');
  gold -= price; gain({ [what]: RULES.trade.lot }); market[what]++;
  popAt(HALL.x, 2.6, HALL.z, `+${RULES.trade.lot} ${what}`, PALETTE.yellow); sound(700, 0.07, 'triangle', 950, 0.06);
  note(`bought ${RULES.trade.lot} ${what} for ${price} gold`);
}
// With no food left, soldiers go home one thousand at a time: those inside the barracks first, then the smallest army that is not fighting.
function updateHunger(dt) {
  if (food > 0 || income('food') >= 0) {
    hunger.wait = 0;
    if (canFeedMore()) { if (hunger.left) note(`${hunger.left}k soldiers went home hungry`); hunger.left = 0; hunger.told = false; }
    return;
  }
  if (!hunger.told) { hunger.told = true; note('out of food'); announce('news', 'Your soldiers are hungry', 'The stores are empty, and soldiers will leave until the rest can eat. Build farms, or buy food at the hall.', 8); }
  if ((hunger.wait += dt) < RULES.deserts) return;
  hunger.wait = 0;
  const inside = allBarracks().sort((a, b) => b.held - a.held)[0];
  if (inside?.held) { inside.held--; popAt(inside.x, 2.2, inside.z, '−1k hungry', PALETTE.orange); }
  else {
    const u = units.filter(o => o.house === YOU && !o.dead).sort((a, b) => inFight(a) - inFight(b) || a.troops - b.troops)[0];
    if (!u) return;
    popAt(u.x, 1.6, u.z, '−1k hungry', PALETTE.orange);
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
  if (underBlows(b)) return refuse(b, 'Not while it is attacked');
  if (gold < price) return refuse(b, 'Not enough gold');
  gold -= price; b.hp = b.max;
  popAt(b.x, 2.4, b.z, 'Repaired', PALETTE.green); noise(0.12, 0.15, 900); sound(440, 0.15, 'triangle', 660, 0.1);
  note(`repaired ${b === hall ? 'the hall' : label(b)} for ${price} gold`);
}

function hallDone() {
  const tier = ['I', 'II', 'III'][hall.level];
  note(`town hall ${tier} is ready`); sound(523, 0.3, 'triangle', 784, 0.12);
  announce('news', `Town hall ${tier} is ready`, `Everything you own can now be upgraded to level ${tier}.`, 7);
}

const inReach = (b, u, range) => isThreat(u) && dist(b, u) <= range;

function updateBuildings(dt) {
  let fed = canFeedMore();
  for (const b of [...buildings]) {
    b.calm += dt; b.shaken = Math.max(0, (b.shaken ?? 0) - dt);
    if (b.ready > 0) { b.ready -= dt; if (b.ready <= 0) { sound(330, 0.09, 'triangle', 500, 0.08); if (b === hall) hallDone(); } continue; }
    if (b.calm > 9 && b.hp < b.max) b.hp = Math.min(b.max, b.hp + b.max * 0.012 * dt);
    if (b.type.id === 'barracks') {
      if (b.target !== null && (friendly(b.target) || houses[b.target].might <= 0)) { b.target = null; placeFlag(b); popAt(b.x, 2.2, b.z, 'Flag back home', PALETTE.green); }
      if (fed && soldiersOf(b) < stat(b, 'keeps') && (b.train -= dt) <= 0) {
        b.train = stat(b, 'trains'); b.held++; fed = canFeedMore();
      }
      if (b.held >= b.gather && !b.inside) release(b);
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
    } else if (s.kind === 0) { if (s.target) hitStack(s.target, s.dmg, s.hits, s.by); }
    else {
      const dx = s.x - s.from.x, dz = s.z - s.from.z, d = Math.hypot(dx, dz) || 1;     // through the line behind the target
      for (const u of units) {
        if (!isThreat(u)) continue;
        const along = ((u.x - s.from.x) * dx + (u.z - s.from.z) * dz) / d, off = Math.abs((u.x - s.from.x) * dz - (u.z - s.from.z) * dx) / d;
        if (along > d - 0.5 && along < d + 3 && off < 0.28 + girth(u)) hitStack(u, s.dmg, s.hits);
      }
    }
  }
  shots = shots.filter(s => !s.done);
}
