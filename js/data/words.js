'use strict';

// =============================================================================
// WORDS: the two languages. English is written first everywhere, Ukrainian beside it: T('Repair', 'Полагодити').
// Both stand where the sentence is built, since Ukrainian bends names and changes the word order.
// Changing the language saves the war and loads the page again, so data files may use T() too.
// The player is "ти", and no sentence may give the player a gender.
// The war report is always English: note() takes a function and runs it with inEnglish().
// =============================================================================
let LANG = saved.get('lang', document.documentElement.dataset.lang ?? 'en') === 'uk' ? 'uk' : 'en';
document.documentElement.lang = LANG;
const T = (en, uk) => LANG === 'uk' ? uk : en;
function inEnglish(say) { const was = LANG; LANG = 'en'; try { return say(); } finally { LANG = was; } }
// Headlines are made once and kept as text, so the report looks up what they were in English.
const _english = new Map(), enOf = text => text?.en ?? _english.get(text) ?? text;
// What outlives a change of language (cards, rumours, History) is made in both: both(() => T(...)) gives { en, uk } wherever
// the two differ, inside lists and objects too, and said() picks today's. `make` runs twice, so it must change nothing and
// roll no dice. A plain text from an older save stays as it is.
function both(make) {
  const was = LANG, inLang = lang => { LANG = lang; return make(); };
  try { return twin(inLang('en'), inLang('uk')); } finally { LANG = was; }
}
const twin = (en, uk) => typeof en === 'string' ? en === uk ? en : { en, uk } : Array.isArray(en) ? en.map((v, i) => twin(v, uk[i])) : en && typeof en === 'object' ? Object.fromEntries(Object.keys(en).map(k => [k, twin(en[k], uk[k])])) : en;
const said = text => text?.[LANG === 'uk' ? 'uk' : 'en'] ?? text;
const titled = (en, uk) => { const text = T(en, uk); if (text !== en) _english.set(text, en); return text; };

// The houses in all cases: n(ominative), g(enitive), d(ative), a(ccusative), i(nstrumental), l(ocative). All four are masculine.
const CASES = 'ngdail', BENT = ['Галверн Галверна Галверну Галверн Галверном Галверні', 'Ґреймарч Ґреймарча Ґреймарчу Ґреймарч Ґреймарчем Ґреймарчі', 'Торнспайр Торнспайра Торнспайру Торнспайр Торнспайром Торнспайрі', 'Солтріч Солтріча Солтрічу Солтріч Солтрічем Солтрічі'].map(s => s.split(' '));
const nm = (h, c = 'n') => T(HOUSES[h].name, BENT[h][CASES.indexOf(c)]);
const nms = (some, c = 'n', last = T('and', 'і')) => list(some.map(h => nm(h, c)), last);
// Goods, as in "40 wood". Ukrainian counts them in the genitive.
const GOODS_WORDS = { wood: ['дерево', 'дерева'], stone: ['камінь', 'каменю'], food: ['їжа', 'їжі'], gold: ['золото', 'золота'] };
const goodsWord = (r, counted = true) => T(r, GOODS_WORDS[r][counted ? 1 : 0]);
// Rulers are men or women: "{who} {звелів|звеліла}" picks the first word for a man.
const bend = (text, woman) => text.replace(/\{([^{}|]*)\|([^{}|]*)\}/g, (_, he, she) => woman ? she : he);

