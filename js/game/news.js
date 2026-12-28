'use strict';

// ---- The other houses and the story --------------------------------------------------
const everyOf = h => byDay(RULES.every) * HOUSES[h].haste;
const columnOf = h => Math.round(byDay(HOUSES[h].column) * houses[h].might * weariness());      // how many thousand it sends at a time
function updateHouses(dt) {
  houses.forEach((house, h) => {
    if (house.might <= 0) return;
    const target = targetOf(h), goal = target ?? h;
    for (const u of units) if (u.house === h && u.aim !== goal) { u.aim = goal; u.route = goal === YOU ? routeHome(u) : routeTo(u, goal); u.step = 0; if (u.storm) { u.storm = false; u.prey = null; } }      // a new war turns columns round, peace sends them home
    if (target === null) { house.timer = Math.max(6 + h * 2, (house.halt ?? 0) - time); defendCastle(h); return; }
    house.timer -= dt;
    if (house.timer <= 0) {
      house.timer = everyOf(h) * (0.85 + random() * 0.3);
      const troops = columnOf(h);
      if (troopsOf(h) < troops * 2 && troops > 0) {                  // the whole column leaves the gate as one stack
        const gate = ARMS[h].at(-1), u = addUnit(h, gate.x + (random() - 0.5) * 0.4, gate.z + (random() - 0.5) * 0.4, 1, troops);
        u.route = target === YOU ? [...ARMS[h]].reverse() : routeFrom(h, target); u.aim = target; u.lead = true;
      }
    }
  });
}

function defendCastle(h) {
  const house = houses[h];
  if (time < (house.sally ?? 0) || !units.some(u => u.storm && goalOf(u) === h && !u.dead)) return;
  house.sally = time + everyOf(h);
  const gate = ARMS[h].at(-1), u = addUnit(h, gate.x, gate.z, 1, Math.max(1, Math.round(columnOf(h) * RULES.sally)));
  Object.assign(u, { route: [gate], aim: h, lead: true, think: 0 });      // it looks for a fight first, and goes back in when there is none
}

// Anger from raids fades once the raids stop. Anger from the news never does.
const forgiving = house => house.grudge > 0 && house.quiet > RULES.forgetAfter;
// The land of a house fills its stores again, up to what it keeps at this point of the war. A war takes half of it.
function updateStores(dt) {
  houses.forEach((house, h) => {
    if (house.might <= 0) return;
    for (const r of RESOURCES) {
      const usual = HOUSES[h].stock[r], most = usual * byDay([1, RULES.growth]) * (r === 'food' ? blight : 1);
      if (house.stock[r] < most) house.stock[r] = Math.min(most, house.stock[r] + usual / RULES.restock * (warsOf(h).length ? 0.5 : 1) * dt);
    }
  });
}
// What goods a beat moves between the houses, never more than the giver has. Nobody carts anything to or from a fallen house.
function flowsOf(beat) {
  const there = h => h === null || houses[h].might > 0 || beat.might?.[h] > 0;
  return (beat.goods ?? []).filter(([from, to]) => there(from) && there(to)).map(([from, to, bundle]) => [from, to, from === null ? bundle : withinStock(from, bundle)]).filter(([, , bundle]) => Object.keys(bundle).length);
}
function flowLines(flows, soon) {
  const lost = flows.filter(([, to]) => to === null), rest = lost.length > 2 ? flows.filter(([, to]) => to !== null) : flows;      // what many houses lose fits on one line
  return [...rest.map(flow => flowLine(flow, soon)), ...(rest === flows ? [] : [['plain', T(`Their stores ${soon ? 'will shrink' : 'shrink'}: ${lost.map(([h, , bundle]) => `${HOUSES[h].name} by ${costWords(bundle)}`).join('; ')}`, `Комори домів ${soon ? 'поменшають' : 'меншають'}: ${lost.map(([h, , bundle]) => `${nm(h)} на ${costWords(bundle)}`).join('; ')}`)]])];
}
const flowLine = ([from, to, bundle], soon) => ['plain', from === null ? T(`${HOUSES[to].name} ${soon ? 'will have' : 'has'} ${costWords(bundle)} more in its stores`, `${nm(to)} ${soon ? 'матиме' : 'має'} в коморах на ${costWords(bundle)} більше`) : to === null ? T(`${HOUSES[from].name} ${soon ? 'will lose' : 'loses'} ${costWords(bundle)}`, `${nm(from)} ${soon ? 'втратить' : 'втрачає'} ${costWords(bundle)}`) : T(`${HOUSES[from].name} ${soon ? 'will give' : 'gives'} ${HOUSES[to].name} ${costWords(bundle)}`, `${nm(from)} ${soon ? 'дасть' : 'дає'} ${nm(to, 'd')} ${costWords(bundle)}`)];
function updateGrudges(dt) {
  houses.forEach((house, h) => {
    if (!(house.grudge > 0)) return;
    house.quiet += dt;
    if (!forgiving(house) || bitter(h)) return;
    const back = Math.min(house.grudge, RULES.forget * dt);
    house.grudge -= back; shift(h, back);
  });
}

