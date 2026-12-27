'use strict';

// ---- The war report ------------------------------------------------------------------------
// What happened, minute by minute, for the player to copy after a round or from the pause screen. It stays on
// this computer. `row` is the minute being counted.
// All times in it are those of the player's clock at 1×, like everywhere on the screen. `played` counts the seconds it really took.
const REPORT_EVERY = 120 * RULES.pace;
let report;
const newRow = () => ({ soldiers: [0, 0, 0, 0], towers: [0, 0, 0, 0], guards: 0, raiders: 0, sent: [0, 0, 0, 0], landed: [0, 0, 0, 0], loot: [0, 0, 0, 0] });
const newReport = (from = 0) => ({ rows: [], notes: [], row: newRow(), played: 0, next: (Math.floor(from / REPORT_EVERY) + 1) * REPORT_EVERY });
// The name of a gate for the player, or of its passage while no gate stands there.
function gateName(g) {
  const where = `${g.z < 0 ? 'північно' : 'південно'}-${g.x < 0 ? 'західн' : 'східн'}`;
  return T(g.broken ? label(g).replace('gate', 'passage') : label(g), g.broken && !g.falling ? where + 'ий прохід' : where + 'а брама');
}
const clockText = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const label = b => b.type === CAMP_TYPE ? 'bandit camp' : b === hall ? 'the town hall' : b.type === KEEP_TYPE ? `castle of ${HOUSES[b.h].name}` : b.type === WATCH_TYPE ? `watchtower of ${HOUSES[b.h].name}` : b.type === GATE_TYPE ? `${b.z < 0 ? 'north' : 'south'} ${b.x < 0 ? 'west' : 'east'} gate` : `${b.type.name} at ${b.c + 1},${b.r + 1}`;
const warClock = () => clockText(time / RULES.pace);
// `say` makes the line, in English whatever the player reads: Daniel pastes the report into a chat about the code.
function note(say) { if (report.notes.length < 400) report.notes.push(`${warClock()} ${inEnglish(say)}`); }
function count(u, lost, by, tower) {
  if (u.house === YOU) report.row[u.raid === null ? 'guards' : 'raiders'] += lost;
  else if (u.house === BANDITS) report.bandits = (report.bandits ?? 0) + (by === YOU ? lost : 0);
  else if (by === YOU) report.row[tower ? 'towers' : 'soldiers'][u.house] += lost;
}
function closeRow() {
  const built = {};
  for (const b of buildings) if (b !== hall) (built[b.type.id] ??= [0, 0, 0])[b.level]++;
  report.rows.push({ ...report.row, t: time, army: armySize(), limit: troopRoom(), stock: [wood, stone, food, gold].map(Math.floor).join('/'), gates: gates.map(g => g.broken ? 'open' : Math.round(g.hp / g.max * 100)).join('/'), hall: Math.max(0, Math.round(hall.hp / hall.max * 100)), relation: relation.map(Math.round), columns: [0, 1, 2, 3].map(h => Math.max(0, ...units.filter(u => u.house === h).map(u => u.troops))), built });
  report.row = newRow();
}
function updateReport() { if (time >= report.next) { closeRow(); report.next += REPORT_EVERY; } }
function reportText() {
  const names = HOUSES.map(h => h.name).join('/'), rows = [...report.rows];
  if (time > (rows.at(-1)?.t ?? 0) + 1) { const kept = report.row; closeRow(); rows.push(report.rows.pop()); report.row = kept; }
  return [`Caught in Between: Lords, war report. All times are minutes and seconds as they pass at 1x.`,
    `Sworn to ${HOUSES[side].name}. ${state === 'won' ? 'Won' : state === 'over' ? 'Lost' : 'Still going'} at ${warClock()}, played in ${clockText(report.played)} without pauses. Renown ${formatScore(score)}.`,
    `Houses in order: ${names}. Troops in thousands.${report.bandits ? ` Bandits killed: ${report.bandits}k.` : ''}`, '',
    'time | troops/room in barracks | wood/stone/food/gold | hall | gates % (towards each house, open: no gate) | relations | biggest column | killed by soldiers | killed by towers | lost guards, raiders | raiders sent | raiders arrived | goods looted | buildings (level I, II, III)',
    ...rows.map(w => [clockText(w.t / RULES.pace), `${w.army}/${w.limit}`, w.stock, w.hall + '%', w.gates, w.relation.join('/'), w.columns.join('/'), w.soldiers.join('/'), w.towers.join('/'), `${w.guards}, ${w.raiders}`, w.sent.join('/'), w.landed.join('/'), w.loot.join('/'), Object.entries(w.built).map(([k, n]) => `${k} ${n.join('-')}`).join(', ')].join(' | ')),
    '', ...report.notes].join('\n');
}
async function copyReport() {
  const text = reportText();
  let done = false;
  try { await navigator.clipboard.writeText(text); done = true; } catch {
    const box = document.createElement('textarea');
    box.value = text; document.body.append(box); box.select();
    try { done = document.execCommand('copy'); } catch {}
    box.remove();
  }
  for (const el of document.querySelectorAll('.report')) { el.lastElementChild.textContent = done ? T('Report copied', 'Звіт скопійовано') : T('Could not copy', 'Не вдалося скопіювати'); setTimeout(() => { el.lastElementChild.textContent = T('Copy war report', 'Скопіювати звіт про війну'); }, 2000); }
}
for (const el of document.querySelectorAll('.report')) el.addEventListener('click', copyReport);
