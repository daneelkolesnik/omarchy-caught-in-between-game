'use strict';

// =============================================================================
// DEBUG TOOLKIT: for trying things out while the game runs. "Debug" in the settings or ` (left of 1) opens and closes it.
// To add a tool, add an entry to TOOLS. Its key works only while the panel is open, so pick one the game leaves free: J, K and Y are.
//   values: what it steps through, the first being the game's own · set: applies one · word: how the button shows it
// The panel and every choice are remembered on this computer. A tool that is on stays on while the panel is closed.
// =============================================================================
const debugOpen = () => !$('debug').hidden;
function openDebug(on) { $('debug').hidden = !on; saved.set('debug-open', on); showSettings(); }
{
  const HEADLINES = LANG === 'uk' ? 'Ruslan Display' : 'Germania One';      // the game's own font comes first

  // Pictures a second, counted by the browser and shown twice a second. It sits in the bottom left, above an open panel.
  const meter = document.createElement('div');
  meter.id = 'fps'; meter.hidden = true;
  document.body.append(meter);
  let counted = 0, since = 0;
  function countFrame(now) {
    if (meter.hidden) return;
    counted++;
    if (now - since >= 500) { meter.textContent = `${Math.round(counted * 1000 / (now - since))} FPS`; counted = 0; since = now; }
    requestAnimationFrame(countFrame);
  }
  function showMeter(on) {
    if (on !== meter.hidden) return;
    meter.hidden = !on; meter.textContent = '… FPS'; counted = 0; since = performance.now();
    if (on) requestAnimationFrame(countFrame);
  }
  const corner = ['sel', 'castle'].map($), above = new ResizeObserver(() => { const tall = Math.max(...corner.map(el => el.offsetHeight)); meter.style.bottom = (tall ? tall + 22 : 14) + 'px'; });
  for (const el of corner) above.observe(el);

  const TOOLS = [
    { id: 'fps', key: 'k', name: T('FPS counter', 'Лічильник FPS'), values: [false, true], set: showMeter, word: on => on ? T('On', 'Увімк.') : T('Off', 'Вимк.') },
    {
      id: 'font-' + LANG, key: 'j', name: T('Headline font', 'Шрифт заголовків'),
      values: [...[...document.fonts].map(font => font.family.replace(/"/g, '')), 'System serif'].sort((a, b) => (b === HEADLINES) - (a === HEADLINES)),
      set: font => document.documentElement.style.setProperty('--head', font === 'System serif' ? 'var(--serif)' : `"${font}", var(--serif)`),
    },
  ];

  const panel = document.createElement('div');
  panel.id = 'debug';
  panel.className = 'panel';
  panel.innerHTML = `<div class="dim"><span class="key">\`</span> ${T('Debug panel', 'Налагодження')}</div>`;
  document.body.append(panel);

  for (const tool of TOOLS) {
    const button = panel.appendChild(document.createElement('button'));
    tool.pick = i => {
      tool.at = (i + tool.values.length) % tool.values.length;
      const value = tool.values[tool.at];
      tool.set(value);
      button.innerHTML = `<span><span class="key">${tool.key.toUpperCase()}</span> ${tool.name}</span><span>${tool.word?.(value) ?? value}</span>`;
    };
    tool.next = () => { tool.pick(tool.at + 1); saved.set('debug-' + tool.id, tool.values[tool.at]); };
    tool.pick(Math.max(0, tool.values.indexOf(saved.get('debug-' + tool.id, null))));
    button.onclick = tool.next;
  }

  openDebug(saved.get('debug-open', false));
  addEventListener('keydown', event => {
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.code === 'Backquote') openDebug(!debugOpen());
    else if (debugOpen()) TOOLS.find(tool => tool.key === keyBinding(event))?.next();
  });
}

// For tests: #debug=1 hands the insides of the game to the browser console.
if (launchParam('debug') !== null) window.CIB = { models, scene, buildGate, raiseGate, apart, zoneOf, onDryLand, buildWatchtower, buildOutworks, buildCastle, hallTier, get keeps() { return keeps; }, fellKeep, fellWatch, targetOf, gain, inWalls, inLand, nodeCells, get watch() { return watch; }, GATES, set time(t) { time = t; }, act, setFocus(b) { selected = b; }, upgradeCost, canPay, routeFrom, zoomTo, offersFor, applyEffects, sendRaven, chooseOffer, sayNothing, ravenBlock, get ravens() { return ravens; }, set relation(r) { relation = r; }, openCard, showClip, viewCastle, get viewed() { return viewed; }, PICTURES, forecast, outcome, get card() { return card; }, get chronicle() { return chronicle; }, recordWars, record, openHistory, dateAt, get beats() { return beats; }, moodOf, update, STORY, get s() { return { time, gold, wood, stone, gates, truceUntil, relation, houses, units, buildings, hall, score, state, rumour, side }; }, simulate, packRound, unpackRound, modernize, addUnit, hitStack, reportText, RULES, ARMS, CASTLES, blockedCells, view, goal, cellPos, frame, addBuilding, TYPE, BUILDINGS, canBuild, setFlag, chooseSide, startRound, command, set gold(v) { gold = v; }, set selected(b) { selected = b; }, set mode(m) { mode = m; }, shift, renderer };
