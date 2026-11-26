import { TRIPULANTES, PAPEIS } from '../dados/tripulacao.js';
import { HABILIDADES, KITS, MAX_EQUIPADAS, arvoreDe, liberada, nivelDe } from '../dados/habilidades.js';
import { BASES, SLOTS, TIPOS_ITEM, RARIDADES_ITEM, NOMES_ATRIBUTO, BONUS_REFINO, BAU } from '../dados/itens.js';
import { SETS } from '../dados/sets.js';
import { ESTRELAS_MAX, BONUS_ESTRELA } from '../dados/gacha.js';
import { statsEfetivos, pontosTotais } from '../motor/habilidades.js';
import { custoUltimate } from '../dados/energia.js';
import { itemPorUid, donoDoItem, valorVenda, poderItem, pontosDoItem } from '../motor/itens.js';
import { PODER_EQUIP } from '../dados/balanceamento.js';
import { baseReforma, REGRAS } from '../motor/formulas.js';
import { custoProximaEstrela } from '../motor/gacha.js';
import { podeComprarTalento, pontosLivres } from '../motor/acoes.js';
import { num, dec, estrelasHtml } from './formato.js';

const CARDS_FIGMA = {};

export function obterSetDoItem(item) {
  return SETS[BASES[item?.base]?.set] ?? null;
}

const fmtBonus = (stats) => Object.entries(stats).map(([k, v]) =>
  `+${Math.round(v * 100)}% ${NOMES_ATRIBUTO[k] ?? k}`).join(', ');

export function painelSet(set, qtd) {
  const linhas = Object.entries(set.bonus).map(([req, st]) =>
    `<span class="${qtd >= Number(req) ? 'efeito-ativo' : 'efeito-inativo'}"><b>${req} peças</b> ${set.textos?.[req] ?? fmtBonus(st)}</span>`).join('');
  return `<div class="set-card${qtd >= 6 ? ' set-4p-ativo' : qtd >= 2 ? ' set-2p-ativo' : ''}">
    <div class="set-nome-linha"><b>Set ${set.nome}</b><span class="set-qtd">${qtd}/6</span></div>
    <div class="set-efeitos">${linhas}</div></div>`;
}

const TIPOS = {
  golpe: 'Golpe',
  area: 'Área',
  cura: 'Cura',
  buff: 'Fortalecer',
  defesa: 'Defesa',
  passiva: 'Passiva',
};

const ROMANO = ['', 'I', 'II', 'III'];

const ICONE_PASSIVA = { crit: 1876, atk: 1036, roubo: 1025, reducao: 1009, esquiva: 1000, berries: 1880 };

export function iconeDe(hab) {
  if (hab.icone) return `assets/habilidades/${hab.icone}.png`;
  if (hab.efeito) return `assets/icones/${hab.efeito}.png`;
  const chave = Object.keys(ICONE_PASSIVA).find((k) => hab[k]);
  return `assets/icones/${ICONE_PASSIVA[chave] ?? 9}.png`;
}

const pct = (v) => `${Math.round(v * 100)}%`;
const tiles = (n) => `${n} tile${n > 1 ? 's' : ''}`;

