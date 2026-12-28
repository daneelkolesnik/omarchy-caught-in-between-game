'use strict';

// ---- Panels --------------------------------------------------------------------------------
const EMBLEMS = [
  '<path d="M10 30V17l5 5 5-9 5 9 5-5v13z"/>',
  '<path d="M6 32l9-16 5 8 4-5 10 13z"/><path d="M15 12h2v-3h2v3h2v-3h2v3h2v4H15z"/>',
  '<path d="M20 7l4 13 9 4-9 4-4 11-4-11-9-4 9-4z"/>',
  '<path d="M7 18q3.3-5 6.6 0t6.6 0 6.6 0 6.2 0v4q-3 5-6.2 0t-6.6 0-6.6 0-6.6 0zM7 28q3.3-5 6.6 0t6.6 0 6.6 0 6.2 0v3q-3 5-6.2 0t-6.6 0-6.6 0-6.6 0z"/>',
];
// Your own coat, a gate tower, is only needed where you stand alone in the last war.
const YOUR_EMBLEM = '<path d="M10 11h5v4h3v-4h4v4h3v-4h5v23h-7v-6a3 3 0 0 0-6 0v6h-7z"/>';
const arms = h => `<svg viewBox="0 0 40 47" aria-hidden="true"><path d="M3 3h34v22c0 10-8 16-17 20C11 41 3 35 3 25z" fill="${h === YOU ? 'var(--green)' : HOUSES[h].color}" stroke="var(--foreground)" stroke-width="1.6"/><g fill="var(--background)">${h === YOU ? YOUR_EMBLEM : EMBLEMS[h]}</g></svg>`;
const enemyNames = h => [...(lastWar?.theirs.includes(h) ? [T('you', 'тобою')] : []), ...warsOf(h).map(k => nm(k, 'i'))].join(', ');
const TICKS = [RULES.everythingAt, RULES.towersAt, RULES.hostileAt, RULES.friendlyAt].map((v, n) => `<i class="tick" style="left:${50 + v / 2}%;opacity:${n < 2 ? 0.45 : 1}"></i>`).join('') + '<i class="mid"></i>';
const ICONS = {
  tower: '<path d="M5 3h3v2h2.500V3h3v2H16V3h3v6h-2l1 12H6L7 9H5zM10.500 21h3v-4a1.500 1.500 0 0 0-3 0z"/>', archer: '<path d="M5 3c9 1 15 8 16 16l-2 .3C18 12 12 6 4.700 5zM4 20L16 8l-1-3 5-1-1 5-3-1L6 21z"/>', ballista: '<path d="M11 4h2v16h-2zM3 9q9-5 18 0l-1 2q-8-4-16 0zM9 6l3-4 3 4z"/>',
  mangonel: '<path d="M3 19h18v2H3zM6 18l5-6 6 6h-2.500L11 14.500 8.500 18zM10 12L18 5l1.300 1.400-8 7z"/><circle cx="19.500" cy="4.500" r="2.500"/>', tar: '<path d="M4 9h16l-2 9H6zM3 6h18v2H3zM7 19h3v2H7zM14 19h3v2h-3z"/>',
  beacon: '<path d="M12 2c4 4 4 6 3 9H9c-1-3-1-4 3-9zM7 12h10l-2 3v6H9v-6z"/>', farm: '<path d="M11 21V9h2v12zM12 2l2.500 4L12 9 9.500 6zM12 14c0-4 2-5 5-5 0 4-2 5-5 5zM12 14c0-4-2-5-5-5 0 4 2 5 5 5zM12 20c0-4 2-5 5-5 0 4-2 5-5 5zM12 20c0-4-2-5-5-5 0 4 2 5 5 5z"/>',
  lumber: '<path d="M3 15h13a3 3 0 0 1 0 6H3a3 3 0 0 1 0-6zM7 8h11a3 3 0 0 1 0 6H7zM14 2l5 1-2 5-3-1z"/>', quarry: '<path d="M2 20l3-8 5-2 3 4 1 6zM15 20l1-6 4-1 2 7zM9 8l2-5 6 1 1 6-4 2z"/>',
  mine: '<path d="M4 8c5-5 11-5 16 0-5-2-7-2-7-2v15h-2V6S9 6 4 8z"/>', barracks: '<path d="M5 3h2v18H5zM8 4h12l-3 4 3 4H8z"/>',
};
const GOODS_ICONS = {
  wood: '<path d="M2 6h9a2.500 2.500 0 0 1 0 5H2zM4 1h7a2 2 0 0 1 0 4H4z"/>', stone: '<path d="M1 11l1-6 4-3 5 2 1 7z"/>', food: '<path d="M6 13V5h1v8zM6.500 0l1.600 2.300-1.600 2-1.600-2zM7 7.500C7 5.200 8.300 4.300 10.500 4.300 10.500 6.600 9.300 7.500 7 7.500zM6 7.500C6 5.200 4.700 4.300 2.500 4.300 2.500 6.600 3.700 7.500 6 7.500zM7 11C7 8.700 8.300 7.800 10.500 7.800 10.500 10.100 9.300 11 7 11zM6 11C6 8.700 4.700 7.800 2.500 7.800 2.500 10.100 3.700 11 6 11z"/>', gold: '<circle cx="6.500" cy="6.500" r="5"/>',
};
const GOODS_COLORS = { wood: 'var(--wood)', stone: 'var(--foreground)', food: 'var(--green)', gold: 'var(--yellow)' };
const goodsIcon = r => `<svg class="good-icon" viewBox="0 0 13 13" style="fill:${GOODS_COLORS[r]}" role="img" aria-label="${goodsWord(r, false)}">${GOODS_ICONS[r]}</svg>`;
// A price as icons and numbers. What you cannot pay is marked, unless `plain`.
const priceTag = (cost, plain) => `<span class="price">${RESOURCES.filter(r => cost[r]).map(r => `<span class="${!plain && stockOf(r) < cost[r] ? 'short' : ''}">${goodsIcon(r)}${cost[r]}</span>`).join('') || T('free', 'задарма')}</span>`;
// An open eye, and one that is crossed out. The style sheet shows the one that fits.
const EYE = '<path fill-rule="evenodd" d="M12 5c5 0 8.500 3.500 10.500 7-2 3.500-5.500 7-10.500 7S3.500 15.500 1.500 12C3.500 8.500 7 5 12 5zm0 2.500a4.500 4.500 0 1 0 0 9 4.500 4.500 0 0 0 0-9zm0 2.300a2.200 2.200 0 1 1 0 4.400 2.200 2.200 0 0 1 0-4.400z"/>';
const eyeIcon = `<svg class="eye" viewBox="0 0 24 24" aria-hidden="true">${EYE}<path class="strike" d="M4.200 2.500l17.300 17.300-1.700 1.700L2.500 4.200z"/></svg>`;
let _houseEls;
function buildInterface() {
  document.documentElement.style.setProperty('--wood', '#' + mix(COLORS.wood, PALETTE.orange, 0.55).getHexString());
  $('flagkey').insertAdjacentHTML('beforeend', eyeIcon);
  for (const r of RESOURCES) $(r).previousElementSibling.innerHTML = goodsIcon(r);
  $('houses').innerHTML = HOUSES.map((h, i) => `<div class="house">${arms(i)}<div class="row"><b>${nm(i)}</b><span class="st"></span></div><div class="bar"><i class="ghost"></i><i class="fill"></i>${TICKS}</div><div class="war"><span></span></div><div class="ties">${HOUSES.map((o, k) => k === i ? '' : `<div class="tie" data-k="${k}">${arms(k)}<div class="row"><b>${nm(k)}</b><span></span></div><div class="bar"><i class="fill"></i><i class="mid"></i></div></div>`).join('')}</div></div>`).join('');
  _houseEls = [...$('houses').children].map(el => ({ st: el.querySelector('.st'), fill: el.querySelector('.fill'), ghost: el.querySelector('.ghost'), war: el.querySelector('.war span'), ties: [...el.querySelectorAll('.tie')].map(t => ({ k: Number(t.dataset.k), word: t.querySelector('.row span'), fill: t.querySelector('.fill') })) }));
  [...$('houses').children].forEach((el, h) => el.addEventListener('click', () => state === 'playing' && viewCastle(viewed === h ? null : h)));
  $('castle').querySelector('.bar').innerHTML = '<i class="fill"></i>' + TICKS;
  $('build').innerHTML = BUILDINGS.map((b, i) => `<button title="${b.about}"><span class="k">${(i + 1) % 10}</span><svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[b.id]}</svg>${b.shown}<div class="cost">${priceTag(b.cost[0])}</div></button>`).join('');
  [...$('build').children].forEach((el, i) => el.addEventListener('click', () => state === 'playing' && chooseBuild(i)));
  $('sides').innerHTML = HOUSES.map((h, i) => `<button>${arms(i)}<b>${nm(i)}</b><span>${h.card}</span></button>`).join('');
  [...$('sides').children].forEach((el, i) => el.addEventListener('click', () => { chooseSide(i); _unlockSound(); startRound(); }));
  for (const el of $('speed').children) el.addEventListener('click', () => setSpeed(Number(el.dataset.s)));
  $('card').addEventListener('click', e => {
    if (card?.kind === 'trade') { const deal = e.target.closest('[data-deal]'); if (deal) chooseDeal(Number(deal.dataset.deal)); else if (e.target.closest('#cardquiet')) closeCard(false); return; }
    if (card?.kind !== 'offers') return closeCard(Boolean(e.target.closest('#cardhold')));
    const offer = e.target.closest('[data-offer]');
    if (offer) chooseOffer(Number(offer.dataset.offer)); else if (e.target.closest('#cardquiet')) sayNothing();
  });
  $('tasks').addEventListener('click', e => { const row = e.target.closest('.task'), i = [...$('tasks').children].indexOf(row), camp = camps.find(c => c.id === row?.dataset.camp); if (camp && state === 'playing') viewCamp(camp); else if (i >= 0 && state === 'playing') viewCastle(ravens.tasks[i].house); });
  $('tradekey').addEventListener('click', () => { if (viewed !== null && state === 'playing' && !card) openTrade(viewed); });
  $('fighton').addEventListener('click', fightOn);
  $('ravenkey').addEventListener('click', () => { if (viewed !== null && state === 'playing') sendRaven(viewed); });
  $('logkey').addEventListener('click', () => { if (state === 'playing') openHistory(!logOpen); });
  buildHistory(); buildSettings();
  $('flagkey').addEventListener('click', toggleFlags);
  $('again').addEventListener('click', () => startRound()); $('other').addEventListener('click', () => show('title'));
  $('sel').lastElementChild.addEventListener('click', e => { const { do: what } = e.target.closest('button')?.dataset ?? {}; if (what) command(what); });
  chooseSide(side);
}

