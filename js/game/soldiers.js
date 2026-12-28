'use strict';

// ---- Soldiers -----------------------------------------------------------------------
// A unit is a stack: `troops` thousands who share one pool of health. `each` and `dmg` are per thousand.
function addUnit(house, x, z, power = 1, troops = 1) {
  const each = RULES.soldierHp * power;
  const u = { house, x, z, troops, each, hp: each * troops, dmg: RULES.soldierDmg * Math.sqrt(power), lane: 0.12 + random() * 0.5, cool: random() * 0.6, think: random() * 0.25, foe: null, prey: null, siege: 0, step: 0, route: null, raid: null, band: null, turn: 0, pace: random() * 6, slow: 0, hit: 0, lead: false, slot: _nextId++ };
  units.push(u);
  return u;
}
// Equal numbers meet, `front` thousands a side at most, and both sides pay for it. So 3k against 10k costs both
// about 3k: a bigger stack outlasts a smaller one, it does not wipe it out for free.
function clash(u, foe) {
  const n = Math.min(u.troops, foe.troops, RULES.front), answered = foe.foe === u;
  if (u.house === YOU && u.raid === foe.house) drawBlood(foe);
  if (foe.house === YOU && foe.raid === u.house) drawBlood(u);
  hurtUnit(foe, u.dmg * n, u.house);
  if (!answered) hurtUnit(u, foe.dmg * n, foe.house);       // it is busy with someone else, but nobody strikes for free
}
// Your raiders fight a soldier of the house they march on. A neutral house takes that as war at once. The anger fades
// like that of any raid, but not while the fighting goes on.
function drawBlood({ house, x, z }) {
  houses[house].quiet = 0;
  if (anger(house) > 0) return;
  const { name } = HOUSES[house], before = relation[house], rank = moodRank(house);
  shift(house, RULES.firstBlood - before);
  houses[house].grudge = (houses[house].grudge ?? 0) + before - relation[house];
  popAt(x, 2.2, z, T('First blood', 'Перша кров'), PALETTE.orange); sound(196, 0.35, 'sawtooth', 110, 0.1);
  note(() => `first blood with ${name} (${Math.round(before)} to ${Math.round(relation[house])})`);
  record('news', 'drop', both(() => T('First blood', 'Перша кров')), both(() => T(`Your raiders attacked soldiers of ${name}.`, `Твої нападники вдарили по воїнах дому ${nm(house)}.`)), both(() => [['bad', T(`${name}: ${moodWord(rank)} → ${moodOf(house)}. It ${said(DEEDS[anger(house)])}`, `${nm(house)}: ${moodWord(rank)} → ${moodOf(house)}. Він ${said(DEEDS[anger(house)])}`)]]), { picture: ['battle', YOU, house] });
  announce('news', T('First blood', 'Перша кров'), T(`Your raiders attacked soldiers of ${name}, so it is hostile now. It calms down once you leave it in peace.`, `Твої нападники вдарили по воїнах дому ${nm(house)}, і тепер він ворожий. Він заспокоїться, якщо дати йому спокій.`), 7);
}
// Whom your towers and guards fight.
const isThreat = u => u.house !== YOU && !u.dead && anger(u.house) > 0;
const patience = u => RULES.siegeSeconds + RULES.siegeMore * u.troops;
const sizeOf = u => u.troops > 8 ? 2 : u.troops >= 4 ? 1 : 0;      // one soldier, a squad, an army
const girth = u => [0.22, 0.42, 0.62][sizeOf(u)];

