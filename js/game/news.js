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
  return [...rest.map(flow => flowLine(flow, soon)), ...(rest === flows ? [] : [['plain', `Their stores ${soon ? 'will shrink' : 'shrink'}: ${lost.map(([h, , bundle]) => `${HOUSES[h].name} by ${costWords(bundle)}`).join('; ')}`]])];
}
const flowLine = ([from, to, bundle], soon) => ['plain', from === null ? `${HOUSES[to].name} ${soon ? 'will have' : 'has'} ${costWords(bundle)} more in its stores` : to === null ? `${HOUSES[from].name} ${soon ? 'will lose' : 'loses'} ${costWords(bundle)}` : `${HOUSES[from].name} ${soon ? 'will give' : 'gives'} ${HOUSES[to].name} ${costWords(bundle)}`];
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
  const was = standing(), before = { relation: [...relation], houses: houses.map(h => ({ ...h })), blight, truceUntil, fortified }, flows = flowLines(flowsOf(beat), true);
  turnTables(beat, push);
  const lines = [...changes(was, push, true), ...flows];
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
    const beat = tell(beats[0]);
    if (!beat) { beats.shift(); continue; }
    rumour = { at: Math.max(beats[0].at, time + RULES.rumourLead), beat };      // a rumour held up by other news still leaves the full time to prepare
    rumour.push = outcome(rumour.beat);
    rumour.tale = rumour.beat.rumours[Math.floor(random() * rumour.beat.rumours.length)];
    rumour.lines = forecast(rumour.beat, rumour.push);
    record('rumour', iconOf(rumour.tale[2]), rumour.tale[0], rumour.tale[1], rumour.lines);
    openCard({ kind: 'rumour', head: rumour.tale[0], body: rumour.tale[1], picture: rumour.tale[2], lines: rumour.lines });
    sound(300, 0.25, 'sine', 240, 0.12);
  }
  if (rumour && !possible(rumour.beat)) {
    record('rumour', iconOf(rumour.tale[2]), `${rumour.tale[0]}: it came to nothing`, 'A house fell before it could happen.');
    note(`rumour came to nothing: ${rumour.beat.head}`);
    rumour = null; beats.shift();
  }
  if (rumour && time >= rumour.at) {
    const told = STORY[beats[0].story], beat = told?.everyone ? told.ways[0]() : rumour.beat, push = outcome(beat), was = standing(), flows = flowLines(flowsOf(beat));
    rumour = null; beats.shift();
    turnTables(beat, push);
    for (const [h, m] of Object.entries(beat.might ?? {}).map(([h, m]) => [Number(h), m])) {
      if (m > 0) { if (was.might[h] <= 0) restoreKeep(h); continue; }
      Object.assign(houses[h], { grudge: 0, felled: 'story' });      // whoever rules next does not remember your raids
      disband(h);
    }
    push.forEach((v, h) => { if (v) houses[h].bitter = v < 0 ? time + RULES.grievance : 0; });
    const lines = [...changes(was, push), ...flows];
    record('news', iconOf(beat.picture), beat.head, beat.body, lines);
    recordWars(was.marches, Object.keys(beat.march ?? {}).map(Number).sort((a, b) => firstMover(beat, a) - firstMover(beat, b)));
    openCard({ kind: 'news', head: beat.head, body: beat.body, picture: beat.picture, lines });
    note(`news: ${beat.head}${push.some(Boolean) ? ` (${push.map((v, h) => v ? `${HOUSES[h].name} ${v > 0 ? '+' : ''}${v}` : '').filter(Boolean).join(', ')})` : ''}`);
    sound(196, 0.5, 'triangle', 196, 0.16); sound(294, 0.7, 'triangle', 294, 0.12);
    shake = Math.max(shake, 0.12);
  }
}