export function descrever(hab, h = { potencia: 1, recargaMult: 1, raio: 0, duracaoMult: 1, atordoa: 0 }) {
  const atordoa = hab.atordoa ? `, atordoando por ${dec(hab.atordoa + h.atordoa)}s` : '';
  const duracao = hab.duracao ? `${dec(hab.duracao * h.duracaoMult)}s` : '';
  const depois = hab.depois?.silencio ? ` Depois fica ${hab.depois.encolhe ? 'pequeno e ' : ''}sem habilidades por ${dec(hab.depois.silencio)}s.` : '';
  switch (hab.tipo) {
    case 'golpe':
      return `Causa ${pct(hab.mult * h.potencia)} do ATK num alvo a até ${tiles(hab.alcance)}${atordoa}.${depois}`;
    case 'area': {
      let extra = hab.executa ? ' Quanto menos vida o alvo tiver, mais dano (até o dobro).' : '';
      if (hab.empurra) extra += ` Empurra ${tiles(hab.empurra)}.`;
      if (hab.lento) extra += ` Deixa lento por ${dec(hab.lento)}s.`;
      if (hab.impacto >= 2) extra += ` O corte só sai ${dec(hab.impacto)}s depois.`;
      if (hab.reforco) extra += ` Com ${HABILIDADES[hab.reforco.buff]?.nome ?? 'o buff'} ativo, +${hab.reforco.raio} de raio.`;
      extra += depois;
      const vezes = hab.golpes > 1 ? ` ${hab.golpes} vezes` : '';
      if (hab.forma === 'linha') {
        const faixa = hab.largura ? `numa faixa de ${hab.largura * 2 + 1} de largura e ${tiles(hab.comprimento + h.raio)}` : `numa linha de ${tiles(hab.comprimento + h.raio)}`;
        return `Causa ${pct(hab.mult * h.potencia)} do ATK${vezes} em todos ${faixa} à frente${atordoa}.${extra}`;
      }
      if (hab.centro === 'campo') return `Causa ${pct(hab.mult * h.potencia)} do ATK em todos dentro da Room${atordoa}.${extra}`;
      const onde = hab.centro === 'si' ? 'ao seu redor' : `em volta do alvo (alcance ${hab.alcance})`;
      if (!hab.raio && hab.centro === 'alvo') return `Causa ${pct(hab.mult * h.potencia)} do ATK${vezes} no alvo (alcance ${hab.alcance})${atordoa}.${extra}`;
      return `Causa ${pct(hab.mult * h.potencia)} do ATK${vezes} em todos a ${tiles(hab.raio + h.raio)} ${onde}${atordoa}.${extra}`;
    }
    case 'cura':
      return hab.alvo === 'todos'
        ? `Cura toda a tripulação em ${pct(hab.pct * h.potencia)} do HP.`
        : `Cura o aliado mais ferido em ${pct(hab.pct * h.potencia)} do HP.`;
    case 'buff': {
      const partes = [];
      if (hab.atk) partes.push(`+${pct(hab.atk * h.potencia)} de ATK`);
      if (hab.vel) partes.push(`+${pct(hab.vel * h.potencia)} de velocidade`);
      if (hab.reducao) partes.push(`-${pct(hab.reducao * h.potencia)} de dano recebido`);
      if (hab.invulneravel) partes.push('invulnerável');
      const quem = hab.alvo === 'party' ? ' para toda a tripulação' : '';
      if (hab.campo) {
        return `Cria um círculo de ${tiles(hab.campo.raio)} de raio por ${duracao}: as skills dele dão ${hab.campo.dano}x de dano em quem está dentro.`;
      }
      return `${partes.join(' e ')}${quem} por ${duracao}.`;
    }
    case 'defesa': {
      if (hab.invulneravel) {
        return `Fica invulnerável por ${duracao}${hab.reflete ? ' e devolve os golpes a quem atacar' : ''}.`;
      }
      const quem = hab.alvo === 'party' ? ' de toda a tripulação' : '';
      const provoca = hab.provoca ? ` e provoca inimigos a até ${tiles(hab.provoca)}` : '';
      return `Reduz o dano recebido${quem} em ${pct(Math.min(0.8, hab.reducao * h.potencia))} por ${duracao}${provoca}.`;
    }
    case 'passiva': {
      const p = h.potencia;
      if (hab.crit) return `+${pct(hab.crit * p)} de chance de crítico.`;
      if (hab.atk) return `+${pct(hab.atk * p)} de ATK.`;
      if (hab.roubo) return `Recupera ${pct(hab.roubo * p)} do dano causado como HP.`;
      if (hab.reducao) return `Recebe ${pct(hab.reducao * p)} a menos de dano.`;
      if (hab.esquiva) return `${pct(Math.min(0.5, hab.esquiva * p))} de chance de esquivar golpes.`;
      if (hab.berries) return `+${pct(hab.berries * p)} de chance de baú para a tripulação.`;
      if (hab.nakama) return `+${pct(hab.nakama * p)} de ATK para cada chapéu de palha nocauteado na party.`;
      return '';
    }
    default:
      return '';
  }
}