// Two stacks that touch become one if they are the same people going to the same place, also in the middle of a fight.
// Your soldiers only ever join others of the barracks that trained them (`band`), as guards and as raiders.
function samePlace(a, b) {
  if (a.house === BANDITS) return a.camp === b.camp && a.job === b.job && !a.bag && !b.bag;
  if (a.house !== YOU) return a.aim === b.aim && Boolean(a.storm) === Boolean(b.storm);
  if (a.band !== b.band) return false;
  if (a.raid !== null || b.raid !== null) return a.raid === b.raid && Boolean(a.storm) === Boolean(b.storm);
  const p = a.barracks, q = b.barracks;
  return p === q || (p.id === undefined && q.id === undefined && p.home.x === q.home.x && p.home.z === q.home.z);
}
// Bands that share a flag stand side by side: the first on the spot, the others round it.
function post(u) {
  const home = u.barracks.home, bands = [...new Set(units.filter(v => v.house === YOU && v.raid === null && !v.dead && dist(v.barracks.home, home) < 1.3).map(v => v.band))].sort((a, b) => a - b);
  const n = bands.indexOf(u.band);
  return n < 1 ? home : onDryLand({ x: home.x + Math.cos(n * 1.0472) * 1.35, z: home.z + Math.sin(n * 1.0472) * 1.35 }, home);
}
const canMerge = (a, b) => a.house === b.house && samePlace(a, b);
const inFight = u => Boolean(u.foe || u.prey);
const JOIN = { from: 3.5, reach: 0.9 };      // how near to a fight of their own people newcomers join it, and how far past the elbows of others they get in
// The bigger stack of the same people that is fighting close by. Newcomers go to it instead of starting a second fight beside it.
function matesAhead(u) {
  let best = null, near = JOIN.from;
  for (const v of units) {
    if (v === u || v.dead || !inFight(v) || !canMerge(u, v) || v.troops < u.troops || (v.troops === u.troops && v.slot > u.slot)) continue;
    const d = dist(u, v);
    if (d < near && inWalls(u) === inWalls(v) && !apart(u, v)) { near = d; best = v; }
  }
  return best;
}
function merge(a, b) {
  const [big, small] = b.troops > a.troops ? [b, a] : [a, b], all = big.troops + small.troops;
  const blend = key => (big[key] * big.troops + small[key] * small.troops) / all;
  big.each = blend('each'); big.dmg = blend('dmg'); big.siege = blend('siege');
  if (!inFight(big)) { big.foe = small.foe; big.prey = small.prey; }
  big.hp += small.hp; big.troops = all; big.lead ||= small.lead; big.bags ||= small.bags; big.joined = 0.3;
  small.dead = true; small.into = big;                // arrows in the air follow it into the new stack
}
const living = u => { while (u?.into) u = u.into; return u && !u.dead ? u : null; };

function areEnemies(a, b) {
  if (a.house === b.house) return false;
  if (a.house !== YOU && b.house !== YOU) {
    if (a.house === BANDITS || b.house === BANDITS) return false;        // they leave the houses alone, and the other way round
    if (!atTruce() && foes(a.house, b.house)) return true;
    if (atTruce()) return false;
    return inLand(a.x, a.z) && ((friendly(a.house) && anger(b.house) > 0) || (friendly(b.house) && anger(a.house) > 0));
  }
  const mine = a.house === YOU ? a : b, theirs = mine === a ? b : a;
  return isThreat(theirs) || (mine.raid === theirs.house && !friendly(theirs.house));
}

// Hostile soldiers cannot enter the town while the gate of their zone stands. Everyone else walks through, and anyone may leave.
const gateOf = p => gates[zoneOf(p)];
const isHostile = u => u.house !== YOU && anger(u.house) > 0;
const shutOut = u => isHostile(u) && !inWalls(u) && !gateOf(u).broken;
function gateAhead(u) {
  if (!shutOut(u)) return null;
  const g = gateOf(u), next = u.route[Math.min(u.route.length - 1, u.step + 4)];
  return dist(u, g) < 2.1 && inWalls(next) ? g : null;
}

const goalOf = u => u.house === YOU ? u.raid : u.aim;      // the house a stack marches on
// Raiders and the armies of the houses tear down every watchtower of their enemy that they pass on the way to the castle.
function watchAhead(u) {
  const h = goalOf(u);
  if (h === null || h === undefined || h === YOU || houses[h].might <= 0 || (u.house === YOU ? friendly(h) : atTruce() || !foes(u.house, h))) return null;
  return watch.find(w => w.h === h && !w.broken && dist(u, w) < 3) ?? null;
}

// Those who reached the castle stay to storm it, yours and those of the houses: first the towers that still stand, then the castle itself.
const mayStorm = (u, h) => h === YOU || houses[h].might > 0 && (u.house === YOU ? !friendly(h) : !atTruce() && foes(u.house, h));
// In the last war an army may march on you: then it storms your hall.
const stormAhead = u => goalOf(u) === YOU ? hall : mayStorm(u, goalOf(u)) ? watch.findLast(w => w.h === goalOf(u) && !w.broken) ?? keeps[goalOf(u)] : null;

