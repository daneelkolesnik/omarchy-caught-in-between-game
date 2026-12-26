'use strict';

const GW = 110, GD = 76;                              // the painted ground, in world units
function paintGround() {
  const k = 20, cv = document.createElement('canvas'); cv.width = GW * k; cv.height = GD * k;
  const c = cv.getContext('2d'), X = x => (x + GW / 2) * k, Z = z => (z + GD / 2) * k, css = (col, a = 1) => { const { r, g, b } = new THREE.Color(col).getRGB({}, THREE.SRGBColorSpace); return `rgba(${r * 255 | 0},${g * 255 | 0},${b * 255 | 0},${a})`; };
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  c.fillStyle = css(COLORS.ground); c.fillRect(0, 0, cv.width, cv.height);
  for (let i = 0; i < 1500; i++) { const x = rnd() * cv.width, y = rnd() * cv.height, r = 20 + rnd() * 90; c.fillStyle = css(rnd() < 0.5 ? COLORS.shade : COLORS.tree, 0.045); c.beginPath(); c.ellipse(x, y, r, r * 0.6, rnd() * 3, 0, 7); c.fill(); }
  c.save(); c.beginPath(); c.roundRect(X(-LAND.x - 0.5), Z(-LAND.z - 0.5), (LAND.x * 2 + 1) * k, (LAND.z * 2 + 1) * k, 24); c.clip();
  c.fillStyle = css(COLORS.land); c.fillRect(0, 0, cv.width, cv.height);
  for (let q = 0; q < COLS; q++) for (let r = 0; r < ROWS; r++) {     // plots, softly
    if (blockedCells.has(q + ',' + r)) continue;
    const p = cellPos(q, r); c.fillStyle = css((q + r) % 2 ? PALETTE.green : PALETTE.foreground, 0.045);
    c.beginPath(); c.roundRect(X(p.x - CELL / 2 + 0.06), Z(p.z - CELL / 2 + 0.06), (CELL - 0.12) * k, (CELL - 0.12) * k, 5); c.fill();
  }
  for (let i = 0; i < 2600; i++) { c.fillStyle = css(rnd() < 0.5 ? PALETTE.green : PALETTE.background, 0.14); c.fillRect(X((rnd() - 0.5) * 22), Z((rnd() - 0.5) * 15), 2, 2 + rnd() * 4); }
  c.restore();
  for (const [width, color, alpha] of [[2.0, COLORS.shade, 0.45], [1.6, COLORS.road, 1], [0.95, mix(COLORS.road, PALETTE.foreground, 0.16), 0.5]]) {
    c.lineWidth = width * k; c.strokeStyle = css(color, alpha); c.lineCap = c.lineJoin = 'round';
    for (const arm of ARMS) { c.beginPath(); arm.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](X(p.x), Z(p.z))); c.stroke(); }
  }
  for (const arm of ARMS) for (const p of arm) for (let i = 0; i < 9; i++) { c.fillStyle = css(rnd() < 0.6 ? COLORS.shade : PALETTE.foreground, 0.2); c.beginPath(); c.ellipse(X(p.x + (rnd() - 0.5) * 1.4), Z(p.z + (rnd() - 0.5) * 1.4), 1 + rnd() * 3, 1 + rnd() * 2, 0, 0, 7); c.fill(); }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return tex;
}

let hallModel, soldiers, bars, darts, dust, ghost, rangeRing, cellMark, chosenRings, roadGlow, castleRings = [], composer, castles = [];
const MAX_FIGURES = 900, MAX_DUST = 500, particles = Array.from({ length: MAX_DUST }, () => ({ life: 0 })), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _e = new THREE.Euler(), _c = new THREE.Color();
let _dust = 0;
function burst(x, y, z, color, n, power) {
  for (let i = 0; i < n; i++) { const p = particles[_dust = (_dust + 1) % MAX_DUST], a = Math.random() * 6.28, v = Math.random() * power; Object.assign(p, { x, y, z, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: 1 + Math.random() * power, life: 0.5 + Math.random() * 0.4, color, size: 0.09 + Math.random() * 0.12 }); }
}
function instanced(geometry, material, count, colored = true) {
  const m = new THREE.InstancedMesh(geometry, material, count);
  m.frustumCulled = false; m.count = 0; m.castShadow = true;
  if (colored) m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(count * 3).fill(1), 3);
  scene.add(m);
  return m;
}

