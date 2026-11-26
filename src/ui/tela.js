import { ENERGIA_MAX, ENERGIA_INICIAL, custoUltimate } from '../dados/energia.js';
import { TRIPULANTES, PAPEIS } from '../dados/tripulacao.js';

import { ZONAS, DEPOT, INIMIGOS, PROXIMAS_ZONAS, TEMPO_CHEFE, nivelLibera, proximaZona, chefeBloqueandoZona } from '../dados/mundo.js';
import { BESTIARIO } from '../dados/bestiario.js';
import { abatesDoInimigo, marcoResgatado } from '../motor/bestiario.js';
import { xpNaZona, gemasInvasaoRestantes } from '../motor/combate.js';

import {

  xpParaSubir, proximoMarco, sinergiasAtivas, REGRAS,

} from '../motor/formulas.js';

import { podeDesafiarChefe, pontosLivres, podeEscalar } from '../motor/acoes.js';

import { RARIDADES_ITEM, BASES } from '../dados/itens.js';
import { SETS, GRAUS_BAU, nomeIlhaBau, rotuloBau } from '../dados/sets.js';

import { nomeItem } from './ficha.js';
import { CARDS_BOSS, ICONE_PECA_CARTAZ, chefeComPendentes, chefeDaZona } from './card_boss.js';

import { estrelasTexto } from './taverna.js';

import { statsEfetivos, modificadores } from '../motor/habilidades.js';

import { HABILIDADES, BASICOS, KITS, liberada, nivelDe } from '../dados/habilidades.js';

import { iconeDe, iconeItem } from './ficha.js';
import { mostrarNivel, mostrarSkill } from './level_up.js';
import { mostrarHuntDesbloqueada } from './hunt_desbloqueada.js';
import { atualizarDerrota, mostrarDerrota } from './derrota.js';

import { mostrarGachaLiberado } from './gacha_liberado.js';
import { mostrarPrimeiroBau } from './primeiro_bau.js';
import { MISSOES_VAGA, vagasParty, TAMANHO_PARTY, GEMAS_INVASAO, GRAND_LINE_LIBERADA, DATA_GRAND_LINE } from '../dados/config.js';

import { num, dec, berries, hora, duracao, estrelasHtml } from './formato.js';

const MAX_DIARIO = 80;

const $ = (id) => document.getElementById(id);

function texto(el, v) {

  const s = String(v);

  if (el.textContent !== s) el.textContent = s;

}

function largura(el, fracao) {

  const v = `${(Math.max(0, Math.min(1, fracao)) * 100).toFixed(1)}%`;

  if (el.style.width !== v) el.style.width = v;

}

function nomeInimigo(id) {

  const t = INIMIGOS[id];

  if (!t) return 'o chefe';

  return t.titulo ? `${t.nome} "${t.titulo}"` : t.nome;

}

