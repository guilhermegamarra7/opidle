import { ofertasColiseu } from '../motor/combate.js';
import { SETS, SETS_DO_COLISEU, GRAUS_COLISEU, TOKENS_POR_CHEFE_DO_DIA } from '../dados/sets.js';
import { RARIDADES_ITEM, BASES as BASES_ITENS, SLOTS, TIPOS_ITEM } from '../dados/itens.js';

export function criarLoja(acoes) {
  let slotSel = null;
  let grauSel = 0;

  function pecasPorSlot() {
    const r = {};
    for (const id of SETS_DO_COLISEU) {
      for (const b of SETS[id].pecas) {
        const tipo = BASES_ITENS[b]?.tipo;
        if (tipo) (r[tipo] ??= []).push({ base: b, set: SETS[id] });
      }
    }
    return r;
  }

  function telaEscolha(estado, por) {
    const tokens = estado.tokensColiseu ?? 0;
    const moedas = (estado.moedasChefe ?? 0).toLocaleString('pt-BR');
    const cards = Object.entries(SLOTS).map(([k, s]) => {
      const n = por[s.tipo]?.length ?? 0;
      const icone = TIPOS_ITEM[k]?.icone;
      const imgHtml = icone
        ? `<img class="lj-slot-img" src="assets/equip/${icone}.png" alt="${s.nome}">`
        : '<span class="lj-slot-ico"></span>';
      return `<button class="lj-slot" data-lj-slot="${s.tipo}" ${n ? '' : 'disabled'}>
        ${imgHtml}<b>${s.nome}</b><small>${n} ${n === 1 ? 'opção' : 'opções'}</small></button>`;
    }).join('');

    const ofertas = ofertasColiseu(estado).map((o) => {
      const pode = o.resta > 0 && (estado.moedasChefe ?? 0) >= o.custo;
      const lim = o.resta === Infinity ? '' : ` · ${Math.max(0, o.resta)}/${o.limite} na semana`;
      return `<li><div><b>${o.nome}</b><small>${o.desc}${lim}</small></div>
        <button class="h-btn" data-lj-compra="${o.id}" ${pode ? '' : 'disabled'}>${o.custo} moedas</button></li>`;
    }).join('');

    return `
      <div class="dc-card">
        <div class="lj-resumo">
          <span>Tokens do Coliseu: <b>${tokens}</b></span>
          <span>Moedas de Chefe: <b>${moedas}</b></span>
        </div>
        <h4 class="dc-titulo">Sets do Coliseu (Tokens)</h4>
        <p class="dc-dica">Escolha qual peça deseja comprar. Vencer o chefe do dia dá <b>${TOKENS_POR_CHEFE_DO_DIA} tokens</b>.</p>
        <div class="lj-slots">${cards}</div>
      </div>
      <div class="dc-card" style="margin-top:10px">
        <h4 class="dc-titulo">Ofertas do Coliseu <span class="dc-moedas">${moedas} moedas de chefe</span></h4>
        <p class="dc-dica">Os limites semanais voltam toda segunda-feira.</p>
        <ul class="dc-loja">${ofertas}</ul>
      </div>`;
  }

  function telaSlot(estado, por) {
    const tokens = estado.tokensColiseu ?? 0;
    const g = GRAUS_COLISEU[grauSel];
    const rar = RARIDADES_ITEM[g.raridade];
    const graus = GRAUS_COLISEU.map((x, i) => `<button class="dc-grau${i === grauSel ? ' ativo' : ''}" data-lj-grau="${i}"
      style="--rar:${RARIDADES_ITEM[x.raridade].cor}">${RARIDADES_ITEM[x.raridade].nome}<small>Nv ${x.nivel} · ${x.custo} tokens</small></button>`).join('');
    const itens = (por[slotSel] ?? []).map(({ base, set }) => {
      const b = BASES_ITENS[base];
      const pode = tokens >= g.custo;
      return `<li class="lj-item" style="--rar:${rar.cor}">
        <img src="assets/equip/${b.sprite}.png" alt="">
        <div class="lj-item-txt"><b>${b.nome}</b><small>Set ${set.nome} · <span class="dc-papel">${set.papel}</span></small>
          <small class="lj-bonus"><b>2 peças</b> ${set.textos[2]}</small>
          <small class="lj-bonus"><b>5 peças</b> ${set.textos[5]}</small></div>
        <button class="h-btn" data-lj-peca="${base}" ${pode ? '' : 'disabled'} title="${rar.nome} · Nv ${g.nivel}">${g.custo} tokens</button>
      </li>`;
    }).join('');

    return `
      <div class="dc-card">
        <div class="lj-topo">
          <button class="h-btn" data-lj-voltar>← Peças</button>
          <h4 class="dc-titulo">${TIPOS_ITEM[slotSel]?.nome ?? slotSel}</h4>
          <span class="dc-moedas">${tokens} tokens</span>
        </div>
        <p class="dc-dica">Escolha o grau: quanto maior, mais forte a peça, mais tokens e mais nível para vestir.</p>
        <div class="dc-graus">${graus}</div>
        <ul class="lj-itens">${itens}</ul>
      </div>`;
  }

  function renderHtml(estado) {
    const por = pecasPorSlot();
    return `<div class="dc-loja-componente">${slotSel ? telaSlot(estado, por) : telaEscolha(estado, por)}</div>`;
  }

  function tratarClique(target) {
    const s = target.closest('[data-lj-slot]');
    if (s && !s.disabled) {
      slotSel = s.dataset.ljSlot;
      return true;
    }
    if (target.closest('[data-lj-voltar]')) {
      slotSel = null;
      return true;
    }
    const gr = target.closest('[data-lj-grau]');
    if (gr) {
      grauSel = Number(gr.dataset.ljGrau);
      return true;
    }
    const pc = target.closest('[data-lj-peca]');
    if (pc && !pc.disabled) {
      return Boolean(acoes.comprarPecaColiseu?.(pc.dataset.ljPeca, grauSel));
    }
    const cp = target.closest('[data-lj-compra]');
    if (cp && !cp.disabled) {
      return Boolean(acoes.comprarColiseu?.(cp.dataset.ljCompra));
    }
    return false;
  }

  function resetar() {
    slotSel = null;
  }

  return { renderHtml, tratarClique, resetar };
}
