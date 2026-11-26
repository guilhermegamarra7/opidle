import { TRIPULANTES } from '../dados/tripulacao.js';
import { num, berries, berriesHtml } from './formato.js';

export const ICONES_GUILDA = [
  { id: 'caveira', nome: 'Jolly Roger', cor: '#2b1b10', simbolo: '☠️', img: null },
  { id: 'ancora', nome: 'Âncora Dourada', cor: '#1e3a5f', simbolo: '⚓', img: null },
  { id: 'espadas', nome: 'Espadas Cruzadas', cor: '#6b1f1a', simbolo: '⚔️', img: null },
  { id: 'coroa', nome: 'Coroa dos Mares', cor: '#7a4b0b', simbolo: '👑', img: null },
  { id: 'onda', nome: 'Onda Azul', cor: '#145369', simbolo: '🌊', img: null },
  { id: 'tubarao', nome: 'Mandíbula do Mar', cor: '#334155', simbolo: '🦈', img: null },
  { id: 'dragao', nome: 'Dragão Escarlate', cor: '#7f1d1d', simbolo: '🐉', img: null },
  { id: 'bandeira', nome: 'Bandeira Negra', cor: '#1f2937', simbolo: '🏴‍☠️', img: null },
];

const GUILDAS_EXEMPLO = [
  { id: 'ex_mugi', tag: 'MUGI', nome: 'Chapéus do Sol', icone: 'caveira', nivel: 16, membros: 18, maxMembros: 20, lider: 'MonkeyLuffy', desc: 'Recrutando capitães ativos do East Blue.' },
  { id: 'ex_azul', tag: 'AZUL', nome: 'Alvorada Azul', icone: 'onda', nivel: 14, membros: 15, maxMembros: 20, lider: 'KobyNav', desc: 'Foco em expedições e chefes diários.' },
  { id: 'ex_onig', tag: 'FERRO', nome: 'Frota de Ferro', icone: 'espadas', nivel: 12, membros: 14, maxMembros: 20, lider: 'EustassK', desc: 'Sem requisitos altos, todos bem-vindos!' },
  { id: 'ex_rei', tag: 'CROWN', nome: 'Coroa Dourada', icone: 'coroa', nivel: 18, membros: 20, maxMembros: 20, lider: 'GoldRoger', desc: 'Tripulação veterana da Grand Line.' },
  { id: 'ex_drag', tag: 'DRAKE', nome: 'Dragões do Mar', icone: 'dragao', nivel: 9, membros: 8, maxMembros: 20, lider: 'SaboRev', desc: 'Ajudamos iniciantes nas primeiras ilhas.' },
];

function iconeGuildaDef(id) {
  return ICONES_GUILDA.find((ic) => ic.id === id)
    ?? ICONES_GUILDA.find((ic) => ic.simbolo === id)
    ?? ICONES_GUILDA[0];
}

function iconeGuildaHtml(iconeId, tamanho = 'md') {
  const def = iconeGuildaDef(iconeId);
  const corpo = def.img
    ? `<img src="${esc(def.img)}" alt="${esc(def.nome)}">`
    : `<span aria-hidden="true">${def.simbolo}</span>`;
  return `<div class="gld-emblema ${tamanho}" style="--gld-cor:${def.cor}" title="${esc(def.nome)}">${corpo}</div>`;
}