export function criarTela(acoes) {

  const el = {

    berries: $('berries'),

    cristais: $('cristais'),

    taxa: $('taxa'),

    zonaNome: $('zonaNome'),

    zonaSub: $('zonaSub'),

    zonaNivel: $('zonaNivel'),

    aviso: $('aviso'),

    relogio: $('relogioChefe'),

    relogioNome: $('relogioNome'),

    relogioBarra: $('relogioBarra'),

    relogioTexto: $('relogioTexto'),

    progressoRotulo: $('progressoRotulo'),

    progressoTexto: $('progressoTexto'),
    missaoSucessoOverlay: $('missaoSucessoOverlay'),
    questCard: document.querySelector('.h-quest'),

    progressoBarra: $('progressoBarra'),

    btnChefe: $('btnChefe'),

    btnResgatar: $('btnResgatar'),
    nivelRotulo: $('nivelRotulo'),
    nivelTexto: $('nivelTexto'),
    nivelBarra: $('nivelBarra'),
    btnProxArea: $('btnProxArea'),

    painelNavegacao: $('painelNavegacao'),

    listaZonas: $('listaZonas'),

    sinergias: $('sinergias'),

    tripulantes: $('tripulantes'),

    barraHabs: $('barraHabs'),

    diario: $('diario'),

    statusSave: $('statusSave'),

    hudCardBoss: $('hudCardBoss'),

  };

  let linhas = {};

  let zonaMostrada = null;

  let assinaturaRota = '';

  let avisoTimer = 0;

  let amostras = [];

  let assinaturaParty = '';

  let assinaturaBarra = '';

  let assinaturaFragHud = '';

  let slots = [];

  el.btnChefe.addEventListener('click', () => acoes.desafiar());

  el.hudCardBoss?.addEventListener('click', () => {
    const h = el.hudCardBoss.dataset.heroi;
    if (h) acoes.encaixarFragmentos?.(h);
  });

  el.btnResgatar.addEventListener('click', () => {
    const { inimigo, marco } = el.btnResgatar.dataset;
    if (inimigo) {
      limparSucessoMissao();
      acoes.resgatarMarco(inimigo, Number(marco));
    }
  });
  el.btnProxArea.addEventListener('click', () => {
    const zi = Number(el.btnProxArea.dataset.zona);
    if (Number.isInteger(zi)) acoes.mudarZona(zi);
  });

  el.painelNavegacao?.addEventListener('click', (e) => {

    const btnMapa = e.target.closest('#btnAbrirCartaNautica, [data-abrir-mapa]');

    if (btnMapa) {

      acoes.mapaMundi?.();

      return;

    }

    const btnNavio = e.target.closest('[data-voltar-navio]');

    if (btnNavio && !btnNavio.disabled) {

      acoes.mudarZona(-1);

      return;

    }

    const btnZona = e.target.closest('button[data-zona]');

    if (btnZona && !btnZona.disabled) {

      acoes.mudarZona(Number(btnZona.dataset.zona));

      return;

    }

  });

  el.listaZonas?.addEventListener('click', (e) => {

    const b = e.target.closest('button[data-zona]');

    if (b && !b.disabled) acoes.mudarZona(Number(b.dataset.zona));

  });

  const cliqueTripulante = (e) => {

    const menuBtn = e.target.closest('[data-menu-toggle]');

    if (menuBtn) {

      const id = menuBtn.dataset.menuToggle;

      const menu = document.getElementById('menuTrip_' + id);

      if (menu) {

        const estavaAberto = !menu.hidden;

        document.querySelectorAll('.trip-context-menu').forEach((m) => { m.hidden = true; });

        menu.hidden = estavaAberto;

      }

      return;

    }

    const menuAction = e.target.closest('.trip-context-menu button');

    if (menuAction) {

      const card = menuAction.closest('[data-id]');

      const id = card?.dataset.id;

      if (menuAction.dataset.kit) acoes.kit(menuAction.dataset.kit);

      else if (menuAction.dataset.fila) acoes.fila(id, Number(menuAction.dataset.fila));

      else if (menuAction.dataset.cUsarMenu) {

        const l = linhas[id];

        if (l?.usar?.dataset.usar) acoes.usar(l.usar.dataset.usar);

        else if (l?.usar?.dataset.tirar) acoes.tirar(l.usar.dataset.tirar);

      }

      document.querySelectorAll('.trip-context-menu').forEach((m) => { m.hidden = true; });

      return;

    }

    const b = e.target.closest('button, [data-kit]');

    if (!b || b.disabled) return;

    if (b.dataset.usar) acoes.usar(b.dataset.usar);

    else if (b.dataset.kit) acoes.kit(b.dataset.kit);

    else if (b.dataset.tirar) acoes.tirar(b.dataset.tirar);

    else if (b.dataset.fila) acoes.fila(b.closest('[data-id]').dataset.id, Number(b.dataset.fila));

    else if (b.dataset.posicao) acoes.posicionar(b.closest('[data-id]').dataset.id, Number(b.dataset.posicao) - 1);

  };

  document.addEventListener('click', (e) => {

    if (!e.target.closest('.trip-context-menu') && !e.target.closest('[data-menu-toggle]')) {

      document.querySelectorAll('.trip-context-menu').forEach((m) => { m.hidden = true; });

    }

  });

  $('btnToggleDiario')?.addEventListener('click', () => {

    $('painelDiarioBordo')?.classList.toggle('recolhido');

  });

  $('btnAbrirLivroDiario')?.addEventListener('click', () => {

    acoes.diario?.() || $('btnDiario')?.click();

  });

  $('btnToggleTripulacao')?.addEventListener('click', () => {

    $('colunaLateral')?.classList.toggle('aberto');

  });

  $('mBtnMapa')?.addEventListener('click', () => acoes.mapaMundi?.() || $('btnMapaMundi')?.click());

  $('mBtnIlha')?.addEventListener('click', () => $('btnIlha')?.click());

  $('mBtnForja')?.addEventListener('click', () => acoes.forja?.() || $('btnForja')?.click());

  $('mBtnDiario')?.addEventListener('click', () => acoes.diario?.() || $('btnDiario')?.click());

  el.tripulantes.addEventListener('click', cliqueTripulante);

  const reservas = $('reservas');

  const modalTrip = $('modalTripulacao');

  reservas?.addEventListener('click', cliqueTripulante);
  $('emCampoModal')?.addEventListener('click', cliqueTripulante);

  $('btnOrdenarFila')?.addEventListener('click', () => acoes.ordenarFila());

  $('btnGerenciar')?.addEventListener('click', () => { modalTrip.hidden = false; });

  modalTrip?.addEventListener('click', (e) => {

    if (e.target === modalTrip || e.target.closest('[data-fechar]')) modalTrip.hidden = true;

  });

  $('btnTaverna')?.addEventListener('click', () => acoes.taverna());

  $('btnSalvar')?.addEventListener('click', () => acoes.salvar());

  $('btnReiniciar')?.addEventListener('click', () => acoes.reiniciar());

  $('abasDiario')?.addEventListener('click', (e) => {
    const aba = e.target.closest('[data-filtro]');
    if (!aba) return;
    for (const b of aba.parentElement.querySelectorAll('[data-filtro]')) b.classList.toggle('on', b === aba);
    el.diario.dataset.filtro = aba.dataset.filtro;
    el.diario.scrollTop = el.diario.scrollHeight;
  });
  $('formChat')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const input = $('inputChat');
    const textoMsg = input?.value.trim();
    if (!textoMsg) return;
    const li = document.createElement('li');
    li.className = el.diario.dataset.filtro || '';
    li.innerHTML = `<time>${hora()}</time><b class="chat-autor">Capitão:</b> <span></span>`;
    li.lastElementChild.textContent = textoMsg;
    el.diario.append(li);
    while (el.diario.childElementCount > MAX_DIARIO) el.diario.firstChild.remove();
    el.diario.scrollTop = el.diario.scrollHeight;
    input.value = '';
  });
  $('btnOpcoes')?.addEventListener('click', () => { $('painelOpcoes').hidden = !$('painelOpcoes').hidden; });
  el.barraHabs.addEventListener('click', (e) => {
    const k = e.target.closest('[data-kit]');
    if (k) acoes.kit(k.dataset.kit);
  });
  el.capNivel = $('bdmBlNivel');
  el.capExp = $('bdmBlExp');
  el.capXp = $('hudXp');

  function elenco(estado) {

    return Object.keys(TRIPULANTES).filter((id) => estado.tripulantes[id].obtido);

  }

  let assinaturaElenco = '';

  function reconstruirElenco(estado) {

    const lista = elenco(estado);

    const assinatura = lista.join(',');

    if (assinatura === assinaturaElenco) return;

    assinaturaElenco = assinatura;

    el.tripulantes.replaceChildren();

    reservas?.replaceChildren();

    linhas = {};

    for (const id of lista) linhas[id] = criarLinha(id);

    assinaturaParty = '';

  }

  function montar(estado) {

    assinaturaElenco = '';

    reconstruirElenco(estado);

    el.diario.replaceChildren();

    zonaMostrada = null;

    assinaturaRota = '';

    amostras = [];

  }

  function criarLinha(id) {

    const def = TRIPULANTES[id];

    const raiz = document.createElement('article');

    raiz.className = 'uf';

    raiz.dataset.id = id;

    raiz.title = `${def.habilidade.nome}: ${def.habilidade.desc}`;

    const raridade = def.raridade || 'R';
    const bordaSrc = raridade === 'SSR'
      ? 'assets/bordas/borda_ssr.png'
      : raridade === 'SR'
        ? 'assets/bordas/borda_sr.png'
        : 'assets/bordas/borda_r.png';

    raiz.innerHTML = `
      <div class="uf-ret raridade-${raridade.toLowerCase()}" data-kit="${id}" title="Ver ficha / kit de ${def.nome}">
        <div class="uf-ret-circulo">
          <img src="${def.retrato}" alt="${def.nome}" class="uf-ret-foto">
        </div>
        <img src="${bordaSrc}" alt="Borda ${raridade}" class="uf-ret-borda" draggable="false">
        <span class="uf-pos" data-c="pos">1º</span>
      </div>
      <div class="uf-info">
        <div class="uf-topo">
          <span class="uf-nome" data-kit="${id}">${def.curto}</span>
          <span class="uf-nv" data-c="nivel">1</span>
          <span class="uf-estrelas" data-c="estrelas"></span>
          <span class="uf-pontos" data-c="pontos" title="Pontos de talento livres" hidden></span>
          <span class="uf-papel ${def.papel}" title="${PAPEIS[def.papel].desc}">${PAPEIS[def.papel].nome}</span>
          <button class="uf-menu-btn" data-menu-toggle="${id}" title="Ações do tripulante" aria-label="Ações">⋮</button>
        </div>
        <div class="uf-hp" title="Pontos de vida"><i data-c="vidaBarra"></i><span data-c="vida"></span></div>
        <div class="uf-en" title="Energia: enche lutando (básico, skills e dano recebido); o ultimate sai com a barra cheia"><i data-c="enBarra"></i></div>
        <div class="uf-xp" title="Experiência: cada herói ganha XP pelo próprio nível, cheio perto do nível da caçada"><i data-c="xpBarra"></i></div>
        <div class="uf-atrib">
          <span>AP <b data-c="atk"></b> · DP <b data-c="dps"></b></span>
          <span class="uf-habs" data-c="habs"></span>
        </div>
        <span data-c="xpTexto" hidden></span><span data-c="marco" hidden></span>
      </div>
      <div class="uf-posbtns" data-c="posBtns" title="Posição na fila">
        <button type="button" data-posicao="1">1</button><button type="button" data-posicao="2">2</button><button type="button" data-posicao="3">3</button>
      </div>
      <div class="uf-acoes">
        <button class="h-btn" data-c="usar"></button>
        <button class="h-btn" data-kit="${id}">Kit</button>
      </div>
      <div class="trip-context-menu uf-ctx" id="menuTrip_${id}" hidden>
        <button type="button" data-kit="${id}">Ver ficha e talentos</button>
        <button type="button" data-fila="-1">Mover para frente</button>
        <button type="button" data-fila="1">Mover para trás</button>
        <button type="button" class="perigo" data-c-usar-menu="1">Escalar / Tirar</button>
      </div>`;

    const c = (nome) => raiz.querySelector(`[data-c="${nome}"]`);

    return {

      raiz,

      nivel: c('nivel'),

      vida: c('vida'),

      vidaBarra: c('vidaBarra'),

      atk: c('atk'),

      dps: c('dps'),

      marco: c('marco'),

      xpBarra: c('xpBarra'),
      enBarra: c('enBarra'),

      xpTexto: c('xpTexto'),

      usar: c('usar'),

      pos: c('pos'),

      posBtns: c('posBtns'),

      habs: c('habs'),

      estrelas: c('estrelas'),

      pontos: c('pontos'),

    };

  }

  function avisar(mensagem, tipo = '', ms = 2600) {

    clearTimeout(avisoTimer);

    texto(el.aviso, mensagem);

    el.aviso.className = `aviso ${tipo}`;

    el.aviso.hidden = false;

    avisoTimer = setTimeout(() => { el.aviso.hidden = true; }, ms);

  }

  function registrar(mensagem, tipo = '', icone = '') {

    const li = document.createElement('li');

    li.className = tipo;

    li.innerHTML = icone
      ? `<time>${hora()}</time><img class="chat-ico" src="${icone}" alt=""><span></span>`
      : `<time>${hora()}</time><span></span>`;

    li.lastChild.textContent = mensagem;

    const noFim = el.diario.scrollHeight - el.diario.scrollTop - el.diario.clientHeight < 8;

    el.diario.append(li);

    while (el.diario.childElementCount > MAX_DIARIO) el.diario.firstChild.remove();

    if (noFim) el.diario.scrollTop = el.diario.scrollHeight;

  }

  function processarEventos(estado, ev, lote) {

    const houveFalhaChefe = ev.some((e) => e.tipo === 'chefeFalhou');

    let abates = 0;

    let ganho = 0;

    let itens = 0;

    for (const e of ev) {

      switch (e.tipo) {

        case 'abate': {

          abates++;

          ganho += e.berries;

          let loot = berries(e.berries);

          if (e.drop) {

            itens++;

            const nome = `${nomeItem(e.drop)} (${RARIDADES_ITEM[e.drop.raridade].nome})`;

            loot += e.drop.vendido ? `, ${nome} — vendido por ${berries(e.drop.vendido)}, baú cheio` : `, ${nome}`;

          }

          if (e.bau) loot += `, ${rotuloBau(e.bau.set, e.bau.grau)}`;
          if (e.drop && !e.drop.vendido) avisoDrop(iconeItem(e.drop), nomeItem(e.drop), RARIDADES_ITEM[e.drop.raridade]?.cor, `Item obtido · ${RARIDADES_ITEM[e.drop.raridade]?.nome ?? ''}`);
          if (e.bau) avisoBau(e.bau);
          if (e.fragmento) {
            const c = CARDS_BOSS[e.fragmento];
            const rot = `${c?.art ?? 'do'} ${c?.nome ?? 'chefe'}`;
            avisoDrop(ICONE_PECA_CARTAZ, `Peça do cartaz ${rot}`, '#f2c14e', 'Fragmento');
            registrar(`Peça do cartaz ${rot}! Clique no aviso na tela ou no Mapa da Ilha para encaixar.`, 'cristal', ICONE_PECA_CARTAZ);
          }

          if (e.chefe) registrar(`Vitória contra ${nomeInimigo(e.id)}! Loot: ${loot}.`, 'chefe');

          else if (!lote || e.drop?.raridade === 'lendario' || e.bau?.grau === 'raro') registrar(`Você derrotou ${INIMIGOS[e.id].nome}. Loot: ${loot}.`, e.drop ? `item ${e.drop.raridade}` : '');

          break;

        }

        case 'diariaLiberada': {

          break;

        }

        case 'semanalCumprida': {

          const it = e.item ? ` · item ${BASES[e.item.base]?.nome ?? e.item.base} (${RARIDADES_ITEM[e.item.raridade]?.nome ?? e.item.raridade})${e.item.vendido ? ', baú cheio: vendido' : ''}` : '';
          registrar(`🏟️ Coliseu ${e.dif ?? ''}: ${INIMIGOS[e.id]?.nome ?? 'Chefe'} derrotado (+฿ ${e.berries.toLocaleString('pt-BR')} · +${e.moedas ?? 0} moedas de chefe${it}).`, 'cristal');

          break;

        }

        case 'compraColiseu': {
          const it = e.item ? ` (${BASES[e.item.base]?.nome ?? e.item.base}, ${RARIDADES_ITEM[e.item.raridade]?.nome ?? e.item.raridade})` : '';
          registrar(`🛒 Loja do Coliseu: ${e.nome}${it} por ${e.custo} moedas de chefe.`, 'cristal');
          break;
        }

        case 'diariaCumprida': {

          registrar(`👑 Diária cumprida: ${INIMIGOS[e.id]?.nome ?? 'Chefe'} (+฿ ${e.berries.toLocaleString('pt-BR')}).`, 'cristal');

          break;

        }

        case 'gachaLiberado':
          mostrarGachaLiberado(e.gemas, { abrirTaverna: () => acoes.abrirTaverna?.() });
          break;
        case 'primeiroBau':
          if (!lote) mostrarPrimeiroBau(e.bau, { abrirBaus: () => acoes.abrirBaus?.() });
          break;
        case 'vagaLiberada':
          registrar(`🏴‍☠️ Missão "${e.missao}" concluída! ${e.vaga}º lugar da tripulação liberado.`, 'cristal');
          break;
        case 'cristais': {

          if (e.motivo === 'bau' || e.motivo === 'evento') break;
          const motivo = { chefe: 'primeira vitória contra o chefe', semanal: 'chefe do Coliseu', loja: 'Loja do Coliseu', alvida: 'Alvida derrotada: use na Taverna para as 10 primeiras invocações' }[e.motivo] ?? '';
          registrar(`+${e.qtd} ${e.qtd > 1 ? 'gemas' : 'gema'}${motivo ? ` (${motivo})` : ''}.`, 'cristal');

          break;

        }

        case 'surgiu':

          if (e.chefe) {

            registrar(`${nomeInimigo(e.id)} apareceu!`, 'ruim');

            if (!lote) avisar(`Chefe: ${nomeInimigo(e.id)}!`, 'ruim');

          }

          break;

        case 'chefeDisponivel':

          const zcId = typeof ZONAS[e.zona]?.chefe === 'string' ? ZONAS[e.zona].chefe : ZONAS[e.zona]?.chefe?.id;

          registrar(`${nomeInimigo(zcId)} está à vista. Desafie o chefe para seguir viagem!`, 'chefe');

          break;

        case 'proximoChefe': {
          registrar(`Tripulação curada! Chefe ${e.n}/${e.total}: ${nomeInimigo(e.id)} entrou na luta!`, 'perigo');
          break;
        }

        case 'chefeFalhou': {

          const zcId = typeof ZONAS[estado.zonaAtual]?.chefe === 'string' ? ZONAS[estado.zonaAtual].chefe : ZONAS[estado.zonaAtual]?.chefe?.id;

          const nome = nomeInimigo(e.id ?? zcId);

          const motivo = e.motivo === 'tempo' ? 'O tempo acabou contra' : 'A tripulação caiu diante de';

          registrar(`${motivo} ${nome}. Treine a tripulação e tente de novo (auto-avançar desligado).`, 'ruim');

          if (!lote) avisar(e.motivo === 'tempo' ? 'Tempo esgotado!' : 'O chefe venceu!', 'ruim');

          break;

        }

        case 'ko':

          if (!lote) registrar(`${TRIPULANTES[e.id].curto} foi nocauteado!${e.xpPerdido > 0 ? ` (−${num(e.xpPerdido)} XP)` : ''}`, 'ruim');

          break;

        case 'derrota': {

          const nomeLugar = e.lugar || (estado.zonaAtual === -1 ? DEPOT.nome : (ZONAS[estado.zonaAtual]?.nome || 'alto-mar'));
          const xpPct = e.xpPct ?? 20;

          if (!houveFalhaChefe) registrar(`A tripulação foi abatida em ${nomeLugar} (−${xpPct}% da barra de XP) e retornou ao Black Market.`, 'ruim');
          if (!lote) mostrarDerrota(nomeLugar, xpPct);

          break;

        }

        case 'subiuNivel':

          if (!lote) { registrar(`${TRIPULANTES[e.id].curto} subiu para o Nv ${e.nivel}!`, 'bom'); mostrarNivel(e.id, e.nivel); }

          break;

        case 'novaHabilidade':

          registrar(`✨ ${TRIPULANTES[e.id].curto} aprendeu ${HABILIDADES[e.hab].nome}!`, 'bom');
          if (!lote) mostrarSkill(e.id, e.hab);

          break;

        case 'eventoInvasao': {
          const disp = e.gemasDisponiveis ?? GEMAS_INVASAO;
          const premioTxt = disp > 0
            ? `Defender vale ${Math.min(GEMAS_INVASAO, disp)} ${GEMAS_INVASAO > 1 ? 'gemas' : 'gema'}.`
            : 'Limite diário de gema atingido (vale baú + XP).';
          registrar(`🔥 ${ZONAS[e.zona].nome} Vá defender antes que seja tarde! ${premioTxt}`, 'ruim');

          avisar(`🔥 ${ZONAS[e.zona].nome}`, 'ruim', 4000);

          break;
        }

        case 'eventoVencido': {
          const gemaTxt = e.cristais > 0 ? `+${e.cristais} ${e.cristais > 1 ? 'gemas' : 'gema'}, ` : '';
          registrar(`🏆 Vila salva! ${gemaTxt}+${num(e.xp)} XP e ${e.bau ? `um ${rotuloBau(e.bau.set, e.bau.grau)}` : `um item ${e.item.raridade}`}.`, 'bom');

          avisar('🏆 A vila foi salva!', 'bom', 4000);

          break;
        }

        case 'eventoFalhou':

          registrar('A defesa falhou: os invasores fugiram com o saque.', 'ruim');

          break;

        case 'eventoPerdido':

          registrar('Ninguém foi defender a vila... os invasores saquearam e foram embora.', 'ruim');

          break;

        case 'bauSurgiu':

          if (!lote) registrar('📦 Um baú apareceu no mapa! Ele abre quando a tela estiver livre de inimigos.', 'cristal');

          break;

        case 'bauAberto': {

          const premio = e.berries ? `฿ ${num(e.berries)}` : e.xp ? `${num(e.xp)} XP para a tripulação` : e.cristais ? `+${e.cristais} ${e.cristais > 1 ? 'gemas' : 'gema'}`
            : e.bau ? `um ${rotuloBau(e.bau.set, e.bau.grau)}` : `um item ${e.item.raridade}`;

          registrar(`📦 Baú aberto: ${premio}!`, e.item ? `item ${e.item.raridade}` : 'bom');

          break;

        }

        case 'autoRecuou':

          if (!lote) registrar(`Inimigos fortes demais! A tripulação recuou para ${ZONAS[e.zona]?.nome} para treinar.`, 'ruim');

          break;

        case 'autoTentaDeNovo':

          if (!lote) registrar(`Tripulação mais forte: tentando ${ZONAS[e.zona]?.nome} de novo.`, 'bom');

          break;

        case 'zonaLiberada':

          registrar(`Nova zona liberada: ${ZONAS[e.zona]?.nome || 'Nova Ilha'}!`, 'bom');
          mostrarHuntDesbloqueada(e.zona);

          break;

        case 'mudouZona': {

          if (e.zona === -1) {

            registrar('A tripulação chegou ao Black Market.', 'bom');

            if (!lote && !e.teleporte) avisar('Going Merry', 'bom');

          } else {

            const nomeZona = ZONAS[e.zona]?.nome || 'Ilha';

            registrar(`A tripulação zarpou para ${nomeZona}.`);

            for (const id of estado.party) {
              const x = xpNaZona(estado, id, e.zona);
              if (!x.faixaTxt || (x.mult >= 1 && !x.teto)) continue;
              const nome = TRIPULANTES[id]?.curto ?? TRIPULANTES[id]?.nome ?? id;
              registrar(`⚠ ${nome} ganha ${Math.round(x.mult * 100)}% de XP aqui: ${x.motivo.replace(/:.*$/, '')}${x.teto ? ', com teto por abate' : ''}.`, 'ruim');
            }

            if (!lote) avisar(nomeZona);

          }

          break;

        }

        case 'arcoConcluido':

          registrar(GRAND_LINE_LIBERADA ? 'East Blue concluído! A Grand Line já está liberada.' : `East Blue concluído! A Grand Line inaugura em ${DATA_GRAND_LINE}.`, 'chefe');

          avisar('Arco concluído!', '', 4000);

          break;

        default:

          break;

      }

    }

    if (lote >= 20 && abates > 0) {

      registrar(`Enquanto a aba esteve parada (${duracao(lote)}): ${num(abates)} abates, +${berries(ganho)}${itens ? `, ${itens} ite${itens === 1 ? 'm' : 'ns'}` : ''}.`, 'bom');

    }

  }

  function atualizarTopo(estado) {

    texto(el.berries, num(estado.berries));

    texto(el.cristais, num(estado.gacha.cristais));

    const ultima = amostras[amostras.length - 1];

    if (!ultima || estado.tempo - ultima.t >= 1) {

      amostras.push({ t: estado.tempo, b: estado.berriesTotal });

      if (amostras.length > 61) amostras.shift();

    }

    const primeira = amostras[0];

    const fim = amostras[amostras.length - 1];

    const taxa = fim.t - primeira.t >= 5 ? (fim.b - primeira.b) / (fim.t - primeira.t) : 0;

    texto(el.taxa, `+${dec(taxa)} /s`);

  }

  const banner = {

    raiz: $('eventoBanner'), titulo: $('eventoTitulo'), sub: $('eventoSub'), botao: $('btnDefender'),

  };

  banner.botao?.addEventListener('click', () => acoes.defender?.());

  function atualizarEvento(estado) {

    const e = estado.evento;

    if (!banner.raiz) return;

    banner.raiz.hidden = !e;

    if (!e) return;

    const mmss = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
    const restGemas = gemasInvasaoRestantes(estado);
    const icGema = '<img class="gema" src="assets/ui/gema.png" alt="">';
    const premioHtml = restGemas > 0
      ? `${Math.min(GEMAS_INVASAO, restGemas)} ${icGema} ${GEMAS_INVASAO > 1 ? 'gemas' : 'gema'}`
      : `baú + XP (limite 1 ${icGema}/dia obtido)`;
    const subHtml = e.ativo
      ? `Invasores derrotados: ${e.abates}/${ZONAS[e.zona].meta} · ${mmss(e.resta)} · vale ${premioHtml}`
      : `${ZONAS[e.zona].sub} (${mmss(e.prazo)} para ir) · Prêmio: ${premioHtml}`;

    if (e.ativo) {

      texto(banner.titulo, ZONAS[e.zona].nome);

      if (banner.sub.dataset.html !== subHtml) {
        banner.sub.dataset.html = subHtml;
        banner.sub.innerHTML = subHtml;
      }

      banner.botao.hidden = true;

    } else {

      texto(banner.titulo, ZONAS[e.zona].nome);

      if (banner.sub.dataset.html !== subHtml) {
        banner.sub.dataset.html = subHtml;
        banner.sub.innerHTML = subHtml;
      }

      banner.botao.hidden = false;

    }

  }

  function atualizarZona(estado) {

    atualizarEvento(estado);

    const isDepot = estado.zonaAtual === -1;

    const zona = isDepot ? DEPOT : (ZONAS[estado.zonaAtual] ?? ZONAS[0]);

    const prog = isDepot ? { abates: 0, liberada: true, concluida: true } : (estado.zonas[estado.zonaAtual] ?? { abates: 0, liberada: true, concluida: false });

    const c = estado.campo;

    if (zonaMostrada !== estado.zonaAtual) {

      zonaMostrada = estado.zonaAtual;

      texto(el.zonaNome, zona.nome);

      texto(el.zonaSub, zona.sub);

      texto(el.zonaNivel, isDepot ? 'Base' : zona.evento ? '🔥 Evento' : zona.instancia ? '👑 Chefe' : `Nv ${zona.nivel[0]}–${zona.nivel[1]}`);

    }

    atualizarMissoes(estado, zona, isDepot);
    if (isDepot) { el.btnChefe.hidden = true; el.relogio.hidden = true; }

    const chefe = !isDepot && c.inimigos.find((e) => e.chefe);

    if (!isDepot) {

      const chefeAberto = zona.chefe && !zona.instancia && !prog.concluida;
      el.btnChefe.hidden = !chefeAberto;

      if (chefeAberto) {

        const cId = typeof zona.chefe === 'string' ? zona.chefe : zona.chefe?.id;

        let rotulo = `Desafiar ${INIMIGOS[cId]?.nome ?? 'Chefe'}`;

        if (chefe) rotulo = 'Chefe em combate!';
        else if (c.ondas) rotulo = `Onda ${c.ondas.atual + 1}/${c.ondas.total}`;

        else if (c.querChefe) rotulo = 'Chefe a caminho…';

        texto(el.btnChefe, rotulo);

        el.btnChefe.disabled = !podeDesafiarChefe(estado);

      }

    }

    el.relogio.hidden = !chefe;

    if (chefe) {

      texto(el.relogioNome, INIMIGOS[chefe.id].nome);

      largura(el.relogioBarra, c.timerChefe / TEMPO_CHEFE);

      texto(el.relogioTexto, `${Math.ceil(c.timerChefe)}s`);

    }

    if (c.recuo > 0) {

      const lugar = estado.zonaAtual === -1 ? DEPOT.nome : (ZONAS[estado.zonaAtual]?.nome || '');
      atualizarDerrota(Math.ceil(c.recuo), lugar);

    }

  }

  function atualizarRota(estado) {

    const assinatura = JSON.stringify([estado.zonaAtual, estado.zonas]);

    if (assinatura === assinaturaRota) return;

    assinaturaRota = assinatura;

    const isDepot = estado.zonaAtual === -1;

    const fronteira = estado.zonas.findLastIndex((z) => z.liberada);

    if (el.painelNavegacao) {

      const localTitulo = isDepot ? 'Black Market' : ZONAS[estado.zonaAtual]?.nome;

      const localSub = isDepot ? 'Lobby da tripulação' : `Nível ${ZONAS[estado.zonaAtual]?.nivel[0]}–${ZONAS[estado.zonaAtual]?.nivel[1]}`;

      el.painelNavegacao.innerHTML = `

        <div class="nav-status-bloco ${isDepot ? 'nav-depot' : 'nav-mar'}">

          <div class="nav-status-icone">${isDepot ? '⚓' : '🏝️'}</div>

          <div class="nav-status-info">

            <span class="nav-status-sub">${isDepot ? 'Ancorado em' : 'Explorando ilha'}</span>

            <b class="nav-status-titulo">${localTitulo}</b>

            <small class="nav-status-extra">${localSub}</small>

          </div>

        </div>

        <button class="btn btn-carta-nautica" id="btnAbrirCartaNautica" title="Abrir Mapa Mundi do East Blue (tecla M)">

          🗺️ Abrir Carta Náutica <kbd>M</kbd>

        </button>

        <div class="nav-acoes-rapidas">

          ${!isDepot ? `

            <button class="btn btn-secundario btn-retornar" data-voltar-navio="1" title="Voltar ao Going Merry para descansar e forjar">

              ⚓ Voltar ao Going Merry

            </button>

          ` : `

            <button class="btn btn-primario btn-zarpar-fronteira" data-zona="${fronteira}" title="Zarpar imediatamente para a ilha mais avançada">

              ⛵ Zarpar p/ ${ZONAS[fronteira]?.nome || 'Ilha'}

            </button>

          `}

        </div>

        <div class="nav-resumo-rotas">

          <span class="nav-resumo-titulo">Ilhas do East Blue:</span>

          <div class="nav-mini-rotas">

            <button class="nav-chip ${isDepot ? 'ativo' : ''}" data-voltar-navio="1" title="Going Merry (Porto Seguro)">

              ⚓ Navio

            </button>

            ${ZONAS.map((z, i) => {

              const liberada = estado.zonas[i]?.liberada;

              const atual = estado.zonaAtual === i;

              const concluida = estado.zonas[i]?.concluida;

              return `

                <button class="nav-chip ${atual ? 'ativo' : ''} ${concluida ? 'concluida' : ''}"

                        data-zona="${i}"

                        ${!liberada ? 'disabled' : ''}

                        title="${z.nome} (Nv ${z.nivel[0]}–${z.nivel[1]})">

                  ${!liberada ? '🔒 ' : (concluida ? '✓ ' : '')}${i + 1}. ${z.nome.split(' ')[0]}

                </button>

              `;

            }).join('')}

          </div>

        </div>

      `;

    }

    if (el.listaZonas) {

      const itens = ZONAS.map((zona, i) => {

        if (zona.evento || zona.instancia) return '';

        const prog = estado.zonas[i] || { abates: 0, liberada: false, concluida: false };

        const atual = i === estado.zonaAtual;

        let status;

        const libZ = prog.liberada;

        if (!libZ) status = '🔒 Bloqueada';

        else if (prog.concluida) status = `<span class="feito">✓ Concluída</span> · ${num(prog.abates)} abates`;

        else status = `${atual ? '▶ ' : ''}${Math.min(prog.abates, zona.meta)}/${zona.meta} abates`;

        const chefeId = typeof zona.chefe === 'string' ? zona.chefe : zona.chefe?.id;

        const chefe = chefeId && INIMIGOS[chefeId] ? ` · <span class="chefe-tag">Chefe: ${INIMIGOS[chefeId].nome}</span>` : '';

        return `

          <li><button class="zona${atual ? ' atual' : ''}" data-zona="${i}" ${prog.liberada ? '' : 'disabled'}>

            <span class="zona-mini" style="background-image:url(assets/chao/${zona.mapa.chao[0][0]}.png);filter:${zona.mapa.tom ?? 'none'}"></span>

            <span class="zona-info">

              <span class="zona-titulo">${i + 1}. ${zona.nome}</span>

              <span class="zona-status">Nv ${zona.nivel[0]}–${zona.nivel[1]} · ${status}${chefe}</span>

            </span>

          </button></li>`;

      });

      el.listaZonas.innerHTML = itens.join('');

    }

  }

  function atualizarParty(estado) {

    const assinatura = estado.party.join(',');

    if (assinatura === assinaturaParty) return;

    assinaturaParty = assinatura;

    const NOMES_BONUS = { atk: 'ATK', crit: 'crítico', vel: 'velocidade', reducao: 'redução', hp: 'HP' };

    el.sinergias.innerHTML = sinergiasAtivas(estado.party)

      .map((s) => {

        const bonus = Object.entries(s.bonus).map(([k, v]) => `+${Math.round(v * 100)}% ${NOMES_BONUS[k]}`).join(', ');

        return `<span class="sinergia" title="${s.desc}">⚓ ${s.nome} · ${bonus}</span>`;

      })

      .join('');

    estado.party.forEach((id, i) => {

      if (!linhas[id]) return;

      linhas[id].pos.textContent = `${i + 1}º`;
      linhas[id].posBtns.hidden = estado.party.length < 2;
      linhas[id].posBtns.querySelectorAll('button').forEach((bt) => {
        const n = Number(bt.dataset.posicao);
        bt.hidden = n > estado.party.length;
        bt.classList.toggle('ativo', n === i + 1);
      });

      el.tripulantes.append(linhas[id].raiz);

    });

    const vagas = vagasParty(estado);
    for (const m of MISSOES_VAGA) {
      if (m.vaga > TAMANHO_PARTY) continue;
      let d = cardsTrancados[m.vaga];
      if (m.vaga <= vagas) {
        if (d && !d.classList.contains('liberando')) {
          d.classList.add('liberando');
          setTimeout(() => { d.remove(); delete cardsTrancados[m.vaga]; }, 2200);
        }
        if (d) el.tripulantes.append(d);
        continue;
      }
      if (!d) d = cardsTrancados[m.vaga] = cardTrancado(m);
      el.tripulantes.append(d);
    }

    const emCampoModal = document.getElementById('emCampoModal');
    if (emCampoModal) {
      const podeTirar = estado.party.length > 1;
      emCampoModal.innerHTML = '<b>Em campo:</b>' + estado.party.map((id) => {
        const t = TRIPULANTES[id];
        return `<span class="ecm-item">${t?.curto ?? t?.nome ?? id}`
          + `<button type="button" class="ecm-tirar" data-tirar="${id}" ${podeTirar ? '' : 'disabled title="Precisa ficar pelo menos 1 em campo"'}>Tirar</button></span>`;
      }).join('');
    }
    for (const [id, l] of Object.entries(linhas)) {

      if (!estado.party.includes(id) && reservas) reservas.append(l.raiz);

    }

    for (const [id, l] of Object.entries(linhas)) {

      const emCampo = estado.party.includes(id);

      l.raiz.classList.toggle('em-campo', emCampo);

      delete l.usar.dataset.usar;

      delete l.usar.dataset.tirar;

      const btnMenuUsar = l.raiz.querySelector('[data-c-usar-menu]');

      if (!emCampo) {

        l.usar.textContent = TAMANHO_PARTY === 1 ? 'Usar' : 'Escalar';

        l.usar.dataset.usar = id;

        l.usar.disabled = !podeEscalar(estado, id);

        if (btnMenuUsar) {

          btnMenuUsar.textContent = 'Escalar para o campo';

          btnMenuUsar.disabled = !podeEscalar(estado, id);

        }

      } else if (estado.party.length > 1) {

        l.usar.textContent = 'Tirar';

        l.usar.dataset.tirar = id;

        l.usar.disabled = false;

        if (btnMenuUsar) {

          btnMenuUsar.textContent = 'Enviar para o navio';

          btnMenuUsar.disabled = false;

        }

      } else {

        l.usar.textContent = 'Em campo';

        l.usar.disabled = true;

        if (btnMenuUsar) {

          btnMenuUsar.textContent = 'Em campo (único)';

          btnMenuUsar.disabled = true;

        }

      }

    }

  }

  function atualizarTripulacao(estado) {

    for (const id of Object.keys(linhas)) {

      const def = TRIPULANTES[id];

      const t = estado.tripulantes[id];

      const l = linhas[id];

      const emCampo = estado.party.includes(id);

      const s = statsEfetivos(estado, id);

      const fracao = emCampo ? t.hp / s.hpMax : 1;

      const habs = t.habilidades.join(',');

      if (l.habs.dataset.habs !== habs) {

        l.habs.dataset.habs = habs;

        l.habs.innerHTML = t.habilidades

          .map((h) => `<img src="${iconeDe(HABILIDADES[h])}" alt="" title="${HABILIDADES[h].nome}">`)

          .join('');

      }

      const qtdEst = String(t.estrelas || 0);
      if (l.estrelas.dataset.estrelas !== qtdEst) {
        l.estrelas.dataset.estrelas = qtdEst;
        l.estrelas.innerHTML = estrelasHtml(t.estrelas || 0);
      }

      const livres = pontosLivres(estado, id);

      l.pontos.hidden = livres <= 0;

      if (livres > 0) texto(l.pontos, `+${livres}`);

      texto(l.nivel, t.nivel);

      let vida = `${num(t.hp)} / ${num(s.hpMax)}`;

      if (!emCampo) vida = `No navio · ${num(s.hpMax)} HP`;

      else if (t.ko > 0) vida = `K.O. — volta em ${Math.ceil(t.ko)}s`;

      texto(l.vida, vida);

      largura(l.vidaBarra, fracao);

      l.raiz.classList.toggle('critica', emCampo && fracao <= 0.3);

      texto(l.atk, num(s.atk));

      texto(l.dps, dec(s.dps));

      texto(l.marco, `Nv ${proximoMarco(t.nivel)}: dano x2`);

      l.raiz.classList.toggle('ko', emCampo && t.ko > 0);

      const en = t.energia ?? ENERGIA_INICIAL;
      l.enBarra.style.width = `${(en / ENERGIA_MAX) * 100}%`;
      const ult = HABILIDADES[(KITS[id] ?? []).find((k) => HABILIDADES[k]?.ultimate)];
      const sobreUlt = !ult ? 'sem ultimate' : liberada(ult, t.nivel) ? `${ult.nome} sai com a barra cheia` : `ultimate ${ult.nome} libera no Nv ${nivelDe(ult)}`;
      l.enBarra.parentElement.title = `Energia ${Math.round(en)} / ${ENERGIA_MAX} · ${sobreUlt}`;
      const precisa = xpParaSubir(t.nivel);

      l.xpBarra.style.width = `${Math.min(100, ((t.xp ?? 0) / precisa) * 100)}%`;

      const xz = emCampo && estado.zonaAtual >= 0 && !estado.viagem ? xpNaZona(estado, id, estado.zonaAtual) : null;
      const xpRuim = !!xz && (xz.mult <= 0.1 || xz.teto);
      const xpMeio = !!xz && !xpRuim && xz.mult < 1;
      const chaveXp = xz ? `${xz.mult}|${xz.teto}|${xz.faixaTxt}` : '';
      if (l.chaveXp !== chaveXp) {
        l.chaveXp = chaveXp;
        const caixa = l.xpBarra.parentElement;
        caixa.classList.toggle('xp-meio', xpMeio);
        caixa.classList.toggle('xp-ruim', xpRuim);
        caixa.dataset.xp = xpMeio || xpRuim ? `XP ${Math.round(xz.mult * 100)}%` : '';
        caixa.title = xz?.faixaTxt ? `Experiência · ${xz.motivo}` : 'Experiência: cada herói ganha XP pelo próprio nível, cheio perto do nível da caçada';
      }

      texto(l.xpTexto, `XP ${num(Math.floor(t.xp ?? 0))} / ${num(precisa)}`);

    }

  }

  const marcosCelebrados = new Set();
  let timerSucessoMissao = null;
  let timerSucessoSaida = null;

  function limparSucessoMissao() {
    clearTimeout(timerSucessoMissao);
    clearTimeout(timerSucessoSaida);
    timerSucessoMissao = null;
    timerSucessoSaida = null;
    if (el.questCard) el.questCard.classList.remove('quest-completa', 'quest-saindo');
    if (el.missaoSucessoOverlay) el.missaoSucessoOverlay.hidden = true;
  }

  function dispararSucessoMissao() {
    limparSucessoMissao();
    if (el.questCard) el.questCard.classList.add('quest-completa');
    if (el.missaoSucessoOverlay) {
      el.missaoSucessoOverlay.hidden = false;
      const banner = el.missaoSucessoOverlay.querySelector('.mq-sucesso-banner');
      if (banner) {
        banner.style.animation = 'none';
        banner.offsetWidth;
        banner.style.animation = '';
      }
    }
    timerSucessoMissao = setTimeout(() => {
      if (el.questCard) el.questCard.classList.add('quest-saindo');
      timerSucessoSaida = setTimeout(limparSucessoMissao, 340);
    }, 2800);
  }

  const ICONE_ALVO_SVG = '<svg class="mq-icone-alvo" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="4.5" r="3"/><path d="M2.5 14.5c0-3 2.5-5 5.5-5s5.5 2 5.5 5z"/></svg>';

  function atualizarMissoes(estado, zona, isDepot) {
    let melhor = null;
    for (const [id] of isDepot ? [] : (zona.inimigos ?? [])) {
      const def = BESTIARIO[id];
      if (!def) continue;
      const idx = def.marcos.findIndex((_, k) => !marcoResgatado(estado, id, k));
      if (idx < 0) continue;
      const abates = abatesDoInimigo(estado, id);
      const meta = def.marcos[idx].abates;
      const item = { id, idx, abates, meta, nome: def.nome, pronto: abates >= meta, falta: meta - abates };
      if (!melhor || (item.pronto && !melhor.pronto) || (item.pronto === melhor.pronto && item.falta < melhor.falta)) melhor = item;
    }
    if (melhor) {
      el.progressoRotulo.innerHTML = `Derrote <span class="mq-alvo">${melhor.nome}</span>`;
      el.progressoTexto.innerHTML = `${ICONE_ALVO_SVG}${num(Math.min(melhor.abates, melhor.meta))}/${num(melhor.meta)}`;
      largura(el.progressoBarra, melhor.abates / melhor.meta);
      el.progressoBarra.parentElement.classList.toggle('cheia', melhor.pronto);
      el.btnResgatar.hidden = !melhor.pronto;
      el.btnResgatar.dataset.inimigo = melhor.id;
      el.btnResgatar.dataset.marco = melhor.idx;
      const m = BESTIARIO[melhor.id].marcos[melhor.idx];
      texto(el.btnResgatar, `Resgatar: ${[m.cristais && `${m.cristais} cristais`, m.berries && `฿ ${num(m.berries)}`].filter(Boolean).join(' + ')}`);
      if (melhor.pronto) {
        const chaveMarco = `${melhor.id}:${melhor.idx}`;
        if (!marcosCelebrados.has(chaveMarco)) {
          marcosCelebrados.add(chaveMarco);
          dispararSucessoMissao();
        }
      }
    } else {
      texto(el.progressoRotulo, isDepot ? 'Bestiário: vá caçar numa ilha' : 'Bestiário: marcos desta área completos');
      texto(el.progressoTexto, '');
      largura(el.progressoBarra, isDepot ? 0 : 1);
      el.btnResgatar.hidden = true;
    }

    const prox = proximaZona(estado.zonaAtual);
    if (prox === null) {
      texto(el.nivelRotulo, GRAND_LINE_LIBERADA ? 'Fim da rota por enquanto' : `Grand Line · ${DATA_GRAND_LINE}`);
      texto(el.nivelTexto, GRAND_LINE_LIBERADA ? '' : '🔒 Em breve');
      largura(el.nivelBarra, 1);
      el.btnProxArea.hidden = true;
      return;
    }
    const alvo = nivelLibera(ZONAS[prox]);
    const maior = Math.max(1, ...estado.party.map((id) => estado.tripulantes[id].nivel));
    const livre = estado.zonas[prox].liberada;
    const bloq = !livre ? chefeBloqueandoZona(estado, prox) : null;
    const nomeChefeBloq = bloq ? (INIMIGOS[bloq.chefeId]?.nome ?? 'o chefe') : null;
    el.nivelRotulo.innerHTML = livre
      ? `<span class="mq-alvo">${ZONAS[prox].nome}</span> liberada!`
      : bloq && maior >= alvo
        ? `Próxima: <span class="mq-alvo">${ZONAS[prox].nome}</span> (derrote ${nomeChefeBloq})`
        : `Próxima: <span class="mq-alvo">${ZONAS[prox].nome}</span>`;
    texto(el.nivelTexto, bloq && maior >= alvo ? `Derrote ${nomeChefeBloq}` : `Nv ${num(Math.min(maior, alvo))}/${num(alvo)}`);
    largura(el.nivelBarra, Math.min(1, maior / alvo));
    el.nivelBarra.parentElement.classList.toggle('cheia', livre);
    el.btnProxArea.hidden = !livre;
    el.btnProxArea.dataset.zona = prox;
    texto(el.btnProxArea, `Ir para ${ZONAS[prox].nome}`);
  }

  function atualizarBarra(estado) {

    const assinatura = JSON.stringify(estado.party.map((id) => [id, estado.tripulantes[id].habilidades]));

    if (assinatura !== assinaturaBarra) {

      assinaturaBarra = assinatura;

      slots = [];

      el.barraHabs.replaceChildren();

      const novoSlot = (id, hab, habId, icone, titulo, classe) => {
        const slot = document.createElement('div');
        slot.className = `ab-slot ${classe}`;
        slot.title = titulo;
        const tag = hab?.ultimate ? '<span class="ab-ener" title="Ultimate">⚡</span>' : '';
        if (hab?.ultimate) slot.title += ' · ultimate: sai com a barra de energia cheia';
        slot.innerHTML = `<img src="${icone}" alt=""><span class="ab-sombra"></span><b class="ab-num"></b>${tag}${classe === 'passiva' ? '<span class="ab-tecla">P</span>' : ''}`;
        slots.push({ id, habId, hab, raiz: slot, sombra: slot.querySelector('.ab-sombra'), numero: slot.querySelector('.ab-num') });
        return slot;
      };
      for (const id of estado.party) {
        const def = TRIPULANTES[id];
        const basico = BASICOS[id] ?? { nome: 'Ataque', icone: null };
        const linha = document.createElement('div');
        linha.className = 'ab-linha';
        linha.innerHTML = `<img class="ab-ret" src="${def.retrato}" alt="${def.curto}" title="${def.nome}: ver ficha" data-kit="${id}">`;
        linha.append(novoSlot(id, null, null, iconeDe({ icone: basico.icone, efeito: def.golpe?.efeito }), `${basico.nome} (${def.curto}) — ataque básico`, 'basico'));
        for (const habId of estado.tripulantes[id].habilidades) {
          const hab = HABILIDADES[habId];
          const passiva = hab.tipo === 'passiva';
          linha.append(novoSlot(id, hab, habId, iconeDe(hab), `${hab.nome} (${def.curto})${passiva ? ' [Passiva]' : hab.ultimate ? '' : ` — recarga ${+(hab.recarga * REGRAS.recargaGlobal).toFixed(1)}s`}`, passiva ? 'passiva' : ''));
        }
        for (const habId of KITS[id] ?? []) {
          const hab = HABILIDADES[habId];
          if (!hab || estado.tripulantes[id].habilidades.includes(habId) || liberada(hab, estado.tripulantes[id].nivel)) continue;
          const slot = document.createElement('div');
          slot.className = 'ab-slot trancada';
          slot.dataset.trava = `${hab.nome} · libera no Nv ${nivelDe(hab)}${hab.ultimate ? ' · ultimate (sai com a barra de energia cheia)' : ''}`;
          slot.innerHTML = `<img src="${iconeDe(hab)}" alt=""><span class="ab-cadeado">🔒</span><b class="ab-nv">${nivelDe(hab)}</b>`;
          linha.append(slot);
        }
        el.barraHabs.append(linha);
      }
    }

    const mods = {};

    for (const s of slots) {

      const t = estado.tripulantes[s.id];

      const ko = t.ko > 0;

      s.raiz.classList.toggle('ko', ko);

      let total, resta;

      if (!s.hab) {

        total = statsEfetivos(estado, s.id).intervalo;

        resta = Math.max(0, total - (t.timer ?? 0));

      } else {

        if (s.hab.tipo === 'passiva') continue;

        mods[s.id] ??= modificadores(estado, s.id);

        if (s.hab.ultimate) {
          total = custoUltimate(mods[s.id].hab[s.habId]);
          resta = Math.max(0, total - (t.energia ?? ENERGIA_INICIAL));
        } else {
          total = s.hab.recarga * mods[s.id].hab[s.habId].recargaMult * REGRAS.recargaGlobal;
          resta = t.recargas[s.habId] ?? 0;
        }

      }

      const fracao = Math.max(0, Math.min(1, resta / total));

      const graus = `${(fracao * 360).toFixed(1)}deg`;

      if (s.sombra.style.getPropertyValue('--cd') !== graus) s.sombra.style.setProperty('--cd', graus);

      texto(s.numero, resta > 0.05 && !s.hab?.ultimate ? (resta >= 10 ? Math.ceil(resta) : resta.toFixed(1)) : '');

      s.raiz.classList.toggle('pronta', resta <= 0.05 && !ko);

      s.raiz.classList.toggle('ativa', !!s.hab && t.buffs.some((b) => b.hab === s.habId));

    }

    const capT = estado.tripulantes[estado.party[0]];
    if (capT) {
      const fracaoXp = Math.min(1, (capT.xp ?? 0) / xpParaSubir(capT.nivel));
      texto(el.capNivel, capT.nivel);
      texto(el.capExp, `${(fracaoXp * 100).toFixed(1)}%`);
      largura(el.capXp, fracaoXp);
    }
  }

  function atualizarCardBossHud(estado) {
    const btn = el.hudCardBoss;
    if (!btn) return;
    const pend = chefeComPendentes(estado, chefeDaZona(estado.zonaAtual));
    const sig = pend ? `${pend.heroi}|${pend.pendentes}|${pend.encaixados}|${pend.total}` : '';
    if (sig === assinaturaFragHud) return;
    assinaturaFragHud = sig;
    if (!pend || !CARDS_BOSS[pend.heroi]) {
      btn.hidden = true;
      return;
    }
    const c = CARDS_BOSS[pend.heroi];
    btn.hidden = false;
    btn.dataset.heroi = pend.heroi;
    btn.classList.toggle('completa', pend.vaiCompletar);
    btn.title = `Clique para encaixar ${pend.pendentes} peça${pend.pendentes > 1 ? 's' : ''} em cascata`;
    btn.innerHTML = `
      <img class="hfc-ico" src="${ICONE_PECA_CARTAZ}" alt="">
      <span class="hfc-txt">
        <small>${pend.vaiCompletar ? 'CARTAZ PRONTO!' : 'PEÇAS DO CHEFE'}</small>
        <b>${c.nome} · ${pend.encaixados} ➔ ${pend.encaixados + pend.pendentes}/${pend.total}</b>
        <span>${pend.vaiCompletar ? 'Clique para revelar o chefe' : 'Clique para encaixar'}</span>
      </span>
      <span class="hfc-qtd">+${pend.pendentes}</span>`;
  }

  function atualizar(estado, ev, lote) {

    processarEventos(estado, ev, lote);

    atualizarTopo(estado);

    atualizarZona(estado);

    atualizarRota(estado);

    atualizarCardBossHud(estado);

    reconstruirElenco(estado);

    atualizarParty(estado);

    atualizarTripulacao(estado);

    atualizarBarra(estado);

  }

  return {

    montar,

    atualizar,

    registrar,

    avisar,

    statusSave: (msg) => texto(el.statusSave, msg),

  };

}

