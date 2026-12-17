/* KWIK — o protagonista: blocos verdes que se reorganizam a cada capítulo */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const K = window.KWIK;
const stage = document.getElementById('stage');
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

/* ---------- paleta ---------- */
const C = {
  g1: new THREE.Color('#1FB254'), g2: new THREE.Color('#2BD268'), g3: new THREE.Color('#14894A'),
  deep: new THREE.Color('#0E5B2E'), ink: new THREE.Color('#15281D'), white: new THREE.Color('#F4F1EA'),
  soil: new THREE.Color('#B88A5B'), wheat: new THREE.Color('#E3C27A'), mint: new THREE.Color('#BFE8CB')
};
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/* ---------- desenho 2D -> voxels ---------- */
function raster(w, h, draw, depth, pick) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); draw(g);
  const d = g.getImageData(0, 0, w, h).data, pts = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    if (d[i + 3] < 120) continue;
    const tag = d[i] > d[i + 1] ? (d[i] > d[i + 2] ? 'r' : 'b') : (d[i + 1] > d[i + 2] ? 'g' : 'b');
    for (let z = 0; z < depth; z++) pts.push({ p: [x, -y, z], c: pick(tag, x, y, z) });
  }
  return pts;
}
function line(g, pts, w) { g.lineWidth = w; g.lineCap = 'butt'; g.lineJoin = 'miter'; g.beginPath(); g.moveTo(...pts[0]); for (let i = 1; i < pts.length; i++) g.lineTo(...pts[i]); g.stroke(); }

