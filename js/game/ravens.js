'use strict';

// ---- Ravens: what you can offer a house, and what comes of it ------------------------------
// ready: at home · out: flying to a house · tasks: favours you agreed to · wed: houses you married into
const newRavens = () => ({ ready: RAVENS.start, timer: RAVENS.every, out: [], tasks: [], wed: [] });
let ravens = newRavens();
const taskFor = h => ravens.tasks.find(t => t.house === h);
const wantedBy = h => blight < 1 ? 'grain' : WANTS[h][Math.floor(time / RAVENS.wants) % WANTS[h].length];
const rulerOf = h => said(HOUSES[h].rulers[houses[h].ruler][0]), isWoman = h => HOUSES[h].rulers[houses[h].ruler][2] === 'f';
const realTime = s => { const n = Math.max(0, Math.round(s / RULES.pace)); return n < 90 ? T(`${n} s`, `${n} с`) : T(`${clockText(n)} min`, `${clockText(n)} хв`); };               // as the player's clock runs at 1×
const upTo5 = n => Math.round(n / 5) * 5;

// Why no raven can fly there now, or null.
function ravenBlock(h) {
  if (houses[h].might <= 0) return T('Nobody to write to', 'Нікому писати');
  if (ravens.out.some(r => r.house === h)) return T('On its way', 'Уже летить');
  return ravens.ready > 0 ? null : T('None left', 'Круків немає');
}
function sendRaven(h) {
  const why = ravenBlock(h);
  if (why) { popAt(HALL.x, 2.5, HALL.z, why, PALETTE.red); sound(140, 0.12, 'square', 100, 0.05); return; }
  ravens.ready--; ravens.out.push({ house: h, left: RAVENS.flight });
  note(() => `raven sent to ${HOUSES[h].name}`);
  sound(880, 0.09, 'sawtooth', 620, 0.05); noise(0.25, 0.08, 1800);
}

