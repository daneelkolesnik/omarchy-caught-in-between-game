'use strict';

// ---- Ravens: what you can offer a house, and what comes of it ------------------------------
// ready: at home · out: flying to a house · tasks: favours you agreed to · meals: food won or given away for a while · wed: houses you married into
const newRavens = () => ({ ready: RAVENS.start, timer: RAVENS.every, out: [], tasks: [], meals: [], wed: [] });
let ravens = newRavens();
const mealsNow = () => ravens.meals.reduce((n, m) => n + m.food, 0);
const taskFor = h => ravens.tasks.find(t => t.house === h);
const wantedBy = h => blight < 1 ? 'grain' : WANTS[h][Math.floor(time / RAVENS.wants) % WANTS[h].length];
const rulerOf = h => HOUSES[h].rulers[houses[h].ruler][0];
const realTime = s => { const n = Math.max(0, Math.round(s / RULES.pace)); return n < 90 ? `${n} s` : `${clockText(n)} min`; };               // as the player's clock runs at 1×
const upTo5 = n => Math.round(n / 5) * 5;

// Why no raven can fly there now, or null.
function ravenBlock(h) {
  if (houses[h].might <= 0) return 'Nobody to write to';
  if (ravens.out.some(r => r.house === h)) return 'On its way';
  return ravens.ready > 0 ? null : 'None left';
}
function sendRaven(h) {
  const why = ravenBlock(h);
  if (why) { popAt(HALL.x, 2.5, HALL.z, why, PALETTE.red); sound(140, 0.12, 'square', 100, 0.05); return; }
  ravens.ready--; ravens.out.push({ house: h, left: RAVENS.flight });
  note(`raven sent to ${HOUSES[h].name}`);
  sound(880, 0.09, 'sawtooth', 620, 0.05); noise(0.25, 0.08, 1800);
}

