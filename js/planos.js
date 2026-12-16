/* KWIK — Planos e Preços + KWIK Indica
   >>> VALORES DE REFERÊNCIA: confirmar com a KWIK antes de divulgar <<< */
(function () {
  'use strict';
  var WA = 'https://wa.me/5598988663080?text=';

  var BASE = ['Contador dedicado no WhatsApp', 'Cálculo e envio das guias de impostos', 'Obrigações acessórias em dia', 'Emissor de nota fiscal', 'Certidões negativas', 'Relatórios mensais no celular'];
  var PLANOS = {
    sn: { nome: 'Simples Nacional', itens: [
      { n: 'Essencial', p: 299, fat: 'Até R$ 25 mil/mês', notas: 'Até 50 notas/mês', inc: BASE.concat(['Pró-labore do sócio']) },
      { n: 'Plus', p: 499, top: 1, fat: 'Até R$ 80 mil/mês', notas: 'Até 150 notas/mês', inc: ['Tudo do Essencial', 'Folha de pagamento até 3 funcionários', 'Planejamento tributário anual', 'Fator R acompanhado mês a mês', 'Reunião trimestral de resultados'] },
      { n: 'Advanced', p: 899, fat: 'Até R$ 200 mil/mês', notas: 'Notas ilimitadas', inc: ['Tudo do Plus', 'Folha até 10 funcionários', 'BPO financeiro (contas a pagar e receber)', 'DRE e fluxo de caixa mensal', 'Atendimento prioritário'] }
    ] },
    lp: { nome: 'Lucro Presumido', itens: [
      { n: 'Essencial', p: 799, fat: 'Até R$ 150 mil/mês', notas: 'Até 100 notas/mês', inc: BASE.concat(['EFD-Contribuições e ECF', 'Balanço e DRE anuais']) },
      { n: 'Plus', p: 1299, top: 1, fat: 'Até R$ 400 mil/mês', notas: 'Até 300 notas/mês', inc: ['Tudo do Essencial', 'Folha até 10 funcionários', 'Planejamento tributário anual', 'Comparativo Presumido x Real', 'Reunião mensal de resultados'] },
      { n: 'Advanced', p: 0, fat: 'Acima de R$ 400 mil/mês', notas: 'Notas ilimitadas', inc: ['Tudo do Plus', 'BPO financeiro completo', 'Indicadores e painel gerencial', 'Folha sem limite de funcionários', 'Contador sênior exclusivo'] }
    ] },
    mei: { nome: 'MEI', itens: [
      { n: 'MEI Essencial', p: 69, fat: 'Até R$ 6.750/mês', notas: 'Até 20 notas/mês', inc: ['DAS-MEI todo mês no WhatsApp', 'Declaração anual (DASN-SIMEI)', 'Emissor de nota fiscal', 'Controle do limite de faturamento', 'Ajuda para virar ME quando crescer'] },
      { n: 'MEI + Funcionário', p: 129, top: 1, fat: 'Até R$ 6.750/mês', notas: 'Até 40 notas/mês', inc: ['Tudo do MEI Essencial', 'Folha do funcionário (eSocial)', 'FGTS e INSS do funcionário', 'Férias e 13º calculados'] }
    ] },
    lr: { nome: 'Lucro Real', itens: [
      { n: 'Sob medida', p: 0, top: 1, fat: 'Médias e grandes empresas', notas: 'Equipe dedicada', inc: ['Lucro Real trimestral ou anual', 'SPED completo (ECD, ECF, EFD)', 'Planejamento e recuperação de créditos', 'Folha sem limite de funcionários', 'BPO financeiro e controladoria', 'Reuniões mensais com a diretoria'] }
    ] }
  };

  var root = document.getElementById('planos');
  if (root) {
    var grid = root.querySelector('#pGrid'), tabs = root.querySelectorAll('[data-reg]');
    var money = function (v) { return v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
    function render(reg) {
      var R = PLANOS[reg];
      grid.className = 'pgrid pgrid--' + R.itens.length;
      grid.innerHTML = R.itens.map(function (p, i) {
        var msg = 'Olá, KWIK! Tenho interesse no plano ' + p.n + ' (' + R.nome + '). Pode me explicar como funciona?';
        var price = p.p ? '<p class="pcard__price"><small>R$</small>' + money(p.p).replace(/,(\d\d)$/, '<span>,$1</span>') + '<em>/mês</em></p>'
                        : '<p class="pcard__price pcard__price--q">Sob consulta</p>';
        return '<article class="pcard' + (p.top ? ' pcard--top' : '') + '" style="--i:' + i + '">' +
          (p.top ? '<span class="pcard__flag">' + (reg === 'lr' ? 'Para grandes empresas' : 'Mais escolhido') + '</span>' : '') +
          '<p class="pcard__reg">' + R.nome + '</p><h3>' + p.n + '</h3>' + price +
          '<ul class="pcard__lim"><li>' + p.fat + '</li><li>' + p.notas + '</li></ul>' +
          '<a class="btn ' + (p.top ? 'btn--green' : 'btn--dark') + ' pcard__go" target="_blank" rel="noopener" href="' + WA + encodeURIComponent(msg) + '">' + (p.p ? 'Quero este plano' : 'Pedir proposta') + ' <span class="arr">→</span></a>' +
          '<ul class="pcard__inc">' + p.inc.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul></article>';
      }).join('');
    }
    tabs.forEach(function (t) {
      t.addEventListener('click', function () {
        tabs.forEach(function (x) { x.classList.toggle('on', x === t); x.setAttribute('aria-selected', x === t); });
        render(t.dataset.reg);
      });
    });
    render('sn');
    window.KWIK_PLANOS = PLANOS;
  }

  /* ---------- KWIK Indica: monta a indicação e manda no WhatsApp ---------- */
  var f = document.getElementById('iForm');
  if (f) f.addEventListener('submit', function (e) {
    e.preventDefault();
    var v = function (id) { return (document.getElementById(id).value || '').trim(); };
    if (!v('iEu') || !v('iEle')) { document.getElementById('iErr').textContent = 'Preencha o seu nome e o nome de quem você está indicando.'; return; }
    document.getElementById('iErr').textContent = '';
    var msg = 'Olá, KWIK! Quero fazer uma indicação pelo KWIK Indica.\n' +
      'Meu nome: ' + v('iEu') + '\nIndicado: ' + v('iEle') + (v('iTel') ? '\nWhatsApp do indicado: ' + v('iTel') : '') +
      '\nTipo: ' + document.getElementById('iTipo').value;
    window.open(WA + encodeURIComponent(msg), '_blank', 'noopener');
  });
})();
