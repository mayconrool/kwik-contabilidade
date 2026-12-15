/* KWIK · a marca se constrói peça por peça e acende em verde */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const outBack = t => { const c = 1.5; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

const $ = s => document.querySelector(s);
const section = $('#contato'), canvas = $('#gl'), crisp = $('#crisp'), halo = $('#halo'), ring = $('#ring');
const steps = [...document.querySelectorAll('#steps li')], countN = $('#countN'), stage = $('.build__stage');
$('#ctaBtn').href = 'https://wa.me/5598988663080?text=' + encodeURIComponent('Olá, KWIK! Vim pelo site e quero falar com vocês.');

/* fantasma da logo (as peças cinzas do manual, à espera dos blocos) */
const ghost = crisp.cloneNode(); ghost.removeAttribute('id'); ghost.alt = '';
ghost.style.cssText = 'opacity:.07;filter:grayscale(1) brightness(2.2);transition:opacity .6s';
crisp.parentNode.insertBefore(ghost, crisp);

const data = await fetch('img/simbolo-kwik.json').then(r => r.json());
const GW = data.w, GH = data.h, U = 1 / GH, ASPECT = GW / GH;

/* ---------- blocos ---------- */
const WIN = [[.05, .33], [.29, .55], [.51, .76]]; /* janela de scroll de cada peça */
const cubes = [];
data.cells.forEach(([gx, gy, pc]) => {
  for (let z = 0; z < 2; z++) cubes.push({ gx, gy, pc: pc - 1, x: (gx + .5 - GW / 2) * U, y: -(gy + .5 - GH / 2) * U, z: (z - .5) * U });
});
const N = cubes.length;
$('#countT').textContent = N;
/* ordem de chegada dentro de cada peça */
[0, 1, 2].forEach(p => {
  const list = cubes.filter(c => c.pc === p);
  const key = p === 0 ? c => -c.y + c.x * .15 : p === 1 ? c => (c.gx < GW * .55 ? -c.y : 2 + c.gx * U) : c => -(c.x + c.y);
  list.sort((a, b) => key(b) - key(a));
  list.forEach((c, i) => { c.d = i / list.length * .62 + rnd() * .12; });
});
const DIAG = new THREE.Vector3(1, 1, 0).normalize();
cubes.forEach(c => {
  if (c.pc === 0) { c.sx = c.x + (rnd() - .5) * .15; c.sy = c.y - .9 - rnd() * .6; c.sz = c.z + (rnd() - .5) * .4; }
  else if (c.pc === 1) { const a = rnd() * Math.PI * 2; c.sx = c.x - .9 - rnd() * .6; c.sy = c.y + Math.sin(a) * .5; c.sz = c.z + .8 + rnd() * 1.2; }
  else { const k = .9 + rnd() * .7; c.sx = c.x - DIAG.x * k + (rnd() - .5) * .1; c.sy = c.y - DIAG.y * k + (rnd() - .5) * .1; c.sz = c.z + (rnd() - .5) * .3; }
  c.rx = (rnd() - .5) * 7; c.ry = (rnd() - .5) * 7; c.rz = (rnd() - .5) * 4;
  c.arc = .05 + rnd() * .2;
});

/* ---------- three.js ---------- */
const mobile = () => window.innerWidth < 760;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, mobile() ? 1.75 : 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#0B0D13');
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), .04).texture;
const camera = new THREE.PerspectiveCamera(30, 1, .1, 400);
camera.position.set(0, 0, 60);
const VHW = 2 * 60 * Math.tan(THREE.MathUtils.degToRad(15));

const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(6, 10, 14); scene.add(key);
const rim = new THREE.DirectionalLight(0x8dffb0, 1.4); rim.position.set(-10, 4, -8); scene.add(rim);
scene.add(new THREE.HemisphereLight(0xffffff, 0x0b1a10, .4));
const glowLight = new THREE.PointLight(0x28BE52, 0, 60, 1.6); scene.add(glowLight);

const geo = new RoundedBoxGeometry(1, 1, 1, 2, .12);
const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .3, metalness: .05, emissive: new THREE.Color('#28BE52'), emissiveIntensity: 0, envMapIntensity: .8 });
const mesh = new THREE.InstancedMesh(geo, mat, N);
mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3);
mesh.frustumCulled = false;
const group = new THREE.Group(); group.add(mesh); scene.add(group);

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), .3, .7, .62);
composer.addPass(bloom);
composer.addPass(new OutputPass());

const VERDE = new THREE.Color('#28BE52'), GRAF = new THREE.Color('#3A4744'), col = new THREE.Color(), dummy = new THREE.Object3D();

function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false); composer.setSize(w, h);
  camera.aspect = w / h; camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize); resize();

let mx = 0, my = 0; window.addEventListener('pointermove', e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; }, { passive: true });

/* ---------- estado ---------- */
let lit = false, litT = 0, show = 0, showTarget = 0, smx = 0, smy = 0, lastNow = performance.now();
const topBar = document.querySelector('.top') || { style: {} }, word = document.querySelector('.word'), ctaT = document.querySelector('.cta__t'), ctaRow = document.querySelector('.cta__row');

