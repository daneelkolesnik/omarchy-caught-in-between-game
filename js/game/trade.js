'use strict';

// ---- Trade with the houses -----------------------------------------------------------------
// A deal sends a cart from whoever sells to whoever buys. The goods or the gold you give are set aside at once, and both sides get
// their share when the cart arrives. Nobody can attack a cart and it bumps into no one. What a house pays with and what
// it sells comes out of its stores, so a castle that has been robbed can do neither.
// carts: { house, buy, what, n, gold, s }, `s` is how far it has come. stalls: per house and good, lots you bought (above zero) or sold (below).
let carts = [], stalls = [{}, {}, {}, {}];
const CART_WAYS = CASTLES.map((_, h) => {
  const points = [...ARMS[h]].reverse().concat({ x: HALL.x + 0.6, z: HALL.z + 2.1 });
  let s = 0;
  return points.map((p, i) => ({ x: p.x, z: p.z, s: i ? s += dist(points[i - 1], p) : 0 }));
});
const cartWay = h => CART_WAYS[h].at(-1).s, cartTime = h => cartWay(h) / RULES.cartSpeed;
function cartAt({ house, buy, s }) {
  const way = CART_WAYS[house], at = THREE.MathUtils.clamp(buy ? s : cartWay(house) - s, 0, cartWay(house));
  const i = Math.max(1, way.findIndex(p => p.s >= at)), p = way[i - 1], q = way[i], k = (at - p.s) / (q.s - p.s || 1), d = buy ? 1 : -1;
  return { x: p.x + (q.x - p.x) * k, z: p.z + (q.z - p.z) * k, turn: Math.atan2((q.x - p.x) * d, (q.z - p.z) * d) };
}
// Hunger makes food dear everywhere.
const famine = what => what === 'food' && blight < 1 ? RULES.famine : 1;

// Why a house does not trade with you, or null.
const tradeBlock = h => houses[h].might <= 0 ? T('Nobody to trade with', 'Немає з ким торгувати') : anger(h) > 0 ? T('Not with an enemy', 'Не з ворогом') : null;
function dealsWith(h) {
  const { sells, buys } = HOUSES[h], { lot, worth, friend, neutral, dearer, cheaper } = RULES.trade, [ask, give] = friendly(h) ? friend : neutral;
  const deal = (buy, what, part) => {
    const n = stalls[h][what] ?? 0, press = buy ? 1 + dearer * Math.max(0, n) : Math.max(0.4, 1 - cheaper * Math.max(0, -n));
    const price = Math.max(1, Math.round(worth[what] * famine(what) * part * (buy ? ask : give) * press));
    const why = buy ? (houses[h].stock[what] < lot ? T(`it has only ${Math.floor(houses[h].stock[what])}`, `там лише ${Math.floor(houses[h].stock[what])}`) : gold < price ? T(`you have ${Math.floor(gold)} gold`, `у тебе ${Math.floor(gold)} золота`) : null) : stockOf(what) < lot ? T(`you have ${Math.floor(stockOf(what))}`, `у тебе ${Math.floor(stockOf(what))}`) : houses[h].stock.gold < price ? T(`it has only ${Math.floor(houses[h].stock.gold)} gold`, `там лише ${Math.floor(houses[h].stock.gold)} золота`) : null;
    return { buy, what, n: lot, gold: price, why };
  };
  return [...Object.entries(sells).map(([what, part]) => deal(true, what, part)), ...Object.entries(buys).map(([what, part]) => deal(false, what, part))];
}
function strikeDeal(h, i) {
  const deal = tradeBlock(h) ? null : dealsWith(h)[i];
  if (!deal || deal.why) { sound(140, 0.12, 'square', 100, 0.05); return false; }
  const { buy, what, n, gold: price } = deal, { name } = HOUSES[h];
  if (buy) { gold -= price; stockUp(h, { [what]: n }, -1); } else { gain({ [what]: n }, -1); stockUp(h, { gold: price }, -1); }
  stalls[h][what] = (stalls[h][what] ?? 0) + (buy ? 1 : -1);
  const behind = Math.min(0, ...carts.filter(c => c.house === h && c.buy === buy).map(c => c.s - 2.2));      // carts that leave together drive one behind the other
  carts.push({ house: h, buy, what, n, gold: price, s: behind });
  note(() => buy ? `ordered ${n} ${what} from ${name} for ${price} gold` : `sent ${n} ${what} to ${name} for ${price} gold`);
  sound(440, 0.08, 'triangle', 660, 0.07); noise(0.12, 0.1, 700);
  return true;
}
function updateCarts(dt) {
  for (const stall of stalls) for (const what in stall) stall[what] = Math.sign(stall[what]) * Math.max(0, Math.abs(stall[what]) - dt / RULES.trade.calmsIn);
  for (const c of carts) if ((c.s += RULES.cartSpeed * dt) >= cartWay(c.house)) {
    c.done = true;
    if (c.buy) gain({ [c.what]: c.n }); else gold += c.gold;
    if (houses[c.house].might > 0) stockUp(c.house, c.buy ? { gold: c.gold } : { [c.what]: c.n });
    popAt(HALL.x, 2.6, HALL.z, c.buy ? T(`+${c.n} ${c.what}`, `+${c.n} ${goodsWord(c.what)}`) : T(`+${c.gold} gold`, `+${c.gold} золота`), PALETTE.yellow); sound(700, 0.07, 'triangle', 950, 0.06);
  }
  if (carts.some(c => c.done)) carts = carts.filter(c => !c.done);
}

// The card of a house's market. Time stands still, and it stays open so you can strike several deals.
function openTrade(h) {
  const why = tradeBlock(h);
  if (why) { popAt(HALL.x, 2.5, HALL.z, why, PALETTE.red); sound(140, 0.12, 'square', 100, 0.05); return; }
  openCard({ kind: 'trade', house: h, turn: 0, head: T(`Trade with ${HOUSES[h].name}`, `Торгівля: ${nm(h)}`), body: HOUSES[h].market, picture: ['cart', h], lines: [] });
  sound(620, 0.08, 'triangle', 740, 0.06);
}
function chooseDeal(i) { if (card?.kind === 'trade' && strikeDeal(card.house, i)) card.turn++; }
