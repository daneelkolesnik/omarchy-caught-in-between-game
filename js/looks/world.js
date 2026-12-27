'use strict';

const GW = 172, GD = 122;                             // the painted ground, in world units
// Streets and square are one shape, so nothing shows where they meet: two streets a plot wide along the sides of the square and
// on through the wall, their outer edges flush with it. `inset` draws it smaller, `reach` is how far the streets go north and south.
function townPath(c, X, Z, k, reach, inset = 0) {
  const out = STREET + CELL / 2 - inset, inn = STREET - CELL / 2 + inset, top = SQUARE.z - SQUARE.d + inset, bottom = SQUARE.z + SQUARE.d - inset, r = 0.5 * k;
  c.beginPath(); c.moveTo(X(-out), Z(-reach)); c.lineTo(X(-inn), Z(-reach));
  for (const [x, z, x2, z2] of [[-inn, top, inn, top], [inn, top, inn, -reach]]) c.arcTo(X(x), Z(z), X(x2), Z(z2), r);
  c.lineTo(X(inn), Z(-reach)); c.lineTo(X(out), Z(-reach)); c.lineTo(X(out), Z(reach)); c.lineTo(X(inn), Z(reach));
  for (const [x, z, x2, z2] of [[inn, bottom, -inn, bottom], [-inn, bottom, -inn, reach]]) c.arcTo(X(x), Z(z), X(x2), Z(z2), r);
  c.lineTo(X(-inn), Z(reach)); c.lineTo(X(-out), Z(reach)); c.closePath();
}
function paintGround() {
  const k = 18, cv = document.createElement('canvas'); cv.width = GW * k; cv.height = GD * k;
  const c = cv.getContext('2d'), X = x => (x + GW / 2) * k, Z = z => (z + GD / 2) * k, css = (col, a = 1) => { const { r, g, b } = new THREE.Color(col).getRGB({}, THREE.SRGBColorSpace); return `rgba(${r * 255 | 0},${g * 255 | 0},${b * 255 | 0},${a})`; };
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  c.imageSmoothingQuality = 'high'; c.drawImage(paintBiomes(GW, GD, 2), 0, 0, cv.width, cv.height);
  paintDetails(c, X, Z, k, css, rnd);
  const shape = points => { c.beginPath(); points.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](X(p.x), Z(p.z))); c.closePath(); };
  BORDERS.forEach((line, h) => { shape(line); c.fillStyle = css(h === THORN ? mix(PALETTE.background, '#000000', 0.5) : HOUSES[h].color, h === THORN ? 0.12 : 0.05); c.fill(); });
  c.save(); shape(YOUR_BORDER); c.clip();
  c.fillStyle = css(mix(COLORS.ground, COLORS.land, 0.6), 0.55); c.fillRect(0, 0, cv.width, cv.height);
  c.fillStyle = css(COLORS.land); c.fillRect(X(-WALL.x), Z(-WALL.z), WALL.x * 2 * k, WALL.z * 2 * k);
  for (let q = 0; q < COLS; q++) for (let r = 0; r < ROWS; r++) {     // plots, softly
    if (blockedCells.has(q + ',' + r)) continue;
    const p = cellPos(q, r); c.fillStyle = css((q + r) % 2 ? PALETTE.green : PALETTE.foreground, 0.045);
    c.beginPath(); c.roundRect(X(p.x - CELL / 2 + 0.06), Z(p.z - CELL / 2 + 0.06), (CELL - 0.12) * k, (CELL - 0.12) * k, 5); c.fill();
  }
  for (let i = 0; i < 5200; i++) { c.fillStyle = css(rnd() < 0.5 ? PALETTE.green : PALETTE.background, 0.14); c.fillRect(X((rnd() - 0.5) * 38), Z((rnd() - 0.5) * 27), 2, 2 + rnd() * 4); }
  c.restore();
  // The shore, then the roads and the square. Each layer is drawn whole on a sheet of its own first, so that where two roads meet
  // the edge of one never crosses the other.
  for (const [more, color, alpha] of [[2.4, SAND, 0.35], [1.6, SAND, 1], [0.5, mix(SAND, COLORS.shade, 0.6), 1]]) { c.fillStyle = css(color, alpha); c.beginPath(); for (const [x, z, w, d] of SEA) { c.moveTo(X(x + w + more), Z(z)); c.ellipse(X(x), Z(z), (w + more) * k, (d + more) * k, 0, 0, 7); } c.fill(); }
  const sheet = document.createElement('canvas'); sheet.width = cv.width; sheet.height = cv.height; const o = sheet.getContext('2d');
  for (const [width, inset, tone, alpha] of [[1.95, -0.1, () => COLORS.shade, 0.45], [1.6, 0, b => b.road, 1], [0.95, 0.36, b => mix(b.road, PALETTE.foreground, 0.16), 0.5]]) {
    o.clearRect(0, 0, sheet.width, sheet.height); o.lineWidth = width * k; o.lineCap = o.lineJoin = 'round';
    ARMS.forEach((arm, h) => {
      const from = arm.findIndex(p => Math.abs(p.z) > WALL.z), a = arm[from], b = arm.at(-1), fade = o.createLinearGradient(X(a.x), Z(a.z), X(b.x), Z(b.z));
      fade.addColorStop(0, css(tone(BIOMES[FOREST]))); fade.addColorStop(0.3, css(tone(BIOMES[FOREST]))); fade.addColorStop(0.62, css(tone(BIOMES[h])));
      o.strokeStyle = fade; o.beginPath(); arm.slice(from).forEach((p, i) => o[i ? 'lineTo' : 'moveTo'](X(p.x), Z(p.z))); o.lineTo(X((b.x + CASTLES[h][0]) / 2), Z((b.z + CASTLES[h][1]) / 2)); o.stroke();      // up to the gate
    });
    o.fillStyle = css(tone(BIOMES[FOREST])); townPath(o, X, Z, k, WALL.z + 0.5, inset); o.fill();
    c.globalAlpha = alpha; c.drawImage(sheet, 0, 0); c.globalAlpha = 1;
  }
  const speck = (x, z) => { c.fillStyle = css(rnd() < 0.6 ? COLORS.shade : PALETTE.foreground, 0.18); c.beginPath(); c.ellipse(X(x), Z(z), 1 + rnd() * 3, 1 + rnd() * 2, 0, 0, 7); c.fill(); };
  for (const arm of ARMS) for (const p of arm) if (Math.abs(p.z) > WALL.z) for (let i = 0; i < 9; i++) speck(p.x + (rnd() - 0.5) * 1.4, p.z + (rnd() - 0.5) * 1.4);
  c.save(); townPath(c, X, Z, k, WALL.z + 0.3, 0.05); c.clip(); for (let i = 0; i < 2600; i++) speck((rnd() - 0.5) * 10.5, (rnd() - 0.5) * 11.1); c.restore();
  // The banks of the river: wet earth, then a pale edge of sand.
  c.save(); c.beginPath(); c.rect(0, 0, cv.width, cv.height); c.rect(X(-WALL.x), Z(-WALL.z), WALL.x * 2 * k, WALL.z * 2 * k); c.clip('evenodd');
  RIVER.forEach((line, n) => { for (const [more, color, alpha] of [[0.75, COLORS.shade, 0.3], [0.42, mix(COLORS.road, COLORS.ground, 0.35), 0.9], [0.16, mix(COLORS.shade, COLORS.water, 0.5), 1]]) { c.fillStyle = css(color, alpha); for (let i = 1; i < line.length; i++) { const p = line[i], w = riverHalf(n, i) + more; c.beginPath(); c.arc(X(p.x), Z(p.z), w * k, 0, 7); if (alpha < 1 && i % 2) continue; c.fill(); } } });
  c.restore();
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return tex;
}

