'use strict';

const GW = 150, GD = 110;                             // the painted ground, in world units
function paintGround() {
  const k = 18, cv = document.createElement('canvas'); cv.width = GW * k; cv.height = GD * k;
  const c = cv.getContext('2d'), X = x => (x + GW / 2) * k, Z = z => (z + GD / 2) * k, css = (col, a = 1) => { const { r, g, b } = new THREE.Color(col).getRGB({}, THREE.SRGBColorSpace); return `rgba(${r * 255 | 0},${g * 255 | 0},${b * 255 | 0},${a})`; };
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  c.fillStyle = css(COLORS.ground); c.fillRect(0, 0, cv.width, cv.height);
  for (let i = 0; i < 2800; i++) { const x = rnd() * cv.width, y = rnd() * cv.height, r = 20 + rnd() * 90; c.fillStyle = css(rnd() < 0.5 ? COLORS.shade : COLORS.tree, 0.045); c.beginPath(); c.ellipse(x, y, r, r * 0.6, rnd() * 3, 0, 7); c.fill(); }
  const shape = points => { c.beginPath(); points.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](X(p.x), Z(p.z))); c.closePath(); };
  BORDERS.forEach((line, h) => { shape(line); c.fillStyle = css(h === THORN ? mix(PALETTE.background, '#000000', 0.5) : HOUSES[h].color, h === THORN ? 0.24 : 0.085); c.fill(); });
  c.save(); shape(YOUR_BORDER); c.clip();
  c.fillStyle = css(mix(COLORS.ground, COLORS.land, 0.6)); c.fillRect(0, 0, cv.width, cv.height);
  c.fillStyle = css(COLORS.land); c.fillRect(X(-WALL.x), Z(-WALL.z), WALL.x * 2 * k, WALL.z * 2 * k);
  for (let q = 0; q < COLS; q++) for (let r = 0; r < ROWS; r++) {     // plots, softly
    if (blockedCells.has(q + ',' + r)) continue;
    const p = cellPos(q, r); c.fillStyle = css((q + r) % 2 ? PALETTE.green : PALETTE.foreground, 0.045);
    c.beginPath(); c.roundRect(X(p.x - CELL / 2 + 0.06), Z(p.z - CELL / 2 + 0.06), (CELL - 0.12) * k, (CELL - 0.12) * k, 5); c.fill();
  }
  for (let i = 0; i < 5200; i++) { c.fillStyle = css(rnd() < 0.5 ? PALETTE.green : PALETTE.background, 0.14); c.fillRect(X((rnd() - 0.5) * 38), Z((rnd() - 0.5) * 27), 2, 2 + rnd() * 4); }
  c.restore();
  for (const [width, color, alpha] of [[2.0, COLORS.shade, 0.45], [1.6, COLORS.road, 1], [0.95, mix(COLORS.road, PALETTE.foreground, 0.16), 0.5]]) {
    c.lineWidth = width * k; c.strokeStyle = css(color, alpha); c.lineCap = c.lineJoin = 'round';
    for (const arm of ARMS) { c.beginPath(); arm.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](X(p.x), Z(p.z))); c.stroke(); }
  }
  for (const arm of ARMS) for (const p of arm) for (let i = 0; i < 9; i++) { c.fillStyle = css(rnd() < 0.6 ? COLORS.shade : PALETTE.foreground, 0.2); c.beginPath(); c.ellipse(X(p.x + (rnd() - 0.5) * 1.4), Z(p.z + (rnd() - 0.5) * 1.4), 1 + rnd() * 3, 1 + rnd() * 2, 0, 0, 7); c.fill(); }
  // The market square: rows of cobbles in a stone frame, with a compass in the middle where the roads meet.
  const sx = SQUARE.x - SQUARE.w, sz = SQUARE.z - SQUARE.d, stone = 0.35, paved = mix(COLORS.road, COLORS.stone, 0.45);
  c.fillStyle = css(COLORS.shade, 0.9); c.beginPath(); c.roundRect(X(sx) - 3, Z(sz) - 3, SQUARE.w * 2 * k + 6, SQUARE.d * 2 * k + 6, 9); c.fill();
  c.save(); c.beginPath(); c.roundRect(X(sx), Z(sz), SQUARE.w * 2 * k, SQUARE.d * 2 * k, 7); c.clip();
  c.fillStyle = css(mix(COLORS.shade, paved, 0.55)); c.fillRect(X(sx), Z(sz), SQUARE.w * 2 * k, SQUARE.d * 2 * k);
  for (let j = 0; j < SQUARE.d * 2 / stone; j++) for (let i = -1; i < SQUARE.w * 2 / stone; i++) { c.fillStyle = css(mix(paved, rnd() < 0.5 ? COLORS.shade : PALETTE.foreground, rnd() * 0.22)); c.beginPath(); c.roundRect(X(sx + (i + (j % 2) / 2) * stone) + 0.6, Z(sz + j * stone) + 0.6, stone * k - 1.2, stone * k - 1.2, 1.5); c.fill(); }
  c.restore();
  const disc = (r, color, a = 1) => { c.fillStyle = css(color, a); c.beginPath(); c.arc(X(SQUARE.x), Z(SQUARE.z), r * k, 0, 7); c.fill(); };
  disc(1.25, COLORS.shade); disc(1.15, mix(paved, PALETTE.foreground, 0.12)); disc(0.95, COLORS.shade, 0.75);
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, l = i % 2 ? 0.6 : 0.92; c.fillStyle = css(i % 2 ? paved : mix(COLORS.you, COLORS.shade, 0.25)); c.beginPath(); for (const [t, r] of [[a, l], [a + 0.4, 0.24], [a - 0.4, 0.24]]) c.lineTo(X(SQUARE.x + Math.cos(t) * r), Z(SQUARE.z + Math.sin(t) * r)); c.closePath(); c.fill(); }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return tex;
}

