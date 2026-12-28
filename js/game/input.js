'use strict';

// ---- Input ------------------------------------------------------------------------------
let _pointerMoved = false, _hover = null;
function handleInput() {
  const cx = (wasPressed('right') ? 1 : 0) - (wasPressed('left') ? 1 : 0), cz = (wasPressed('down') ? 1 : 0) - (wasPressed('up') ? 1 : 0);
  if (cx || cz) {
    cursor = { c: THREE.MathUtils.clamp(cursor.c + cx, 0, COLS - 1), r: THREE.MathUtils.clamp(cursor.r + cz, 0, ROWS - 1) };
    cursorShown = true; _hover = null; followCursor();
  }
  if (_pointerMoved) {
    _pointerMoved = false; _hover = pickPlane(0); cursorShown = false;
    const cell = _hover && cellAt(_hover.x, _hover.z);
    if (cell) cursor = cell;
  }
  for (let i = 0; i < BUILDINGS.length; i++) if (wasPressed('n' + (i + 1) % 10)) {
    if (mode?.kind === 'flag' && i < 4) { if (setFlag(mode.b, { house: i })) mode = null; }
    else chooseBuild(i);
  }
  if (wasPressed('flag')) command('flag');
  if (wasPressed('gather')) command('gather');
  if (wasPressed('release')) { if (viewed !== null) sendRaven(viewed); else command('release'); }
  if (wasPressed('recall')) command('recall');
  if (wasPressed('repair')) command('repair');
  for (const key of ['upgrade', 'branch2', 'branch3']) if (wasPressed(key)) command(key);
  if (wasPressed('move')) { if (viewed !== null) openTrade(viewed); else command('move'); }
  if (wasPressed('sell')) command('sell');
  if (wasPressed('castle')) viewCastle(viewed === null ? 0 : viewed < 3 ? viewed + 1 : null);
  if (wasPressed('log')) return openHistory(true);
  if (wasPressed('allflags')) toggleFlags();
  if (wasPressed('hold')) setSpeed(speed ? 0 : lastSpeed);
  if (wasPressed('faster')) setSpeed(speed ? SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length] : lastSpeed);
  if (_rightClick) { _rightClick = false; cancelMode(); }        // a right drag moves the map instead
  if (wasPressed('zoomin')) zoomTo(goal.zoom * 1.35);
  if (wasPressed('zoomout')) zoomTo(goal.zoom / 1.35);
  if (wasPressed('zoomfit')) toggleCountry();
  if (wasClicked(0) || wasPressed('action')) act();
}
// Any click in the game gives it the keyboard. Buttons cancel `mousedown` (see core.js), which also keeps the page from
// getting it, and then Esc would reach Game Vibes instead, which goes back to its list and quits on that same press.
addEventListener('pointerdown', () => { if (!document.hasFocus()) window.focus(); }, true);

const SPEEDS = [0.5, 1, 2];
function setSpeed(s) { speed = s; if (s) lastSpeed = s; }
function cancelMode() { if (logOpen) { openHistory(false); return true; } if (card) { if (card.kind === 'offers') sayNothing(); else closeCard(false); return true; } if (!mode && !selected && viewed === null) return false; if (mode) mode = null; else selected = viewed = null; return true; }
function viewCastle(h) { viewed = h; selected = null; mode = null; if (h !== null) sound(620, 0.04, 'triangle', 700, 0.06); }
function chooseBuild(i) { mode = mode?.kind === 'build' && mode.type === BUILDINGS[i] ? null : { kind: 'build', type: BUILDINGS[i] }; selected = viewed = null; }

const hovering = () => _hover ?? cellPos(cursor.c, cursor.r);
function castleAt(p) { const h = CASTLES.findIndex(([x, z]) => Math.hypot(p.x - x, p.z - z) < 5.6); return h < 0 ? null : h; }
function flagSpot() {
  const p = hovering();
  const h = _hover && castleAt(p);
  if (h !== null) return { house: h, x: ARMS[h].at(-1).x, z: ARMS[h].at(-1).z };
  const c = _hover && campAt(p);
  if (c) return { x: c.x, z: c.z, camp: c.id };
  return inLand(p.x, p.z) ? onDryLand({ x: p.x, z: p.z }) : null;            // anywhere on your own land; beyond it only castles
}

