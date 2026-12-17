/* KWIK — logo 2D no estilo do Reels: abertura, protagonista do topo e encerramento */
(function () {
  'use strict';
  var KWIK = window.KWIK = window.KWIK || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  if (/motion=1/.test(location.search)) document.documentElement.classList.add('force-motion');
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches && !/motion=1/.test(location.search);

  /* símbolo central nasce no meio e desliza: deslocamento = metade do texto + espaço */
  function setShift(lock) {
    var t = $('.lockup__t', lock); if (!t) return;
    var gap = parseFloat(getComputedStyle(lock).columnGap) || 0;
    lock.style.setProperty('--shift', ((t.offsetWidth + gap) / 2) + 'px');
  }

  /* ---------- abertura ---------- */
  var loader = $('#loader');
  KWIK.introDone = reduce;
  if (loader) {
    var lock = $('.lockup', loader);
    var go = function () { setShift(lock); loader.classList.add('play'); setTimeout(function () { KWIK.introDone = true; }, 3500); };
    if (document.fonts && document.fonts.ready) Promise.race([document.fonts.ready, new Promise(function (r) { setTimeout(r, 900); })]).then(go);
    else go();
  }

  /* ---------- protagonista 2D (estações com data-l2d) ---------- */
  var L = $('#logo2d');
  var lerp = function (a, b, t) { return a + (b - a) * t; };
  var ease = function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  var cur = { x: 0, y: 0, o: 0, s: 0 }, started = false;
  document.addEventListener('kwik:start', function () { started = true; setTimeout(function () { L && L.classList.add('play'); }, 250); });
  function frame() {
    if (!L || !KWIK.a) return;
    var A = KWIK.a, B = KWIK.b, t = ease(KWIK.t || 0), vw = innerWidth, vh = innerHeight, mob = vw < 760;
    var l2 = function (s) { return s.el.dataset.l2d ? 1 : 0; };
    var sx = function (s) { return mob ? 0 : s.x * vw / 2; };
    var sy = function (s) { return mob ? -(s.y ? s.y * vh / 2 : vh * .2) : -s.y * vh / 2; };
    var size = mob ? Math.min(vh * .26, vw * .62) : Math.min(vh * .44, vw * .26);
    var tx = lerp(sx(A), sx(B), t), ty = lerp(sy(A), sy(B), t), to = started ? lerp(l2(A), l2(B), KWIK.t || 0) : 0;
    var k = cur.s ? .12 : 1;
    cur.x += (tx - cur.x) * k; cur.y += (ty - cur.y) * k; cur.s += (size - cur.s) * k; cur.o += (to - cur.o) * .2;
    L.style.setProperty('--x', cur.x.toFixed(1) + 'px');
    L.style.setProperty('--y', cur.y.toFixed(1) + 'px');
    L.style.setProperty('--sz', cur.s.toFixed(1) + 'px');
    L.style.opacity = cur.o.toFixed(3);
    L.style.visibility = cur.o < .01 ? 'hidden' : 'visible';
    L.classList.toggle('on-dark', !!KWIK.dark);
  }
  var lastRaf = 0;
  (function loop() { lastRaf = performance.now(); frame(); requestAnimationFrame(loop); })();
  setInterval(function () { if (performance.now() - lastRaf > 200) frame(); }, 60); /* painel sem rAF */

  /* ---------- encerramento: toca ao entrar na tela, reinicia ao sair ---------- */
  var fim = $('#contato');
  if (fim && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.intersectionRatio >= .4) fim.classList.add('play');
        else if (!e.isIntersecting) fim.classList.remove('play');
      });
    }, { threshold: [0, .4] }).observe(fim);
  } else if (fim) fim.classList.add('play');

  /* WhatsApp do encerramento */
  var cta = $('#fimBtn');
  if (cta) cta.href = 'https://wa.me/5598988663080?text=' + encodeURIComponent('Olá, KWIK! Vim pelo site e quero falar com vocês.');
})();