// What a news beat changed for you, or will change (`soon`), as [good, bad or plain, text]. The cards and the log show it.
const MOODS = ['Neutral', 'Hostile', 'Hits towers', 'Hits everything'];
const DEEDS = ['passes through', 'fights your soldiers, and breaks any gate in its way', 'breaks gates, and attacks towers near its way', 'attacks everything: your works outside, then the town and the hall'];
// The same moods when a house has calmed down to them: what it stops doing comes first, since that is the good part.
const RELIEFS = ['stops attacking you and passes through', 'leaves your buildings alone, but still breaks any gate in its way', 'leaves your farms, works and hall alone, but still attacks gates and towers'];
const list = (names, last) => names.length < 2 ? names.join() : `${names.slice(0, -1).join(', ')} ${last} ${names.at(-1)}`;
const moodOf = h => houses[h].might <= 0 ? 'Fallen' : h === side ? 'Sworn' : friendly(h) ? 'Friendly' : MOODS[anger(h)];
const standing = () => ({ moods: houses.map((_, h) => moodOf(h)), marches: houses.map(h => h.marches), might: houses.map(h => h.might), food: foodMade(), blight, truce: truceUntil, fortified });
function changes(was, push, soon = false) {
  const lines = [], say = (now, later) => soon ? later : now, friend = h => h === side || friendly(h);
  houses.forEach((house, h) => {
    const { name } = HOUSES[h], mood = moodOf(h), old = was.moods[h], deed = friendly(h) ? DEED_OF_FRIENDS : DEEDS[anger(h)];
    if (house.might <= 0) {
      if (was.might[h] > 0) lines.push([old === 'Sworn' || old === 'Friendly' ? 'bad' : old === 'Neutral' ? 'plain' : 'good', `${name} ${say('has fallen', 'falls')}: no armies, and nothing in its stores`]);
      return;
    }
    if (h === side) { if (old === 'Fallen') lines.push(['good', `${name} ${say('is back', 'comes back')} in the field`]); return; }
    if (old === 'Fallen') lines.push([anger(h) ? 'bad' : friendly(h) ? 'good' : 'plain', `${name} ${say('is back', 'comes back')}: ${mood}. It ${deed}`]);
    else if (old !== mood) lines.push([push[h] < 0 ? 'bad' : 'good', `${name}: ${old} → ${mood}. It ${push[h] > 0 && MOODS.indexOf(old) > 0 && !friendly(h) ? RELIEFS[anger(h)] : deed}`]);
    else if (push[h] > 0 && anger(h)) lines.push(['plain', `${name}: a little less angry, but still ${mood.toLowerCase()}`]);
    else if (push[h]) lines.push([push[h] < 0 ? 'bad' : 'good', `${name}: still ${mood.toLowerCase()}, but ${push[h] < 0 ? 'angrier' : 'warmer'}`]);
  });
  const angry = push.map((v, h) => v < 0 && houses[h].might > 0 && (soon || bitter(h)) ? HOUSES[h].name : '').filter(Boolean);
  if (angry.length) lines.push(['bad', `For a while, only a raven ${say('can', 'will')} calm ${list(angry, 'or')}`]);
  houses.forEach((house, h) => { if (house.might > 0 && house.marches !== was.marches[h]) lines.push(['plain', `War: ${HOUSES[h].name} ${say('now marches', 'will march')} on ${HOUSES[house.marches].name}`]); });
  houses.forEach((house, h) => { if (was.might[h] <= 0 && house.might > 0 && house.marches === was.marches[h] && warsOf(h).length) lines.push(['plain', `War: ${HOUSES[h].name} ${say('is', 'will be')} at war with ${list(warsOf(h).map(k => HOUSES[k].name), 'and')}`]); });
  if (truceUntil !== was.truce) lines.push(['good', `No house marches for ${realTime(truceUntil - time)}. Armies on the road ${say('go', 'will go')} home`]);
  if (fortified > was.fortified) lines.push(['plain', `Every house ${say('builds', 'will build')} its watchtowers and its castle up to level ${['I', 'II', 'III'][fortified]}`]);
  const bigger = [0, 1, 2, 3].filter(h => was.might[h] > 0 && houses[h].might > was.might[h]);
  if (bigger.length) lines.push([bigger.every(friend) ? 'good' : 'bad', bigger.length > 2 && bigger.length === houses.filter(h => h.might > 0).length ? `Every house ${say('sends', 'will send')} bigger armies` : `${list(bigger.map(h => HOUSES[h].name), 'and')} ${say(bigger.length > 1 ? 'send' : 'sends', 'will send')} bigger armies`]);
  if (blight !== was.blight) lines.push([blight < was.blight ? 'bad' : 'good', `Your farms and hall ${say('bring', 'will bring')} ${perMinute(foodMade())} food a minute, ${say('was', 'now')} ${perMinute(was.food)}`]);
  for (const b of buildings) if (b.type.id === 'barracks' && b.target !== null && (friendly(b.target) || houses[b.target].might <= 0)) lines.push(['plain', `The barracks raiding ${HOUSES[b.target].name} ${say('gets', 'will get')} its flag back home`]);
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