// How wide the river is at a point: one plot on your land, wider beyond it, widest at the mouth.
const riverHalf = (n, i) => { const line = RIVER[n], x = Math.abs(line[i].x), out = Math.min(1, Math.max(0, x - 18) / 10); return 0.62 + out * 0.45 + (n ? Math.max(0, i / (line.length - 1) - 0.72) * 4 : 0); };

// What the streets and the square inside the wall are paved with. Level II of the hall brings rough field stones with earth
// between them, level III even cobbles with kerbs, and the compass where the roads meet.
// It thins out into the earth of the road just outside the passages.
const PAVED = { w: WALL.x * 2, d: 13.2 };
function paintPaving(level) {
  const k = 64, cv = document.createElement('canvas'); cv.width = PAVED.w * k; cv.height = PAVED.d * k;
  const c = cv.getContext('2d'), X = x => (x + PAVED.w / 2) * k, Z = z => (z + PAVED.d / 2) * k, css = (col, a = 1) => { const { r, g, b } = new THREE.Color(col).getRGB({}, THREE.SRGBColorSpace); return `rgba(${r * 255 | 0},${g * 255 | 0},${b * 255 | 0},${a})`; };
  let s = 23; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, ends = 5, w = STREET + CELL / 2, d = PAVED.d / 2;
  const paved = mix(COLORS.road, COLORS.stone, level === 1 ? 0.3 : 0.45), stays = z => rnd() > (Math.abs(z) - ends) / (d - 0.15 - ends);
  c.save(); townPath(c, X, Z, k, d, 0.03); c.clip();
  if (level === 1) {
    const size = 0.44;
    for (let j = Math.floor(-d / size); j < d / size; j++) for (let i = Math.floor(-w / size) - 1; i < w / size + 1; i++) {
      const cx = (i + 0.5 + (j & 1) * 0.5 + (rnd() - 0.5) * 0.3) * size, cz = (j + 0.5 + (rnd() - 0.5) * 0.3) * size, r = size * (0.34 + rnd() * 0.16), turn = rnd() * 6, n = 6;
      if (rnd() < 0.13 || !stays(cz)) continue;          // earth shows where a stone is missing
      for (const [grow, color] of [[1.18, mix(COLORS.shade, COLORS.road, 0.25)], [1, mix(paved, rnd() < 0.55 ? COLORS.shade : COLORS.stone, rnd() * 0.45)]]) {
        c.fillStyle = css(color); c.beginPath();
        for (let q = 0; q < n; q++) { const a = turn + q / n * 6.283, l = r * grow * (0.86 + ((q * 7 + i * 3 + j * 5) % 4 + 4) % 4 * 0.07); c.lineTo(X(cx + Math.cos(a) * l), Z(cz + Math.sin(a) * l * 0.88)); }
        c.closePath(); c.fill();
      }
    }
  } else {
    const size = 0.35, mortar = mix(COLORS.shade, paved, 0.55);
    c.fillStyle = css(mortar); c.fillRect(0, Z(-ends), cv.width, ends * 2 * k);
    for (let j = Math.floor(-d / size); j < d / size; j++) for (let i = Math.floor(-w / size) - 1; i < w / size + 1; i++) {
      const x = (i + (j & 1) / 2) * size, z = j * size, color = css(mix(paved, rnd() < 0.5 ? COLORS.shade : PALETTE.foreground, rnd() * 0.22));
      if (!stays(z + (z > 0 ? size : 0))) continue;
      if (Math.abs(z + size / 2) > ends - size) { c.fillStyle = css(mortar); c.fillRect(X(x), Z(z), size * k + 1, size * k + 1); }
      c.fillStyle = color; c.beginPath(); c.roundRect(X(x + 0.02), Z(z + 0.02), (size - 0.04) * k, (size - 0.04) * k, 5); c.fill();
    }
    // One line of kerbstones round the whole shape, so it never crosses a street.
    c.save(); c.beginPath(); c.rect(0, Z(-ends - 0.1), cv.width, (ends + 0.1) * 2 * k); c.clip();
    for (const [width, color, dash] of [[0.2, mortar, []], [0.16, mix(COLORS.stone, PALETTE.foreground, 0.16), [0.46 * k, 0.04 * k]]]) { c.lineWidth = width * k; c.strokeStyle = css(color); c.setLineDash(dash); townPath(c, X, Z, k, d, 0.1); c.stroke(); }
    c.setLineDash([]); c.restore();
  }
  c.restore();
  if (level === 2) {
    const disc = (r, color, a = 1) => { c.fillStyle = css(color, a); c.beginPath(); c.arc(X(SQUARE.x), Z(SQUARE.z), r * k, 0, 7); c.fill(); };
    disc(1.25, COLORS.shade); disc(1.15, mix(paved, PALETTE.foreground, 0.12)); disc(0.95, COLORS.shade, 0.75);
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, l = i % 2 ? 0.6 : 0.92; c.fillStyle = css(i % 2 ? paved : mix(COLORS.you, COLORS.shade, 0.25)); c.beginPath(); for (const [t, r] of [[a, l], [a + 0.4, 0.24], [a - 0.4, 0.24]]) c.lineTo(X(SQUARE.x + Math.cos(t) * r), Z(SQUARE.z + Math.sin(t) * r)); c.closePath(); c.fill(); }
  }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return tex;
}
let paving = null;
const pavings = [];
function drawPaving() {
  const level = state === 'title' ? 0 : hallTier();
  paving.visible = level > 0;
  if (level && paving.material.map !== (pavings[level] ??= paintPaving(level))) { paving.material.map = pavings[level]; paving.material.needsUpdate = true; }
}