// An offer is plain data, so it can be saved: its price as a bundle, its odds, and what follows if it works or fails.
// Effects: push (relation per house), gold, food, halt (their armies stay home), strike (their next army leaves now), task, wed.
function offersFor(h) {
  const { name } = HOUSES[h], friend = h === side || friendly(h), r = relation[h], sour = bitter(h) ? 10 : 0;
  const odds = n => THREE.MathUtils.clamp(upTo5(n - sour), 5, 95), push = (n, more = {}) => ({ push: [0, 1, 2, 3].map(i => i === h ? n : more[i] ?? 0) });
  // Friends and payers give what they can spare, and never more than lies in their stores.
  const spare = (r, range) => Math.max(10, Math.floor(Math.min(byDay(range), houses[h].stock[r]) / 5) * 5);
  let pool = [];
  const gift = good => {
    const loved = good === wantedBy(h), cost = Object.fromEntries(Object.entries(RAVENS.gifts[good]).map(([r, n]) => [r, upTo5(byDay(n))]));
    return { kind: 'gift', title: GOODS[good], cost, odds: odds((loved ? 90 : 65) + r * 0.1), yes: push(loved ? RAVENS.wanted : RAVENS.unwanted), no: {} };
  };
  if (h !== side) {
    const other = WANTS[h].filter(g => g !== wantedBy(h)), second = other.length ? other[Math.floor(random() * other.length)] : 'pigs';
    pool.push(gift(wantedBy(h)));
    if (!friend) pool.push(gift(second));
  }
  if (!friend && !ravens.wed.includes(h)) {
    const rivals = Object.fromEntries([0, 1, 2, 3].filter(k => k !== side && foes(h, k)).map(k => [k, RAVENS.jealous]));
    pool.push({ kind: 'marriage', title: titled('A marriage', 'Шлюб'), cost: { gold: upTo5(byDay(RAVENS.dowry)) }, odds: odds(45 + r * 0.25), yes: { ...push(RAVENS.wedding, rivals), wed: true }, no: push(RAVENS.jilted) });
  }
  if (!friend) {
    const chance = THREE.MathUtils.clamp(odds(10 + 40 * armySize() / Math.max(1, columnOf(h))), 5, 85);
    pool.push(anger(h) ? { kind: 'threat', title: titled('A threat: keep your armies home', 'Погроза: тримайте військо вдома'), odds: chance, yes: { halt: RAVENS.halt }, no: { ...push(RAVENS.insult), strike: true } }
      : { kind: 'toll', title: titled('A threat: pay for my road', 'Погроза: платіть за мою дорогу'), odds: chance, yes: { gold: spare('gold', RAVENS.toll) }, no: push(RAVENS.insult) });
  }
  // At peace it still wants its rival bled, as long as that rival has armies in the field to kill.
  const prey = [0, 1, 2, 3].filter(k => k !== side && !friendly(k) && (foes(h, k) || (HOUSES[h].rival === k && targetOf(k) !== null))).sort((a, b) => (houses[h].marches === b) - (houses[h].marches === a))[0];
  if (prey !== undefined && !taskFor(h) && (lastWar || time + RAVENS.favourTime <= RULES.storyLength)) {      // and only while the war lasts long enough to finish it
    const need = Math.max(4, Math.round(columnOf(prey) * byDay(anger(prey) ? RAVENS.hunted : RAVENS.spared)));
    pool.push({ kind: 'favour', title: titled(`A favour: kill ${need}k of ${HOUSES[prey].name}`, `Послуга: вбити ${need}k воїнів, яких шле ${nm(prey)}`), odds: 100, yes: { task: { house: h, foe: prey, need, reward: friend ? { gold: upTo5(byDay(RAVENS.favourPays)) } : push(Math.round(byDay(RAVENS.favourWins))), fail: push(Math.round(byDay(RAVENS.broken))) } }, no: {} });
  }
  if (friend) pool.push(
    { kind: 'gold', title: titled('Ask for gold', 'Попросити золота'), odds: odds(40 + r * 0.4), yes: { gold: spare('gold', RAVENS.lend) }, no: push(RAVENS.begging) },
    { kind: 'grain', title: titled('Ask for grain', 'Попросити зерна'), odds: odds(50 + r * 0.4), yes: { food: spare('food', RAVENS.feast) }, no: push(RAVENS.begging) },
    { kind: 'help', title: titled('Ask for an army, now', 'Попросити війська, негайно'), odds: odds(50 + r * 0.4), yes: { strike: true }, no: push(RAVENS.begging) });
  for (const o of pool) o.cost ??= {};
  if (targetOf(h) === null) pool = pool.filter(o => o.kind !== 'help' && o.kind !== 'threat');      // no war, no armies to send or keep home
  const three = [];
  while (pool.length && three.length < 3) three.push(pool.splice(Math.floor(random() * pool.length), 1)[0]);
  const payable = o => canPay(o.cost);                         // never three offers you cannot pay for
  if (!three.some(payable) && pool.some(payable)) three[2] = pool.find(payable);
  if (h === side) for (const o of three) o.no.push &&= [0, 0, 0, 0];   // the house you swore to forgives a question
  return three;
}
// The same numbers in words, for the offers and the answers.
function effectWords(e, h) {
  const words = (e.push ?? []).map((v, k) => v ? `${k === h ? T('relation', 'ставлення') : nm(k)} ${v > 0 ? '+' : '−'}${Math.abs(v)}` : '').filter(Boolean);
  if (e.gold) words.push(T(`+${e.gold} gold`, `+${e.gold} золота`));
  if (e.food) words.push(T(`+${e.food} food`, `+${e.food} їжі`));
  if (e.halt) words.push(T(`it sends no army for ${realTime(e.halt)}`, `не шле війська ${realTime(e.halt)}`));
  if (e.strike) words.push(T('its next army leaves at once', 'наступне військо вирушає негайно'));
  if (e.task) words.push(T(`done within ${realTime(RAVENS.favourTime)}: ${effectWords(e.task.reward, h)}, if not: ${effectWords(e.task.fail, h) || 'nothing happens'}`, `виконати за ${realTime(RAVENS.favourTime)}: ${effectWords(e.task.reward, h)}, інакше: ${effectWords(e.task.fail, h) || 'нічого не станеться'}`));
  return words.join(', ');
}
const priceWords = o => T(`Costs ${costWords(o.cost)}`, `Ціна: ${costWords(o.cost)}`);

