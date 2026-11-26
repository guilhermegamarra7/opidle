import { BESTIARIO } from '../dados/bestiario.js';
import { ZONAS } from '../dados/mundo.js';
import {
  abatesDoInimigo, marcoResgatado, podeResgatarMarco, marcosPendentes, bonusBestiario,
} from '../motor/bestiario.js';
import { num } from './formato.js';

const MOBS_POR_ILHA = new Map();
const ZONAS_POR_MOB = new Map();
for (const z of ZONAS) {
  const chefeId = typeof z.chefe === 'string' ? z.chefe : z.chefe?.id;
  const ids = [...(z.inimigos ?? []).map(([i]) => i), chefeId].filter((i) => i && BESTIARIO[i]);
  if (!ids.length) continue;

  if (z.ilha) {
    if (!MOBS_POR_ILHA.has(z.ilha)) MOBS_POR_ILHA.set(z.ilha, new Set());
    const conjunto = MOBS_POR_ILHA.get(z.ilha);
    for (const id of ids) conjunto.add(id);
  }
  if (z.nome) {
    for (const id of ids) {
      if (!ZONAS_POR_MOB.has(id)) ZONAS_POR_MOB.set(id, []);
      const lista = ZONAS_POR_MOB.get(id);
      if (!lista.includes(z.nome)) lista.push(z.nome);
    }
  }
}

