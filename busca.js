/* Busca da grade: só regras, sem página. Usada por ballance.js e testada direto em testes/busca.cjs.
   Uma turma aqui é {alvo, dias, inicio, periodo, quem}; uma consulta é o que `interpreta` devolve. */
(function (raiz) {
  'use strict';

  const PUBLICOS = {crianca: 'Crianças', adolescente: 'Adolescentes', adulto: 'Adultos'};
  const PERIODOS = {manha: 'Manhã', tarde: 'Tarde', noite: 'Noite'};
  const DIAS = {segunda: 'Segunda', terca: 'Terça', quarta: 'Quarta', quinta: 'Quinta', sexta: 'Sexta', sabado: 'Sábado'};
  // Palavras da família para o público que a escola define na grade oficial.
  const FAMILIA = {
    crianca: 'crianca', criancas: 'crianca', kids: 'crianca',
    adolescente: 'adolescente', adolescentes: 'adolescente', jovem: 'adolescente', jovens: 'adolescente', teen: 'adolescente',
    adulto: 'adulto', adultos: 'adulto', adulta: 'adulto', adultas: 'adulto'
  };
  // Só dizem o público quando a frase não traz idade nem outra palavra de público: "filho adolescente" é adolescente.
  const PARENTES = new Set('menina menino meninas meninos filha filho filhas filhos neta neto netas netos sobrinha sobrinho'.split(' '));
  // Palavras de quem escreve como fala. Não descrevem turma, então não podem zerar o resultado nem ser "corrigidas".
  const MUDAS = new Set(('de da do a as e na nas das no nos dos pela pelo para pra pro por o os um uma com em aula aulas turma turmas ' +
    'minha meu minhas meus eu ela ele quero queria gostaria preciso procuro busco tem temos ha existe qual quais que voces vcs ' +
    'quer querem fazer faz tenho mim me sou estou esta ver saber sobre pode posso gosta gosto aprender matricular matricula inscricao conhecer mostrar ' +
    'todos todas todo toda algum alguma onde quando como modalidade modalidades estilo estilos idade periodo final fim obrigada obrigado nao sim ' +
    'horario horarios dia dias vaga vagas opcao opcoes dancar danca escola ballance favor ola oi bom boa se so mais semana ate anos ano').split(' '));
  const ABREVIA = {seg: 'segunda', ter: 'terca', qua: 'quarta', qui: 'quinta', sex: 'sexta', sab: 'sabado',
    bale: 'ballet', balet: 'ballet', tap: 'sapateado', bebe: 'baby', bebes: 'baby', babys: 'baby', babies: 'baby', iniciantes: 'iniciante', comecar: 'iniciante', comecando: 'iniciante',
    principiante: 'iniciante', grades: 'grade', classico: 'ballet', classica: 'ballet'};
  // Perguntas que não são sobre a grade: a página responde em outro lugar.
  const ASSUNTOS = [
    {regra: /\b(quanto custa(m)?|precos?|valor(es)?|mensalidades?|custos?|planos?)\b/g, texto: 'Os valores estão explicados em', rotulo: 'Dúvidas frequentes', href: '#duvidas'},
    {regra: /\b((aulas? )?(experimental|experimentar|experimentais)|aulas? teste)\b/g, texto: 'Como funciona a aula experimental:', rotulo: 'Sua primeira aula', href: '#experimental'},
    {regra: /\b(enderecos?|onde (fica|e)|localizacao|como chegar|mapa)\b/g, texto: 'O endereço está em', rotulo: 'Venha conhecer a nova sede', href: '#localizacao'},
    {regra: /\b(royal( academy( of dance)?)?|rad|syllabus|rambert|exames?)\b/g, texto: 'Os programas que a escola segue estão em', rotulo: 'A Ballance', href: '#escola'}];
  // A busca trabalha sem acento; o que volta para a tela é escrito certo.
  const ACENTOS = {crianca: 'criança', criancas: 'crianças', terca: 'terça', sabado: 'sábado', manha: 'manhã', contemporaneo: 'contemporâneo',
    preparatorio: 'preparatório', intermediario: 'intermediário', avancado: 'avançado', preparacao: 'preparação', avancada: 'avançada', dancarinos: 'dançarinos'};
  const bonito = txt => txt.replace(/[a-z]+/g, p => ACENTOS[p] || p);
  // Expressões de duas palavras que valem por uma só.
  const JUNTAS = ['hip hop', 'dance mix', 'teatro musical'];
  // Nome que já anuncia continuidade: não é por onde começa quem nunca dançou.
  const ADIANTADA = /intermediari|avancad|livre|\bgrade [2-9]/;

  // "sabado" acha "sábado". NFKD, e não NFD, para que "2ª" vire "2a"; o "×" de "2×" vira "x".
  function semAcento(txt) {
    return String(txt).toLowerCase().replace(/\u00d7/g, 'x').normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
  }
  const hora = (h, m) => String(h).padStart(2, '0') + ':' + (m || '00');

  function indexa(t) {
    const h = Number(t.inicio.split(':')[0]);
    const periodo = h < 12 ? 'manha' : h < 18 ? 'tarde' : 'noite';
    return {
      dias: t.dias, inicio: t.inicio, quem: t.quem, periodo,
      // Adulto: só o que diz "Iniciante". Criança e adolescente: tudo o que não anuncia nível adiantado.
      comeca: /iniciante/.test(semAcento(t.nome)) || !(t.quem.includes('adulto') || ADIANTADA.test(semAcento(t.nome))),
      alvo: ' ' + semAcento([t.estilo, t.nome, t.frequencia, t.dias.join(' '), periodo].join(' ')).replace(/[^a-z0-9]+/g, ' ') + ' '
    };
  }

  /* Texto livre -> consulta. `partes` guarda cada condição em texto que se lê de volta, para a tela
     poder nomear e retirar uma por vez. */
  function interpreta(texto) {
    const c = {termos: [], quem: [], desde: '', ate: '', idade: null, comeca: false, assunto: null, partes: []};
    let s = semAcento(texto).trim();
    ASSUNTOS.forEach(a => { s = s.replace(a.regra, () => { c.assunto = c.assunto || a; return ' '; }); });
    // A idade digitada vira público pela definição do Estatuto da Criança e do Adolescente.
    s = s.replace(/\b(?:de\s+)?(\d{1,2})\s*(?:anos?|aninhos)\b/, (_, n) => {
      c.idade = Number(n);
      c.quem.push(n < 12 ? 'crianca' : n < 18 ? 'adolescente' : 'adulto');
      return ' ';
    });
    // "7 da noite" é 19h; "entre 18h e 20h" e "das 18 às 20" são um intervalo.
    s = s.replace(/\b(\d{1,2})\s*(?:h(?:oras?)?|:)?\s*(\d{2})?\s+da\s+(manha|tarde|noite)\b/g, (_, h, m, p) => ' ' + hora(p === 'manha' || h > 11 ? h : +h + 12, m) + ' ');
    s = s.replace(/\b(?:entre|das?)\s+(?:as\s+)?(\d{1,2})\s*(?:h|:)?\s*(\d{2})?\s*(?:e|as|ate)\s+(?:as\s+)?(\d{1,2})\s*(?:h|:)?\s*(\d{2})?(?=\s|$)/,
      (_, h, m, h2, m2) => ' depois das ' + hora(h, m) + ' antes das ' + hora(h2, m2) + ' ');
    s = s.replace(/\b(depois|apos|a partir|antes|ate)\s+(?:das?|de|as)?\s*(\d{1,2})\s*(?:h(?:oras?)?|:)?\s*(\d{2})?\b/g, (_, qual, h, m) => {
      const quando = hora(h, m);
      if (qual === 'antes' || qual === 'ate') { c.ate = quando; c.partes.push({tipo: 'ate', texto: 'antes das ' + quando}); }
      else { c.desde = quando; c.partes.push({tipo: 'desde', texto: 'depois das ' + quando}); }
      return ' ';
    });
    s = s.replace(/[,;/]+/g, ' ').replace(/\bfim de semana\b/g, 'sabado')
      .replace(/(\d)\s*min(?:utos?)?\b/g, '$1')
      .replace(/\b(?:(1)|(2)|uma|(duas))\s+vez(?:es)?\b/g, (_, um, dois, duas) => dois || duas ? '2x' : '1x')
      .replace(/(^|\s)as\s+(\d{1,2})(?=\s|$)/g, '$1$2h')
      .replace(/(^|\s)([89]|1\d|2[0-3])(?=\s*$)/, '$1$2h')      // "jazz 18" e "9" são hora
      .replace(/\b(\d{1,2})\s*(?:h(?:oras?)?|:)\s*(\d{2})?\b/g, (_, h, m) => ' ' + hora(h, m) + ' ')
      .replace(/[- ]feiras?\b/g, '')
      .replace(/\bdance[- ]?mix\b/g, 'dance mix').replace(/\bhip[- ]?hop\b/g, 'hip hop')
      .replace(/\b(segunda|terca|quarta|quinta|sexta|sabado)s\b/g, '$1')
      .replace(/[-.!?"“”()]/g, ' ')
      .replace(/\b(nunca (dancou|dancei|fez|fiz)( aulas?)?|do zero|sem experiencia)\b/g, 'iniciante')
      .replace(/\b(street( dance)?|danca de rua|dancas? urbanas?)\b/g, 'hip hop')
      .replace(/\bdurante a semana\b/g, 'segunda a sexta')
      .replace(/\b(segunda|terca|quarta|quinta|sexta|sabado) (?:a|ate) (segunda|terca|quarta|quinta|sexta|sabado)\b/g, (_, de, ate) => {
        const nomes = Object.keys(DIAS);
        return nomes.slice(nomes.indexOf(de), nomes.indexOf(ate) + 1).join(' ou ') || de;
      });
    JUNTAS.forEach(j => { s = s.replace(new RegExp('\\b' + j + '\\b', 'g'), j.replace(' ', '_')); });
    const parentes = [];
    let ou = false;   // "jazz ou sapateado": o termo seguinte é alternativa do anterior
    for (const bruto of s.split(/\s+/)) {
      const t = (ABREVIA[bruto] || bruto).replace('_', ' ');
      if (t === 'ou') { ou = c.partes.length > 0 && c.partes[c.partes.length - 1].tipo === 'termo'; continue; }
      if (!t || MUDAS.has(t)) continue;
      const ultima = c.termos.length - 1;
      // uma turma tem um período só: "manhã e tarde" também é alternativa
      const i = ou ? ultima : PERIODOS[t] ? c.termos.findIndex(x => x.split('|').every(y => PERIODOS[y])) : -1;
      ou = false;
      if (PARENTES.has(t)) parentes.push(t);
      else if (t === 'iniciante') { if (!c.comeca) c.partes.push({tipo: 'comeca', texto: t}); c.comeca = true; }
      else if (FAMILIA[t]) {
        if (!c.quem.includes(FAMILIA[t])) c.quem.push(FAMILIA[t]);
        c.partes.push({tipo: 'quem', texto: t});
      } else if (i >= 0) {
        const p = c.partes.find(x => x.tipo === 'termo' && x.texto === c.termos[i].replaceAll('|', ' ou '));
        c.termos[i] += '|' + t;
        p.texto += ' ou ' + t;
      } else {
        c.termos.push(t);
        c.partes.push({tipo: 'termo', texto: t});
      }
    }
    if (parentes.length && !c.quem.length) { c.quem.push('crianca'); c.partes.push({tipo: 'quem', texto: parentes[0]}); }
    return c;
  }

  // Um termo casa por começo de palavra; número solto, só com a palavra inteira ("1" não é "1x").
  function temTermo(t, termo) {
    if (termo.includes('|')) return termo.split('|').some(x => temTermo(t, x));
    if (termo.includes(':')) return t.inicio === termo;
    return t.alvo.includes(/^\d+$/.test(termo) ? ' ' + termo + ' ' : ' ' + termo);
  }

  /* f = {dia, quem: [], periodos: []}, os filtros de botão. Dentro de um grupo vale "ou"; entre grupos, "e". */
  function casa(t, c, f) {
    if (f.dia && !t.dias.includes(f.dia)) return false;
    if (f.periodos.length && !f.periodos.includes(t.periodo)) return false;
    if (f.quem.length && !f.quem.some(q => t.quem.includes(q))) return false;
    if (c.quem.length && !c.quem.some(q => t.quem.includes(q))) return false;
    if (c.comeca && !t.comeca) return false;
    if (c.desde && t.inicio < c.desde) return false;
    if (c.ate && t.inicio >= c.ate) return false;
    // "grade" sem número são os Grades do programa; os preparatórios têm nome próprio.
    if (c.termos.includes('grade') && !c.termos.some(x => /^\d$|^prepar/.test(x)) && t.alvo.includes(' preparatorio')) return false;
    return c.termos.every(termo => temTermo(t, termo));
  }

  // Distância de edição com troca de letras vizinhas; para assim que passa do limite.
  function distancia(a, b, limite) {
    if (Math.abs(a.length - b.length) > limite) return limite + 1;
    let antes = [], linha = Array.from({length: b.length + 1}, (_, j) => j);
    for (let i = 1; i <= a.length; i++) {
      const nova = [i];
      for (let j = 1; j <= b.length; j++) {
        const custo = a[i - 1] === b[j - 1] ? 0 : 1;
        nova[j] = Math.min(linha[j] + 1, nova[j - 1] + 1, linha[j - 1] + custo);
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) nova[j] = Math.min(nova[j], antes[j - 2] + 1);
      }
      if (Math.min(...nova) > limite) return limite + 1;
      antes = linha; linha = nova;
    }
    return linha[b.length];
  }

  /* Para uma busca sem resultado. Na ordem: "infantil" e "juvenil" viram público quando a combinação não existe com esse
     nome; palavra que não existe na grade vira a mais parecida; a que não parece com nada sai, se sobrar outra condição.
     Devolve o texto corrigido, ou '' se não há o que corrigir. */
  function corrige(c, turmas) {
    // Nunca corrige para um período: "minha" está a uma letra de "manhã" e mudaria o pedido.
    const vocabulario = new Set([...Object.keys(FAMILIA), ...PARENTES]);
    turmas.forEach(t => t.alvo.split(' ').forEach(p => { if (p.length > 2 && !PERIODOS[p]) vocabulario.add(p); }));
    let mudou = false;
    const semFiltro = {dia: '', quem: [], periodos: []}, existe = turmas.some(t => casa(t, c, semFiltro));
    const partes = c.partes.map(p => {
      const publico = {infantil: 'crianca', juvenil: 'adolescente'}[p.texto];
      if (publico && !existe) { mudou = true; return publico; }
      if (p.tipo !== 'termo' || !/^[a-z]{4,}$/.test(p.texto) || turmas.some(t => temTermo(t, p.texto))) return p.texto;
      const limite = p.texto.length > 5 ? 2 : 1;
      let melhor = '', menor = limite + 1;
      vocabulario.forEach(v => { const d = distancia(p.texto, v, limite); if (d < menor) { menor = d; melhor = v; } });
      const sobra = c.partes.some(x => x !== p && (x.tipo !== 'termo' || turmas.some(t => temTermo(t, x.texto)))) || c.idade !== null;
      if (melhor || sobra) mudou = true;
      return melhor || (sobra ? '' : p.texto);
    }).filter(Boolean);
    if (c.idade !== null) partes.push(c.idade + ' anos');
    return mudou ? bonito(partes.join(' ')) : '';
  }

  /* Sem resultado: retira uma condição por vez e diz quantas turmas aparecem. As melhores saídas primeiro. */
  function saidas(c, f, turmas) {
    const conta = (c2, f2) => turmas.filter(t => casa(t, c2, f2)).length, lista = [];
    const tenta = (rotulo, texto, f2) => {
      const n = conta(interpreta(texto), f2);
      if (n) lista.push({rotulo: bonito(rotulo), texto: bonito(texto), filtros: f2, n});
    };
    const textos = c.partes.map(p => p.texto).concat(c.idade === null ? [] : [c.idade + ' anos']), tudo = textos.join(' ');
    if (f.dia) tenta(DIAS[f.dia], tudo, {...f, dia: ''});
    if (f.periodos.length) tenta(f.periodos.map(p => PERIODOS[p]).join(' e '), tudo, {...f, periodos: []});
    if (f.quem.length) tenta(f.quem.map(q => PUBLICOS[q]).join(' e '), tudo, {...f, quem: []});
    if (textos.length + (f.dia ? 1 : 0) + f.periodos.length + f.quem.length > 1)
      textos.forEach((x, i) => tenta(x, textos.filter((_, j) => j !== i).join(' '), f));
    return lista.filter(x => x.n < turmas.length).sort((a, b) => a.n - b.n).slice(0, 3);
  }

  const api = {PUBLICOS, PERIODOS, DIAS, semAcento, indexa, interpreta, casa, corrige, saidas};
  if (typeof module !== 'undefined') module.exports = api; else raiz.BuscaBallance = api;
})(typeof self !== 'undefined' ? self : this);
