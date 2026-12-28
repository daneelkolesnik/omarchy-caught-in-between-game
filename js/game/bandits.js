'use strict';

// ---- Bandits in your woods -----------------------------------------------------------------
// Camps settle in the glades around your land (GLADES) and grow while nobody comes. From there they rob carts on the road and plunder
// what you own outside the wall. They destroy nothing, never enter the town, and leave the houses alone. You burn a camp down with a
// barracks flag on it and get back whatever lies there, or pay them to leave, and then they take it with them.
// camps: { id, glade, x, z, hp, men (thousands inside), loot, grow, next, rob, blame }. Their soldiers are units of the house BANDITS with a
// `camp` and a `job`: 'guard', 'home', { works: id of a building } or { ambush: point }. `bag` is what they carry.
let camps = [], banditry;
const newBanditry = (from = 0) => ({ next: from + amid(RULES.bandits.first), paid: 0, met: false, trader: RULES.bandits.traders });
const amid = ([a, b]) => a + random() * (b - a);
const campOf = u => camps.find(c => c.id === u.camp);
const campAt = p => camps.find(c => dist(c, p) < 2.3) ?? null;
const bandsOf = c => units.filter(u => u.house === BANDITS && u.camp === c.id && !u.dead);
const campSize = c => c.men + bandsOf(c).reduce((n, u) => n + u.troops, 0);
const campLevel = c => { const n = campSize(c); return n >= 10 ? 2 : n >= 6 ? 1 : 0; };
const campCap = () => Math.round(byDay(RULES.bandits.most));
const WOODS = [['south western', 'південно-західному'], ['north eastern', 'північно-східному'], ['south eastern', 'південно-східному'], ['north western', 'північно-західному']];
const woodsOf = c => T(...WOODS[zoneOf(c)]);
const lootWords = c => costWords(c.loot);
const buyOff = c => Math.round((RULES.bandits.price + RULES.bandits.perMan * campSize(c)) * RULES.bandits.dearer ** banditry.paid / 5) * 5;
// What bandits like: works and farms outside the wall, in the part of your land they can reach.
const WANTED = { farm: 'food', lumber: 'wood', quarry: 'stone', mine: 'gold' };
const preyOf = c => buildings.filter(b => WANTED[b.type.id] && b.ready <= 0 && !inWalls(b) && zoneOf(b) === zoneOf(c));

function updateBandits(dt) {
  if (lastWar) { for (const c of camps) leaveCamp(c); return; }
  const { bandits } = RULES;
  const allowed = time < bandits.second ? 1 : time < bandits.third ? 2 : 3;
  if (time >= banditry.next && !card) { banditry.next = time + amid(bandits.every); if (camps.length < allowed) settle(); }
  for (const c of camps) runCamp(c, dt);
  blameYou();
}
function settle() {
  const free = GLADES.map((g, i) => ({ ...g, i })).filter(g => !camps.some(c => zoneOf(c) === zoneOf(g)) && !units.some(u => u.house === YOU && dist(u, g) < 6));
  if (!free.length) return;
  // Twice as likely where there is something to take.
  const rich = free.filter(g => preyOf(g).length), some = rich.length && random() < 0.67 ? rich : free, g = some[Math.floor(random() * some.length)];
  const c = { id: 'camp' + _nextId++, type: CAMP_TYPE, glade: g.i, x: g.x, z: g.z, hp: CAMP_TYPE.hp, max: CAMP_TYPE.hp, size: 1.5, level: 0, ready: 0, calm: 99, men: Math.round(byDay(RULES.bandits.start)), loot: {}, grow: RULES.bandits.grows, next: amid(RULES.bandits.quiet), rob: 0, blame: null };
  camps.push(c);
  const body = both(() => T(`Smoke rises over the ${woodsOf(c)} woods: about ${c.men}k bandits have settled there.`, `Над лісом на ${woodsOf(c)} краю здіймається дим: там отаборилося близько ${c.men}k розбійників.`));
  record('news', 'tent', both(() => T('Bandits in the woods', 'Розбійники в лісі')), body, [], { picture: ['bandits'] });
  note(() => `bandits settle in the ${woodsOf(c)} woods, ${c.men}k`);
  sound(170, 0.5, 'triangle', 130, 0.14);
  if (banditry.met) return announce('news', T('Bandits in the woods', 'Розбійники в лісі'), said(body), 7);
  banditry.met = true;
  openCard({ kind: 'news', head: both(() => T('Bandits in the woods', 'Розбійники в лісі')), picture: ['bandits'], lines: both(() => [
    ['bad', T('They rob carts on that road, and plunder your farms and works outside the wall', 'Вони грабують вози на тій дорозі, а також твої ферми та промисли за муром')], ['bad', T('The longer you leave them, the more they become', 'Що довше їх не чіпати, то більше їх стає')],
    ['good', T('Put a barracks flag on the camp to burn it down. Everything they stole comes back to you', 'Постав прапор казарм на табір, щоб його спалити. Усе вкрадене повернеться до тебе')], ['plain', T('Or click the camp and pay them to leave. They get dearer every time, and keep what they stole', 'Або клацни по табору й заплати, щоб вони пішли. Щоразу це дорожче, а вкрадене вони заберуть із собою')],
  ]), body: both(() => said(body) + ' ' + T('Deserters, mostly. An army feeds nobody once it has lost.', 'Здебільшого це дезертири. Розбите військо нікого не годує.')) });
}