const onGate = (p, g) => Math.abs(p.x - g.x) < 1.7 && Math.abs(p.z - g.z) < 0.9;
function act() {
  const p = hovering(), cell = _hover ? cellAt(p.x, p.z) : cursor;
  if (mode?.kind === 'flag') { const spot = flagSpot(); if (!spot) refuse(p, T('Only on your land, a castle or a bandit camp', 'Тільки на своїй землі, на замку або на таборі розбійників')); else if (setFlag(mode.b, spot)) mode = null; return; }
  if (mode?.kind === 'build') {
    if (!cell || !canBuild(mode.type, cell.c, cell.r)) return refuse(p, mode.type.from ? { wood: T('It needs a forest', 'Потрібен ліс'), stone: T('It needs grey rock', 'Потрібна сіра скеля'), gold: T('It needs glowing ore', 'Потрібна осяйна руда') }[mode.type.from] : cell && nodeCells.has(cell.c + ',' + cell.r) ? T('Keep this for gathering', 'Це місце для промислів') : T('Not here', 'Не тут'));
    const cost = mode.type.cost[0];
    if (!canPay(cost)) return refuse(p, notEnough(cost));
    pay(cost);
    const b = addBuilding(mode.type, cell.c, cell.r);
    note(() => `built ${label(b)}`);
    burst(b.x, 0.2, b.z, COLORS.roadHex, 8, 2); noise(0.12, 0.15, 500);
    if (!canPay(cost) || b.type.id === 'barracks') { mode = null; if (b.type.id === 'barracks') selected = b; }
    return;
  }
  if (mode?.kind === 'move') {
    const b = mode.b, fee = moveFee(b);
    if (!cell || !canBuild(b.type, cell.c, cell.r)) return refuse(p, T('Not here', 'Не тут'));
    if (!canPay(fee)) return refuse(p, notEnough(fee));
    const to = cellPos(cell.c, cell.r);
    note(() => `moved ${label(b)} to ${cell.c + 1},${cell.r + 1}`);
    pay(fee); b.readyFrom = b.ready = 2 + dist(b, to) * 0.35;
    Object.assign(b, { c: cell.c, r: cell.r, x: to.x, z: to.z }); b.model.position.set(b.x, 0, b.z);
    noise(0.15, 0.15, 450); mode = null;
    return;
  }
  const stack = stackAt(p);
  selected = stack?.barracks?.type ? stack.barracks : (cell && buildingAt(cell.c, cell.r)) || (Math.abs(p.x - HALL.x) < 1.75 && Math.abs(p.z - HALL.z) < 1.75 ? hall : null) || gates.find(g => onGate(p, g)) || campAt(p) || null;
  viewed = null;
  if (!selected && _hover) { const h = castleAt(p); if (h !== null) viewCastle(h); }
  if (selected) sound(620, 0.04, 'triangle', 700, 0.06);
}
function refuse(p, text) { popAt(p.x, 1.2, p.z, text, PALETTE.red); sound(140, 0.12, 'square', 100, 0.05); }

const needsHall = b => b !== hall && !b.broken && b.level >= hallTier();
// A simple tower can become any of BRANCHES, `path` says which. Everything else only grows.
const nextType = (b, path = 0) => b.type === TYPE.tower ? BRANCHES[path] : path ? null : b.type;
const upgradeCost = (b, path = 0) => nextType(b, path)?.cost?.[b.broken ? 0 : b.level + 1] ?? null, moveFee = b => partOf(b.spent, RULES.moveCost), sellGain = b => partOf(b.spent, RULES.sellBack);
const notEnough = cost => T('Not enough ' + list(lacking(cost), 'and'), 'Бракує ' + list(lacking(cost).map(r => goodsWord(r)), 'і'));
function command(what) {
  let b = selected;
  if (what === 'flag' && b?.type.id !== 'barracks') b = selected = buildings.find(o => o.type.id === 'barracks') ?? selected;
  if (b) viewed = null;
  if (!b) return;
  if (b.type === CAMP_TYPE) { if (what === 'release') sendToCamp(b); if (what === 'move') payOff(b); return; }
  if (what === 'repair') return repair(b);
  if (b === hall && what !== 'upgrade') { if (what === 'gather') buyLot('wood'); if (what === 'release') buyLot('stone'); if (what === 'move') buyLot('food'); return; }
  if (what === 'flag' && b.type.id === 'barracks') mode = { kind: 'flag', b };
  if (what === 'recall' && b.type.id === 'barracks') recall(b);
  if (what === 'move' && b.type.tower) mode = { kind: 'move', b };
  if (what === 'sell' && b.type === GATE_TYPE) { if (!b.broken) { note(() => `sold ${label(b)}`); gain(sellGain(b)); openPassage(b); burst(b.x, 0.5, b.z, COLORS.stoneHex, 10, 2.5); noise(0.2, 0.15, 600); } return; }
  if (what === 'sell') { note(() => `sold ${label(b)}`); gain(sellGain(b)); burst(b.x, 0.5, b.z, COLORS.stoneHex, 10, 2.5); removeBuilding(b); noise(0.2, 0.15, 600); }
  if (what === 'upgrade' && b.type === GATE_TYPE && b.broken) return raiseGate(b);
  const path = ['upgrade', 'branch2', 'branch3'].indexOf(what);
  if (path >= 0) {
    const cost = upgradeCost(b, path), into = nextType(b, path);
    if (cost === null || b.ready > 0 || b.broken) return;
    if (needsHall(b)) return refuse(b, T(`Needs town hall ${['I', 'II', 'III'][b.level + 1]}`, `Потрібна ратуша ${['I', 'II', 'III'][b.level + 1]}`));
    if (!canPay(cost)) return refuse(b, notEnough(cost));
    const old = label(b);
    pay(cost); b.spent = sumOf(b.spent, cost); b.level++;
    note(() => into === b.type ? `upgraded ${old} to ${['I', 'II', 'III'][b.level]}` : `turned ${old} into ${into.name} II`);
    b.type = into; if (b.model) dress(b);
    const max = stat(b, 'hp'); b.hp += max - b.max; b.max = max; b.readyFrom = b.ready = b.type.builds ?? 1.2;
    sound(440, 0.15, 'triangle', 880, 0.12);
  }
}

let _endedAt = 0;      // keys still held from the battle do not start a new war
function screenInput(key) {
  if (state !== 'title') { if (performance.now() - _endedAt < 1200) return true; if (key === 'f' && canFightOn()) { fightOn(); return true; } if (key === 'c') { show('title'); return true; } return false; }
  const step = ACTIONS.right.includes(key) || ACTIONS.down.includes(key) ? 1 : ACTIONS.left.includes(key) || ACTIONS.up.includes(key) ? -1 : 0;
  if (step) chooseSide((side + step + 4) % 4);
  const digit = key.match(/^Digit([1-4])$/);
  if (digit) chooseSide(digit[1] - 1);
  return Boolean(step || digit);
}
function chooseSide(h) { side = h; saved.set('side', h); [...$('sides').children].forEach((el, i) => { el.classList.toggle('on', i === h); el.setAttribute('aria-pressed', i === h); }); }