function think(u) {
  const guard = u.house === YOU && u.raid === null;
  let reach = guard ? 4.2 : 2.5;
  u.foe = null;
  if (guard && u.barracks.inside) { u.prey = null; return; }          // called back: they look for no fight
  const out = shutOut(u) || u.house === BANDITS;         // bandits chase nobody into the town
  for (const v of units) {
    if (v.dead || !areEnemies(u, v) || (out && inWalls(v))) continue;
    const d = dist(u, v);
    if (d < reach && (!guard || dist(v, u.barracks.home) < 6) && !apart(u, v)) { reach = d; u.foe = v; }
  }
  if (u.foe) { u.prey = null; return; }
  if (u.house === BANDITS) return;
  if (u.house === YOU) { u.prey = u.raid === null ? (u.barracks.camp && camps.find(c => c.id === u.barracks.camp && dist(u, c) < 3)) || null : u.storm ? stormAhead(u) : watchAhead(u); return; }
  const tower = watchAhead(u);
  if (tower) { u.prey = tower; return; }
  if (u.storm) { u.prey = stormAhead(u); return; }
  const mad = anger(u.house);
  if (u.prey?.type === GATE_TYPE) { if (!mad || u.prey.broken) u.prey = null; return; }
  if (mad < 2 || !inLand(u.x, u.z) || u.siege > patience(u)) { u.prey = null; return; }
  if (u.prey && u.prey.hp > 0) return;
  u.prey = null;
  let near = mad === 3 ? 6.5 : 2.9;
  for (const b of buildings) {
    if ((mad === 2 && !b.type.tower) || inWalls(b) !== inWalls(u)) continue;
    const d = dist(u, b) - (b === hall ? 1 : 0);
    if (d < near && !apart(u, b)) { near = d; u.prey = b; }
  }
}

function walk(u, x, z, dt, closeEnough = 0.05) {
  const dx = x - u.x, dz = z - u.z, d = Math.hypot(dx, dz);
  if (d <= closeEnough) return true;
  const step = Math.min(d, RULES.soldierSpeed * (u.slow > 0 ? 0.5 : 1) * dt), way = wayAround(u, { x, z }, shutOut(u) || u.house === BANDITS ? WAYS.round : WAYS.all);
  if (way.x !== x || way.z !== z) {                          // the wall is in between: to its corner or a gate first
    const l = dist(u, way) || 1;
    u.x += (way.x - u.x) / l * step; u.z += (way.z - u.z) / l * step;
    u.turn = Math.atan2(way.x - u.x, way.z - u.z); u.pace += step * 5; u.moving = true;
    return false;
  }
  u.x += dx / d * step; u.z += dz / d * step;
  u.turn = Math.atan2(dx, dz); u.pace += step * 5; u.moving = true;
  return d - step <= closeEnough;
}

// Whoever storms a castle need not stand at its gate: any wall close to it will do.
const atWall = u => u.prey.type === KEEP_TYPE && dist(u, u.prey) < 4.5 && castleGap(u.prey.h, u).d < girth(u) + 0.35;
// Nobody walks through a castle, or through the towers around it.
function keepOutOfCastles(u) {
  if (Math.abs(u.x) < 25) return;
  const h = zoneOf(u), room = girth(u) + 0.15, { d, out } = castleGap(h, u);
  if (d > 9) return;
  if (!keeps[h].broken) for (const p of outworkSpots(h, keeps[h].level)) { const l = dist(u, p), near = room + 0.6; if (l < near && l > 1e-6) { u.x += (u.x - p.x) / l * (near - l); u.z += (u.z - p.z) / l * (near - l); } }
  if (d < room) { u.x += out[0] * (room - d); u.z += out[1] * (room - d); }
}

