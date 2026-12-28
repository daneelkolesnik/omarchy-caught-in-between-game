'use strict';

// ---- The last war: fighting on after the peace, until one side has no castle left ----------------
// lastWar is null, or { yours, theirs }: the houses on each side. The sides are drawn once, when the story ends, and hold.
let lastWar = null;

// Your side is the house you are sworn to and every friend who is not at war with it. A neutral house that fights your enemies joins
// you too. Everybody else who still has a castle stands against you.
function lineUp() {
  const up = [0, 1, 2, 3].filter(stands), yours = up.filter(h => h === side), fits = h => !yours.includes(h) && !yours.some(o => foes(h, o));
  for (const h of up.filter(friendly).sort((a, b) => relation[b] - relation[a])) if (fits(h)) yours.push(h);
  const sure = up.filter(h => anger(h) > 0);
  for (const h of up) if (anger(h) === 0 && !friendly(h) && fits(h) && sure.some(o => foes(h, o))) yours.push(h);
  return { yours, theirs: up.filter(h => !yours.includes(h)) };
}
const sideNames = some => nms(some);
const canFightOn = () => state === 'won' && !lastWar && lineUp().theirs.length > 0;
const opposing = (a, b) => (lastWar.yours.includes(a) && lastWar.theirs.includes(b)) || (lastWar.yours.includes(b) && lastWar.theirs.includes(a));
const across = h => (lastWar.yours.includes(h) ? lastWar.theirs : lastWar.yours).filter(stands);
// Whom a house marches on: an enemy castle. When you have no ally left with a castle, your enemies come for your hall.
function lastTarget(h) {
  const open = across(h);
  return open.includes(houses[h].marches) ? houses[h].marches : open[0] ?? (lastWar.theirs.includes(h) ? YOU : null);
}
// Spreads the armies over the enemy castles, again whenever one falls.
function aimArmies() {
  if (!lastWar) return;
  for (const h of [...lastWar.theirs, ...lastWar.yours].filter(stands)) {
    const open = across(h), crowd = k => houses.filter((o, i) => i !== h && stands(i) && o.marches === k && opposing(i, k)).length;
    if (open.length && !open.includes(houses[h].marches)) houses[h].marches = open.sort((a, b) => crowd(a) - crowd(b))[0];
  }
}
// Nobody has endless sons. The first months of the last war are the hardest, then it belongs to whoever still marches.
const weariness = () => lastWar ? Math.max(RULES.weary[1], 1 - (1 - RULES.weary[1]) * (time - lastWar.since) / RULES.weary[0]) : 1;
// How many are left on the walls: the towers and castles of your enemies shoot slower and slower. Your allies hold theirs.
const crewOf = h => lastWar?.theirs.includes(h) ? weariness() : 1;
// The bars still move, but nobody changes sides any more.
const holdSide = (h, value) => !lastWar ? value : lastWar.yours.includes(h) ? Math.max(value, RULES.friendlyAt) : lastWar.theirs.includes(h) ? Math.min(value, RULES.hostileAt) : value;

function fightOn() {
  if (!canFightOn()) return;
  lastWar = { ...lineUp(), since: time };
  const { yours, theirs } = lastWar;
  beats = []; rumour = null; card = null; truceUntil = 0;
  for (const h of yours) relation[h] = Math.max(relation[h], RULES.friendlyAt + 10);
  for (const h of theirs) relation[h] = Math.min(relation[h], RULES.towersAt);
  for (const house of houses) house.halt = 0;
  for (const w of watch) w.back = 0;
  aimArmies();
  const body = both(() => T(`The peace lasted one evening. ${yours.length ? `${sideNames(yours)} ${yours.length > 1 ? 'stand' : 'stands'} with you` : 'You stand alone'} against ${sideNames(theirs)}, until one side has no castle left.`, `Мир протримався один вечір. ${yours.length ? `${sideNames(yours)} ${yours.length > 1 ? 'стоять' : 'стоїть'} за тебе` : 'Ти стоїш наодинці'} проти ${nms(theirs, 'g')}, доки в однієї зі сторін не лишиться жодного замку.`));
  record('war', null, both(() => T('The last war', 'Остання війна')), body, [], { left: yours.length ? yours : [YOU], right: theirs });
  note(() => `fights on: with ${sideNames(yours) || 'nobody'}, against ${sideNames(theirs)}`);
  show('playing');
  openCard({ kind: 'news', head: both(() => T('The last war', 'Остання війна')), body, picture: ['march'], lines: both(() => [['good', T('You win when the last enemy castle falls', 'Перемога, коли впаде останній ворожий замок')], ['bad', T('You lose if your hall falls. Without allies, every enemy marches on it', 'Поразка, якщо впаде твоя ратуша. Без союзників усі вороги йдуть на неї')], ['plain', T('No house mends or rebuilds anything any more, so every tower you tear down stays down', 'Жоден дім більше нічого не лагодить і не відбудовує, тож повалена вежа вже не постане')], ['plain', T('The houses are running out of people: month by month their armies get smaller, and enemy towers and castles shoot slower', 'У домів закінчуються люди: щомісяця їхні війська меншають, а ворожі вежі й замки стріляють повільніше')], ['plain', T('No more news: the sides stay as they are', 'Вістей більше не буде: сторони лишаються, як є')]]) });
  sound(196, 0.5, 'triangle', 196, 0.16); sound(294, 0.7, 'triangle', 294, 0.12);
}
function checkLastWar() {
  if (!lastWar || state !== 'playing' || lastWar.theirs.some(stands)) return;
  card = null; score += 1500;
  endRound(true, { title: T('The last castle has fallen', 'Останній замок упав'), detail: T(`Nobody is left to march through the Crossing against you. The war took ${warClock()}, and your hall outlived it. Renown ${formatScore(score)}.`, `Більше нікому йти на тебе крізь Перехрестя. Війна тривала ${warClock()}, і твоя ратуша її пережила. Слава ${formatScore(score)}.`) });
}
