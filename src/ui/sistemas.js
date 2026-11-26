import {
  CALENDARIO_LOGIN, PASSE_MENSAL, MISSOES_DIARIAS, MARCOS_DIARIAS,
} from '../dados/sistemas.js';
import { TRIPULANTES } from '../dados/tripulacao.js';
import { ZONAS } from '../dados/mundo.js';
import { num, berries, berriesHtml, BERRY_ICO, duracao, brl } from './formato.js';
import {
  AFK_FRACAO, AFK_TETO_S, loginDisponivelHoje,
  diasRestantesPasse, passeAtivo, passeResgateDisponivelHoje,
  garantirMissoesDiarias, progressoMissaoDiaria, contarMissoesDiariasConcluidas,
  missaoDiariaPronta, contarMissoesDiariasProntas, calcularBerriesFarm10h,
} from '../motor/sistemas.js';
import { estadoRotacaoBanners } from '../motor/gacha.js';
import { formatarDataBr, hojeIsoLocal, formatarRestanteAteFimDoDia } from '../motor/tempo.js';
import { RMT_LIBERADO } from '../dados/config.js';

const GEMA = '<img class="gema" src="assets/ui/gema.png" alt="cristais">';
const BERRY_SVG = '<img class="berry-ico berry-cal" src="assets/ui/berry.png" alt="Berries">';
const BILHETE_SVG = `<svg class="diario-svg-ico diario-bilhete-svg" viewBox="0 0 32 24" aria-hidden="true"><path d="M3 4h26a1.5 1.5 0 0 1 1.5 1.5v3.2a3.3 3.3 0 0 0 0 6.6v3.2A1.5 1.5 0 0 1 29 20H3a1.5 1.5 0 0 1-1.5-1.5v-3.2a3.3 3.3 0 0 0 0-6.6V5.5A1.5 1.5 0 0 1 3 4Z" fill="#f7c95c" stroke="#7c4714" stroke-width="2"/><rect x="6.5" y="6.8" width="19" height="10.4" rx="1.5" fill="#fff7e2" stroke="#b97719" stroke-width="1.1" stroke-dasharray="2.5 1.5"/><circle cx="16" cy="12" r="3" fill="#d97706"/></svg>`;

function iconeRecompensaDiario(item, grande = false) {
  if (!item) return '';
  if (item.tipo === 'cristais') return `<img class="gema${grande ? ' gema-cal' : ''}" src="assets/ui/gema.png" alt="">`;
  if (item.tipo === 'berries') return BERRY_SVG;
  if (item.tipo === 'tiros') return BILHETE_SVG;
  if (item.tipo === 'seletor_ssr') return '<img class="diario-cal-bau" src="assets/equip/bau_loguetown.png" alt="Baú SSR">';
  if (item.tipo === 'materiais') {
    const mapa = {
      cobre: 'assets/equip/28024.png',
      ferro: 'assets/equip/28026.png',
      ouro: 'assets/equip/ouro_lingote.png',
      titanio: 'assets/equip/28030.png',
    };
    const src = mapa[item.item] || 'assets/equip/28024.png';
    return `<img class="diario-mat-ico" src="${src}" alt="${item.item || 'material'}">`;
  }
  return item.icone || '';
}

const CARDS_FIGMA_BOUNTY = {};

const LENDAS_BOUNTY = [
  { pos: 1, nome: 'Gol D. Roger', titulo: 'Rei dos Piratas', bounty: 5564800000, img: 'assets/figma/Gol card.svg' },
  { pos: 2, nome: 'Edward Newgate', titulo: 'Barba Branca · Yonkou', bounty: 5046000000, img: 'assets/retratos/ace.png' },
  { pos: 3, nome: 'Kaido', titulo: 'Cem Feras · A Criatura Mais Forte', bounty: 4611100000, img: 'assets/retratos/zoro.png' },
  { pos: 4, nome: 'Charlotte Linlin', titulo: 'Big Mom · Rainha de Totto Land', bounty: 4388000000, img: 'assets/retratos/bonney.png' },
  { pos: 5, nome: 'Shanks', titulo: 'O Ruivo · Yonkou', bounty: 4048900000, img: 'assets/posters/shanks.webp' },
  { pos: 6, nome: 'Dracule Mihawk', titulo: 'Maior Espadachim do Mundo', bounty: 3590000000, img: 'assets/retratos/mihawk.png' },
  { pos: 7, nome: 'Buggy, o Palhaço Estrela', titulo: 'Líder da Cross Guild · Yonkou', bounty: 3189000000, img: 'assets/posters/buggy.webp' },
  { pos: 8, nome: 'Marshall D. Teach', titulo: 'Barba Negra · Yonkou', bounty: 3996000000, img: 'assets/posters/blackbeard.webp' },
  { pos: 9, nome: 'Monkey D. Luffy', titulo: 'Chapéu de Palha · Yonkou', bounty: 3000000000, img: 'assets/posters/luffy.webp' },
  { pos: 10, nome: 'Trafalgar D. Water Law', titulo: 'Cirurgião da Morte', bounty: 3000000000, img: 'assets/retratos/law.png' },
  { pos: 11, nome: 'Eustass Kid', titulo: 'Capitão da Pior Geração', bounty: 3000000000, img: 'assets/retratos/kid.png' },
  { pos: 12, nome: 'Roronoa Zoro', titulo: 'Caçador de Piratas · Rei do Inferno', bounty: 1111000000, img: 'assets/retratos/zoro.png' },
  { pos: 13, nome: 'Jinbe', titulo: 'Cavaleiro do Mar', bounty: 1100000000, img: 'assets/retratos/jinbe.png' },
  { pos: 14, nome: 'Sanji', titulo: 'Perna Negra', bounty: 1032000000, img: 'assets/figma/test Sanji.svg' },
  { pos: 15, nome: 'Charlotte Katakuri', titulo: 'Comandante Doce', bounty: 1057000000, img: 'assets/retratos/enel.png' },
  { pos: 16, nome: 'Jack a Seca', titulo: 'Grande Astro das Cem Feras', bounty: 1000000000, img: 'assets/retratos/krieg.png' },
  { pos: 17, nome: 'Nico Robin', titulo: 'Criança Demônio', bounty: 930000000, img: 'assets/figma/test robin.svg' },
  { pos: 18, nome: 'Usopp', titulo: 'God Usopp · O Atirador', bounty: 500000000, img: 'assets/retratos/usopp.png' },
  { pos: 19, nome: 'Franky', titulo: 'Homem de Ferro', bounty: 394000000, img: 'assets/retratos/franky.png' },
  { pos: 20, nome: 'Brook', titulo: 'Soul King', bounty: 383000000, img: 'assets/retratos/brook.png' },
  { pos: 21, nome: 'Nami', titulo: 'Gata Ladra', bounty: 366000000, img: 'assets/figma/namitest.svg' },
  { pos: 22, nome: 'Sir Crocodile', titulo: 'Ex-Shichibukai', bounty: 1965000000, img: 'assets/retratos/coby.png' },
  { pos: 23, nome: 'Donquixote Doflamingo', titulo: 'Carisma Celestial', bounty: 340000000, img: 'assets/retratos/reiju.png' },
  { pos: 24, nome: 'Gecko Moria', titulo: 'Senhor das Sombras', bounty: 320000000, img: 'assets/retratos/killer.png' },
  { pos: 25, nome: 'Bartholomew Kuma', titulo: 'O Tirano', bounty: 296000000, img: 'assets/retratos/franky.png' },
  { pos: 26, nome: 'Boa Hancock', titulo: 'Imperatriz Pirata', bounty: 1659000000, img: 'assets/retratos/vivi.png' },
  { pos: 27, nome: 'Jewelry Bonney', titulo: 'A Grande Devoradora', bounty: 320000000, img: 'assets/retratos/bonney.png' },
  { pos: 28, nome: 'Killer', titulo: 'Massacre Soldier', bounty: 200000000, img: 'assets/retratos/killer.png' },
  { pos: 29, nome: 'Tony Tony Chopper', titulo: 'O Amante do Algodão Doce', bounty: 1000, img: 'assets/figma/chopper.svg' },
];

