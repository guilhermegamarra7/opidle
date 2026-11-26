import { RARIDADES_ITEM, ORDEM_RARIDADE, BASES, TIPOS_ITEM, BAU } from '../dados/itens.js';
import { GRAUS_BAU, nomeIlhaBau, rotuloBau } from '../dados/sets.js';
import { num } from './formato.js';
import { nomeItem, iconeItem, textoAtributos, obterSetDoItem } from './ficha.js';

/** Máximo de cards exibidos de uma vez (o resto vira um chip "+X itens"). */
export const MAX_CARDS_REVEAL = 50;

/** Tamanho (px) de cada card conforme a quantidade de itens: poucos = grandão, muitos = menores. */
export function tamanhoCardReveal(qtd) {
  if (qtd <= 1) return 180;
  if (qtd <= 3) return 140;
  if (qtd <= 8) return 110;
  if (qtd <= 20) return 84;
  return 64;
}

const STORAGE_KEY = 'opidle_bau_pular';

function lerPreferenciaPular() {
  try {
    return globalThis.localStorage?.getItem(STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

function gravarPreferenciaPular(valor) {
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY, valor ? '1' : '0');
  } catch {
  }
}

function htmlTooltipItem(it) {
  const r = RARIDADES_ITEM[it.raridade];
  const b = BASES[it.base];
  const tipo = TIPOS_ITEM[b?.tipo]?.nome ?? '';
  const set = obterSetDoItem(it);
  const atrs = textoAtributos(it).split(' · ').filter(Boolean).map((a) => `<li>${a}</li>`).join('');
  return `
    <div class="pgc-topo" style="--rar:${r.cor}">
      <img src="${iconeItem(it)}" alt="">
      <div>
        <b style="color:${r.cor}">${nomeItem(it)}</b>
        <small>${r.nome} · ${tipo}</small>
      </div>
    </div>
    ${atrs ? `<ul class="pgc-atr">${atrs}</ul>` : ''}
    ${set ? `<div class="pgc-set">Set: ${set.nome}</div>` : ''}
    <div class="pgc-req">Nível necessário: ${it.nivelReq ?? 1}+</div>`;
}

const plural = (n, um, varios) => (n === 1 ? um : varios);

export function criarBauReveal({ abrirBau, obterEstado, aposAbrir }) {
  const dialog = document.getElementById('modalBauReveal');
  const tituloEl = document.getElementById('bauRevealTitulo');
  const metaEl = document.getElementById('bauRevealMeta');
  const gradeEl = document.getElementById('bauRevealGrade');
  const acoesEl = document.getElementById('bauRevealAcoes');
  const pularEl = document.getElementById('bauRevealPular');
  const tipEl = document.getElementById('bauRevealTip');

  let pularAnim = lerPreferenciaPular();
  /** Último lote aberto: quais chaves e quantos baús por clique (para "Abrir mais"). */
  let loteAtual = null;
  let itensAtuais = [];

  if (pularEl) pularEl.checked = pularAnim;

  // Fallback de light dismiss para navegadores sem <dialog closedby="any">.
  if (dialog && typeof HTMLDialogElement !== 'undefined' && !('closedBy' in HTMLDialogElement.prototype)) {
    dialog.addEventListener('click', (e) => {
      if (e.target !== dialog) return;
      const r = dialog.getBoundingClientRect();
      const dentro = r.top <= e.clientY && e.clientY <= r.top + r.height
        && r.left <= e.clientX && e.clientX <= r.left + r.width;
      if (!dentro) dialog.close('fora');
    });
  }

  dialog?.addEventListener('close', () => {
    if (tipEl) tipEl.hidden = true;
    dialog.returnValue = '';
  });

  pularEl?.addEventListener('change', () => {
    pularAnim = Boolean(pularEl.checked);
    gravarPreferenciaPular(pularAnim);
    gradeEl?.classList.toggle('sem-anim', pularAnim);
  });

  acoesEl?.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    if (b.dataset.bauFechar !== undefined) {
      dialog?.close('fechar');
      return;
    }
    if (b.dataset.bauMais !== undefined && loteAtual) {
      abrirVarias(loteAtual.chaves, loteAtual.qtd);
    }
  });

  function posicionarTip(el) {
    if (!tipEl) return;
    const r = el.getBoundingClientRect();
    const w = tipEl.offsetWidth || 232;
    const h = tipEl.offsetHeight || 120;
    let x = r.right + 8;
    let y = r.top;
    if (x + w > window.innerWidth - 8) x = r.left - w - 8;
    if (y + h > window.innerHeight - 8) y = window.innerHeight - h - 8;
    tipEl.style.left = `${Math.max(8, x)}px`;
    tipEl.style.top = `${Math.max(8, y)}px`;
  }

  gradeEl?.addEventListener('mouseover', (e) => {
    const card = e.target.closest('.bau-reveal-card[data-reveal-idx]');
    if (!card || !tipEl) return;
    const it = itensAtuais[Number(card.dataset.revealIdx)];
    if (!it) { tipEl.hidden = true; return; }
    tipEl.innerHTML = htmlTooltipItem(it);
    tipEl.hidden = false;
    posicionarTip(card);
  });

  gradeEl?.addEventListener('mouseout', (e) => {
    if (!tipEl) return;
    if (!e.relatedTarget?.closest?.('.bau-reveal-card')) tipEl.hidden = true;
  });

  function rotuloOrigem(chaves, porChave) {
    const usadas = chaves.filter((c) => porChave[c] > 0);
    const lista = usadas.length ? usadas : chaves;
    if (lista.length === 1) {
      const [set, grau] = lista[0].split('|');
      return { texto: rotuloBau(set, grau), cor: GRAUS_BAU[grau]?.cor ?? '#d9a441', set };
    }
    return { texto: `${num(lista.length)} tipos de baú`, cor: '#eab242', set: lista[0]?.split('|')[0] };
  }

  function renderizar({ chaves, itens, cheio, baus, porChave }) {
    if (!dialog || !tituloEl || !metaEl || !gradeEl || !acoesEl) return;
    const estado = obterEstado?.() ?? {};
    const restantes = chaves.reduce((s, c) => s + (estado.baus?.[c] ?? 0), 0);
    const livres = Math.max(0, (estado.bauCapacidade ?? BAU.inicial) - (estado.inventario?.length ?? 0));

    tituloEl.textContent = baus > 0
      ? `${num(baus)} ${plural(baus, 'BAÚ ABERTO', 'BAÚS ABERTOS')}`
      : 'PORÃO CHEIO';

    const origem = rotuloOrigem(chaves, porChave);
    const contagemRar = {};
    for (const it of itens) contagemRar[it.raridade] = (contagemRar[it.raridade] ?? 0) + 1;
    const chipsRar = [...ORDEM_RARIDADE]
      .reverse()
      .filter((r) => contagemRar[r] > 0)
      .map((r) => `<span class="bau-reveal-chip" style="--rar:${RARIDADES_ITEM[r].cor}">${num(contagemRar[r])}× ${RARIDADES_ITEM[r].nome}</span>`)
      .join('');

    metaEl.innerHTML = `
      <span class="bau-reveal-origem">
        ${origem.set ? `<img src="assets/equip/bau_${origem.set}.png" width="22" height="22" alt="">` : ''}
        <b>${origem.texto}</b>
        <span>· ${num(itens.length)} ${plural(itens.length, 'item recebido', 'itens recebidos')}</span>
      </span>
      ${chipsRar ? `<div class="bau-reveal-resumo">${chipsRar}</div>` : ''}
      ${cheio && itens.length ? `<span class="bau-reveal-cheio">Porão cheio · ${num(restantes)} ${plural(restantes, 'baú guardado', 'baús guardados')}</span>` : ''}`;

    const visiveis = itens.slice(0, MAX_CARDS_REVEAL);
    const extra = itens.length - visiveis.length;
    const tam = tamanhoCardReveal(visiveis.length);
    gradeEl.className = `bau-reveal-grade${tam <= 84 ? ' compacto' : ''}${pularAnim ? ' sem-anim' : ''}`;
    gradeEl.style.setProperty('--tam', `${tam}px`);
    gradeEl.dataset.qtd = String(visiveis.length);

    if (!itens.length) {
      gradeEl.innerHTML = `
        <div class="bau-reveal-vazio">
          <b>Seu porão está cheio!</b>
          <span>Venda, desmonte ou expanda o Porão de Carga do Navio para abrir mais baús. Eles continuam guardados.</span>
        </div>`;
    } else {
      gradeEl.innerHTML = visiveis.map((it, idx) => {
        const r = RARIDADES_ITEM[it.raridade] ?? { cor: '#bfa173', nome: it.raridade };
        const atrPrincipal = textoAtributos(it).split(' · ')[0] || '';
        return `
          <article class="bau-reveal-card ${it.raridade}" data-reveal-idx="${idx}" style="--rar:${r.cor};--i:${Math.min(idx, 30)}" tabindex="0" aria-label="${nomeItem(it)} (${r.nome})">
            <div class="bau-reveal-ico"><img src="${iconeItem(it)}" alt=""></div>
            <h3 class="bau-reveal-nome">${nomeItem(it)}</h3>
            ${atrPrincipal ? `<p class="bau-reveal-atr">${atrPrincipal}</p>` : ''}
            <span class="bau-reveal-rar">${r.nome}</span>
          </article>`;
      }).join('') + (extra > 0 ? `<span class="bau-reveal-mais" title="Itens além dos ${MAX_CARDS_REVEAL} exibidos já estão no inventário">+${num(extra)} ${plural(extra, 'item', 'itens')}</span>` : '');
    }
    gradeEl.scrollTop = 0;

    const prox = Math.max(0, Math.min(loteAtual?.qtd ?? 1, restantes, livres));
    const podeMais = prox > 0;
    const rotuloMais = podeMais ? `Abrir mais ${num(prox)}` : (restantes > 0 ? 'Porão cheio' : 'Sem baús');
    acoesEl.innerHTML = `
      <button type="button" class="navio-btn-mad bau-reveal-btn-fechar" data-bau-fechar autofocus>Fechar</button>
      <button type="button" class="navio-btn-ouro bau-reveal-btn-mais" data-bau-mais="${prox}" ${podeMais ? '' : 'disabled'}>${rotuloMais}</button>`;

    if (pularEl) pularEl.checked = pularAnim;
    if (tipEl) tipEl.hidden = true;
    if (!dialog.open) dialog.showModal();
    else acoesEl.querySelector?.('[data-bau-fechar]')?.focus?.();
  }

  /**
   * Abre até `qtdSolicitada` baús percorrendo as chaves em ordem e mostra a tela de revelação.
   * Usado por todos os caminhos manuais (1 baú, shift+clique, "abrir todos").
   */
  function abrirVarias(chaves, qtdSolicitada = 1) {
    const estado = obterEstado?.();
    const lista = [...new Set((chaves ?? []).filter(Boolean))];
    if (!estado || !lista.length) return { itens: [], cheio: false };

    const alvo = Math.max(1, Number(qtdSolicitada) || 1);
    const itens = [];
    const porChave = {};
    let baus = 0;
    let cheio = false;

    for (const chave of lista) {
      while (baus < alvo && (estado.baus?.[chave] ?? 0) > 0) {
        const r = abrirBau?.(chave);
        if (!r) break;
        if (r.cheio) { cheio = true; break; }
        baus++;
        porChave[chave] = (porChave[chave] ?? 0) + 1;
        if (r.item) itens.push(r.item);
      }
      if (cheio || baus >= alvo) break;
    }

    // Nada para abrir (sem baús): não mostra nada.
    if (!baus && !cheio) return { itens: [], cheio: false };

    itens.sort((a, b) => ORDEM_RARIDADE.indexOf(b.raridade) - ORDEM_RARIDADE.indexOf(a.raridade));
    loteAtual = { chaves: lista, qtd: alvo };
    itensAtuais = itens.slice(0, MAX_CARDS_REVEAL);

    if (baus) aposAbrir?.(itens, cheio);
    renderizar({ chaves: lista, itens, cheio, baus, porChave });
    return { itens, cheio };
  }

  function abrirLote(chave, qtdSolicitada = 1) {
    return abrirVarias([chave], qtdSolicitada);
  }

  return { abrirLote, abrirVarias };
}
