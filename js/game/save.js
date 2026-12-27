'use strict';

// ---- The saved round ----------------------------------------------------------------------
// Raise SAVE_VERSION when units, buildings or shots change shape; older saves are then dropped.
// Links are saved as ids (a unit's is its slot), routes as points of ARMS. #seed never saves.
const SAVE_VERSION = 15, SAVE_EVERY = 3;
let _saveIn = SAVE_EVERY;
const inRound = () => state === 'playing' || state === 'paused' || (state === 'help' && _helpFrom === 'paused');
const roadCodes = new Map(ARMS.flatMap((arm, a) => arm.map((p, i) => [p, a * 1000 + i])));
const roadPoint = code => ARMS[Math.floor(code / 1000)][code % 1000];

function packRound() {
  const unitId = u => living(u)?.slot ?? null, news = $('news');
  return {
    v: SAVE_VERSION, side, time, gold, wood, stone, blight, truceUntil, market, score, relation, houses, beats, rumour, card, chronicle, ravens, speed, lastSpeed, report, nextId: _nextId,
    news: { kind: news.classList.contains('rumour') ? 'rumour' : 'news', head: news.children[0].textContent, body: news.children[1].textContent, left: newsLeft },
    buildings: buildings.map(({ model, flag, type, ...b }) => ({ ...b, type: type.id })),
    gates: gates.map(({ type, ...g }) => g),
    watch: watch.map(({ type, ...w }) => w),
    keeps: keeps.map(({ type, ...k }) => k),
    units: units.filter(u => !u.dead).map(u => ({
      ...u, foe: unitId(u.foe), prey: u.prey?.hp > 0 ? u.prey.id : null, route: u.route && u.route.map(p => roadCodes.get(p)),
      barracks: u.barracks && (u.barracks.id ?? { home: u.barracks.home }),      // an id, or just a place once its barracks is gone
    })),
    shots: shots.map(s => ({ ...s, target: unitId(s.target) })),
  };
}

// Turns the shape of an older save into today's. The country map starts at version 12, and nothing older fits it.
function modernize(data) {
  // Watchtowers could not be hurt, and gold bought no goods. The towers of the fresh round behind this one stand in.
  if (data.v === 12) data = { ...data, v: 13, market: { wood: 0, stone: 0 }, watch: watch.map(({ type, ...w }) => ({ ...w })) };
  // Castles could not be hurt, and every lost watchtower had its own clock.
  if (data.v === 13) data = { ...data, v: 14, keeps: newKeeps().map(({ type, ...k }) => k), watch: data.watch.map(w => ({ ...w, back: 0 })), houses: data.houses.map(h => ({ ...h, felled: h.might > 0 ? null : 'story' })) };
  // Towers held less, and there was no level on the hall: it gets the highest level anything in town already has.
  if (data.v === 14) {
    const level = Math.max(0, ...data.buildings.map(b => b.level), ...data.gates.map(g => g.level));
    const fit = (b, type) => { const max = stat({ type, level: b.level }, 'hp'); return { ...b, max, hp: b.hp / b.max * max }; };
    data = { ...data, v: 15, buildings: data.buildings.map(b => b.type === 'hall' ? fit({ ...b, level, spent: {} }, HALL_TYPE) : fit(b, TYPE[b.type])), watch: data.watch.map(w => fit(w, WATCH_TYPE)), houses: data.houses.map((h, i) => ({ ...h, bonds: newBonds(i).map((v, k) => k !== i && (h.marches === k || data.houses[k].marches === i) ? Math.min(v, BOND_WAR) : v) })) };
  }
  return data;
}

function unpackRound(data) {
  chooseSide(data.side);
  for (const b of buildings) { if (b !== hall) scene.remove(b.model); if (b.flag) scene.remove(b.flag); }
  buildings = [hall];
  ({ time, gold, wood, stone, blight, truceUntil, market, score, relation, houses, beats, rumour, card, chronicle, ravens, speed, lastSpeed, report } = data);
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
  const built = new Map([...buildings, ...gates, ...watch, ...keeps].map(b => [b.id, b])), alive = new Map(data.units.map(u => [u.slot, u]));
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
  $('giveup').innerHTML = sure ? 'Press <span class="key">N</span> again to give up this war for good' : 'Press <span class="key">N</span> to start a new war';
}
askGiveUp(false);
addEventListener('keydown', event => {
  if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
  if (event.key.toLowerCase() === 'r' && ['paused', 'over', 'won'].includes(state)) copyReport();
  const n = state === 'paused' && event.key.toLowerCase() === 'n';
  if (n && _giveUp) { dropSave(); show('title'); }
  askGiveUp(n && !_giveUp);
});
