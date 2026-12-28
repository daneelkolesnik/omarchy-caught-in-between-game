'use strict';

// ---- The timeline ------------------------------------------------------------------------------
// Rumours and news are round seals with an icon, wars are the coats of arms on both sides of crossed swords.
const SWORDS = '<path d="M3 2l3 .6L19.600 16.200l1.600-1.600 1.200 1.200-2.300 2.300 2.400 2.400-1.900 1.900-2.400-2.400-2.300 2.300-1.200-1.200 1.600-1.600L2.700 5.900z"/><path d="M21 2l-3 .6-5.200 5.200 2.300 2.300 6.200-4.200zM9.600 11L4.400 16.200l-1.600-1.600-1.200 1.200 2.300 2.300-2.400 2.400 1.900 1.900 2.400-2.400 2.300 2.300 1.200-1.200-1.600-1.600 5-5z"/>';
const SEALS = {
  whisper: '<path d="M3 4h12a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1H8l-4 4v-4H3a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z"/><path d="M18 8h3a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1h-1v4l-4-4h-5l2.500-2.500H16A2 2 0 0 0 18 12.500z"/>',
  letter: '<path d="M2 5h20l-10 8zM2 7.500l6 4.800L2 18zM22 7.500V18l-6-5.700zM9.400 13.400l2.600 2 2.600-2L21 19.500H3z"/>',
  cup: '<path d="M4 7h12v2h3a2 2 0 0 1 2 2v4a3 3 0 0 1-3 3h-2v3H4zM16 11v5h2a1 1 0 0 0 1-1v-4zM5 6a2.500 2.500 0 0 1 3-3 3 3 0 0 1 5 0 2.300 2.300 0 0 1 2.500 3z" fill-rule="evenodd"/>',
  wheel: '<path fill-rule="evenodd" d="M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zm-1 2.600A7.500 7.500 0 0 0 7.500 6l3 3a4 4 0 0 1 .5-.2zm2 0v4.200l.5.2 3-3A7.500 7.500 0 0 0 13 4.600zM6 7.500A7.500 7.500 0 0 0 4.600 11h4.200l.2-.5zm12 0l-3 3 .2.5h4.200A7.500 7.500 0 0 0 18 7.500zM4.600 13A7.500 7.500 0 0 0 6 16.500l3-3-.2-.5zm10.600 0l-.2.5 3 3a7.500 7.500 0 0 0 1.400-3.500zm-4.700 2l-3 3a7.500 7.500 0 0 0 3.500 1.400v-4.200zm3 0l-.5.2v4.200a7.500 7.500 0 0 0 3.500-1.400z"/>',
  ship: '<path d="M11 2h1.500v2C17 6 18.500 9.500 18 14h-5.500v1.500H22c-.6 3.500-3 5.500-6 5.500H8c-3 0-5.400-2-6-5.500h9V14H5c2.500-3 3-7 1.500-10H11z"/>',
  ring: '<path fill-rule="evenodd" d="M8.500 2h7L18 5l-3.500 3.300a7 7 0 1 1-5 0L6 5zM12 10.200a4.700 4.700 0 1 0 0 9.400 4.700 4.700 0 0 0 0-9.400z"/>',
  skull: '<path fill-rule="evenodd" d="M12 2c5.500 0 9 3.600 9 8.500 0 3-1.300 5-3.500 6.300V21h-2.300v-2.200h-2V21h-2.400v-2.200h-2V21H6.500v-4.200C4.300 15.500 3 13.500 3 10.500 3 5.600 6.500 2 12 2zM8.300 9a2.200 2.200 0 1 0 0 4.500 2.200 2.200 0 0 0 0-4.500zm7.400 0a2.200 2.200 0 1 0 0 4.500 2.200 2.200 0 0 0 0-4.500zM12 13.500L10.700 16h2.600z"/>',
  flame: '<path fill-rule="evenodd" d="M12.500 1.500c.5 4 6.500 6.500 6.500 13a7 7 0 0 1-14 .2c0-3 1.500-4.700 2.500-6.700l2 2.200c1.500-2.200 3-5 3-8.700zM12 13c-1 2-2.500 2.800-2.500 4.800a2.500 2.500 0 0 0 5 0c0-2-1.700-2.800-2.500-4.800z"/>',
  wheat: ICONS.farm, swords: SWORDS,
  crown: '<path d="M2 7l5.500 4.500L12 4l4.500 7.500L22 7l-2.200 10H4.200zM4.200 18.500h15.600V21H4.200z"/>',
  horseshoe: '<path d="M12 2c5 0 8.500 3.600 8.500 9 0 3.800-1.500 7-3 9l2 .3V22h-6.300l-.7-2.300c2-2.200 3.500-5 3.500-8.300 0-3-1.500-5-4-5s-4 2-4 5c0 3.300 1.500 6.100 3.500 8.300l-.7 2.300H4.500v-1.700l2-.3c-1.500-2-3-5.200-3-9C3.500 5.600 7 2 12 2z"/>',
  tent: '<path d="M11 2h2v2l9 17h-7l-3-8-3 8H2L11 4z"/>',
  tower: '<path fill-rule="evenodd" d="M5 2h3v2.500h2.500V2h3v2.500H16V2h3v6l-2 2v9h2v3H5v-3h2v-9L5 8zm5.500 20v-4.500a1.500 1.500 0 0 1 3 0V22z"/>',
  ruin: '<path d="M5 6l3 2 1.500-3 2 4 2.500 1-1 3 3 1.500 1 4.500h3v3H3v-3h3v-8L4.500 9zM17 9l2.500 1-.5 2.500-2.500-1zM18 4l1.800.5-.4 1.800-1.800-.5z"/>',
  pact: '<path fill-rule="evenodd" d="M8.500 5a7 7 0 0 1 3.500 1A7 7 0 1 1 12 18 7 7 0 1 1 8.500 5zm0 2.500a4.500 4.500 0 1 0 1.700 8.700 7 7 0 0 1 0-8.400 4.500 4.500 0 0 0-1.700-.3zm7 0a4.500 4.500 0 0 0-1.700.3 7 7 0 0 1 0 8.400 4.500 4.500 0 1 0 1.700-8.700zM12 9.200a4.500 4.500 0 0 0 0 5.600 4.500 4.500 0 0 0 0-5.600z"/>',
  drop: '<path d="M12 1.500c1 5 7 8 7 14a7 7 0 0 1-14 0c0-6 6-9 7-14z"/>',
};
const EVENT_KINDS = { rumour: T('Rumour', 'Чутка'), news: T('News', 'Вість'), war: T('War declared', 'Оголошено війну') };
const crests = some => `<span class="crests n${some.length}">${some.map(arms).join('')}</span>`;
const eventArt = e => e.kind === 'war' ? `${crests(e.left)}<svg class="crossed" viewBox="0 0 24 24" aria-hidden="true">${SWORDS}</svg>${crests(e.right)}` : `<span class="seal"><svg viewBox="0 0 24 24" aria-hidden="true">${SEALS[e.icon] ?? SEALS.letter}</svg></span>`;
function buildHistory() {
  const track = $('timeline');
  track.addEventListener('click', e => { const el = e.target.closest('[data-event]'); if (el) _chosenEvent = Number(el.dataset.event); });
  track.addEventListener('wheel', e => { if (!e.deltaX) { track.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
  $('historyclose').addEventListener('click', () => openHistory(false));
}
const pictureOf = e => e.picture ?? (e.kind === 'war' ? ['battle', e.left[0], e.right[0]] : null);
let _historyKey = '';
function drawHistory() {
  const on = logOpen && state === 'playing', el = $('history'), key = [on, chronicle.length, _chosenEvent].join();
  el.classList.toggle('show', on); $('logkey').classList.toggle('on', on);
  if (key === _historyKey) return;
  const opened = !_historyKey.startsWith('true');
  _historyKey = key;
  if (!on) return;
  const track = $('timeline'), date = t => { const [month, year] = dateAt(t); return `<span class="date">${month}<br>${year}</span>`; };
  if (opened) track.innerHTML = chronicle.map((e, i) => `<button class="event ${e.kind}" data-event="${i}"><span class="art">${eventArt(e)}</span><b>${said(e.head)}</b><i></i>${date(e.t)}</button>`).reverse().join('') + `<div class="event now"><span class="art"></span><b>${T('Now', 'Зараз')}</b><i></i>${date(time)}</div>`;
  for (const o of track.querySelectorAll('[data-event]')) { const chosen = Number(o.dataset.event) === _chosenEvent; o.classList.toggle('on', chosen); o.setAttribute('aria-pressed', chosen); if (chosen && !opened) o.scrollIntoView({ inline: 'nearest', block: 'nearest' }); }
  if (opened) track.scrollLeft = track.scrollWidth;
  const e = chronicle[_chosenEvent];
  showClip($('eventart'), e && pictureOf(e));
  $('eventinfo').innerHTML = e ? `<div class="kind">${EVENT_KINDS[e.kind]}</div><h2>${said(e.head)}</h2><p>${said(e.body) ?? ''}</p><ul>${newsLines(e.lines)}</ul>` : '';
}