function avisoDrop(src, texto, cor = '#d6d6d6', tag = 'Drop') {
  let pilha = document.getElementById('dropsPilha');
  if (!pilha) {
    pilha = document.createElement('div');
    pilha.id = 'dropsPilha';
    document.body.append(pilha);
  }
  const el = document.createElement('div');
  el.className = 'loot-toast';
  el.style.setProperty('--cor-rar', cor);
  el.innerHTML = `<div class="loot-toast-icone"><img src="${src}" alt=""></div>
    <div class="loot-toast-txt"><span class="loot-toast-tag"></span><strong class="loot-toast-nome"></strong></div>`;
  el.querySelector('.loot-toast-tag').textContent = tag;
  el.querySelector('.loot-toast-nome').textContent = texto;
  pilha.append(el);
  while (pilha.children.length > 3) pilha.firstChild.remove();
  setTimeout(() => el.remove(), 3000);
}

function avisoBau(bau) {
  const g = GRAUS_BAU[bau.grau];
  avisoDrop(`assets/equip/bau_${bau.set}.png`, `Baú · ${nomeIlhaBau(bau.set)}`, g?.cor,
    `Baú obtido · ${g?.nome.replace(/^Baú /, '') ?? ''}`);
}

const cardsTrancados = {};
function cardTrancado(m) {
  const miolo = `
      <div class="uf-ret raridade-r"><div class="uf-ret-circulo"></div>
        <img src="assets/bordas/borda_r.png" alt="" class="uf-ret-borda" draggable="false"></div>
      <div class="uf-info">
        <div class="uf-topo"><span class="uf-nome">&nbsp;</span></div>
        <div class="uf-hp"><i style="width:0"></i><span></span></div>
        <div class="uf-en"><i style="width:0"></i></div>
        <div class="uf-xp"><i style="width:0"></i></div>
      </div>`;
  const fenda = '50,0 47,22 54,41 46,60 53,80 48,100';
  const d = document.createElement('div');
  d.className = 'uf-trancado';
  d.title = `Complete a missão "${m.nome}" para liberar o ${m.vaga}º lugar da tripulação`;
  d.innerHTML = `
    <div class="uf-partes">
      <article class="uf uf-metade esq">${miolo}</article>
      <article class="uf uf-metade dir">${miolo}</article>
      <svg class="uf-fenda" viewBox="0 0 100 100" preserveAspectRatio="none">
        <polyline points="${fenda}" class="escura"/><polyline points="${fenda}" class="clara"/>
      </svg>
    </div>
    <b class="uf-missao">${m.nome}</b>
    <i class="uf-holo"></i>`;
  return d;
}