// Moves the numbers of a beat, and nothing else, so a rumour can try it out first.
function turnTables(beat, push) {
  for (const [from, to, bundle] of flowsOf(beat)) { if (from !== null) stockUp(from, bundle, -1); if (to !== null) stockUp(to, bundle); }
  if (beat.fortify) fortified = beat.fortify;
  for (const [h, m] of Object.entries(beat.might ?? {})) houses[h].might = m;
  for (const [h, n] of Object.entries(beat.ruler ?? {})) houses[h].ruler = n;
  const marched = (a, b) => houses[a].marches === b || houses[b].marches === a, pairs = BONDS.map(([a, b]) => [a, b, marched(a, b)]);
  for (const [h, target] of Object.entries(beat.march ?? {})) houses[h].marches = target;
  for (const [a, b, before] of pairs) {
    const now = houses[a].bonds[b];
    if (marched(a, b) && !before) setBond(a, b, Math.min(now, BOND_WAR));
    if (!marched(a, b) && before) setBond(a, b, Math.max(now, BOND_PEACE));
  }
  for (const [a, b, value] of beat.bond ?? []) setBond(a, b, value);
  if (beat.blight) blight = beat.blight;
  if (beat.truce) truceUntil = time + beat.truce;
  push.forEach((v, h) => { if (v) shift(h, v); });
}
// What would change if this happened right now: play it, note it, put everything back.
function forecast(beat, push) {
  const was = standing(), before = { relation: [...relation], houses: houses.map(h => ({ ...h })), blight, truceUntil, fortified }, flows = both(() => flowLines(flowsOf(beat), true));
  turnTables(beat, push);
  const lines = [...both(() => changes(was, push, true)), ...flows];
  fortified = before.fortified; relation = before.relation; blight = before.blight; truceUntil = before.truceUntil;
  before.houses.forEach((h, i) => Object.assign(houses[i], h));
  return lines;
}
// Numbers as keys lose their order in JavaScript, so a beat may say who declares the war with `first`.
const firstMover = (beat, h) => { const n = (beat.first ?? []).indexOf(h); return n < 0 ? 9 : n; };
function openCard(next) { card = next; cardAge = 0; newsLeft = 0; }

// Beats in waiting are { at, story, way }, or { at, back } for a house that lost its castle. `needs` are houses that must stand for it,
// `gone` those that must have fallen, and to whom. Your raids can make a beat impossible, even after its rumour.
const stands = h => houses[h].might > 0;
const possible = beat => (beat.needs ?? []).every(stands) && Object.entries(beat.gone ?? {}).every(([h, by]) => houses[h].felled === by);
function tell(b) {
  if (b.back !== undefined) return [comeback(b.back)].find(possible);
  const { ways } = STORY[b.story];
  return [ways[b.way], ...ways.filter((_, i) => i !== b.way)].map(way => way()).find(possible);
}
function planComeback(h) {
  const last = RULES.storyLength - RULES.newsGap;
  let at = Math.min(time + RULES.comeback, last);
  // News that cannot happen without this house is skipped as long as it comes first, so it needs no gap.
  for (const b of beats) if (Math.abs(b.at - at) < RULES.newsGap) at = tell(b) ? b.at + RULES.newsGap : Math.max(at, b.at + 1);
  if (at > last || at < time + RULES.newsGap * 2) return false;
  beats.push({ at, back: h }); beats.sort((a, b) => a.at - b.at);
  return true;
}