/* ---------- as formas ---------- */
function shapeLogo() {
  return raster(44, 40, g => {
    g.fillStyle = g.strokeStyle = '#00ff00';
    g.fillRect(2, 26, 5, 13); g.fillRect(9, 19, 5, 20);
    g.fillRect(16, 9, 6, 30);
    g.strokeStyle = '#ff0000'; line(g, [[20, 29], [35, 11]], 5);
    g.strokeStyle = '#00ff00'; line(g, [[24, 25], [37, 38]], 5);
    g.fillStyle = '#ff0000'; g.beginPath(); g.moveTo(42, 2); g.lineTo(28, 4); g.lineTo(40, 16); g.fill();
  }, 2, (t, x, y) => t === 'r' ? C.g2 : (y > 36 ? C.g3 : C.g1));
}
function shapeBuilding() {
  const pts = [];
  const tower = (ox, W, D, H) => {
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (let z = 0; z < D; z++) {
      const edge = x === 0 || x === W - 1 || z === 0 || z === D - 1;
      if (!edge && y !== H - 1) continue;
      const corner = (x === 0 || x === W - 1) && (z === 0 || z === D - 1);
      const along = (z === 0 || z === D - 1) ? x : z;
      let c = C.g3;
      if (y === H - 1) c = C.g1;
      else if (!corner && y > 1 && y % 3 !== 0 && along % 2 === 1) c = (y + along) % 5 === 0 ? C.wheat : C.white;
      else if (corner) c = C.deep;
      if (y < 2 && z === D - 1 && Math.abs(x - (W - 1) / 2) < 1) c = C.ink;
      pts.push({ p: [ox + x, y, z], c });
    }
  };
  tower(0, 9, 7, 24); tower(10, 7, 5, 12);
  for (let y = 24; y < 28; y++) pts.push({ p: [4, y, 3], c: C.g2 });
  return pts;
}
function shapeSwap() {
  return raster(46, 32, g => {
    g.fillStyle = '#00ff00';
    g.fillRect(3, 5, 29, 6); g.beginPath(); g.moveTo(31, 0); g.lineTo(44, 8); g.lineTo(31, 16); g.fill();
    g.fillStyle = '#ff0000';
    g.fillRect(14, 21, 29, 6); g.beginPath(); g.moveTo(15, 16); g.lineTo(2, 24); g.lineTo(15, 32); g.fill();
  }, 2, t => t === 'g' ? C.g1 : C.ink);
}
function shapeCheck() {
  return raster(38, 38, g => {
    g.strokeStyle = '#ff0000'; g.lineWidth = 3; g.beginPath(); g.arc(19, 19, 16.5, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = '#00ff00'; line(g, [[10, 19], [16.5, 26], [29, 12]], 4.6);
  }, 2, t => t === 'g' ? C.g2 : C.mint);
}
function shapePercent() {
  return raster(38, 38, g => {
    g.strokeStyle = '#ff0000'; g.lineWidth = 4;
    g.beginPath(); g.arc(9.5, 9.5, 5.8, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.arc(28.5, 28.5, 5.8, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = '#00ff00'; line(g, [[31, 3], [7, 35]], 5.2);
  }, 2, t => t === 'g' ? C.g1 : C.ink);
}
function shapeField() {
  const pts = [], N = 30;
  for (let x = 0; x < N; x++) for (let z = 0; z < N; z++) {
    const h = Math.round(Math.sin(x * .22 + .6) * 1.3 + Math.cos(z * .18) * 1.1);
    const soil = z % 3 === 0;
    let c = soil ? C.soil : ((x + z) % 7 === 0 ? C.g2 : C.g1);
    if (!soil && x > 19) c = C.wheat;
    pts.push({ p: [x, h + (soil ? 0 : 1), z], c });
  }
  /* casinha da fazenda */
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) for (let z = 0; z < 3; z++) pts.push({ p: [4 + x, 3 + y, 4 + z], c: y === 3 ? C.deep : C.white });
  return pts;
}

/* normaliza: centraliza e cabe num cubo de lado 1 */
function normalize(list, sortKey) {
  const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
  list.forEach(o => o.p.forEach((v, i) => { mn[i] = Math.min(mn[i], v); mx[i] = Math.max(mx[i], v); }));
  const ext = Math.max(mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]) + 1;
  const ctr = mn.map((v, i) => (v + mx[i]) / 2);
  list.forEach(o => { o.p = o.p.map((v, i) => (v - ctr[i]) / ext); o.k = o.p[1] * 1 + o.p[0] * .35 + (rnd() - .5) * .08; });
  list.sort((a, b) => b.k - a.k);
  return { pts: list, vox: .9 / ext };
}

const SHAPES = {
  logo: { ...normalize(shapeLogo()), rx: 0, ry: -.18 },
  building: { ...normalize(shapeBuilding()), rx: .12, ry: -.62 },
  swap: { ...normalize(shapeSwap()), rx: 0, ry: .2 },
  check: { ...normalize(shapeCheck()), rx: 0, ry: -.22 },
  percent: { ...normalize(shapePercent()), rx: 0, ry: .22 },
  field: { ...normalize(shapeField()), rx: .62, ry: -.7 }
};
const N = Math.max(...Object.values(SHAPES).map(s => s.pts.length));

/* cada forma vira arrays de N instâncias (as que sobram encolhem para dentro de um bloco existente) */
Object.values(SHAPES).forEach(s => {
  const M = s.pts.length;
  s.P = new Float32Array(N * 3); s.S = new Float32Array(N); s.Cc = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const o = s.pts[i < M ? i : Math.floor(rnd() * M)];
    s.P.set(o.p, i * 3); s.S[i] = i < M ? s.vox : 0; s.Cc.set([o.c.r, o.c.g, o.c.b], i * 3);
  }
});
/* caos inicial (a bagunça antes da organização) */
const CHAOS = { P: new Float32Array(N * 3), S: new Float32Array(N), R: new Float32Array(N * 3) };
for (let i = 0; i < N; i++) {
  const a = rnd() * Math.PI * 2, r = .5 + rnd() * 1.3;
  CHAOS.P.set([Math.cos(a) * r * 1.4, (rnd() - .5) * 2.2, Math.sin(a) * r * .6 - .4], i * 3);
  CHAOS.S[i] = .012 + rnd() * .03;
  CHAOS.R.set([rnd() * 6, rnd() * 6, rnd() * 6], i * 3);
}
/* atraso, arco e giro individuais de cada bloco */
const DEL = new Float32Array(N), ARC = new Float32Array(N), SPIN = new Float32Array(N * 3);
for (let i = 0; i < N; i++) {
  DEL[i] = i / N * .55 + rnd() * .2;
  ARC[i] = .08 + rnd() * .28;
  SPIN.set([(rnd() - .5) * 5, (rnd() - .5) * 5, (rnd() - .5) * 3], i * 3);
}

