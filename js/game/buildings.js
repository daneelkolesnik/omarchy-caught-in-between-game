'use strict';

// ---- Buildings ------------------------------------------------------------------------
function hurtBuilding(b, amount) {
  b.hp -= amount; b.calm = 0; b.shaken = 0.15;
  if (random() < 0.25) noise(0.08, 0.07, 700);
  if (b.hp <= 0) destroy(b);
}

function destroy(b) {
  if (b.type === GATE_TYPE) return breakGate(b);
  burst(b.x, 0.8, b.z, COLORS.stoneHex, 26, 4.5); burst(b.x, 0.8, b.z, PALETTE.orange, 12, 4);
  noise(0.6, 0.35, 500); shake = Math.max(shake, b === hall ? 0.8 : 0.3);
  removeBuilding(b);
  note(`lost ${b === hall ? 'the hall' : label(b)}`);
  if (b === hall) {
    hallModel.visible = false;
    const minutes = Math.floor(time / 60), seconds = String(Math.floor(time % 60)).padStart(2, '0');
    endRound(false, { title: 'Your hall has fallen', detail: `You held the Crossing for ${minutes}:${seconds}. The war goes on without you, as wars do.` });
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
// A broken gate lets everyone in. Once its enemies are gone it is rebuilt, and closes again long before it is whole.
function breakGate(g) {
  g.hp = 0; g.broken = true;
  burst(g.x, 0.8, g.z, COLORS.stoneHex, 26, 4.5); burst(g.x, 0.8, g.z, '#' + COLORS.wood.getHexString(), 18, 4);
  noise(0.6, 0.35, 420); shake = Math.max(shake, 0.4);
  note(`lost ${label(g)}`);
  announce('news', `The ${label(g)} is broken`, 'The enemy is coming in. It is rebuilt once nobody hostile stands near it.', 6);
}
function updateGates(dt) {
  for (const g of gates) {
    g.calm += dt; g.shaken = Math.max(0, (g.shaken ?? 0) - dt); g.ready = Math.max(0, g.ready - dt);
    if (g.broken && units.some(u => isThreat(u) && dist(u, g) < 4)) g.calm = 0;
    if (g.calm < (g.broken ? RULES.gateRepair : RULES.gateRest) || g.hp >= g.max) continue;
    g.hp = Math.min(g.max, g.hp + g.max * stat(g, 'heals') * (g.broken ? 2 : 1) * dt);
    if (g.broken && g.hp >= g.max * RULES.gateBack) { g.broken = false; popAt(g.x, 2.4, g.z, 'Gate rebuilt', PALETTE.green); note(`${label(g)} rebuilt`); sound(330, 0.2, 'triangle', 500, 0.1); }
  }
}

// ---- The watchtowers of the houses ------------------------------------------------------
// They cannot be hurt. Nobody mans them once their house has fallen.
const watchState = WATCHTOWERS.map(() => ({ cool: 0 }));
const watchHates = (h, u) => u.house === YOU ? u.raid === h && !friendly(h) : u.house !== h && !atTruce() && foes(h, u.house);
function updateWatch(dt) {
  WATCHTOWERS.forEach((w, i) => {
    const s = watchState[i];
    if ((s.cool -= dt) > 0 || houses[w.h].might <= 0) return;
    let target = null, near = RULES.watch.range;
    for (const u of units) if (!u.dead && watchHates(w.h, u)) { const d = dist(w, u); if (d < near) { near = d; target = u; } }
    if (!target) { s.cool = 0.15; return; }
    s.cool = RULES.watch.every;
    shots.push({ kind: 0, by: w.h, from: { x: w.x, y: 2.6, z: w.z }, target, x: target.x, z: target.z, t: 0, life: near / 15, dmg: RULES.watch.dmg, hits: 1 });
  });
}

const inReach = (b, u, range) => isThreat(u) && dist(b, u) <= range;

function updateBuildings(dt) {
  const limit = armyLimit();
  let army = armySize();
  for (const b of [...buildings]) {
    b.calm += dt; b.shaken = Math.max(0, (b.shaken ?? 0) - dt);
    if (b.ready > 0) { b.ready -= dt; if (b.ready <= 0) sound(330, 0.09, 'triangle', 500, 0.08); continue; }
    if (b.calm > 9 && b.hp < b.max) b.hp = Math.min(b.max, b.hp + b.max * 0.012 * dt);
    if (b.type.id === 'barracks') {
      if (b.target !== null && friendly(b.target)) { b.target = null; placeFlag(b); popAt(b.x, 2.2, b.z, 'Flag back home', PALETTE.green); }
      if (army < limit && soldiersOf(b) < stat(b, 'keeps') && (b.train -= dt) <= 0) {
        b.train = stat(b, 'trains'); army++; b.held++;
      }
      if (b.held >= b.gather) release(b);
      if (b.target !== null) follow(b);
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