export function criarBountyModal(acoes) {
  const raiz = document.getElementById('modalBounty');
  const corpo = document.getElementById('bountyCorpo');
  let aberta = false;
  let abaAtiva = 'cartaz';
  let focoAnterior = null;
  let estadoAtual = null;

  raiz?.addEventListener('click', (e) => {
    if (e.target === raiz || e.target.closest('[data-fechar]')) {
      fechar();
      return;
    }
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.bountyAba) {
      abaAtiva = b.dataset.bountyAba;
      renderizar(estadoAtual);
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && aberta) fechar();
  });

  function abrir(estado) {
    aberta = true;
    focoAnterior = document.activeElement;
    raiz.hidden = false;
    renderizar(estado);
    raiz.querySelector('[data-fechar]')?.focus();
  }

  function fechar() {
    aberta = false;
    raiz.hidden = true;
    focoAnterior?.focus?.();
  }

  function renderizar(estado) {
    if (!aberta || !estado) return;
    const b = estado.sistemas?.bounty || { recompensa: 30000000, titulo: 'Novato do East Blue' };
    const capitaoId = estado.party[0] || 'luffy';
    const capitaoDef = TRIPULANTES[capitaoId] || TRIPULANTES.luffy;

    let rankPos = 1;
    for (const lenda of LENDAS_BOUNTY) {
      if (b.recompensa < lenda.bounty) rankPos++;
    }

    let conteudoHtml = '';
    if (abaAtiva === 'cartaz') {
      conteudoHtml = `
        <div class="cartaz-wanted-wrapper">
          <div class="cartaz-wanted">
            <div class="cartaz-marine-topo">
              <span class="gaivota-marine">⚓</span>
              <b>MARINE</b>
              <span class="gaivota-marine">⚓</span>
            </div>
            <div class="cartaz-wanted-titulo">WANTED</div>
            <div class="cartaz-foto-moldura">
              <img class="cartaz-foto" src="${capitaoDef.retrato}" alt="${capitaoDef.nome}">
            </div>
            <div class="cartaz-dead-alive">DEAD OR ALIVE</div>
            <div class="cartaz-nome">${capitaoDef.nome.toUpperCase()}</div>
            <div class="cartaz-recompensa">
              <span class="cartaz-cifrao">฿</span>
              <span class="cartaz-numero">${num(b.recompensa)} -</span>
            </div>
            <div class="cartaz-selo-governo">SEAL OF WORLD GOVERNMENT</div>
          </div>

          <div class="cartaz-detalhes">
            <div class="cartaz-titulo-status">
              <span class="etiqueta-almirantado">Classificação da Marinha:</span>
              <b class="titulo-marinha">${b.titulo}</b>
            </div>
            <div class="cartaz-rank-destaque">
              <span>Posição no Ranking Global:</span>
              <b>#${rankPos} entre os mais procurados</b>
            </div>
            <div class="cartaz-fatores">
              <h5>Critérios de Ameaça Reconhecidos:</h5>
              <ul>
                <li><span>Nível Combinado do Bando:</span> <b>${Object.values(estado.tripulantes).filter(t => t.obtido).reduce((acc, t) => acc + t.nivel, 0)}</b></li>
                <li><span>Total de Abates no Mar:</span> <b>${num(estado.stats?.abates || 0)}</b></li>
                <li><span>Chefes e Capitães Vencidos:</span> <b>${estado.stats?.chefes || 0}</b></li>
                <li><span>Ilhas Conquistadas:</span> <b>${(estado.zonas || []).filter(z => z.liberada).length} / ${ZONAS.length}</b></li>
              </ul>
            </div>
            <p class="aviso-bounty">Sua recompensa sobe em tempo real a cada abate, forja de item e avanço de ilha. Torne-se a maior lenda dos mares!</p>
          </div>
        </div>`;
    } else {
      const listaRanking = [...LENDAS_BOUNTY, {
        pos: rankPos,
        nome: `${capitaoDef.nome} (Sua Tripulação)`,
        titulo: b.titulo,
        bounty: b.recompensa,
        img: capitaoDef.retrato,
        jogador: true,
      }].sort((a, b) => b.bounty - a.bounty);

      const linhasHtml = listaRanking.map((p, idx) => `
        <div class="ranking-linha${p.jogador ? ' jogador' : ''}">
          <span class="ranking-pos">${idx + 1}</span>
          <img class="ranking-img" src="${p.img}" alt="">
          <div class="ranking-info">
            <b>${p.nome}</b>
            <small>${p.titulo}</small>
          </div>
          <span class="ranking-bounty">฿ ${num(p.bounty)}</span>
        </div>`).join('');

      conteudoHtml = `
        <div class="ranking-lista-wrap">
          <div class="ranking-cabecalho">
            <span>#</span>
            <span>Pirata / Tripulação</span>
            <span style="margin-left:auto">Recompensa</span>
          </div>
          <div class="ranking-lista">${linhasHtml}</div>
        </div>`;
    }

    corpo.innerHTML = `
      <div class="modal-subnav">
        <button class="btn btn-aba${abaAtiva === 'cartaz' ? ' ativo' : ''}" data-bounty-aba="cartaz">📜 Cartaz Oficial</button>
        <button class="btn btn-aba${abaAtiva === 'ranking' ? ' ativo' : ''}" data-bounty-aba="ranking">🏆 Placar dos 100 Mais Procurados</button>
      </div>
      ${conteudoHtml}`;
  }

  return { abrir, fechar, renderizar };
}

