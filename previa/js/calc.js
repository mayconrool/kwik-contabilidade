/* KWIK — Calculadora tributária gratuita (estimativa) */
(function () {
  'use strict';
  var root = document.getElementById('calculadora');
  if (!root) return;
  var $ = function (s) { return root.querySelector(s); };

  /* ---------- atividades ---------- */
  // anexo: anexo do Simples | fr: sujeito ao Fator R (Anexo V → III) | t: svc/com
  // ir/cs: presunção do Lucro Presumido (IRPJ / CSLL) | mei: atividade permitida no MEI
  var NICHOS = [
    { n: 'Medicina e clínicas', a: 'III', fr: 1, t: 'svc', ir: .32, cs: .32, mei: 0 },
    { n: 'Odontologia', a: 'III', fr: 1, t: 'svc', ir: .32, cs: .32, mei: 0 },
    { n: 'Psicologia, nutrição e fisioterapia', a: 'III', fr: 1, t: 'svc', ir: .32, cs: .32, mei: 0 },
    { n: 'Advocacia', a: 'IV', fr: 0, t: 'svc', ir: .32, cs: .32, mei: 0 },
    { n: 'Engenharia e arquitetura', a: 'III', fr: 1, t: 'svc', ir: .32, cs: .32, mei: 0 },
    { n: 'Tecnologia e software', a: 'III', fr: 1, t: 'svc', ir: .32, cs: .32, mei: 0 },
    { n: 'Marketing, publicidade e design', a: 'III', fr: 1, t: 'svc', ir: .32, cs: .32, mei: 0 },
    { n: 'Consultoria e treinamentos', a: 'III', fr: 1, t: 'svc', ir: .32, cs: .32, mei: 0 },
    { n: 'Representação comercial', a: 'III', fr: 1, t: 'svc', ir: .32, cs: .32, mei: 0 },
    { n: 'Beleza e estética (salão, barbearia)', a: 'III', fr: 0, t: 'svc', ir: .32, cs: .32, mei: 1 },
    { n: 'Educação (cursos e aulas)', a: 'III', fr: 0, t: 'svc', ir: .32, cs: .32, mei: 1 },
    { n: 'Construção e reformas', a: 'IV', fr: 0, t: 'svc', ir: .32, cs: .32, mei: 1 },
    { n: 'Serviços gerais (manutenção, limpeza)', a: 'III', fr: 0, t: 'svc', ir: .32, cs: .32, mei: 1 },
    { n: 'Comércio e lojas', a: 'I', fr: 0, t: 'com', ir: .08, cs: .12, mei: 1 },
    { n: 'Restaurantes e alimentação', a: 'I', fr: 0, t: 'com', ir: .08, cs: .12, mei: 1 },
    { n: 'E-commerce (loja virtual)', a: 'I', fr: 0, t: 'com', ir: .08, cs: .12, mei: 1 }
  ];

  /* ---------- tabelas (LC 123/2006, vigentes) ---------- */
  var ANEXO = { // [teto RBT12, alíquota nominal, parcela a deduzir]
    I:   [[180e3, .04, 0], [360e3, .073, 5940], [720e3, .095, 13860], [1.8e6, .107, 22500], [3.6e6, .143, 87300], [4.8e6, .19, 378000]],
    III: [[180e3, .06, 0], [360e3, .112, 9360], [720e3, .135, 17640], [1.8e6, .16, 35640], [3.6e6, .21, 125640], [4.8e6, .33, 648000]],
    IV:  [[180e3, .045, 0], [360e3, .09, 8100], [720e3, .102, 12420], [1.8e6, .14, 39780], [3.6e6, .22, 183780], [4.8e6, .33, 828000]]
  };
  var MIN = 1621, MAX = 10e6, SM = 1621; // salário mínimo 2026
  var INSS = [[1621, .075], [2902.84, .09], [4354.27, .12], [8475.55, .14]];
  var IRRF = [[2428.80, 0, 0], [2826.65, .075, 182.16], [3751.05, .15, 394.16], [4664.68, .225, 675.49], [Infinity, .275, 908.73]];

  function simples(rbt12, anexo) {
    var f = ANEXO[anexo], row = f[0];
    for (var i = 0; i < f.length; i++) { row = f[i]; if (rbt12 <= f[i][0]) break; }
    return Math.max(0, (rbt12 * row[1] - row[2]) / rbt12);
  }
  function inss(sal) {
    var t = 0, prev = 0;
    for (var i = 0; i < INSS.length; i++) {
      var top = Math.min(sal, INSS[i][0]);
      if (top > prev) t += (top - prev) * INSS[i][1];
      prev = INSS[i][0];
      if (sal <= prev) break;
    }
    return t;
  }
  function irrf(sal, contrib) {
    var base = sal - Math.max(contrib, 607.20), r = IRRF[IRRF.length - 1];
    for (var i = 0; i < IRRF.length; i++) { if (base <= IRRF[i][0]) { r = IRRF[i]; break; } }
    var ir = Math.max(0, base * r[1] - r[2]);
    if (sal <= 5000) ir = 0;                                   // isenção até R$ 5 mil (Lei 15.270/2025)
    else if (sal <= 7350) ir = Math.max(0, ir - (978.62 - .133145 * sal)); // redução gradual
    return ir;
  }

  /* ---------- formatação ---------- */
  var BRL = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
  var money = function (v) { return BRL.format(v).replace(/ /g, ' '); };
  var pct = function (v) { return (v * 100).toFixed(2).replace('.', ',') + '%'; };

  /* ---------- formulário ---------- */
  var inFat = $('#cFat'), selAt = $('#cAt'), issBox = $('#cIssBox'), err = $('#cErr');
  NICHOS.forEach(function (o, i) {
    var op = document.createElement('option'); op.value = i; op.textContent = o.n; selAt.appendChild(op);
  });
  var cents = 0;
  function showFat() { inFat.value = cents ? (cents / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : ''; }
  inFat.addEventListener('input', function () {
    var d = inFat.value.replace(/\D/g, '').replace(/^0+/, '').slice(0, 11);
    cents = +d || 0; showFat(); err.textContent = '';
  });
  root.querySelectorAll('[data-fat]').forEach(function (b) {
    b.addEventListener('click', function () { cents = +b.dataset.fat * 100; showFat(); err.textContent = ''; calc(); });
  });
  var iss = .05;
  root.querySelectorAll('[data-iss]').forEach(function (b) {
    b.addEventListener('click', function () {
      root.querySelectorAll('[data-iss]').forEach(function (x) { x.classList.toggle('on', x === b); });
      iss = +b.dataset.iss; if (root.classList.contains('has-res')) calc();
    });
  });
  selAt.addEventListener('change', function () {
    issBox.hidden = NICHOS[+selAt.value].t !== 'svc';
    if (root.classList.contains('has-res')) calc();
  });
  $('#cForm').addEventListener('submit', function (e) { e.preventDefault(); calc(true); });

  /* ---------- cálculo ---------- */
  var res = $('#cRes'), rows = $('#cRows');
  function calc(scroll) {
    var m = cents / 100;
    if (m < MIN || m > MAX) {
      err.textContent = 'Informe um faturamento mensal entre ' + money(MIN) + ' e ' + money(MAX) + '.';
      inFat.focus(); return;
    }
    var at = NICHOS[+selAt.value], ano = m * 12, svc = at.t === 'svc', issR = svc ? iss : 0, regs = [];

    // MEI
    var meiOk = at.mei && ano <= 81000;
    regs.push({ id: 'mei', n: 'MEI', ok: meiOk,
      tax: meiOk ? SM * .05 + (svc ? 5 : 1) : 0,
      why: !at.mei ? 'Essa atividade não pode ser MEI.' : 'Acima do limite de R$ 81 mil por ano.',
      det: 'DAS-MEI fixo: INSS (5% do salário mínimo) + ' + (svc ? 'ISS R$ 5,00' : 'ICMS R$ 1,00') });

    // Simples Nacional
    var sOk = ano <= 4.8e6, ef = sOk ? simples(ano, at.a) : 0;
    regs.push({ id: 'sn', n: 'Simples Nacional', ok: sOk, tax: m * ef,
      why: 'Acima do limite de R$ 4,8 milhões por ano.',
      det: 'Anexo ' + at.a + (at.fr ? ' com Fator R (pró-labore de 28% ou mais)' : '') + ' · alíquota efetiva ' + pct(ef) +
        (at.a === 'IV' ? ' · INSS patronal sobre a folha à parte' : '') });

    // Lucro Presumido
    var bIR = m * at.ir, bCS = m * at.cs;
    var irpj = bIR * .15 + Math.max(0, bIR - 20000) * .10, csll = bCS * .09, pis = m * .0065, cof = m * .03, issV = m * issR;
    var lp = irpj + csll + pis + cof + issV;
    regs.push({ id: 'lp', n: 'Lucro Presumido', ok: true, tax: lp,
      det: 'IRPJ ' + money(irpj) + ' · CSLL ' + money(csll) + ' · PIS ' + money(pis) + ' · COFINS ' + money(cof) +
        (svc ? ' · ISS ' + money(issV) : ' · ICMS à parte') });

    // Lucro Real (depende de margem)
    regs.push({ id: 'lr', n: 'Lucro Real', ok: false, real: true,
      why: 'Depende da sua margem de lucro e despesas. A KWIK calcula com seus números reais.' });

    // CLT
    var cI = inss(m), cR = irrf(m, cI), clt = cI + cR;
    regs.push({ id: 'clt', n: 'CLT (empregado)', ok: true, clt: true, tax: clt,
      det: 'INSS ' + money(cI) + ' · IRRF ' + money(cR) + ' · FGTS pago pelo empregador: ' + money(m * .08) });

    var pj = regs.filter(function (r) { return r.ok && !r.clt; });
    var best = pj.reduce(function (a, b) { return b.tax < a.tax ? b : a; });
    var maxTax = Math.max.apply(null, regs.filter(function (r) { return r.ok; }).map(function (r) { return r.tax; })) || 1;
    var worst = regs.filter(function (r) { return r.ok; }).reduce(function (a, b) { return b.tax > a.tax ? b : a; });
    var eco = (clt - best.tax) * 12;

    /* ---------- render ---------- */
    rows.innerHTML = regs.map(function (r) {
      var badge = r === best ? '<em class="cb cb--best">Mais econômico</em>' : (r === worst ? '<em class="cb cb--worst">Maior carga</em>' : '');
      if (!r.ok) return '<li class="crow crow--off"><div class="crow__h"><b>' + r.n + '</b>' +
        (r.real ? '<em class="cb">Sob análise</em>' : '<em class="cb">Não se aplica</em>') + '</div><p class="crow__d">' + r.why + '</p></li>';
      return '<li class="crow' + (r === best ? ' crow--best' : '') + '"><div class="crow__h"><b>' + r.n + '</b>' + badge + '</div>' +
        '<div class="crow__bar"><i style="--w:' + Math.max(1.5, r.tax / maxTax * 100).toFixed(2) + '%"></i></div>' +
        '<div class="crow__v"><span>Imposto <strong>' + money(r.tax) + '</strong>/mês · ' + pct(r.tax / m) + '</span>' +
        '<span>Fica com você <strong class="g">' + money(m - r.tax) + '</strong>/mês</span></div>' +
        '<p class="crow__d">' + r.det + '</p></li>';
    }).join('');

    $('#cAno').textContent = money(ano);
    $('#cBest').textContent = best.n;
    $('#cCarga').textContent = pct(best.tax / m);
    $('#cEcoLbl').textContent = eco > 0 ? 'por ano a menos de imposto que na CLT, no ' + best.n : 'Nessa faixa a carga no ' + best.n + ' fica parecida com a da CLT';
    var ecoEl = $('#cEco'); ecoEl.textContent = money(Math.max(0, eco)); fit(ecoEl);
    var keep = ecoEl.style.fontSize; countUp(ecoEl, Math.max(0, eco)); ecoEl.style.fontSize = keep;

    var P = window.KWIK_PLANOS, pl = null, plEl = $('#cPlano');
    if (P) {
      if (best.id === 'mei') pl = P.mei.itens[0];
      else if (best.id === 'sn') pl = P.sn.itens[m <= 25000 ? 0 : m <= 80000 ? 1 : 2];
      else pl = P.lp.itens[m <= 150000 ? 0 : m <= 400000 ? 1 : 2];
    }
    plEl.hidden = !pl;
    if (pl) plEl.innerHTML = '<small>Plano KWIK recomendado</small><b>' + pl.n + ' · ' + (best.id === 'mei' ? 'MEI' : best.n) + '</b><span>' +
      (pl.p ? money(pl.p) + '/mês' : 'Sob consulta') + ' <i>Ver planos →</i></span>';
    var msg = 'Olá, KWIK! Fiz a simulação na calculadora do site.\n' +
      'Faturamento: ' + money(m) + '/mês\nAtividade: ' + at.n +
      '\nMelhor regime estimado: ' + best.n + ' (' + money(best.tax) + '/mês de imposto)\nQuero uma análise tributária.';
    $('#cGo').href = 'https://wa.me/5598988663080?text=' + encodeURIComponent(msg);

    root.classList.remove('has-res'); void res.offsetWidth; root.classList.add('has-res');
    if (scroll && innerWidth < 900) res.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function fit(el) {
    el.style.fontSize = '';
    var fs = parseFloat(getComputedStyle(el).fontSize);
    while (el.scrollWidth > el.clientWidth && fs > 20) { fs -= 2; el.style.fontSize = fs + 'px'; }
  }
  var raf;
  function countUp(el, to) {
    cancelAnimationFrame(raf); clearInterval(el._iv);
    var t0 = performance.now(), D = 1100;
    function step() {
      var k = Math.min(1, (performance.now() - t0) / D), e = 1 - Math.pow(1 - k, 3);
      el.textContent = money(to * e);
      if (k >= 1) fit(el);
      if (k >= 1) clearInterval(el._iv);
      return k < 1;
    }
    (function loop() { if (step()) raf = requestAnimationFrame(loop); })();
    el._iv = setInterval(function () { if (!step()) clearInterval(el._iv); }, 60); // painel sem rAF
  }
})();