function barracksFacts(b, full) {
  const sum = raiding => units.reduce((n, u) => n + (belongs(u, b) && (u.raid !== null) === raiding ? u.troops : 0), 0);
  const [guards, raiders] = [sum(false), sum(true)], out = guards || raiders ? T('Out now: ', 'Зараз надворі: ') + [guards && T(`${guards}k on guard`, `${guards}k на варті`), raiders && T(`${raiders}k raiding`, `${raiders}k у нападі`)].filter(Boolean).join(', ') + '.' : T('Nobody is out now.', 'Зараз надворі нікого.');
  const goal = b.camp ? T('attack the bandit camp', 'нападати на табір розбійників') : b.target === null ? T('guard the flag', 'охороняти прапор') : T(`raid ${HOUSES[b.target].name}`, `в напад на ${nm(b.target, 'a')}`);
  const hungry = T(' Food is short, so nobody new is trained: build farms or buy food at the hall.', ' Їжі бракує, тож нових воїнів не навчають: будуй ферми або купи їжу в ратуші.'), room = soldiersOf(b) < stat(b, 'keeps');
  if (b.inside) return T(`Called back: everyone stays inside, ${b.held}k so far, until you move the flag or send them back to it.${guards ? ` ${guards}k are on their way.` : ''}${full && room ? hungry : ''}`, `Відкликано: усі лишаються всередині, поки що ${b.held}k, доки не перенесеш прапор або не відправиш їх назад до нього.${guards ? ` Ще ${guards}k у дорозі.` : ''}${full && room ? hungry : ''}`);
  return T(`Every new soldier leaves at once to ${goal}. ${out}${full && room ? hungry : ''}`, `Кожен новий воїн одразу вирушає ${goal}. ${out}${full && room ? hungry : ''}`);
}
// What a building does now and what the next level changes, as [name, value at that level].
const percent = n => Math.round(n * 100) + '%';
const FACTS = {
  tower: b => [[T('Rocks a second', 'Каменів за секунду'), perSecond(1 / stat(b, 'every')).toFixed(1)]],
  archer: b => [[T('Arrows a second', 'Стріл за секунду'), perSecond(1 / stat(b, 'every')).toFixed(1)]],
  ballista: b => [[T('Pierces, per army', 'Пробиває у війську'), stat(b, 'hits') + 'k']],
  mangonel: b => [[T('Damage to each 1k', 'Шкода кожній 1k'), stat(b, 'dmg').toFixed(1)]],
  tar: b => [[T('Burns, a second', 'Палить за секунду'), perSecond(stat(b, 'dmg')).toFixed(2)]],
  beacon: b => [[T('Towers shoot faster', 'Вежі швидші на'), '+' + percent(stat(b, 'boost') - 1)], [T('Healing', 'Зцілення'), percent(stat(b, 'heal'))]],
  farm: b => [[T('Food a minute', 'Їжі на хвилину'), perMinute(stat(b, 'food') * blight)]],
  mine: b => [[T('Gold a minute', 'Золота на хвилину'), perMinute(stat(b, 'brings'))]],
  lumber: b => [[T('Wood a minute', 'Дерева на хвилину'), perMinute(stat(b, 'brings'))]],
  quarry: b => [[T('Stone a minute', 'Каменю на хвилину'), perMinute(stat(b, 'brings'))]],
  hall: b => [[T('Food a minute', 'Їжі на хвилину'), perMinute(stat(b, 'food') * blight)], [T('Highest level in town', 'Найвищий рівень у місті'), ['I', 'II', 'III'][b.level]]],
  gate: b => [[T('Heals in peace, a minute', 'Загоює за хвилину миру'), perMinute(stat(b, 'hp') * stat(b, 'heals'))]],
  barracks: b => [[T('Soldiers at most', 'Найбільше воїнів'), stat(b, 'keeps') + 'k'], [T('Each 1k eats, a minute', '1k з’їдає за хвилину'), perMinute(RULES.eats)], [T('Trains 1k in', 'Навчає 1k за'), (stat(b, 'trains') / RULES.pace).toFixed(1) + T(' s', ' с')], [T('Soldier health', 'Здоров’я воїна'), percent(stat(b, 'skill'))], [T('Soldier damage', 'Сила удару'), percent(Math.sqrt(stat(b, 'skill')))]],
};
const factsAt = (b, level) => {
  const at = { type: b.type, level };
  return [...FACTS[b.type.id](at), ...(b.type.range ? [[T('Reach', 'Дальність'), stat(at, 'range').toFixed(1)]] : []), [T('Strength', 'Міцність'), Math.round(stat(at, 'hp'))]];
};
function factsTable(b) {
  const next = b.level < 2 && !b.broken && b.type !== TYPE.tower ? factsAt(b, b.level + 1) : [];
  return (next.length ? `<tr><td></td><td>${T('Now', 'Зараз')}</td><td class="next">${['II', 'III'][b.level]}</td></tr>` : '') + factsAt(b, b.level).map(([name, value], i) => `<tr><td>${name}</td><td>${value}</td>${next.length ? `<td class="next">${next[i][1]}</td>` : ''}</tr>`).join('');
}
// What two houses think of each other, as [word, colour].
function bondWord(h, k) {
  const v = houses[h].bonds[k];
  if (houses[h].might <= 0 || houses[k].might <= 0) return [T('Fallen', 'Упав'), 'var(--soft)'];
  if (foes(h, k)) return [atTruce() ? T('Truce', 'Перемир’я') : T('At war', 'Війна'), 'var(--orange)'];
  return v >= 30 ? [T('Allies', 'Союзники'), 'var(--green)'] : v <= -30 ? [T('Rivals', 'Суперники'), 'var(--orange)'] : [T('Neutral', 'Нейтральні'), 'var(--soft)'];
}
// The rumour everyone is waiting on, at the right until its news arrives.
function drawRumour() {
  const panel = $('rumour');
  panel.hidden = !rumour;
  if (panel.hidden) return;
  const rest = Math.max(0, rumour.at - time), [head, body] = rumour.tale.map(said), key = rumour.at + head;
  if (panel.dataset.key !== key) {
    panel.dataset.key = key;
    panel.innerHTML = `<div class="row"><b>${head}</b><span class="left"></span></div><div class="bar"><i></i></div><ul>${newsLines(rumour.lines)}</ul><div class="tip panel"><b>${head}</b><p>${body}</p></div>`;
  }
  const left = panel.querySelector('.left');
  left.textContent = clockText(rest / RULES.pace); left.classList.toggle('late', rest < 10);
  panel.querySelector('.bar i').style.width = Math.min(100, rest / RULES.rumourLead * 100) + '%';
  panel.style.top = $('right').offsetTop + $('right').offsetHeight + 8 + 'px';
}
// Favours you agreed to, under the list of houses. The rows are rebuilt only when a favour comes or goes, so hovering is steady.
function drawTasks() {
  const panel = $('tasks'), { tasks } = ravens, key = tasks.map(t => [t.house, t.foe, t.until]).join('|') + camps.map(c => c.id).join();
  panel.hidden = !tasks.length && !camps.length;
  if (panel.dataset.key !== key) {
    panel.dataset.key = key;
    panel.innerHTML = tasks.map(t => `<div class="task">${arms(t.house)}<b>${T(`Kill ${HOUSES[t.foe].name}`, `Бий ${nm(t.foe, 'a')}`)}</b><span class="left"></span><div class="bar"><i></i></div><span class="done"></span><div class="tip panel"><b>${T(`A favour for ${HOUSES[t.house].name}`, `Послуга для ${nm(t.house, 'g')}`)}</b><p>${T(`Kill ${t.need}k soldiers of ${HOUSES[t.foe].name}. Only those your towers and soldiers kill count.`, `Убий ${t.need}k воїнів дому ${nm(t.foe)}. Рахуються лише ті, кого вбили твої вежі та воїни.`)}</p><p class="good">${T('In time', 'Вчасно')}: ${effectWords(t.reward, t.house)}</p><p class="bad">${T('Too late', 'Запізно')}: ${effectWords(t.fail, t.house) || T('nothing happens', 'нічого не станеться')}</p></div></div>`).join('') + camps.map(campRow).join('');
  }
  if (panel.hidden) return;
  camps.forEach((c, i) => drawCampRow(c, panel.children[tasks.length + i]));
  tasks.forEach((t, i) => {
    const [, , left, bar, done] = panel.children[i].children, rest = Math.max(0, t.until - time);
    left.textContent = clockText(rest / RULES.pace); left.classList.toggle('late', rest < 40);
    bar.firstElementChild.style.width = Math.min(100, t.done / t.need * 100) + '%';
    done.textContent = `${Math.min(t.done, t.need)} / ${t.need}k`;
  });
  // Directly under the houses; one line each when the panel below needs the room.
  const houses = $('houses'), below = [$('castle'), $('sel')].find(el => !el.hidden);
  panel.style.top = houses.offsetTop + houses.offsetHeight + 8 + 'px';
  panel.classList.remove('tight');
  if (below && panel.offsetTop + panel.offsetHeight > below.offsetTop - 6) panel.classList.add('tight');
}
// The panel of a castle. A new fact about a house is one more row in castleFacts().
const DEED_OF_FRIENDS = both(() => T('fights your enemies on your land', 'б’ється з твоїми ворогами на твоїй землі'));
function castleFacts(h) {
  const house = houses[h];
  if (house.might <= 0) return [[T('Army', 'Військо'), T('none', 'немає')], [T('Castle', 'Замок'), keeps[h].broken ? T('in ruins', 'у руїнах') : T('empty', 'порожній')]];
  const next = watch.find(w => w.h === h && w.broken && w.back), keep = keeps[h], hurt = keep.hp > keep.max - 0.5 ? '' : `${Math.ceil(keep.hp / keep.max * 100)}%, `;
  return [[T('Relation', 'Ставлення'), (relation[h] > 0 ? '+' : '') + Math.round(relation[h])], [T('At war with', 'Воює з'), enemyNames(h) || T('nobody', 'ніким')], [T('Sends each time', 'Шле за раз'), columnOf(h) + T('k soldiers', 'k воїнів')], [T('Watchtowers', 'Сторожові вежі'), (own => own.every(w => w.broken) ? T('all torn down', 'усі повалені') : `${own.filter(w => !w.broken).length} ${T('of', 'з')} ${own.length}, ${T('level', 'рівень')} ${['I', 'II', 'III'][Math.max(...own.filter(w => !w.broken).map(w => w.level))]}`)(watch.filter(w => w.h === h))], ...(next ? [[T('Next tower in', 'Наступна вежа за'), clockText(Math.max(0, next.back - time) / RULES.pace)]] : []), [T('Castle', 'Замок'), hurt + (openToAttack(h) ? T('open to attack', 'відкритий для нападу') : T('behind its towers', 'за своїми вежами'))], targetOf(h) === null ? [T('Its armies', 'Його війська'), atTruce() ? T('home for the truce', 'вдома на час перемир’я') : T('stay home', 'сидять удома')] : house.halt > time ? [T('Stays home for', 'Сидить удома ще'), realTime(house.halt - time)] : [T('New army every', 'Нове військо раз на'), T(`about ${realTime(everyOf(h))}`, `≈ ${realTime(everyOf(h))}`)], [T('Sells', 'Продає'), Object.keys(HOUSES[h].sells).map(r => goodsWord(r, false)).join(', ')], [T('Buys', 'Купує'), Object.keys(HOUSES[h].buys).map(r => goodsWord(r, false)).join(', ')], ...(on => on.length ? [[T('Carts on the road', 'Вози в дорозі'), `${on.length}, ${T('next in', 'наступний за')} ${realTime(Math.min(...on.map(c => cartWay(h) - c.s)) / RULES.cartSpeed)}`]] : [])(carts.filter(c => c.house === h)), ...(h === side ? [] : [[T('Would like', 'Хотів би'), T(wantedBy(h), { gold: 'золото', pigs: 'свиней', grain: 'зерно' }[wantedBy(h)])]])];
}
function drawCastle() {
  const panel = $('castle'), h = viewed;
  panel.hidden = h === null;
  [...$('houses').children].forEach((el, i) => el.classList.toggle('on', i === h));
  if (h === null) return;
  const fallen = houses[h].might <= 0, [crest, name, ruler, goods, bar, mood, table, send, trade] = panel.children, [who, title] = HOUSES[h].rulers[houses[h].ruler].map(said);
  if (crest.dataset.h !== String(h)) { crest.dataset.h = h; crest.innerHTML = arms(h); }
  name.textContent = nm(h);
  ruler.innerHTML = fallen ? T('The throne is empty', 'Трон порожній') : `<b>${who}</b><br>${title}`;
  goods.hidden = fallen;
  goods.innerHTML = RESOURCES.map(r => `<span title="${T(`${r[0].toUpperCase() + r.slice(1)} in the stores of ${HOUSES[h].name}. Raiders carry off some of it, and whoever breaks the castle gets it all`, `Комори дому ${nm(h)}, ${goodsWord(r, false)}. Нападники забирають частину, а хто розіб’є замок, той бере все`)}">${goodsIcon(r)}${Math.floor(houses[h].stock[r])}</span>`).join('');
  setBar(bar.firstElementChild, 0, relation[h], relation[h] < 0 ? 'var(--orange)' : 'var(--green)');
  mood.innerHTML = fallen ? keeps[h].broken ? T(`Broken ${houses[h].felled === 'you' ? 'by you' : 'in the war'}, for as long as that lasts`, `${houses[h].felled === 'you' ? 'Розбитий тобою' : 'Розбитий у війні'}. Чи надовго?`) : T('Fallen: nobody holds the city', 'Упав: містом ніхто не править') : `<b style="color:${anger(h) ? 'var(--orange)' : friendly(h) ? 'var(--green)' : 'inherit'}">${moodOf(h)}</b>: ${friendly(h) ? DEED_OF_FRIENDS : DEEDS[anger(h)]}`;
  table.innerHTML = castleFacts(h).map(([fact, value]) => `<tr><td>${fact}</td><td>${value}</td></tr>`).join('');
  const block = ravenBlock(h), next = ravens.ready ? T(`${ravens.ready} left`, `є ${ravens.ready}`) : T(`new in ${realTime(ravens.timer)}`, `новий за ${realTime(ravens.timer)}`);
  send.disabled = Boolean(block); send.lastElementChild.textContent = block && ravens.ready > 0 ? block : next;
  const shut = tradeBlock(h); trade.disabled = Boolean(shut); trade.lastElementChild.textContent = shut ?? '';
}
const newsLines = lines => lines.map(([kind, text]) => `<li class="${kind}">${said(text)}</li>`).join('');
// A rumour sorts its lines into risks and benefits. News lists them as they are.
function cardList({ kind, lines, offers, house }) {
  if (kind === 'trade') {
    const coming = carts.filter(c => c.house === house), when = c => realTime((cartWay(house) - c.s) / RULES.cartSpeed);
    return dealsWith(house).map((d, i) => `<button class="offer deal" data-deal="${i}" ${d.why ? 'disabled' : ''}><span class="key">${i + 1}</span><b>${d.buy ? T('Buy', 'Купити') : T('Sell', 'Продати')} ${goodsIcon(d.what)}${d.n} ${goodsWord(d.what)}</b><strong>${goodsIcon('gold')}${d.gold}</strong><span>${d.why ? T(`Not now: ${d.why}`, `Не зараз: ${d.why}`) : d.buy ? T('You pay now, the goods come with the cart', 'Платиш зараз, товар приїде возом') : T('The goods leave now, the gold comes when they arrive', 'Товар вирушає зараз, золото буде, коли він доїде')}</span></button>`).join('')
      + `<p class="roads">${T('A cart needs', 'Віз їде')} ${realTime(cartTime(house))}. ${coming.length ? `${T('On the road', 'У дорозі')}: ${coming.map(c => `${c.n} ${goodsWord(c.what)} ${c.buy ? T('to you', 'до тебе') : T(`for ${c.gold} gold`, `за ${c.gold} золота`)} (${when(c)})`).join(', ')}. ` : ''}${nm(house)} ${T('has', 'має')} ${costWords(withinStock(house, houses[house].stock))}.</p>`;
  }
  if (kind === 'offers') return offers.map((o, i) => `<button class="offer" data-offer="${i}" ${canPay(o.cost) ? '' : 'disabled'}><span class="key">${i + 1}</span><b>${o.title}</b><strong>${o.odds === 100 ? T('up to you', 'вирішуєш ти') : o.odds + '%'}</strong><span>${priceWords(o)}${canPay(o.cost) ? '' : `, ${T('you have', 'у тебе')} ${lacking(o.cost).map(r => `${Math.floor(stockOf(r))} ${goodsWord(r)}`).join(T(' and ', ' і '))}`}</span><span class="good">${o.odds === 100 ? T('The deal', 'Угода') : T('Yes', 'Так')}: ${effectWords(o.yes, card.house)}</span>${o.odds === 100 ? '' : `<span class="bad">${T('No', 'Ні')}: ${effectWords(o.no, card.house) || T('nothing happens', 'нічого не станеться')}</span>`}</button>`).join('');
  if (kind !== 'rumour') return `<ul>${newsLines(lines)}</ul>`;
  const part = (title, key) => { const some = lines.filter(l => l[0] === key); return some.length ? `<h2>${title}</h2><ul>${newsLines(some)}</ul>` : ''; };
  return part(T('Risks', 'Ризики'), 'bad') + part(T('Possible benefits', 'Можлива користь'), 'good') + part(T('Also', 'А також'), 'plain');
}
function drawCard() {
  const on = Boolean(card) && state === 'playing', el = $('card');
  el.classList.toggle('show', on); el.classList.toggle('ready', cardAge >= CARD_GUARD);
  if (!card) el.dataset.head = '';
  const fresh = card && card.kind + said(card.head) + (card.turn ?? '');
  if (!on || el.dataset.head === fresh) return;
  el.dataset.head = fresh; el.classList.toggle('rumour', card.kind === 'rumour'); el.classList.toggle('offers', card.kind === 'offers' || card.kind === 'trade');
  $('cardquiet').lastElementChild.textContent = card.kind === 'trade' ? T('Done', 'Готово') : T('Say nothing', 'Промовчати');
  const pace = speed || lastSpeed, wait = rumour ? Math.round((rumour.at - time) / RULES.pace / pace) : 0;
  $('cardkind').textContent = card.kind === 'rumour' ? T(`Rumour · about ${wait} s to prepare at ${pace}×`, `Чутка · маєш близько ${wait} с на підготовку при ${pace}×`) : { news: T('News', 'Вість'), offers: T('Raven · choose one', 'Крук · обери одне'), answer: T('The answer', 'Відповідь'), trade: T('Market · time stands still', 'Ринок · час стоїть') }[card.kind];
  $('cardhead').textContent = said(card.head); $('cardbody').textContent = said(card.body); $('cardlines').innerHTML = cardList(card);
  showClip($('cardart'), card.picture); el.firstElementChild.classList.toggle('plain', $('cardart').hidden);
}
function setBar(el, from, to, color) { el.style.left = 50 + Math.min(from, to) / 2 + '%'; el.style.width = Math.abs(to - from) / 2 + '%'; el.style.background = color; }
function flagHint() {
  const h = flagSpot()?.house;
  if (h !== undefined && friendly(h)) return T(`${HOUSES[h].name} is a friend. You cannot raid it`, `${nm(h)} твій друг. На нього не нападають`);
  if (h !== undefined && houses[h].might <= 0) return T(`${HOUSES[h].name} has fallen. Nobody is left to raid`, `${nm(h)} упав. Нападати вже ні на кого`);
  if (h !== undefined && anger(h) === 0) return T(`${HOUSES[h].name} is neutral. It turns hostile as soon as your raiders fight its soldiers`, `${nm(h)} нейтральний. Він стане ворожим, щойно твої нападники зітнуться з його воїнами`);
  if (flagSpot()?.camp) return T('Click to burn down this camp. Afterwards the flag returns to where it is now', 'Клацни, щоб спалити цей табір. Потім прапор повернеться туди, де він зараз');
  return T('Click anywhere on your land to guard it, a castle to raid it (keys 1–4), or a bandit camp to burn it down. Every soldier of this barracks follows. Raiders tear down the three watchtowers, then the castle itself', 'Клацни будь-де на своїй землі, щоб охороняти, на замок, щоб напасти (клавіші 1–4), або на табір розбійників, щоб спалити його. Підуть усі воїни цих казарм. Спершу вони валять три вежі, тоді сам замок');
}
// The screen after a war: fight on, as long as an enemy still has a castle.
function drawEnd() {
  const more = canFightOn(), { yours, theirs } = more ? lineUp() : {};
  $('fighton').hidden = !more; $('lineup').hidden = state !== 'won' || Boolean(lastWar);
  $('lineup').textContent = more ? T(`Or fight on, with no end but the last castle. With you: ${sideNames(yours) || 'nobody'}. Against you: ${sideNames(theirs)}.`, `Або бийся далі, до останнього замку. За тебе: ${sideNames(yours) || 'ніхто'}. Проти тебе: ${sideNames(theirs)}.`) : T('No enemy has a castle left, so there is nobody to fight on against.', 'Жоден ворог уже не має замку, тож далі битися ні з ким.');
}
function drawInterface() {
  drawCard();
  if (state === 'title') return;
  drawHistory();
  drawRumour();
  const news = $('news'); if (newsLeft <= 0) news.classList.remove('on');
  relation.forEach((r, h) => {
    const el = _houseEls[h], mad = anger(h), color = r < 0 ? 'var(--orange)' : 'var(--green)';
    setBar(el.fill, 0, r, color);
    el.st.textContent = moodOf(h) + (!friendly(h) && houses[h].might > 0 && forgiving(houses[h]) && !bitter(h) ? T(', calming', ', холоне') : '');
    el.st.style.color = mad ? 'var(--orange)' : friendly(h) ? 'var(--green)' : 'var(--soft)';
    el.war.textContent = houses[h].might <= 0 ? T('No army in the field', 'Війська немає') : atTruce() ? T('Truce, armies stay home', 'Перемир’я, війська вдома') : enemyNames(h) ? T(`At war: ${warsOf(h).map(k => HOUSES[k].name).concat(lastWar?.theirs.includes(h) ? ['you'] : []).join(', ')}`, `Воює з ${enemyNames(h)}`) : T('At peace', 'У мирі'); el.war.title = el.war.textContent;
    for (const t of el.ties) { const [word, tint] = bondWord(h, t.k), v = houses[h].bonds[t.k]; t.word.textContent = word; t.word.style.color = tint; setBar(t.fill, 0, v, v < 0 ? 'var(--orange)' : 'var(--green)'); }
    const push = rumour?.push[h] ?? 0, next = THREE.MathUtils.clamp(r + push, h === side ? RULES.swornFloor : -100, 100);
    el.ghost.style.left = 50 + Math.min(r, next) / 2 + '%'; el.ghost.style.width = push ? Math.abs(next - r) / 2 + '%' : '0'; el.ghost.style.color = push < 0 ? PALETTE.orange : PALETTE.green;
  });
  for (const r of RESOURCES) { $(r).textContent = Math.floor(stockOf(r)); const n = perMinute(income(r)); $(r).nextElementSibling.textContent = n < 0 ? `−${-n}` : `+${n}`; }
  $('food').parentElement.classList.toggle('low', food + income('food') * RULES.lasts < 0);
  $('army').textContent = `${armySize()}k / ${troopRoom()}k`; $('hall').textContent = Math.max(0, Math.ceil(hall.hp / hall.max * 100)) + '%';
  $('ravens').textContent = ravens.ready;
  $('flagkey').classList.toggle('on', showFlags); $('flagkey').setAttribute('aria-pressed', showFlags);
  const down = lastWar ? lastWar.theirs.filter(h => !stands(h)).length : 0;
  $('story').firstElementChild.style.width = (lastWar ? down / lastWar.theirs.length : Math.min(1, time / RULES.storyLength)) * 100 + '%';
  $('left').textContent = lastWar ? T(`${down} / ${lastWar.theirs.length} castles`, `Замки: ${down} / ${lastWar.theirs.length}`) : clockText(Math.max(0, RULES.storyLength - time) / RULES.pace);
  $('story').title = lastWar ? T('Enemy castles that have fallen in the last war', 'Ворожі замки, що впали в останній війні') : T('How long the war still lasts at 1×', 'Скільки ще триватиме війна на швидкості 1×');
  for (const el of $('speed').children) el.classList.toggle('on', Number(el.dataset.s) === speed);
  [...$('build').children].forEach((el, i) => { el.classList.toggle('on', mode?.kind === 'build' && mode.type === BUILDINGS[i]); const poor = !canPay(BUILDINGS[i].cost[0]), key = RESOURCES.map(r => stockOf(r) >= (BUILDINGS[i].cost[0][r] ?? 0)).join(); el.classList.toggle('poor', poor); if (el.dataset.key !== key) { el.dataset.key = key; el.querySelector('.cost').innerHTML = priceTag(BUILDINGS[i].cost[0]); } });
  $('hint').textContent = state !== 'playing' ? '' : mode?.kind === 'build' ? mode.type.about + (mode.type.from ? T('. All of these lie outside the wall', '. Усі такі місця лежать за муром') : '') : mode?.kind === 'move' ? T(`Pick a new plot. Moving costs ${costWords(moveFee(mode.b))} and some time`, `Обери нову ділянку. Перенести коштує ${costWords(moveFee(mode.b))} і трохи часу`) : mode?.kind === 'flag' ? flagHint() : speed === 0 ? T('Time is held. You can still build', 'Час стоїть. Будувати можна й далі') : '';
  drawCastle();
  const panel = $('sel'), b = selected; panel.hidden = !b;
  drawTasks();
  const button = (what, k, label, value = '', off = false) => `<button data-do="${what}" ${off ? 'disabled' : ''}><span><span class="key">${k}</span> ${label}</span><span>${value}</span></button>`;
  if (!b) { panel.dataset.key = ''; return; }
  if (b.type === CAMP_TYPE) return drawCampPanel(b, button);
  const cost = upgradeCost(b), locked = needsHall(b), full = !canFeedMore(), key = [b.id, b.level, b.target, b.inside, b.held, b.type.id === 'barracks' && barracksFacts(b, full), full, Math.ceil(b.hp), repairPrice(b), underBlows(b), gold >= repairPrice(b), b === hall && blight + Object.keys(market).map(w => lotPrice(w) + (gold >= lotPrice(w) ? '' : '-')).join(), locked, b.ready > 0, BRANCHES.map((_, i) => { const c = upgradeCost(b, i); return c && RESOURCES.map(r => stockOf(r) >= (c[r] ?? 0)).join(''); }).join(), b.broken, mode?.kind, showFlags && allBarracks().indexOf(b)].join();
  if (panel.dataset.key === key) return;
  panel.dataset.key = key;
  panel.children[0].textContent = (b.type === GATE_TYPE ? gateName(b)[0].toUpperCase() + gateName(b).slice(1) : b.type.shown) + (b.broken ? '' : ` ${['I', 'II', 'III'][b.level]}`) + (showFlags && b.type.id === 'barracks' ? T(`, number ${allBarracks().indexOf(b) + 1}`, `, № ${allBarracks().indexOf(b) + 1}`) : '');
  const facts = b === hall ? (b.ready > 0 ? T('Under construction. The next level opens once it is done.', 'Будується. Наступний рівень відкриється, коли все буде готове.') : T('Lose it and the round is over. Its level is the highest anything in town can reach. Traders here sell goods at once, but the houses are cheaper.', 'Утратиш її, і гру закінчено. Її рівень найвищий для всього міста. Тутешні купці продають товар одразу, але в домів дешевше.')) : b.type.id === 'barracks' ? barracksFacts(b, full) : b.broken ? T(`${b.fell ? 'The gate has fallen' : 'No gate stands here'}, so anyone can enter. A gate lets friends and neutrals through and holds everyone hostile until it breaks.`, `${b.fell ? 'Брама впала' : 'Брами тут немає'}, тож увійти може кожен. Брама пропускає друзів і нейтральних та спиняє всіх ворогів, доки її не зламають.`) : b.type.about + '.';
  panel.children[1].textContent = !b.broken && b.hp < b.max - 0.5 || b === hall || b.type === GATE_TYPE && !b.broken ? `${facts} ${T('Strength', 'Міцність')} ${Math.ceil(b.hp)} / ${Math.round(b.max)}.` : facts;
  panel.children[2].innerHTML = factsTable(b);
  const mend = repairPrice(b), mending = mend ? button('repair', 'E', underBlows(b) ? T('Repair, once it is quiet', 'Полагодити, коли стихне') : T('Repair at once', 'Полагодити негайно'), priceTag({ gold: mend }), underBlows(b) || gold < mend) : '';
  const lot = (what, k, does) => button(does, k, T(`Buy ${RULES.trade.lot} ${what}`, `Купити ${RULES.trade.lot} ${goodsWord(what)}`), priceTag({ gold: lotPrice(what) }), gold < lotPrice(what));
  const roman = ['I', 'II', 'III'][b.level + 1], parts = [mending];
  if (b === hall) parts.push(lot('wood', 'V', 'gather'), lot('stone', 'R', 'release'), lot('food', 'G', 'move'));
  if (b.type.id === 'barracks') parts.push(button('flag', 'T', T('Move flag', 'Перенести прапор')), button('recall', 'B', b.inside ? T('Send back to the flag', 'Відправити до прапора') : T('Recall to barracks', 'Відкликати в казарми'), b.inside ? b.held + 'k' : ''));
  // A simple tower asks what it should become.
  if (b.type === TYPE.tower) parts.push(`<span class="paths">${locked ? T('Needs town hall II to become', 'З ратушею II може стати') : T('At level II it becomes', 'На рівні II стане')}</span>`, ...BRANCHES.map((t, i) => { const price = upgradeCost(b, i); return `<button class="path" data-do="${['upgrade', 'branch2', 'branch3'][i]}" ${locked || b.ready > 0 || !canPay(price) ? 'disabled' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[t.id]}</svg><span><span class="key">${'UIO'[i]}</span> ${t.shown}</span><span>${priceTag(price)}</span><small>${t.about}</small></button>`; }));
  else if (cost !== null) parts.push(locked ? button('upgrade', 'U', T(`Needs town hall ${roman}`, `Потрібна ратуша ${roman}`), '', true) : button('upgrade', 'U', b.broken ? T('Build a gate', 'Поставити браму') : T('Upgrade', 'Покращити'), priceTag(cost), !canPay(cost) || b.ready > 0));
  if (b.type.tower) parts.push(button('move', 'G', T('Move', 'Перенести'), priceTag(moveFee(b), true)));
  if (b !== hall && !b.broken) parts.push(button('sell', 'X', T('Sell', 'Продати'), priceTag(sellGain(b), true)));
  panel.children[3].innerHTML = parts.join('');
}