function formatarProgressoDiaria(missao, atual) {
  const mostrado = Math.min(missao.meta, Math.max(0, atual));
  if (missao.formato === 'tempo') {
    const mins = Math.floor(mostrado / 60);
    const metaMins = Math.floor(missao.meta / 60);
    return mins >= metaMins ? '1h / 1h' : `${mins}m / ${metaMins}m`;
  }
  return `${num(mostrado)}/${num(missao.meta)}`;
}

function textoPremioMarco(r) {
  if (!r) return '';
  if (r.berries) return `+${berries(r.berries)}`;
  if (r.moedasColiseu) return `+${r.moedasColiseu} Moedas do Coliseu`;
  if (r.cristais) return `+${r.cristais} ${r.cristais > 1 ? 'Gemas' : 'Gema'}`;
  return '';
}

export function criarDiarioModal(acoes) {
  const raiz = document.getElementById('modalDiario');
  const tituloEl = document.getElementById('diarioTitulo');
  const tituloIcoEl = raiz?.querySelector('.diario-titulo-ico');
  const abasEl = document.getElementById('diarioAbas');
  const cristaisEl = document.getElementById('diarioCristais');
  const corpo = document.getElementById('diarioCorpo');
  const toastEl = document.getElementById('diarioToast');
  let aberta = false;
  let modo = 'missoes';
  let abaAtiva = 'calendario';
  let metodoPasse = 'pix';
  let focoAnterior = null;
  let timerToast = null;
  let estadoAtual = null;
  let ultimaAssinatura = '';
  let feedbackDiaria = null;
  const usaFocusgroup = typeof HTMLElement !== 'undefined' && Object.hasOwn(HTMLElement.prototype, 'focusGroup');

  function avisar(texto, tipo = 'ok') {
    if (!toastEl) return;
    toastEl.textContent = texto;
    toastEl.className = `diario-toast ${tipo}`;
    toastEl.hidden = false;
    clearTimeout(timerToast);
    timerToast = setTimeout(() => {
      toastEl.hidden = true;
    }, 2800);
  }

  function selecionarAba(novaAba, focarTab = false) {
    if (!novaAba || novaAba === abaAtiva) return;
    abaAtiva = novaAba;
    renderizar(estadoAtual);
    if (focarTab) abasEl?.querySelector(`[data-diario-aba="${abaAtiva}"]`)?.focus();
  }

  abasEl?.addEventListener('keydown', (e) => {
    if (usaFocusgroup) return;
    const tab = e.target.closest('[role="tab"][data-diario-aba]');
    if (!tab) return;
    const tabs = [...abasEl.querySelectorAll('[role="tab"][data-diario-aba]')];
    const i = tabs.indexOf(tab);
    if (i < 0) return;
    let prox = -1;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') prox = (i + 1) % tabs.length;
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') prox = (i - 1 + tabs.length) % tabs.length;
    else if (e.key === 'Home') prox = 0;
    else if (e.key === 'End') prox = tabs.length - 1;
    if (prox < 0) return;
    e.preventDefault();
    selecionarAba(tabs[prox].dataset.diarioAba, true);
  });

  if (usaFocusgroup && abasEl) {
    abasEl.addEventListener('focusin', (e) => {
      const tab = e.target.closest('[role="tab"][data-diario-aba]');
      if (tab && tab.dataset.diarioAba !== abaAtiva) {
        selecionarAba(tab.dataset.diarioAba, true);
      }
    });
  }

  raiz?.addEventListener('click', (e) => {
    if (e.target === raiz || e.target.closest('[data-fechar]')) {
      fechar();
      return;
    }
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    if (b.dataset.diarioAba) {
      selecionarAba(b.dataset.diarioAba, false);
    } else if (b.dataset.fecharFeedback !== undefined) {
      feedbackDiaria = null;
      renderizar(estadoAtual);
    } else if (b.dataset.irCorreio !== undefined) {
      feedbackDiaria = null;
      acoes.abrirCorreio?.();
    } else if (b.dataset.concluirMissaoDiaria) {
      const res = acoes.concluirMissaoDiaria?.(b.dataset.concluirMissaoDiaria);
      if (res) {
        feedbackDiaria = {
          tipo: 'missao',
          titulo: 'Você completou a missão!',
          icone: res.missao.icone,
          nome: res.missao.nome,
          sub: `${res.concluidas}/${res.total} missões concluídas hoje`,
        };
      }
      renderizar(estadoAtual);
    } else if (b.dataset.resgatarMarcoDiaria) {
      const res = acoes.resgatarMarcoDiaria?.(b.dataset.resgatarMarcoDiaria);
      if (res) {
        feedbackDiaria = {
          tipo: 'resgate',
          titulo: 'Recompensa Resgatada!',
          premios: [`${res.rotulo}: ${textoPremioMarco(res)}`],
          sub: 'Enviado para o seu Correio! Colete lá na aba Correio.',
        };
      }
      renderizar(estadoAtual);
    } else if (b.dataset.resgatarTodosMarcos !== undefined) {
      const lista = acoes.resgatarTodosMarcosDiarias?.() ?? [];
      if (lista.length) {
        feedbackDiaria = {
          tipo: 'resgate',
          titulo: 'Recompensa Resgatada!',
          premios: lista.map((r) => `${r.rotulo}: ${textoPremioMarco(r)}`),
          sub: 'Enviado para o seu Correio! Colete lá na aba Correio.',
        };
      }
      renderizar(estadoAtual);
    } else if (b.dataset.irBaus !== undefined) {
      fechar();
      acoes.abrirBaus?.();
    } else if (b.dataset.irColiseu !== undefined) {
      fechar();
      acoes.abrirColiseu?.();
    } else if (b.dataset.resgatarLogin) {
      const r = acoes.resgatarLogin?.();
      if (r) avisar(`Dia ${r.dia} resgatado: ${r.nome}!`);
      renderizar(estadoAtual);
    } else if (b.dataset.escolherSsr) {
      const id = b.dataset.escolherSsr;
      if (acoes.escolherSsr?.(id)) {
        avisar(`${TRIPULANTES[id]?.nome || 'Herói SSR'} recrutado para a tripulação!`);
      }
      renderizar(estadoAtual);
    } else if (b.dataset.passeMetodo) {
      metodoPasse = b.dataset.passeMetodo;
      renderizar(estadoAtual);
    } else if (b.dataset.comprarPasse !== undefined) {
      const res = acoes.comprarPasse?.(metodoPasse);
      if (res?.ok) {
        avisar(`Passe Mensal ativado! Restam ${res.diasRestantes} dias (+1 Gema/dia).`);
      } else {
        avisar(res?.motivo ?? 'Não foi possível assinar o Passe Mensal.', 'erro');
      }
      renderizar(estadoAtual);
    } else if (b.dataset.resgatarPasse !== undefined) {
      const res = acoes.resgatarPasse?.();
      if (res) {
        avisar(`Passe Mensal: +${res.gemas} Gema coletada! (${res.diasRestantes}d restantes)`);
      }
      renderizar(estadoAtual);
    } else if (b.dataset.irTaverna !== undefined) {
      acoes.abrirTaverna?.();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && aberta) fechar();
  });

  function abrir(estado, alvo = 'missoes') {
    estadoAtual = estado;
    aberta = true;
    feedbackDiaria = null;
    if (alvo === 'calendario' || alvo === 'passe') {
      modo = 'calendario';
      abaAtiva = alvo;
    } else {
      modo = 'missoes';
      abaAtiva = 'missoes';
    }
    const saldo = estado?.rmt?.saldoBrl ?? 0;
    metodoPasse = RMT_LIBERADO && saldo >= PASSE_MENSAL.precoBrl ? 'saldo' : 'pix';
    ultimaAssinatura = '';
    focoAnterior = document.activeElement;
    if (toastEl) toastEl.hidden = true;
    raiz.hidden = false;
    renderizar(estado);
    raiz.querySelector('[data-fechar]')?.focus();
  }

  function alternar(estado, alvo = 'missoes') {
    const modoAlvo = (alvo === 'calendario' || alvo === 'passe') ? 'calendario' : 'missoes';
    if (aberta && modo === modoAlvo) fechar();
    else abrir(estado, alvo);
  }

  function fechar() {
    aberta = false;
    raiz.hidden = true;
    feedbackDiaria = null;
    ultimaAssinatura = '';
    clearTimeout(timerToast);
    if (toastEl) toastEl.hidden = true;
    focoAnterior?.focus?.();
  }

  function atualizar(estado) {
    if (!aberta || !estado || modo !== 'missoes') return;
    estadoAtual = estado;
    const md = garantirMissoesDiarias(estado);
    const sig = JSON.stringify([
      hojeIsoLocal(),
      md.progresso.abates,
      Math.floor((md.progresso.tempo ?? 0) / 10),
      md.progresso.baus,
      md.progresso.coliseu,
      Object.keys(md.concluidas ?? {}).sort().join(','),
      Object.keys(md.marcosResgatados ?? {}).sort().join(','),
      Math.floor(estado.berries ?? 0),
      estado.gacha?.cristais ?? 0,
      estado.moedasChefe ?? 0,
    ]);
    if (sig !== ultimaAssinatura) {
      ultimaAssinatura = sig;
      renderizar(estado);
    }
  }

  function renderizarCardDia(c, cal, jaResgatouHoje) {
    const resgatado = cal.diasResgatados.includes(c.dia);
    const disponivel = !resgatado && cal.diaAtual === c.dia && !jaResgatouHoje;
    const col7 = c.dia % 7 === 0;
    const dia28 = c.dia === 28 || Boolean(c.especial);
    const nomeLimpo = c.nome
      .replace(' (10x)', '')
      .replace('Pacote 10× Invocações (9 Gemas)', '10× Pulls (9 Gemas)')
      .replace('BAÚ DO REI DOS PIRATAS (SSR Seletivo)', 'Baú SSR Seletivo');
    const cls = `diario-dia${resgatado ? ' resgatado' : disponivel ? ' disponivel' : ' futuro'}${col7 ? ' col-7' : ''}${dia28 ? ' especial-ssr' : ''}`;
    const conteudo = `
      <div class="dia-topo">
        <span class="dia-num">Dia ${c.dia}</span>
        ${resgatado ? '<span class="dia-check" aria-label="Resgatado">✓</span>' : disponivel ? '<span class="dia-hoje-tag">HOJE</span>' : ''}
      </div>
      <span class="dia-ico">${iconeRecompensaDiario(c, true)}</span>
      <span class="dia-nome">${nomeLimpo}</span>
    `;
    if (disponivel) {
      return `<button type="button" class="${cls}" data-resgatar-login="1" title="Resgatar ${c.nome}">${conteudo}</button>`;
    }
    return `<div class="${cls}" title="${c.nome}">${conteudo}</div>`;
  }

  function renderizar(estado) {
    if (!aberta || !estado || !corpo) return;
    const s = estado.sistemas || {};
    const cal = s.calendario || { diaAtual: 1, diasResgatados: [], seletorSsrDisponivel: false };
    const loginPendente = loginDisponivelHoje(estado) || Boolean(cal.seletorSsrDisponivel);
    const passeDispHoje = passeResgateDisponivelHoje(estado);
    const diasPasse = diasRestantesPasse(estado);
    const totalGemasCal = CALENDARIO_LOGIN.reduce((acc, c) => acc + (c.tipo === 'cristais' ? c.qtd : 0), 0);

    if (cristaisEl) {
      cristaisEl.innerHTML = `${GEMA} ${num(estado.gacha?.cristais ?? 0)}`;
    }

    if (modo === 'missoes') {
      if (tituloEl) tituloEl.textContent = 'Missões Diárias';
      if (tituloIcoEl) tituloIcoEl.textContent = '📋';
      if (abasEl) {
        abasEl.hidden = true;
        abasEl.innerHTML = '';
      }
      corpo.removeAttribute('role');
      corpo.removeAttribute('aria-labelledby');

      const md = garantirMissoesDiarias(estado);
      const concluidas = contarMissoesDiariasConcluidas(estado);
      const missoesProntas = contarMissoesDiariasProntas(estado);
      const restante = formatarRestanteAteFimDoDia(hojeIsoLocal());
      const farm10h = calcularBerriesFarm10h(estado);
      const heroiRef = TRIPULANTES[farm10h.heroiId]?.curto ?? farm10h.heroiId;
      const prontos = MARCOS_DIARIAS.filter((m) => concluidas >= m.req && !md.marcosResgatados[m.id]);

      const partesAviso = [
        missoesProntas > 0 ? `${missoesProntas} ${missoesProntas === 1 ? 'missão pronta para concluir' : 'missões prontas para concluir'}` : '',
        prontos.length > 0 ? `${prontos.length} ${prontos.length === 1 ? 'recompensa pronta para resgatar' : 'recompensas prontas para resgatar'}` : '',
      ].filter(Boolean);
      const avisoPendenciaHtml = partesAviso.length
        ? `<div class="dm-aviso-pendente" role="status"><span>🔔 ${partesAviso.join(' · ')}</span></div>`
        : '';

      const ticksHtml = [1, 2, 3, 4, 5].map((n) => {
        const ehMarco = n >= 3;
        const ativo = concluidas >= n;
        const pctTick = (n / 5) * 100;
        return `<span class="dm-tick${ehMarco ? ' marco' : ''}${ativo ? ' ativo' : ''}" style="left:${pctTick}%">${n}</span>`;
      }).join('');

      const marcosHtml = MARCOS_DIARIAS.map((m) => {
        const resgatado = Boolean(md.marcosResgatados[m.id]);
        const pronto = concluidas >= m.req && !resgatado;
        const falta = Math.max(0, m.req - concluidas);
        let icoHtml = GEMA;
        let premioTitulo = '1 Gema';
        let premioSub = m.desc;
        if (m.tipo === 'berries10h') {
          icoHtml = BERRY_SVG;
          premioTitulo = berriesHtml(farm10h.berries);
          premioSub = `10h · ${heroiRef} (Nv ${farm10h.nivel}) em ${farm10h.zonaNome}`;
        } else if (m.tipo === 'moedasColiseu') {
          icoHtml = '<span class="dm-marco-emoji" aria-hidden="true">🏟️</span>';
          premioTitulo = `${m.qtd} Moedas do Coliseu`;
          premioSub = 'Loja do Coliseu';
        }
        const rodapeHtml = resgatado
          ? '<span class="diario-pill ok">✓ No Correio</span>'
          : pronto
            ? `<button type="button" class="diario-btn-mini" data-resgatar-marco-diaria="${m.id}">Resgatar</button>`
            : `<span class="diario-pill">Faltam ${falta}</span>`;

        return `
          <div class="dm-marco${pronto ? ' pronto' : ''}${resgatado ? ' resgatado' : ''}${m.req === 5 ? ' destaque' : ''}">
            <span class="dm-marco-req">${m.rotulo}</span>
            <div class="dm-marco-premio">
              ${icoHtml}
              <div>
                <strong>${premioTitulo}</strong>
                <small>${premioSub}</small>
              </div>
            </div>
            <div class="dm-marco-acao">${rodapeHtml}</div>
          </div>`;
      }).join('');

      const missoesHtml = MISSOES_DIARIAS.map((m) => {
        const atual = progressoMissaoDiaria(estado, m);
        const concluida = Boolean(md.concluidas?.[m.id]);
        const pronta = !concluida && atual >= m.meta;
        const pct = Math.min(100, (Math.min(m.meta, atual) / m.meta) * 100);
        const textoProg = formatarProgressoDiaria(m, atual);
        let acaoHtml = concluida
          ? '<span class="diario-pill ok">✓ Concluída</span>'
          : pronta
            ? `<button type="button" class="diario-btn-mini" data-concluir-missao-diaria="${m.id}">Concluir</button>`
            : '<span class="diario-pill">Em curso</span>';
        if (!concluida && !pronta && m.acao === 'baus') {
          acaoHtml = '<button type="button" class="diario-btn-mini sec" data-ir-baus>Abrir Baús</button>';
        } else if (!concluida && !pronta && m.acao === 'coliseu') {
          acaoHtml = '<button type="button" class="diario-btn-mini sec" data-ir-coliseu>Ir ao Coliseu</button>';
        }
        return `
          <div class="dm-item${concluida ? ' concluida' : pronta ? ' pronta' : ''}">
            <span class="dm-ico" aria-hidden="true">${m.icone}</span>
            <div class="dm-info">
              <div class="dm-info-topo">
                <strong>${m.nome}</strong>
                <small>${m.desc}</small>
              </div>
              <div class="dm-prog">
                <div class="diario-prog-trilha"><div class="diario-prog-barra${concluida || pronta ? ' verde' : ''}" style="width:${pct}%"></div></div>
                <span>${textoProg}</span>
              </div>
            </div>
            <div class="dm-acao">${acaoHtml}</div>
          </div>`;
      }).join('');

      let feedbackHtml = '';
      if (feedbackDiaria?.tipo === 'missao') {
        feedbackHtml = `
          <div class="dm-feedback-overlay" role="dialog" aria-modal="true" aria-label="${feedbackDiaria.titulo}">
            <div class="dm-feedback-card">
              <span class="dm-feedback-ico" aria-hidden="true">${feedbackDiaria.icone || '✅'}</span>
              <h3>${feedbackDiaria.titulo}</h3>
              <p class="dm-feedback-nome">${feedbackDiaria.nome}</p>
              <small>${feedbackDiaria.sub}</small>
              <div class="dm-feedback-acoes">
                <button type="button" class="diario-btn-cta ouro" data-fechar-feedback autofocus>Continuar</button>
              </div>
            </div>
          </div>`;
      } else if (feedbackDiaria?.tipo === 'resgate') {
        const itensHtml = (feedbackDiaria.premios ?? []).map((p) => `<li>${p}</li>`).join('');
        feedbackHtml = `
          <div class="dm-feedback-overlay" role="dialog" aria-modal="true" aria-label="${feedbackDiaria.titulo}">
            <div class="dm-feedback-card">
              <span class="dm-feedback-ico" aria-hidden="true">📬</span>
              <h3>${feedbackDiaria.titulo}</h3>
              <ul class="dm-feedback-premios">${itensHtml}</ul>
              <small>${feedbackDiaria.sub}</small>
              <div class="dm-feedback-acoes">
                <button type="button" class="diario-btn-mini sec" data-fechar-feedback>Continuar</button>
                <button type="button" class="diario-btn-cta ouro" data-ir-correio autofocus>📬 Abrir Correio</button>
              </div>
            </div>
          </div>`;
      }

      corpo.innerHTML = `
        <div class="dm-wrap">
          ${avisoPendenciaHtml}
          <div class="dm-cabeca">
            <div>
              <h4>Missões Diárias · Estilo TCG Pocket</h4>
              <p>Conclua suas missões e envie os prêmios acumulados ao Correio · Reseta em <b>${restante.texto}</b></p>
            </div>
            ${prontos.length > 0
              ? `<button type="button" class="diario-btn-cta ouro" data-resgatar-todos-marcos>Resgatar Tudo (${prontos.length})</button>`
              : `<span class="dm-contagem-pill">${concluidas} / ${MISSOES_DIARIAS.length} concluídas</span>`}
          </div>
          <section class="dm-trilha-box" aria-label="Recompensas por missões concluídas">
            <div class="dm-trilha-topo">
              <span>Progresso de hoje: <b>${concluidas}/${MISSOES_DIARIAS.length} missões</b></span>
              <small>Marcos em 3, 4 e 5 missões · Entrega via Correio</small>
            </div>
            <div class="dm-barra-wrap">
              <div class="dm-barra-trilha" role="progressbar" aria-valuenow="${concluidas}" aria-valuemin="0" aria-valuemax="${MISSOES_DIARIAS.length}">
                <div class="dm-barra-fill" style="width:${(concluidas / MISSOES_DIARIAS.length) * 100}%"></div>
              </div>
              <div class="dm-ticks" aria-hidden="true">${ticksHtml}</div>
            </div>
            <div class="dm-marcos-grid">${marcosHtml}</div>
          </section>
          <div class="dm-lista">${missoesHtml}</div>
          ${feedbackHtml}
        </div>
      `;
      return;
    }

    if (tituloEl) tituloEl.textContent = 'Calendário & Passe Mensal';
    if (tituloIcoEl) tituloIcoEl.textContent = '📅';
    if (abaAtiva !== 'calendario' && abaAtiva !== 'passe') abaAtiva = 'calendario';

    if (abasEl) {
      const focoEstavaNasAbas = abasEl.contains(document.activeElement);
      abasEl.hidden = false;
      abasEl.setAttribute('role', 'tablist');
      abasEl.setAttribute('focusgroup', 'tablist nomemory');
      abasEl.setAttribute('aria-label', 'Abas do Calendário e Passe');
      const tabBtn = (id, label, badgeHtml = '') => {
        const ativo = abaAtiva === id;
        return `<button type="button" role="tab" id="diarioTab_${id}" class="diario-aba-btn${ativo ? ' ativa' : ''}" data-diario-aba="${id}" aria-selected="${ativo}"${ativo ? ' focusgroupstart' : ''}${!usaFocusgroup ? ` tabindex="${ativo ? 0 : -1}"` : ''}>${label} ${badgeHtml}</button>`;
      };
      abasEl.innerHTML = [
        tabBtn('calendario', '📅 Presença & Banners (28D)', loginPendente ? `<span class="diario-tab-badge">${cal.seletorSsrDisponivel ? 'SSR' : '1'}</span>` : ''),
        tabBtn('passe', '👑 Passe Mensal', passeDispHoje ? '<span class="diario-tab-badge">1</span>' : ''),
      ].join('');
      if (focoEstavaNasAbas) {
        abasEl.querySelector(`[data-diario-aba="${abaAtiva}"]`)?.focus({ preventScroll: true });
      }
      corpo.setAttribute('role', 'tabpanel');
      corpo.setAttribute('aria-labelledby', `diarioTab_${abaAtiva}`);
    }

    if (abaAtiva === 'calendario') {
      const jaResgatouHoje = !loginDisponivelHoje(estado);
      const rotacao = estadoRotacaoBanners();

      let seletorHtml = '';
      if (cal.seletorSsrDisponivel) {
        const ssrs = Object.entries(TRIPULANTES).filter(([, d]) => d.raridade === 'SSR');
        seletorHtml = `
          <div class="diario-ssr-box">
            <div class="diario-secao-titulo">
              <span>Escolha seu Herói SSR do 28º Dia!</span>
              <small>Selecione 1 tripulante para recrutar imediatamente</small>
            </div>
            <div class="diario-ssr-grid">
              ${ssrs.map(([id, d]) => `
                <button type="button" class="diario-ssr-btn" data-escolher-ssr="${id}">
                  <img src="${d.retrato || ''}" alt="${d.nome}">
                  <span>${d.curto || d.nome}</span>
                </button>
              `).join('')}
            </div>
          </div>
        `;
      }

      const passeStripHtml = passeDispHoje
        ? `<div class="diario-passe-strip pronto">
             <span>👑 <b>Passe Mensal Ativo</b> · Restam ${diasPasse} dia(s) · Gema diária pronta!</span>
             <button type="button" class="diario-btn-mini" data-resgatar-passe>Resgatar +1 Gema</button>
           </div>`
        : '';

      const atual = rotacao.destaqueAtual
        || rotacao.cronograma28d.find((x) => x.status === 'ativo')
        || rotacao.cronograma28d[0];
      const filaHtml = rotacao.cronograma28d.map((sem) => `
        <div class="diario-rot-ico ${sem.status}" title="Semana ${sem.semana} (${sem.dataInicioStr}–${sem.dataFimStr}): ${sem.heroi?.nome ?? sem.banner?.nome ?? sem.bannerId}">
          ${sem.heroi?.retrato ? `<img src="${sem.heroi.retrato}" alt="${sem.heroi.nome}">` : ''}
          <span>S${sem.semana}</span>
        </div>`).join('');
      const btnLogin = !jaResgatouHoje
        ? `<button type="button" class="diario-btn-cta ouro" data-resgatar-login="1">Resgatar Dia ${cal.diaAtual}</button>`
        : '';
      const rotacaoCardHtml = `
        <div class="diario-rotacao-card">
          <div class="diario-rotacao-atual">
            ${atual?.heroi?.retrato ? `<img src="${atual.heroi.retrato}" alt="${atual.heroi.nome}">` : ''}
            <div class="diario-rotacao-legenda">
              <small>Rotação atual · Sem. ${atual?.semana ?? 1}${atual?.restante ? ` · ${atual.restante.texto}` : ''}</small>
              <strong>${atual?.banner?.nome ?? atual?.bannerId ?? ''}${atual?.heroi ? ` · ${atual.heroi.nome}` : ''}</strong>
            </div>
          </div>
          <div class="diario-rotacao-fila" aria-label="Banners da rotação de 28 dias">${filaHtml}</div>
          <div class="diario-rotacao-acoes">
            ${btnLogin}
            <button type="button" class="diario-btn-mini" data-ir-taverna>Taverna ➔</button>
          </div>
        </div>`;

      const cardsTodos = CALENDARIO_LOGIN.map((c) => renderizarCardDia(c, cal, jaResgatouHoje)).join('');

      corpo.innerHTML = `
        <div class="diario-cal-wrap">
          ${passeStripHtml}
          ${rotacaoCardHtml}
          ${seletorHtml}
          <div class="diario-cal-grid">${cardsTodos}</div>
        </div>
      `;
    } else if (abaAtiva === 'passe') {
      const pm = s.passeMensal || {};
      const ativo = passeAtivo(estado);
      const saldoBrl = estado.rmt?.saldoBrl ?? 0;
      const podeSaldo = RMT_LIBERADO && saldoBrl >= PASSE_MENSAL.precoBrl;
      if (metodoPasse === 'saldo' && !podeSaldo) metodoPasse = 'pix';

      const statusBox = ativo
        ? `<div class="diario-passe-status ativo">
             <div>
               <span class="diario-pill ok">PASSE ATIVO · ${diasPasse} ${diasPasse === 1 ? 'DIA RESTANTE' : 'DIAS RESTANTES'}</span>
               <p>Válido até <b>${formatarDataBr(pm.expiraEmDia)}</b> · Já coletadas <b>${num(pm.totalResgatado ?? 0)} gemas</b> pelo passe.</p>
             </div>
             <button type="button" class="diario-btn-cta ouro" data-resgatar-passe ${passeDispHoje ? '' : 'disabled'}>
               ${passeDispHoje ? `Resgatar +${PASSE_MENSAL.gemasPorDia} Gema de Hoje` : '✓ Gema de hoje resgatada · Volte amanhã'}
             </button>
           </div>`
        : `<div class="diario-passe-status inativo">
             <div>
               <span class="diario-pill">PASSE INATIVO</span>
               <p>Assine para liberar o resgate diário de <b>+${PASSE_MENSAL.gemasPorDia} Gema por dia</b> ao fazer login por ${PASSE_MENSAL.duracaoDias} dias seguidos.</p>
             </div>
           </div>`;

      corpo.innerHTML = `
        <div class="diario-passe-wrap">
          <div class="diario-passe-hero">
            <div class="diario-passe-hero-ico">${GEMA}</div>
            <div class="diario-passe-hero-txt">
              <small>ASSINATURA MENSAL · ${PASSE_MENSAL.duracaoDias} DIAS</small>
              <h3>${PASSE_MENSAL.nome}</h3>
              <p>${PASSE_MENSAL.desc}</p>
            </div>
            <div class="diario-passe-preco">
              <strong>${brl(PASSE_MENSAL.precoBrl)}</strong>
              <small>${PASSE_MENSAL.duracaoDias} dias</small>
            </div>
          </div>

          <div class="diario-passe-vantagens">
            <div><b>+${PASSE_MENSAL.gemasPorDia} Gema/dia</b><small>Resgate diário ao logar</small></div>
            <div><b>${PASSE_MENSAL.duracaoDias * PASSE_MENSAL.gemasPorDia} Gemas</b><small>Até 33 invocações no mês</small></div>
            <div><b>R$ 0,66 / gema</b><small>34% mais barato que avulso</small></div>
          </div>

          ${statusBox}

          <div class="diario-passe-checkout">
            <div class="diario-passe-metodos">
              <span>Pagamento:</span>
              <button type="button" class="diario-metodo-btn${metodoPasse === 'pix' ? ' ativo' : ''}" data-passe-metodo="pix">
                PIX Instantâneo (${brl(PASSE_MENSAL.precoBrl)})
              </button>
              ${RMT_LIBERADO ? `<button type="button" class="diario-metodo-btn${metodoPasse === 'saldo' ? ' ativo' : ''}" data-passe-metodo="saldo" ${podeSaldo ? '' : 'disabled'}>
                Saldo RMT (${brl(saldoBrl)})
              </button>` : ''}
            </div>
            <button type="button" class="diario-btn-cta ouro" data-comprar-passe>
              ${ativo ? `Renovar +${PASSE_MENSAL.duracaoDias} dias · ${brl(PASSE_MENSAL.precoBrl)}` : `Assinar Passe Mensal · ${brl(PASSE_MENSAL.precoBrl)}`}
            </button>
          </div>
          <small class="diario-passe-nota">Pode acumular até ${PASSE_MENSAL.maxDiasAcumulados} dias. Cada gema diária precisa ser resgatada no dia de login (não acumula dias não logados).</small>
        </div>
      `;
    }
  }

  return { abrir, alternar, fechar, renderizar, atualizar, aberta: () => aberta, modoAtual: () => modo };
}

