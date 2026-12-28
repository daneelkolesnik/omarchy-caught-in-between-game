'use strict';

// ---- Every frame -------------------------------------------------------------------------
let _t = 0, _uiAt = 0;
function draw(dt) {
  _t += dt;
  glideView(dt);
  const moving = state === 'playing' && speed > 0 && !atPictures() || state === 'title';
  document.body.classList.toggle('ingame', state !== 'title' && !(state === 'help' && _helpFrom === 'title'));
  if (moving) for (const cloth of flags) if (cloth.parent) { const p = cloth.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setZ(i, Math.sin(x * 5 - _t * 6 + cloth.id) * 0.09 * (x + 0.6)); } p.needsUpdate = true; }

  let lead = 0, shown = 0;
  for (const u of units) {
    const crowd = FORMATIONS[sizeOf(u)];
    u.lunge = Math.max(0, (u.lunge ?? 0) - dt); u.joined = Math.max(0, (u.joined ?? 0) - dt);
    u.face = u.face === undefined ? u.turn : u.face + Math.atan2(Math.sin(u.turn - u.face), Math.cos(u.turn - u.face)) * Math.min(1, dt * 10);
    const fwd = u.lunge > 0 ? 0.18 : 0, sx = Math.sin(u.face), cz = Math.cos(u.face);
    // The model grows with its troops: a lone soldier most of all, a squad and an army a little.
    const k = (sizeOf(u) === 0 ? 1.3 + 0.13 * (u.troops - 1) : sizeOf(u) === 1 ? 1.25 + 0.03 * (u.troops - 5) : 1.3 + 0.012 * Math.min(20, u.troops - 10)) * (1 + u.joined * 0.6);
    _e.set(fwd ? 0.25 : 0, u.face, 0, 'YXZ'); _q.setFromEuler(_e); _s.set(k, k, k);
    _c.set(u.house === YOU ? COLORS.you : colorOf(u.house)); if (u.hit > 0) _c.lerp(WHITE, 0.7);
    crowd.forEach(([side, back], n) => {
      if (shown >= MAX_FIGURES) return;
      const bob = u.moving ? Math.abs(Math.sin(u.pace + n * 1.3)) * 0.09 : 0;
      const x = u.x + sx * (fwd - back) + cz * side, z = u.z + cz * (fwd - back) - sx * side;
      const at = (mesh, ox, y, oz, i = shown) => mesh.setMatrixAt(i, _m.compose(_p.set(x + (cz * ox + sx * oz) * k, (y + bob) * k, z + (-sx * ox + cz * oz) * k), _q, _s));
      at(soldiers.body, 0, 0.3, 0); at(soldiers.head, 0, 0.62, 0); at(soldiers.shield, -0.17, 0.36, 0.1); at(soldiers.spear, 0.2, 0.46, 0.16);
      soldiers.body.setColorAt(shown, _c); soldiers.shield.setColorAt(shown, _c);
      if (n === 0 && (u.lead || sizeOf(u) === 2)) { at(soldiers.pole, 0.2, 0.85, -0.05, lead); at(soldiers.flag, 0.2, 1.42, -0.36, lead); soldiers.flag.setColorAt(lead, _c); lead++; }
      shown++;
    });
  }
  for (const [name, m] of Object.entries(soldiers)) { m.count = name === 'pole' || name === 'flag' ? lead : shown; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }

  const counts = [0, 0, 0, 0];
  for (const s of shots) {
    const n = counts[s.kind]; if (n >= darts[s.kind].instanceMatrix.count) continue;
    const k = Math.min(1, s.t / s.life), arc = [0.7, 0, 4.2, 1.5][s.kind];
    const pos = q => [s.from.x + (s.x - s.from.x) * q, s.from.y + (0.5 - s.from.y) * q + Math.sin(q * Math.PI) * arc, s.from.z + (s.z - s.from.z) * q];
    const [x, y, z] = pos(k), [x2, y2, z2] = pos(k + 0.02);
    _e.set(-Math.atan2(y2 - y, Math.hypot(x2 - x, z2 - z)), Math.atan2(x2 - x, z2 - z), 0, 'YXZ');
    darts[s.kind].setMatrixAt(n, _m.compose(_p.set(x, y, z), _q.setFromEuler(_e), _s.set(1, 1, 1))); counts[s.kind]++;
  }
  darts.forEach((d, i) => { d.count = counts[i]; d.instanceMatrix.needsUpdate = true; });

  let n = 0;
  for (const p of particles) {
    if (p.life <= 0) continue;
    p.life -= dt; p.vy -= 9 * dt; p.x += p.vx * dt; p.y = Math.max(0.05, p.y + p.vy * dt); p.z += p.vz * dt;
    const k = p.size * Math.min(1, Math.max(0, p.life) * 3); _q.identity();
    dust.setMatrixAt(n, _m.compose(_p.set(p.x, p.y, p.z), _q, _s.set(k, k, k))); dust.setColorAt(n, _c.set(p.color)); n++;
  }
  dust.count = n; dust.instanceMatrix.needsUpdate = true; dust.instanceColor.needsUpdate = true;

  // The flag of the selected barracks, or all of them.
  const raised = [];
  for (const b of allBarracks()) {
    b.flag.visible = state !== 'title' && !b.inside && (showFlags || b === selected);
    if (b.flag.visible) { placeFlag(b, raised); raised.push(b); }
  }

  for (const g of nodeModels) g.visible = !buildingAt(g.userData.cell.c, g.userData.cell.r);
  drawPaving();
  if (moving) drawWeeds(dt * (state === 'title' ? 1 : speed));
  if (moving) ripples.offset.x -= dt * 0.13 * (state === 'title' ? 1 : speed);
  { const flow = moving ? dt * (state === 'title' ? 1 : speed) : 0; drawNature(flow); drawAnimals(flow); }
  drawGates(dt);
  drawWatch();
  drawKeeps();

  let bar = 0; _q.copy(camera.quaternion);
  for (const b of [...buildings, ...gates, ...watch, ...keeps, ...camps]) {
    if (b.broken) continue;
    const isGate = [GATE_TYPE, WATCH_TYPE, KEEP_TYPE, CAMP_TYPE].includes(b.type);
    const up = b.ready > 0 ? 1 - b.ready / b.readyFrom : 1, grow = 0.25 + 0.75 * up, tall = 2.9 + b.level * 0.75;
    if (!isGate) b.model.scale.y = b === hall ? 1 : grow;
    if (!isGate) b.model.position.x = b.x + (b.shaken > 0 ? Math.sin(_t * 90) * 0.04 : 0);
    const { top, arm, glow } = isGate ? {} : b.model.userData;
    if (top) top.rotation.y += Math.atan2(Math.sin(b.angle - top.rotation.y), Math.cos(b.angle - top.rotation.y)) * Math.min(1, dt * 12);
    if (arm) arm.rotation.x = -0.35 + (b.kick ?? 0) * 1.5;
    if (glow) glow.scale.setScalar(1 + Math.sin(_t * 9 + b.id) * 0.12);
    if (b.flag && b.wave > 0) { b.wave = Math.max(0, b.wave - dt * 2.5); b.flag.scale.setScalar(1 + b.wave * 0.5); }
    if ((b.hp < b.max - 0.5 || b.ready > 0) && bar < 160) {
      const y = b === hall ? 4 + b.level * 0.9 : b.type === KEEP_TYPE ? 5.6 : b.type === GATE_TYPE ? 3.1 + b.level * 0.65 : isGate ? 4 + b.level * 0.9 : tall, w = b === hall ? 2.6 : b.type === KEEP_TYPE ? 3.4 : b.type === GATE_TYPE ? 2.4 : 1.3, part = b.ready > 0 ? up : Math.max(0, b.hp / b.max);
      bars.back.setMatrixAt(bar, _m.compose(_p.set(b.x, y, b.z), _q, _s.set(w, 1.2, 1))); bars.back.setColorAt(bar, _c.set(PALETTE.background));
      bars.fill.setMatrixAt(bar, _m.compose(_p.set(b.x - w * 0.48 * (1 - part), y, b.z), _q, _s.set(w * 0.96 * part, 1.2, 1))); bars.fill.setColorAt(bar, _c.set(b.ready > 0 ? PALETTE.accent : part > 0.5 ? PALETTE.green : part > 0.25 ? PALETTE.yellow : PALETTE.red)); bar++;
    }
  }
  for (const m of Object.values(bars)) { m.count = bar; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }

  // The soldiers of the selected barracks stand in a ring, wherever they are.
  let ringed = 0; _q.identity();
  if (selected?.type.id === 'barracks') for (const u of units) if (belongs(u, selected) && ringed < 60) {
    const k = [0.5, 0.85, 1.2][sizeOf(u)] * (1 + Math.sin(_t * 5) * 0.06);
    chosenRings.setMatrixAt(ringed++, _m.compose(_p.set(u.x, 0.1, u.z), _q, _s.set(k, 1, k)));
  }
  chosenRings.count = ringed; chosenRings.instanceMatrix.needsUpdate = true;

  drawPointer();
  drawRavens();
  drawCarts();
  drawCamps(dt);
  drawTags();
  drawPops(dt);
  if (_t - _uiAt > 0.1 || state !== _uiState) { _uiAt = _t; if (state !== _uiState && (state === 'won' || state === 'over')) { _endedAt = performance.now(); drawEnd(); } _uiState = state; if (state === 'paused' || state === 'title') showSettings(); drawInterface(); }
  drawClip(dt);
}
function drawWatch() {
  watch.forEach((w, i) => {
    const look = w.broken ? 'ruin' : w.level;
    let m = watchModels[i];
    if (m?.look !== look) {
      if (m) { m.model.traverse(o => { const n = flags.indexOf(o); if (n >= 0) flags.splice(n, 1); }); scene.remove(m.model); }
      m = watchModels[i] = { look, model: w.broken ? buildRuin(w.h) : buildWatchtower(w.h, w.level) }; scene.add(m.model);
    }
    m.model.position.set(w.x + (w.shaken > 0 ? Math.sin(_t * 90) * 0.05 : 0), 0, w.z);
  });
}
// A broken castle is pressed flat among its own stones and smokes until its house comes back.
let rubble = [], outworks = [], _smokeAt = 0;
function drawKeeps() {
  const puff = _t > _smokeAt && state === 'playing';
  if (puff) _smokeAt = _t + 0.35;
  keeps.forEach((k, h) => {
    const [x, z] = CASTLES[h];
    castles[h].scale.set(1.05, k.broken ? 0.22 : 1.05, 1.05); castles[h].rotation.z = k.broken ? 0.07 : 0; castles[h].position.y = k.broken ? -0.25 : 0;
    castles[h].position.x = x + (k.shaken > 0 ? Math.sin(_t * 90) * 0.06 : 0);
    if (outworks[h]?.level !== k.level) { if (outworks[h]) scene.remove(outworks[h].model); outworks[h] = { level: k.level, model: buildOutworks(h, k.level) }; scene.add(outworks[h].model); }
    outworks[h].model.visible = !k.broken;
    if (k.broken && !rubble[h]) scene.add(rubble[h] = buildRubble(h));
    if (rubble[h]) rubble[h].visible = k.broken;
    if (k.broken && puff) burst(x + Math.sin(_t * 7) * 2.2, 1.6, z + Math.cos(_t * 5) * 2.2, COLORS.stoneHex, 2, 1.6);
  });
}
// Gates swing open for anyone who may pass, and stay shut while an enemy stands in front. Pointing at an open passage shows the
// gate you could build there.
let gateGhosts = [];
function drawGates(dt) {
  const at = state === 'playing' && !mode ? hovering() : null;
  gates.forEach((g, i) => {
    const look = g.broken ? g.fell ? 'fell' : 'open' : g.level, wanted = g.broken && (selected === g || (at && (_hover || cursorShown) && onGate(at, g)));
    let m = gateModels[i];
    if (m?.look !== look) { if (m) scene.remove(m.model); m = gateModels[i] = { look, model: g.broken ? buildPassage(g.fell) : buildGate(g.level, GATES[i].out), open: 0 }; m.model.position.set(g.x, 0, g.z); scene.add(m.model); }
    if (wanted && !gateGhosts[i]) { gateGhosts[i] = seeThrough(buildGate(0, GATES[i].out)); gateGhosts[i].position.set(g.x, 0, g.z); scene.add(gateGhosts[i]); }
    if (gateGhosts[i]) gateGhosts[i].visible = wanted;
    if (g.broken) return;
    const near = units.filter(u => dist(u, g) < 2.6), open = (near.some(u => !shutOut(u)) || carts.some(c => dist(cartAt(c), g) < 2.6)) && !near.some(shutOut);
    m.open += ((open ? 1 : 0) - m.open) * Math.min(1, dt * 6);
    m.model.userData.leaves.forEach((leaf, s) => { leaf.rotation.y = (s ? 1 : -1) * -GATES[i].out * m.open * 1.45; });
    m.model.scale.y = g.ready > 0 && g.level === 0 ? 1 - 0.75 * g.ready / g.readyFrom : 1;
    m.model.position.z = g.z + (g.shaken > 0 ? Math.sin(_t * 90) * 0.05 : 0);
  });
}
const WHITE = new THREE.Color('#ffffff');
// Where each figure of a stack stands: [to the side, behind the front].
const FORMATIONS = [
  [[0, 0]],
  [[0, -0.3], [-0.36, 0], [0.36, 0], [-0.2, 0.36], [0.2, 0.36]],
  [[0, -0.55], [-0.4, -0.35], [0.4, -0.35], [-0.62, 0.05], [-0.2, 0.02], [0.22, 0.02], [0.62, 0.05], [-0.42, 0.42], [0, 0.42], [0.42, 0.42], [-0.2, 0.8], [0.2, 0.8]],
];
let _uiState = '';