const ESCAPE_HTML = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
function esc(texto) {
  return String(texto ?? '').replace(/[&<>"']/g, (ch) => ESCAPE_HTML[ch]);
}

function zonasDoMob(id) {
  return ZONAS_POR_MOB.get(id)?.join(', ') || 'Ainda não aparece no mapa';
}

function rotuloTipo(tipo) {
  if (tipo === 'chefe') return 'Chefe';
  if (tipo === 'elite') return 'Elite';
  return 'Comum';
}

function ganhoCristais(botao, qtd) {
  if (!qtd) return;
  const r = botao.getBoundingClientRect();
  const el = document.createElement('div');
  el.className = 'bst-ganho-cristais';
  el.innerHTML = `+${num(qtd)} <img class="gema" src="assets/ui/gema.png" alt="">`;
  el.style.left = `${r.left + r.width / 2}px`;
  el.style.top = `${r.top}px`;
  document.body.append(el);
  setTimeout(() => el.remove(), 1400);
}

export function criarBestiario(acoes, atlas = {}) {
  const raiz = document.getElementById('bestiario');
  const corpo = document.getElementById('bestiarioCorpo');
  const janela = raiz.querySelector('.modal-janela') ?? raiz;
  const temPopover = Object.hasOwn(HTMLElement.prototype, 'popover');

  let aberta = false;
  let filtroAtual = 'todos';
  let filtroIlha = 'todas';
  let ilhaVista = null;
  let mobSelecionado = null;
  let assinatura = '';
  let focoAnterior = null;
  let ultimoEstado = null;

  const tip = document.createElement('div');
  tip.id = 'bstHoverTip';
  tip.className = 'bst-tip';
  tip.setAttribute('popover', 'manual');
  tip.setAttribute('role', 'tooltip');
  janela.append(tip);

  let tipAberto = false;
  let tipMobId = null;
  let tipTriggerAtivo = null;
  let tipTimer = 0;

  function obterDimensoesSprite(def, alvoPx = 56) {
    const o = atlas?.outfits?.[def.outfit];
    const w = o?.w ?? 64;
    const h = o?.h ?? 64;
    const escala = Math.min(1.4, alvoPx / Math.max(w, h)).toFixed(3);
    return { w, h, escala };
  }

  function spriteStyle(def, alvoPx = 56) {
    const { w, h, escala } = obterDimensoesSprite(def, alvoPx);
    return `background-image:url('assets/outfits/${esc(def.outfit)}.png');background-position:0px -${2 * h}px;width:${w}px;height:${h}px;transform:translate(-50%,-50%) scale(${escala});`;
  }

  function posicionarTip(cardEl) {
    const cardRect = cardEl.getBoundingClientRect();
    const tipRect = tip.getBoundingClientRect();
    const margem = 10;
    const gap = 8;
    const maxLeft = Math.max(margem, window.innerWidth - tipRect.width - margem);
    const left = Math.max(margem, Math.min(cardRect.left + (cardRect.width - tipRect.width) / 2, maxLeft));

    let top = cardRect.top - tipRect.height - gap;
    if (top < margem) {
      const abaixo = cardRect.bottom + gap;
      const maxTop = Math.max(margem, window.innerHeight - tipRect.height - margem);
      top = Math.max(margem, Math.min(abaixo, maxTop));
    }

    tip.style.left = `${Math.round(left)}px`;
    tip.style.top = `${Math.round(top)}px`;
  }

  function abrirTip(cardEl, mobId) {
    if (!aberta || !ultimoEstado || mobSelecionado === mobId) {
      fecharTip();
      return;
    }
    const def = BESTIARIO[mobId];
    if (!def) return;

    clearTimeout(tipTimer);
    if (tipTriggerAtivo && tipTriggerAtivo.dataset.verMob !== mobId) {
      tipTriggerAtivo.removeAttribute('aria-describedby');
      tipTriggerAtivo = null;
    }

    const abates = abatesDoInimigo(ultimoEstado, def.id);
    const marcosHtml = def.marcos.map((m, i) => {
      const resgatado = marcoResgatado(ultimoEstado, def.id, i);
      const pronto = podeResgatarMarco(ultimoEstado, def.id, i);
      const simbolo = resgatado ? '✓' : pronto ? '★' : '○';
      const cls = resgatado ? 'feito' : pronto ? 'pronto' : '';
      return `<li class="${cls}"><span>${simbolo} ${num(m.abates)}:</span> <b>${esc(m.desc)}</b></li>`;
    }).join('');

    tip.innerHTML = `
      <div class="bst-tip-topo">
        <strong>${esc(def.nome)}</strong>
        <span>${num(abates)} ${abates === 1 ? 'abate' : 'abates'}</span>
      </div>
      <div class="bst-tip-loc">Localização: <b>${esc(zonasDoMob(def.id))}</b></div>
      <ul class="bst-tip-lista">${marcosHtml}</ul>
      <div class="bst-tip-dica">Clique no card para detalhes e recompensas</div>`;

    if (temPopover) {
      try {
        if (!tip.matches(':popover-open')) tip.showPopover();
      } catch {
        tip.classList.add('visivel');
      }
    } else {
      tip.classList.add('visivel');
    }

    tipAberto = true;
    tipMobId = mobId;
    tipTriggerAtivo = cardEl.querySelector('.bst-card-trigger');
    tipTriggerAtivo?.setAttribute('aria-describedby', 'bstHoverTip');
    posicionarTip(cardEl);
  }

  function fecharTip() {
    clearTimeout(tipTimer);
    if (tipTriggerAtivo) {
      tipTriggerAtivo.removeAttribute('aria-describedby');
      tipTriggerAtivo = null;
    }
    if (!tipAberto) return;
    tipAberto = false;
    tipMobId = null;
    if (temPopover) {
      try {
        if (tip.matches(':popover-open')) tip.hidePopover();
      } catch {
        tip.classList.remove('visivel');
      }
    }
    tip.classList.remove('visivel');
  }

  function agendarFecharTip() {
    clearTimeout(tipTimer);
    tipTimer = setTimeout(fecharTip, 120);
  }

  raiz.addEventListener('click', (e) => {
    if (e.target === raiz || e.target.closest('[data-fechar]')) {
      fechar();
      return;
    }
    const b = e.target.closest('button');
    if (!b || b.disabled) return;

    const estadoRef = acoes.obterEstado?.() ?? ultimoEstado;
    const porTeclado = e.detail === 0;

    if (b.dataset.filtroBestiario) {
      filtroAtual = b.dataset.filtroBestiario;
      mobSelecionado = null;
      fecharTip();
      assinatura = '';
      if (estadoRef) atualizar(estadoRef, false);
    } else if (b.dataset.verTodasIlhas !== undefined) {
      filtroIlha = 'todas';
      mobSelecionado = null;
      fecharTip();
      assinatura = '';
      if (estadoRef) atualizar(estadoRef, false);
    } else if (b.dataset.resgatar) {
      const [inimigoId, idxStr] = b.dataset.resgatar.split(':');
      const marco = acoes.resgatarMarco?.(inimigoId, Number(idxStr));
      if (marco) ganhoCristais(b, marco.cristais ?? 0);
      fecharTip();
      assinatura = '';
      const novoEstado = acoes.obterEstado?.() ?? estadoRef;
      if (novoEstado) atualizar(novoEstado, true);
    } else if (b.dataset.resgatarTodos !== undefined) {
      const estadoAtual = acoes.obterEstado?.() ?? estadoRef;
      let totalCristais = 0;
      if (estadoAtual) {
        for (const [id, def] of Object.entries(BESTIARIO)) {
          for (let i = 0; i < def.marcos.length; i++) {
            if (podeResgatarMarco(estadoAtual, id, i)) {
              totalCristais += acoes.resgatarMarco?.(id, i)?.cristais ?? 0;
            }
          }
        }
      }
      ganhoCristais(b, totalCristais);
      fecharTip();
      assinatura = '';
      const novoEstado = acoes.obterEstado?.() ?? estadoAtual;
      if (novoEstado) atualizar(novoEstado, true);
    } else if (b.dataset.verMob) {
      const id = b.dataset.verMob;
      mobSelecionado = mobSelecionado === id ? null : id;
      fecharTip();
      assinatura = '';
      if (estadoRef) atualizar(estadoRef, true);
      if (porTeclado) {
        corpo.querySelector(`[data-ver-mob="${CSS.escape(id)}"]`)?.focus();
      }
    } else if (b.dataset.fecharDetalhe !== undefined) {
      const idAnterior = mobSelecionado;
      mobSelecionado = null;
      fecharTip();
      assinatura = '';
      if (estadoRef) atualizar(estadoRef, true);
      if (porTeclado && idAnterior) {
        corpo.querySelector(`[data-ver-mob="${CSS.escape(idAnterior)}"]`)?.focus();
      }
    }
  });

  raiz.addEventListener('change', (e) => {
    const sel = e.target.closest('[data-filtro-ilha]');
    if (!sel) return;
    filtroIlha = sel.value;
    mobSelecionado = null;
    fecharTip();
    assinatura = '';
    const estadoRef = acoes.obterEstado?.() ?? ultimoEstado;
    if (estadoRef) atualizar(estadoRef, false);
  });

  corpo.addEventListener('pointerover', (e) => {
    const card = e.target.closest('.bst-card[data-mob-id]');
    if (!card) return;
    clearTimeout(tipTimer);
    abrirTip(card, card.dataset.mobId);
  });

  corpo.addEventListener('pointerout', (e) => {
    const card = e.target.closest('.bst-card[data-mob-id]');
    if (!card) return;
    const dest = e.relatedTarget;
    if (dest && (card.contains(dest) || tip.contains(dest))) return;
    agendarFecharTip();
  });

  corpo.addEventListener('focusin', (e) => {
    const card = e.target.closest('.bst-card[data-mob-id]');
    if (!card) return;
    clearTimeout(tipTimer);
    abrirTip(card, card.dataset.mobId);
  });

  corpo.addEventListener('focusout', (e) => {
    const card = e.target.closest('.bst-card[data-mob-id]');
    if (!card) return;
    const dest = e.relatedTarget;
    if (dest && (card.contains(dest) || tip.contains(dest))) return;
    agendarFecharTip();
  });

  corpo.addEventListener('scroll', (e) => {
    if (e.target.classList?.contains('bst-grade')) fecharTip();
  }, true);

  tip.addEventListener('pointerenter', () => clearTimeout(tipTimer));
  tip.addEventListener('pointerleave', (e) => {
    const dest = e.relatedTarget;
    const card = dest?.closest?.('.bst-card[data-mob-id]');
    if (card && card.dataset.mobId === tipMobId) return;
    agendarFecharTip();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !aberta) return;
    if (tipAberto) {
      e.preventDefault();
      fecharTip();
    } else if (mobSelecionado) {
      e.preventDefault();
      const idAnterior = mobSelecionado;
      mobSelecionado = null;
      assinatura = '';
      if (ultimoEstado) atualizar(ultimoEstado, true);
      corpo.querySelector(`[data-ver-mob="${CSS.escape(idAnterior)}"]`)?.focus();
    } else {
      fechar();
    }
  });

  function abrir() {
    aberta = true;
    assinatura = '';
    focoAnterior = document.activeElement;
    raiz.hidden = false;
    if (ultimoEstado) atualizar(ultimoEstado, false);
    raiz.querySelector('[data-fechar]')?.focus();
  }

  function fechar() {
    fecharTip();
    aberta = false;
    raiz.hidden = true;
    focoAnterior?.focus?.();
  }

  function atualizar(estado, preservarScroll = true) {
    ultimoEstado = estado;
    const ilha = ZONAS[estado.zonaAtual]?.ilha ?? null;
    if (ilha !== ilhaVista) {
      ilhaVista = ilha;
      if (ilha && MOBS_POR_ILHA.has(ilha)) {
        filtroIlha = ilha;
        mobSelecionado = null;
        assinatura = '';
        preservarScroll = false;
      }
    }
    if (!aberta) return;
    const abatesObj = estado.bestiario?.abates ?? {};
    const marcosObj = estado.bestiario?.marcos ?? {};
    const nova = JSON.stringify([filtroAtual, filtroIlha, mobSelecionado, abatesObj, marcosObj]);
    if (nova === assinatura) return;
    assinatura = nova;

    desenhar(estado, preservarScroll);
  }

  function renderDetalhe(estado, def) {
    const abates = abatesDoInimigo(estado, def.id);
    const marcosHtml = def.marcos.map((m, i) => {
      const resgatado = marcoResgatado(estado, def.id, i);
      const pronto = podeResgatarMarco(estado, def.id, i);
      let statusHtml;
      if (resgatado) {
        statusHtml = '<span class="bst-marco-status feito">✓ Resgatado</span>';
      } else if (pronto) {
        statusHtml = `<button type="button" class="bst-btn-resgatar bst-btn-resgatar-mini" data-resgatar="${esc(def.id)}:${i}">Resgatar${m.cristais ? ` · <img class="gema" src="assets/ui/gema.png" alt="" width="14" height="14"> ${num(m.cristais)}` : ''}</button>`;
      } else {
        statusHtml = `<span class="bst-marco-status">${num(abates)} / ${num(m.abates)}</span>`;
      }

      return `
        <div class="bst-marco-mini${resgatado ? ' feito' : pronto ? ' pronto' : ''}">
          <div class="bst-marco-topo">
            <span class="bst-marco-titulo">Marco ${i + 1} · <b>${num(m.abates)}</b></span>
            <span class="bst-marco-rec">${m.cristais ? `<img class="gema" src="assets/ui/gema.png" alt="" width="13" height="13">+${m.cristais} · ` : ''}฿ +${num(m.berries)}</span>
          </div>
          <div class="bst-marco-rodape">
            <span class="bst-marco-desc">${esc(m.desc)}</span>
            ${statusHtml}
          </div>
        </div>`;
    }).join('');

    return `
      <section class="bst-detalhe" id="bstDetalhe" aria-label="Detalhes de ${esc(def.nome)}">
        <div class="bst-detalhe-topo">
          <div class="bst-detalhe-slot" aria-hidden="true">
            <div class="bst-sprite" style="${spriteStyle(def, 44)}"></div>
          </div>
          <div class="bst-detalhe-info">
            <div class="bst-detalhe-nome-linha">
              <h4 class="bst-detalhe-nome">${esc(def.nome)}</h4>
              <span class="bst-tag ${esc(def.tipo)}">${rotuloTipo(def.tipo)}</span>
              <span class="bst-detalhe-abates">Abates: <b>${num(abates)}</b></span>
            </div>
            <div class="bst-detalhe-loc">Localização: <span>${esc(zonasDoMob(def.id))}</span></div>
            <p class="bst-detalhe-lore">${esc(def.lore)}</p>
          </div>
          <button type="button" class="bst-detalhe-fechar" data-fechar-detalhe aria-label="Fechar detalhes">×</button>
        </div>
        <div class="bst-detalhe-marcos">${marcosHtml}</div>
      </section>`;
  }

  function desenhar(estado, preservarScroll = true) {
    const gradeAnterior = corpo.querySelector('.bst-grade');
    const scrollAnterior = preservarScroll && gradeAnterior ? gradeAnterior.scrollTop : 0;

    fecharTip();

    const bonuses = bonusBestiario(estado);
    const pendentes = marcosPendentes(estado);
    let cristaisPendentes = 0;
    for (const [id, def] of Object.entries(BESTIARIO)) {
      def.marcos.forEach((m, i) => { if (podeResgatarMarco(estado, id, i)) cristaisPendentes += m.cristais ?? 0; });
    }

    let totalMarcosResgatados = 0;
    let totalMarcos = 0;
    for (const def of Object.values(BESTIARIO)) {
      totalMarcos += def.marcos.length;
      for (let i = 0; i < def.marcos.length; i++) {
        if (marcoResgatado(estado, def.id, i)) totalMarcosResgatados++;
      }
    }

    const bonusGlobais = [];
    if (bonuses.atkPct) bonusGlobais.push(`+${Math.round(bonuses.atkPct * 100)}% ATK`);
    if (bonuses.hpPct) bonusGlobais.push(`+${Math.round(bonuses.hpPct * 100)}% HP`);
    if (bonuses.velPct) bonusGlobais.push(`+${Math.round(bonuses.velPct * 100)}% Vel.`);
    if (bonuses.critAdd) bonusGlobais.push(`+${Math.round(bonuses.critAdd * 100)}% Crítico`);
    if (bonuses.reducao) bonusGlobais.push(`+${Math.round(bonuses.reducao * 100)}% Red. Dano`);
    if (bonuses.esquiva) bonusGlobais.push(`+${Math.round(bonuses.esquiva * 100)}% Esquiva`);
    if (bonuses.berries) bonusGlobais.push(`+${Math.round(bonuses.berries * 100)}% Berries`);

    let resumoBonusHtml = '';
    if (bonusGlobais.length) {
      resumoBonusHtml = bonusGlobais
        .map((b) => `<span class="bst-sep" aria-hidden="true">·</span><span class="bst-bonus-item">${b}</span>`)
        .join('');
    } else {
      const qtdContra = Object.keys(bonuses.contraInimigo ?? {}).length;
      if (qtdContra > 0) {
        resumoBonusHtml = `<span class="bst-sep" aria-hidden="true">·</span><span class="bst-bonus-suave">ATK contra ${qtdContra} ${qtdContra === 1 ? 'inimigo' : 'inimigos'}</span>`;
      } else {
        resumoBonusHtml = '<span class="bst-sep" aria-hidden="true">·</span><span class="bst-bonus-suave">Nenhum bônus ainda</span>';
      }
    }

    const botaoResgatarTodos = pendentes > 0
      ? `<button type="button" class="bst-btn-resgatar-todos" data-resgatar-todos>Resgatar Todos (${pendentes}) · <img class="gema" src="assets/ui/gema.png" alt="" width="15" height="15"> ${num(cristaisPendentes)}</button>`
      : '';

    const daIlha = Object.values(BESTIARIO).filter(
      (def) => filtroIlha === 'todas' || MOBS_POR_ILHA.get(filtroIlha)?.has(def.id),
    );
    const nChefes = daIlha.filter((d) => d.tipo === 'chefe').length;
    const nComuns = daIlha.length - nChefes;
    const nProntos = daIlha.filter((d) => d.marcos.some((_, i) => podeResgatarMarco(estado, d.id, i))).length;

    const opcoesIlha = [['todas', 'Todas as ilhas'], ...[...MOBS_POR_ILHA.keys()].map((i) => [i, i])]
      .map(([v, nome]) => `<option value="${esc(v)}"${v === filtroIlha ? ' selected' : ''}>${esc(nome)}${v === ilhaVista ? ' (você está aqui)' : ''}</option>`)
      .join('');

    const filtrosHtml = [
      { id: 'todos', nome: `Todos (${daIlha.length})` },
      { id: 'comum', nome: `Comuns (${nComuns})` },
      { id: 'chefe', nome: `Chefes (${nChefes})` },
      { id: 'prontos', nome: `Resgatar${nProntos ? ` (${nProntos})` : ''}`, pendente: nProntos > 0 },
    ].map((f) => `
      <button type="button" class="bst-tab${f.id === filtroAtual ? ' ativo' : ''}${f.pendente ? ' tem-pendente' : ''}" data-filtro-bestiario="${f.id}" aria-pressed="${f.id === filtroAtual ? 'true' : 'false'}">${f.nome}</button>`).join('');

    const criaturas = daIlha.filter((def) => {
      if (filtroAtual === 'comum') return def.tipo !== 'chefe';
      if (filtroAtual === 'chefe') return def.tipo === 'chefe';
      if (filtroAtual === 'prontos') return def.marcos.some((_, i) => podeResgatarMarco(estado, def.id, i));
      return true;
    });

    let gradeConteudo = '';
    if (criaturas.length) {
      gradeConteudo = criaturas.map((def) => {
        const abates = abatesDoInimigo(estado, def.id);
        const prontosIdx = [];
        let resgatadosCount = 0;

        const dotsHtml = def.marcos.map((_, i) => {
          const resgatado = marcoResgatado(estado, def.id, i);
          const pronto = podeResgatarMarco(estado, def.id, i);
          if (resgatado) resgatadosCount++;
          if (pronto) prontosIdx.push(i);
          return `<span class="bst-dot${resgatado ? ' feito' : pronto ? ' pronto' : ''}" aria-hidden="true"></span>`;
        }).join('');

        const todosResgatados = resgatadosCount === def.marcos.length;
        const proximoMarco = def.marcos.find((_, i) => !marcoResgatado(estado, def.id, i)) ?? def.marcos[def.marcos.length - 1];
        const selecionado = mobSelecionado === def.id;

        let rodapeHtml;
        if (prontosIdx.length > 0) {
          rodapeHtml = `<button type="button" class="bst-btn-resgatar" data-resgatar="${esc(def.id)}:${prontosIdx[0]}">Resgatar${def.marcos[prontosIdx[0]].cristais ? ` · <img class="gema" src="assets/ui/gema.png" alt="" width="14" height="14"> ${num(def.marcos[prontosIdx[0]].cristais)}` : ''}${prontosIdx.length > 1 ? ` (${prontosIdx.length})` : ''}</button>`;
        } else if (todosResgatados) {
          rodapeHtml = `<div class="bst-completo"><span class="bst-completo-selo">✓ Completo</span><span class="bst-completo-abates">${num(abates)}</span></div>`;
        } else {
          const pct = Math.min(100, Math.round((abates / proximoMarco.abates) * 100));
          rodapeHtml = `
            <div class="bst-prog">
              <div class="bst-barra" role="progressbar" aria-valuenow="${Math.min(abates, proximoMarco.abates)}" aria-valuemin="0" aria-valuemax="${proximoMarco.abates}"><i style="width:${pct}%"></i></div>
              <span class="bst-contador">${num(abates)} / ${num(proximoMarco.abates)}</span>
            </div>`;
        }

        const tagTopo = def.tipo === 'chefe'
          ? '<span class="bst-tag chefe">Chefe</span>'
          : def.tipo === 'elite'
            ? '<span class="bst-tag elite">Elite</span>'
            : '<span></span>';

        return `
          <article class="bst-card ${esc(def.tipo)}${prontosIdx.length ? ' pronto' : ''}${todosResgatados ? ' completo' : ''}${selecionado ? ' selecionado' : ''}" data-mob-id="${esc(def.id)}">
            <div class="bst-card-topo">
              ${tagTopo}
              <span class="bst-dots" aria-label="${resgatadosCount} de ${def.marcos.length} marcos concluídos">${dotsHtml}</span>
            </div>
            <div class="bst-sprite-wrap" aria-hidden="true">
              <div class="bst-sprite" style="${spriteStyle(def, 56)}"></div>
            </div>
            <h3 class="bst-nome-wrap">
              <button type="button" class="bst-card-trigger" data-ver-mob="${esc(def.id)}" aria-expanded="${selecionado ? 'true' : 'false'}" aria-controls="bstDetalhe">${esc(def.nome)}</button>
            </h3>
            <footer class="bst-rodape">${rodapeHtml}</footer>
          </article>`;
      }).join('');
    } else if (filtroAtual === 'prontos' && pendentes > 0 && filtroIlha !== 'todas') {
      gradeConteudo = `
        <div class="bst-vazio">
          <p>Nenhum marco pendente nesta ilha.</p>
          <button type="button" class="bst-tab" data-ver-todas-ilhas>Ver ${pendentes} ${pendentes === 1 ? 'pendente' : 'pendentes'} em todas as ilhas</button>
        </div>`;
    } else {
      gradeConteudo = '<p class="bst-vazio">Nenhum inimigo encontrado para este filtro.</p>';
    }

    const defSelecionado = mobSelecionado && BESTIARIO[mobSelecionado] ? BESTIARIO[mobSelecionado] : null;
    const detalheHtml = defSelecionado ? renderDetalhe(estado, defSelecionado) : '';

    corpo.innerHTML = `
      <div class="bst-resumo">
        <div class="bst-resumo-info">
          <span class="bst-resumo-marcos"><b>${totalMarcosResgatados}/${totalMarcos}</b> marcos</span>
          ${resumoBonusHtml}
        </div>
        ${botaoResgatarTodos}
      </div>
      <div class="bst-filtros">
        <label for="bstFiltroIlha" class="bst-sr-only">Filtrar por ilha</label>
        <select id="bstFiltroIlha" name="ilha" class="bst-select" data-filtro-ilha>${opcoesIlha}</select>
        ${filtrosHtml}
      </div>
      <div class="bst-grade">${gradeConteudo}</div>
      ${detalheHtml}`;

    if (scrollAnterior > 0) {
      const novaGrade = corpo.querySelector('.bst-grade');
      if (novaGrade) novaGrade.scrollTop = scrollAnterior;
    }
  }

  return { abrir, fechar, atualizar, aberta: () => aberta };
}