function updateStory() {
  while (!rumour && beats.length && time >= beats[0].at - RULES.rumourLead) {
    const beat = both(() => tell(beats[0]));
    if (!beat) { beats.shift(); continue; }
    rumour = { at: Math.max(beats[0].at, time + RULES.rumourLead), beat };      // a rumour held up by other news still leaves the full time to prepare
    rumour.push = outcome(rumour.beat);
    rumour.tale = rumour.beat.rumours[Math.floor(random() * rumour.beat.rumours.length)];
    rumour.lines = forecast(rumour.beat, rumour.push);
    record('rumour', iconOf(rumour.tale[2]), rumour.tale[0], rumour.tale[1], rumour.lines, { picture: rumour.tale[2] });
    openCard({ kind: 'rumour', head: rumour.tale[0], body: rumour.tale[1], picture: rumour.tale[2], lines: rumour.lines });
    sound(300, 0.25, 'sine', 240, 0.12);
  }
  if (rumour && !possible(rumour.beat)) {
    record('rumour', iconOf(rumour.tale[2]), both(() => T(`${said(rumour.tale[0])}: it came to nothing`, `${said(rumour.tale[0])}: нічого не сталося`)), both(() => T('A house fell before it could happen.', 'Дім упав раніше, ніж це могло статися.')), [], { picture: rumour.tale[2] });
    const { head } = rumour.beat;
    note(() => `rumour came to nothing: ${enOf(head)}`);
    rumour = null; beats.shift();
  }
  if (rumour && time >= rumour.at) {
    const told = STORY[beats[0].story], beat = told?.everyone ? both(told.ways[0]) : rumour.beat, push = outcome(beat), was = standing(), flows = both(() => flowLines(flowsOf(beat)));
    rumour = null; beats.shift();
    turnTables(beat, push);
    for (const [h, m] of Object.entries(beat.might ?? {}).map(([h, m]) => [Number(h), m])) {
      if (m > 0) { if (was.might[h] <= 0) restoreKeep(h); continue; }
      Object.assign(houses[h], { grudge: 0, felled: 'story' });      // whoever rules next does not remember your raids
      disband(h);
    }
    push.forEach((v, h) => { if (v) houses[h].bitter = v < 0 ? time + RULES.grievance : 0; });
    const lines = [...both(() => changes(was, push)), ...flows];
    record('news', iconOf(beat.picture), beat.head, beat.body, lines, { picture: beat.picture });
    recordWars(was.marches, Object.keys(beat.march ?? {}).map(Number).sort((a, b) => firstMover(beat, a) - firstMover(beat, b)));
    openCard({ kind: 'news', head: beat.head, body: beat.body, picture: beat.picture, lines });
    note(() => `news: ${enOf(beat.head)}${push.some(Boolean) ? ` (${push.map((v, h) => v ? `${HOUSES[h].name} ${v > 0 ? '+' : ''}${v}` : '').filter(Boolean).join(', ')})` : ''}`);
    sound(196, 0.5, 'triangle', 196, 0.16); sound(294, 0.7, 'triangle', 294, 0.12);
    shake = Math.max(shake, 0.12);
  }
}

