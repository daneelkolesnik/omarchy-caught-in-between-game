'use strict';

// ---- Settings: one list, shown under the houses on the start screen and in the pause menu ------
// To add one, add an entry to SETTINGS. Every element with the class `settings` shows them all.
//   values: [value, what the button says] · get: what is on now · set: applies and remembers one
//   switches: { id, name } instead, each on or off by itself · get(id) · set(id, on)
const SETTINGS = [
  {
    id: 'lang', name: T('Language', 'Мова'), values: [['en', 'English'], ['uk', 'Українська']],
    get: () => LANG,
    // The words are put in place as the page loads, so it loads again. A war in progress is saved first and waits, paused.
    set: value => { if (value !== LANG) { saved.set('lang', value); loadAgain(); } },
  },
  {
    id: 'sound', name: T('Sound', 'Звук'), values: [[true, T('On', 'Увімк.')], [false, T('Off', 'Вимк.')]],
    get: () => !_muted, set: on => { _muted = !on; saved.set('muted', _muted); },
  },
  {
    id: 'quality', name: T('Graphics', 'Графіка'), values: [['low', T('Low', 'Низька')], ['medium', T('Medium', 'Середня')], ['high', T('High', 'Висока')]],
    get: () => QUALITY, set: value => { if (value !== QUALITY) { setQuality(value); loadAgain(); } },
  },
  {
    id: 'debug', name: T('Debug', 'Налагодження'), values: [[true, T('On', 'Увімк.')], [false, T('Off', 'Вимк.')]],
    get: () => saved.get('debug-open', false), set: on => openDebug(on),
  },
  {
    id: 'extras', name: T('Extras', 'Оздоби'), switches: EXTRAS, get: id => extras[id], set: setExtra,
  },
];
function loadAgain() { if (inRound()) saveRound(); location.reload(); }
function buildSettings() {
  for (const box of document.querySelectorAll('.settings')) {
    box.innerHTML = SETTINGS.map((s, i) => `<div class="setting ${s.id}" role="group" aria-label="${s.name}"><span>${s.name}</span><div class="choice">${(s.values ?? s.switches.map(w => [w.id, w.name])).map(([, label], k) => `<button data-setting="${i}" data-value="${k}">${label}</button>`).join('')}</div></div>`).join('');
    box.addEventListener('click', e => {
      const { setting, value } = e.target.closest('button')?.dataset ?? {};
      if (setting === undefined) return;
      const s = SETTINGS[setting]; _unlockSound(); sound(620, 0.05, 'triangle', 700, 0.06);
      if (s.switches) { const { id } = s.switches[value]; s.set(id, !s.get(id)); } else s.set(s.values[value][0]);
      showSettings();
    });
  }
  showSettings();
}
function showSettings() {
  for (const el of document.querySelectorAll('[data-setting]')) {
    const s = SETTINGS[el.dataset.setting], on = s.switches ? s.get(s.switches[el.dataset.value].id) : s.get() === s.values[el.dataset.value][0];
    el.classList.toggle('on', on); el.setAttribute('aria-pressed', on);
  }
}
