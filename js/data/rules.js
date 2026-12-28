'use strict';

// =============================================================================
// THE GAME — Caught in Between: Lords
// Tune the war in RULES, BUILDINGS and STORY; everything below them follows.
// =============================================================================
const RULES = {
  start: { wood: 150, stone: 30, food: 80, gold: 60 }, hallBrings: { wood: 0.5, stone: 0.15, gold: 0.6 },
  pace: 0.45,                // game seconds per real second at 1×; every other time here is in game seconds
  storyLength: 740,          // seconds until the war ends and you win
  month: 20,                 // seconds in a month of the calendar, see dateAt()
  rumourLead: 30,            // seconds a rumour runs ahead of its news
  grievance: 90,             // seconds after news angers a house in which nothing you do can calm it
  friendlyAt: 30, hostileAt: -30, towersAt: -55, everythingAt: -80,   // where a relation changes behaviour
  swornFloor: 40,            // the house you swore to never drops below this
  // Every castle has stores of its own, see `stock` in HOUSES. bag: goods one thousand raiders carry off · restock: seconds in which its
  // land brings that much again, half as fast in a war · growth: how much more it keeps by the last day · watchCost: a rebuilt watchtower
  bag: 10, restock: 300, growth: 0.8, watchCost: { wood: 20, stone: 20 },
  raidAnger: 2.2, raidCheer: 0.6,   // per thousand that reaches a castle
  firstBlood: -40,           // where a neutral house lands once your raiders fight its soldiers
  forgetAfter: 20, forget: 0.2,   // this long after the last raid or fight with raiders, a house forgives that much raid anger a second
  bounty: 1, killCheer: 0.3, // per thousand hostile troops you kill on your land
  cheerLimit: 50,            // thanks for your deeds stop here, so the news still matters
  front: 4,                  // thousands that fight at once on each side; the rest wait behind and step forward
  soldierSpeed: 2.1,
  siege: [2, 10],            // how hard soldiers hit buildings: rams and ladders arrive as the war goes on
  gateSiege: [2, 3],         // the same against gates: they hold longer than houses do
  gateRest: 6, gateRoom: 4,  // seconds of peace before a gate heals, and how far enemies must be from a passage before you can build a gate in it
  watchRebuild: 80, watchAnger: 4,           // seconds a house needs for one lost watchtower, always the one nearest to its castle, and what it thinks of the loss
  // A castle heals once left alone for `keepRest` seconds. If you break it, its house is gone for `comeback` seconds, then
  // returns angry; news keeps at least `newsGap` apart. Its enemies thank you with `keepCheer`.
  keepRest: 20, keepHeals: 0.004, comeback: 120, comebackAnger: 25, newsGap: 30, keepCheer: 12,
  sally: 0.5,                // a house at peace has its army at home: this share of a column comes out against whoever storms the castle, as often as columns leave in a war
  // Food is a stock. Each thousand soldiers eats `eats` a second. Barracks train only while the farms can feed one thousand more, or
  // the stores would last `lasts` seconds with them. With nothing left, one thousand goes home every `deserts` seconds, until the rest can eat.
  eats: 0.2, lasts: 90, deserts: 8,
  // What gold buys. Goods come in lots; every lot raises the price by `dearer`, and one step fades every `calmsIn` seconds. wood, stone
  // and food are the prices at the hall, at once and from nobody in particular. The houses reckon with what a lot is worth: see `sells`
  // and `buys` in HOUSES. friend, neutral: what they ask and give, compared to that. Every lot you sell lowers their price by `cheaper`.
  trade: { lot: 40, wood: 60, stone: 75, food: 50, dearer: 0.25, calmsIn: 30, worth: { wood: 45, stone: 55, food: 35 }, friend: [0.9, 1.1], neutral: [1.15, 0.9], cheaper: 0.15 },
  weary: [200, 0.3],         // in the last war the houses run out of people: over this many seconds their armies shrink to this share
  famine: 1.6, cartSpeed: 3.7,  // how much dearer food is after a bad harvest, and how fast a cart drives; soldiers walk at soldierSpeed
  repair: { gate: [60, 110, 180], hall: [200, 300, 420], worth: 0.7, calm: 4 },   // gold for mending all of it, for a building the share of its price, and the seconds without a blow it needs
  firstMarch: 38,            // seconds of quiet before the first armies leave
  siegeSeconds: 10, siegeMore: 1.5,   // how long a stack keeps attacking buildings, and how much longer per thousand
  moveCost: 0.2, sellBack: 0.6,
  soldierHp: 12, soldierDmg: 2.2,   // one thousand, whoever they serve: 1k is worth 1k all war long
  // Bandits, see js/game/bandits.js. first: when the first camp settles · every: seconds until the next · second, third: from when on there may
  // be two and three at once · start, most: thousands in a new camp and in a full one, over the war · grows: seconds for one thousand more
  // quiet: seconds between two raids of a camp · share: how many of them go · robs: how likely they go for a cart · takes: seconds to
  // plunder a farm · carries: goods per thousand · idle: seconds it stands still afterwards · hoard: what lies in a camp besides the loot, by its
  // size · peace, paidPeace: quiet after a camp burned, or was paid · price, perMan, dearer: what they ask to leave, and how that grows each time
  // traders: from when on a house may lose a caravan, tradersEvery between two · patience: how long it waits · thanks, blame: what follows
  bandits: { first: [70, 100], every: [80, 130], second: 260, third: 500, start: [3, 4], most: [5, 10], grows: 17, quiet: [38, 60], share: 0.6, robs: 0.65, takes: 5, carries: 6, idle: 24,
    hoard: [{ wood: 15, gold: 20 }, { wood: 25, stone: 15, gold: 40 }, { wood: 35, stone: 30, gold: 70 }], peace: 70, paidPeace: 110, price: 20, perMan: 5, dearer: 1.2, traders: 190, tradersEvery: 170, patience: 120, thanks: 20, blame: 45 },
  every: [44, -6],           // seconds between two armies of a house, times its own `haste`. How big they are is in HOUSES
};