function limparTagGuilda(texto) {
  return String(texto ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
}

const CARTAS = [
  {
    id: 'boas_vindas',
    de: 'Black Market',
    assunto: 'Bem-vindo à Grand Line!',
    texto: 'Capitão, aqui está um presente para começar a viagem. Derrote a Alvida para ganhar as gemas das suas primeiras invocações na Taverna.',
    premio: { berries: 500 },
  },
  {
    id: 'dica_vagas',
    de: 'Marinheiro veterano',
    assunto: 'Vagas da tripulação',
    texto: 'Derrote a Alvida para liberar o 2º lugar da tripulação e o Buggy para o 3º. A Alvida ainda paga 100 gemas!',
  },
  {
    id: 'dica_fragmentos',
    de: 'Cartógrafo',
    assunto: 'Cartaz do chefe da ilha',
    texto: 'Cada mob de uma ilha tem 3% de chance de soltar uma peça do cartaz do chefe dela (inclusive offline). Clique no aviso na tela ou no Mapa da Ilha para encaixar tudo de uma vez; completo uma única vez, o chefe fica liberado permanentemente!',
  },
];

function social(estado) {
  estado.social ??= {};
  const s = estado.social;
  s.codigo ??= Math.random().toString(36).slice(2, 8).toUpperCase();
  s.amigos ??= [];
  s.ignorados ??= [];
  s.apagadas ??= [];
  s.correio ??= [];
  s.pedidosGuilda ??= [];
  if (s.guilda) {
    if (!s.guilda.tag) {
      const autoTag = limparTagGuilda(s.guilda.nome).slice(0, 5);
      s.guilda.tag = autoTag.length >= 2 ? autoTag : 'GLD';
    }
    if (!s.guilda.icone) {
      s.guilda.icone = iconeGuildaDef(s.guilda.brasao).id;
    }
  }
  for (const c of CARTAS) {
    if (!s.apagadas.includes(c.id) && !s.correio.some((m) => m.id === c.id)) {
      s.correio.unshift({ id: c.id, em: Date.now(), lida: false, resgatada: !c.premio });
    }
  }
  return s;
}

export function cartasNaoLidas(estado) {
  return social(estado).correio.filter((m) => !m.lida || !m.resgatada).length;
}

const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

function resolverCarta(m) {
  const base = CARTAS.find((x) => x.id === m?.id);
  if (base) return base;
  if (m?.assunto) return { id: m.id, de: m.de ?? 'News Coo', assunto: m.assunto, texto: m.texto ?? '', premio: m.premio };
  return null;
}

function formatarDataCarta(ts) {
  if (!ts) return 'Agora';
  const d = new Date(ts);
  const agora = new Date();
  if (d.toDateString() === agora.toDateString()) {
    return `Hoje, ${d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;
  }
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
    + `, ${d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;
}

function svgEnvelope(aberta) {
  return aberta
    ? `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M21.2 8.4c.5.38.8.97.8 1.6v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V10a2 2 0 0 1 .8-1.6l8-6a2 2 0 0 1 2.4 0l8 6Z"/>
        <path d="m22 10-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 10"/>
      </svg>`
    : `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <rect width="20" height="16" x="2" y="4" rx="2"/>
        <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>
      </svg>`;
}

function svgMoedaBerry() {
  return '<img class="berry-ico berry-mail" src="assets/ui/berry.png" alt="Berries">';
}

function svgRefresh() {
  return `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M21 12a9 9 0 1 1-2.64-6.36"/>
    <path d="M21 3v6h-6"/>
  </svg>`;
}

function svgChat() {
  return `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
  </svg>`;
}

function svgIgnorar() {
  return `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="9"/>
    <path d="m5.6 5.6 12.8 12.8"/>
  </svg>`;
}

function janelaGuilda() {
  let raiz = document.getElementById('modalGuilda');
  if (raiz) return raiz;
  raiz = document.createElement('div');
  raiz.className = 'modal social-modal';
  raiz.id = 'modalGuilda';
  raiz.hidden = true;
  raiz.innerHTML = `
    <section class="janela modal-janela gld-janela" role="dialog" aria-modal="true" aria-labelledby="gldTitulo">
      <header class="janela-titulo gld-cabecalho">
        <span id="gldTitulo">Guilda</span>
        <div class="gld-cab-pills" id="gldStatusPills"></div>
        <button type="button" class="fechar" data-fechar aria-label="Fechar">×</button>
      </header>
      <div class="gld-toast" id="guildaToast" role="status" aria-live="polite" hidden></div>
      <div class="gld-corpo" id="guildaCorpo"></div>
    </section>`;
  document.body.append(raiz);
  return raiz;
}

function janelaCorreio() {
  let raiz = document.getElementById('modalCorreio');
  if (raiz) return raiz;
  raiz = document.createElement('div');
  raiz.className = 'modal social-modal';
  raiz.id = 'modalCorreio';
  raiz.hidden = true;
  raiz.innerHTML = `
    <section class="janela modal-janela mail-janela" role="dialog" aria-modal="true" aria-labelledby="mailTitulo">
      <header class="janela-titulo mail-cabecalho">
        <span id="mailTitulo">Correio</span>
        <span class="mail-resumo-pill" id="mailResumoPill"></span>
        <button type="button" class="fechar" data-fechar aria-label="Fechar">×</button>
      </header>
      <div class="mail-toast" id="mailToast" role="status" aria-live="polite" hidden></div>
      <div class="mail-corpo" id="mailCorpo"></div>
    </section>`;
  document.body.append(raiz);
  return raiz;
}

function janelaAmigos() {
  let raiz = document.getElementById('modalAmigos');
  if (raiz) return raiz;
  raiz = document.createElement('div');
  raiz.className = 'modal social-modal';
  raiz.id = 'modalAmigos';
  raiz.hidden = true;
  raiz.innerHTML = `
    <section class="janela modal-janela amg-janela" role="dialog" aria-modal="true" aria-labelledby="amgTitulo">
      <header class="janela-titulo amg-cabecalho">
        <span id="amgTitulo">Amigos</span>
        <span class="amg-codigo-pill" id="amgCodigoPill"></span>
        <button type="button" class="fechar" data-fechar aria-label="Fechar">×</button>
      </header>
      <div class="amg-toast" id="amigosToast" role="status" aria-live="polite" hidden></div>
      <div class="amg-corpo" id="amigosCorpo"></div>
    </section>`;
  document.body.append(raiz);
  return raiz;
}

export function criarSocial(acoes) {
  const telas = {
    guilda: { raiz: janelaGuilda(), corpo: '#guildaCorpo', desenhar: desenharGuilda },
    amigos: { raiz: janelaAmigos(), corpo: '#amigosCorpo', desenhar: desenharAmigos },
    correio: { raiz: janelaCorreio(), corpo: '#mailCorpo', desenhar: desenharCorreio },
  };

  let estado = null;
  let cartaAberta = null;
  let abaAmigos = 'amigos';
  let filtroDirGuilda = 'vaga';
  let buscaGuilda = '';
  let iconeEscolhido = ICONES_GUILDA[0].id;
  let rascunhoNomeGuilda = '';
  let rascunhoTagGuilda = '';
  let erroFundarGuilda = '';
  let confirmSairGuilda = false;
  let confirmApagarLidas = false;
  let confirmRemoverCodigo = null;
  let confirmTimer = null;
  let mailToastTimer = null;
  let amgToastTimer = null;
  let gldToastTimer = null;
  let focoAnterior = null;

  function mostrarToast(el, tipo, texto, refTimer) {
    if (!el || !texto) return;
    const base = el.id === 'mailToast' ? 'mail-toast' : el.id === 'guildaToast' ? 'gld-toast' : 'amg-toast';
    el.className = `${base} ${tipo}`;
    el.textContent = texto;
    el.hidden = false;
    clearTimeout(refTimer());
    const id = setTimeout(() => {
      if (el) el.hidden = true;
    }, 3200);
    refTimer(id);
  }

  function toastCorreio(texto, tipo = 'bom') {
    mostrarToast(document.getElementById('mailToast'), tipo, texto, (v) => {
      if (v !== undefined) mailToastTimer = v;
      return mailToastTimer;
    });
  }

  function toastAmigos(texto, tipo = 'bom') {
    mostrarToast(document.getElementById('amigosToast'), tipo, texto, (v) => {
      if (v !== undefined) amgToastTimer = v;
      return amgToastTimer;
    });
  }

  function toastGuilda(texto, tipo = 'bom') {
    mostrarToast(document.getElementById('guildaToast'), tipo, texto, (v) => {
      if (v !== undefined) gldToastTimer = v;
      return gldToastTimer;
    });
  }

  function limparConfirmacoes() {
    confirmApagarLidas = false;
    confirmRemoverCodigo = null;
    confirmSairGuilda = false;
    clearTimeout(confirmTimer);
  }

  function agendarResetConfirmacao(nome) {
    clearTimeout(confirmTimer);
    confirmTimer = setTimeout(() => {
      confirmApagarLidas = false;
      confirmRemoverCodigo = null;
      confirmSairGuilda = false;
      if (estado && !telas[nome].raiz.hidden) redesenhar(nome);
    }, 4000);
  }

  for (const [nome, t] of Object.entries(telas)) {
    t.raiz.addEventListener('click', (e) => {
      if (e.target === t.raiz || e.target.closest('[data-fechar]')) {
        fechar(nome);
        return;
      }
      const b = e.target.closest('button');
      if (b && !b.disabled && b.type !== 'submit') acao(nome, b);
    });
  }

  telas.amigos.raiz.addEventListener('submit', (e) => {
    const form = e.target.closest('form');
    if (!form) return;
    e.preventDefault();
    if (!estado) return;
    const s = social(estado);
    const input = form.querySelector('#amgCampoInput');
    const texto = input?.value.trim() ?? '';
    if (!texto) {
      toastAmigos('Digite o nome ou código do capitão.', 'ruim');
      input?.focus();
      return;
    }
    const chave = texto.toUpperCase();
    if (chave === s.codigo) {
      toastAmigos('Esse é o seu próprio código de capitão.', 'ruim');
      return;
    }
    const jaExiste = (lista) => lista.some((a) =>
      a.codigo.toUpperCase() === chave || a.apelido.toLowerCase() === texto.toLowerCase());
    const ehCodigo = /^[A-Z0-9]{5,8}$/.test(chave) && /\d/.test(chave);
    const entrada = {
      codigo: chave,
      apelido: ehCodigo ? `Capitão ${chave}` : texto.slice(0, 20),
      desde: Date.now(),
    };

    if (form.dataset.formIgnorar) {
      if (jaExiste(s.ignorados)) {
        toastAmigos('Esse capitão já está nos ignorados.', 'ruim');
        return;
      }
      s.amigos = s.amigos.filter((a) => a.codigo.toUpperCase() !== chave && a.apelido.toLowerCase() !== texto.toLowerCase());
      s.ignorados.push(entrada);
      toastAmigos(`${entrada.apelido} adicionado aos ignorados.`, 'destaque');
    } else {
      if (jaExiste(s.ignorados)) {
        toastAmigos('Desbloqueie este capitão em Ignorados antes de adicionar.', 'ruim');
        return;
      }
      if (jaExiste(s.amigos)) {
        toastAmigos('Esse capitão já está na sua lista de amigos.', 'ruim');
        return;
      }
      s.amigos.push(entrada);
      toastAmigos(`${entrada.apelido} adicionado à lista de amigos!`, 'bom');
    }
    if (input) input.value = '';
    acoes.mudou?.();
    redesenhar('amigos');
  });

  telas.guilda.raiz.addEventListener('input', (e) => {
    if (!estado) return;
    const alvo = e.target;
    if (alvo.id === 'gldBuscaInput') {
      buscaGuilda = alvo.value;
      const ul = telas.guilda.raiz.querySelector('.gld-dir-lista');
      if (ul) ul.innerHTML = itensDiretorioGuilda(social(estado));
    } else if (alvo.id === 'gldNomeInput') {
      rascunhoNomeGuilda = alvo.value.slice(0, 20);
      erroFundarGuilda = '';
      const contEl = telas.guilda.raiz.querySelector('#gldNomeCont');
      if (contEl) contEl.textContent = `${rascunhoNomeGuilda.trim().length}/20`;
      const errEl = telas.guilda.raiz.querySelector('#gldErroFundar');
      if (errEl) errEl.hidden = true;
    } else if (alvo.id === 'gldTagInput') {
      const limpa = limparTagGuilda(alvo.value);
      if (alvo.value !== limpa) alvo.value = limpa;
      rascunhoTagGuilda = limpa;
      erroFundarGuilda = '';
      const contEl = telas.guilda.raiz.querySelector('#gldTagCont');
      if (contEl) contEl.textContent = `${limpa.length}/5`;
      const errEl = telas.guilda.raiz.querySelector('#gldErroFundar');
      if (errEl) errEl.hidden = true;
    } else if (alvo.id === 'gldEditTagInput') {
      const limpa = limparTagGuilda(alvo.value);
      if (alvo.value !== limpa) alvo.value = limpa;
      const contEl = telas.guilda.raiz.querySelector('#gldEditTagCont');
      if (contEl) contEl.textContent = `${limpa.length}/5`;
    }
  });

  telas.guilda.raiz.addEventListener('submit', (e) => {
    const form = e.target.closest('form');
    if (!form) return;
    e.preventDefault();
    if (!estado) return;
    const s = social(estado);

    if (form.dataset.formFundarGuilda) {
      const nome = (form.querySelector('#gldNomeInput')?.value ?? '').trim().slice(0, 20);
      const tag = limparTagGuilda(form.querySelector('#gldTagInput')?.value ?? '');
      rascunhoNomeGuilda = nome;
      rascunhoTagGuilda = tag;
      if (nome.length < 3) {
        erroFundarGuilda = 'Informe um nome com 3 a 20 caracteres.';
        redesenhar('guilda');
        telas.guilda.raiz.querySelector('#gldNomeInput')?.focus();
        return;
      }
      if (tag.length < 2) {
        erroFundarGuilda = 'Informe uma tag com 2 a 5 letras/números.';
        redesenhar('guilda');
        telas.guilda.raiz.querySelector('#gldTagInput')?.focus();
        return;
      }
      erroFundarGuilda = '';
      s.guilda = {
        nome,
        tag,
        icone: iconeEscolhido,
        criada: Date.now(),
        nivel: 1,
        xp: 0,
        aviso: '',
      };
      rascunhoNomeGuilda = '';
      rascunhoTagGuilda = '';
      acoes.mudou?.();
      toastGuilda(`Guilda [${tag}] ${nome} fundada com sucesso!`, 'bom');
      redesenhar('guilda');
    } else if (form.dataset.formMural && s.guilda) {
      s.guilda.aviso = (form.querySelector('[data-aviso]')?.value ?? '').slice(0, 200);
      acoes.mudou?.();
      toastGuilda('Mural da guilda atualizado!', 'bom');
      redesenhar('guilda');
    } else if (form.dataset.formTag && s.guilda) {
      const novaTag = limparTagGuilda(form.querySelector('#gldEditTagInput')?.value ?? '');
      if (novaTag.length < 2) {
        toastGuilda('A tag precisa de 2 a 5 letras/números.', 'ruim');
        form.querySelector('#gldEditTagInput')?.focus();
        return;
      }
      s.guilda.tag = novaTag;
      acoes.mudou?.();
      toastGuilda(`Tag alterada para [${novaTag}]!`, 'bom');
      redesenhar('guilda');
    }
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') Object.keys(telas).forEach(fechar);
  });

  function abrir(nome, est) {
    estado = est;
    Object.keys(telas).forEach((n) => n !== nome && fechar(n));
    limparConfirmacoes();
    const s = social(estado);
    if (nome === 'correio') {
      const mToast = document.getElementById('mailToast');
      if (mToast) mToast.hidden = true;
      if (!s.correio.some((m) => m.id === cartaAberta)) {
        const alvo = s.correio.find((m) => !m.resgatada) ?? s.correio.find((m) => !m.lida) ?? s.correio[0];
        cartaAberta = alvo?.id ?? null;
      }
      const aberta = s.correio.find((m) => m.id === cartaAberta);
      if (aberta && !aberta.lida) {
        aberta.lida = true;
        acoes.mudou?.();
      }
    } else if (nome === 'amigos') {
      const aToast = document.getElementById('amigosToast');
      if (aToast) aToast.hidden = true;
    } else if (nome === 'guilda') {
      const gToast = document.getElementById('guildaToast');
      if (gToast) gToast.hidden = true;
      erroFundarGuilda = '';
    }
    focoAnterior = document.activeElement;
    telas[nome].raiz.hidden = false;
    redesenhar(nome);
    telas[nome].raiz.querySelector('[data-fechar]')?.focus?.();
  }

  function fechar(nome) {
    const raiz = telas[nome].raiz;
    if (raiz.hidden) return;
    raiz.hidden = true;
    limparConfirmacoes();
    if (nome === 'correio') {
      clearTimeout(mailToastTimer);
      const t = document.getElementById('mailToast');
      if (t) t.hidden = true;
    } else if (nome === 'amigos') {
      clearTimeout(amgToastTimer);
      const t = document.getElementById('amigosToast');
      if (t) t.hidden = true;
    } else if (nome === 'guilda') {
      clearTimeout(gldToastTimer);
      const t = document.getElementById('guildaToast');
      if (t) t.hidden = true;
    }
    focoAnterior?.focus?.();
  }

  function alternar(nome, est) {
    telas[nome].raiz.hidden ? abrir(nome, est) : fechar(nome);
  }

  function redesenhar(nome) {
    if (!estado) return;
    const t = telas[nome];
    const cont = t.raiz.querySelector(t.corpo);
    if (!cont) return;
    const listaMailScroll = cont.querySelector('.mail-lista')?.scrollTop ?? 0;
    const listaAmgScroll = cont.querySelector('.amg-lista')?.scrollTop ?? 0;
    const listaGldScroll = cont.querySelector('.gld-dir-lista')?.scrollTop ?? 0;

    cont.innerHTML = t.desenhar(social(estado));

    const mailL = cont.querySelector('.mail-lista');
    const amgL = cont.querySelector('.amg-lista');
    const gldL = cont.querySelector('.gld-dir-lista');
    if (mailL) mailL.scrollTop = listaMailScroll;
    if (amgL) amgL.scrollTop = listaAmgScroll;
    if (gldL) gldL.scrollTop = listaGldScroll;
  }

  function salvarRascunhoGuilda() {
    const nomeEl = telas.guilda.raiz.querySelector('#gldNomeInput');
    const tagEl = telas.guilda.raiz.querySelector('#gldTagInput');
    if (nomeEl) rascunhoNomeGuilda = nomeEl.value.slice(0, 20);
    if (tagEl) rascunhoTagGuilda = limparTagGuilda(tagEl.value);
  }

  function acao(nome, b) {
    const s = social(estado);
    const ds = b.dataset;
    if (ds.gldFiltro) {
      salvarRascunhoGuilda();
      filtroDirGuilda = ds.gldFiltro;
    } else if (ds.gldIcone) {
      salvarRascunhoGuilda();
      iconeEscolhido = ds.gldIcone;
    } else if (ds.gldMudarIcone && s.guilda) {
      s.guilda.icone = ds.gldMudarIcone;
      toastGuilda(`Ícone alterado para ${iconeGuildaDef(ds.gldMudarIcone).nome}!`, 'bom');
    } else if (ds.gldPedir) {
      salvarRascunhoGuilda();
      if (!s.pedidosGuilda.includes(ds.gldPedir)) {
        s.pedidosGuilda.push(ds.gldPedir);
        const ex = GUILDAS_EXEMPLO.find((g) => g.id === ds.gldPedir);
        toastGuilda(`Pedido enviado para [${ex?.tag ?? ''}] ${ex?.nome ?? 'a guilda'}!`, 'destaque');
      }
    } else if (ds.sairGuilda && s.guilda) {
      if (confirmSairGuilda) {
        const exNome = s.guilda.nome;
        s.guilda = null;
        limparConfirmacoes();
        toastGuilda(`Você saiu da guilda ${exNome}.`, 'ruim');
      } else {
        confirmSairGuilda = true;
        agendarResetConfirmacao('guilda');
        redesenhar('guilda');
        return;
      }
    } else if (ds.amgAba) {
      abaAmigos = ds.amgAba;
      limparConfirmacoes();
    } else if (ds.atualizarAmigos) {
      limparConfirmacoes();
      toastAmigos('Lista de amigos atualizada.', 'destaque');
      redesenhar(nome);
      return;
    } else if (ds.msgAmigo) {
      const amigo = s.amigos.find((a) => a.codigo === ds.msgAmigo);
      if (amigo) {
        const inputChat = document.getElementById('inputChat');
        if (inputChat) {
          fechar('amigos');
          inputChat.value = `@${amigo.apelido} `;
          inputChat.focus();
          return;
        }
        toastAmigos(`Sussurro para ${amigo.apelido} fica disponível no chat.`, 'destaque');
      }
      return;
    } else if (ds.ignorarAmigo) {
      const amigo = s.amigos.find((a) => a.codigo === ds.ignorarAmigo);
      if (amigo) {
        s.amigos = s.amigos.filter((a) => a.codigo !== ds.ignorarAmigo);
        if (!s.ignorados.some((x) => x.codigo === amigo.codigo)) s.ignorados.push(amigo);
        limparConfirmacoes();
        toastAmigos(`${amigo.apelido} movido para Ignorados.`, 'destaque');
      }
    } else if (ds.desbloquearIgnorado) {
      const ig = s.ignorados.find((a) => a.codigo === ds.desbloquearIgnorado);
      s.ignorados = s.ignorados.filter((a) => a.codigo !== ds.desbloquearIgnorado);
      limparConfirmacoes();
      if (ig) toastAmigos(`${ig.apelido} removido dos ignorados.`, 'bom');
    } else if (ds.removerAmigo) {
      const cod = ds.removerAmigo;
      if (confirmRemoverCodigo === cod) {
        const amigo = s.amigos.find((a) => a.codigo === cod);
        s.amigos = s.amigos.filter((a) => a.codigo !== cod);
        limparConfirmacoes();
        toastAmigos(`${amigo?.apelido ?? 'Amigo'} removido da lista.`, 'ruim');
      } else {
        confirmRemoverCodigo = cod;
        agendarResetConfirmacao('amigos');
        redesenhar('amigos');
        return;
      }
    } else if (ds.copiar) {
      navigator.clipboard?.writeText(s.codigo).catch(() => {});
      if (nome === 'amigos') toastAmigos(`Código ${s.codigo} copiado!`, 'bom');
      else acoes.registrar?.(`Código ${s.codigo} copiado.`);
      return;
    } else if (ds.carta) {
      cartaAberta = ds.carta;
      confirmApagarLidas = false;
      const m = s.correio.find((x) => x.id === cartaAberta);
      if (m) m.lida = true;
    } else if (ds.resgatar) {
      const m = s.correio.find((x) => x.id === ds.resgatar);
      const c = m && resolverCarta(m);
      if (m && c?.premio && !m.resgatada) {
        m.resgatada = true;
        m.lida = true;
        acoes.premio?.(c.premio);
        const partes = [];
        if (c.premio.cristais) partes.push(`+${num(c.premio.cristais)} cristais`);
        if (c.premio.berries) partes.push(`+฿ ${num(c.premio.berries)}`);
        if (c.premio.moedasColiseu) partes.push(`+${num(c.premio.moedasColiseu)} moedas do Coliseu`);
        toastCorreio(`Anexos coletados: ${partes.join(' · ')}!`, 'bom');
      }
    } else if (ds.resgatarTudo) {
      let totC = 0;
      let totB = 0;
      let totM = 0;
      let qtd = 0;
      for (const m of s.correio) {
        const c = resolverCarta(m);
        if (!c) continue;
        m.lida = true;
        if (c.premio && !m.resgatada) {
          m.resgatada = true;
          acoes.premio?.(c.premio);
          totC += c.premio.cristais ?? 0;
          totB += c.premio.berries ?? 0;
          totM += c.premio.moedasColiseu ?? 0;
          qtd++;
        }
      }
      if (qtd > 0) {
        const partes = [];
        if (totC) partes.push(`+${num(totC)} ${totC > 1 ? 'gemas' : 'gema'}`);
        if (totB) partes.push(`+฿ ${num(totB)}`);
        if (totM) partes.push(`+${num(totM)} moedas do Coliseu`);
        toastCorreio(`${qtd} anexo(s) coletado(s): ${partes.join(' · ')}!`, 'bom');
      } else {
        toastCorreio('Todas as cartas foram marcadas como lidas.', 'destaque');
      }
    } else if (ds.apagarCarta) {
      const idx = s.correio.findIndex((x) => x.id === ds.apagarCarta);
      const m = idx >= 0 ? s.correio[idx] : null;
      if (m && m.resgatada) {
        s.correio.splice(idx, 1);
        if (!s.apagadas.includes(m.id)) s.apagadas.push(m.id);
        cartaAberta = s.correio[Math.min(idx, s.correio.length - 1)]?.id ?? null;
        const proxM = s.correio.find((x) => x.id === cartaAberta);
        if (proxM) proxM.lida = true;
        confirmApagarLidas = false;
        toastCorreio('Carta excluída.', 'ruim');
      }
    } else if (ds.apagarLidas) {
      const elegiveis = s.correio.filter((m) => m.lida && m.resgatada);
      if (!elegiveis.length) return;
      if (!confirmApagarLidas) {
        confirmApagarLidas = true;
        agendarResetConfirmacao('correio');
        redesenhar('correio');
        return;
      }
      const removidas = elegiveis.map((m) => m.id);
      s.correio = s.correio.filter((m) => !(m.lida && m.resgatada));
      s.apagadas = [...new Set([...s.apagadas, ...removidas])];
      if (!s.correio.some((m) => m.id === cartaAberta)) {
        cartaAberta = s.correio[0]?.id ?? null;
      }
      limparConfirmacoes();
      toastCorreio(`${removidas.length} carta(s) lida(s) excluída(s).`, 'ruim');
    } else {
      return;
    }

    acoes.mudou?.();
    redesenhar(nome);
  }

  function itensDiretorioGuilda(s) {
    const q = buscaGuilda.trim().toLowerCase();
    const filtradas = GUILDAS_EXEMPLO.filter((g) => {
      if (filtroDirGuilda === 'vaga' && g.membros >= g.maxMembros) return false;
      if (q && !g.nome.toLowerCase().includes(q) && !g.tag.toLowerCase().includes(q)) return false;
      return true;
    });
    if (!filtradas.length) {
      return '<li class="gld-vazio">Nenhuma guilda encontrada neste filtro.</li>';
    }
    return filtradas.map((g) => {
      const cheio = g.membros >= g.maxMembros;
      const enviado = s.pedidosGuilda.includes(g.id);
      return `
        <li class="gld-dir-row">
          <div class="gld-dir-ident">
            ${iconeGuildaHtml(g.icone, 'sm')}
            <div class="gld-dir-txt">
              <div class="gld-dir-nome">
                <span class="gld-tag-pill">${esc(g.tag)}</span>
                <b>${esc(g.nome)}</b>
              </div>
              <small>Líder: ${esc(g.lider)} · ${esc(g.desc)}</small>
            </div>
          </div>
          <div class="gld-cel-meta">
            <b>${g.membros}/${g.maxMembros}</b>
            <small>Nv ${g.nivel}</small>
          </div>
          ${enviado
            ? '<button type="button" class="gld-btn-verde enviado" disabled>Pedido ✓</button>'
            : `<button type="button" class="gld-btn-verde" data-gld-pedir="${g.id}" ${cheio ? 'disabled' : ''}>${cheio ? 'Lotada' : 'Pedir Entrada'}</button>`}
        </li>`;
    }).join('');
  }

  function desenharGuilda(s) {
    const pillsEl = document.getElementById('gldStatusPills');
    const contaNv = Math.max(1, ...Object.values(estado.tripulantes ?? {}).filter((t) => t.obtido).map((t) => t.nivel ?? 1));
    if (pillsEl) {
      pillsEl.innerHTML = `
        <span class="gld-status-pill">Conta <b>Nv ${num(contaNv)}</b></span>
        <span class="gld-status-pill"><b>${berriesHtml(estado.berries ?? 0)}</b></span>`;
    }

    if (!s.guilda) {
      const iconesGrade = ICONES_GUILDA.map((ic) => `
        <button type="button" class="gld-icone-btn${iconeEscolhido === ic.id ? ' sel' : ''}" data-gld-icone="${ic.id}" title="${esc(ic.nome)}" aria-label="${esc(ic.nome)}">
          ${iconeGuildaHtml(ic.id, 'sm')}
        </button>`).join('');

      return `
        <div class="gld-banner">
          <div>
            <h3>Você ainda não tem guilda</h3>
            <p>Peça entrada em uma tripulação existente ou funde a sua própria guilda com tag e emblema.</p>
          </div>
        </div>
        <div class="gld-grid">
          <section class="gld-painel">
            <header class="gld-sec-topo">
              <h4>Procurar uma Guilda</h4>
              <div class="gld-filtros">
                <button type="button" class="gld-pill-btn${filtroDirGuilda === 'vaga' ? ' ativo' : ''}" data-gld-filtro="vaga">Com vaga</button>
                <button type="button" class="gld-pill-btn${filtroDirGuilda === 'todas' ? ' ativo' : ''}" data-gld-filtro="todas">Todas</button>
              </div>
            </header>
            <search class="gld-search">
              <label class="visually-hidden" for="gldBuscaInput">Buscar guilda por nome ou tag</label>
              <input id="gldBuscaInput" class="gld-input" type="search" value="${esc(buscaGuilda)}" placeholder="Buscar por nome ou tag..." autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false">
            </search>
            <div class="gld-tabela-cab" aria-hidden="true">
              <span>Guilda</span><span class="gld-cab-c">Vagas / Nv</span><span class="gld-cab-c">Ação</span>
            </div>
            <ul class="gld-dir-lista">${itensDiretorioGuilda(s)}</ul>
          </section>

          <section class="gld-painel">
            <header class="gld-sec-topo">
              <h4>Fundar uma Guilda</h4>
            </header>
            <form class="gld-form" data-form-fundar-guilda="1" novalidate>
              <div class="gld-reqs">
                <div class="gld-req-item"><span>Nível da conta</span><span class="gld-req-ok">✓ Nv ${num(contaNv)}</span></div>
                <div class="gld-req-item"><span>Custo de fundação</span><span class="gld-req-ok">✓ Gratuita</span></div>
              </div>
              <div class="gld-campo">
                <div class="gld-campo-topo">
                  <label for="gldNomeInput">Nome · 3 a 20 caracteres</label>
                  <span id="gldNomeCont">${rascunhoNomeGuilda.trim().length}/20</span>
                </div>
                <input id="gldNomeInput" name="nome" class="gld-input" type="text" maxlength="20" value="${esc(rascunhoNomeGuilda)}" placeholder="Ex.: Piratas do Sol" autocomplete="off" autocorrect="off" spellcheck="false">
              </div>
              <div class="gld-tag-linha">
                <div class="gld-campo gld-tag-col">
                  <div class="gld-campo-topo">
                    <label for="gldTagInput">Tag · até 5 letras</label>
                    <span id="gldTagCont">${rascunhoTagGuilda.length}/5</span>
                  </div>
                  <input id="gldTagInput" name="tag" class="gld-input gld-tag-input" type="text" maxlength="5" value="${esc(rascunhoTagGuilda)}" placeholder="EX: SOL" autocomplete="off" autocorrect="off" autocapitalize="characters" spellcheck="false">
                </div>
                <div class="gld-preview-box">
                  ${iconeGuildaHtml(iconeEscolhido, 'md')}
                  <small>Emblema<br>selecionado</small>
                </div>
              </div>
              <div class="gld-campo">
                <div class="gld-campo-topo">
                  <span>Escolha o ícone</span>
                  <span class="gld-icone-dica">PNGs extras em breve</span>
                </div>
                <div class="gld-icones-grade">${iconesGrade}</div>
              </div>
              <p class="gld-erro" id="gldErroFundar" role="alert"${erroFundarGuilda ? '' : ' hidden'}>${esc(erroFundarGuilda)}</p>
              <button type="submit" class="gld-btn-ouro gld-btn-fundar">🏴‍☠️ Fundar Guilda</button>
              <p class="gld-rodape-nota">A guilda nasce no Nv 1, com 20 vagas e você como Líder.</p>
            </form>
          </section>
        </div>`;
    }

    const g = s.guilda;
    const membros = (estado.party ?? []).map((id, idx) => {
      const t = estado.tripulantes[id];
      const d = TRIPULANTES[id];
      return `
        <li class="gld-membro-li">
          <img class="gld-membro-foto" src="${d?.retrato ?? ''}" alt="">
          <div>
            <b>${esc(d?.curto ?? d?.nome ?? id)}</b>
            <small>${idx === 0 ? 'Líder da Guilda' : 'Tripulante'} · Nv ${num(t?.nivel ?? 1)}</small>
          </div>
        </li>`;
    }).join('');

    const iconesEdicao = ICONES_GUILDA.map((ic) => `
      <button type="button" class="gld-icone-btn${g.icone === ic.id ? ' sel' : ''}" data-gld-mudar-icone="${ic.id}" title="${esc(ic.nome)}" aria-label="${esc(ic.nome)}">
        ${iconeGuildaHtml(ic.id, 'sm')}
      </button>`).join('');

    return `
      <article class="gld-ativa-topo">
        <div class="gld-ativa-ident">
          ${iconeGuildaHtml(g.icone, 'lg')}
          <div>
            <div class="gld-ativa-titulo">
              <span class="gld-tag-pill">${esc(g.tag)}</span>
              <b>${esc(g.nome)}</b>
            </div>
            <small>Nível ${g.nivel} · ${estado.party?.length ?? 1}/20 membros · Fundada em ${new Date(g.criada).toLocaleDateString('pt-BR')}</small>
          </div>
        </div>
        <button type="button" class="gld-btn-perigo${confirmSairGuilda ? ' confirmar' : ''}" data-sair-guilda="1">
          ${confirmSairGuilda ? 'Confirmar saída?' : 'Sair da Guilda'}
        </button>
      </article>
      <div class="gld-ativa-grid">
        <section class="gld-painel">
          <header class="gld-sec-topo"><h4>Mural da Guilda</h4></header>
          <form class="gld-mural-form" data-form-mural="1">
            <label class="visually-hidden" for="gldMuralInput">Recado do mural da guilda</label>
            <textarea id="gldMuralInput" class="gld-textarea" data-aviso maxlength="200" placeholder="Escreva um recado ou meta para sua guilda...">${esc(g.aviso ?? '')}</textarea>
            <button type="submit" class="gld-btn-ouro">Salvar Mural</button>
          </form>
          <header class="gld-sec-topo" style="margin-top:4px"><h4>Membros Ativos</h4></header>
          <ul class="gld-membros-lista">${membros}</ul>
        </section>
        <section class="gld-painel">
          <header class="gld-sec-topo"><h4>Alterar Tag (até 5 letras)</h4></header>
          <form class="gld-tag-editar" data-form-tag="1" novalidate>
            <label class="visually-hidden" for="gldEditTagInput">Nova tag da guilda</label>
            <input id="gldEditTagInput" class="gld-input gld-tag-input" type="text" maxlength="5" value="${esc(g.tag)}" autocomplete="off" autocorrect="off" autocapitalize="characters" spellcheck="false">
            <span id="gldEditTagCont">${esc(g.tag).length}/5</span>
            <button type="submit" class="gld-btn-ouro">Salvar</button>
          </form>
          <header class="gld-sec-topo" style="margin-top:6px">
            <h4>Ícone da Guilda</h4>
            <small class="gld-icone-dica">Clique para trocar</small>
          </header>
          <div class="gld-icones-grade">${iconesEdicao}</div>
          <p class="gld-rodape-nota" style="margin-top:auto">Membros de outros capitães, doações e chefes de guilda chegam junto com o servidor.</p>
        </section>
      </div>`;
  }

  function desenharAmigos(s) {
    const codigoEl = document.getElementById('amgCodigoPill');
    if (codigoEl) {
      codigoEl.innerHTML = `Seu código: <b>${esc(s.codigo)}</b> <button type="button" class="amg-copiar-btn" data-copiar="1">Copiar</button>`;
    }

    const ehIgnorados = abaAmigos === 'ignorados';
    const listaAtual = ehIgnorados ? s.ignorados : s.amigos;

    const abasHtml = `
      <nav class="amg-abas" aria-label="Abas de Amigos">
        <button type="button" class="amg-aba${!ehIgnorados ? ' ativa' : ''}" data-amg-aba="amigos">Amigos (${s.amigos.length})</button>
        <button type="button" class="amg-aba${ehIgnorados ? ' ativa' : ''}" data-amg-aba="ignorados">Ignorados (${s.ignorados.length})</button>
      </nav>`;

    const formHtml = `
      <form class="amg-form" ${ehIgnorados ? 'data-form-ignorar="1"' : 'data-form-amigo="1"'} novalidate>
        <label class="visually-hidden" for="amgCampoInput">${ehIgnorados ? 'Nome ou código para ignorar' : 'Nome ou código do jogador'}</label>
        <input id="amgCampoInput" name="jogador" class="amg-input" type="text" maxlength="20"
          placeholder="${ehIgnorados ? 'Nome ou código para ignorar...' : 'Nome ou código do jogador...'}"
          autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" enterkeyhint="done">
        <button type="submit" class="amg-btn-ouro">${ehIgnorados ? 'Ignorar' : 'Pedir Amizade'}</button>
        <button type="button" class="amg-btn-ico" data-atualizar-amigos="1" title="Atualizar lista" aria-label="Atualizar lista">${svgRefresh()}</button>
      </form>`;

    const itensHtml = listaAtual.length
      ? listaAtual.map((a) => {
        const inicial = esc((a.apelido || a.codigo || '?').trim().charAt(0).toUpperCase());
        const online = !ehIgnorados && Boolean(a.online);
        if (ehIgnorados) {
          return `
            <li class="amg-card">
              <div class="amg-avatar" aria-hidden="true">${inicial}<span class="amg-status-dot"></span></div>
              <div class="amg-info">
                <b>${esc(a.apelido)}</b>
                <small>Ignorado · Código ${esc(a.codigo)}</small>
              </div>
              <div class="amg-acoes">
                <button type="button" class="amg-btn-mad" data-desbloquear-ignorado="${esc(a.codigo)}">Desbloquear</button>
              </div>
            </li>`;
        }
        const confirmando = confirmRemoverCodigo === a.codigo;
        return `
          <li class="amg-card">
            <div class="amg-avatar" aria-hidden="true">${inicial}<span class="amg-status-dot${online ? ' online' : ''}"></span></div>
            <div class="amg-info">
              <b>${esc(a.apelido)}</b>
              <small>${online ? 'online' : 'offline'} · Código ${esc(a.codigo)}</small>
            </div>
            <div class="amg-acoes">
              <button type="button" class="amg-act-btn" data-msg-amigo="${esc(a.codigo)}" title="Mencionar no chat" aria-label="Enviar mensagem para ${esc(a.apelido)}">${svgChat()}</button>
              <button type="button" class="amg-act-btn" data-ignorar-amigo="${esc(a.codigo)}" title="Ignorar capitão" aria-label="Ignorar ${esc(a.apelido)}">${svgIgnorar()}</button>
              <button type="button" class="amg-act-btn perigo${confirmando ? ' confirmar' : ''}" data-remover-amigo="${esc(a.codigo)}" title="${confirmando ? 'Clique novamente para remover' : 'Remover amigo'}" aria-label="Remover ${esc(a.apelido)}">${confirmando ? 'Confirmar' : '×'}</button>
            </div>
          </li>`;
      }).join('')
      : `<li class="amg-vazio">
          <b>${ehIgnorados ? 'Nenhum capitão ignorado' : 'Nenhum amigo na lista ainda'}</b>
          <small>${ehIgnorados ? 'Capitães ignorados aparecerão aqui.' : 'Use o campo acima para adicionar pelo nome ou código de capitão.'}</small>
        </li>`;

    return `
      ${abasHtml}
      <p class="amg-dica">${ehIgnorados
        ? 'Capitães ignorados ficam bloqueados nesta lista até você desbloquear.'
        : 'Adicione outros capitães pelo nome ou código de amigo para enviar recados no chat.'}</p>
      ${formHtml}
      <div class="amg-sec-topo">
        <span>${ehIgnorados ? 'IGNORADOS' : 'AMIGOS'}</span>
        <span class="amg-qtd-pill">${listaAtual.length}</span>
        <span class="amg-linha" aria-hidden="true"></span>
      </div>
      <ul class="amg-lista">${itensHtml}</ul>
      <p class="amg-nota">Status online em tempo real e visitas chegam junto com o servidor.</p>`;
  }

  function desenharCorreio(s) {
    const resumoEl = document.getElementById('mailResumoPill');
    const pendentes = s.correio.filter((m) => !m.lida || !m.resgatada).length;
    const comPremio = s.correio.some((m) => !m.resgatada && resolverCarta(m)?.premio);
    const lidasElegiveis = s.correio.filter((m) => m.lida && m.resgatada).length;

    if (resumoEl) {
      resumoEl.innerHTML = `Cartas: <b>${s.correio.length}</b> · Pendentes: <b>${pendentes}</b>`;
    }

    const listaHtml = s.correio.map((m) => {
      const c = resolverCarta(m);
      if (!c) return '';
      const sel = cartaAberta === m.id;
      const pendentePremio = Boolean(c.premio && !m.resgatada);
      const pip = (!m.lida || pendentePremio)
        ? `<span class="mail-pip${pendentePremio ? ' premio' : ''}" title="${pendentePremio ? 'Anexo para coletar' : 'Não lida'}"></span>`
        : '';
      return `
        <button type="button" class="mail-card${m.lida ? ' lida' : ''}${sel ? ' sel' : ''}" data-carta="${esc(m.id)}">
          <span class="mail-env-ico">${svgEnvelope(m.lida)}</span>
          <span class="mail-card-txt">
            <b>${esc(c.assunto)}</b>
            <small>${esc(c.de)}</small>
          </span>
          ${pip}
        </button>`;
    }).join('') || '<div class="mail-vazio">Caixa de correio vazia.</div>';

    const m = s.correio.find((x) => x.id === cartaAberta);
    const c = m && resolverCarta(m);

    let leituraHtml = '';
    if (m && c) {
      const temAnexo = Boolean(c.premio && (c.premio.cristais || c.premio.berries || c.premio.moedasColiseu));
      const statusHtml = temAnexo
        ? (m.resgatada
          ? '<span class="mail-status coletado">Coletado</span>'
          : '<span class="mail-status pendente">Anexo pendente</span>')
        : '<span class="mail-status lida">Informativo</span>';

      let anexosHtml = '';
      if (temAnexo) {
        const slots = [];
        if (c.premio.cristais) {
          slots.push(`
            <div class="mail-anexo-slot${m.resgatada ? ' coletado' : ''}" title="${num(c.premio.cristais)} Cristais">
              <img src="assets/ui/gema.png" alt="Cristais">
              <span class="mail-anexo-qtd">${num(c.premio.cristais)}</span>
              ${m.resgatada ? '<span class="mail-anexo-ok" aria-label="Coletado">✓</span>' : ''}
            </div>`);
        }
        if (c.premio.berries) {
          slots.push(`
            <div class="mail-anexo-slot${m.resgatada ? ' coletado' : ''}" title="${num(c.premio.berries)} Berries">
              ${svgMoedaBerry()}
              <span class="mail-anexo-qtd">${num(c.premio.berries)}</span>
              ${m.resgatada ? '<span class="mail-anexo-ok" aria-label="Coletado">✓</span>' : ''}
            </div>`);
        }
        if (c.premio.moedasColiseu) {
          slots.push(`
            <div class="mail-anexo-slot${m.resgatada ? ' coletado' : ''}" title="${num(c.premio.moedasColiseu)} Moedas do Coliseu">
              <span class="mail-anexo-emoji" aria-hidden="true">🏟️</span>
              <span class="mail-anexo-qtd">${num(c.premio.moedasColiseu)}</span>
              ${m.resgatada ? '<span class="mail-anexo-ok" aria-label="Coletado">✓</span>' : ''}
            </div>`);
        }
        anexosHtml = `
          <hr class="mail-divisor">
          <div class="mail-anexos">
            <span class="mail-kicker">Anexos</span>
            <div class="mail-anexos-grade">${slots.join('')}</div>
          </div>`;
      }

      const botaoColetar = temAnexo
        ? (m.resgatada
          ? '<button type="button" class="mail-btn-coletado" disabled>✓ Coletado</button>'
          : `<button type="button" class="mail-btn-ouro" data-resgatar="${esc(m.id)}">🎁 Coletar</button>`)
        : '';

      leituraHtml = `
        <article class="mail-leitura">
          <header class="mail-meta">
            <span>De: <b>${esc(c.de)}</b> · ${formatarDataCarta(m.em)}</span>
            ${statusHtml}
          </header>
          <h4 class="mail-assunto">${esc(c.assunto)}</h4>
          <div class="mail-texto-wrap">
            <p class="mail-texto">${esc(c.texto)}</p>
            <p class="mail-assinatura">— ${esc(c.de)}</p>
          </div>
          ${anexosHtml}
          <footer class="mail-rodape">
            <button type="button" class="mail-btn-mad${confirmApagarLidas ? ' confirmar' : ''}" data-apagar-lidas="1" ${lidasElegiveis ? '' : 'disabled'}>
              ${confirmApagarLidas ? 'Confirmar exclusão?' : 'Excluir lidas'}
            </button>
            <div class="mail-rodape-dir">
              <button type="button" class="mail-btn-perigo" data-apagar-carta="${esc(m.id)}" ${m.resgatada ? '' : 'disabled title="Colete os anexos antes de excluir"'}>Excluir</button>
              ${botaoColetar}
            </div>
          </footer>
        </article>`;
    } else {
      leituraHtml = `
        <article class="mail-leitura vazia">
          <b>Nenhuma carta selecionada</b>
          <small>Escolha uma carta na lista ao lado ou aguarde novas entregas do News Coo.</small>
        </article>`;
    }

    return `
      <article class="mail-topo">
        <div class="mail-topo-esq">
          <div class="mail-mascote">
            <img src="assets/icones_kit/correio.png" width="44" height="44" alt="">
          </div>
          <div class="mail-topo-txt">
            <h3>News Coo · Correio</h3>
            <p>Entregas oficiais, recompensas e avisos do East Blue · ${s.correio.length} carta(s)</p>
          </div>
        </div>
        <button type="button" class="mail-btn-ouro" data-resgatar-tudo="1" ${(comPremio || pendentes > 0) ? '' : 'disabled'}>
          🎁 Coletar Tudo
        </button>
      </article>
      <div class="mail-grid">
        <aside class="mail-lista" aria-label="Lista de cartas">${listaHtml}</aside>
        ${leituraHtml}
      </div>`;
  }

  return { abrir, fechar, alternar };
}