// An offer is plain data, so it can be saved: its price, its odds, and what follows if it works or fails.
// Effects: push (relation per house), gold, food, halt (their armies stay home), strike (their next army leaves now), task, wed.
function offersFor(h) {
  const { name } = HOUSES[h], friend = h === side || friendly(h), r = relation[h], sour = bitter(h) ? 10 : 0;
  const odds = n => THREE.MathUtils.clamp(upTo5(n - sour), 5, 95), push = (n, more = {}) => ({ push: [0, 1, 2, 3].map(i => i === h ? n : more[i] ?? 0) });
  let pool = [];
  const gift = good => {
    const loved = good === wantedBy(h), amount = good === 'grain' ? Math.round(byDay(RAVENS.grain)) : upTo5(byDay(RAVENS[good]));
    return { kind: 'gift', title: GOODS[good], cost: good === 'grain' ? 0 : amount, meal: good === 'grain' ? { food: -amount, lasts: RAVENS.fast } : null, odds: odds((loved ? 90 : 65) + r * 0.1), yes: push(loved ? RAVENS.wanted : RAVENS.unwanted), no: {} };
  };
  if (h !== side) {
    const other = WANTS[h].filter(g => g !== wantedBy(h)), spare = other.length ? other[Math.floor(random() * other.length)] : 'pigs';
    pool.push(gift(wantedBy(h)));
    if (!friend) pool.push(gift(spare));
  }
  if (!friend && !ravens.wed.includes(h)) {
    const rivals = Object.fromEntries([0, 1, 2, 3].filter(k => k !== side && foes(h, k)).map(k => [k, RAVENS.jealous]));
    pool.push({ kind: 'marriage', title: 'A marriage', cost: upTo5(byDay(RAVENS.dowry)), odds: odds(45 + r * 0.25), yes: { ...push(RAVENS.wedding, rivals), wed: true }, no: push(RAVENS.jilted) });
  }
  if (!friend) {
    const chance = THREE.MathUtils.clamp(odds(10 + 40 * armySize() / Math.max(1, columnOf(h))), 5, 85);
    pool.push(anger(h) ? { kind: 'threat', title: 'A threat: keep your armies home', odds: chance, yes: { halt: RAVENS.halt }, no: { ...push(RAVENS.insult), strike: true } }
      : { kind: 'toll', title: 'A threat: pay for my road', odds: chance, yes: { gold: upTo5(byDay(RAVENS.toll)) }, no: push(RAVENS.insult) });
  }
  // At peace it still wants its rival bled, as long as that rival has armies in the field to kill.
  const prey = [0, 1, 2, 3].filter(k => k !== side && !friendly(k) && (foes(h, k) || (HOUSES[h].rival === k && targetOf(k) !== null))).sort((a, b) => (houses[h].marches === b) - (houses[h].marches === a))[0];
  if (prey !== undefined && !taskFor(h) && time + RAVENS.favourTime <= RULES.storyLength) {      // and only while the war lasts long enough to finish it
    const need = Math.max(4, Math.round(columnOf(prey) * byDay(anger(prey) ? RAVENS.hunted : RAVENS.spared)));
    pool.push({ kind: 'favour', title: `A favour: kill ${need}k of ${HOUSES[prey].name}`, odds: 100, yes: { task: { house: h, foe: prey, need, reward: friend ? { gold: upTo5(byDay(RAVENS.favourPays)) } : push(Math.round(byDay(RAVENS.favourWins))), fail: push(Math.round(byDay(RAVENS.broken))) } }, no: {} });
  }
  if (friend) pool.push(
    { kind: 'gold', title: 'Ask for gold', odds: odds(40 + r * 0.4), yes: { gold: upTo5(byDay(RAVENS.lend)) }, no: push(RAVENS.begging) },
    { kind: 'grain', title: 'Ask for grain', odds: odds(50 + r * 0.4), yes: { food: RAVENS.feast }, no: push(RAVENS.begging) },
    { kind: 'help', title: 'Ask for an army, now', odds: odds(50 + r * 0.4), yes: { strike: true }, no: push(RAVENS.begging) });
  if (targetOf(h) === null) pool = pool.filter(o => o.kind !== 'help' && o.kind !== 'threat');      // no war, no armies to send or keep home
  const three = [];
  while (pool.length && three.length < 3) three.push(pool.splice(Math.floor(random() * pool.length), 1)[0]);
  const payable = o => gold >= (o.cost ?? 0);                         // never three offers you cannot pay for
  if (!three.some(payable) && pool.some(payable)) three[2] = pool.find(payable);
  if (h === side) for (const o of three) o.no.push &&= [0, 0, 0, 0];   // the house you swore to forgives a question
  return three;
}
// The same numbers in words, for the offers and the answers.
function effectWords(e, h) {
  const words = (e.push ?? []).map((v, k) => v ? `${k === h ? 'relation' : HOUSES[k].name} ${v > 0 ? '+' : '−'}${Math.abs(v)}` : '').filter(Boolean);
  if (e.gold) words.push(`+${e.gold} gold`);
  if (e.food) words.push(`food for ${e.food}k more soldiers for ${realTime(RAVENS.feastTime)}`);
  if (e.halt) words.push(`it sends no army for ${realTime(e.halt)}`);
  if (e.strike) words.push('its next army leaves at once');
  if (e.task) words.push(`done within ${realTime(RAVENS.favourTime)}: ${effectWords(e.task.reward, h)}, if not: ${effectWords(e.task.fail, h) || 'nothing happens'}`);
  return words.join(', ');
}
const priceWords = o => o.cost ? `Costs ${o.cost} gold` : o.meal ? `Costs food for ${-o.meal.food}k soldiers for ${realTime(o.meal.lasts)}` : 'Costs nothing';

// Makes effects real, and returns what changed as lines for a card. Good will from a raven reaches even a bitter house.
function applyEffects(e, h) {
  const was = standing(), push = (e.push ?? [0, 0, 0, 0]).map((v, k) => k === side ? 0 : v), lines = [];
  push.forEach((v, k) => {
    if (v > 0) { houses[k].bitter = 0; houses[k].grudge = Math.max(0, (houses[k].grudge ?? 0) - v); }
    if (v) shift(k, v);
  });
  if (e.gold) { gold += e.gold; lines.push(['good', `+${e.gold} gold`]); }
  if (e.food) { ravens.meals.push({ food: e.food, until: time + RAVENS.feastTime }); lines.push(['good', `Food for ${e.food}k more soldiers for ${realTime(RAVENS.feastTime)}`]); }
  if (e.halt) { houses[h].timer = Math.max(houses[h].timer, e.halt); houses[h].halt = time + e.halt; lines.push(['good', `${HOUSES[h].name} sends no army for ${realTime(e.halt)}`]); }
  if (e.strike) { houses[h].timer = 0; houses[h].halt = 0; lines.push([friendly(h) || h === side ? 'good' : 'bad', `An army leaves ${HOUSES[h].name} at once`]); }
  if (e.wed) ravens.wed.push(h);
  if (e.task) { ravens.tasks.push({ ...e.task, done: 0, until: time + RAVENS.favourTime }); lines.push(['plain', `Kill ${e.task.need}k soldiers of ${HOUSES[e.task.foe].name} within ${realTime(RAVENS.favourTime)}`], ['good', `Then: ${effectWords(e.task.reward, h)}`]); }
  return [...lines, ...changes(was, push)];
}