/* ---------- three.js ---------- */
const mobile = () => window.innerWidth < 760;
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, mobile() ? 1.75 : 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = !mobile();
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
stage.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), .04).texture;

const camera = new THREE.PerspectiveCamera(30, 1, .1, 400);
const FOVT = Math.tan(THREE.MathUtils.degToRad(15));

const key = new THREE.DirectionalLight(0xffffff, 2.4);
key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -.0004; key.shadow.normalBias = .02;
scene.add(key, key.target);
scene.add(new THREE.HemisphereLight(0xffffff, 0x2a4a35, .55));
const rim = new THREE.DirectionalLight(0xbff5d0, 1.1); rim.position.set(-12, 6, -10); scene.add(rim);

const floor = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.ShadowMaterial({ opacity: .13 }));
floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

const geo = new RoundedBoxGeometry(1, 1, 1, 2, .14);
const mat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .32, metalness: 0, clearcoat: 1, clearcoatRoughness: .18, envMapIntensity: .9 });
const mesh = new THREE.InstancedMesh(geo, mat, N);
mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
mesh.castShadow = true; mesh.receiveShadow = true;
mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3);
mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
mesh.frustumCulled = false;
const group = new THREE.Group(); group.add(mesh); scene.add(group);

/* ---------- tamanho ---------- */
let VW = 1, VH = 1, dist = 60;
function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  dist = 60;
  camera.position.set(0, 0, dist); camera.updateProjectionMatrix();
  VH = 2 * dist * FOVT; VW = VH * camera.aspect;
}
window.addEventListener('resize', resize); resize();

/* ---------- mouse ---------- */
let mx = 0, my = 0, smx = 0, smy = 0;
window.addEventListener('pointermove', e => { mx = e.clientX / window.innerWidth - .5; my = e.clientY / window.innerHeight - .5; }, { passive: true });

/* ---------- loop ---------- */
const dummy = new THREE.Object3D(), col = new THREE.Color();
const cur = { x: 0, y: 0, s: 1, op: 1, rx: 0, ry: 0 };
let introT0 = null;
document.addEventListener('kwik:start', () => { introT0 = performance.now(); });
if (K.started) introT0 = performance.now();

