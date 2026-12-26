'use strict';

// ---- Ravens in the air: looks only ---------------------------------------------------------
const _ravenModels = [];
function ravenModel() {
  const g = new THREE.Group(), black = mat(dark ? mix(PALETTE.background, '#000000', 0.5) : PALETTE.foreground);
  const body = put(g, geo('Cone', 0.16, 0.8, 5), black, 0, 0, 0); body.rotation.x = Math.PI / 2;
  put(g, geo('Box', 0.12, 0.09, 0.16), mat(PALETTE.foreground), 0, -0.14, 0.05);                 // the letter
  g.wings = [-1, 1].map(s => { const w = new THREE.Group(); put(w, geo('Box', 0.75, 0.04, 0.34), black, s * 0.38, 0, 0); g.add(w); return w; });
  g.scale.setScalar(1.7); scene.add(g);
  return g;
}
function drawRavens() {
  while (_ravenModels.length < ravens.out.length) _ravenModels.push(ravenModel());
  _ravenModels.forEach((g, i) => {
    const r = ravens.out[i]; g.visible = Boolean(r) && state !== 'title';
    if (!g.visible) return;
    const k = Math.min(1, 1 - r.left / RAVENS.flight), [x, z] = CASTLES[r.house];
    g.position.set(THREE.MathUtils.lerp(HALL.x, x, k), 2.4 + Math.sin(k * Math.PI) * 3, THREE.MathUtils.lerp(HALL.z, z, k));
    g.rotation.y = Math.atan2(x - HALL.x, z - HALL.z);
    g.wings.forEach((w, s) => { w.rotation.z = (s ? 1 : -1) * Math.sin(_t * 11) * 0.7; });
  });
}
