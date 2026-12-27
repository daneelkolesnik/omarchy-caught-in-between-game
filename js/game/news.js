'use strict';

// ---- The other houses and the story --------------------------------------------------
const columnOf = h => Math.round(byDay(RULES.column) * houses[h].might);      // how many thousand it sends at a time
function updateHouses(dt) {
  houses.forEach((house, h) => {
    if (house.might <= 0) return;
    const target = targetOf(h), goal = target ?? h;
    for (const u of units) if (u.house === h && u.aim !== goal) { u.aim = goal; u.route = routeTo(u, goal); u.step = 0; }      // a new war turns columns round, peace sends them home
    if (target === null) { house.timer = Math.max(6 + h * 2, (house.halt ?? 0) - time); return; }
    house.timer -= dt;
    if (house.timer <= 0) {
      house.timer = byDay(RULES.every) * (0.85 + random() * 0.3);
      const troops = columnOf(h);
      if (troopsOf(h) < troops * 2 && troops > 0) {                  // the whole column leaves the gate as one stack
        const gate = ARMS[h].at(-1), u = addUnit(h, gate.x + (random() - 0.5) * 0.4, gate.z + (random() - 0.5) * 0.4, 1, troops);
        u.route = routeFrom(h, target); u.aim = target; u.lead = true;
      }
    }
  });
}

// Anger from raids fades once the raids stop. Anger from the news never does.
const forgiving = house => house.grudge > 0 && house.quiet > RULES.forgetAfter;
function updateStores(dt) { for (const house of houses) if (house.might > 0) house.store = Math.min(RULES.store, house.store + RULES.refill * dt); }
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
  for (const [h, m] of Object.entries(beat.might ?? {})) houses[h].might = m;
  for (const [h, n] of Object.entries(beat.ruler ?? {})) houses[h].ruler = n;
  for (const [h, target] of Object.entries(beat.march ?? {})) houses[h].marches = target;
  if (beat.blight) blight = beat.blight;
  if (beat.truce) truceUntil = time + beat.truce;
  push.forEach((v, h) => { if (v) shift(h, v); });
}
// What would change if this happened right now: play it, note it, put everything back.
function forecast(beat, push) {
  const was = standing(), before = { relation: [...relation], houses: houses.map(h => ({ ...h })), blight, truceUntil };
  turnTables(beat, push);
  const lines = changes(was, push, true);
  relation = before.relation; blight = before.blight; truceUntil = before.truceUntil;
  before.houses.forEach((h, i) => Object.assign(houses[i], h));
  return lines;
}
function openCard(next) { card = next; cardAge = 0; newsLeft = 0; }

function updateStory() {
  if (!rumour && beats.length && time >= beats[0].at - RULES.rumourLead) {
    rumour = { at: beats[0].at, beat: STORY[beats[0].story].ways[beats[0].way]() };
    rumour.push = outcome(rumour.beat);
    rumour.tale = rumour.beat.rumours[Math.floor(random() * rumour.beat.rumours.length)];
    rumour.lines = forecast(rumour.beat, rumour.push);
    openCard({ kind: 'rumour', head: rumour.tale[0], body: rumour.tale[1], picture: rumour.tale[2], lines: rumour.lines });
    sound(300, 0.25, 'sine', 240, 0.12);
  }
  if (rumour && time >= rumour.at) {
    const { beat } = rumour, push = outcome(beat), was = standing();
    rumour = null; beats.shift();
    turnTables(beat, push);
    for (const [h, m] of Object.entries(beat.might ?? {})) if (m === 0) {
      houses[h].grudge = 0;                // whoever rules next does not remember your raids
      for (const u of units) if (u.house === Number(h)) { u.dead = true; burst(u.x, 0.5, u.z, HOUSES[h].color, 5, 2); }
    }
    push.forEach((v, h) => { if (v) houses[h].bitter = v < 0 ? time + RULES.grievance : 0; });
    const lines = changes(was, push);
    chronicle.unshift({ t: time, head: beat.head, lines });
    openCard({ kind: 'news', head: beat.head, body: beat.body, picture: beat.picture, lines });
    note(`news: ${beat.head}${push.some(Boolean) ? ` (${push.map((v, h) => v ? `${HOUSES[h].name} ${v > 0 ? '+' : ''}${v}` : '').filter(Boolean).join(', ')})` : ''}`);
    sound(196, 0.5, 'triangle', 196, 0.16); sound(294, 0.7, 'triangle', 294, 0.12);
    shake = Math.max(shake, 0.12);
  }
}

// What a news beat changed for you, or will change (`soon`), as [good, bad or plain, text]. The cards and the log show it.
const MOODS = ['Neutral', 'Hostile', 'Hits towers', 'Hits everything'];
const DEEDS = ['passes through', 'is held at your gates and tries to break in', 'breaks gates, and attacks towers near its way', 'attacks everything: your works outside, then the town and the hall'];
// The same moods when a house has calmed down to them: what it stops doing comes first, since that is the good part.
const RELIEFS = ['stops attacking you and passes through', 'leaves your buildings alone, but still tries to break your gates', 'leaves your farms, works and hall alone, but still attacks gates and towers'];
const list = (names, last) => names.length < 2 ? names.join() : `${names.slice(0, -1).join(', ')} ${last} ${names.at(-1)}`;
const moodOf = h => houses[h].might <= 0 ? 'Fallen' : h === side ? 'Sworn' : friendly(h) ? 'Friendly' : MOODS[anger(h)];
const standing = () => ({ moods: houses.map((_, h) => moodOf(h)), marches: houses.map(h => h.marches), might: houses.map(h => h.might), food: armyLimit(), blight, truce: truceUntil });
function changes(was, push, soon = false) {
  const lines = [], say = (now, later) => soon ? later : now, friend = h => h === side || friendly(h);
  houses.forEach((house, h) => {
    const { name } = HOUSES[h], mood = moodOf(h), old = was.moods[h], deed = friendly(h) ? DEED_OF_FRIENDS : DEEDS[anger(h)];
    if (house.might <= 0) {
      if (was.might[h] > 0) lines.push([old === 'Sworn' || old === 'Friendly' ? 'bad' : old === 'Neutral' ? 'plain' : 'good', `${name} ${say('has fallen', 'falls')}: no armies and no loot`]);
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
  if (truceUntil !== was.truce) lines.push(['good', `No house marches for ${realTime(truceUntil - time)}. Armies on the road ${say('go', 'will go')} home`]);
  const bigger = [0, 1, 2, 3].filter(h => was.might[h] > 0 && houses[h].might > was.might[h]);
  if (bigger.length) lines.push([bigger.every(friend) ? 'good' : 'bad', bigger.length === 4 ? `Every house ${say('sends', 'will send')} bigger armies` : `${list(bigger.map(h => HOUSES[h].name), 'and')} ${say(bigger.length > 1 ? 'send' : 'sends', 'will send')} bigger armies`]);
  if (blight !== was.blight) lines.push([blight < was.blight ? 'bad' : 'good', `Food for ${armyLimit()}k soldiers, ${say('was', 'now')} ${was.food}k`]);
  for (const b of buildings) if (b.type.id === 'barracks' && b.target !== null && friendly(b.target)) lines.push(['plain', `The barracks raiding ${HOUSES[b.target].name} ${say('gets', 'will get')} its flag back home`]);
  return lines;
}

// The card holds time until the player has read it. It ignores the first moment, so a click meant for the
// battle does not close it. Closing it with `hold` leaves time held, to rebuild in peace.
const CARD_GUARD = 0.7;
let card = null, cardAge = 0, chronicle = [], logOpen = false;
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
