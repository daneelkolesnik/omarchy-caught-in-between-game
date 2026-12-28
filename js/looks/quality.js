'use strict';

// ---- How much to draw: chosen in the settings, looks only ------------------------------------------------
// Low is the plain look. Medium and high have rounder shapes, grass and moving water, high more of each. Shapes are made once as
// the page loads, so a new quality loads it again. The extras can be switched at any time and with any quality.
const QUALITIES = ['low', 'medium', 'high'];
const QUALITY = QUALITIES.includes(saved.get('quality', null)) ? saved.get('quality', null) : 'medium', DETAIL = QUALITIES.indexOf(QUALITY);
const EXTRAS = [
  { id: 'mist', name: T('River mist', 'Туман над річкою') },
  { id: 'frost', name: T('Snow fog', 'Сніжна імла') },
  { id: 'wind', name: T('Meadow wind', 'Вітер у луках') },
  { id: 'sand', name: T('Sandstorms', 'Піщані бурі') },
  { id: 'animals', name: T('Animals', 'Тварини') },
  { id: 'weather', name: T('Weather', 'Погода') },
  { id: 'clips', name: T('Moving pictures', 'Живі картини') },
];
const extras = Object.fromEntries(EXTRAS.map(e => [e.id, Boolean(saved.get('extra-' + e.id, DETAIL > 0))]));
function setExtra(id, on) { extras[id] = on; saved.set('extra-' + id, on); }
// A quality is a preset too: low turns the extras off, the others turn them on.
function setQuality(value) {
  saved.set('quality', value);
  for (const e of EXTRAS) saved.set('extra-' + e.id, value !== 'low');
}
// Round shapes get more sides. Anything with fewer than six is meant to have corners.
const SIDES = { Cylinder: 3, Cone: 2, Circle: 1 };
function finer(kind, a) {
  if (!DETAIL) return a;
  const b = [...a], more = [1, 1.6, 2.4][DETAIL], n = SIDES[kind];
  if (n && b[n] >= 6 && b[n] < 30) b[n] = Math.round(b[n] * more);
  if (kind === 'Sphere') { b[1] = Math.round(b[1] * more); b[2] = Math.round(b[2] * more); }
  if (kind === 'Icosahedron') b[1] = Math.max(b[1] ?? 0, DETAIL);
  return b;
}
