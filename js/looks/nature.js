'use strict';

// ---- Mist, sand, wind and weather: looks only -------------------------------------------------------------
// Everything here is a handful of draw calls that a shader moves, so the processor has next to nothing to do. Chance comes from
// Math.random, never from random(): a seeded war must not depend on the weather.
const clockOf = { value: 0 };                            // seconds of moving time, shared by every shader here
const between = (a, b) => a + Math.random() * (b - a);
const MISTY = mix(PALETTE.background, dark ? mix(PALETTE.foreground, '#ffffff', 0.3) : '#ffffff', dark ? 0.72 : 0.8);

// Soft clouds lying flat over the ground. Each drifts along its own way, fading in and out, so nothing ever pops up.
// A cloud is { x, y, z, w, d, dx, dz, every }: its middle, half its size, how far it drifts and how long that takes.
let _puffMap = null;
function puffMap() {
  if (_puffMap) return _puffMap;
  const cv = document.createElement('canvas'); cv.width = cv.height = 128;
  const c = cv.getContext('2d'); let s = 3; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 26; i++) {
    const a = rnd() * 6.28, far = rnd() * 34, r = 14 + rnd() * (30 - far * 0.45), x = 64 + Math.cos(a) * far, y = 64 + Math.sin(a) * far, g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(255,255,255,0.3)'); g.addColorStop(0.5, 'rgba(255,255,255,0.12)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128);
  }
  return _puffMap = new THREE.CanvasTexture(cv);
}
function puffs(list, color, order = 5) {
  const flat = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), g = new THREE.InstancedBufferGeometry(); g.index = flat.index; g.attributes.position = flat.attributes.position; g.attributes.uv = flat.attributes.uv;
  g.setAttribute('spot', new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap(p => [p.x, p.y, p.z, Math.random()])), 4));
  g.setAttribute('way', new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap(p => [p.w * (Math.random() < 0.5 ? -1 : 1), p.d, p.dx, p.dz])), 4));
  g.setAttribute('pace', new THREE.InstancedBufferAttribute(new Float32Array(list.map(p => 1 / p.every)), 1));
  g.instanceCount = list.length;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { clock: clockOf, amount: { value: 0 }, color: { value: new THREE.Color(color) }, map: { value: puffMap() } },
    vertexShader: `attribute vec4 spot, way; attribute float pace; uniform float clock; varying vec2 vAt; varying float vShow;
      void main() { float u = fract(spot.w + clock * pace); vAt = uv; vShow = sin(u * 3.14159); vShow *= vShow;
        vec3 p = vec3(position.x * way.x, 0.0, position.z * way.y) + spot.xyz; p.xz += way.zw * (u - 0.5); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `uniform float amount; uniform vec3 color; uniform sampler2D map; varying vec2 vAt; varying float vShow;
      void main() { gl_FragColor = vec4(color, texture2D(map, vAt).a * vShow * amount);
        #include <colorspace_fragment>
      }`,
  }));
  m.frustumCulled = false; m.renderOrder = order; m.visible = false; scene.add(m);
  return m;
}
// Many small things in the air: rain and sand as short lines, snow and petals as dots. They fall from `tall` and `move` sideways
// meanwhile; `amount` is the share of them that shows.
function flecks(list, { color, line = null, tall, fall, move = [0, 0], size = 1, opacity = 1, sway = 0 }) {
  const ends = line ? [0, 1] : [0], g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(list.flatMap(p => { const a = Math.random(); return ends.flatMap(() => [p.x, a, p.z]); }), 3));
  g.setAttribute('extra', new THREE.Float32BufferAttribute(list.flatMap(() => { const a = Math.random(), b = Math.random(); return ends.flatMap(e => [e, a, b]); }), 3));
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { clock: clockOf, amount: { value: 0 }, color: { value: new THREE.Color(color) }, zoom: { value: 1 } },
    vertexShader: `attribute vec3 extra; uniform float clock, amount, zoom; varying float vShow, vDim;
      void main() { vDim = 0.35 + 0.65 * extra.z; float u = fract(position.y + clock * ${fall.toFixed(3)} * (0.8 + extra.z * 0.4)), y = ${tall.toFixed(2)} * (1.0 - u);
        vec3 p = vec3(position.x + ${move[0].toFixed(2)} * (u - 0.5), y, position.z + ${move[1].toFixed(2)} * (u - 0.5));
        p.x += sin(clock * 1.3 + extra.z * 40.0) * ${sway.toFixed(2)}; p.z += cos(clock * 1.1 + extra.z * 60.0) * ${(sway * 0.6).toFixed(2)};
        ${line ? `p += vec3(${line.map(v => v.toFixed(2)).join()}) * extra.x;` : ''}
        vShow = step(extra.y, amount) * smoothstep(0.0, 0.12, u) * smoothstep(1.0, 0.88, u);
        gl_Position = vShow > 0.0 ? projectionMatrix * viewMatrix * vec4(p, 1.0) : vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = max(1.5, ${size.toFixed(2)} * zoom * (0.7 + extra.z * 0.6)); }`,
    fragmentShader: `uniform vec3 color; varying float vShow, vDim;
      void main() { ${line ? '' : 'if (length(gl_PointCoord - 0.5) > 0.5) discard;'} gl_FragColor = vec4(color, vShow * vDim * ${opacity.toFixed(2)});
        #include <colorspace_fragment>
      }`,
  });
  const m = line ? new THREE.LineSegments(g, material) : new THREE.Points(g, material);
  m.frustumCulled = false; m.renderOrder = 6; m.visible = false; scene.add(m);
  return m;
}
function showing(m, amount) { m.visible = amount > 0.004; m.material.uniforms.amount.value = amount; }

// Points spread over the parts of the map where `share(x, z)` is high.
function strewn(n, share) {
  const list = [];
  for (let tries = 0; tries < n * 40 && list.length < n; tries++) { const x = between(-GW / 2, GW / 2), z = between(-GD / 2, GD / 2); if (Math.random() < share(x, z)) list.push({ x, z }); }
  return list;
}

// ---- Grass, and the wind in it ----------------------------------------------------------------------------
const blowing = { value: 0 };
const GUST = `float gust(vec2 p) { return (0.5 + 0.5 * sin(p.x * 0.33 + p.y * 0.12 - clock * 1.5)) * (0.65 + 0.35 * sin(p.y * 0.4 - p.x * 0.08 - clock * 0.6)); }`;
// Lets a material bend with the wind, `soft` at a height of one.
function bendable(material, soft) {
  material.onBeforeCompile = s => {
    s.uniforms.clock = clockOf; s.uniforms.blowing = blowing;
    s.vertexShader = 'uniform float clock, blowing;\n' + GUST + '\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec2 foot = instanceMatrix[3].xz; float high = position.y * position.y * ${soft.toFixed(3)}, blow = gust(foot) * blowing;
      vec4 lean = vec4(blow * high + sin(clock * 5.0 + foot.x * 3.0 + foot.y) * 0.18 * high * blowing, 0.0, blow * high * 0.3, 0.0);
      transformed += (lean * instanceMatrix).xyz / dot(instanceMatrix[0].xyz, instanceMatrix[0].xyz);
      ${soft > 0.5 ? 'vColor *= 1.0 + blow * position.y * 0.8;' : ''}`);
    if (soft > 0.5) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;');
  };
  return material;
}
function buildGrass() {
  if (!DETAIL) return;
  const at = [], tint = [], up = [], low = BIOMES[THORN].ground, high = mix(low, mix(PALETTE.green, PALETTE.yellow, 0.25), dark ? 0.5 : 0.4);
  for (let i = 0; i < 5; i++) {
    const a = i * 2.4, x = Math.cos(a) * 0.11, z = Math.sin(a) * 0.09, w = 0.035, h = 0.32 + (i % 3) * 0.09, lx = Math.cos(a) * 0.08;
    at.push(x - w, 0, z, x + w, 0, z, x + lx, h, z); up.push(0, 1, 0, 0, 1, 0, 0, 1, 0);
    for (const c of [low, low, high]) tint.push(c.r, c.g, c.b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(up, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(tint, 3));
  const spots = strewn([0, 5200, 12000][DETAIL], (x, z) => biomeAt(x, z)[THORN] > 0.6 && Math.sin(x * 0.45) + Math.sin(z * 0.5 + x * 0.15) > -0.7 && wildFree({ x, z }, 0.35) ? 1 : 0);
  const mesh = instanced(g, bendable(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), 2.2), spots.length); mesh.castShadow = false; mesh.receiveShadow = true;
  spots.forEach((p, i) => { _e.set(0, Math.random() * 6.28, 0); mesh.setMatrixAt(i, _m.compose(_p.set(p.x, 0, p.z), _q.setFromEuler(_e), _s.setScalar(between(0.8, 1.5)))); mesh.setColorAt(i, _c.setScalar(between(0.8, 1.15))); });
  mesh.count = spots.length;
}
// Slow swells and glints on the sea and the river, at the same place in both, so they meet without a seam.
function livelyWater(material) {
  if (!DETAIL) return material;
  material.onBeforeCompile = s => {
    s.uniforms.clock = clockOf;
    s.vertexShader = 'varying vec2 vSea;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvSea = (modelMatrix * vec4(position, 1.0)).xz;');
    s.fragmentShader = 'uniform float clock; varying vec2 vSea;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float swell = sin(vSea.x * 0.8 + vSea.y * 0.5 + clock * 0.7) + sin(vSea.x * -0.45 + vSea.y * 1.3 + clock * 0.9) + sin(vSea.x * 1.9 + vSea.y * 2.3 - clock * 1.1) * 0.6;
      float crest = sin(vSea.y * 5.0 + sin(vSea.x * 1.7 + clock * 0.6) * 1.6 + clock) * sin(vSea.x * 2.1 - clock * 0.5 + swell);
      diffuseColor.rgb *= 1.0 + swell * 0.07; diffuseColor.rgb += smoothstep(0.8, 1.0, crest) * vec3(${dark ? '0.10, 0.13, 0.15' : '0.2'});`);
  };
  return material;
}

// ---- The weather -------------------------------------------------------------------------------------------
// Fair most of the time. `air` glides towards the sky of the day; `left` is how long that one stays.
const SKIES = {
  fair: { sun: 0, cloud: 0.35, fog: 0, rain: 0, last: [45, 90] }, sunny: { sun: 1, cloud: 0, fog: 0, rain: 0, last: [50, 100] },
  cloudy: { sun: -0.4, cloud: 1, fog: 0, rain: 0, last: [25, 45] }, foggy: { sun: -0.6, cloud: 0, fog: 1, rain: 0, last: [35, 60] }, rainy: { sun: -1, cloud: 0.2, fog: 0.25, rain: 1, last: [30, 55] },
};
// What may follow: rain only comes out of clouds.
const TURNS = { fair: ['sunny', 'sunny', 'cloudy', 'foggy'], sunny: ['fair', 'cloudy'], cloudy: ['rainy', 'rainy', 'fair'], foggy: ['fair', 'sunny'], rainy: ['fair', 'foggy', 'sunny'] };
const sky = { now: 'fair', left: 30, air: { sun: 0, cloud: 0, fog: 0, rain: 0 } }, storm = { on: false, left: 25, power: 0 };
let nature = null, _sunny = null;
const SUNLIGHT = new THREE.Color('#ffffff'), WARM = new THREE.Color('#ffe2b0'), GREY_LIGHT = new THREE.Color('#c4d2e6'), CLEAR = new THREE.Color(PALETTE.background);
function buildNature() {
  const river = [], more = DETAIL === 2 ? 1.5 : 1;
  RIVER.forEach((line, n) => line.forEach((p, i) => {
    const q = line[Math.min(line.length - 1, i + 1)], step = Math.max(1, Math.round(1.7 / more / (dist(line[0], line[1]) || 1)));
    if (i % step || Math.abs(p.x) < WALL.x + 2.2) return;
    const w = riverHalf(n, i), l = dist(p, q) || 1;
    river.push({ x: p.x + between(-0.5, 0.5), y: between(0.35, 0.8), z: p.z + between(-0.5, 0.5), w: between(2.2, 3.8), d: w * between(1.3, 2.1), dx: (q.x - p.x) / l * 3, dz: (q.z - p.z) / l * 3, every: between(9, 17) });
  }));
  const over = (n, b, make) => strewn(n, (x, z) => biomeAt(x, z)[b] > 0.75 ? 1 : 0).map(p => ({ ...p, ...make() }));
  const dry = (x, z) => { const b = biomeAt(x, z); return 1 - b[CROWN] - b[GREY]; };
  nature = {
    mist: puffs(river, MISTY),
    frost: puffs(over(Math.round(30 * more), GREY, () => ({ y: between(0.8, 2), w: between(8, 14), d: between(4, 7), dx: between(4, 9), dz: between(-1, 1), every: between(20, 36) })), mix(SNOW, '#ffffff', 0.4)),
    veil: puffs(over(Math.round(34 * more), CROWN, () => ({ y: between(0.6, 2.4), w: between(7, 12), d: between(3, 5.5), dx: between(16, 26), dz: between(-3, 1), every: between(3.5, 6) })), mix(DUNE, dark ? PALETTE.background : '#ffffff', 0.12)),
    grains: flecks(over(Math.round(1500 * more), CROWN, () => ({})), { color: mix(DUNE, '#ffffff', 0.35), line: [-0.7, 0.03, 0.08], tall: 1.9, fall: 0.55, move: [15, -1.6], opacity: 0.55 }),
    petals: flecks(over(150, THORN, () => ({})), { color: mix(PALETTE.red, '#ffffff', 0.45), tall: 1.7, fall: 0.11, move: [13, 4], size: 0.075, sway: 0.5, opacity: 0.8 }),
    haze: puffs(strewn(30, () => 1).map(p => ({ ...p, y: between(2.6, 4.2), w: between(15, 26), d: between(7, 12), dx: between(8, 16), dz: between(-2, 2), every: between(26, 45) })), MISTY, 7),
    clouds: puffs(strewn(15, () => 1).map(p => ({ ...p, y: 4, w: between(12, 21), d: between(7, 11), dx: between(26, 40), dz: between(4, 9), every: between(40, 60) })), '#000000', 4),
    rain: flecks(strewn(Math.round(5200 * more), dry), { color: mix(PALETTE.blue, '#ffffff', dark ? 0.55 : 0), line: [0.09, 0.75, 0], tall: 9, fall: 1.5, move: [-1.1, 0], opacity: dark ? 0.42 : 0.5 }),
    snow: flecks(over(Math.round(1300 * more), GREY, () => ({})), { color: '#ffffff', tall: 8, fall: 0.13, move: [3, 1], size: 0.12, sway: 0.6, opacity: 0.85 }),
  };
  _sunny = { sun: sun.intensity, sky: scene.children.find(o => o.isHemisphereLight) }; _sunny.soft = _sunny.sky.intensity;
}
function setSky(now) { sky.now = now; sky.left = between(...SKIES[now].last); }
function drawNature(dt) {
  clockOf.value += dt;
  const turn = Math.min(1, dt * 0.22), { air } = sky;
  if ((sky.left -= dt) < 0) { const next = TURNS[sky.now]; setSky(next[Math.floor(Math.random() * next.length)]); }
  for (const key in air) air[key] = extras.weather ? air[key] + (SKIES[sky.now][key] - air[key]) * turn : 0;
  if ((storm.left -= dt) < 0) { storm.on = !storm.on; storm.left = storm.on ? between(14, 24) : between(40, 80); }
  storm.power += ((storm.on ? 1 : 0) - storm.power) * Math.min(1, dt * 0.6);
  blowing.value = extras.wind ? 1 + air.rain * 0.6 : 0;
  showing(nature.mist, extras.mist ? 0.42 + air.fog * 0.2 : 0); showing(nature.frost, extras.frost ? 0.3 : 0);
  showing(nature.veil, extras.sand ? 0.05 + storm.power * 0.8 : 0); showing(nature.grains, extras.sand ? 0.1 + storm.power * 0.9 : 0);
  showing(nature.petals, extras.wind ? 1 : 0);
  showing(nature.haze, air.fog * 0.34); showing(nature.clouds, Math.max(0, air.cloud) * (dark ? 0.42 : 0.2)); showing(nature.rain, air.rain); showing(nature.snow, air.rain);
  const near = innerHeight / 30 * view.zoom * renderer.getPixelRatio();
  nature.petals.material.uniforms.zoom.value = nature.snow.material.uniforms.zoom.value = near * 0.62;
  sun.intensity = _sunny.sun * (1 + (air.sun > 0 ? 0.16 : 0.34) * air.sun); _sunny.sky.intensity = _sunny.soft * (1 + (air.sun > 0 ? 0 : 0.1) * air.sun);
  sun.color.copy(SUNLIGHT).lerp(air.sun > 0 ? WARM : GREY_LIGHT, Math.abs(air.sun) * 0.7);
  setFog();
}
// The haze starts behind what the view looks at. On a foggy day it reaches it, and thickens towards the far side.
function setFog() {
  const d = _fit / view.zoom, thick = sky.air.fog;
  scene.fog.near = d + 40 - thick * 62; scene.fog.far = d + 130 - thick * 40;
  scene.fog.color.copy(CLEAR).lerp(MISTY, thick * 0.75); scene.background.copy(scene.fog.color);
}