function drawPointer() {
  for (const g of Object.values(ghost)) g.visible = false;
  rangeRing.visible = cellMark.visible = false;
  const playing = state === 'playing', flagging = playing && mode?.kind === 'flag';
  landGlow.visible = flagging;
  castleRings.forEach((r, h) => { const aim = flagging && !friendly(h) && houses[h].might > 0; r.visible = aim || (playing && viewed === h); r.material.opacity = aim ? 0.5 + Math.sin(_t * 5) * 0.3 : 0.8; r.material.color.set(aim ? PALETTE.orange : PALETTE.foreground); });
  document.body.classList.toggle('pointing', playing && !mode && Boolean(_hover) && (castleAt(_hover) !== null || Boolean(stackAt(_hover))));
  // A ring round the building you have selected, so there is no doubt which one the panel is about.
  pickRing.visible = Boolean(selected) && state !== 'title';
  if (selected) { pickRing.position.set(selected.x, 0.12, selected.z); pickRing.scale.setScalar((selected === hall || selected.type === CAMP_TYPE ? 2.6 : selected.type === GATE_TYPE ? 2.3 : 1.35) * (1 + Math.sin(_t * 4) * 0.035)); }
  if (!playing) return;
  const p = hovering(), cell = _hover ? cellAt(p.x, p.z) : cursor;
  const type = mode?.kind === 'build' ? mode.type : mode?.kind === 'move' ? mode.b.type : null;
  const ring = (x, z, r) => { rangeRing.visible = true; rangeRing.position.set(x, 0.09, z); rangeRing.scale.setScalar(r); };
  if (type && cell) {
    const at = cellPos(cell.c, cell.r), ok = canBuild(type, cell.c, cell.r);
    cellMark.visible = true; cellMark.position.set(at.x, 0.07, at.z); cellMark.material.color.set(ok ? PALETTE.accent : PALETTE.red);
    ghost[type.id].visible = ok; ghost[type.id].position.set(at.x, 0, at.z);
    if (type.range && ok) ring(at.x, at.z, mode.b ? stat(mode.b, 'range') : type.range);
  } else if (flagging) {
    const spot = flagSpot();
    if (spot) { cellMark.visible = true; cellMark.position.set(spot.x, 0.07, spot.z); cellMark.material.color.set(spot.house !== undefined ? PALETTE.orange : COLORS.you); }
  } else if (cursorShown || (cell && buildingAt(cell.c, cell.r))) {
    const at = cellPos(cursor.c, cursor.r);
    cellMark.visible = true; cellMark.position.set(at.x, 0.07, at.z); cellMark.material.color.set(PALETTE.foreground);
  }
  if (!type && selected && selected.type.range) ring(selected.x, selected.z, stat(selected, 'range'));
}

