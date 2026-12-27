'use strict';

// ---- The five lands: looks only ---------------------------------------------------------------------------
// Every corner has its own: desert (Halvern), snow (Greymarch), meadows with rock pillars (Thornspire), a warm coast
// (Saltreach), in the order of the houses. Your own land in the middle is forest, FOREST. They fade into each other.
const FOREST = 4;
const SNOW = mix(PALETTE.foreground, '#ffffff', dark ? 0.35 : 0), LIMESTONE = mix(COLORS.stone, mix(PALETTE.yellow, '#ffffff', 0.55), dark ? 0.3 : 0.2);
// The theme's yellow and orange can be pale or pink, so sand and clay lean on fixed browns.
const DUNE = mix(PALETTE.yellow, '#d9a24f', 0.6), CLAY = mix(PALETTE.orange, '#b8683a', 0.65);
const BIOMES = dark ? [
  { ground: mix(PALETTE.background, DUNE, 0.42), spots: [mix(PALETTE.background, CLAY, 0.4), mix(PALETTE.background, DUNE, 0.65)], road: mix(mix(PALETTE.background, CLAY, 0.3), DUNE, 0.07), rock: mix(PALETTE.background, CLAY, 0.42) },
  { ground: mix(PALETTE.background, SNOW, 0.58), spots: [mix(PALETTE.background, SNOW, 0.85), mix(PALETTE.background, PALETTE.blue, 0.45)], road: mix(COLORS.shade, PALETTE.yellow, 0.05), rock: mix(COLORS.stone, SNOW, 0.5) },
  { ground: mix(PALETTE.background, mix(PALETTE.green, PALETTE.yellow, 0.3), 0.36), spots: [mix(PALETTE.background, PALETTE.green, 0.55), mix(PALETTE.background, PALETTE.green, 0.1)], road: COLORS.road, rock: mix(COLORS.stone, PALETTE.green, 0.12) },
  { ground: mix(PALETTE.background, mix(mix(DUNE, PALETTE.green, 0.5), PALETTE.foreground, 0.15), 0.4), spots: [mix(PALETTE.background, CLAY, 0.3), LIMESTONE], road: mix(COLORS.road, PALETTE.yellow, 0.1), rock: LIMESTONE },
  { ground: mix(PALETTE.background, PALETTE.green, 0.075), spots: [COLORS.tree, COLORS.ground], road: COLORS.road, rock: COLORS.stone },
] : [
  { ground: mix(mix(PALETTE.background, PALETTE.yellow, 0.4), PALETTE.orange, 0.08), spots: [mix(PALETTE.background, PALETTE.orange, 0.4), mix(PALETTE.background, PALETTE.yellow, 0.2)], road: mix(COLORS.road, PALETTE.orange, 0.3), rock: mix(COLORS.stone, PALETTE.orange, 0.4) },
  { ground: mix(PALETTE.background, '#ffffff', 0.7), spots: ['#ffffff', mix('#ffffff', PALETTE.blue, 0.25)], road: COLORS.road, rock: mix(COLORS.stone, '#ffffff', 0.45) },
  { ground: mix(PALETTE.background, mix(PALETTE.green, PALETTE.yellow, 0.2), 0.42), spots: [mix(PALETTE.background, PALETTE.green, 0.6), mix(PALETTE.background, PALETTE.green, 0.2)], road: COLORS.road, rock: COLORS.stone },
  { ground: mix(PALETTE.background, mix(PALETTE.yellow, PALETTE.green, 0.5), 0.26), spots: [mix(PALETTE.background, PALETTE.orange, 0.35), '#ffffff'], road: COLORS.road, rock: mix(COLORS.stone, '#ffffff', 0.4) },
  { ground: mix(PALETTE.background, PALETTE.green, 0.5), spots: [COLORS.tree, COLORS.ground], road: COLORS.road, rock: COLORS.stone },
];
const SAND = dark ? mix(PALETTE.background, mix(PALETTE.yellow, '#ffffff', 0.3), 0.5) : mix(PALETTE.background, PALETTE.yellow, 0.3);