// Three values in a list are levels I, II and III; see stat(). Every upgrade also adds reach and strength.
// cost: what building it and each upgrade takes. Level I is timber and nearly free of gold, then comes stone, then gold.
// hits: thousands of a stack one shot lands on · boost, heal: a beacon's help · keeps: thousands of its soldiers alive
// at once · trains: seconds for one thousand · skill: how tough they are · brings: goods a second, `from` a plot in NODES · food: food a second
const BUILDINGS = [
  { id: 'tower',    name: 'Tower', shown: T('Tower', 'Вежа'),    cost: [{ wood: 40, gold: 5 }],                hp: [180],  range: 4.7, dmg: 3.1, every: 1.1, hits: 1, tower: true, about: T('Throws rocks, each hits 1k. At level II it becomes archers, a ballista or a mangonel', 'Кидає каміння, кожен камінь влучає в 1k. На рівні II стає лучниками, балістою або мангонелем') },
  { id: 'tar',      name: 'Tar pit', shown: T('Tar pit', 'Смоляна яма'),  cost: [{ wood: 40, stone: 20 }, { wood: 20, stone: 40, gold: 20 }, { stone: 60, gold: 55 }],             hp: [200, 440, 1000],  range: 3.5, dmg: [0.15, 0.25, 0.37], every: 0.5, tower: true, about: T('Slows and burns whole armies near it', 'Сповільнює й палить цілі війська поруч') },
  { id: 'beacon',   name: 'Beacon', shown: T('Beacon', 'Маяк'),   cost: [{ wood: 60, stone: 10, gold: 5 }, { wood: 30, stone: 45, gold: 30 }, { stone: 70, gold: 70 }],     hp: [150, 340, 760],  range: 4.6, boost: [1.35, 1.5, 1.65], heal: [1, 1.6, 2.4], tower: true, about: T('Towers near it shoot faster, everyone and every gate heals', 'Вежі поруч стріляють швидше, воїни та брами зцілюються') },
  { id: 'farm',     name: 'Farm', shown: T('Farm', 'Ферма'),     cost: [{ wood: 45 }, { wood: 45, stone: 20, gold: 10 }, { wood: 40, stone: 50, gold: 35 }],               hp: 60,  food: [0.6, 1, 1.5], about: T('Steady food for your soldiers, and for gifts', 'Постійна їжа для воїнів і для дарів') },
  { id: 'mine',     name: 'Gold mine', shown: T('Gold mine', 'Копальня'), cost: [{ wood: 65, stone: 10 }, { wood: 45, stone: 50 }, { wood: 40, stone: 95 }],                      hp: 70,  brings: [0.8, 1.3, 2], from: 'gold', about: T('Steady gold, only on glowing ore', 'Постійне золото, тільки на осяйній руді') },
  { id: 'barracks', name: 'Barracks', shown: T('Barracks', 'Казарми'), cost: [{ wood: 95, gold: 15 }, { wood: 60, stone: 70, gold: 45 }, { stone: 125, gold: 110 }],             hp: 130, keeps: [8, 12, 16], trains: [5.4, 3.6, 2.7], skill: [1, 1.45, 2], about: T('Trains soldiers and replaces the fallen', 'Навчає воїнів і заміняє полеглих') },
  { id: 'lumber',   name: 'Lumber camp', shown: T('Lumber camp', 'Лісоруби'), cost: [{ wood: 35 }, { wood: 40, stone: 25, gold: 5 }, { stone: 55, gold: 35 }],                      hp: 60,  brings: [0.9, 1.45, 2.2], from: 'wood', about: T('Steady wood, only in a forest', 'Постійне дерево, тільки в лісі') },
  { id: 'quarry',   name: 'Quarry', shown: T('Quarry', 'Каменярня'),   cost: [{ wood: 60 }, { wood: 50, stone: 30, gold: 10 }, { wood: 30, stone: 65, gold: 45 }],               hp: 75,  brings: [0.7, 1.15, 1.75], from: 'stone', about: T('Steady stone, only on grey rock', 'Постійний камінь, тільки на сірій скелі') },
];
// What a tower can become at level II, in the order of the keys U, I and O. From then on it is a building of its own kind, and level III
// makes it stronger. There is no level I of these.
const BRANCHES = [
  { id: 'archer',   name: 'Archers', shown: T('Archers', 'Лучники'),  cost: [null, { wood: 20, stone: 35, gold: 20 }, { stone: 65, gold: 50 }],    hp: [180, 400, 900],  range: 4.7, dmg: 1.55, every: [0.55, 0.34, 0.23], hits: 1, tower: true, about: T('Quick arrows, each hits 1k', 'Швидкі стріли, кожна влучає в 1k') },
  { id: 'ballista', name: 'Ballista', shown: T('Ballista', 'Баліста'), cost: [null, { wood: 65, stone: 50, gold: 45 }, { stone: 95, gold: 80 }],    hp: [165, 370, 830],  range: 7.6, dmg: 4, every: 1.9,  hits: [3, 5, 7], tower: true, about: T('Long reach, pierces every army in line', 'Б’є далеко, пробиває всі війська на лінії') },
  { id: 'mangonel', name: 'Mangonel', shown: T('Mangonel', 'Мангонель'), cost: [null, { wood: 70, stone: 85, gold: 40 }, { stone: 115, gold: 90 }],   hp: [165, 370, 830],  range: 6.2, dmg: [2.2, 3.4, 5.2], every: 2.6,  hits: 6, tower: true, about: T('Stones that hit up to 6k of an army at once', 'Камені, що влучають одразу в 6k війська') },
];
const [ARCHERS, BALLISTA] = BRANCHES;
// The town hall stands from the start. Nothing can be upgraded past its level, so it opens each tier for the whole town.
// builds: seconds an upgrade takes, and only then the new tier opens
const HALL_TYPE = { id: 'hall', name: 'Town hall', shown: T('Town hall', 'Ратуша'), cost: [null, { wood: 90, stone: 50, gold: 50 }, { wood: 120, stone: 190, gold: 200 }], hp: [700, 1500, 3000], food: [0.8, 1.2, 1.6], builds: 10, about: T('Opens the next level for everything you own', 'Відкриває наступний рівень для всього міста') };
// The four passages in the wall are open until you build a gate in them. One that falls is gone, and starts again at level I.
const GATE_TYPE = { id: 'gate', name: 'Gate', shown: T('Gate', 'Брама'), cost: [{ wood: 55, stone: 20 }, { wood: 60, stone: 80, gold: 15 }, { stone: 170, gold: 90 }], hp: [600, 1250, 2400], heals: [0.012, 0.015, 0.018], about: T('Lets friends and neutrals through and holds everyone hostile', 'Пропускає друзів і нейтральних, спиняє всіх ворогів') };
// The watchtowers of the houses are archers like yours. They shoot at whoever that house is at war with, and at your raiders. They and the
// castles start at level II, and the news raises all of them to level III once (`fortify` in a beat). spoils: what one is worth to
// those who tear it down.
const WATCH_TYPE = { id: 'watch', name: 'Watchtower', shown: T('Watchtower', 'Сторожова вежа'), hp: ARCHERS.hp, range: ARCHERS.range, dmg: ARCHERS.dmg, every: ARCHERS.every, hits: ARCHERS.hits, spoils: [null, { wood: 30, stone: 25, gold: 50 }, { wood: 30, stone: 40, gold: 80 }] };
// The castles. Raiders and armies at war with the house can hurt them, but only while none of the three watchtowers stands.
// A castle has two ballistas like yours, at whoever storms it. Whoever breaks it gets everything in its stores.
const KEEP_TYPE = { id: 'keep', name: 'Castle', shown: T('Castle', 'Замок'), hp: [null, 1000, 1300], range: BALLISTA.range, dmg: BALLISTA.dmg, every: BALLISTA.every, hits: BALLISTA.hits };
// A camp of bandits in the woods. It is in `camps`, not in `buildings`.
const CAMP_TYPE = { id: 'camp', name: 'Bandit camp', shown: T('Bandit camp', 'Табір розбійників'), hp: 170 };
const TYPE = Object.fromEntries([...BUILDINGS, ...BRANCHES, GATE_TYPE].map(b => [b.id, b]));
const STRENGTH = [1, 1.5, 2.1], REACH = [1, 1.08, 1.16];      // strength and reach at each level
const stat = ({ type, level }, key) => key === 'hp' && !Array.isArray(type.hp) ? type.hp * STRENGTH[level] : key === 'range' ? type.range * REACH[level] : Array.isArray(type[key]) ? type[key][level] : type[key];
const RESOURCES = ['wood', 'stone', 'food', 'gold'];