function frame(now) {
  const A = K.a, B = K.b; if (!A) return;
  const t = K.t, SA = SHAPES[A.shape] || SHAPES.logo, SB = SHAPES[B.shape] || SHAPES.logo;
  const mob = mobile();

  /* alvo do grupo (posição na tela, tamanho, opacidade) */
  const sx = a => mob ? 0 : a.x * VW / 2, sy = a => mob ? (a.y ? a.y * VH / 2 : VH * .2) : a.y * VH / 2;
  const tx = lerp(sx(A), sx(B), ease(t)), ty = lerp(sy(A), sy(B), ease(t));
  const size = mob ? Math.min(VH * .3, VW * .78) : Math.min(VH * .56, VW * .34);
  const op = lerp(A.op, B.op, t);
  const sz = size * lerp(A.s || 1, B.s || 1, ease(t)) * (mob && (A.s < 1 || B.s < 1) ? 1.6 : 1);
  const k = .09;
  cur.x += (tx - cur.x) * k; cur.y += (ty - cur.y) * k; cur.s += (sz - cur.s) * k;
  stage.style.opacity = op.toFixed(3);
  if (op < .01) return;

  smx += (mx - smx) * .05; smy += (my - smy) * .05;
  const time = now / 1000;
  const intro = introT0 == null ? 0 : clamp((now - introT0) / 2600, 0, 1);
  const te = ease(t);
  group.position.set(cur.x, cur.y + Math.sin(time * .8) * .25, 0);
  group.scale.setScalar(cur.s);
  group.rotation.x = lerp(SA.rx, SB.rx, te) + smy * .25;
  group.rotation.y = lerp(SA.ry, SB.ry, te) + Math.sin(time * .35) * .14 + smx * .5;

  /* luz e chão acompanham o grupo */
  key.position.set(cur.x + cur.s * .6, cur.y + cur.s * 1.2, cur.s * 1.1);
  key.target.position.set(cur.x, cur.y, 0);
  const sc = key.shadow.camera; sc.left = sc.bottom = -cur.s; sc.right = sc.top = cur.s; sc.near = .1; sc.far = cur.s * 4; sc.updateProjectionMatrix();
  floor.position.y = cur.y - cur.s * .62;
  floor.material.opacity = K.dark ? 0 : .13;

  for (let i = 0; i < N; i++) {
    const i3 = i * 3;
    /* progresso individual com atraso: os blocos não chegam todos juntos */
    const li = ease(clamp((t - DEL[i] * .5) / .5, 0, 1));
    const bump = Math.sin(Math.PI * li);
    let px = lerp(SA.P[i3], SB.P[i3], li), py = lerp(SA.P[i3 + 1], SB.P[i3 + 1], li) + bump * ARC[i], pz = lerp(SA.P[i3 + 2], SB.P[i3 + 2], li) + bump * ARC[i] * .8;
    let s = lerp(SA.S[i], SB.S[i], li);
    if (s > 0 && bump > 0) s = Math.max(s, .012);
    let rx = SPIN[i3] * bump, ry = SPIN[i3 + 1] * bump, rz = SPIN[i3 + 2] * bump;
    let cr = lerp(SA.Cc[i3], SB.Cc[i3], li), cg = lerp(SA.Cc[i3 + 1], SB.Cc[i3 + 1], li), cb = lerp(SA.Cc[i3 + 2], SB.Cc[i3 + 2], li);

    if (intro < 1) {
      const ii = ease(clamp((intro - DEL[i] * .45) / .55, 0, 1)), ib = 1 - ii;
      const flo = Math.sin(time * 1.3 + i) * .02;
      px = lerp(CHAOS.P[i3], px, ii); py = lerp(CHAOS.P[i3 + 1] + flo, py, ii) + Math.sin(Math.PI * ii) * ARC[i] * .6; pz = lerp(CHAOS.P[i3 + 2], pz, ii);
      s = lerp(CHAOS.S[i], s, ii);
      rx += CHAOS.R[i3] * ib + time * .4 * ib; ry += CHAOS.R[i3 + 1] * ib; rz += CHAOS.R[i3 + 2] * ib;
      if (ii < 1) { cr = lerp(C.g1.r, cr, ii); cg = lerp(C.g1.g, cg, ii); cb = lerp(C.g1.b, cb, ii); }
    }
    dummy.position.set(px, py, pz);
    dummy.rotation.set(rx, ry, rz);
    dummy.scale.setScalar(s);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    col.setRGB(cr, cg, cb); mesh.setColorAt(i, col);
  }
  mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true;
  renderer.render(scene, camera);
}

/* rAF com reserva por setTimeout (painéis de preview seguram o rAF) */
let lastRaf = 0;
function loop(now) { lastRaf = performance.now(); frame(now); requestAnimationFrame(loop); }
requestAnimationFrame(loop);
setInterval(() => { if (performance.now() - lastRaf > 120) frame(performance.now()); }, 40);

/* primeiro quadro pronto: libera o loader */
frame(performance.now());
K.ready = true;
if (K.setLoad) K.setLoad(100);
