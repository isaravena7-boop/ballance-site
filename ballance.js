/* Ballance · página institucional. Sem este arquivo a página continua completa: a grade inteira está no HTML,
   com o link do WhatsApp em cada turma. Nada do que o visitante escreve ou escolhe é gravado ou enviado. */
(function () {
  'use strict';
  const B = window.BuscaBallance;
  const $ = s => document.querySelector(s), todos = (s, raiz = document) => [...raiz.querySelectorAll(s)];
  const cria = (tag, classe, texto) => { const e = document.createElement(tag); if (classe) e.className = classe; if (texto) e.textContent = texto; return e; };
  const ZAP = 'https://wa.me/5519999412411?text=';
  const observa = 'IntersectionObserver' in window;
  const calmo = matchMedia('(prefers-reduced-motion: reduce)');
  const cliqueComum = e => !(e.ctrlKey || e.metaKey || e.shiftKey || e.altKey);
  const quantas = n => n === 1 ? 'uma turma' : n + ' turmas';

  /* ---------------------------------------------------------------- Mastro e menu */
  const header = $('#header'), menuBtn = $('#menuBtn');
  const aoRolar = () => header.classList.toggle('scrolled', scrollY > 50);
  addEventListener('scroll', aoRolar, {passive: true});
  aoRolar();
  function menu(aberto) {
    document.body.classList.toggle('menu-aberto', aberto);
    menuBtn.setAttribute('aria-expanded', String(aberto));
    menuBtn.setAttribute('aria-label', aberto ? 'Fechar menu de navegação' : 'Abrir menu de navegação');
  }
  menuBtn.addEventListener('click', () => {
    const abre = !document.body.classList.contains('menu-aberto');
    menu(abre);
    if (abre) $('#nav a').focus({preventScroll: true});
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && document.body.classList.contains('menu-aberto')) { menu(false); menuBtn.focus(); }
  });
  for (const tipo of ['click', 'focusin']) document.addEventListener(tipo, e => { if (!header.contains(e.target)) menu(false); });
  matchMedia('(max-width: 1060px)').addEventListener?.('change', () => menu(false));
  if (observa) {   // o menu indica a seção em que o visitante está
    const itens = todos('.nav a[href^="#"]');
    const secoes = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) itens.forEach(a => a.hash === '#' + e.target.id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
    }), {rootMargin: '-45% 0px -50% 0px'});
    todos('main > section[id]').forEach(s => secoes.observe(s));
  }

  // Texto ampliado pelo visitante: mede um "M" e liga a composição larga.
  const medida = cria('span', 'medir-texto', 'M');
  medida.setAttribute('aria-hidden', 'true');
  header.append(medida);
  const ajustaTexto = () => document.documentElement.classList.toggle('legivel', medida.offsetHeight > 20);
  ajustaTexto();
  if ('ResizeObserver' in window) new ResizeObserver(ajustaTexto).observe(medida);
  const marca = $('header .marca-ballance').cloneNode(false);
  marca.alt = 'Ballance Escola de Dança — voltar ao início';
  $('.voltar-topo').replaceChildren(marca);

  /* ---------------------------------------------------------------- Modalidades: o estilo em foco acende a própria luz */
  const estreita = matchMedia('(max-width: 760px), (max-width: 1060px) and (orientation: portrait)');
  const cartoes = todos('.modalidade-item'), luzes = todos('.cenario .luz');
  let acesa = 'ballet', perto = false;
  function carrega(img) {
    const alvo = estreita.matches ? img.dataset.fotoC : img.dataset.foto;
    if (img.getAttribute('src') !== alvo) img.src = alvo;
  }
  // Só a cena atual e as vizinhas: quem não passa por um estilo não baixa a foto dele.
  function vizinhas(nome) {
    const i = luzes.findIndex(l => l.dataset.cena === nome);
    luzes.slice(Math.max(i - 1, 0), i + 2).forEach(carrega);
  }
  function acende(nome) {
    cartoes.forEach(a => a.classList.toggle('em-cena', a.dataset.cena === nome));
    if (nome === acesa) return;
    acesa = nome;
    const img = luzes.find(l => l.dataset.cena === nome);
    carrega(img);
    if (perto) vizinhas(nome);
    const troca = () => { if (acesa === nome) luzes.forEach(l => l.classList.toggle('acesa', l === img)); };
    (img.decode ? img.decode() : Promise.resolve()).then(troca, troca);
  }
  acende('ballet');
  cartoes.forEach(a => {
    a.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') acende(a.dataset.cena); });
    a.addEventListener('focus', () => acende(a.dataset.cena));
  });
  estreita.addEventListener?.('change', () => luzes.forEach(l => { if (l.hasAttribute('src')) carrega(l); }));
  if (!observa) luzes.forEach(carrega);
  else {
    // No celular o palco fica preso no alto e a luz acompanha o estilo que passa por baixo dele.
    const passa = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting && estreita.matches) acende(e.target.dataset.cena);
    }), {rootMargin: '-58% 0px -34% 0px'});
    cartoes.forEach(a => passa.observe(a));
    // Tablet deitado: não há ponteiro, então o avanço da rolagem percorre os oito estilos.
    if (matchMedia('(hover: none)').matches) addEventListener('scroll', () => {
      if (estreita.matches) return;
      const c = $('.modalidades').getBoundingClientRect(), v = (innerHeight * .35 - c.top) / c.height;
      if (v > 0 && v < 1) acende(cartoes[Math.floor(v * cartoes.length)].dataset.cena);
    }, {passive: true});
    const chega = new IntersectionObserver((es, o) => {
      if (es[0].isIntersecting) { perto = true; vizinhas(acesa); o.disconnect(); }
    }, {rootMargin: '300px 0px'});
    // Só depois do carregamento: as cenas não disputam a rede com a foto da abertura.
    const libera = () => chega.observe($('.cenario'));
    if (document.readyState === 'complete') libera(); else addEventListener('load', libera, {once: true});
  }

  /* ---------------------------------------------------------------- Grade: a lista do HTML é a única fonte */
  const filtros = $('#filtros'), busca = $('#busca'), contador = $('#contador'), vazio = $('#gradeVazio'), aviso = $('#aviso-turma');
  const familias = todos('.familia').map(el => {
    const titulo = el.querySelector('.familia-titulo'), lista = el.querySelector('.turmas'), conta = el.querySelector('.familia-conta');
    const f = {el, lista, conta, id: el.id, cor: el.id.slice(6), nome: titulo.firstChild.textContent, original: conta.textContent};
    lista.id = el.id + '-lista';
    f.botao = cria('button');
    f.botao.type = 'button';
    f.botao.setAttribute('aria-controls', lista.id);
    f.botao.append(...titulo.childNodes);
    titulo.append(f.botao);
    f.botao.addEventListener('click', () => abre(f, lista.hidden));
    f.turmas = todos('.turma', el).map(linha => {
      const texto = s => linha.querySelector(s).textContent, ressalva = linha.querySelector('.confirmar');
      const t = {
        linha, familia: f, nome: texto('.turma-nome'), quando: texto('.turma-dias'), hora: texto('.turma-hora'),
        inicio: texto('.turma-hora b'), fim: texto('.turma-hora i').slice(1), dias: linha.dataset.dias.split(' '),
        quem: linha.dataset.quem.split(' ').filter(Boolean), ressalva: ressalva ? ressalva.textContent : '',
        zap: linha.querySelector('.turma-zap'), notas: []
      };
      Object.assign(t, B.indexa({estilo: f.nome, nome: t.nome, frequencia: texto('.turma-freq'), dias: t.dias, inicio: t.inicio, quem: t.quem}));
      return t;
    });
    return f;
  });
  const turmas = familias.flatMap(f => f.turmas), TOTAL = turmas.length;

  function abre(f, aberta) {
    f.lista.hidden = !aberta;
    f.botao.setAttribute('aria-expanded', String(aberta));
  }
  const marcados = nome => todos('input[name="' + nome + '"]:checked', filtros).map(i => i.value);
  const lidos = () => ({dia: marcados('dia')[0] || '', quem: marcados('publico'), periodos: marcados('periodo')});
  function poe(texto, f = {}) {
    busca.value = texto;
    todos('input[name="dia"]', filtros).forEach(i => { i.checked = i.value === (f.dia || ''); });
    todos('input[name="publico"]', filtros).forEach(i => { i.checked = (f.quem || []).includes(i.value); });
    todos('input[name="periodo"]', filtros).forEach(i => { i.checked = (f.periodos || []).includes(i.value); });
    return aplica();
  }

  function aplica() {
    const f = lidos();
    let c = B.interpreta(busca.value), corrigido = '';
    let achadas = turmas.filter(t => B.casa(t, c, f));
    if (!achadas.length) {
      corrigido = B.corrige(c, turmas);
      const c2 = corrigido && B.interpreta(corrigido), nova = c2 ? turmas.filter(t => B.casa(t, c2, f)) : [];
      if (nova.length) { c = c2; achadas = nova; } else corrigido = '';
    }
    const visiveis = new Set(achadas), quem = [...new Set(f.quem.concat(c.quem))];
    const ativo = !!(busca.value.trim() || f.dia || f.quem.length || f.periodos.length);
    familias.forEach(fam => {
      let n = 0;
      fam.turmas.forEach(t => { const ok = visiveis.has(t); if (t.linha.hidden === ok) t.linha.hidden = !ok; if (ok) n++; });
      fam.el.hidden = !n;
      const texto = n === fam.turmas.length ? fam.original : n + ' de ' + fam.turmas.length + ' turmas';
      if (fam.conta.textContent !== texto) fam.conta.textContent = texto;
      abre(fam, ativo && !!n);
    });
    // Contador com os filtros pelo nome: quem rolou a lista não precisa voltar para saber o que está ligado.
    const nomes = [corrigido || busca.value.trim(), ...f.quem.map(q => B.PUBLICOS[q]), B.DIAS[f.dia], ...f.periodos.map(p => B.PERIODOS[p])].filter(Boolean);
    const frase = cria('span');
    frase.append(cria('b', '', String(achadas.length)), !ativo ? ' turmas na grade' : ' de ' + TOTAL + ' turmas');
    if (nomes.length) frase.append(cria('span', 'ativos', nomes.join(' · ')));
    if (contador.textContent !== frase.textContent) contador.replaceChildren(...frase.childNodes);
    $('#limpar').hidden = $('#compartilhar').hidden = !ativo;
    $('.folha').classList.toggle('buscando', ativo);
    const errata = $('#aviso-busca');
    const notas = [];
    if (corrigido) notas.push('Não há “' + busca.value.trim() + '” na grade. Mostrando “' + corrigido + '”.');
    if (c.comeca && achadas.some(t => !t.quem.includes('adulto'))) notas.push('Turmas sem nível adiantado no nome. A secretaria confirma por onde começar.');
    errata.hidden = !notas.length;
    errata.replaceChildren(notas.join(' '));
    if (c.assunto) {
      const a = cria('a', '', c.assunto.rotulo);
      a.href = c.assunto.href;
      errata.append(notas.length ? ' ' : '', c.assunto.texto + ' ', a, '.');
      errata.hidden = false;
    }
    $('#aviso-idade').hidden = c.idade === null;
    if (c.idade !== null) $('#idade-zap').href = ZAP + encodeURIComponent('Olá! Qual turma vocês indicam? Idade: ' + c.idade + ' anos.');
    // só quando uma turma sem público definido ficaria no resultado se não fosse esse filtro
    $('#aviso-publico').hidden = !quem.length || !achadas.length || !turmas.some(t => !t.quem.length && B.casa(t, {...c, quem: []}, {...f, quem: []}));
    vazio.hidden = !!achadas.length;
    if (!achadas.length) explicaVazio(c, f);
    pintaSemana(f);
    guardaEndereco(f);
    return achadas.length;
  }

  function explicaVazio(c, f) {
    const termo = busca.value.trim();
    $('#vazio-titulo').textContent = termo ? 'Nenhuma turma para “' + termo + '”' + (f.dia || f.quem.length || f.periodos.length ? ' com esses filtros.' : '.') : 'Nenhuma turma com esses filtros.';
    const lista = B.saidas(c, f, turmas);
    $('#vazio-texto').textContent = lista.length ? 'Sem uma das condições, aparecem:' : 'Tente a modalidade, o nível ou o horário. A equipe também ajuda a encontrar a turma.';
    $('#saidas').replaceChildren(...lista.map(x => {
      const li = cria('li'), b = cria('button', '', 'Sem “' + x.rotulo + '”: ' + (x.n === 1 ? '1 turma' : x.n + ' turmas'));
      b.type = 'button';
      b.addEventListener('click', () => { poe(x.texto, x.filtros); busca.focus({preventScroll: true}); });
      li.append(b);
      return li;
    }));
    $('#vazio-zap').href = ZAP + encodeURIComponent('Olá! Preciso de ajuda para escolher uma turma.' + (termo ? ' Procurei por: ' + termo + '.' : ''));
  }

  /* A busca fica no endereço da página, para voltar a ela ou enviar a alguém. A idade digitada fica de fora. */
  let relogio;
  const semIdade = q => q.replace(/(^|\s)(de\s+)?\d{1,2}\s*(?:anos?|aninhos)(?=\s|[.,;!?]|$)/gi, ' ').replace(/\s+/g, ' ').trim();
  function enderecoDaBusca(f) {
    const p = new URLSearchParams(), texto = semIdade(busca.value);
    if (texto) p.set('busca', texto);
    if (f.dia) p.set('dia', f.dia);
    if (f.quem.length) p.set('quem', f.quem.join(','));
    if (f.periodos.length) p.set('periodo', f.periodos.join(','));
    return (p.size ?? [...p].length) ? '?' + p : '';
  }
  function guardaEndereco(f) {
    clearTimeout(relogio);
    relogio = setTimeout(() => {
      const consulta = enderecoDaBusca(f);
      if (consulta === location.search) return;
      try { history.replaceState(history.state, '', location.pathname + consulta + (consulta ? '#grade' : location.hash)); } catch { /* arquivo aberto do disco */ }
    }, 500);
  }
  function leEndereco() {
    const p = new URLSearchParams(location.search), lista = (n, mapa) => (p.get(n) || '').split(',').filter(x => x in mapa);
    const f = {dia: lista('dia', B.DIAS)[0] || '', quem: lista('quem', B.PUBLICOS), periodos: lista('periodo', B.PERIODOS)};
    const texto = (p.get('busca') || '').slice(0, 80);
    if (!texto && !f.dia && !f.quem.length && !f.periodos.length) return false;
    poe(texto, f);
    return true;
  }

  function limpa() { poe(''); busca.focus(); }
  $('#limpar').addEventListener('click', limpa);
  $('#vazio-limpar').addEventListener('click', limpa);
  $('#compartilhar').addEventListener('click', e =>
    copia(location.origin === 'null' ? 'https://www.ballanceescoladedanca.com.br/' + enderecoDaBusca(lidos()) + '#grade' : location.origin + location.pathname + enderecoDaBusca(lidos()) + '#grade', e.currentTarget));
  filtros.addEventListener('change', e => { if (e.target !== busca) aplica(); });
  busca.addEventListener('input', () => {
    // Busca digitada depois do guia recomeça: o público que o guia ligou não pode esconder o resultado.
    if (guiou) { guiou = false; todos('input[name="publico"]', filtros).forEach(i => { i.checked = false; }); }
    aplica();
    if (!vistaEscolhida) vista('lista');
  });
  busca.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); busca.blur(); $('.resultado').scrollIntoView({block: 'start'}); } });

  /* ---------------------------------------------------------------- Lista ou semana: duas vistas do mesmo resultado */
  let vistaEscolhida = false;
  function vista(qual) {
    const semana = qual === 'semana';
    $('#semana').hidden = !semana;
    $('#gradeCorpo').hidden = semana;
    if (semana) pintaSemana(lidos());
    $('#verSemana').setAttribute('aria-pressed', String(semana));
    $('#verLista').setAttribute('aria-pressed', String(!semana));
  }
  $('#verLista').addEventListener('click', () => { vistaEscolhida = true; vista('lista'); });
  $('#verSemana').addEventListener('click', () => { vistaEscolhida = true; vista('semana'); });

  const INI = 8, FIM = 22, minutos = h => { const p = h.split(':'); return p[0] * 60 + +p[1]; };
  const pct = m => (m / 60 - INI) / (FIM - INI) * 100;
  const pautas = $('#pautas'), legenda = [], linhas = [];
  let naFicha = null, escolhida = null;
  (function montaSemana() {
    familias.forEach(f => {
      const li = cria('li'), b = cria('button', '', f.nome);
      b.type = 'button';
      b.dataset.cor = f.cor;
      b.addEventListener('click', () => {
        busca.value = b.getAttribute('aria-pressed') === 'true' ? '' : f.nome;
        aplica();
      });
      li.append(b);
      $('#legenda').append(li);
      legenda.push({b, nome: f.nome});
    });
    const horas = cria('div', 'pauta-horas');
    horas.setAttribute('aria-hidden', 'true');
    for (let h = INI; h < FIM; h += 2) { const x = cria('span', '', h + 'h'); x.style.left = pct(h * 60) + '%'; horas.append(x); }
    pautas.append(horas);
    Object.entries(B.DIAS).forEach(([dia, nome]) => {
      const pauta = cria('div', 'pauta'), rotulo = cria('button', 'pauta-dia'), campo = cria('div', 'pauta-linhas'), conta = cria('span', 'pauta-conta');
      rotulo.type = 'button';
      rotulo.append(cria('b', '', nome), conta);
      rotulo.addEventListener('click', () => {
        const alvo = rotulo.getAttribute('aria-pressed') === 'true' ? '' : dia;
        $('input[name="dia"][value="' + alvo + '"]').checked = true;
        aplica();
      });
      campo.setAttribute('role', 'group');
      const livre = [0, 0, 0, 0];
      const notas = turmas.filter(t => t.dias.includes(dia)).map(t => ({t, de: minutos(t.inicio), ate: minutos(t.fim)}))
        .sort((a, b) => a.de - b.de || a.ate - b.ate).map(a => {
          let v = livre.findIndex(x => x <= a.de);
          if (v < 0) v = livre.push(0) - 1;
          livre[v] = a.ate;
          const n = cria('button', 'nota' + (a.t.ressalva ? ' incerta' : ''));
          n.type = 'button';
          n.tabIndex = -1;
          n.dataset.cor = a.t.familia.cor;
          n.style.cssText = 'left:' + pct(a.de) + '%;width:' + (pct(a.ate) - pct(a.de)) + '%;--voz:' + v + ';--quando:' + Math.round(pct(a.de) * 9) + 'ms';
          n.setAttribute('aria-label', a.t.nome + ', ' + nome + ', ' + a.t.inicio + ' às ' + a.t.fim + (a.t.ressalva ? '. ' + a.t.ressalva : ''));
          n.turma = a.t;
          a.t.notas.push(n);
          campo.append(n);
          return n;
        });
      // Uma parada de Tab por dia; as setas andam entre as aulas que o filtro mostra.
      campo.addEventListener('keydown', e => {
        const passo = {ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1}[e.key];
        if (!passo || !cliqueComum(e)) return;
        e.preventDefault();
        const vivas = notas.filter(n => !n.disabled), i = vivas.indexOf(document.activeElement);
        const n = vivas[(i + passo + vivas.length) % vivas.length];
        notas.forEach(x => { x.tabIndex = x === n ? 0 : -1; });
        n.focus();
      });
      campo.addEventListener('click', e => {
        const n = e.target.closest('.nota') || notaPerto(notas, e);
        if (n) mostraFicha(n.turma); else rotulo.click();
      });
      campo.addEventListener('pointerover', e => mostraDica(e.target));
      campo.addEventListener('focusin', e => mostraDica(e.target));
      for (const sai of ['pointerleave', 'focusout']) campo.addEventListener(sai, () => dica.classList.remove('visivel'));
      pauta.append(rotulo, campo);
      pautas.append(pauta);
      linhas.push({dia, nome, rotulo, conta, campo, notas});
    });
  })();
  const dica = cria('p', 'pauta-dica');
  dica.setAttribute('aria-hidden', 'true');
  pautas.append(dica);
  function mostraDica(n) {
    if (!n.turma) return dica.classList.remove('visivel');
    const c = pautas.getBoundingClientRect(), r = n.getBoundingClientRect(), t = n.turma;
    dica.replaceChildren(cria('b', '', t.nome), t.quando + ' · ' + t.hora + (t.ressalva ? ' · ' + t.ressalva.toLowerCase() : ''));
    dica.style.left = Math.min(Math.max(r.left + r.width / 2 - c.left, 130), c.width - 130) + 'px';
    dica.style.top = r.top - c.top + 'px';
    dica.classList.add('visivel');
  }
  // No celular, a ficha de uma turma ainda não escolhida e a barra não cabem juntas: enquanto ela está aberta, a barra espera.
  let semanaNaTela = false;
  function fichaCobre() { document.documentElement.classList.toggle('ficha-aberta', semanaNaTela && !!naFicha && naFicha !== escolhida); }
  if (observa) new IntersectionObserver(([e]) => { semanaNaTela = e.isIntersecting; fichaCobre(); }).observe($('#semana'));
  // Os traços são finos: um toque perto de uma aula vale por ela, não pelo dia.
  function notaPerto(notas, e) {
    let melhor = null, menor = 23;
    notas.forEach(n => {
      if (n.disabled) return;
      const r = n.getBoundingClientRect();
      const d = Math.hypot(Math.max(r.left - e.clientX, 0, e.clientX - r.right), Math.max(r.top - e.clientY, 0, e.clientY - r.bottom));
      if (d < menor) { menor = d; melhor = n; }
    });
    return melhor;
  }
  function mostraFicha(t) {
    naFicha = t;
    fichaCobre();
    turmas.forEach(x => x.notas.forEach(n => n.classList.toggle('na-ficha', x === t)));
    $('#ficha').classList.toggle('cheia', !!t);
    $('#ficha-acoes').hidden = !t;
    if (!t) { $('#ficha-texto').textContent = 'Cada traço é uma aula. Escolha um traço para ver a turma; o vazado tem um dado a confirmar.'; return; }
    $('#ficha-texto').replaceChildren(cria('b', '', t.nome), t.quando + ' · ' + t.hora + (t.ressalva ? ' · ' + t.ressalva : ''));
    $('#ficha-zap').href = t.zap.href;
    $('#ficha-zap').setAttribute('aria-label', t.zap.getAttribute('aria-label'));
    pintaBotao($('#ficha-escolher'), t);
  }
  function pintaSemana(f) {
    if (naFicha && naFicha.linha.hidden) mostraFicha(null);
    if ($('#semana').hidden) return;   // fora da tela não há o que pintar; ao abrir a semana, `vista` chama de novo
    legenda.forEach(({b, nome}) => b.setAttribute('aria-pressed', String(B.semAcento(nome) === B.semAcento(busca.value.trim()))));
    linhas.forEach(l => {
      const doDia = !f.dia || f.dia === l.dia;
      let vivas = 0, parada = false;
      l.notas.forEach(n => {
        const viva = doDia && !n.turma.linha.hidden;
        if (n.disabled === viva) { n.disabled = !viva; n.classList.toggle('muda', !viva); }
        const tab = viva && !parada ? 0 : -1;
        if (n.tabIndex !== tab) n.tabIndex = tab;
        if (viva) { vivas++; parada = true; }
      });
      l.rotulo.setAttribute('aria-pressed', String(f.dia === l.dia));
      l.conta.textContent = doDia ? vivas + (vivas === 1 ? ' aula' : ' aulas') : '';
      l.campo.setAttribute('aria-label', l.nome + ', ' + vivas + (vivas === 1 ? ' aula' : ' aulas') + (vivas > 1 ? '. Use as setas para passar de uma a outra' : ''));
    });
  }

  /* ---------------------------------------------------------------- Turma escolhida: grade, barra, ingresso e mensagem */
  const acao = $('.exp-cta'), geral = acao.getAttribute('href'), notaIngresso = $('.exp-nota'), barra = $('#barra');
  const irAula = cria('a', 'ir-aula', 'Ver a aula experimental');
  irAula.href = '#experimental';
  const descreve = t => t.nome + ' · ' + t.quando + ' · ' + t.hora + (t.ressalva ? '. ' + t.ressalva : '');
  function pintaBotao(b, t) {
    const sim = t === escolhida;
    b.setAttribute('aria-pressed', String(sim));
    b.textContent = sim ? 'Escolhida' : 'Escolher';
    b.setAttribute('aria-label', (sim ? 'Escolhida: ' : 'Escolher ') + descreve(t));
  }
  function escolhe(t) {
    const antes = escolhida;
    escolhida = t;
    if (antes) pintaBotao(antes.botao, antes);
    irAula.remove();
    if (t) { pintaBotao(t.botao, t); t.botao.after(irAula); }
    if (naFicha) pintaBotao($('#ficha-escolher'), naFicha);
    const partes = () => !t ? [] : [t.nome, t.quando, t.hora].map((x, i) => {
      const s = cria('span', 'parte');
      if (i) s.append(cria('i', '', ' · '));
      s.append(x);
      return s;
    });
    $('#texto-aula').replaceChildren(...partes());
    if (t && t.ressalva) $('#texto-aula').append('. ' + t.ressalva);
    $('#resumo-aula').hidden = !t;
    notaIngresso.hidden = !!t;
    acao.setAttribute('href', t ? t.zap.getAttribute('href') : geral);
    $('#mensagem').textContent = decodeURIComponent(acao.getAttribute('href').split('text=')[1]);
    $('#barra-texto').replaceChildren(...(t ? [cria('b', '', t.nome), t.quando + ' · ' + t.inicio] : []));
    barra.hidden = !t;
    document.documentElement.classList.toggle('com-barra', !!t);
    fichaCobre();
    aviso.textContent = t ? 'Turma escolhida para a aula experimental. ' + descreve(t) : 'Escolha removida.';
  }
  function voltaAosFiltros() { filtros.scrollIntoView({block: 'start'}); busca.focus({preventScroll: true}); }
  turmas.forEach((t, i) => {
    const b = t.botao = cria('button', 'escolher');
    b.type = 'button';
    pintaBotao(b, t);
    b.addEventListener('click', () => escolhe(escolhida === t ? null : t));
    t.zap.addEventListener('click', () => escolhe(t));
    if (t.ressalva) {
      const r = t.linha.querySelector('.confirmar');
      r.id = 'ressalva-' + i;
      t.zap.setAttribute('aria-describedby', r.id);
    }
    t.linha.append(b);
  });
  familias.forEach(f => {
    const b = cria('button', 'voltar-filtros', 'Voltar aos filtros');
    b.type = 'button';
    b.addEventListener('click', voltaAosFiltros);
    f.lista.after(b);
  });
  $('#ficha-fechar').addEventListener('click', () => {
    const n = naFicha && naFicha.notas.find(x => !x.disabled);
    mostraFicha(null);
    if (n) n.focus({preventScroll: true});
  });
  $('#ficha-escolher').addEventListener('click', () => naFicha && escolhe(escolhida === naFicha ? null : naFicha));
  $('#ficha-zap').addEventListener('click', () => naFicha && escolhe(naFicha));
  $('#barra-remover').addEventListener('click', () => {
    const b = escolhida && escolhida.botao;
    escolhe(null);
    // o botão clicado some junto com a barra: o foco volta para a turma, se ela está à vista
    if (b && b.getClientRects().length) b.focus({preventScroll: true}); else $('#conteudo').focus({preventScroll: true});
  });
  $('#trocar').addEventListener('click', () => {
    const b = escolhida && escolhida.botao;
    escolhe(null);
    if (b && b.getClientRects().length) { b.focus({preventScroll: true}); b.scrollIntoView({block: 'center'}); } else voltaAosFiltros();
  });
  // Na própria seção da aula experimental a barra repetiria o ingresso.
  if (observa) new IntersectionObserver(([e]) => barra.classList.toggle('recolhida', e.isIntersecting), {rootMargin: '0px 0px -30% 0px'}).observe($('#experimental'));

  /* ---------------------------------------------------------------- Guia: três respostas viram o mesmo filtro e uma mensagem pronta */
  const guia = $('#guia');
  let guiou = false;
  function responde() {
    const v = {quem: '', aulas: '', estilo: ''};
    todos('input:checked', guia).forEach(i => { v[i.name] = i.value; });
    const nomeEstilo = v.estilo && $('#guia [name="estilo"]:checked + span').textContent;
    const plural = {crianca: 'crianças', adolescente: 'adolescentes', adulto: 'adultos'}[v.quem];
    const f = {quem: v.quem ? [v.quem] : []}, nunca = v.aulas === 'nunca fez aulas';
    const frases = [];
    let n = nunca ? poe(('iniciante ' + v.estilo).trim(), f) : 0;
    if (n && v.quem === 'adulto') frases.push(n === 1 ? 'Uma turma é para adultos que estão começando.' : n + ' turmas são para adultos que estão começando.');
    else if (n) frases.push((n === 1 ? 'Uma turma combina' : n + ' turmas combinam') + ' com quem nunca dançou, sem as de nível adiantado no nome.');
    else {
      n = poe(v.estilo, f);
      if (n) frases.push((n === 1 ? 'Uma turma combina' : n + ' turmas combinam') + ' com as respostas.');
      else {
        // O público não tem esse estilo, ou a grade não informa: mostra o estilo inteiro e diz qual dos dois.
        n = poe(v.estilo, {});
        const semPublico = turmas.filter(t => !t.linha.hidden).every(t => !t.quem.length);
        frases.push(semPublico ? 'A grade não informa para quem é o ' + nomeEstilo + '.' : 'Não há turma de ' + nomeEstilo + ' para ' + plural + ' na grade.',
          'Esta é a lista completa: ' + quantas(n) + '.');
      }
      const adiantadas = turmas.filter(t => !t.linha.hidden).every(t => t.quem.length && !t.comeca);
      if (nunca && adiantadas) frases.push(v.quem === 'adulto' ? 'Nenhuma traz “Iniciante” no nome; pergunte se recebe quem está começando.' : 'Pelo nome, todas são de nível mais adiantado; pergunte por onde começar.');
    }
    guiou = true;
    vista('lista');
    if (v.aulas && !nunca) frases.push('Quem já dançou pode entrar em outro nível.');
    frases.push('A secretaria indica a turma certa.');
    $('#guia-resposta').textContent = frases.join(' ');
    $('#guia-ver').hidden = false;
    const quem = {crianca: 'criança'}[v.quem] || v.quem;
    $('#guia-zap').href = ZAP + encodeURIComponent('Olá! Quero ajuda para escolher uma turma.' + (quem ? ' Quem vai dançar: ' + quem + '.' : '') +
      (v.aulas ? ' Experiência: ' + v.aulas + '.' : '') + (v.estilo ? ' Estilo: ' + v.estilo + '.' : ''));
  }
  guia.addEventListener('change', responde);
  $('#guia-ver').addEventListener('click', () => filtros.scrollIntoView({block: 'start'}));
  guia.hidden = false;
  $('.hero-ajuda').hash = '#guia';   // sem este arquivo o guia não existe, e o link leva às dúvidas

  /* ---------------------------------------------------------------- Links internos que preparam a grade */
  function preparaDestino(hash) {
    if (hash === '#guia') { guia.open = true; return; }
    if (hash === '#grade-adultos') return void poe('', {quem: ['adulto']});   // endereço antigo, já divulgado
    // "#grade" só leva até lá: os filtros que o visitante ligou continuam ligados.
    const fam = familias.find(f => '#' + f.id === hash);
    if (fam) { poe(''); vista('lista'); abre(fam, true); }
  }
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || !cliqueComum(e)) return;
    if (header.contains(a)) menu(false);
    if (a.dataset.busca === undefined && !a.dataset.quem) return preparaDestino(a.hash);
    e.preventDefault();
    if (location.hash !== '#grade') history.pushState(null, '', '#grade');
    poe(a.dataset.busca || '', {quem: a.dataset.quem ? [a.dataset.quem] : []});
    vista('lista');
    filtros.scrollIntoView({block: 'start'});
    const aberta = familias.find(f => !f.el.hidden);
    if (aberta) aberta.botao.focus({preventScroll: true});
  });
  let interno = 0;
  document.addEventListener('click', e => { if (e.target.closest('a[href^="#"]')) interno = Date.now(); }, true);
  // Voltar e avançar do navegador: a busca que está no endereço volta para o campo.
  addEventListener('popstate', () => { if (location.search && Date.now() - interno > 300) leEndereco(); });
  addEventListener('hashchange', () => { if (!location.search) preparaDestino(location.hash); });

  /* ---------------------------------------------------------------- Copiar, agenda e fotos da sede */
  async function copia(texto, botao) {
    let ok = true;
    try { await navigator.clipboard.writeText(texto); }
    catch {
      const area = cria('textarea');
      area.value = texto;
      area.style.cssText = 'position:fixed;opacity:0';
      document.body.append(area);
      area.select();
      ok = document.execCommand('copy');
      area.remove();
      botao.focus({preventScroll: true});
    }
    const antes = botao.dataset.rotulo || (botao.dataset.rotulo = botao.textContent);
    botao.textContent = ok ? 'Copiado' : 'Não foi possível copiar';
    aviso.textContent = botao.textContent + '.';
    clearTimeout(botao.volta);
    botao.volta = setTimeout(() => { botao.textContent = antes; }, 2400);
  }
  todos('[data-copia],[data-copia-de]').forEach(b => b.addEventListener('click', () =>
    copia(b.dataset.copia || document.getElementById(b.dataset.copiaDe).textContent, b)));
  $('#salvar-contato').addEventListener('click', () => {
    const vcard = ['BEGIN:VCARD', 'VERSION:3.0', 'N:;Ballance Escola de Dança;;;', 'FN:Ballance Escola de Dança', 'ORG:Ballance Escola de Dança',
      'TEL;TYPE=CELL,VOICE:+5519999412411', 'ADR;TYPE=WORK:;;Avenida Dermival Bernardes Siqueira\\, 2971;Campinas;SP;13049-252;Brasil',
      'URL:https://www.ballanceescoladedanca.com.br', 'END:VCARD', ''].join('\r\n');
    const a = cria('a');
    a.href = URL.createObjectURL(new Blob([vcard], {type: 'text/vcard;charset=utf-8'}));
    a.download = 'ballance.vcf';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });

  const percurso = $('#percurso'), setas = $('.percurso-setas'), [volta, vai] = setas.children;
  const estadoSetas = () => {
    volta.disabled = percurso.scrollLeft < 8;
    vai.disabled = percurso.scrollLeft > percurso.scrollWidth - percurso.clientWidth - 8;
  };
  setas.hidden = false;
  setas.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (b) percurso.scrollBy({left: b.dataset.passo * percurso.clientWidth * .7});
  });
  percurso.addEventListener('scroll', estadoSetas, {passive: true});
  addEventListener('resize', estadoSetas, {passive: true});
  estadoSetas();

  /* ---------------------------------------------------------------- Partida */
  $('.vistas').hidden = false;
  const comBusca = leEndereco();
  if (!comBusca) { aplica(); preparaDestino(location.hash); }
  // No computador a semana abre primeiro; no celular, e em quem chega por um link de busca ou de estilo, a lista.
  vista(comBusca || /^#grade-/.test(location.hash) || matchMedia('(max-width: 760px)').matches || document.documentElement.classList.contains('legivel') ? 'lista' : 'semana');
  if (/^#(grade|guia)/.test(location.hash)) document.getElementById(location.hash.slice(1))?.scrollIntoView({behavior: 'instant'});
  if (observa && !calmo.matches) {
    const toca = new IntersectionObserver((es, o) => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('tocando'); o.unobserve(e.target); }
    }), {threshold: .25});
    todos('.pautas,.escada').forEach(e => toca.observe(e));
  }
})();
