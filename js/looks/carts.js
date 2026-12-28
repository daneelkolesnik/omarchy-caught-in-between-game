'use strict';

// ---- Carts on the road: looks only ---------------------------------------------------------
const _cartModels = [];
const CART_LOADS = {
  wood: g => { for (const [x, y] of [[-0.17, 0.5], [0.17, 0.5], [0, 0.76]]) { const log = put(g, geo('Cylinder', 0.15, 0.15, 1.15, 7), mat(mix(COLORS.wood, PALETTE.orange, 0.3)), x, y, -0.35); log.rotation.x = Math.PI / 2; } },
  stone: g => { for (const [x, z, s] of [[-0.18, -0.65, 0.24], [0.17, -0.45, 0.27], [-0.1, -0.15, 0.25], [0.1, -0.35, 0.22]]) put(g, geo('Dodecahedron', s, 0), mat(COLORS.stone), x, s > 0.23 ? 0.55 : 0.85, z, x * 9); },
  food: g => { for (const [x, y, z] of [[-0.18, 0.42, -0.65], [0.18, 0.42, -0.6], [-0.17, 0.42, -0.12], [0.18, 0.42, -0.15], [0, 0.78, -0.4]]) { const sack = put(g, geo('Icosahedron', 0.24, 0), mat(mix(PALETTE.yellow, COLORS.wood, 0.35)), x, y + 0.12, z); sack.scale.y = 1.15; } },
};
function cartModel(what, color) {
  const g = new THREE.Group(), wood = mat(COLORS.wood), hide = mat(mix(COLORS.wood, dark ? '#000000' : PALETTE.foreground, 0.35)), cloth = mat(color);
  box(g, wood, 0.8, 0.1, 1.3, 0, 0.3, -0.35); box(g, cloth, 0.07, 0.24, 1.3, -0.4, 0.36, -0.35); box(g, cloth, 0.07, 0.24, 1.3, 0.4, 0.36, -0.35);
  for (const s of [-1, 1]) box(g, wood, 0.05, 0.05, 1, s * 0.22, 0.42, 0.7);                       // the shafts
  CART_LOADS[what](g);
  box(g, hide, 0.3, 0.36, 0.75, 0, 0.42, 0.95); const neck = box(g, hide, 0.18, 0.46, 0.2, 0, 0.68, 1.36); neck.rotation.x = 0.45; box(g, hide, 0.17, 0.18, 0.38, 0, 1.02, 1.52);
  g.legs = [[-0.1, 0.68], [0.1, 0.68], [-0.1, 1.24], [0.1, 1.24]].map(([x, z]) => { const leg = new THREE.Group(); leg.position.set(x, 0.45, z); box(leg, hide, 0.08, 0.45, 0.09, 0, -0.45, 0); g.add(leg); return leg; });
  g.wheels = [-0.46, 0.46].map(x => { const w = new THREE.Group(), rim = put(w, geo('Cylinder', 0.3, 0.3, 0.08, 10), hide); rim.rotation.z = Math.PI / 2; box(w, wood, 0.1, 0.5, 0.07, 0, -0.25, 0); box(w, wood, 0.1, 0.07, 0.5, 0, -0.035, 0); w.position.set(x, 0.3, -0.4); g.add(w); return w; });
  g.scale.setScalar(1.15); scene.add(g);
  return g;
}
function drawCarts() {
  carts.forEach((c, i) => {
    const color = c.buy ? HOUSES[c.house].color : COLORS.you, look = c.what + c.buy + c.house;
    let m = _cartModels[i];
    if (m?.look !== look) { if (m) scene.remove(m.model); m = _cartModels[i] = { look, model: cartModel(c.what, color) }; }
    const { x, z, turn } = cartAt(c), g = m.model;
    g.visible = c.s >= 0 && state !== 'title';
    if (g.turn === undefined || !g.visible) g.turn = turn;
    g.turn += Math.atan2(Math.sin(turn - g.turn), Math.cos(turn - g.turn)) * 0.15;
    g.position.set(x, 0.05 + Math.abs(Math.sin(c.s * 3)) * 0.03, z); g.rotation.y = g.turn;
    for (const w of g.wheels) w.rotation.x = c.s / 0.35;
    g.legs.forEach((leg, n) => { leg.rotation.x = Math.sin(c.s * 4 + (n % 3 ? Math.PI : 0)) * 0.5; });
  });
  for (let i = carts.length; i < _cartModels.length; i++) _cartModels[i].model.visible = false;
}
