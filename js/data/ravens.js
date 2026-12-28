'use strict';

// ---- Ravens ---------------------------------------------------------------------------
// The player sends a raven to a house, it arrives, and only then three offers show up. All times are game seconds.
const RAVENS = {
  start: 3, most: 3, every: 54,        // ravens at the start, at most, and the time until a new one is trained. 3 is for testing
  flight: 6,
  wants: 150,                          // how long a house wants the same gift
  gifts: { gold: { gold: [60, 60] }, pigs: { food: [35, 25], gold: [15, 15] }, grain: { food: [50, 50] } },      // what gifts cost
  wanted: 25, unwanted: 12,            // what a gift is worth to them
  dowry: [90, 90], wedding: 60, jilted: -20, jealous: -20,      // a marriage: its price, a yes, a no, and what their enemies think of it
  halt: 80, toll: [70, 60], insult: -20,                       // a threat: how long armies stay home, what a neutral house pays, the price of failing
  // A favour: early ones ask little and pay little, late ones ask and pay more. In 3 game minutes a simple defence kills
  // about 1.6 columns of a hostile house early in the war and 2.7 late, and a good player far more. So these are a real task, but a fair one.
  favourTime: 180, favourWins: [20, 20], favourPays: [80, 120], broken: [-5, -10],
  hunted: [1.1, 0.65], spared: [0.35, 0.35],           // how many columns of its enemy a favour asks for: of a hostile house, of a peaceful one
  lend: [90, 70], feast: [100, 80], begging: -8,        // the gold and food friends give, and how they like being asked in vain
};
// What each house likes to get, in turns. Famine makes everyone want grain.
const WANTS = [['pigs', 'grain'], ['pigs', 'gold', 'grain'], ['gold', 'grain'], ['grain', 'gold']];
const GOODS = { gold: titled('A chest of gold', 'Скриня золота'), pigs: titled('A herd of pigs', 'Стадо свиней'), grain: titled('Wagons of grain', 'Вози із зерном') };

// What the answers say. {who} rules {house}, {foe} is its enemy.
const ANSWERS = {
  gift: {
    yes: [T('A welcome gift', 'Бажаний дар'), T('{who} had it carried through the whole castle, so everyone could see it.', '{who} {звелів|звеліла} пронести його через увесь замок, щоб побачили всі.'), ['cart']],
    no: [T('Not even a thank you', 'Навіть не подякували'), T('{house} kept the gift and sent back an empty wagon.', '{house} лишив дар собі й відіслав назад порожнього воза.'), ['scroll']],
  },
  marriage: {
    yes: [T('A wedding at the Crossing', 'Весілля на Перехресті'), T('Your cousin marries into {house}. {who} danced, badly, until dawn.', 'Твоя кузина виходить заміж у дім {house}. {who} {танцював|танцювала}, хоч і кепсько, до світанку.'), ['wedding']],
    no: [T('Left at the altar', 'Самотність біля вівтаря'), T('{who} read your proposal aloud at dinner. The laughter lasted until dessert.', '{who} {зачитав|зачитала} твою пропозицію вголос за вечерею. Сміялися до самого десерту.'), ['scroll']],
  },
  threat: {
    yes: [T('They believed you', 'Тобі повірили'), T('{who} counted your soldiers twice and kept the gate shut.', '{who} двічі {перелічив|перелічила} твоїх воїнів і не {відчинив|відчинила} брами.'), ['camp']],
    no: [T('They called your bluff', 'Твій блеф розкрито'), T('{who} nailed your letter to the gate and opened it.', '{who} {прибив|прибила} твого листа до брами й {відчинив|відчинила} її.'), ['march']],
  },
  toll: {
    yes: [T('They paid', 'Вони заплатили'), T('{who} would rather pay for the road than fight for it.', '{who} воліє заплатити за дорогу, ніж битися за неї.'), ['cart']],
    no: [T('They called your bluff', 'Твій блеф розкрито'), T('{who} sent your letter back with every spelling mistake marked.', '{who} {повернув|повернула} твого листа, позначивши кожну помилку.'), ['scroll']],
  },
  favour: {
    yes: [T('A deal in blood', 'Угода на крові'), T('{who} wants fewer soldiers of {foe} alive. The clock is running.', '{who} хоче, щоб {foe} мав менше живих воїнів. Час пішов.'), ['rider']],
    no: ['', '', []],
  },
  gold: {
    yes: [T('A friend in need', 'Друг у біді'), T('{who} sent a cart and asked no questions.', '{who} {прислав|прислала} воза й нічого не {питав|питала}.'), ['cart']],
    no: [T('The chests are empty', 'Скрині порожні'), T('{who} says the war is costing everyone, and friends most of all.', '{who} каже, що війна дорого коштує всім, а друзям найдорожче.'), ['scroll']],
  },
  grain: {
    yes: [T('Bread for the Crossing', 'Хліб для Перехрестя'), T('Wagons of grain from {house} are on your road.', '{house} прислав вози із зерном, вони вже на твоїй дорозі.'), ['convoy']],
    no: [T('Nothing to spare', 'Нічим поділитися'), T('{who} has hungry soldiers too.', '{who} теж має голодних воїнів.'), ['scroll']],
  },
  help: {
    yes: [T('Riders at the gate', 'Вершники біля брами'), T('{who} read half your letter and was already shouting for a horse.', '{who} {прочитав|прочитала} пів листа й уже {гукав|гукала}, щоб сідлали коня.'), ['rider']],
    no: [T('Not today', 'Не сьогодні'), T('{who} wishes you luck. Only luck.', '{who} бажає тобі удачі. Тільки удачі.'), ['scroll']],
  },
};