function updateUnits(dt) {
  const before = units.map(u => shutOut(u) || (u.house === BANDITS && !inWalls(u)) ? { u, x: u.x, z: u.z } : null), stood = units.map(u => ({ x: u.x, z: u.z }));
  const all = units;
  for (const u of units) {
    if (u.dead) continue;
    if (u.house === YOU && u.raid === null && inLand(u.x, u.z)) { u.route = null; u.bags = false; u.sent = null; }      // home again
    u.moving = false; u.cool -= dt; u.slow -= dt; u.hit -= dt;
    if ((u.think -= dt) <= 0) { u.think = 0.22; think(u); }
    if (u.foe?.dead) u.foe = living(u.foe);
    const mate = matesAhead(u);
    if (mate) walk(u, mate.x, mate.z, dt, 0.3);
    else if (u.foe) {
      if (walk(u, u.foe.x, u.foe.z, dt, 0.26 + girth(u) + girth(u.foe)) && u.cool <= 0) {
        u.cool = 0.7; u.turn = Math.atan2(u.foe.x - u.x, u.foe.z - u.z); u.lunge = 0.18;
        if (random() < 0.3) noise(0.05, 0.035, 3800);
        clash(u, u.foe);
      }
    } else if (u.prey && u.prey.hp > 0) {
      const gate = [GATE_TYPE, WATCH_TYPE, KEEP_TYPE, CAMP_TYPE].includes(u.prey.type);
      if (u.raid !== null && gate) drawBlood({ house: u.raid, x: u.x, z: u.z });
      if (!gate) u.siege += dt;
      if ((atWall(u) || walk(u, u.prey.x, u.prey.z, dt, u.prey.size)) && u.cool <= 0) {
        burst(u.prey.x + (random() - 0.5), 0.8, u.prey.z + (random() - 0.5), COLORS.stoneHex, 2, 1.6);
        u.cool = 0.8; u.lunge = 0.18; hurtBuilding(u.prey, u.dmg * Math.min(u.troops, RULES.front) * byDay(gate ? RULES.gateSiege : RULES.siege), u.house);      // the last blow at a castle takes the target away
      }
      if (!gate && u.siege > patience(u)) u.prey = null;
    } else if (u.route) { u.prey = gateAhead(u); if (!u.prey) followRoute(u, dt); }
    else if (u.house === BANDITS) roam(u, dt);
    else if (u.barracks) {
      const spot = u.barracks.inside ? doorOf(u.barracks) : post(u);
      if (walk(u, spot.x, spot.z, dt, u.barracks.inside ? 0.35 : 0.2) && u.barracks.inside) goInside(u);
    }
  }
  for (let i = 0; i < units.length; i++) for (let j = i + 1; j < units.length; j++) {
    const a = units[i], b = units[j];
    if (a.dead) break;
    if (b.dead) continue;
    const dx = b.x - a.x, dz = b.z - a.z, d2 = dx * dx + dz * dz, room = girth(a) + girth(b);
    if (d2 > (room + JOIN.reach) ** 2) continue;
    if ((d2 <= (room + 0.15) ** 2 || inFight(a) || inFight(b)) && canMerge(a, b) && inWalls(a) === inWalls(b)) { merge(a, b); if (a.dead) break; continue; }
    if (d2 > room * room || d2 < 1e-6) continue;
    const heavy = b.troops / (a.troops + b.troops) * 2;
    if (!a.foe && !b.foe && (a.moving || b.moving)) { sidestep(a, b, dx, dz, room, heavy, dt); continue; }
    const d = Math.sqrt(d2), push = (room - d) * 0.5 * Math.min(1, dt * 10);                 // elbow room
    a.x -= dx / d * push * heavy; a.z -= dz / d * push * heavy; b.x += dx / d * push * (2 - heavy); b.z += dz / d * push * (2 - heavy);
  }
  for (const b of before) if (b && inWalls(b.u) && (b.u.house === BANDITS || !gateOf(b).broken)) Object.assign(b.u, { x: b.x, z: b.z });      // nobody is pushed through a wall
  stood.forEach((from, i) => onDryLand(all[i], inWalls(from) ? all[i] : from));         // or into the river; `all` may have grown meanwhile
  for (const u of units) keepOutOfCastles(u);
  units = units.filter(u => !u.dead);
}

// Stacks that pass each other make way to the side only. Pushing along the road would let a column drag a waiting
// army away with it, or two big stacks block the road for good.
function sidestep(a, b, dx, dz, room, heavy, dt) {
  const going = u => u.moving ? [Math.sin(u.turn), Math.cos(u.turn)] : [0, 0], [ax, az] = going(a), [bx, bz] = going(b);
  let x = ax - bx, z = az - bz, l = Math.hypot(x, z);
  if (l < 0.2) { [x, z] = a.moving ? [ax, az] : [bx, bz]; l = 1; }                            // side by side, the same way
  const off = (dx * -z + dz * x) / l, push = (off < 0 ? -1 : 1) * Math.max(0, room - Math.abs(off)) * 0.5 * Math.min(1, dt * 5) / l;
  a.x += z * push * heavy; a.z -= x * push * heavy; b.x -= z * push * (2 - heavy); b.z += x * push * (2 - heavy);
}