// ---- Numbers that float up ---------------------------------------------------------------
const pops = [];
function popAt(x, y, z, text, color) {
  let p = pops.find(o => o.life <= 0);
  if (!p) { if (pops.length > 40) return; p = { el: document.createElement('span') }; p.el.className = 'pop'; $('pops').append(p.el); pops.push(p); }
  Object.assign(p, { x, y, z, life: 1 }); p.el.textContent = text; p.el.style.color = color;
}
function drawPops(dt) {
  for (const p of pops) {
    if (p.life <= 0) continue;
    p.life -= dt * 1.1; p.y += dt * 1.1;
    _p.set(p.x, p.y, p.z).project(camera);
    p.el.style.transform = `translate(${(_p.x + 1) / 2 * innerWidth}px, ${(1 - _p.y) / 2 * innerHeight}px) translate(-50%, -50%)`;
    p.el.style.opacity = Math.max(0, Math.min(1, p.life * 2));
  }
}

// ---- The number above every stack ----------------------------------------------------------
const tags = [];
// Your soldiers under the pointer, by their figures or by the number above them. A click on them selects their barracks.
function stackAt(p) {
  const mine = units.filter(u => u.house === YOU && !u.dead), near = (q, more) => mine.filter(u => dist(q, u) < girth(u) + more).sort((a, b) => dist(q, a) - dist(q, b))[0];
  if (!_hover) return near(p, 0.5);
  const x = (pointer.x + 1) / 2 * innerWidth, y = (1 - pointer.y) / 2 * innerHeight, tag = tags.find(t => !t.hidden && t.unit?.house === YOU && !t.unit.dead && Math.abs(t.x - x) < 19 && Math.abs(t.y - y) < 12);
  return tag?.unit ?? near(pickPlane(0.4) ?? p, 0.2) ?? near(p, 0.1);
}
function drawTags() {
  const waiting = buildings.filter(b => b.inside && b.ready <= 0);       // a barracks that called its soldiers back shows how many are in
  const numbers = !showFlags ? [] : allBarracks().flatMap((b, n) => [{ b, number: n + 1, x: b.x, y: 2.3, z: b.z }, ...(b.inside ? [] : [{ b, number: n + 1, x: b.flag.position.x + 0.6, y: 2.9, z: b.flag.position.z }])]);
  const clocks = watch.filter(w => w.broken && w.back).map(w => ({ clock: T(`Back in ${clockText(Math.max(0, w.back - time) / RULES.pace)}`, `Постане за ${clockText(Math.max(0, w.back - time) / RULES.pace)}`), house: w.h, x: w.x, y: 1.9, z: w.z }));      // the tower being rebuilt
  const loads = carts.filter(c => c.s >= 0).map(c => ({ clock: T(`${c.n} ${c.what}`, `${c.n} ${goodsWord(c.what)}`), house: c.buy ? c.house : YOU, ...cartAt(c), y: 1.7 }));
  const dens = camps.filter(c => c.men > 0).map(c => ({ clock: c.men + 'k', house: BANDITS, x: c.x, y: 2.4, z: c.z }));      // how many are in a camp
  const all = [...units, ...waiting, ...numbers, ...clocks, ...loads, ...dens];
  all.forEach((u, i) => {
    const tag = tags[i] ?? (tags[i] = { el: $('tags').appendChild(document.createElement('span')) });
    tag.unit = u.troops ? u : null;
    const inside = u.type !== undefined, size = inside || u.number || u.clock ? 0 : sizeOf(u);
    const text = u.clock ? u.clock : u.number ? String(u.number) : inside ? `${u.held} / ${stat(u, 'keeps')}k` : u.troops + 'k' + (u.each > RULES.soldierHp * 1.7 ? '++' : u.each > RULES.soldierHp * 1.2 ? '+' : ''), color = inside || u.number || u.house === YOU ? COLORS.youHex : colorOf(u.house);
    if (tag.text !== text) tag.el.textContent = tag.text = text;
    if (tag.color !== color) tag.el.style.borderColor = tag.color = color;
    const look = (u.clock ? 'clock' : u.number ? 'number' : 'size' + size) + (selected?.type.id === 'barracks' && !u.clock && (u.number ? u.b === selected : inside ? u === selected : belongs(u, selected)) ? ' chosen' : '');
    if (tag.look !== look) tag.el.className = tag.look = look;
    if (tag.hidden !== false) tag.el.hidden = tag.hidden = false;
    _p.set(u.x, u.number || u.clock ? u.y : inside ? 2.3 : u.lead || size === 2 ? 2.55 : 1.35 + u.troops * 0.09, u.z).project(camera);
    tag.x = (_p.x + 1) / 2 * innerWidth; tag.y = (1 - _p.y) / 2 * innerHeight;
    for (let j = 0; j < i; j++) if (Math.abs(tags[j].x - tag.x) < 34 && Math.abs(tags[j].y - tag.y) < 19) { tag.y = tags[j].y - 20; j = -1; }     // stack up rather than cover
    tag.el.style.transform = `translate(${tag.x}px, ${tag.y}px) translate(-50%, -50%)`;
  });
  for (let i = all.length; i < tags.length; i++) if (!tags[i].hidden) tags[i].el.hidden = tags[i].hidden = true;
}