function runCamp(c, dt) {
  const { bandits } = RULES;
  c.calm += dt; c.shaken = Math.max(0, (c.shaken ?? 0) - dt); c.level = campLevel(c);
  if (c.calm > 10) c.hp = Math.min(c.max, c.hp + c.max * 0.03 * dt);
  const attacked = units.some(u => u.house === YOU && !u.dead && dist(u, c) < 5.5 && !apart(u, c));
  if (attacked) {                                       // everyone inside comes out to fight
    if (c.men > 0) { band(c, c.men, 'guard'); c.men = 0; }
    return;
  }
  if ((c.grow -= dt) <= 0) { c.grow = bandits.grows; if (campSize(c) < campCap()) c.men++; }
  const out = bandsOf(c).length;
  // A cart they can still catch on the road near them. They make up their minds about each cart once.
  if (c.men >= 2 && !out && time >= c.rob) for (const cart of carts) {
    if (cart.house !== zoneOf(c) || cart.s < 0 || cart.eyed === c.id) continue;
    const road = ambushOf(c), way = CART_WAYS[cart.house], at = way.find(p => dist(p, road) < 0.6)?.s ?? 0, ahead = cart.buy ? at - cart.s : cart.s < cartWay(cart.house) - at ? cartWay(cart.house) - at - cart.s : -1;
    if (ahead / RULES.cartSpeed < dist(c, road) / RULES.soldierSpeed) continue;
    cart.eyed = c.id;
    if (random() < bandits.robs) { c.rob = time + 25; band(c, Math.max(2, Math.ceil(c.men * bandits.share)), { ambush: road, until: time + ahead / RULES.cartSpeed + 4 }); return; }
  }
  if ((c.next -= dt) > 0 || out || c.men < 2) return;
  c.next = amid(bandits.quiet);
  const prey = preyOf(c).map(b => ({ b, d: dist(b, c) + random() * 7 })).sort((a, b) => a.d - b.d)[0];
  if (prey) band(c, Math.max(2, Math.ceil(c.men * bandits.share)), { works: prey.b.id });
}
// The nearest point of the road that lies outside your land.
const ambushOf = c => { const h = zoneOf(c), p = ARMS[h].filter(p => !inLand(p.x, p.z)).sort((a, b) => dist(a, c) - dist(b, c))[0]; return { x: p.x, z: p.z }; };
function band(c, troops, job) {
  const a = Math.atan2(-c.x, -c.z), u = addUnit(BANDITS, c.x + Math.sin(a) * 1.3, c.z + Math.cos(a) * 1.3, 1, troops);
  Object.assign(u, { camp: c.id, job, bag: null, busy: 0 });
  if (job !== 'guard') c.men -= troops;
  return u;
}
// What a band does when it has nobody to fight. Called from updateUnits().
function roam(u, dt) {
  const c = campOf(u), { job } = u;
  if (!c) { u.dead = true; burst(u.x, 0.5, u.z, BANDIT_COLOR, 5, 2); return; }        // no camp to go back to: they run
  if (job.works) {
    const b = buildings.find(b => b.id === job.works);
    if (!b || b.ready > 0) { u.job = 'home'; return; }
    if (!walk(u, b.x, b.z, dt, 1.15)) return;
    u.turn = Math.atan2(b.x - u.x, b.z - u.z);
    if ((u.busy += dt) >= RULES.bandits.takes) plunder(u, b);
    return;
  }
  if (job.ambush) {
    const cart = carts.find(k => k.s >= 0 && dist(cartAt(k), u) < 1.5);
    if (cart) return robCart(u, cart, c);
    if (time > job.until) u.job = 'home'; else walk(u, job.ambush.x, job.ambush.z, dt, 0.3);
    return;
  }
  if (!walk(u, c.x, c.z, dt, 1.3) || units.some(v => v.house === YOU && !v.dead && dist(v, c) < 6.5)) return;
  c.men += u.troops; u.dead = true;
  if (u.bag) c.loot = sumOf(c.loot, u.bag);
}
function plunder(u, b) {
  const what = WANTED[b.type.id], n = Math.min(Math.floor(stockOf(what)), RULES.bandits.carries * u.troops);
  u.job = 'home'; b.ready = b.readyFrom = RULES.bandits.idle;       // the people there run, and need a while to start again
  if (n > 0) { gain({ [what]: n }, -1); u.bag = { [what]: n }; }
  popAt(b.x, 2, b.z, n > 0 ? T(`−${n} ${what}`, `−${n} ${goodsWord(what)}`) : T('Plundered', 'Пограбовано'), PALETTE.red); burst(b.x, 0.6, b.z, COLORS.roadHex, 12, 3); noise(0.3, 0.2, 500); sound(196, 0.3, 'sawtooth', 120, 0.07);
  note(() => `bandits plunder ${label(b)}${n > 0 ? `, ${n} ${what}` : ''}`);
  announce('news', T('Bandits plunder your land', 'Розбійники грабують твою землю'), T(`${b.type.name}: ${n > 0 ? `they carry off ${n} ${what}, and ` : ''}work stands still for ${realTime(RULES.bandits.idle)}. Whoever stops them on the way back gets it all.`, `${b.type.shown}: ${n > 0 ? `вони несуть ${n} ${goodsWord(what)}, а ` : ''}робота стоїть ${realTime(RULES.bandits.idle)}. Перехопи їх дорогою назад, і все повернеться.`), 6);
}
function robCart(u, cart, c) {
  carts = carts.filter(k => k !== cart);
  if (cart.buy && houses[cart.house].might > 0) stockUp(cart.house, { gold: cart.gold });      // its owner was paid long ago
  const load = { [cart.what]: cart.n }, at = cartAt(cart);
  u.bag = sumOf(u.bag ?? {}, load); u.job = 'home';
  popAt(at.x, 2, at.z, T(`−${cart.n} ${cart.what}`, `−${cart.n} ${goodsWord(cart.what)}`), PALETTE.red); burst(at.x, 0.7, at.z, COLORS.roadHex, 16, 3); noise(0.3, 0.2, 600); sound(196, 0.3, 'sawtooth', 120, 0.08);
  note(() => `bandits rob a cart, ${cart.n} ${cart.what}`);
  announce('news', T('A cart was robbed', 'Пограбували віз'), T(`Bandits from the ${woodsOf(c)} woods took ${cart.n} ${cart.what}. It lies in their camp now.`, `Розбійники забрали ${cart.n} ${goodsWord(cart.what)}. Тепер усе це лежить у їхньому таборі.`), 7);
}
// What fallen bandits carried is yours again.
function dropBag(u) { if (!u.bag) return; gain(u.bag); popGoods(u, u.bag); const { bag } = u; note(() => `took back ${costWords(bag)} from bandits`); u.bag = null; }

