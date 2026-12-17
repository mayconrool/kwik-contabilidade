/* KWIK — interface: loader, estações de cena, reveals, abas, quiz */
(function () {
  'use strict';
  var WA = '5598988663080';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };

  /* estado compartilhado com o palco 3D (voxel.js) */
  var KWIK = window.KWIK = { a: null, b: null, t: 0, ready: false, started: false, mobile: false };

  /* ---------- WhatsApp ---------- */
  function waLink(msg) { return 'https://wa.me/' + WA + '?text=' + encodeURIComponent(msg); }
  $$('[data-wa]').forEach(function (a) { a.href = waLink(a.getAttribute('data-wa')); a.target = '_blank'; a.rel = 'noopener'; });
  $('#ano').textContent = new Date().getFullYear();

  /* ---------- menu celular ---------- */
  var nav = $('#nav'), mnav = $('#mnav');
  $('#burger').addEventListener('click', function () { nav.classList.toggle('is-open'); mnav.classList.toggle('is-open'); });
  $$('#mnav a').forEach(function (a) { a.addEventListener('click', function () { nav.classList.remove('is-open'); mnav.classList.remove('is-open'); }); });

  /* ---------- stagger dos reveals ---------- */
  var rvs = $$('.rv');
  rvs.forEach(function (el) {
    var sib = $$('.rv', el.parentNode).filter(function (s) { return s.parentNode === el.parentNode; });
    el.style.setProperty('--d', (sib.indexOf(el) * 0.08).toFixed(2) + 's');
  });

  /* ---------- manifesto: palavras acendendo ---------- */
  var big = $('#manifestoBig');
  (function split(node) {
    Array.prototype.slice.call(node.childNodes).forEach(function (n) {
      if (n.nodeType === 3) {
        var frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(function (w) {
          if (!w) return;
          if (/^\s+$/.test(w)) { frag.appendChild(document.createTextNode(w)); return; }
          var s = document.createElement('span'); s.className = 'w'; s.textContent = w; frag.appendChild(s);
        });
        node.replaceChild(frag, n);
      } else if (n.nodeType === 1) split(n);
    });
  })(big);
  var words = $$('.w', big);

  /* ---------- estações (cada seção diz a forma, a cor e a posição do protagonista) ---------- */
  var stations = $$('.station').map(function (el) {
    var d = el.dataset;
    return { el: el, shape: d.shape, bg: d.bg, x: +(d.x || 0), y: +(d.y || 0), s: +(d.s || 1), op: d.op == null ? 1 : +d.op, label: d.label || '' };
  });
  function hex(h) { return [parseInt(h.substr(1, 2), 16), parseInt(h.substr(3, 2), 16), parseInt(h.substr(5, 2), 16)]; }
  stations.forEach(function (s) { s.rgb = hex(s.bg); });
  var bg = $('#bg'), rail = $('#rail'), railPct = $('#railPct'), railFill = $('#railFill'), railLbl = $('#railLbl');

  var counted = new WeakSet();
  function countUp(el) {
    counted.add(el);
    var to = +el.dataset.count, t0 = performance.now();
    (function step() {
      var k = clamp((performance.now() - t0) / 1600, 0, 1), e = 1 - Math.pow(1 - k, 3);
      el.textContent = Math.round(to * e);
      if (k < 1) setTimeout(step, 16);
    })();
  }

  var chatDone = false;
  function playChat() {
    chatDone = true;
    $$('#chat .msg').forEach(function (m, i) { setTimeout(function () { m.classList.add('on'); }, 400 + i * 1100); });
  }

  function update() {
    var vh = window.innerHeight;
    KWIK.mobile = window.innerWidth < 760;

    /* estação atual + transição para a próxima */
    var idx = 0;
    for (var i = 0; i < stations.length; i++) if (stations[i].el.getBoundingClientRect().top <= vh * 0.5) idx = i;
    var nx = Math.min(idx + 1, stations.length - 1), t = 0;
    if (nx !== idx) t = clamp((vh - stations[nx].el.getBoundingClientRect().top) / (vh * 0.5), 0, 1);
    var A = stations[idx], B = stations[nx];
    KWIK.a = A; KWIK.b = B; KWIK.t = t;

    var c = A.rgb.map(function (v, k) { return Math.round(v + (B.rgb[k] - v) * t); });
    bg.style.backgroundColor = 'rgb(' + c.join(',') + ')';
    var lum = (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255;
    KWIK.dark = lum < 0.45;

    /* nav e trilho escuros quando a seção embaixo é escura */
    var under = document.elementFromPoint(window.innerWidth / 2, 40);
    var sec = under && under.closest && under.closest('section,footer');
    var darkNav = sec ? (sec.classList.contains('quiz') || sec.classList.contains('foot') || ((sec.classList.contains('station')) && KWIK.dark)) : KWIK.dark;
    nav.classList.toggle('is-dark', !!darkNav);
    var sr = document.elementFromPoint(window.innerWidth - 30, vh / 2);
    var sec2 = sr && sr.closest && sr.closest('section,footer');
    rail.classList.toggle('is-dark', !!(sec2 ? (sec2.classList.contains('quiz') || sec2.classList.contains('foot') || (sec2.classList.contains('station') && KWIK.dark)) : KWIK.dark));

    /* progresso geral */
    var max = document.documentElement.scrollHeight - vh, p = max > 0 ? clamp(window.scrollY / max, 0, 1) : 0;
    railPct.textContent = Math.round(p * 100);
    railFill.style.height = (p * 100) + '%';
    railLbl.textContent = (t > 0.5 ? B : A).label;

    /* reveals e contadores */
    for (var r = 0; r < rvs.length; r++) {
      var el = rvs[r];
      if (!el.classList.contains('is-in') && el.getBoundingClientRect().top < vh * 0.9) el.classList.add('is-in');
    }
    $$('[data-count]').forEach(function (el) { if (!counted.has(el) && el.getBoundingClientRect().top < vh * 0.95 && KWIK.started) countUp(el); });
    $$('.example,.step,.pics figure').forEach(function (el) { if (el.getBoundingClientRect().top < vh * 0.85) el.classList.add('is-in'); });
    if (!chatDone && $('#chat').getBoundingClientRect().top < vh * 0.8) playChat();

    /* manifesto: palavras acendem conforme a leitura */
    var br = big.getBoundingClientRect();
    var mp = clamp((vh * 0.85 - br.top) / (br.height + vh * 0.35), 0, 1);
    var on = Math.round(mp * words.length);
    for (var w = 0; w < words.length; w++) words[w].classList.toggle('on', w < on);
  }
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  setInterval(update, 120); /* painéis de preview às vezes seguram o evento de scroll */
  update();

  /* ---------- abas de serviços ---------- */
  $$('.tab').forEach(function (b) {
    b.addEventListener('click', function () {
      $$('.tab').forEach(function (x) { x.classList.toggle('is-on', x === b); });
      $$('.panel').forEach(function (p) { p.classList.toggle('is-on', p.dataset.panel === b.dataset.tab); });
    });
  });

  /* ---------- quiz "monte seu atendimento" ---------- */
  var needs = {
    'Ainda não tenho empresa': ['Abrir minha empresa (CNPJ)', 'Escolher o regime tributário mais adequado', 'Tirar uma dúvida antes de abrir'],
    'Tenho empresa': ['Mudar de contador', 'Encerrar a empresa (baixa)', 'Revisar a carga tributária da empresa', 'BPO financeiro', 'Departamento pessoal e folha', 'Regularizar pendências'],
    'Sou MEI': ['Desenquadrar do MEI e virar ME', 'Guias e declaração anual (DASN-SIMEI)', 'Encerrar o MEI', 'Regularizar pendências'],
    'Pessoa física': ['Declaração de Imposto de Renda', 'ITR do meu imóvel rural', 'Carnê-Leão', 'Ganho de capital na venda de um bem']
  };
  var quiz = { who: '', need: '' };
  var steps = $$('#quizSteps li');
  function go(n) {
    $$('.quiz__screen').forEach(function (s) { s.classList.toggle('is-on', +s.dataset.step === n); });
    steps.forEach(function (s, i) { s.classList.toggle('is-on', i < n); });
  }
  $$('[data-who]').forEach(function (b) {
    b.addEventListener('click', function () {
      quiz.who = b.dataset.who;
      var box = $('#needOpts'); box.innerHTML = '';
      needs[quiz.who].forEach(function (n) {
        var x = document.createElement('button'); x.innerHTML = '<b>' + n + '</b>';
        x.addEventListener('click', function () {
          quiz.need = n;
          var msg = 'Olá, KWIK! Vim pelo site. ' + quiz.who + ' e preciso de ajuda com: ' + n + '.';
          $('#quizMsg').textContent = msg;
          $('#quizSend').href = waLink(msg);
          go(3);
        });
        box.appendChild(x);
      });
      go(2);
    });
  });
  $$('[data-back]').forEach(function (b) { b.addEventListener('click', function () { go(+b.closest('.quiz__screen').dataset.step - 1); }); });

  /* ---------- loader ---------- */
  var pctEl = $('#loaderPct'), shown = 0, target = 30, done = false;
  KWIK.setLoad = function (v) { target = Math.max(target, v); };
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { KWIK.setLoad(60); });
  window.addEventListener('load', function () { KWIK.setLoad(75); });
  setTimeout(function () { KWIK.setLoad(100); }, 6000); /* fallback: nunca prende o visitante */
  (function tick() {
    shown += (target - shown) * 0.12 + 0.3;
    if (shown > target) shown = target;
    pctEl.textContent = Math.round(shown);
    if (shown >= 99.5 && KWIK.introDone !== false && !done) {
      done = true;
      $('#loader').classList.add('is-out');
      setTimeout(function () { $('#loader').style.display = 'none'; }, 1200);
      KWIK.started = true;
      KWIK.startTime = performance.now();
      document.dispatchEvent(new Event('kwik:start'));
      update();
      return;
    }
    setTimeout(tick, 30);
  })();
})();