// The words that stand in index.html, as [selector, Ukrainian]. A selector that fits several elements takes a list.
const PAGE = [
  ['title', 'Між двох вогнів: Лорди'],
  ['#title h1', 'Між двох вогнів: <span>Лорди</span>'],
  ['.lore p', [
    'Старий король мертвий, і наступника він не назвав. Чотири доми скликали свої знамена. Ти тримаєш Перехрестя, клаптик землі, де сходяться дві королівські дороги, і кожне військо в королівстві мусить пройти крізь нього. На тебе ніхто не полює. Ти просто стоїш на шляху.',
    'Протримайся до кінця війни. Крізь твій мур ведуть чотири проходи до ринкової площі й ратуші, і всі вони відчинені. Постав браму там, де хочеш спинити ворожі війська: друзі й нейтральні пройдуть і так. Річка та скелясте пасмо ділять твою землю на чотири частини, по одній на кожен прохід, а потрапити з однієї в іншу можна тільки через місто. Усе дерево, камінь і золото лежать за муром. Стеж за смугами: вісті вирішують, хто наступним прийде у гніві.',
  ]],
  ['#title .foot', '<span class="key">← →</span> обери дім, якому присягаєш · <span class="key">Пробіл</span> почати · <span class="key">?</span> керування'],
  ['#top > .stock', [], ['Дерево', 'Камінь', 'Їжа', 'Золото'].map((w, i) => `${w} і скільки його прибуває щохвилини на швидкості 1×${i === 2 ? ', коли військо вже наїлося' : ''}`.replace('Їжа і скільки його', 'Їжа і скільки її'))],
  ['#top > span:nth-of-type(5)', 'Військо <b id="army">0</b>', 'Скільки воїнів живі та скільки вміщають казарми'],
  ['#top > span:nth-of-type(6)', 'Ратуша <b id="hall">100%</b>'],
  ['#top > span:nth-of-type(7)', 'Круки <b id="ravens">3</b>', 'Відкрий замок, щоб послати крука'],
  ['#right > div:first-child', 'Слава <b id="score">0</b> <span class="dim">рекорд <span id="best">—</span></span>'],
  ['#speed button', ['Стоп', '0.5×', '1×', '2×'], ['Спинити час, будувати можна й далі (H)', 'Удвічі повільніше (F)', 'Звичайна швидкість (F)', 'Удвічі швидше (F)']],
  ['#flagkey', '<span class="key">N</span> Прапори', 'Показати або сховати прапори всіх казарм'],
  ['#logkey', '<span class="key">L</span> Літопис', 'Чутки, вісті та війни до цієї миті. Поки читаєш, час стоїть'],
  ['#ravenkey > span:first-child', '<span class="key">R</span> Послати крука'],
  ['#tradekey > span:first-child', '<span class="key">G</span> Торгувати'],
  ['#card .go:not(.quiet) button', ['<span class="key">Пробіл</span> Далі', '<span class="key">H</span> Далі, але час стоїть']],
  ['#cardquiet > span:last-child', 'Промовчати'],
  ['#historyhead', 'Літопис'], ['#historyclose', '<span class="key">Esc</span> Закрити'],
  ['#paused h1', 'Пауза'], ['#resume > span:last-child', 'Назад до війни'], ['#paused h2', ['Ця війна', 'Налаштування', 'Вихід']],
  ['#controls > span:last-child', 'Керування'], ['#quit > span:last-child', 'Назад до Game Vibes'],
  ['#paused .kept', 'Твою війну збережено. Вона чекатиме тут на паузі, доки ти не повернешся.'],
  ['button.report', '<span class="key">R</span> <span>Скопіювати звіт про війну</span>'],
  ['#fighton', '<span class="key">F</span> Битися далі, до останнього замку'],
  ['#again', '<span class="key">Пробіл</span> Грати знову'], ['#other', '<span class="key">C</span> Обрати інший дім'],
  ['#help h1', 'Керування'], ['#help p', 'Натисни будь-яку клавішу, щоб закрити'],
];
const CONTROLS = [
  ['Миша / стрілки', 'Навести на ділянку'], ['1 – 8', 'Обрати, що будувати'], ['Клац / Пробіл', 'Побудувати, вибрати, підтвердити'],
  ['T', 'Казарми: перенести прапор (потім клацни будь-де на своїй землі чи на замок, або 1–4 для замку). За ним ідуть усі їхні воїни, хоч би де були'],
  ['B', 'Казарми: відкликати всіх усередину. Там вони збираються, доки не перенесеш прапор або не натиснеш B ще раз'],
  ['Клац по своїх воїнах', 'Вибрати їхні казарми'], ['U · I · O', 'Вежа: зробити з неї лучників, балісту або мангонель (потрібна ратуша II)'],
  ['R · G', 'Замок: послати крука · торгувати. Товар везуть возами, тож замовляй завчасу'],
  ['Клац по замку / C', 'Хто там править, як до тебе ставиться, яке має військо і що лежить у коморах'],
  ['N', 'Показати або сховати прапори всіх казарм, від найстарших до найновіших'],
  ['Клац по табору', 'Розбійники: послати воїнів, щоб спалити його (R), або заплатити, щоб пішли (G)'],
  ['Клац по проходу', 'Поставити в мурі браму (U), а тоді покращувати чи продати її, як будь-яку будівлю'],
  ['U · G · X', 'Покращити · перенести вежу · продати'], ['E', 'Полагодити будівлю, браму чи ратушу за золото, коли її ніхто не б’є'],
  ['Клац по ратуші', 'Одразу купити дерево (V), камінь (R) або їжу (G) за золото. У домів дешевше'],
  ['H · F', 'Спинити час і будувати далі · змінити швидкість (0.5×, 1×, 2×)'],
  ['L', 'Літопис: усі чутки, вісті та війни на стрічці часу. Поки він відкритий, час стоїть'],
  ['Коліща / + −', 'Наблизити й віддалити · <span class="key">Z</span> перемикає між твоєю землею та всім краєм'],
  ['Права кнопка + тягнути', 'Рухати наближену мапу (просто правий клац і далі скасовує)'],
  ['Esc / P', 'Скасувати, пауза'], ['M', 'Увімкнути або вимкнути звук'],
];
if (LANG === 'uk') {
  for (const [where, text, title] of PAGE) [...document.querySelectorAll(where)].forEach((el, i) => {
    const words = Array.isArray(text) ? text[i] : text, tip = Array.isArray(title) ? title[i] : title;
    if (words !== undefined) el.innerHTML = words;
    if (tip !== undefined) el.title = tip;
  });
  [...document.querySelectorAll('#help tr')].forEach((row, i) => { [row.children[0].innerHTML, row.children[1].innerHTML] = CONTROLS[i]; });
}