function leaveCamp(c) {
  for (const u of bandsOf(c)) { u.dead = true; burst(u.x, 0.5, u.z, BANDIT_COLOR, 5, 2); }
  camps = camps.filter(o => o !== c);
  if (selected === c) selected = null;
  for (const b of allBarracks()) if (b.camp === c.id) { b.camp = null; b.home = b.before ?? b.home; b.before = null; placeFlag(b); b.wave = 1; }       // its flag goes back where it stood
}
// Your soldiers burned it down. Called from destroy().
function burnCamp(c) {
  const { level, blame } = c, loot = { ...c.loot }, back = blame && stands(blame.house) ? blame.goods : null;
  if (blame) for (const r in blame.goods) loot[r] = Math.max(0, (loot[r] ?? 0) - blame.goods[r]);
  const hoard = sumOf(loot, RULES.bandits.hoard[level]), away = bandsOf(c);
  leaveCamp(c);
  gain(hoard); popGoods(c, hoard); score += 150 * (level + 1);
  banditry.next = Math.max(banditry.next, time + RULES.bandits.peace);
  for (let i = 0; i < 3; i++) burst(c.x + (random() - 0.5) * 2, 0.8, c.z + (random() - 0.5) * 2, i ? PALETTE.orange : COLORS.roadHex, 16, 4);
  noise(0.5, 0.3, 500); sound(392, 0.2, 'triangle', 784, 0.12); shake = Math.max(shake, 0.2);
  for (const u of away) if (u.bag) dropBag(u);
  const got = both(() => T(`In the ashes: ${costWords(hoard)}.`, `На попелищі: ${costWords(hoard)}.`));
  note(() => `burned down a bandit camp: ${costWords(hoard)}`);
  if (!back) { record('news', 'tent', both(() => T('The camp burns', 'Табір горить')), got, [], { picture: ['razed'] }); return announce('news', T('The camp burns', 'Табір горить'), said(got), 6); }
  const h = blame.house, was = standing(), push = [0, 0, 0, 0]; push[h] = RULES.bandits.thanks;
  stockUp(h, back); shift(h, push[h]);
  const lines = both(() => [['good', said(got)], ['good', T(`${HOUSES[h].name} gets ${costWords(back)} back, and will remember it: +${push[h]}`, `${nm(h)} отримує назад ${costWords(back)} і цього не забуде: +${push[h]}`)], ...changes(was, push)]);
  record('news', 'tent', both(() => T('The goods are found', 'Товар знайшовся')), got, lines, { picture: ['razed'] });
  note(() => `returned the goods of ${HOUSES[h].name}, +${push[h]}`);
  announce('news', T('The goods are found', 'Товар знайшовся'), T(`${said(got)} ${HOUSES[h].name} gets its goods back and will remember it.`, `${said(got)} ${nm(h)} отримує свій товар назад і цього не забуде.`), 8);
}
function payOff(c) {
  const price = buyOff(c);
  if (gold < price) return refuse(c, notEnough({ gold: price }));
  gold -= price; banditry.paid++; banditry.next = Math.max(banditry.next, time + RULES.bandits.paidPeace);
  note(() => `paid bandits ${price} gold to leave, they keep ${lootWords(c)}`);
  const { blame } = c;
  sound(520, 0.12, 'triangle', 390, 0.1);
  leaveCamp(c);
  announce('news', T('The bandits leave', 'Розбійники йдуть'), T(`They count your ${price} gold twice, and by evening the glade is empty.`, `Вони двічі перераховують твої ${price} золота, і надвечір галявина порожня.`), 6);
  if (blame) lateTrader(blame);
}
// The closest barracks that is not busy with another camp takes its flag there.
function sendToCamp(c) {
  const b = allBarracks().filter(b => b.ready <= 0 && b.camp !== c.id).sort((a, b) => Boolean(a.camp) + (a.target !== null) - Boolean(b.camp) - (b.target !== null) || soldiersOf(b) - soldiersOf(a))[0];
  if (!b) return refuse(c, allBarracks().length ? T('They are on their way', 'Вони вже в дорозі') : T('You have no barracks', 'У тебе немає казарм'));
  setFlag(b, { x: c.x, z: c.z, camp: c.id });
}

