import { INIMIGOS } from '../dados/mundo.js';
import { ORDEM_RARIDADE, RARIDADES_ITEM } from '../dados/itens.js';
import { RARIDADE_MAX } from '../dados/balanceamento.js';
import { tabelaDrops } from '../motor/drops.js';
import { berriesHtml } from './formato.js';

const pct = (p) => {
  const v = p * 100;
  return `${v >= 10 ? v.toFixed(0) : v >= 1 ? v.toFixed(1) : v.toFixed(2)}%`.replace('.', ',');
};

export function htmlFaixaRaridades() {
  const fim = ORDEM_RARIDADE.indexOf(RARIDADE_MAX);
  const chips = ORDEM_RARIDADE.slice(0, fim + 1)
    .map((r) => `<span class="faixa-rar-chip" style="--rar:${RARIDADES_ITEM[r].cor}">${RARIDADES_ITEM[r].nome}</span>`)
    .join('<span class="faixa-rar-seta">→</span>');
  return `<div class="faixa-rar"><b>Equipamentos do East Blue</b><div class="faixa-rar-chips">${chips}</div>
    <small>Os itens vão de Common até Arcana. Arcana só sai do Coliseu, da Forja Lendária e dos chefes finais.</small></div>`;
}

export function abrirCardDrops(estado, inimigoId, zi, chefe = false) {
  const t = tabelaDrops(estado, zi, chefe);
  if (!t) return;
  const nome = INIMIGOS[inimigoId]?.nome ?? 'Inimigo';
  const [n0, n1] = t.zona.mobs ?? t.zona.nivel ?? [1, 1];
  const linhas = t.linhas.map((l) => {
    const sub = l.raridades
      ? `<div class="drops-rars">${l.raridades.map((r) => `<span style="color:${r.cor}">${r.nome} ${pct(r.pct)}</span>`).join(' · ')}</div>`
      : '';
    return `<li><div class="drops-linha"><span style="${l.cor ? `color:${l.cor}` : ''}">${l.nome}</span><b>${pct(l.pct)}</b></div>${sub}</li>`;
  }).join('');
  const bonus = t.bonusBau > 0 ? `<small class="drops-nota">Chance de baú já inclui +${pct(t.bonusBau)} dos seus bônus.</small>` : '';
  const fundo = document.createElement('div');
  fundo.className = 'confirma-fundo';
  fundo.innerHTML = `<section class="confirma-card drops-card" role="dialog" aria-modal="true">
    <header class="drops-topo"><b>${nome}</b><span>Nv ${n0}-${n1}${chefe ? ' · Chefe' : ''}</span></header>
    <div class="drops-ouro">${berriesHtml(t.ouro)} <small>por abate (fixo)</small></div>
    <ul class="drops-lista">${linhas}</ul>
    ${bonus}
    <small class="drops-nota">Itens vão de Common até ${t.raridadeMax.nome}.</small>
    <div class="confirma-botoes"><button type="button" class="confirma-sim">Fechar</button></div>
  </section>`;
  const fim = () => { fundo.remove(); document.removeEventListener('keydown', tecla, true); };
  const tecla = (e) => { if (e.key === 'Escape' || e.key === 'Enter') { e.stopPropagation(); fim(); } };
  fundo.addEventListener('click', (e) => { if (e.target === fundo || e.target.closest('.confirma-sim')) fim(); });
  document.addEventListener('keydown', tecla, true);
  document.body.append(fundo);
}