// What a news beat changed for you, or will change (`soon`), as [good, bad or plain, text]. The cards and the log show it.
const MOODS = both(() => T(['Neutral', 'Hostile', 'Hits towers', 'Hits everything'], ['Нейтральний', 'Ворожий', 'Б’є вежі', 'Б’є все']));
const DEEDS = both(() => [T('passes through', 'проходить повз'), T('fights your soldiers, and breaks any gate in its way', 'б’ється з твоїми воїнами й ламає кожну браму на шляху'), T('breaks gates, and attacks towers near its way', 'ламає брами й нападає на вежі біля шляху'), T('attacks everything: your works outside, then the town and the hall', 'нападає на все: спершу на твої промисли за муром, тоді на місто й ратушу')]);
// The same moods when a house has calmed down to them: what it stops doing comes first, since that is the good part.
const RELIEFS = both(() => [T('stops attacking you and passes through', 'більше не нападає й проходить повз'), T('leaves your buildings alone, but still breaks any gate in its way', 'не чіпає твоїх будівель, але ламає кожну браму на шляху'), T('leaves your farms, works and hall alone, but still attacks gates and towers', 'не чіпає ферм, промислів і ратуші, але нападає на брами й вежі')]);
const list = (names, last) => names.length < 2 ? names.join() : `${names.slice(0, -1).join(', ')} ${last} ${names.at(-1)}`;
// How a house feels about you, as a number to compare: -3 fallen, -2 sworn, -1 friendly, then what anger() says. And in words.
const moodRank = h => houses[h].might <= 0 ? -3 : h === side ? -2 : friendly(h) ? -1 : anger(h);
const moodWord = rank => rank === -3 ? T('Fallen', 'Упав') : rank === -2 ? T('Sworn', 'Сюзерен') : rank === -1 ? T('Friendly', 'Дружній') : said(MOODS[rank]);
const moodOf = h => moodWord(moodRank(h));
const standing = () => ({ ranks: houses.map((_, h) => moodRank(h)), marches: houses.map(h => h.marches), might: houses.map(h => h.might), food: foodMade(), blight, truce: truceUntil, fortified });
function changes(was, push, soon = false) {
  const lines = [], say = (now, later) => soon ? later : now, friend = h => h === side || friendly(h);
  houses.forEach((house, h) => {
    const { name } = HOUSES[h], mood = moodOf(h), rank = was.ranks[h], old = moodWord(rank), wasMad = rank > 0, deed = said(friendly(h) ? DEED_OF_FRIENDS : DEEDS[anger(h)]);
    if (house.might <= 0) {
      if (was.might[h] > 0) lines.push([rank === -2 || rank === -1 ? 'bad' : rank === 0 ? 'plain' : 'good', T(`${name} ${say('has fallen', 'falls')}: no armies, and nothing in its stores`, `${nm(h)} ${say('упав', 'упаде')}: ні війська, ні запасів у коморах`)]);
      return;
    }
    if (h === side) { if (rank === -3) lines.push(['good', T(`${name} ${say('is back', 'comes back')} in the field`, `${nm(h)} ${say('повернувся', 'повернеться')} на поле бою`)]); return; }
    if (rank === -3) lines.push([anger(h) ? 'bad' : friendly(h) ? 'good' : 'plain', T(`${name} ${say('is back', 'comes back')}: ${mood}. It ${deed}`, `${nm(h)} ${say('повернувся', 'повернеться')}: ${mood}. Він ${deed}`)]);
    else if (rank !== moodRank(h)) lines.push([push[h] < 0 ? 'bad' : 'good', T(`${name}: ${old} → ${mood}. It ${push[h] > 0 && wasMad && !friendly(h) ? said(RELIEFS[anger(h)]) : deed}`, `${nm(h)}: ${old} → ${mood}. Він ${push[h] > 0 && wasMad && !friendly(h) ? said(RELIEFS[anger(h)]) : deed}`)]);
    else if (push[h] > 0 && anger(h)) lines.push(['plain', T(`${name}: a little less angry, but still ${mood.toLowerCase()}`, `${nm(h)}: трохи лагідніший, але досі ${mood.toLowerCase()}`)]);
    else if (push[h]) lines.push([push[h] < 0 ? 'bad' : 'good', T(`${name}: still ${mood.toLowerCase()}, but ${push[h] < 0 ? 'angrier' : 'warmer'}`, `${nm(h)}: досі ${mood.toLowerCase()}, але ${push[h] < 0 ? 'сердитіший' : 'прихильніший'}`)]);
  });
  const angry = push.map((v, h) => v < 0 && houses[h].might > 0 && (soon || bitter(h)) ? h : -1).filter(k => k >= 0);
  if (angry.length) lines.push(['bad', T(`For a while, only a raven ${say('can', 'will')} calm ${nms(angry, 'n', 'or')}`, `Якийсь час тільки крук ${say('може', 'зможе')} заспокоїти ${nms(angry, 'a', 'або')}`)]);
  houses.forEach((house, h) => { if (house.might > 0 && house.marches !== was.marches[h]) lines.push(['plain', T(`War: ${HOUSES[h].name} ${say('now marches', 'will march')} on ${HOUSES[house.marches].name}`, `Війна: ${nm(h)} ${say('іде', 'піде')} на ${nm(house.marches, 'a')}`)]); });
  houses.forEach((house, h) => { if (was.might[h] <= 0 && house.might > 0 && house.marches === was.marches[h] && warsOf(h).length) lines.push(['plain', T(`War: ${HOUSES[h].name} ${say('is', 'will be')} at war with ${list(warsOf(h).map(k => HOUSES[k].name), 'and')}`, `Війна: ${nm(h)} ${say('воює', 'воюватиме')} з ${nms(warsOf(h), 'i')}`)]); });
  if (truceUntil !== was.truce) lines.push(['good', T(`No house marches for ${realTime(truceUntil - time)}. Armies on the road ${say('go', 'will go')} home`, `Жоден дім не воює ${realTime(truceUntil - time)}. Війська з доріг ${say('йдуть', 'підуть')} додому`)]);
  if (fortified > was.fortified) lines.push(['plain', T(`Every house ${say('builds', 'will build')} its watchtowers and its castle up to level ${['I', 'II', 'III'][fortified]}`, `Кожен дім ${say('надбудовує', 'надбудує')} сторожові вежі й замок до рівня ${['I', 'II', 'III'][fortified]}`)]);
  const bigger = [0, 1, 2, 3].filter(h => was.might[h] > 0 && houses[h].might > was.might[h]);
  if (bigger.length) lines.push([bigger.every(friend) ? 'good' : 'bad', bigger.length > 2 && bigger.length === houses.filter(h => h.might > 0).length ? T(`Every house ${say('sends', 'will send')} bigger armies`, `Кожен дім ${say('шле', 'слатиме')} більші війська`) : T(`${nms(bigger)} ${say(bigger.length > 1 ? 'send' : 'sends', 'will send')} bigger armies`, `${nms(bigger)} ${bigger.length > 1 ? say('шлють', 'слатимуть') : say('шле', 'слатиме')} більші війська`)]);
  if (blight !== was.blight) lines.push([blight < was.blight ? 'bad' : 'good', T(`Your farms and hall ${say('bring', 'will bring')} ${perMinute(foodMade())} food a minute, ${say('was', 'now')} ${perMinute(was.food)}`, `Твої ферми й ратуша ${say('дають', 'даватимуть')} ${perMinute(foodMade())} їжі на хвилину, ${say('було', 'зараз')} ${perMinute(was.food)}`)]);
  for (const b of buildings) if (b.type.id === 'barracks' && b.target !== null && (friendly(b.target) || houses[b.target].might <= 0)) lines.push(['plain', T(`The barracks raiding ${HOUSES[b.target].name} ${say('gets', 'will get')} its flag back home`, `Казарми, що нападають на ${nm(b.target, 'a')}, ${say('повертають', 'повернуть')} свій прапор додому`)]);
  return lines;
}

// The card holds time until the player has read it. It ignores the first moment, so a click meant for the
// battle does not close it. Closing it with `hold` leaves time held, to rebuild in peace.
const CARD_GUARD = 0.7;
let card = null, cardAge = 0;
function closeCard(hold) {
  if (!card || card.kind === 'offers' || cardAge < CARD_GUARD) return;       // offers want an answer, see chooseOffer()
  card = null; drawCard();
  if (hold) setSpeed(0);
  sound(520, 0.06, 'triangle', 600, 0.06);
}

function announce(kind, head, body, seconds) {
  const el = $('news');
  el.className = 'panel on ' + kind;
  el.children[0].textContent = head; el.children[1].textContent = body;
  newsLeft = seconds;
}