// Makes effects real, and returns what changed as lines for a card. Good will from a raven reaches even a bitter house.
function applyEffects(e, h) {
  const was = standing(), push = (e.push ?? [0, 0, 0, 0]).map((v, k) => k === side ? 0 : v), lines = [];
  push.forEach((v, k) => {
    if (v > 0) { houses[k].bitter = 0; houses[k].grudge = Math.max(0, (houses[k].grudge ?? 0) - v); }
    if (v) shift(k, v);
  });
  if (e.gold || e.food) stockUp(h, { gold: e.gold, food: e.food }, -1);
  if (e.gold) { gold += e.gold; lines.push(['good', T(`+${e.gold} gold`, `+${e.gold} золота`)]); }
  if (e.food) { gain({ food: e.food }); lines.push(['good', T(`+${e.food} food`, `+${e.food} їжі`)]); }
  if (e.halt) { houses[h].timer = Math.max(houses[h].timer, e.halt); houses[h].halt = time + e.halt; lines.push(['good', T(`${HOUSES[h].name} sends no army for ${realTime(e.halt)}`, `${nm(h)} не шле війська ${realTime(e.halt)}`)]); }
  if (e.strike) { houses[h].timer = 0; houses[h].halt = 0; lines.push([friendly(h) || h === side ? 'good' : 'bad', T(`An army leaves ${HOUSES[h].name} at once`, `З дому ${nm(h)} негайно вирушає військо`)]); }
  if (e.wed) ravens.wed.push(h);
  if (e.task) { ravens.tasks.push({ ...e.task, done: 0, until: time + RAVENS.favourTime }); lines.push(['plain', T(`Kill ${e.task.need}k soldiers of ${HOUSES[e.task.foe].name} within ${realTime(RAVENS.favourTime)}`, `Убий ${e.task.need}k воїнів дому ${nm(e.task.foe)} за ${realTime(RAVENS.favourTime)}`)], ['good', T(`Then: ${effectWords(e.task.reward, h)}`, `Тоді: ${effectWords(e.task.reward, h)}`)]); }
  return [...lines, ...changes(was, push)];
}

function ravenArrives(h) {
  const who = rulerOf(h), offers = offersFor(h);
  openCard({ kind: 'offers', house: h, head: T(`Your raven reaches ${HOUSES[h].name}`, `Твій крук долетів: ${nm(h)}`), body: T(`${who} breaks the seal. What does your letter say?`, `${who} ламає печатку. Що написано у твоєму листі?`), picture: ['raven', h], offers, lines: [] });
  note(() => `raven at ${HOUSES[h].name}: ${offers.map(o => `${enOf(o.title)} ${o.odds}%`).join(' | ')}`);
  sound(740, 0.12, 'sawtooth', 520, 0.05);
}
function chooseOffer(i) {
  const offer = card?.offers?.[i], h = card?.house;
  if (!offer || cardAge < CARD_GUARD) return;
  if (!canPay(offer.cost)) { sound(140, 0.12, 'square', 100, 0.05); return; }
  pay(offer.cost); stockUp(h, offer.cost);
  const won = random() * 100 < offer.odds, [head, body, scene] = ANSWERS[offer.kind][won ? 'yes' : 'no'], effects = won ? offer.yes : offer.no;
  const fill = text => bend(text, isWoman(h)).replaceAll('{who}', rulerOf(h)).replaceAll('{house}', nm(h)).replaceAll('{foe}', effects.task ? nm(effects.task.foe) : '');
  const lines = applyEffects(effects, h);
  if (Object.keys(offer.cost).length) lines.push(['plain', T(`You gave ${costWords(offer.cost)}`, `Від тебе: ${costWords(offer.cost)}`)]);
  if (!lines.length) lines.push(['plain', T('Nothing changed', 'Нічого не змінилося')]);
  note(() => `${enOf(offer.title)} to ${HOUSES[h].name} (${offer.odds}%): ${won ? 'yes' : 'no'}${effectWords(effects, h) ? ', ' + effectWords(effects, h) : ''}`);
  openCard({ kind: 'answer', head, body: fill(body), picture: [scene[0], ...(scene[0] === 'wedding' ? [] : [h])], lines });
  if (won) { sound(523, 0.18, 'triangle', 523, 0.1); sound(784, 0.35, 'triangle', 784, 0.08); } else sound(220, 0.4, 'triangle', 150, 0.12);
}
function sayNothing() {
  if (cardAge < CARD_GUARD) return;
  note(() => `said nothing to ${HOUSES[card.house].name}`);
  card = null; drawCard(); sound(330, 0.1, 'triangle', 280, 0.06);
}