let soldiers, bars, darts, dust, ghost, gateModels = [], watchModels = [], nodeModels = [], rangeRing, cellMark, chosenRings, pickRing, landGlow, castleRings = [], composer, castles = [];
const MAX_FIGURES = 900, MAX_DUST = 500, particles = Array.from({ length: MAX_DUST }, () => ({ life: 0 })), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _e = new THREE.Euler(), _c = new THREE.Color();
let _dust = 0;
function burst(x, y, z, color, n, power) {
  for (let i = 0; i < n; i++) { const p = particles[_dust = (_dust + 1) % MAX_DUST], a = Math.random() * 6.28, v = Math.random() * power; Object.assign(p, { x, y, z, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: 1 + Math.random() * power, life: 0.5 + Math.random() * 0.4, color, size: 0.09 + Math.random() * 0.12 }); }
}
function seeThrough(g) { g.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.55; o.castShadow = false; } }); return g; }
function instanced(geometry, material, count, colored = true) {
  const m = new THREE.InstancedMesh(geometry, material, count);
  m.frustumCulled = false; m.count = 0; m.castShadow = true;
  if (colored) m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(count * 3).fill(1), 3);
  scene.add(m);
  return m;
}

// The borders on the ground: dashes in the colour of whoever owns the land behind them.
const borderDots = [];
function drawBorders() {
  const lines = [[YOUR_BORDER, COLORS.you], ...BORDERS.map((line, h) => [line, h === THORN ? dark ? mix(PALETTE.background, '#000000', 0.75) : new THREE.Color(SOOT) : HOUSES[h].color])], dashes = [];
  for (const [line, color] of lines) {
    let left = 0;
    line.forEach((p, i) => {
      const q = line[(i + 1) % line.length], d = dist(p, q);
      if (p.edge || q.edge || !d) return;
      for (; left < d; left += 1.75) dashes.push({ x: p.x + (q.x - p.x) * left / d, z: p.z + (q.z - p.z) * left / d, turn: Math.atan2(q.x - p.x, q.z - p.z), color });
      left -= d;
    });
  }
  const mesh = instanced(geo('Box', 0.3, 0.06, 1.05), new THREE.MeshBasicMaterial(), dashes.length); mesh.castShadow = false;
  const under = instanced(geo('Box', 0.42, 0.05, 1.17), new THREE.MeshBasicMaterial({ color: mix(COLORS.ground, PALETTE.foreground, dark ? 0.22 : 0.5) }), dashes.length, false); under.castShadow = false;
  let dim = 0;
  dashes.forEach((p, i) => {
    _e.set(0, p.turn, 0); _m.compose(_p.set(p.x, 0.07, p.z), _q.setFromEuler(_e), _s.set(1, 1, 1));
    mesh.setMatrixAt(i, _m); mesh.setColorAt(i, _c.set(p.color));
    if (p.color === lines[THORN + 1][1]) { _m.setPosition(p.x, 0.05, p.z); under.setMatrixAt(dim++, _m); }      // black on dark ground needs an edge
    borderDots.push({ x: p.x, z: p.z });
  });
  mesh.count = dashes.length; under.count = dim;
}

