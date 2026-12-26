'use strict';

// ---- The saved round ----------------------------------------------------------------------
// Raise SAVE_VERSION when units, buildings or shots change shape; older saves are then dropped.
// Links are saved as ids (a unit's is its slot), routes as points of ARMS. #seed never saves.
const SAVE_VERSION = 11, SAVE_EVERY = 3;
let _saveIn = SAVE_EVERY;
const inRound = () => state === 'playing' || state === 'paused' || (state === 'help' && _helpFrom === 'paused');
const roadCodes = new Map(ARMS.flatMap((arm, a) => arm.map((p, i) => [p, a * 1000 + i])));
const roadPoint = code => ARMS[Math.floor(code / 1000)][code % 1000];

function packRound() {
  const unitId = u => living(u)?.slot ?? null, news = $('news');
  return {
    v: SAVE_VERSION, side, time, gold, blight, score, relation, houses, beats, rumour, card, chronicle, ravens, speed, lastSpeed, report, nextId: _nextId,
    news: { kind: news.classList.contains('rumour') ? 'rumour' : 'news', head: news.children[0].textContent, body: news.children[1].textContent, left: newsLeft },
    buildings: buildings.map(({ model, flag, type, ...b }) => ({ ...b, type: type.id })),
    units: units.filter(u => !u.dead).map(u => ({
      ...u, foe: unitId(u.foe), prey: u.prey?.hp > 0 ? u.prey.id : null, route: u.route && u.route.map(p => roadCodes.get(p)),
      barracks: u.barracks && (u.barracks.id ?? { home: u.barracks.home }),      // an id, or just a place once its barracks is gone
    })),
    shots: shots.map(s => ({ ...s, target: unitId(s.target) })),
  };
}

// Version 1 had one unit per soldier; as stacks of 1k they merge by themselves. Version 2 had no bands.
function modernize(data) {
  if (data.v === 1) {
    for (const u of data.units) { u.troops = 1; u.each = u.max; delete u.max; }
    data = { ...data, v: 2, shots: [] };
  }
  if (data.v === 2) {
    for (const u of data.units) u.band = typeof u.barracks === 'number' ? u.barracks : null;
    data = { ...data, v: 3 };
  }
  if (data.v === 3) {          // soldiers of the other houses used to grow stronger with time
    for (const u of data.units) if (u.house !== YOU) { u.hp *= RULES.soldierHp / u.each; u.each = RULES.soldierHp; u.dmg = RULES.soldierDmg; }
    data = { ...data, v: 4, report: newReport(data.time) };
  }
  if (data.v === 4) {          // castles had endless loot, and the report counted less
    for (const h of data.houses) h.store = RULES.store;
    data = { ...data, v: 5, report: newReport(data.time) };
  }
  if (data.v === 5) {          // every barracks used to gather 8k
    for (const b of data.buildings) if (b.type === 'barracks') { b.gather = 8; b.gathered = 0; }
    data = { ...data, v: 6 };
  }
  if (data.v === 6) {          // soldiers used to wait on the road, now they wait inside
    for (const b of data.buildings) if (b.type === 'barracks') {
      delete b.gathered; b.held = 0; b.gather = Math.min(b.gather === 16 ? 18 : b.gather, TYPE.barracks.keeps[b.level]);
      if (b.gather && b.target !== null) for (const u of data.units) if (u.barracks === b.id && u.band === b.id && u.raid === null) { b.held += u.troops; u.inside = true; }
    }
    data = { ...data, v: 7, units: data.units.filter(u => !u.inside) };
  }
  if (data.v === 7) {          // no news card or log yet, and every rumour had the same title
    if (data.rumour) data.rumour.tale = ['A rumour reaches you', data.rumour.beat.rumour];
    data = { ...data, v: 8, card: null, chronicle: [] };
  }
  if (data.v === 8) {          // only news had a card, and it had no picture
    if (data.card) data.card.kind = 'news';
    if (data.rumour) data.rumour.lines = [];
    data = { ...data, v: 9 };
  }
  if (data.v === 9) {          // castles had no rulers. Halvern's second one arrives with the seventh beat
    const isCousin = beat => beat.story === 6;
    data.houses.forEach((h, i) => { h.ruler = i === CROWN && !data.beats.some(isCousin) ? 1 : 0; });
    if (data.rumour && data.beats[0] && isCousin(data.beats[0])) data.rumour.beat.ruler = { [CROWN]: 1 };
    data = { ...data, v: 10 };
  }
  if (data.v === 10) data = { ...data, v: 11, ravens: newRavens() };          // there were no ravens
  return data;
}

function unpackRound(data) {
  chooseSide(data.side);
  for (const b of buildings) { if (b !== hall) scene.remove(b.model); if (b.flag) scene.remove(b.flag); }
  buildings = [hall];
  ({ time, gold, blight, score, relation, houses, beats, rumour, card, chronicle, ravens, speed, lastSpeed, report } = data);
  if (beats.some(b => !STORY[b.story]?.ways[b.way])) throw new Error('the story has changed');
  for (const { type, ...rest } of data.buildings) {
    const b = type === 'hall' ? hall : addBuilding(TYPE[type], rest.c, rest.r);
    Object.assign(b, rest);
    if (b.flag) placeFlag(b);
  }
  const built = new Map(buildings.map(b => [b.id, b])), alive = new Map(data.units.map(u => [u.slot, u]));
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