export function textoAtributos(item, heroi = null, nivel = null) {
  const refMult = 1 + (item.refino ?? 0) * BONUS_REFINO;
  const fixos = PODER_EQUIP.ligado ? pontosDoItem(item, nivel) : null;
  const def = heroi ? TRIPULANTES[heroi] : null;
  const base = (k) => (def ? baseReforma(def, k) : PODER_EQUIP.ref[k]);
  return Object.entries(item.stats)
    .map(([k, v]) => {
      if (fixos && k === 'atkPct') return `+${num(Math.max(1, Math.round(fixos.atk * base('atk'))))} ${NOMES_ATRIBUTO[k]}`;
      if (fixos && k === 'hpPct') return `+${num(Math.max(1, Math.round(fixos.hp * base('hp'))))} ${NOMES_ATRIBUTO[k]}`;
      return `+${((v * refMult) * 100).toFixed(1).replace('.', ',').replace(',0', '')}% ${NOMES_ATRIBUTO[k]}`;
    })
    .join(' · ');
}

export function nomeItem(item) {
  return BASES[item.base].nome;
}

export function iconeItem(item) {
  return `assets/equip/${BASES[item.base].sprite}.png`;
}

export function criarFicha(acoes) {
  const raiz = document.getElementById('ficha');
  const titulo = document.getElementById('fichaTitulo');
  const corpo = document.getElementById('fichaCorpo');
  let heroi = null;
  let assinatura = '';
  let slotAberto = null;
  let focoAnterior = null;

  raiz.addEventListener('click', (e) => {
    if (e.target === raiz || e.target.closest('#fichaFechar')) {
      fechar();
      return;
    }
    const b = e.target.closest('button');
    if (!b || b.disabled || !heroi) return;
    if (b.dataset.hab) acoes.equipar(heroi, b.dataset.hab);
    else if (b.dataset.no) acoes.talento(heroi, b.dataset.no);
    else if (b.dataset.resetar !== undefined) acoes.resetar(heroi);
    else if (b.dataset.evoluir !== undefined) acoes.evoluir(heroi);
    else if (b.dataset.slot) {
      slotAberto = slotAberto === b.dataset.slot ? null : b.dataset.slot;
      assinatura = '';
    } else if (b.dataset.vestir) acoes.equiparItem(heroi, Number(b.dataset.vestir));
    else if (b.dataset.despir) acoes.desequiparItem(heroi, b.dataset.despir);
    else if (b.dataset.vender) acoes.venderItem(Number(b.dataset.vender));
    else if (b.dataset.venderComuns !== undefined) acoes.venderComuns();
    else if (b.dataset.irForja !== undefined) {
      fechar();
      acoes.forja?.();
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !raiz.hidden) fechar();
  });

  function abrir(id) {
    heroi = id;
    assinatura = '';
    slotAberto = null;
    focoAnterior = document.activeElement;
    raiz.hidden = false;
    document.getElementById('fichaFechar').focus();
  }

  function fechar() {
    raiz.hidden = true;
    heroi = null;
    focoAnterior?.focus?.();
  }

  function atualizar(estado) {
    if (!heroi) return;
    const t = estado.tripulantes[heroi];
    const nova = JSON.stringify([
      t.nivel, t.habilidades, t.talentos, t.estrelas, t.fragmentos, t.equip, slotAberto,
      estado.inventario.length, estado.itemUid, estado.party.includes(heroi),
    ]);
    if (nova === assinatura) return;
    assinatura = nova;
    desenhar(estado);
  }

  function desenhar(estado) {
    const id = heroi;
    const def = TRIPULANTES[id];
    const t = estado.tripulantes[id];
    const s = statsEfetivos(estado, id);
    const livres = pontosLivres(estado, id);
    const total = pontosTotais(t);
    titulo.textContent = `${def.nome} — Habilidades, equipamento e talentos`;

    const custoEstrela = custoProximaEstrela(t);
    const estrelas = estrelasHtml(t.estrelas, ESTRELAS_MAX);
    const evolucao = custoEstrela === null
      ? '<span class="estrela-max">Estrelas no máximo</span>'
      : `<span class="frag"><img src="assets/ui/fragmento.png" alt="">${t.fragmentos}/${custoEstrela}</span>
         <button class="btn" data-evoluir ${t.fragmentos >= custoEstrela ? '' : 'disabled'}
           title="+${BONUS_ESTRELA * 100}% de ATK e HP e +1 ponto de talento">Evoluir</button>`;

    const espacos = Object.entries(SLOTS).map(([slot, defSlot]) => {
      const item = itemPorUid(estado, t.equip[slot]);
      const aberto = slotAberto === slot;
      if (!item) {
        const iconePadrao = TIPOS_ITEM[defSlot.tipo]?.icone ? `assets/equip/${TIPOS_ITEM[defSlot.tipo].icone}.png` : '';
        return `<button class="espaco vazio${aberto ? ' aberto' : ''}" data-slot="${slot}" title="${defSlot.nome} (vazio)">
          <div class="espaco-icone-wrap">
            <img class="espaco-icone espaco-fantasma" src="${iconePadrao}" alt="${defSlot.nome}">
          </div>
          <span class="espaco-texto"><b>${defSlot.nome}</b><small>vazio</small></span>
        </button>`;
      }
      const refBadge = item.refino > 0 ? `<span class="badge-refino">+${item.refino}</span>` : '';
      const baseDef = BASES[item.base];
      const exclusivoTag = baseDef?.heroi === id ? '<span class="item-tag-exclusivo" title="Item exclusivo do herói">★</span>' : '';
      const setDoItem = obterSetDoItem(item);
      const setTag = setDoItem ? ` <span class="tag-set">[${setDoItem.nome}]</span>` : '';
      return `<button class="espaco ${item.raridade}${aberto ? ' aberto' : ''}" data-slot="${slot}" title="${nomeItem(item)}">
        <div class="espaco-icone-wrap">
          <img class="espaco-icone" src="${iconeItem(item)}" alt="">
          ${refBadge}
        </div>
        <span class="espaco-texto">
          <b>${nomeItem(item)}${item.refino ? ` +${item.refino}` : ''} ${exclusivoTag}${setTag}</b>
          <small>${textoAtributos(item, id, estado.tripulantes[id]?.nivel)}</small>
        </span>
      </button>`;
    }).join('');

    let lista = '';
    if (slotAberto) {
      const tipoSlot = SLOTS[slotAberto]?.tipo;
      const itens = estado.inventario
        .filter((i) => BASES[i.base]?.tipo === tipoSlot)
        .sort((a, b) => poderItem(b, estado.tripulantes[id]?.nivel) - poderItem(a, estado.tripulantes[id]?.nivel));
      const linhas = itens.map((item) => {
        const dono = donoDoItem(estado, item.uid);
        const meu = dono === id;
        const baseDef = BASES[item.base];
        const exclusivoOutro = baseDef?.heroi && baseDef.heroi !== id;
        const exclusivoMeu = baseDef?.heroi === id;
        const setDoItem = obterSetDoItem(item);
        const setTag = setDoItem ? ` <span class="tag-set">[${setDoItem.nome}]</span>` : '';

        let acao = '';
        if (meu) {
          acao = `<button class="btn" data-despir="${slotAberto}">Remover</button>`;
        } else if (exclusivoOutro) {
          acao = `<button class="btn" disabled title="Exclusivo de ${TRIPULANTES[baseDef.heroi]?.nome}">Exclusivo (${TRIPULANTES[baseDef.heroi]?.curto})</button>`;
        } else if ((estado.tripulantes[id]?.nivel ?? 0) < (item.nivelReq ?? 1)) {
          acao = `<button class="btn" disabled title="Nível necessário para equipar">Requer Nv ${item.nivelReq}</button>`;
        } else {
          acao = `<button class="btn" data-vestir="${item.uid}">${dono ? `Pegar de ${TRIPULANTES[dono].curto}` : 'Equipar'}</button>`;
        }
        const venda = dono ? '' : `<button class="btn" data-vender="${item.uid}">Vender ฿ ${num(valorVenda(item))}</button>`;
        const refTexto = item.refino ? ` <span class="badge-refino">+${item.refino}</span>` : '';
        const tagExclusivo = exclusivoMeu ? ' <span class="tag-excl">★ Exclusivo</span>' : exclusivoOutro ? ` <span class="tag-excl outro">★ ${TRIPULANTES[baseDef.heroi]?.curto}</span>` : '';
        return `<div class="item-linha ${item.raridade}${meu ? ' meu' : ''}">
          <div class="espaco-icone-wrap">
            <img src="${iconeItem(item)}" alt="">
            ${item.refino ? `<span class="badge-refino">+${item.refino}</span>` : ''}
          </div>
          <span class="item-texto">
            <b>${nomeItem(item)}${refTexto}${tagExclusivo}${setTag}</b>
            <small>${RARIDADES_ITEM[item.raridade].nome} · ilha ${item.zona + 1}</small>
            <span>${textoAtributos(item, id, estado.tripulantes[id]?.nivel)}</span>
          </span>
          <span class="item-acoes">${acao}${venda}</span>
        </div>`;
      }).join('');
      lista = `<div class="item-lista">${linhas || `<p class="vazio-msg">Nenhum item de ${SLOTS[slotAberto].nome.toLowerCase()} no baú. Derrote inimigos ou use a Forja!</p>`}</div>`;
    }

    const kit = KITS[id].map((habId) => {
      const hab = HABILIDADES[habId];
      const equipada = t.habilidades.includes(habId);
      const trancada = !liberada(hab, t.nivel);
      const recarga = hab.tipo === 'passiva' ? 'sempre ativa'
        : hab.ultimate ? `⚡ ultimate: sai com ${Math.round(custoUltimate(s.mods.hab[habId]))} de energia`
          : `recarga ${dec(hab.recarga * s.mods.hab[habId].recargaMult * REGRAS.recargaGlobal)}s`;
      return `
        <button class="hab${equipada ? ' equipada' : ''}${trancada ? ' trancada' : ''}" data-hab="${habId}" aria-pressed="${equipada}"${trancada ? ' disabled' : ''}>
          <img src="${iconeDe(hab)}" alt="">
          <span class="hab-texto">
            <span class="hab-nome">${hab.nome}</span>
            <span class="hab-tipo">${TIPOS[hab.tipo]} · ${recarga}</span>
            <span class="hab-desc">${descrever(hab, s.mods.hab[habId])}</span>
          </span>
          <span class="hab-estado">${trancada ? `🔒 Nv ${nivelDe(hab)}` : equipada ? 'Equipada' : 'Equipar'}</span>
        </button>`;
    }).join('');

    const nos = arvoreDe(id);
    const colunas = KITS[id].length + 1;
    const cabecalhos = KITS[id].map((habId) => {
      const hab = HABILIDADES[habId];
      const ativa = t.habilidades.includes(habId);
      return `<div class="arvore-cab${ativa ? ' ativa' : ''}" title="${hab.nome}"><img src="${iconeDe(hab)}" alt="">${hab.nome}</div>`;
    });
    cabecalhos.push('<div class="arvore-cab ativa"><img src="assets/icones/1880.png" alt="">Treino</div>');
    const celulas = [];
    for (let tier = 1; tier <= 3; tier++) {
      for (let coluna = 0; coluna < colunas; coluna++) {
        const no = nos.find((n) => n.coluna === coluna && n.tier === tier);
        if (!no) {
          celulas.push('<div></div>');
          continue;
        }
        const comprado = t.talentos.includes(no.id);
        const disponivel = !comprado && podeComprarTalento(estado, id, no.id);
        const classe = comprado ? 'comprado' : disponivel ? 'disponivel' : 'bloqueado';
        const nomeCurto = no.hab ? ROMANO[tier] : no.nome;
        celulas.push(`
          <button class="no t${tier} ${classe}" data-no="${no.id}" ${disponivel ? '' : 'disabled'}
            title="${no.nome}: ${no.desc}" style="grid-column:${coluna + 1};grid-row:${tier + 1}">
            <span class="no-nome">${nomeCurto}</span>
            <span class="no-desc">${no.desc}</span>
          </button>`);
      }
    }

    const contagemSets = {};
    for (const slotKey of Object.keys(SLOTS)) {
      const itUid = t.equip[slotKey];
      if (!itUid) continue;
      const it = itemPorUid(estado, itUid);
      if (!it) continue;
      const setDef = obterSetDoItem(it);
      if (setDef) contagemSets[setDef.id] = (contagemSets[setDef.id] || 0) + 1;
    }

    const setsCards = Object.entries(contagemSets).map(([sid, qtd]) => painelSet(SETS[sid], qtd)).join('');

    const setsHtml = setsCards ? `<div class="sets-painel"><span class="sets-titulo">Bônus de Conjunto:</span><div class="sets-grid">${setsCards}</div></div>` : '';

    const cardHeroiFigma = CARDS_FIGMA[id]
      ? `<div class="ficha-figma-card-box">
           <div class="ficha-figma-card-viewport">
             <img src="${CARDS_FIGMA[id]}" alt="${def.nome}" class="ficha-figma-card-img">
           </div>
           <div class="ficha-figma-card-legend">
             <span class="badge-figma-raridade">★ CARD OFICIAL DE COLECIONADOR</span>
             <span class="badge-figma-titulo">${def.traco || 'Lenda dos Mares'}</span>
           </div>
         </div>`
      : '';

    corpo.innerHTML = `
      ${cardHeroiFigma}
      <div class="ficha-topo">
        <div class="retrato"><img src="${def.retrato}" alt=""><span class="raridade ${def.raridade}">${def.raridade}</span></div>
        <div class="ficha-info">
          <div class="tripulante-linha">
            <span class="tripulante-nome">${def.nome}</span>
            <span class="papel ${def.papel}">${PAPEIS[def.papel].nome}</span>
          </div>
          <div class="tripulante-atrib">Nv <b>${t.nivel}</b> · ATK <b>${num(s.atk)}</b> · HP <b>${num(s.hpMax)}</b> · DPS <b>${dec(s.dps)}</b></div>
          <div class="tripulante-atrib">${def.habilidade.nome}: ${def.habilidade.desc}</div>
        </div>
        <div class="ficha-pontos" title="1 ponto inicial, +1 a cada 5 níveis e +1 por estrela">
          <b>${livres}</b><small>ponto${livres === 1 ? '' : 's'} de talento<br>(${total} no total)</small>
        </div>
      </div>
      <div class="ficha-estrelas">
        <span class="estrelas-grandes" title="Cada estrela: +${BONUS_ESTRELA * 100}% de ATK e HP e +1 ponto de talento">${estrelas}</span>
        ${evolucao}
      </div>
      <div class="ficha-secao-titulo">
        <h4>Equipamento <small>6 espaços · baú ${estado.inventario.length}/${estado.bauCapacidade ?? BAU.inicial}</small></h4>
        <button class="btn btn-mini-forja" data-ir-forja title="Abrir oficina e forja de equipamentos">⚒️ Forja & Baú</button>
      </div>
      <div class="espacos espacos-boneco">${espacos}</div>
      ${setsHtml}
      ${lista}
      ${slotAberto ? '<div class="ficha-rodape"><button class="btn" data-vender-comuns>Vender todos os comuns livres</button></div>' : ''}
      <h4>Kit de habilidades <small>${Number.isFinite(MAX_EQUIPADAS) ? `equipe ${MAX_EQUIPADAS} · ${t.habilidades.length}/${MAX_EQUIPADAS} equipadas` : `equipe quantas quiser · ${t.habilidades.length}/${KITS[id].length} equipadas`}</small></h4>
      <div class="kit">${kit}</div>
      <h4>Árvore de talentos <small>cada nível exige o anterior · talentos de habilidades só valem se ela estiver equipada</small></h4>
      <div class="arvore" style="grid-template-columns:repeat(${colunas}, minmax(0, 1fr))">
        ${cabecalhos.join('')}
        ${celulas.join('')}
      </div>
      <div class="ficha-rodape">
        <button class="btn" data-resetar ${t.talentos.length ? '' : 'disabled'}>Resetar talentos</button>
      </div>`;
  }

  return { abrir, fechar, atualizar, aberta: () => heroi };
}