function followRoute(u, dt) {
  const last = u.route.length - 1;
  // After a fight or a detour, rejoin the road ahead rather than walk back.
  if (dist(u, u.route[u.step]) > 1.6) for (let i = u.step + 1, near = dist(u, u.route[u.step]); i <= Math.min(last, u.step + 14); i++) { const d = dist(u, u.route[i]); if (d < near) { near = d; u.step = i; } }
  const p = u.route[u.step], q = u.route[Math.min(last, u.step + 1)], o = u.route[Math.max(0, u.step - 1)];
  // Shut out beside the wall, with the road ahead inside it: back to the gate of its zone, to break it.
  if (shutOut(u) && inWalls(p)) { const g = GATES[zoneOf(u)]; walk(u, g.x, g.z + g.out * 1.2, dt, 0.3); return; }
  const dx = q.x - o.x, dz = q.z - o.z, d = Math.hypot(dx, dz) || 1;
  if (walk(u, p.x - dz / d * u.lane, p.z + dx / d * u.lane, dt, 0.3)) {
    if (u.step < last) u.step++;
    else arrive(u);
  }
}

// Goods that float up over the place where you got them, one line for each.
function popGoods(p, bundle) { for (const [i, r] of RESOURCES.filter(r => bundle[r]).entries()) popAt(p.x, 2 + i * 0.9, p.z, T(`+${bundle[r]} ${r}`, `+${bundle[r]} ${goodsWord(r)}`), PALETTE.yellow); }
// Raiders fill their bags once before they come home again, then storm the castle until they fall or it does. The army of a house storms it too.
function arrive(u) {
  if (u.house === YOU && u.raid === null) { u.route = null; return; }
  if (u.storm && stormAhead(u)) return;
  u.dead = !stormAhead(u);                            // back at its own gate an army goes inside
  if (!u.dead) u.storm = true;
  burst(u.x, 0.5, u.z, u.house === YOU ? COLORS.youHex : HOUSES[u.house].color, 5, 2);
  if (u.house !== YOU || friendly(u.raid) || u.bags) return;
  u.bags = true;
  // What they carry is a bit of everything, in the same mix as it lies in the stores.
  const fallen = houses[u.raid].might <= 0, all = goodsIn(u.raid), part = fallen || !all ? 0 : Math.min(1, RULES.bag * u.troops / all), bags = withinStock(u.raid, partOf(houses[u.raid].stock, part)), loot = RESOURCES.reduce((n, r) => n + (bags[r] ?? 0), 0);
  stockUp(u.raid, bags, -1); gain(bags); score += loot * 2;
  report.row.landed[u.raid] += u.troops; report.row.loot[u.raid] += loot;
  if (loot) popGoods(u, bags); else popAt(u.x, 2.2, u.z, fallen ? T('Nobody left to rob', 'Грабувати нікого') : T('The stores are empty', 'Комори порожні'), PALETTE.orange);
  if (loot) sound(880, 0.07, 'triangle', 1250, 0.05); else sound(200, 0.12, 'triangle', 150, 0.05);
  const before = relation[u.raid], raided = houses[u.raid];
  shift(u.raid, -RULES.raidAnger * u.troops);
  raided.grudge = (raided.grudge ?? 0) + before - relation[u.raid]; raided.quiet = 0;
  for (let h = 0; h < 4; h++) if (h !== u.raid && foes(h, u.raid)) cheer(h, RULES.raidCheer * u.troops);
}

function hurtUnit(u, amount, by, tower = false) {
  if (u.dead) return;
  const before = u.troops;
  u.hp -= amount; u.hit = 0.12;
  u.troops = Math.min(before, Math.max(0, Math.ceil(u.hp / u.each - 1e-9)));
  const lost = before - u.troops;
  if (!lost) return;
  if (!u.troops) { u.dead = true; if (u.bag) dropBag(u); }
  count(u, lost, by, tower);
  burst(u.x, 0.5, u.z, u.house === YOU ? COLORS.youHex : colorOf(u.house), Math.min(24, 4 + 3 * lost), 2.6);
  if (by !== YOU || u.house === YOU) return;
  score += 10 * lost; countForTasks(u.house, lost);
  if (inLand(u.x, u.z)) { gold += RULES.bounty * lost; popAt(u.x, 1.4, u.z, '+' + RULES.bounty * lost, PALETTE.yellow); }
  if (u.house !== BANDITS) for (let h = 0; h < 4; h++) if (foes(h, u.house)) cheer(h, RULES.killCheer * lost);
}
// A tower's hit lands on up to `most` thousands of a stack, and nobody can be killed twice.
const hitStack = (u, dmg, most = Infinity, by = YOU) => hurtUnit(u, Math.min(dmg, u.each) * Math.min(most, u.troops), by, true);