// ---- Traders robbed in your woods -------------------------------------------------------------
// A house at peace with you loses a caravan to a camp, and gives you some time to bring the goods back. Otherwise it is war.
function blameYou() {
  const { bandits } = RULES;
  for (const c of camps) if (c.blame) {
    if (!stands(c.blame.house) || anger(c.blame.house) > 0) c.blame = null;
    else if (time >= c.blame.until && !card) { const { blame } = c; c.blame = null; lateTrader(blame); }
  }
  if (time < banditry.trader || card || !camps.length || atTruce() || time > RULES.storyLength - bandits.patience - 20 || (rumour && rumour.at - time < 12)) return;
  banditry.trader = time + 15;                         // nobody fits: look again soon
  const some = [0, 1, 2, 3].filter(h => h !== side && stands(h) && anger(h) === 0 && !bitter(h));
  if (!some.length || camps.some(c => c.blame)) return;
  const h = some.find(h => camps.some(c => zoneOf(c) === h)) ?? some[Math.floor(random() * some.length)], c = camps.find(c => zoneOf(c) === h) ?? camps[0];
  const goods = withinStock(h, { [Object.keys(HOUSES[h].sells)[0]]: 40, gold: 40 });
  if (!Object.keys(goods).length) return;
  banditry.trader = time + bandits.tradersEvery;
  stockUp(h, goods, -1); c.loot = sumOf(c.loot, goods); c.blame = { house: h, until: time + bandits.patience, goods };
  const head = both(() => T(`Traders of ${HOUSES[h].name} robbed`, `Пограбовано купців: ${nm(h)}`)), body = both(() => T(`A caravan of ${HOUSES[h].name} never came out of the ${woodsOf(c)} woods. It happened on your road, so ${HOUSES[h].name} wants the goods from you.`, `Караван дому ${nm(h)} зайшов у ліс на ${woodsOf(c)} краю й не вийшов. Це сталося на твоїй дорозі, тож ${nm(h)} питає за товар із тебе.`));
  const lines = both(() => [['good', T(`Burn the camp within ${realTime(bandits.patience)}: ${costWords(goods)} go back, and ${HOUSES[h].name} thanks you, +${bandits.thanks}`, `Спали табір за ${realTime(bandits.patience)}: ${costWords(goods)} повернуться до власника, і ${nm(h)} подякує, +${bandits.thanks}`)], ['bad', T(`Otherwise ${HOUSES[h].name} turns hostile`, `Інакше ${nm(h)} стане ворожим`)], ['plain', T('Paying the bandits to leave does not help: they take the goods along', 'Відкупитися від розбійників не допоможе: товар вони заберуть із собою')]]);
  record('news', 'wheel', head, body, lines, { picture: ['cart', h] }); note(() => `traders of ${HOUSES[h].name} robbed, ${costWords(goods)}`);
  openCard({ kind: 'news', head, body, picture: ['cart', h], lines });
  sound(196, 0.5, 'triangle', 165, 0.15);
}
function lateTrader({ house: h, goods }) {
  if (!stands(h) || anger(h) > 0) return;
  const was = standing(), push = [0, 0, 0, 0], before = relation[h];
  shift(h, Math.min(-RULES.bandits.blame, RULES.firstBlood - before)); push[h] = Math.round(relation[h] - before);
  houses[h].bitter = time + RULES.grievance;
  const head = both(() => T(`${HOUSES[h].name} blames you`, `${nm(h)} звинувачує тебе`)), body = both(() => T(`The goods never came. In ${HOUSES[h].name} they say you and the bandits share the profit.`, `Товар так і не повернувся. ${nm(h)} певен: ти ділиш здобич із розбійниками.`)), lines = both(() => changes(was, push));
  record('news', 'wheel', head, body, lines, { picture: ['rider', h] }); note(() => `${HOUSES[h].name} blames you for ${costWords(goods)}, ${push[h]}`);
  openCard({ kind: 'news', head, body, picture: ['rider', h], lines });
  sound(196, 0.5, 'triangle', 147, 0.16);
}
