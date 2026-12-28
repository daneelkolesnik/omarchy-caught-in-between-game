'use strict';

// ---- History: rumours, news and wars, newest first -----------------------------------------
// An entry is { t, kind, icon, head, body, lines, picture }. The picture is that of its card, as in PICTURES. kind: 'rumour', 'news' or 'war'.
// The texts are in both languages, see both() in words.js. A war has `left` and `right`, the houses on
// each side with whoever declared it first, instead of an icon. js/looks/history.js draws them on the timeline.
let chronicle = [], logOpen = false, _chosenEvent = 0;
function record(kind, icon, head, body, lines = [], more = {}) { chronicle.unshift({ t: time, kind, icon, head, body, lines, ...more }); }

// The old king died in November 612. A month is `RULES.month` game seconds, so the black harvest falls into September.
const MONTHS = T(['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], ['Січень', 'Лютий', 'Березень', 'Квітень', 'Травень', 'Червень', 'Липень', 'Серпень', 'Вересень', 'Жовтень', 'Листопад', 'Грудень']);
const dateAt = t => { const n = 10 + Math.floor(t / RULES.month); return [MONTHS[n % 12], 612 + Math.floor(n / 12)]; };

// Which picture on the timeline stands for a scene on a card.
const EVENT_ICONS = {
  whisper: 'whisper', door: 'whisper', scroll: 'letter', inn: 'cup', cart: 'wheel', convoy: 'wheel', sails: 'ship', landing: 'ship', wreck: 'ship', shore: 'ship',
  wedding: 'ring', dress: 'ring', graves: 'skull', sickbed: 'skull', murder: 'skull', well: 'skull', burning: 'flame', refugees: 'flame', forge: 'swords', march: 'swords',
  harvest: 'wheat', mill: 'wheat', crown: 'crown', rider: 'horseshoe', camp: 'tent', castle: 'tower', rebuilt: 'tower', ruin: 'ruin', council: 'pact', oath: 'pact',
};
const iconOf = picture => EVENT_ICONS[picture?.[0]] ?? 'letter';

// Writes down every war that began since `was`, the list of whom each house marched on. `order`: who moved first.
// Houses that attack the same enemy stand together unless they hate each other, and so do allies who fight in the same turn.
function recordWars(was, order = []) {
  const all = [0, 1, 2, 3], told = [];
  for (const h of new Set([...order, ...all])) {
    const target = houses[h].marches;
    if (target === null || target === was[h] || was[target] === h || !foes(h, target)) continue;
    if (told.some(w => (w.left.includes(h) && w.right.includes(target)) || (w.left.includes(target) && w.right.includes(h)))) continue;
    const left = [h], right = [target], bond = (k, some) => Math.min(...some.map(o => houses[k].bonds[o]));
    const joins = (k, own, others) => houses[k].might > 0 && !own.some(o => foes(k, o)) && bond(k, own) > -30 && others.some(o => foes(k, o));
    for (let n = 0; n < 3; n++) for (const k of all) {
      if (left.includes(k) || right.includes(k)) continue;
      if (joins(k, left, right)) left.push(k);
      else if (joins(k, right, left)) right.push(k);
      else if (bond(k, left) >= 30 && warsOf(k).length) { left.push(k); }      // an ally with a war of its own: its enemy follows
    }
    told.push({ left, right });
    const names = some => list(some.map(o => HOUSES[o].name), 'and');
    const deeds = () => all.filter(k => houses[k].marches !== null && foes(k, houses[k].marches) && [...left, ...right].includes(k)).map(k => T(`${HOUSES[k].name} marches on ${HOUSES[houses[k].marches].name}.`, `${nm(k)} іде на ${nm(houses[k].marches, 'a')}.`));
    record('war', null, both(() => T(`${names(left)} against ${names(right)}`, `${nms(left)} проти ${nms(right, 'g')}`)), both(() => deeds().join(' ')), [], { left, right });
  }
}

// The overlay holds time while it is open, like a card.
function openHistory(on) { logOpen = on && state === 'playing' && !card; _chosenEvent = 0; sound(on ? 520 : 440, 0.06, 'triangle', on ? 660 : 380, 0.06); }
function historyInput() {
  const step = (wasPressed('left') ? 1 : 0) - (wasPressed('right') ? 1 : 0);      // the list runs from new to old, the line from old to new
  if (step) _chosenEvent = THREE.MathUtils.clamp(_chosenEvent + step, 0, chronicle.length - 1);
  if (wasPressed('log') || wasPressed('action')) openHistory(false);
}
