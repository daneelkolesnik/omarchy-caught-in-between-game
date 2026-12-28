'use strict';

// ---- The saved round ----------------------------------------------------------------------
// Raise SAVE_VERSION when units, buildings or shots change shape; older saves are then dropped.
// Links are saved as ids (a unit's is its slot), routes as points of ARMS. #seed never saves.
const SAVE_VERSION = 24, SAVE_EVERY = 3;
let _saveIn = SAVE_EVERY;
const inRound = () => state === 'playing' || state === 'paused' || (state === 'help' && _helpFrom === 'paused');
const roadCodes = new Map(ARMS.flatMap((arm, a) => arm.map((p, i) => [p, a * 1000 + i])));
const roadPoint = code => ARMS[Math.floor(code / 1000)][code % 1000];

function packRound() {
  const unitId = u => living(u)?.slot ?? null, news = $('news');
  return {
    v: SAVE_VERSION, side, time, gold, wood, stone, food, hunger, blight, truceUntil, fortified, market, carts, stalls, banditry, lastWar, score, relation, houses, beats, rumour, card, chronicle, ravens, speed, lastSpeed, report, nextId: _nextId,
    news: { kind: news.classList.contains('rumour') ? 'rumour' : 'news', head: news.children[0].textContent, body: news.children[1].textContent, left: newsLeft },
    buildings: buildings.map(({ model, flag, type, ...b }) => ({ ...b, type: type.id })),
    gates: gates.map(({ type, ...g }) => g),
    watch: watch.map(({ type, ...w }) => w),
    keeps: keeps.map(({ type, ...k }) => k),
    camps: camps.map(({ type, ...c }) => c),
    units: units.filter(u => !u.dead).map(u => ({
      ...u, foe: unitId(u.foe), prey: u.prey?.hp > 0 ? u.prey.id : null, route: u.route && u.route.map(p => roadCodes.get(p)),
      barracks: u.barracks && (u.barracks.id ?? { home: u.barracks.home }),      // an id, or just a place once its barracks is gone
    })),
    shots: shots.map(s => ({ ...s, target: unitId(s.target) })),
  };
}

// Turns the shape of an older save into today's. Version 23 knew no bandits; nothing older fits the map.
const modernize = data => data.v === 23 ? { ...data, v: 24, camps: [], banditry: newBanditry(data.time) } : data;

function unpackRound(data) {
  chooseSide(data.side);
  for (const b of buildings) { if (b !== hall) scene.remove(b.model); if (b.flag) scene.remove(b.flag); }
  buildings = [hall];
  ({ time, gold, wood, stone, food, hunger, blight, truceUntil, fortified, market, carts, stalls, banditry, lastWar, score, relation, houses, beats, rumour, card, chronicle, ravens, speed, lastSpeed, report } = data);
  if (beats.some(b => b.back === undefined && !STORY[b.story]?.ways[b.way])) throw new Error('the story has changed');
  for (const { type, ...rest } of data.buildings) {
    const b = type === 'hall' ? hall : addBuilding(TYPE[type], rest.c, rest.r);
    Object.assign(b, rest);
    dress(b);
    if (b.flag) placeFlag(b);
  }
  gates = data.gates.map(g => ({ ...g, type: GATE_TYPE }));
  watch = data.watch.map(w => ({ ...w, type: WATCH_TYPE }));
  keeps = data.keeps.map(k => ({ ...k, type: KEEP_TYPE }));
  camps = data.camps.map(c => ({ ...c, type: CAMP_TYPE }));
  const built = new Map([...buildings, ...gates, ...watch, ...keeps, ...camps].map(b => [b.id, b])), alive = new Map(data.units.map(u => [u.slot, u]));
  units = data.units;
  for (const u of units) {
    u.foe = alive.get(u.foe) ?? null; u.prey = built.get(u.prey) ?? null; u.route = u.route && u.route.map(roadPoint);
    if (typeof u.barracks === 'number') u.barracks = built.get(u.barracks);
  }
  shots = data.shots.map(s => ({ ...s, target: alive.get(s.target) ?? null }));
  _nextId = data.nextId;
  announce(data.news.kind, data.news.head, data.news.body, data.news.left);
}

function saveRound() { _saveIn = SAVE_EVERY; if (!FIXED_SEED) saved.set('state', packRound()); }
function dropSave() { if (!FIXED_SEED) saved.remove('state'); }
function restoreRound() {
  const stored = FIXED_SEED ? null : saved.get('state', null);
  if (!stored) return;
  try {
    const data = modernize(stored);
    if (data.v !== SAVE_VERSION) throw new Error('made by another version');
    unpackRound(data);
    show('paused');                    // never let the war run on while nobody is looking
  } catch (error) {
    console.warn('The saved round could not be used:', error.message);
    dropSave(); reset();
  }
}
addEventListener('pagehide', () => { if (inRound()) saveRound(); });

// Giving up a war from the pause screen: N, then N again.
let _giveUp = false;
function askGiveUp(sure) {
  _giveUp = sure;
  $('giveup').lastElementChild.textContent = sure ? T('Sure? Press again', 'Точно? Натисни ще раз') : T('Start a new war', 'Почати нову війну');
  $('giveup').classList.toggle('sure', sure);
}
function giveUp() {
  if (_giveUp) { dropSave(); show('title'); }
  askGiveUp(!_giveUp);
}
askGiveUp(false);
addEventListener('keydown', event => {
  if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
  if (keyBinding(event) === 'r' && ['paused', 'over', 'won'].includes(state)) copyReport();
  if (state === 'paused' && keyBinding(event) === 'n') giveUp(); else askGiveUp(false);
});
// The pause menu works with the mouse too.
$('resume').addEventListener('click', () => { askGiveUp(false); show('playing'); });
$('controls').addEventListener('click', () => { askGiveUp(false); _helpFrom = 'paused'; show('help'); });
$('giveup').addEventListener('click', giveUp);
$('quit').addEventListener('click', () => { if (canLeave()) history.back(); });