// How much of each land there is at a point; the five add up to 1.
function biomeAt(x, z) {
  const wave = Math.sin(x * 0.21 + z * 0.13) + Math.sin(z * 0.29 - x * 0.09 + 2) + Math.sin((x + z) * 0.47) * 0.5;
  const out = (((Math.abs(x) / OVAL.x) ** OVAL.n + (Math.abs(z) / OVAL.z) ** OVAL.n) ** (1 / OVAL.n) - 1) * 14 + wave * 0.9;
  const mine = 1 - THREE.MathUtils.smoothstep(out, 5, 14.5), rest = 1 - mine;
  const east = THREE.MathUtils.smoothstep(x - DIVIDE.x + wave * 0.9, -4.5, 4.5), south = THREE.MathUtils.smoothstep(z - DIVIDE.z + wave * 0.9, -4.5, 4.5);
  return [(1 - east) * south * rest, east * (1 - south) * rest, east * south * rest, (1 - east) * (1 - south) * rest, mine];
}
const inSea = (p, shore = 0) => SEA.some(([x, z, w, d]) => Math.hypot((p.x - x) / (w + shore), (p.z - z) / (d + shore)) < 1);

// The ground colours alone, small and soft, for a plane of w by d units.
function paintBiomes(w, d, k) {
  const cv = document.createElement('canvas'); cv.width = w * k; cv.height = d * k;
  const c = cv.getContext('2d'), image = c.createImageData(cv.width, cv.height), colors = BIOMES.map(b => b.ground.getRGB({}, THREE.SRGBColorSpace));
  for (let j = 0, o = 0; j < cv.height; j++) for (let i = 0; i < cv.width; i++, o += 4) {
    const parts = biomeAt((i + 0.5) / k - w / 2, (j + 0.5) / k - d / 2); let r = 0, g = 0, b = 0;
    parts.forEach((t, n) => { r += colors[n].r * t; g += colors[n].g * t; b += colors[n].b * t; });
    image.data[o] = r * 255; image.data[o + 1] = g * 255; image.data[o + 2] = b * 255; image.data[o + 3] = 255;
  }
  c.putImageData(image, 0, 0);
  return cv;
}
// What lies on it: dunes, drifts, flowers, stony patches. X, Z and k are those of paintGround().
function paintDetails(c, X, Z, k, css, rnd) {
  const pick = (x, z) => { let t = rnd(); const parts = biomeAt(x, z); for (let n = 0; n < 5; n++) if ((t -= parts[n]) < 0) return n; return FOREST; };
  const blob = (x, z, w, h, turn) => { c.beginPath(); c.ellipse(X(x), Z(z), w * k, h * k, turn, 0, 7); c.fill(); };
  for (let i = 0; i < 4600; i++) {
    const x = (rnd() - 0.5) * GW, z = (rnd() - 0.5) * GD, b = pick(x, z), r = 1 + rnd() * 4;
    c.fillStyle = css(BIOMES[b].spots[rnd() < 0.5 ? 0 : 1], 0.06); blob(x, z, r, r * 0.6, rnd() * 3);
  }
  for (const g of GLADES) for (let i = 0; i < 26; i++) { const a = i * 2.4, l = Math.sqrt(i / 26) * 1.7; c.fillStyle = css(mix(COLORS.road, COLORS.ground, 0.35), 0.13); blob(g.x + Math.cos(a) * l, g.z + Math.sin(a) * l, 1.1, 0.8, a); }      // trodden earth, where bandits may settle
  const bloom = [PALETTE.red, PALETTE.yellow, PALETTE.magenta, PALETTE.foreground];
  c.lineCap = 'round';
  for (let i = 0; i < 19000; i++) {
    const x = (rnd() - 0.5) * GW, z = (rnd() - 0.5) * GD, b = pick(x, z);
    if (b === CROWN) {                                   // ripples in the sand
      if (i % 3) continue;
      c.strokeStyle = css(BIOMES[b].spots[i % 2], 0.28); c.lineWidth = 1.5 + rnd() * 1.5; const l = 0.5 + rnd() * 1.3;
      c.beginPath(); c.moveTo(X(x - l), Z(z)); c.quadraticCurveTo(X(x), Z(z - 0.35), X(x + l), Z(z + 0.1)); c.stroke();
    } else if (b === GREY) { if (i % 4) continue; c.fillStyle = css(BIOMES[b].spots[0], 0.3); blob(x, z, 0.3 + rnd() * 0.9, 0.12 + rnd() * 0.25, (rnd() - 0.5) * 0.5); }
    else if (b === THORN) {
      if (Math.sin(x * 0.7) + Math.sin(z * 0.8 + x * 0.2) > 0.5) { c.fillStyle = css(bloom[(Math.floor(x / 5) + Math.floor(z / 4) + 80) % 4], 0.75); for (let n = 0; n < 4; n++) blob(x + (rnd() - 0.5) * 0.9, z + (rnd() - 0.5) * 0.7, 0.07, 0.06, 0); }
      else { c.fillStyle = css(PALETTE.green, 0.28); c.fillRect(X(x), Z(z), 2, 3 + rnd() * 6); }
    } else if (b === SALT) { if (i % 2) continue; c.fillStyle = css(i % 3 ? BIOMES[b].spots[1] : PALETTE.yellow, i % 3 ? 0.3 : 0.22); if (i % 3) blob(x, z, 0.08 + rnd() * 0.2, 0.06 + rnd() * 0.12, rnd() * 3); else c.fillRect(X(x), Z(z), 2, 3 + rnd() * 6); }
    else { c.fillStyle = css(rnd() < 0.6 ? PALETTE.green : PALETTE.background, 0.2); c.fillRect(X(x), Z(z), 2, 3 + rnd() * 5); }
  }
}