function countForTasks(house, lost) { for (const t of ravens.tasks) if (t.foe === house) t.done += lost; }
function updateRavens(dt) {
  if (ravens.ready < RAVENS.most && (ravens.timer -= dt) <= 0) { ravens.ready++; ravens.timer = RAVENS.every; popAt(HALL.x, 2.5, HALL.z, T('A new raven', 'Новий крук'), PALETTE.cyan); }
  ravens.tasks = ravens.tasks.filter(t => {
    const { name } = HOUSES[t.house], foe = HOUSES[t.foe].name;
    if (houses[t.house].might <= 0 || (houses[t.foe].might <= 0 && t.done < t.need)) {
      note(() => `favour for ${name} is off`); announce('news', T('The favour is off', 'Послуга вже не потрібна'), T(`${houses[t.foe].might <= 0 ? foe : name} has fallen.`, `${nm(houses[t.foe].might <= 0 ? t.foe : t.house)} упав.`), 6);
      return false;
    }
    if (t.done < t.need && time < t.until) return true;
    const won = t.done >= t.need, head = won ? T('Favour done', 'Послугу виконано') : T('Favour broken', 'Послугу не виконано');
    applyEffects(won ? t.reward : t.fail, t.house);
    note(() => `favour for ${name} ${won ? 'done' : `broken at ${t.done}k of ${t.need}k`}`);
    announce('news', head, T(`${rulerOf(t.house)} of ${name} ${won ? 'keeps the promise' : 'expected more of you'}: ${effectWords(won ? t.reward : t.fail, t.house) || 'nothing happens'}.`, `${nm(t.house)}, ${rulerOf(t.house)} ${bend(won ? '{дотримав|дотримала} слова' : '{чекав|чекала} від тебе більшого', isWoman(t.house))}: ${effectWords(won ? t.reward : t.fail, t.house) || 'нічого не сталося'}.`), 7);
    if (won) sound(523, 0.3, 'triangle', 784, 0.12); else sound(220, 0.4, 'triangle', 150, 0.12);
    return false;
  });
  for (const r of ravens.out) r.left -= dt;
  const lost = ravens.out.filter(r => houses[r.house].might <= 0);
  if (lost.length) {
    ravens.out = ravens.out.filter(r => !lost.includes(r)); ravens.ready += lost.length;
    announce('news', T('The raven turned back', 'Крук повернувся'), T(`There is nobody left in ${HOUSES[lost[0].house].name} to read your letter.`, `${nm(lost[0].house)} упав, читати твого листа нікому.`), 6);
  }
  const there = !card && ravens.out.find(r => r.left <= 0);         // one card at a time: a raven waits for the news
  if (there) { ravens.out = ravens.out.filter(r => r !== there); ravenArrives(there.house); }
}