const CROWN = 0, GREY = 1, THORN = 2, SALT = 3, YOU = -1, BANDITS = 4, BANDIT_COLOR = PALETTE.mode === 'dark' ? '#b0713c' : '#7a4a22';
const colorOf = house => house === BANDITS ? BANDIT_COLOR : HOUSES[house].color;
// Thornspire is greyish black: the theme's magenta was too close to its red, and those two castles face each other.
const SOOT = '#' + new THREE.Color(PALETTE.background).lerp(new THREE.Color(PALETTE.foreground), PALETTE.mode === 'dark' ? 0.12 : 1).multiplyScalar(PALETTE.mode === 'dark' ? 1 : 0.55).getHexString();
// BONDS: what the houses think of each other at the start, as [one, other, from -100 to 100]. Wars and the news move it.
const BONDS = [[CROWN, GREY, -70], [CROWN, THORN, -45], [THORN, SALT, -45], [CROWN, SALT, 5], [GREY, THORN, 0], [GREY, SALT, -5]];
const BOND_WAR = -70, BOND_PEACE = -15;      // a war pushes it down to this, and its end lifts it up to that
// marches: whom it is at war with on day one, null for nobody · rival: whom it hates, war or not
// column: thousands in one army on day one, and how many more by the last day · haste: how long it takes between two armies,
// compared to the others. The war grows by numbers alone, and each house in its own way:
//   Halvern buys a big army at once, but gold does not raise sons · Greymarch starts modest and keeps growing
//   Thornspire has only its sworn few, until the news brings it a foreign army · Saltreach sends small bands, often
// stock: what lies in its castle on day one, and what its land brings again when it is spent or robbed
// sells, buys: goods it trades, and for what part of their worth. A house buys for less than anyone sells, so nobody gets rich by
// carting goods in a circle · market: what its traders say
// rulers: who sits in the castle, as [name, title, 'f' for a woman]. The story moves on to the next one with `ruler`.
const HOUSES = [
  { name: 'Halvern',    color: PALETTE.yellow,  marches: 1, rival: 1, column: [11, 12], haste: 1.05, stock: { wood: 30, stone: 90, food: 40, gold: 180 }, sells: { stone: 1 }, buys: { food: 0.62, wood: 0.62 }, market: T('The desert gives sandstone and nothing to eat. Its traders pay better than anyone.', 'Пустеля дає піщаник, але не дає їжі. Тутешні купці платять найкраще.'), rulers: [[both(() => T('Odile', 'Оділь')), T('Queen Regent', 'Королева-регентка'), 'f'], [both(() => T('Tancred', 'Танкред')), T('Cousin of the dead regent', 'Кузен мертвої регентки')]], card: T('The queen regent, rich and hated. At war with Greymarch from the first day, and Thornspire wants its throne.', 'Королева-регентка, багата й ненависна. Від першого дня воює з Ґреймарчем, а Торнспайр хоче її трон.') },
  { name: 'Greymarch',  color: PALETTE.blue,    marches: 0, rival: 0, column: [8, 18], haste: 1.1, stock: { wood: 60, stone: 140, food: 50, gold: 70 }, sells: { stone: 0.8 }, buys: { food: 0.5, wood: 0.5 }, market: T('The mountains have more stone than anyone could stack, and a long winter to feed people through.', 'У горах каменю більше, ніж можна скласти, а зима довга, і людей треба годувати.'), rulers: [[both(() => T('Edda Rusk', 'Едда Раск')), T('Marshal of the Wall Fort', 'Маршалка Стінної фортеці'), 'f']], card: T('The old wall fort of the north. Slow to anger, and already at war with Halvern.', 'Стара фортеця на північній стіні. Гнівається нескоро, але вже воює з Галверном.') },
  { name: 'Thornspire', color: SOOT,            marches: null, rival: 0, column: [4, 14], haste: 1, stock: { wood: 60, stone: 40, food: 150, gold: 70 }, sells: { food: 0.8 }, buys: { stone: 0.5, wood: 0.5 }, market: T('The meadows feed half the realm. An exile with a claim is always building something.', 'Луки годують пів королівства. Вигнанка з правом на трон завжди щось будує.'), rulers: [[both(() => T('Isaura', 'Ізаура')), T('The exiled heir', 'Спадкоємиця-вигнанка'), 'f']], card: T('The exiled heir and her sworn few. At peace for now, with a claim on Halvern and Saltreach watching.', 'Спадкоємиця-вигнанка та жменька її вірних. Поки що живе в мирі, але має право на Галверн, і Солтріч не зводить з неї очей.') },
  { name: 'Saltreach',  color: PALETTE.red,     marches: null, rival: 2, column: [5, 11], haste: 0.7, stock: { wood: 140, stone: 30, food: 60, gold: 90 }, sells: { wood: 0.8 }, buys: { food: 0.5, stone: 0.5 }, market: T('Ship timber, straight and dry. Nobody asks whose ships it came from.', 'Корабельний ліс, рівний і сухий. Ніхто не питає, з чиїх він кораблів.'), rulers: [[both(() => T('Dunstan Marr', 'Данстан Марр')), T('High Captain of the Coast', 'Верховний капітан узбережжя')]], card: T('Raiders of the drowned coast. At peace today, no friend of Thornspire, and for sale tomorrow.', 'Загарбники із затопленого берега. Сьогодні в мирі, Торнспайру не друзі, а завтра продадуться будь-кому.') },
];