function frame(now) {
  const dt = Math.min(.05, (now - lastNow) / 1000); lastNow = now;
  const vw = innerWidth, vh = innerHeight, mob = vw < 760;
  const r = section.getBoundingClientRect();
  if (r.bottom < -50 || r.top > vh + 50) return; /* fora da tela: não desenha */
  const p = clamp(-r.top / (r.height - vh), 0, 1);
  const fuse = ease(clamp((p - .74) / .07, 0, 1));

  /* acender quando a logo fecha (e apagar se o visitante voltar) */
  if (p >= .8 && !lit) { lit = true; litT = now; ring.classList.remove('go'); void ring.offsetWidth; ring.classList.add('go'); }
  if (p < .78 && lit) { lit = false; crisp.classList.remove('on', 'calm'); section.classList.remove('done', 'show'); ring.classList.remove('go'); }
  const gt = lit ? (now - litT) / 1000 : -1;
  if (lit) {
    section.classList.add('done');
    if (gt > .35) crisp.classList.add('on');
    if (gt > 1.6) crisp.classList.add('calm');
    if (gt > .8) section.classList.add('show');
  }
  showTarget = section.classList.contains('show') ? 1 : 0;
  show += (showTarget - show) * Math.min(1, dt * 3.2);
  const sk = ease(clamp(show, 0, 1));
  topBar.style.opacity = (0.9 * (1 - sk)).toFixed(3);

  /* layout em px: construção grande e centralizada → assinatura (símbolo + KWIK) */
  const H1 = mob ? Math.min(vw * .62, vh * .32) : Math.min(vh * .44, vw * .3);
  const H2 = mob ? Math.min(vw * .24, vh * .13) : Math.min(vh * .2, vw * .13);
  const Hpx = lerp(H1, H2, sk), symW = Hpx * ASPECT;
  const wk = H2 * .6; word.style.setProperty('--wk', wk.toFixed(1) + 'px');
  const gap = H2 * .22, wordW = word.offsetWidth || wk * 3;
  const lockW = H2 * ASPECT + gap + wordW;
  const cx = lerp(vw / 2, vw / 2 - lockW / 2 + H2 * ASPECT / 2, sk);
  const cy = lerp(mob ? vh * .42 : vh * .45, mob ? vh * .2 : vh * .27, sk);
  stage.style.setProperty('--wx', (cx + symW / 2 + gap) + 'px');
  stage.style.setProperty('--wy', cy + 'px');
  stage.style.setProperty('--cy', (cy + Hpx / 2 + (mob ? 34 : 48)) + 'px');
  stage.style.setProperty('--th', (ctaT.offsetHeight + 28) + 'px');
  stage.style.setProperty('--rh', (ctaRow.offsetHeight + 28) + 'px');
  stage.style.setProperty('--hx', cx + 'px'); stage.style.setProperty('--hy', cy + 'px'); stage.style.setProperty('--hs', (Hpx * 2.6) + 'px');
  [crisp, ghost].forEach(im => { im.style.width = symW + 'px'; im.style.height = Hpx + 'px'; im.style.transform = `translate(${cx - symW / 2}px,${cy - Hpx / 2}px)`; });
  ghost.style.opacity = lit ? 0 : (.09 * (1 - fuse * .7)).toFixed(3);

  /* luz verde: pico rápido e brilho que assenta */
  const peak = gt < 0 ? 0 : Math.exp(-Math.pow((gt - .3) / .32, 2)) + .0;
  const settle = gt < 0 ? 0 : clamp(gt / 1.2, 0, 1);
  mat.emissiveIntensity = fuse * .12 + peak * .75;
  bloom.strength = .3 + peak * 1.15 + fuse * .2;
  glowLight.intensity = peak * 140;
  stage.style.setProperty('--ho', (peak * .95 + settle * .38 * (1 - peak)).toFixed(3));
  stage.style.setProperty('--hk', (.45 + peak * .75 + settle * .25).toFixed(3));
  canvas.style.opacity = gt < 0 ? 1 : clamp(1 - (gt - .45) / .5, 0, 1).toFixed(3);

  /* grupo */
  const px2w = VHW / vh;
  smx += (mx - smx) * .05; smy += (my - smy) * .05;
  const free = 1 - fuse, t = now / 1000;
  group.position.set((cx - vw / 2) * px2w, -(cy - vh / 2) * px2w, 0);
  group.scale.setScalar(Hpx * px2w);
  group.rotation.set((-.1 + smy * .3) * free, (.42 + Math.sin(t * .5) * .08 + smx * .5) * free, 0);
  glowLight.position.set(group.position.x, group.position.y, 6);

  /* blocos */
  let locked = 0;
  for (let i = 0; i < N; i++) {
    const c = cubes[i], w = WIN[c.pc];
    const pp = clamp((p - w[0]) / (w[1] - w[0]), 0, 1);
    const li = clamp((pp - c.d) / .3, 0, 1), e = ease(li), b = Math.sin(Math.PI * e);
    if (li >= 1) locked++;
    const s = li <= 0 ? 0 : U * lerp(.86, 1.0, fuse) * (li < 1 ? Math.min(1, outBack(clamp(li * 1.6, 0, 1))) : 1);
    dummy.position.set(lerp(c.sx, c.x, e), lerp(c.sy, c.y, e) + b * c.arc, lerp(c.sz, c.z, e));
    dummy.rotation.set(c.rx * (1 - e), c.ry * (1 - e), c.rz * (1 - e));
    dummy.scale.setScalar(s);
    dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix);
    const lockC = clamp((li - .8) / .2, 0, 1);
    col.copy(GRAF).lerp(VERDE, lockC); mesh.setColorAt(i, col);
  }
  mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true;
  countN.textContent = locked;
  steps.forEach((li, k) => {
    const pp = (p - WIN[k][0]) / (WIN[k][1] - WIN[k][0]);
    li.classList.toggle('on', pp > 0 && pp < 1.02);
    li.classList.toggle('done', pp >= 1.02);
  });

  if (+canvas.style.opacity > 0 || gt < 0) composer.render();
}

let lastRaf = 0;
function loop(now) { lastRaf = performance.now(); frame(now); requestAnimationFrame(loop); }
requestAnimationFrame(loop);
setInterval(() => { if (performance.now() - lastRaf > 120) frame(performance.now()); }, 40);