function ravenArrives(h) {
  const who = rulerOf(h), offers = offersFor(h);
  openCard({ kind: 'offers', house: h, head: `Your raven reaches ${HOUSES[h].name}`, body: `${who} breaks the seal. What does your letter say?`, picture: ['raven', h], offers, lines: [] });
  note(`raven at ${HOUSES[h].name}: ${offers.map(o => `${o.title} ${o.odds}%`).join(' | ')}`);
  sound(740, 0.12, 'sawtooth', 520, 0.05);
}
function chooseOffer(i) {
  const offer = card?.offers?.[i], h = card?.house;
  if (!offer || cardAge < CARD_GUARD) return;
  if (gold < (offer.cost ?? 0)) { sound(140, 0.12, 'square', 100, 0.05); return; }
  gold -= offer.cost ?? 0;
  if (offer.meal) ravens.meals.push({ food: offer.meal.food, until: time + offer.meal.lasts });
  const won = random() * 100 < offer.odds, [head, body, scene] = ANSWERS[offer.kind][won ? 'yes' : 'no'], effects = won ? offer.yes : offer.no;
  const fill = text => text.replaceAll('{who}', rulerOf(h)).replaceAll('{house}', HOUSES[h].name).replaceAll('{foe}', HOUSES[effects.task?.foe]?.name);
  const lines = applyEffects(effects, h);
  if (offer.cost) lines.push(['plain', `You paid ${offer.cost} gold`]);
  if (offer.meal) lines.push(['plain', `${-offer.meal.food}k less food for ${realTime(offer.meal.lasts)}`]);
  if (!lines.length) lines.push(['plain', 'Nothing changed']);
  note(`${offer.title} to ${HOUSES[h].name} (${offer.odds}%): ${won ? 'yes' : 'no'}${effectWords(effects, h) ? ', ' + effectWords(effects, h) : ''}`);
  chronicle.unshift({ t: time, head, lines });
  openCard({ kind: 'answer', head, body: fill(body), picture: [scene[0], ...(scene[0] === 'wedding' ? [] : [h])], lines });
  if (won) { sound(523, 0.18, 'triangle', 523, 0.1); sound(784, 0.35, 'triangle', 784, 0.08); } else sound(220, 0.4, 'triangle', 150, 0.12);
}
function sayNothing() {
  if (cardAge < CARD_GUARD) return;
  note(`said nothing to ${HOUSES[card.house].name}`);
  card = null; drawCard(); sound(330, 0.1, 'triangle', 280, 0.06);
}

function countForTasks(house, lost) { for (const t of ravens.tasks) if (t.foe === house) t.done += lost; }
function updateRavens(dt) {
  if (ravens.ready < RAVENS.most && (ravens.timer -= dt) <= 0) { ravens.ready++; ravens.timer = RAVENS.every; popAt(HALL.x, 2.5, HALL.z, 'A new raven', PALETTE.cyan); }
  ravens.meals = ravens.meals.filter(m => m.until > time);
  ravens.tasks = ravens.tasks.filter(t => {
    const { name } = HOUSES[t.house], foe = HOUSES[t.foe].name;
    if (houses[t.house].might <= 0 || (houses[t.foe].might <= 0 && t.done < t.need)) {
      note(`favour for ${name} is off`); announce('news', 'The favour is off', `${houses[t.foe].might <= 0 ? foe : name} has fallen.`, 6);
      return false;
    }
    if (t.done < t.need && time < t.until) return true;
    const won = t.done >= t.need, head = won ? 'Favour done' : 'Favour broken', lines = applyEffects(won ? t.reward : t.fail, t.house);
    chronicle.unshift({ t: time, head: `${head}: ${name}`, lines });
    note(`favour for ${name} ${won ? 'done' : `broken at ${t.done}k of ${t.need}k`}`);
    announce('news', head, `${rulerOf(t.house)} of ${name} ${won ? 'keeps the promise' : 'expected more of you'}: ${effectWords(won ? t.reward : t.fail, t.house) || 'nothing happens'}.`, 7);
    if (won) sound(523, 0.3, 'triangle', 784, 0.12); else sound(220, 0.4, 'triangle', 150, 0.12);
    return false;
  });
  for (const r of ravens.out) r.left -= dt;
  const lost = ravens.out.filter(r => houses[r.house].might <= 0);
  if (lost.length) {
    ravens.out = ravens.out.filter(r => !lost.includes(r)); ravens.ready += lost.length;
    announce('news', 'The raven turned back', `There is nobody left in ${HOUSES[lost[0].house].name} to read your letter.`, 6);
  }
  const there = !card && ravens.out.find(r => r.left <= 0);         // one card at a time: a raven waits for the news
  if (there) { ravens.out = ravens.out.filter(r => r !== there); ravenArrives(there.house); }
}