function build() {
  sun.position.set(-14, 26, 14);
  scene.add(sun.target);                               // light and shadow follow the view, see applyView()
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(GW, GD), new THREE.MeshStandardMaterial({ map: paintGround(), roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const beyond = new THREE.Mesh(new THREE.PlaneGeometry(600, 460), new THREE.MeshStandardMaterial({ color: COLORS.ground, roughness: 1 }));
  beyond.rotation.x = -Math.PI / 2; beyond.position.y = -0.05; scene.add(beyond);
  const sea = new THREE.Mesh(new THREE.CircleGeometry(15, 56), new THREE.MeshStandardMaterial({ color: COLORS.water, roughness: 0.35, metalness: 0.1 }));
  sea.rotation.x = -Math.PI / 2; sea.position.set(SEA.x, 0.03, SEA.z); sea.scale.set(0.85, 0.9, 1); sea.receiveShadow = true; scene.add(sea);

  // The wall round the town, open where the gates stand.
  const wall = mat(COLORS.stone), posts = [];
  const along = (x0, z0, x1, z1) => { const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 0.7); for (let i = 0; i <= n; i++) { const p = { x: x0 + (x1 - x0) * i / n, z: z0 + (z1 - z0) * i / n }; if (!GATES.some(g => Math.abs(p.z - g.z) < 1 && Math.abs(p.x - g.x) < 1.95)) posts.push(p); } };
  const wx = WALL.x + 0.1, wz = WALL.z + 0.1;
  along(-wx, -wz, wx, -wz); along(-wx, wz, wx, wz); along(-wx, -wz, -wx, wz); along(wx, -wz, wx, wz);
  const stones = instanced(geo('Box', 0.66, 1, 0.36), wall, posts.length, false);
  stones.receiveShadow = true;
  posts.forEach((p, i) => { _e.set(0, Math.abs(Math.abs(p.x) - wx) < 0.01 ? Math.PI / 2 : 0, 0); stones.setMatrixAt(i, _m.compose(_p.set(p.x, 0.42 + (i % 2) * 0.13, p.z), _q.setFromEuler(_e), _s.set(1, 1, 1))); });
  stones.count = posts.length;
  for (const x of [-wx, wx]) for (const z of [-wz, wz]) { const t = new THREE.Group(); drum(t, wall, 0.55, 0.65, 1.7, 0, 0, 0, 8); roof(t, mat(COLORS.you), 0.78, 0.8, 0, 1.7, 0, 8); t.position.set(x, 0, z); scene.add(t); }

  // Stalls and a well along the edges of the market square, out of the way of the roads.
  for (const [x, z, turn, color] of [[-4.55, 0.2, Math.PI / 2, PALETTE.red], [-4.55, 1.6, Math.PI / 2, PALETTE.yellow], [4.55, 0.2, -Math.PI / 2, PALETTE.blue], [4.55, 1.6, -Math.PI / 2, COLORS.you], [-1.7, 2.85, Math.PI, PALETTE.yellow], [1.7, 2.85, Math.PI, PALETTE.red]]) { const m = buildStall(color); m.position.set(x, 0, z); m.rotation.y = turn; scene.add(m); }
  const well = buildWell(); well.position.set(0, 0, 2.85); scene.add(well);

  drawBorders();

  // Woods and rocks, kept off roads, castles, sea and your land.
  let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, spots = [];
  // A few homes in every territory, so it looks lived in.
  const cottages = [];
  for (let h = 0; h < 4; h++) for (let tries = 0, n = 0; tries < 300 && n < 7; tries++) {
    const p = { x: CASTLES[h][0] + (rnd() - 0.5) * 34, z: CASTLES[h][1] + (rnd() - 0.5) * 26 }, road = nearestRoad(p).d, castle = Math.hypot(p.x - CASTLES[h][0], p.z - CASTLES[h][1]);
    if (depthIn(h, p) < 1.5 || road < 2 || road > 8 || castle < 7.5 || cottages.some(q => dist(p, q) < 2) || WATCHTOWERS.some(w => dist(w, p) < 2) || Math.hypot((p.x - SEA.x) / 0.85, (p.z - SEA.z) / 0.9) < 16.5) continue;
    const m = buildCottage(h); m.position.set(p.x, 0, p.z); m.rotation.y = rnd() * 6; scene.add(m); cottages.push(p); n++;
  }
  for (let i = 0; i < 9000 && spots.length < 1150; i++) {
    const p = { x: (rnd() - 0.5) * 138, z: (rnd() - 0.5) * 98 };
    const grove = Math.sin(p.x * 0.31 + 1) + Math.sin(p.z * 0.37) + Math.sin((p.x + p.z) * 0.17);
    if (grove < 0.35 || inLand(p.x * 0.96, p.z * 0.95) || nearestRoad(p).d < 1.9 || WATCHTOWERS.some(w => dist(w, p) < 1.5) || cottages.some(w => dist(w, p) < 1.6) || borderDots.some(q => dist(q, p) < 0.7) || CASTLES.some(([x, z]) => Math.hypot(p.x - x, p.z - z) < 7.6) || Math.hypot((p.x - SEA.x) / 0.85, (p.z - SEA.z) / 0.9) < 15.8) continue;
    spots.push(p);
  }
  const trunks = instanced(geo('Cylinder', 0.07, 0.1, 0.5, 5), mat(COLORS.wood), spots.length, false), low = instanced(geo('Cone', 0.62, 1.2, 6), new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }), spots.length), high = instanced(geo('Cone', 0.44, 1, 6), low.material, spots.length);
  spots.forEach((p, i) => {
    const k = 0.75 + rnd() * 0.8; _e.set(0, rnd() * 6, 0); _q.setFromEuler(_e); _s.set(k, k, k);
    trunks.setMatrixAt(i, _m.compose(_p.set(p.x, 0.25 * k, p.z), _q, _s)); low.setMatrixAt(i, _m.compose(_p.set(p.x, 1 * k, p.z), _q, _s)); high.setMatrixAt(i, _m.compose(_p.set(p.x, 1.6 * k, p.z), _q, _s));
    _c.copy(COLORS.tree).lerp(COLORS.shade, rnd() * 0.45); low.setColorAt(i, _c); high.setColorAt(i, _c);
  });
  trunks.count = low.count = high.count = spots.length;

  // What each gathering plot holds, seen until something is built on it.
  nodeModels = [...nodeCells].map(([key, id]) => {
    const [c, r] = key.split(',').map(Number), p = cellPos(c, r), g = new THREE.Group();
    if (id === 'lumber') for (const [x, z, k] of [[-0.5, -0.45, 0.95], [0.45, -0.5, 1.1], [0, 0.05, 1.25], [-0.5, 0.5, 1.05], [0.5, 0.45, 0.9]]) { drum(g, mat(COLORS.wood), 0.07, 0.1, 0.4, x, 0, z, 5); roof(g, mat(mix(COLORS.tree, PALETTE.green, 0.22)), 0.45 * k, 1 * k, x, 0.3, z, 6); roof(g, mat(mix(COLORS.tree, PALETTE.green, 0.22)), 0.32 * k, 0.85 * k, x, 0.3 + 0.55 * k, z, 6); }
    else for (let i = 0; i < 5; i++) {
      const a = i * 1.26, grey = id === 'quarry';
      put(g, geo('Dodecahedron', (grey ? 0.3 : 0.2) + (i % 3) * 0.08, 0), mat(grey ? mix(COLORS.stone, PALETTE.foreground, 0.15) : COLORS.shade), Math.cos(a) * 0.5, 0.1, Math.sin(a) * 0.5, a);
      if (!grey) put(g, geo('Octahedron', 0.15), mat(PALETTE.yellow, dark ? 0.8 : 0.15), Math.cos(a + 0.5) * 0.35, 0.18, Math.sin(a + 0.5) * 0.35);
    }
    g.position.set(p.x, 0, p.z); g.userData.cell = { c, r }; scene.add(g);
    return g;
  });

  castles = [0, 1, 2, 3].map(h => { const g = buildCastle(h); scene.add(g); return g; });

  const cloth = new THREE.MeshStandardMaterial({ roughness: 0.8, flatShading: true, emissive: '#ffffff', emissiveIntensity: 0 }), steel = mat(mix(PALETTE.foreground, dark ? '#ffffff' : PALETTE.background, 0.35)), skin = mat(COLORS.shade);
  soldiers = {
    body: instanced(geo('Cylinder', 0.13, 0.22, 0.46, 6), cloth, MAX_FIGURES), head: instanced(geo('Sphere', 0.13, 7, 5), steel, MAX_FIGURES, false),
    shield: instanced(geo('Box', 0.26, 0.32, 0.06), cloth, MAX_FIGURES), spear: instanced(geo('Box', 0.035, 0.035, 0.95), steel, MAX_FIGURES, false),
    pole: instanced(geo('Box', 0.05, 1.6, 0.05), skin, MAX_FIGURES, false), flag: instanced(geo('Box', 0.03, 0.42, 0.62), cloth, MAX_FIGURES),
  };
  const flat = () => new THREE.MeshBasicMaterial({ depthTest: false, transparent: true });
  bars = { back: instanced(new THREE.PlaneGeometry(1, 0.14), flat(), 160), fill: instanced(new THREE.PlaneGeometry(1, 0.09), flat(), 160) };
  bars.back.renderOrder = 9; bars.fill.renderOrder = 10; bars.back.castShadow = bars.fill.castShadow = false;
  darts = [instanced(geo('Box', 0.04, 0.04, 0.6), steel, 80, false), instanced(geo('Box', 0.08, 0.08, 1.2), mat(COLORS.wood), 40, false), instanced(geo('Dodecahedron', 0.22, 0), mat(COLORS.stone), 40, false)];
  dust = instanced(geo('Box', 1, 1, 1), new THREE.MeshBasicMaterial(), MAX_DUST); dust.castShadow = false;

  const see = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide });
  rangeRing = new THREE.Group(); const disc = new THREE.Mesh(new THREE.CircleGeometry(1, 48), see(PALETTE.accent, 0.1)), rim = new THREE.Mesh(new THREE.RingGeometry(0.975, 1, 64), see(PALETTE.accent, 0.85));
  rangeRing.add(disc, rim); rangeRing.rotation.x = -Math.PI / 2; rangeRing.position.y = 0.09; scene.add(rangeRing);
  cellMark = new THREE.Mesh(new THREE.PlaneGeometry(CELL * 0.96, CELL * 0.96), see(PALETTE.accent, 0.35)); cellMark.rotation.x = -Math.PI / 2; cellMark.position.y = 0.07; scene.add(cellMark);
  chosenRings = instanced(new THREE.RingGeometry(0.82, 1, 40).rotateX(-Math.PI / 2), see('#ffffff', 0.9), 60, false); chosenRings.castShadow = chosenRings.receiveShadow = false;
  chosenRings.material.color.set(dark ? '#ffffff' : COLORS.you);
  pickRing = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 56), see(dark ? '#ffffff' : COLORS.you, 0.95)); pickRing.rotation.x = -Math.PI / 2; pickRing.position.y = 0.12; scene.add(pickRing);
  landGlow = new THREE.Group();
  for (const p of YOUR_BORDER) { const d = new THREE.Mesh(geo('Circle', 0.16, 12), see(COLORS.you, 0.8)); d.rotation.x = -Math.PI / 2; d.position.set(p.x, 0.08, p.z); landGlow.add(d); }
  scene.add(landGlow);
  castleRings = [0, 1, 2, 3].map(h => { const r = new THREE.Mesh(new THREE.RingGeometry(5.6, 5.9, 48), see(PALETTE.orange, 0.8)); r.rotation.x = -Math.PI / 2; r.position.set(CASTLES[h][0], 0.1, CASTLES[h][1]); scene.add(r); return r; });
  ghost = Object.fromEntries(BUILDINGS.map(b => { const g = seeThrough(models[b.id]()); g.visible = false; scene.add(g); return [b.id, g]; }));

  if (dark && launchParam('bloom') !== '0') {
    composer = new THREE.EffectComposer(renderer, new THREE.WebGLRenderTarget(innerWidth, innerHeight, { type: THREE.HalfFloatType, samples: 4 }));
    composer.addPass(new THREE.RenderPass(scene, camera));
    composer.addPass(new THREE.UnrealBloomPass(new THREE.Vector2(innerWidth / 2, innerHeight / 2), 0.32, 0.5, 0.82));
    composer.addPass(new THREE.OutputPass());
  }
  buildInterface();
  const canvas = renderer.domElement;
  canvas.addEventListener('pointermove', () => { _pointerMoved = true; });
  canvas.addEventListener('pointerdown', e => { pointer.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); _pointerMoved = true; });
  listenForView(canvas);
}