// One shape out of many, coloured per part, so a whole kind of tree is a single draw call.
// A part is [geometry, colour, x, y, z, width, height, depth, tilt x, turn y, tilt z].
function moulded(parts) {
  const at = [], normal = [], tint = [];
  for (const [g, color, x = 0, y = 0, z = 0, w = 1, h = w, d = w, rx = 0, ry = 0, rz = 0] of parts) {
    const m = (g.index ? g.toNonIndexed() : g.clone()).applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(w, h, d))), c = new THREE.Color(color);
    at.push(...m.attributes.position.array); normal.push(...m.attributes.normal.array);
    for (let i = 0; i < m.attributes.position.count; i++) tint.push(c.r, c.g, c.b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(tint, 3));
  return g;
}
function wildShapes() {
  const cone = geo('Cone', 1, 1, 6), rod = geo('Cylinder', 1, 1.2, 1, 6), ball = geo('Icosahedron', 1, 0), blob = geo('Icosahedron', 1, 1), rock = geo('Dodecahedron', 1, 0), wood = COLORS.wood;
  const leaf = (t, to = PALETTE.green) => mix(COLORS.tree, to, t), snow = dark ? mix(SNOW, '#ffffff', 0.5) : '#ffffff', fir = mix(COLORS.tree, PALETTE.blue, 0.12), cliff = mix(PALETTE.background, PALETTE.foreground, dark ? 0.36 : 0.45);
  const cactus = mix(PALETTE.background, mix(PALETTE.green, PALETTE.cyan, 0.3), dark ? 0.6 : 0.8), sandstone = BIOMES[CROWN].rock, karst = mix(mix(COLORS.stone, PALETTE.foreground, 0.2), PALETTE.green, 0.07), moss = mix(PALETTE.background, PALETTE.green, dark ? 0.5 : 0.75);
  const pillar = (x, z, r, h, seed) => [0, 1, 2, 3].map(i => [geo('Cylinder', 0.86, 1, 1, 7), i % 2 ? karst : mix(karst, COLORS.shade, 0.25), x + Math.sin(seed + i * 2) * r * 0.13, h * (i + 0.5) / 4, z + Math.cos(seed + i * 3) * r * 0.13, r * (1.12 - i * 0.1), h / 4 + 0.05, r * (1.05 - i * 0.1), 0, seed + i])
    .concat([[blob, moss, x + Math.sin(seed + 6) * r * 0.13, h + 0.02, z, r * 0.92, r * 0.5, r * 0.88], [ball, leaf(0.3), x + r * 0.3, h + r * 0.42, z, r * 0.4, r * 0.42, r * 0.4], [ball, moss, x + r * 0.8, h * 0.52, z + r * 0.35, r * 0.34, r * 0.24, r * 0.34], [ball, leaf(0.25), x - r * 0.72, h * 0.77, z + r * 0.42, r * 0.3, r * 0.22, r * 0.3], [ball, moss, x - r * 0.8, h * 0.05, z + r * 0.7, r * 0.6, r * 0.4, r * 0.6]]);
  const peak = (x, z, r, h, turn) => [[geo('Cone', 1, 1, 5), cliff, x, h / 2 - 0.2, z, r, h, r, 0, turn], [geo('Cone', 1, 1, 5), snow, x, h * 0.78 - 0.14, z, r * 0.47, h * 0.47, r * 0.47, 0, turn], [geo('Cone', 1, 1, 5), mix(cliff, snow, 0.5), x + r * 0.3, h * 0.24, z + r * 0.35, r * 0.62, h * 0.5, r * 0.62, 0, turn + 0.7]];
  return {
    pine: [[rod, wood, 0, 0.25, 0, 0.08, 0.5, 0.08], [cone, COLORS.tree, 0, 1, 0, 0.62, 1.2, 0.62], [cone, leaf(0.1), 0, 1.6, 0, 0.44, 1, 0.44, 0, 0.5], ...(DETAIL ? [[cone, leaf(0.17), 0, 2.05, 0, 0.28, 0.75, 0.28]] : [])],
    leafy: [[rod, wood, 0, 0.35, 0, 0.08, 0.7, 0.08], [blob, leaf(0.14), 0, 1.1, 0, 0.62, 0.6, 0.62], [ball, leaf(0.24), 0.3, 1.4, 0.12, 0.38]],
    snowy: [[rod, wood, 0, 0.25, 0, 0.08, 0.5, 0.08], [cone, fir, 0, 0.9, 0, 0.62, 1.1, 0.62], [cone, snow, 0, 1.2, 0, 0.42, 0.62, 0.42, 0, 0.5], [cone, fir, 0, 1.5, 0, 0.42, 0.8, 0.42, 0, 0.5], [cone, snow, 0, 1.82, 0, 0.26, 0.6, 0.26]],
    cypress: [[rod, wood, 0, 0.15, 0, 0.07, 0.3, 0.07], [blob, leaf(0.03), 0, 1.15, 0, 0.27, 1, 0.27], [cone, leaf(0.08), 0, 1.85, 0, 0.17, 0.9, 0.17]],
    olive: [[rod, wood, 0, 0.3, 0, 0.1, 0.65, 0.1, 0, 0, 0.25], [blob, leaf(0.25, mix(PALETTE.foreground, PALETTE.yellow, 0.4)), -0.05, 0.85, 0, 0.62, 0.36, 0.58], [ball, leaf(0.34, mix(PALETTE.foreground, PALETTE.yellow, 0.4)), 0.25, 1.05, 0.1, 0.35, 0.25, 0.35]],
    cactus: [[rod, cactus, 0, 0.85, 0, 0.17, 1.7, 0.17], [ball, cactus, 0, 1.7, 0, 0.18], [rod, cactus, 0.3, 0.75, 0, 0.1, 0.5, 0.1, 0, 0, Math.PI / 2], [rod, cactus, 0.52, 1.05, 0, 0.11, 0.7, 0.11], [ball, cactus, 0.52, 1.4, 0, 0.12], [rod, cactus, -0.28, 1.02, 0, 0.09, 0.45, 0.09, 0, 0, Math.PI / 2], [rod, cactus, -0.46, 1.25, 0, 0.1, 0.5, 0.1], [ball, PALETTE.red, 0, 1.9, 0, 0.09]],
    scrub: [[ball, mix(wood, PALETTE.yellow, 0.25), 0, 0.14, 0, 0.32, 0.22, 0.3], [ball, mix(wood, COLORS.tree, 0.4), 0.26, 0.1, 0.12, 0.2, 0.16, 0.2]],
    dune: [[blob, mix(BIOMES[CROWN].ground, PALETTE.yellow, dark ? 0.08 : 0.15), 0, 0, 0, 2.2, 0.42, 1]],
    stones: [[rock, sandstone, 0, 0.25, 0, 0.6, 0.5, 0.5, 0.2, 1], [rock, mix(sandstone, COLORS.shade, 0.3), 0.6, 0.15, 0.25, 0.32, 0.3, 0.32, 0, 2]],
    pale: [[rock, LIMESTONE, 0, 0.2, 0, 0.55, 0.42, 0.45, 0.2, 1], [rock, mix(LIMESTONE, COLORS.shade, 0.25), 0.5, 0.12, 0.25, 0.3, 0.26, 0.3, 0, 2]],
    pillar: pillar(0, 0, 0.95, 6, 1), pillars: [...pillar(-0.9, 0, 0.85, 7.2, 2), ...pillar(0.85, 0.5, 0.75, 4.8, 4), ...pillar(0.2, -1.1, 0.6, 3.6, 5)],
    peak: peak(0, 0, 2.6, 5, 0.4), peaks: [...peak(-1.2, 0, 2.7, 6, 1), ...peak(2, 0.6, 2.1, 4, 0.2)],
  };
}
// [half its width, its height] of the big ones, which must not stand in front of anything that matters.
const BULK = { pillar: [1.1, 6.6], pillars: [2, 7.8], peak: [2.8, 5], peaks: [4.4, 6], dune: [2.2, 0.4] };
const WILD = [                                         // what grows where, and how likely; [kind, chance]
  [['cactus', 0.09], ['scrub', 0.09], ['stones', 0.03], ['dune', 0.05]],
  [['snowy', 0.75]],
  [['leafy', 0.14]],
  [['cypress', 0.3], ['olive', 0.28], ['pale', 0.1]],
  [['pine', 0.62], ['leafy', 0.38]],
];
// Whether a small thing may stand at p without covering a road, water, a building or a mountain. Set by buildWilds().
let wildFree = null;
function buildWilds(rnd, cottages) {
  const spots = {}, big = [];
  const free = (p, r) => !(GLADES.some(g => dist(g, p) < r + 2.7) || nearestRoad(p).d < r + 1.3 || nearAny(RIVER, p) < r + 1.4 || nearAny(RIDGE, p) < r + 1.6 || WATCHTOWERS.some(w => dist(w, p) < r + 1.1) || cottages.some(q => dist(q, p) < r + 1.1) || borderDots.some(q => dist(q, p) < r + 0.3) || CASTLES.some(([x, z]) => Math.hypot(p.x - x, p.z - z) < r + 7) || inSea(p, r + 0.8));
  wildFree = (p, r) => free(p, r) && !big.some(q => dist(p, q) < q.r + r);
  const add = (kind, p, k) => (spots[kind] ??= []).push({ ...p, k, turn: rnd() * 6 });
  // Mountains and rock pillars first. The view is from the south, so a tall one hides what lies north of it.
  for (const [b, kinds, tries, most] of [[GREY, ['peak', 'peaks'], 1600, 26], [THORN, ['pillar', 'pillars'], 1600, 46]]) for (let i = 0, n = 0; i < tries && n < most; i++) {
    const p = { x: rnd() * (GW / 2 - 1), z: (b === GREY ? -1 : 1) * rnd() * (GD / 2 - 2) }, kind = kinds[rnd() < 0.5 ? 0 : 1], k = b === GREY ? 0.8 + rnd() * 0.95 : 0.6 + rnd() * 0.7, r = BULK[kind][0] * k, tall = BULK[kind][1] * k;
    if (biomeAt(p.x, p.z)[b] < 0.93 || big.some(q => dist(p, q) < (r + q.r) * 0.95)) continue;
    if (![0, 0.35, 0.7, 1].every(t => free({ x: p.x, z: p.z - tall * t }, r))) continue;
    add(kind, p, k); big.push({ ...p, r }); n++;
  }
  for (let i = 0, n = 0; i < 19000 && n < 1900; i++) {
    const p = { x: (rnd() - 0.5) * (GW - 8), z: (rnd() - 0.5) * (GD - 6) }, parts = biomeAt(p.x, p.z);
    let t = rnd(), b = 0; while (b < FOREST && (t -= parts[b]) >= 0) b++;
    const grove = Math.sin(p.x * 0.31 + 1) + Math.sin(p.z * 0.37) + Math.sin((p.x + p.z) * 0.17);
    if (grove < [-9, 0.1, 0.2, -0.5, -0.9][b]) continue;
    let q = rnd(); const kind = WILD[b].find(([, chance]) => (q -= chance) < 0)?.[0];
    if (!kind) continue;
    const home = inLand(p.x * 0.96, p.z * 0.95);          // on your land only where nothing can be built
    if (home) { const cell = cellAt(p.x, p.z); if (Math.abs(p.x) < WALL.x + 0.8 && Math.abs(p.z) < WALL.z + 0.8 || !cell || !blockedCells.has(cell.c + ',' + cell.r)) continue; }
    const k = (0.75 + rnd() * 0.7) * (home ? 0.65 : kind === 'cactus' ? 1.35 : 1), r = (BULK[kind]?.[0] ?? 0.4) * k;
    if (!free(p, r) || big.some(o => dist(p, o) < o.r + r)) continue;
    add(kind, p, k); n++;
  }
  const shapes = wildShapes(), plain = matte({ roughness: 1, flatShading: true, vertexColors: true });
  for (const [kind, list] of Object.entries(spots)) {
    const mesh = instanced(moulded(shapes[kind]), kind === 'leafy' ? bendable(plain.clone(), 0.035) : plain, list.length); mesh.receiveShadow = kind === 'dune';
    if (kind === 'dune') mesh.castShadow = false;
    list.forEach((p, i) => { _e.set(0, kind === 'dune' ? (p.turn - 3) * 0.12 : p.turn, 0); mesh.setMatrixAt(i, _m.compose(_p.set(p.x, 0, p.z), _q.setFromEuler(_e), _s.setScalar(p.k))); mesh.setColorAt(i, _c.setScalar(0.78 + rnd() * 0.3)); });
    mesh.count = list.length;
  }
  buildWeeds();
}

