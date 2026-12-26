'use strict';

// =============================================================================
// THE GAME — Caught in Between: Lords
// Tune the war in RULES, BUILDINGS and STORY; everything below them follows.
// =============================================================================
const RULES = {
  startGold: 170, hallIncome: 1.3, hallFood: 8, hallHp: 700,
  pace: 0.7,                 // game seconds per real second at 1×; every other time here is in game seconds
  storyLength: 740,          // seconds until the war ends and you win
  rumourLead: 30,            // seconds a rumour runs ahead of its news
  grievance: 90,             // seconds after news angers a house in which nothing you do can calm it
  friendlyAt: 30, hostileAt: -30, towersAt: -55, everythingAt: -80,   // where a relation changes behaviour
  swornFloor: 40,            // the house you swore to never drops below this
  raidGold: 7, store: 140, refill: 0.6,   // gold one thousand raiders can carry off, what a castle holds, and what it regains a second
  raidAnger: 1.5, raidCheer: 0.4,   // per thousand that reaches a castle
  firstBlood: -40,           // where a neutral house lands once your raiders fight its soldiers
  forgetAfter: 20, forget: 0.2,   // this long after the last raid or fight with raiders, a house forgives that much raid anger a second
  bounty: 2, killCheer: 0.2, // per thousand hostile troops you kill on your land
  cheerLimit: 50,            // thanks for your deeds stop here, so the news still matters
  front: 4,                  // thousands that fight at once on each side; the rest wait behind and step forward
  soldierSpeed: 2.1,
  siege: [2, 10],            // how hard soldiers hit buildings: rams and ladders arrive as the war goes on
  siegeSeconds: 10, siegeMore: 1,   // how long a stack keeps attacking buildings, and how much longer per thousand
  moveCost: 0.2, sellBack: 0.6,
  soldierHp: 12, soldierDmg: 2.2,   // one thousand, whoever they serve: 1k is worth 1k all war long
  // The other houses' columns on day one, and how much is added by the last day. The war grows by numbers alone.
  column: [8, 24], every: [30, -4],
  gather: [0, 4, 8, 12, 18, 24],   // how many thousand a barracks can wait for, up to what it keeps, before it opens its doors; 0 sends everyone out at once
};

// Three values in a list are levels I, II and III; see stat(). Every upgrade also adds reach and strength.
// hits: thousands of a stack one shot lands on · boost, heal: a beacon's help · keeps: thousands of its soldiers alive
// at once · trains: seconds for one thousand · skill: how tough they are
const BUILDINGS = [
  { id: 'archer',   name: 'Archers',  cost: 50,  hp: 70,  range: 4.7, dmg: 2.5, every: [0.55, 0.34, 0.23], hits: 1, tower: true, about: 'Quick arrows, each hits 1k' },
  { id: 'ballista', name: 'Ballista', cost: 90,  hp: 65,  range: 7.6, dmg: 6.5, every: 1.9,  hits: [3, 5, 7], tower: true, about: 'Long reach, pierces every army in line' },
  { id: 'mangonel', name: 'Mangonel', cost: 110, hp: 65,  range: 6.2, dmg: [3.5, 5.6, 8.4], every: 2.6,  hits: 6, tower: true, about: 'Stones that hit up to 6k of an army at once' },
  { id: 'tar',      name: 'Tar pit',  cost: 70,  hp: 80,  range: 3.5, dmg: [0.25, 0.4, 0.6], every: 0.5, tower: true, about: 'Slows and burns whole armies near it' },
  { id: 'beacon',   name: 'Beacon',   cost: 80,  hp: 60,  range: 4.6, boost: [1.35, 1.5, 1.65], heal: [1, 1.6, 2.4], tower: true, about: 'Towers near it shoot faster, everyone heals' },
  { id: 'farm',     name: 'Farm',     cost: 60,  hp: 60,  feeds: [4, 7, 10], about: 'Food for more soldiers' },
  { id: 'mine',     name: 'Mine',     cost: 85,  hp: 70,  brings: [1.15, 1.84, 2.76], about: 'Steady gold, only on ore' },
  { id: 'barracks', name: 'Barracks', cost: 120, hp: 130, keeps: [12, 18, 24], trains: [3.6, 2.4, 1.8], skill: [1, 1.45, 2], about: 'Trains soldiers and replaces the fallen' },
];
const TYPE = Object.fromEntries(BUILDINGS.map(b => [b.id, b]));
const UPGRADE = [0.8, 1.3], STRENGTH = [1, 1.5, 2.1], REACH = [1, 1.08, 1.16];      // cost of the next level; strength and reach at each
const stat = ({ type, level }, key) => key === 'hp' ? type.hp * STRENGTH[level] : key === 'range' ? type.range * REACH[level] : Array.isArray(type[key]) ? type[key][level] : type[key];

const CROWN = 0, GREY = 1, THORN = 2, SALT = 3, YOU = -1;
// Thornspire is greyish black: the theme's magenta was too close to its red, and those two castles face each other.
const SOOT = '#' + new THREE.Color(PALETTE.background).lerp(new THREE.Color(PALETTE.foreground), PALETTE.mode === 'dark' ? 0.12 : 1).multiplyScalar(PALETTE.mode === 'dark' ? 1 : 0.55).getHexString();
// rulers: who sits in the castle, as [name, title]. The story moves on to the next one with `ruler`.
const HOUSES = [
  { name: 'Halvern',    color: PALETTE.yellow,  marches: 1, rulers: [['Odile', 'Queen Regent'], ['Tancred', 'Cousin of the dead regent']], card: 'The queen regent, rich and hated. Greymarch and Thornspire are your enemies from the first day.' },
  { name: 'Greymarch',  color: PALETTE.blue,    marches: 0, rulers: [['Edda Rusk', 'Marshal of the Wall Fort']], card: 'The old wall fort of the north. Slow to anger, and already at war with Halvern.' },
  { name: 'Thornspire', color: SOOT,            marches: 0, rulers: [['Isaura', 'The exiled heir']], card: 'The exiled heir and her sworn few. Small now, with Halvern and Saltreach against you.' },
  { name: 'Saltreach',  color: PALETTE.red,     marches: 2, rulers: [['Dunstan Marr', 'High Captain of the Coast']], card: 'Raiders of the drowned coast. They fight Thornspire today and whoever pays tomorrow.' },
];
