'use strict';

// ---- Ravens ---------------------------------------------------------------------------
// The player sends a raven to a house, it arrives, and only then three offers show up. All times are game seconds.
const RAVENS = {
  start: 3, most: 3, every: 84,        // ravens at the start, at most, and the time until a new one is trained. 3 is for testing
  flight: 9,
  wants: 150,                          // how long a house wants the same gift
  gold: [60, 60], pigs: [40, 50], grain: [4, 3], fast: 90,      // what gifts cost. Grain is food for thousands of soldiers, missing for `fast` seconds
  wanted: 25, unwanted: 12,            // what a gift is worth to them
  dowry: [90, 90], wedding: 60, jilted: -20, jealous: -20,      // a marriage: its price, a yes, a no, and what their enemies think of it
  halt: 80, toll: [70, 60], insult: -20,                       // a threat: how long armies stay home, what a neutral house pays, the price of failing
  // A favour: early ones ask little and pay little, late ones ask and pay more. In 3 game minutes a simple defence kills
  // about 1.6 columns of a hostile house early in the war and 2.7 late, and a good player far more. So these are a real task, but a fair one.
  favourTime: 180, favourWins: [20, 20], favourPays: [80, 120], broken: [-5, -10],
  hunted: [1.1, 0.65], spared: [0.35, 0.35],           // how many columns of its enemy a favour asks for: of a hostile house, of a peaceful one
  lend: [90, 70], feast: 6, feastTime: 120, begging: -8,        // what friends give, and how they like being asked in vain
};
// What each house likes to get, in turns. Famine makes everyone want grain.
const WANTS = [['pigs', 'grain'], ['pigs', 'gold', 'grain'], ['gold', 'grain'], ['grain', 'gold']];
const GOODS = { gold: 'A chest of gold', pigs: 'A herd of pigs', grain: 'Wagons of grain' };

// What the answers say. {who} rules {house}, {foe} is its enemy.
const ANSWERS = {
  gift: {
    yes: ['A welcome gift', '{who} had it carried through the whole castle, so everyone could see it.', ['cart']],
    no: ['Not even a thank you', '{house} kept the gift and sent back an empty wagon.', ['scroll']],
  },
  marriage: {
    yes: ['A wedding at the Crossing', 'Your cousin marries into {house}. {who} danced, badly, until dawn.', ['wedding']],
    no: ['Left at the altar', '{who} read your proposal aloud at dinner. The laughter lasted until dessert.', ['scroll']],
  },
  threat: {
    yes: ['They believed you', '{who} counted your soldiers twice and kept the gate shut.', ['camp']],
    no: ['They called your bluff', '{who} nailed your letter to the gate and opened it.', ['march']],
  },
  toll: {
    yes: ['They paid', '{who} would rather pay for the road than fight for it.', ['cart']],
    no: ['They called your bluff', '{who} sent your letter back with every spelling mistake marked.', ['scroll']],
  },
  favour: {
    yes: ['A deal in blood', '{who} wants fewer soldiers of {foe} alive. The clock is running.', ['rider']],
    no: ['', '', []],
  },
  gold: {
    yes: ['A friend in need', '{who} sent a cart and asked no questions.', ['cart']],
    no: ['The chests are empty', '{who} says the war is costing everyone, and friends most of all.', ['scroll']],
  },
  grain: {
    yes: ['Bread for the Crossing', 'Wagons of grain from {house} are on your road.', ['convoy']],
    no: ['Nothing to spare', '{who} has hungry soldiers too.', ['scroll']],
  },
  help: {
    yes: ['Riders at the gate', '{who} read half your letter and was already shouting for a horse.', ['rider']],
    no: ['Not today', '{who} wishes you luck. Only luck.', ['scroll']],
  },
};