// A few dry bushes that the wind rolls across the desert.
let weedMesh = null;
const WEEDS = [[14.8, 1.5], [16.2, 1.1], [31.5, 1.7], [35, 1.3], [39, 1.9], [42.5, 1.2]].map(([z, pace], i) => ({ x: -72 + i * 10, z, pace, k: 0.3 + (i % 3) * 0.07, roll: i }));
function buildWeeds() {
  const twig = mix(COLORS.wood, PALETTE.yellow, 0.4), rings = [];
  for (let i = 0; i < 7; i++) rings.push([geo('Torus', 1, 0.07, 4, 11), i % 2 ? twig : COLORS.wood, 0, 0, 0, 0.75 + (i % 3) * 0.12, undefined, undefined, i * 1.3, i * 0.9, i * 2.1]);
  weedMesh = instanced(moulded(rings), matte({ roughness: 1, flatShading: true, vertexColors: true }), WEEDS.length, false);
  drawWeeds(0);
}
function drawWeeds(dt) {
  WEEDS.forEach((w, i) => {
    const gust = w.pace * (1 + 0.6 * Math.sin(w.roll * 0.35 + i));
    w.x += gust * dt; w.roll += gust * dt / w.k;
    if (w.x > -14) w.x = -76;
    const k = w.k * THREE.MathUtils.smoothstep(biomeAt(w.x, w.z)[CROWN], 0.35, 0.75) * THREE.MathUtils.smoothstep(w.x, -76, -73);
    _e.set(0, 0, -w.roll); _m.compose(_p.set(w.x, w.k + Math.abs(Math.sin(w.roll * 0.45)) * 0.35, w.z + Math.sin(w.x * 0.2 + i) * 0.7), _q.setFromEuler(_e), _s.setScalar(Math.max(0.001, k)));
    weedMesh.setMatrixAt(i, _m);
  });
  weedMesh.count = WEEDS.length; weedMesh.instanceMatrix.needsUpdate = true;
}