// A flat ribbon along a line, `half(i)` wide to each side. Its texture runs along it.
function ribbon(line, half, y, fade) {
  const at = [], uv = [], tint = [], index = []; let along = 0;
  line.forEach((p, i) => {
    const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], d = dist(a, b), nx = -(b.z - a.z) / d, nz = (b.x - a.x) / d, w = half(i);
    if (i) along += dist(p, line[i - 1]);
    for (const s of [-1, 1]) { at.push(p.x + nx * w * s, y, p.z + nz * w * s); uv.push(along / 6, (s + 1) / 2); tint.push(1, 1, 1, fade(i / (line.length - 1))); }
    if (i) { const n = i * 2; index.push(n - 2, n - 1, n, n - 1, n + 1, n); }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(tint, 4)); g.setIndex(index); g.computeVertexNormals();
  return g;
}
let ripples = null;
function buildRiver(water) {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 96;
  const c = cv.getContext('2d'); let s = 5; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  c.lineCap = 'round'; c.strokeStyle = '#ffffff';
  for (let i = 0; i < 34; i++) {
    const x = rnd() * 512, y = 8 + rnd() * 80, l = 25 + rnd() * 90, bend = (rnd() - 0.5) * 9;
    c.globalAlpha = 0.25 + rnd() * 0.6; c.lineWidth = 1.5 + rnd() * 2.5;
    for (const o of [-512, 0, 512]) { c.beginPath(); c.moveTo(x + o, y); c.quadraticCurveTo(x + o + l / 2, y + bend, x + o + l, y); c.stroke(); }      // it repeats without a seam
  }
  ripples = new THREE.CanvasTexture(cv); ripples.wrapS = THREE.RepeatWrapping; ripples.anisotropy = 8;
  const foam = new THREE.MeshBasicMaterial({ map: ripples, color: mix(COLORS.water, dark ? PALETTE.foreground : '#ffffff', dark ? 0.5 : 0.75), transparent: true, opacity: 0.75, vertexColors: true, depthWrite: false, side: THREE.DoubleSide });
  RIVER.forEach((line, n) => {
    const bed = new THREE.Mesh(ribbon(line, i => riverHalf(n, i), 0.03, () => 1), water); bed.receiveShadow = true; scene.add(bed);
    scene.add(new THREE.Mesh(ribbon(line, i => riverHalf(n, i) * 0.92, 0.045, t => n ? Math.min(1, (1 - t) * 6) : 1), foam));
  });
  // The arches through which it runs under the town, with a grate in each.
  for (const x of [-1, 1]) { const g = buildWaterGate(); g.position.set(x * (WALL.x + 0.1), 0, DIVIDE.z); g.rotation.y = x * Math.PI / 2; scene.add(g); }
}
const ridgeColor = p => { _c.set(0, 0, 0); biomeAt(p.x, p.z).forEach((t, n) => { const q = BIOMES[n].rock; _c.r += q.r * t; _c.g += q.g * t; _c.b += q.b * t; }); return _c; };
// A chain of rocks from the wall to the ends of the country, low on your land and higher beyond it.
function buildRidge() {
  let s = 31; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, rocks = [];
  for (const line of RIDGE) for (const p of line) {
    const far = Math.min(1, Math.max(0, Math.abs(p.z) - 13.5) / 9), n = 2 + Math.round(far * 2);
    for (let i = 0; i < n; i++) rocks.push({ x: p.x + (rnd() - 0.5) * (0.55 + far * 2.6), z: p.z + (rnd() - 0.5) * 0.7, k: (0.42 + rnd() * 0.3) * (1 + far * 1.1), tall: 0.95 + rnd() * 0.75 });
  }
  const mesh = instanced(geo('Dodecahedron', 1, 0), matte({ roughness: 1, flatShading: true }), rocks.length); mesh.receiveShadow = true;
  rocks.forEach((r, i) => { _e.set(rnd() * 0.5, rnd() * 6, rnd() * 0.5); mesh.setMatrixAt(i, _m.compose(_p.set(r.x, r.k * 0.3, r.z), _q.setFromEuler(_e), _s.set(r.k, r.k * r.tall, r.k))); mesh.setColorAt(i, ridgeColor(r).lerp(rnd() < 0.3 && biomeAt(r.x, r.z)[GREY] < 0.2 ? COLORS.tree : COLORS.shade, 0.1 + rnd() * 0.45)); });
  mesh.count = rocks.length;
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
      for (; left < d; left += 1.75) if (nearAny(RIVER, { x: p.x + (q.x - p.x) * left / d, z: p.z + (q.z - p.z) * left / d }) > 1.35) dashes.push({ x: p.x + (q.x - p.x) * left / d, z: p.z + (q.z - p.z) * left / d, turn: Math.atan2(q.x - p.x, q.z - p.z), color });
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

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(GW, GD), matte({ map: paintGround(), roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const beyond = new THREE.Mesh(new THREE.PlaneGeometry(600, 460), matte({ map: new THREE.CanvasTexture(paintBiomes(600, 460, 0.5)), roughness: 1 }));
  beyond.material.map.colorSpace = THREE.SRGBColorSpace;
  beyond.rotation.x = -Math.PI / 2; beyond.position.y = -0.05; scene.add(beyond);
  ground.renderOrder = 1; beyond.renderOrder = 2;       // last, so nothing is painted that something else covers
  const water = livelyWater(new THREE.MeshStandardMaterial({ color: COLORS.water, roughness: 0.35, metalness: 0.1 }));
  for (const [x, z, w, d] of SEA) { const sea = new THREE.Mesh(new THREE.CircleGeometry(1, 72), water); sea.rotation.x = -Math.PI / 2; sea.position.set(x, 0.03, z); sea.scale.set(w, d, 1); sea.receiveShadow = true; scene.add(sea); }
  buildRiver(water);
  buildRidge();
  paving = new THREE.Mesh(new THREE.PlaneGeometry(PAVED.w, PAVED.d), matte({ roughness: 1, transparent: true })); paving.rotation.x = -Math.PI / 2; paving.position.y = 0.025; paving.receiveShadow = true; paving.visible = false; scene.add(paving);

  // The wall round the town, open where the gates stand.
  const wall = mat(COLORS.stone), posts = [];
  const along = (x0, z0, x1, z1) => { const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 0.7); for (let i = 0; i <= n; i++) { const p = { x: x0 + (x1 - x0) * i / n, z: z0 + (z1 - z0) * i / n }; if (!GATES.some(g => Math.abs(p.z - g.z) < 1 && Math.abs(p.x - g.x) < 1.95) && !(Math.abs(p.x) > WALL.x && Math.abs(p.z - DIVIDE.z) < 1.05)) posts.push(p); } };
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

  let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  // A few homes in every territory, so it looks lived in.
  const cottages = [];
  for (let h = 0; h < 4; h++) for (let tries = 0, n = 0; tries < 300 && n < 9; tries++) {
    const p = { x: CASTLES[h][0] + (rnd() - 0.5) * 42, z: CASTLES[h][1] + (rnd() - 0.5) * 30 }, road = nearestRoad(p).d, castle = Math.hypot(p.x - CASTLES[h][0], p.z - CASTLES[h][1]);
    if (depthIn(h, p) < 1.5 || nearAny(RIVER, p) < 2.6 || nearAny(RIDGE, p) < 3 || road < 2 || road > 8 || castle < 7.5 || cottages.some(q => dist(p, q) < 2) || WATCHTOWERS.some(w => dist(w, p) < 2) || inSea(p, 1.6)) continue;
    const m = buildCottage(h); m.position.set(p.x, 0, p.z); m.rotation.y = rnd() * 6; scene.add(m); cottages.push(p); n++;
  }
  buildWilds(rnd, cottages);
  buildGrass(); buildNature(); buildAnimals();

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

  const cloth = matte({ roughness: 0.8, flatShading: true, emissive: '#ffffff', emissiveIntensity: 0 }), steel = mat(mix(PALETTE.foreground, dark ? '#ffffff' : PALETTE.background, 0.35)), skin = mat(COLORS.shade);
  soldiers = {
    body: instanced(geo('Cylinder', 0.13, 0.22, 0.46, 6), cloth, MAX_FIGURES), head: instanced(geo('Sphere', 0.13, 7, 5), steel, MAX_FIGURES, false),
    shield: instanced(geo('Box', 0.26, 0.32, 0.06), cloth, MAX_FIGURES), spear: instanced(geo('Box', 0.035, 0.035, 0.95), steel, MAX_FIGURES, false),
    pole: instanced(geo('Box', 0.05, 1.6, 0.05), skin, MAX_FIGURES, false), flag: instanced(geo('Box', 0.03, 0.42, 0.62), cloth, MAX_FIGURES),
  };
  const flat = () => new THREE.MeshBasicMaterial({ depthTest: false, transparent: true });
  bars = { back: instanced(new THREE.PlaneGeometry(1, 0.14), flat(), 160), fill: instanced(new THREE.PlaneGeometry(1, 0.09), flat(), 160) };
  bars.back.renderOrder = 9; bars.fill.renderOrder = 10; bars.back.castShadow = bars.fill.castShadow = false;
  darts = [instanced(geo('Box', 0.04, 0.04, 0.6), steel, 80, false), instanced(geo('Box', 0.08, 0.08, 1.2), mat(COLORS.wood), 40, false), instanced(geo('Dodecahedron', 0.22, 0), mat(COLORS.stone), 40, false), instanced(geo('Dodecahedron', 0.17, 0), mat(COLORS.stone), 60, false)];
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
  ghost = Object.fromEntries([...BUILDINGS, ...BRANCHES].map(b => { const g = seeThrough(models[b.id]()); g.visible = false; scene.add(g); return [b.id, g]; }));

  if (dark && launchParam('bloom') !== '0') {
    composer = new THREE.EffectComposer(renderer, new THREE.WebGLRenderTarget(innerWidth, innerHeight, { format: THREE.RGBFormat, type: THREE.UnsignedInt101111Type, samples: DETAIL === 2 ? 4 : 0 }));
    composer.addPass(new THREE.RenderPass(scene, camera));
    const glow = new THREE.UnrealBloomPass(new THREE.Vector2(innerWidth / 2, innerHeight / 2), 0.32, 0.5, 0.82), sized = glow.setSize;
    glow.setSize = (w, h) => sized.call(glow, w / 2, h / 2);      // a glow is soft anyway, and this is four times less work
    composer.addPass(glow);
    composer.addPass(new THREE.OutputPass());
    if (DETAIL < 2) composer.addPass(smoothEdges());
  }
  buildInterface();
  const canvas = renderer.domElement;
  canvas.addEventListener('pointermove', () => { _pointerMoved = true; });
  canvas.addEventListener('pointerdown', e => { pointer.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); _pointerMoved = true; });
  listenForView(canvas);
}