export function criarBauAfkModal(acoes) {
  const raiz = document.getElementById('modalBauAfk');
  const corpo = document.getElementById('bauAfkCorpo');
  let aberta = false;
  let focoAnterior = null;

  raiz?.addEventListener('click', (e) => {
    if (e.target === raiz || e.target.closest('[data-fechar]')) {
      fechar();
      return;
    }
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.coletarBau) {
      acoes.coletar();
      fechar();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && aberta) fechar();
  });

  function abrir(estado) {
    aberta = true;
    focoAnterior = document.activeElement;
    raiz.hidden = false;
    renderizar(estado);
    raiz.querySelector('[data-fechar]')?.focus();
  }

  function fechar() {
    aberta = false;
    raiz.hidden = true;
    focoAnterior?.focus?.();
  }

  function renderizar(estado) {
    if (!aberta || !estado) return;
    const afk = estado.sistemas?.afkLoot || { segundosAcumulados: 0, berriesAcumulados: 0, materiaisAcumulados: {} };
    const horas = Math.floor(afk.segundosAcumulados / 3600);
    const minutos = Math.floor((afk.segundosAcumulados % 3600) / 60);
    const teto = afk.tetoSegundos ?? AFK_TETO_S;
    const tetoH = Math.round(teto / 3600);

    corpo.innerHTML = `
      <div class="bau-afk-wrapper">
        <div class="bau-afk-icone-container">
          <span class="bau-icone-grande">🪙</span>
        </div>
        <div class="bau-afk-dados">
          <h4>Baú Náutico do Going Merry</h4>
          <p>Com o jogo fechado, os companheiros a bordo guardam ${Math.round(AFK_FRACAO * 100)}% dos Berries da sua caça atual e materiais de forja (limite de ${tetoH} horas). Volte e colete antes de encher.</p>
          <div class="bau-tempo-barra">
            <span>Tempo Acumulado: <b>${horas}h ${minutos}m / ${tetoH}h</b></span>
            <div class="bau-barra"><i style="width:${Math.min(100, (afk.segundosAcumulados / teto) * 100)}%"></i></div>
          </div>
          <div class="bau-recompensas-lista">
            <div><span>Berries Acumulados:</span> <b>${berriesHtml(Math.floor(afk.berriesAcumulados))}</b></div>
            <div><span>Lingotes de Cobre:</span> <b>+${afk.materiaisAcumulados?.cobre || 0}</b></div>
            <div><span>Lingotes de Ferro:</span> <b>+${afk.materiaisAcumulados?.ferro || 0}</b></div>
            <div><span>Lingotes de Aço:</span> <b>+${afk.materiaisAcumulados?.aco || 0}</b></div>
          </div>
          <button class="btn btn-primario btn-coletar-bau" data-coletar-bau ${afk.segundosAcumulados < 5 ? 'disabled' : ''}>
            Coletar Tesouro do Navio!
          </button>
        </div>
      </div>`;
  }

  return { abrir, fechar, renderizar };
}
