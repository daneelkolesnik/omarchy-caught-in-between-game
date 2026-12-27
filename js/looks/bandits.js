'use strict';

// ---- Camps in the woods: looks only ---------------------------------------------------------
const HIDE = mix(PALETTE.background, '#a9855a', dark ? 0.72 : 0.85), POLE = mix(PALETTE.background, '#6b4526', dark ? 0.85 : 1);
// Patched tents round a fire. The more bandits, the more tents, then a fence of stakes and a lookout.
function buildCamp(level) {
  const g = new THREE.Group(), tent = (x, z, r, turn, color) => { roof(g, mat(color), r, r * 1.35, x, 0, z, 5, turn); roof(g, mat(mix(color, '#000000', 0.65)), r * 0.36, r * 0.75, x + Math.sin(turn) * r * 0.55, 0, z + Math.cos(turn) * r * 0.55, 3, turn); drum(g, mat(POLE), 0.03, 0.03, 0.35, x, r * 1.25, z, 4); };
  const around = [[-1.35, -0.75], [1.3, -0.85], [0.1, -1.6], [-1.6, 0.75], [1.65, 0.6]];
  around.slice(0, 3 + level).forEach(([x, z], i) => tent(x, z, 0.62 + (i % 2) * 0.12, Math.atan2(-x, -z), [HIDE, mix(HIDE, BANDIT_COLOR, 0.5), mix(HIDE, COLORS.shade, 0.35)][i % 3]));
  for (let i = 0; i < 3; i++) { const log = put(g, geo('Cylinder', 0.06, 0.06, 0.6, 5), mat(POLE), 0, 0.07, 0.1); log.rotation.set(Math.PI / 2, 0, i * 1.05); }
  for (let i = 0; i < 6; i++) put(g, geo('Dodecahedron', 0.09, 0), mat(COLORS.stone), Math.cos(i * 1.05) * 0.4, 0.05, 0.1 + Math.sin(i * 1.05) * 0.4);
  g.fire = put(g, geo('Cone', 0.17, 0.5, 5), mat(PALETTE.orange, dark ? 1.4 : 0.6), 0, 0.3, 0.1);
  box(g, mat(COLORS.wood), 0.34, 0.24, 0.26, 0.85, 0, 0.35, 0.4); box(g, mat(HIDE), 0.28, 0.2, 0.24, 0.62, 0, 0.62, 0.9);
  if (level) for (let i = 0; i < 17; i++) { const a = i / 17 * 6.28 + 0.2; if (Math.sin(a) > 0.86) continue; const s = drum(g, mat(POLE), 0.02, 0.07, 0.62 + (i % 3) * 0.1, Math.cos(a) * 2.35, 0, Math.sin(a) * 2.35, 5); s.rotation.set(Math.sin(a) * 0.16, 0, -Math.cos(a) * 0.16); }
  if (level === 2) { for (const [x, z] of [[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]]) drum(g, mat(POLE), 0.04, 0.05, 1.7, 2 + x, 0, -1.7 + z, 4); box(g, mat(COLORS.wood), 0.85, 0.08, 0.85, 2, 1.7, -1.7); roof(g, mat(HIDE), 0.65, 0.45, 2, 2.25, -1.7, 4, 0.78); for (const x of [-0.35, 0.35]) box(g, mat(POLE), 0.05, 0.55, 0.05, 2 + x, 1.75, -1.7); }
  return g;
}
const _campModels = new Map();
let _campSmoke = 0;
function drawCamps(dt) {
  const puff = _t > _campSmoke && state === 'playing' && speed > 0;
  if (puff) _campSmoke = _t + 0.5;
  for (const [id, m] of _campModels) if (!camps.some(c => c.id === id)) { scene.remove(m.model); _campModels.delete(id); }
  for (const c of camps) {
    let m = _campModels.get(c.id);
    if (m?.level !== c.level) { if (m) scene.remove(m.model); m = { level: c.level, model: buildCamp(c.level) }; m.model.scale.setScalar(1.12); scene.add(m.model); _campModels.set(c.id, m); }
    m.model.visible = state !== 'title';
    m.model.position.set(c.x + (c.shaken > 0 ? Math.sin(_t * 90) * 0.05 : 0), 0, c.z);
    m.model.fire.scale.set(1 + Math.sin(_t * 11) * 0.15, 1 + Math.sin(_t * 8 + 1) * 0.25, 1);
    if (puff) burst(c.x, 1, c.z + 0.1, COLORS.stoneHex, 1, 0.5);
  }
}
// The panel of a camp, in the place of the panel of a building.
function drawCampPanel(c, button) {
  const out = campSize(c) - c.men, price = buyOff(c), { blame } = c, loot = Object.values(c.loot).some(Boolean);
  const key = [c.id, c.men, out, price, gold >= price, blame && Math.ceil((blame.until - time) / RULES.pace), lootWords(c), allBarracks().map(b => b.camp).join()].join(), panel = $('sel');
  if (panel.dataset.key === key) return;
  panel.dataset.key = key;
  panel.children[0].textContent = CAMP_TYPE.shown;
  panel.children[1].textContent = blame ? T(`The goods of ${HOUSES[blame.house].name} lie here. Bring them back in time, or it turns on you.`, `Тут лежить товар дому ${nm(blame.house)}. Поверни його вчасно, бо дім обернеться проти тебе.`) : T('They rob carts on this road and plunder what you own outside the wall. In time there will be more of them.', 'Вони грабують вози на цій дорозі й усе твоє за муром. З часом їх більшає.');
  const facts = [[T('In the camp', 'У таборі'), c.men + 'k'], [T('Out robbing', 'На розбої'), out ? out + 'k' : T('nobody', 'нікого')], [T('Stolen goods', 'Вкрадене'), loot ? lootWords(c) : T('nothing yet', 'поки нічого')], ...(blame ? [[T(`${HOUSES[blame.house].name} waits for`, `${nm(blame.house)} чекає ще`), clockText(Math.max(0, blame.until - time) / RULES.pace)]] : [])];
  panel.children[2].innerHTML = facts.map(([name, value]) => `<tr><td>${name}</td><td>${value}</td></tr>`).join('');
  const sent = allBarracks().some(b => b.camp === c.id);
  panel.children[3].innerHTML = button('release', 'R', sent ? T('Send more barracks', 'Послати ще одні казарми') : T('Send the nearest soldiers', 'Послати воїнів'), '', allBarracks().every(b => b.camp === c.id)) + button('move', 'G', T('Pay them to leave', 'Заплатити, щоб пішли'), priceTag({ gold: price }), gold < price);
}
const TENT = '<svg viewBox="0 0 40 47" aria-hidden="true"><path d="M20 6L4 40h32z" fill="' + BANDIT_COLOR + '" stroke="var(--foreground)" stroke-width="1.6"/><path d="M20 20l-6 20h12z" fill="var(--background)"/></svg>';
// One row for each camp, under the favours.
const campRow = c => `<div class="task" data-camp="${c.id}">${TENT}<b>${T('Bandits', 'Розбійники')}</b><span class="left"></span><div class="bar"><i></i></div><span class="done"></span></div>`;
function drawCampRow(c, row) {
  const [, name, left, bar, done] = row.children, { blame } = c, n = campSize(c);
  name.textContent = blame ? T(`Goods of ${HOUSES[blame.house].name}`, `Товар: ${nm(blame.house)}`) : T('Bandits', 'Розбійники');
  left.textContent = blame ? clockText(Math.max(0, blame.until - time) / RULES.pace) : n + 'k'; left.classList.toggle('late', Boolean(blame) && blame.until - time < 40);
  bar.firstElementChild.style.width = Math.min(100, blame ? (blame.until - time) / RULES.bandits.patience * 100 : n / campCap() * 100) + '%';
  done.textContent = blame ? n + 'k' : T(['SW', 'NE', 'SE', 'NW'], ['ПдЗх', 'ПнСх', 'ПдСх', 'ПнЗх'])[zoneOf(c)];
}
function viewCamp(c) { selected = c; viewed = null; mode = null; goal.x = c.x * 0.7; goal.z = c.z * 0.7; keepOnMap(goal); sound(620, 0.04, 'triangle', 700, 0.06); }