function build() {
  sun.position.set(-14, 26, 14);
  Object.assign(sun.shadow.camera, { left: -37, right: 37, top: 31, bottom: -31, near: 1, far: 80 });
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(GW, GD), new THREE.MeshStandardMaterial({ map: paintGround(), roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const beyond = new THREE.Mesh(new THREE.PlaneGeometry(400, 300), new THREE.MeshStandardMaterial({ color: COLORS.ground, roughness: 1 }));
  beyond.rotation.x = -Math.PI / 2; beyond.position.y = -0.05; scene.add(beyond);
  const sea = new THREE.Mesh(new THREE.CircleGeometry(15, 56), new THREE.MeshStandardMaterial({ color: COLORS.water, roughness: 0.35, metalness: 0.1 }));
  sea.rotation.x = -Math.PI / 2; sea.position.set(SEA.x, 0.03, SEA.z); sea.scale.set(0.85, 0.9, 1); sea.receiveShadow = true; scene.add(sea);

  // The low wall round your land, open where the roads come in.
  const wall = mat(COLORS.stone), posts = [];
  const along = (x0, z0, x1, z1) => { const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 0.7); for (let i = 0; i <= n; i++) { const p = { x: x0 + (x1 - x0) * i / n, z: z0 + (z1 - z0) * i / n }; if (nearestRoad(p).d > 1.15) posts.push(p); } };
  const wx = LAND.x + 0.45, wz = LAND.z + 0.45;
  along(-wx, -wz, wx, -wz); along(-wx, wz, wx, wz); along(-wx, -wz, -wx, wz); along(wx, -wz, wx, wz);
  const stones = instanced(geo('Box', 0.62, 0.5, 0.34), wall, posts.length, false);
  stones.receiveShadow = true;
  posts.forEach((p, i) => { _e.set(0, Math.abs(Math.abs(p.x) - wx) < 0.01 ? Math.PI / 2 : 0, 0); stones.setMatrixAt(i, _m.compose(_p.set(p.x, 0.22 + (i % 3) * 0.03, p.z), _q.setFromEuler(_e), _s.set(1, 1, 1))); });
  stones.count = posts.length;

  // Woods and rocks, kept off roads, castles, sea and your land.
  let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, spots = [];
  for (let i = 0; i < 3400 && spots.length < 460; i++) {
    const p = { x: (rnd() - 0.5) * 88, z: (rnd() - 0.5) * 62 };
    const grove = Math.sin(p.x * 0.31 + 1) + Math.sin(p.z * 0.37) + Math.sin((p.x + p.z) * 0.17);
    if (grove < 0.35 || (Math.abs(p.x) < LAND.x + 1.6 && Math.abs(p.z) < LAND.z + 1.6) || nearestRoad(p).d < 1.9 || CASTLES.some(([x, z]) => Math.hypot(p.x - x, p.z - z) < 6.6) || Math.hypot((p.x - SEA.x) / 0.85, (p.z - SEA.z) / 0.9) < 15.8) continue;
    spots.push(p);
  }
  const trunks = instanced(geo('Cylinder', 0.07, 0.1, 0.5, 5), mat(COLORS.wood), spots.length, false), low = instanced(geo('Cone', 0.62, 1.2, 6), new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }), spots.length), high = instanced(geo('Cone', 0.44, 1, 6), low.material, spots.length);
  spots.forEach((p, i) => {
    const k = 0.75 + rnd() * 0.8; _e.set(0, rnd() * 6, 0); _q.setFromEuler(_e); _s.set(k, k, k);
    trunks.setMatrixAt(i, _m.compose(_p.set(p.x, 0.25 * k, p.z), _q, _s)); low.setMatrixAt(i, _m.compose(_p.set(p.x, 1 * k, p.z), _q, _s)); high.setMatrixAt(i, _m.compose(_p.set(p.x, 1.6 * k, p.z), _q, _s));
    _c.copy(COLORS.tree).lerp(COLORS.shade, rnd() * 0.45); low.setColorAt(i, _c); high.setColorAt(i, _c);
  });
  trunks.count = low.count = high.count = spots.length;

  for (const [c, r] of ORE) { const p = cellPos(c, r), g = new THREE.Group(); for (let i = 0; i < 5; i++) { const a = i * 1.26; put(g, geo('Dodecahedron', 0.2 + (i % 3) * 0.08, 0), mat(COLORS.shade), Math.cos(a) * 0.5, 0.08, Math.sin(a) * 0.5, a); put(g, geo('Octahedron', 0.13), mat(PALETTE.yellow, dark ? 0.8 : 0.15), Math.cos(a + 0.5) * 0.35, 0.16, Math.sin(a + 0.5) * 0.35); } g.position.set(p.x, 0, p.z); scene.add(g); }

  hallModel = buildHall(); scene.add(hallModel);
  castles = [0, 1, 2, 3].map(h => { const g = buildCastle(h); scene.add(g); return g; });

  const cloth = new THREE.MeshStandardMaterial({ roughness: 0.8, flatShading: true, emissive: '#ffffff', emissiveIntensity: 0 }), steel = mat(mix(PALETTE.foreground, dark ? '#ffffff' : PALETTE.background, 0.35)), skin = mat(COLORS.shade);
  soldiers = {
    body: instanced(geo('Cylinder', 0.13, 0.22, 0.46, 6), cloth, MAX_FIGURES), head: instanced(geo('Sphere', 0.13, 7, 5), steel, MAX_FIGURES, false),
    shield: instanced(geo('Box', 0.26, 0.32, 0.06), cloth, MAX_FIGURES), spear: instanced(geo('Box', 0.035, 0.035, 0.95), steel, MAX_FIGURES, false),
    pole: instanced(geo('Box', 0.05, 1.6, 0.05), skin, MAX_FIGURES, false), flag: instanced(geo('Box', 0.03, 0.42, 0.62), cloth, MAX_FIGURES),
  };
  const flat = () => new THREE.MeshBasicMaterial({ depthTest: false, transparent: true });
  bars = { back: instanced(new THREE.PlaneGeometry(1, 0.14), flat(), 90), fill: instanced(new THREE.PlaneGeometry(1, 0.09), flat(), 90) };
  bars.back.renderOrder = 9; bars.fill.renderOrder = 10; bars.back.castShadow = bars.fill.castShadow = false;
  darts = [instanced(geo('Box', 0.04, 0.04, 0.6), steel, 80, false), instanced(geo('Box', 0.08, 0.08, 1.2), mat(COLORS.wood), 40, false), instanced(geo('Dodecahedron', 0.22, 0), mat(COLORS.stone), 40, false)];
  dust = instanced(geo('Box', 1, 1, 1), new THREE.MeshBasicMaterial(), MAX_DUST); dust.castShadow = false;

  const see = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide });
  rangeRing = new THREE.Group(); const disc = new THREE.Mesh(new THREE.CircleGeometry(1, 48), see(PALETTE.accent, 0.1)), rim = new THREE.Mesh(new THREE.RingGeometry(0.975, 1, 64), see(PALETTE.accent, 0.85));
  rangeRing.add(disc, rim); rangeRing.rotation.x = -Math.PI / 2; rangeRing.position.y = 0.09; scene.add(rangeRing);
  cellMark = new THREE.Mesh(new THREE.PlaneGeometry(CELL * 0.96, CELL * 0.96), see(PALETTE.accent, 0.35)); cellMark.rotation.x = -Math.PI / 2; cellMark.position.y = 0.07; scene.add(cellMark);
  chosenRings = instanced(new THREE.RingGeometry(0.82, 1, 40).rotateX(-Math.PI / 2), see('#ffffff', 0.9), 60, false); chosenRings.castShadow = chosenRings.receiveShadow = false;
  chosenRings.material.color.set(dark ? '#ffffff' : COLORS.you);
  roadGlow = new THREE.Group();
  for (const arm of ARMS) for (const p of arm.filter((q, i) => i % 2 === 0 && Math.abs(q.x) < LAND.x && Math.abs(q.z) < LAND.z)) { const d = new THREE.Mesh(geo('Circle', 0.16, 12), see(COLORS.you, 0.8)); d.rotation.x = -Math.PI / 2; d.position.set(p.x, 0.08, p.z); roadGlow.add(d); }
  scene.add(roadGlow);
  castleRings = [0, 1, 2, 3].map(h => { const r = new THREE.Mesh(new THREE.RingGeometry(4.5, 4.75, 48), see(PALETTE.orange, 0.8)); r.rotation.x = -Math.PI / 2; r.position.set(CASTLES[h][0], 0.1, CASTLES[h][1]); scene.add(r); return r; });
  ghost = Object.fromEntries(BUILDINGS.map(b => { const g = models[b.id](); g.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.55; o.castShadow = false; } }); g.visible = false; scene.add(g); return [b.id, g]; }));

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
