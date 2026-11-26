import { textoCuraComida } from '../motor/comidas.js';
import { RARIDADES_ITEM, MATERIAIS, BAU, COMIDAS, BASES } from '../dados/itens.js';
import { num, berries, berriesHtml } from './formato.js';
import { nomeItem, iconeItem, painelSet } from './ficha.js';
import { SETS, GRAUS_BAU, ITENS_DO_BAU, CHANCE_PECA_CHEFE_ILHA, nomeIlhaBau, ordenarBaus } from '../dados/sets.js';

export function criarInventario(acoes) {
  const raiz = document.getElementById('inventario');
  const corpo = document.getElementById('inventarioCorpo');
  let aberta = false;
  let assinatura = '';
  let aba = 'itens';
  let ultimo = null;
  let ultimoAberto = [];

  raiz.addEventListener('click', (e) => {
    if (e.target === raiz || e.target.closest('[data-fechar]')) return fechar();
    const ab = e.target.closest('[data-aba]');
    if (ab) { aba = ab.dataset.aba; assinatura = ''; return atualizar(ultimo); }
    const cp = e.target.closest('[data-comprar]');
    if (cp) { acoes.comprarComida(cp.dataset.comprar, 10); assinatura = ''; return atualizar(ultimo); }
    const ab2 = e.target.closest('[data-abrir-bau]');
    if (ab2) {
      const n = ab2.dataset.todos ? Math.min(50, ultimo.baus?.[ab2.dataset.abrirBau] ?? 1) : 1;
      if (acoes.mostrarRevealBau) {
        acoes.mostrarRevealBau(ab2.dataset.abrirBau, n);
        assinatura = '';
        return atualizar(ultimo);
      }
      const saiu = [];
      for (let i = 0; i < n; i++) {
        const r = acoes.abrirBau(ab2.dataset.abrirBau);
        if (!r || r.cheio) { if (r?.cheio) saiu.push(null); break; }
        saiu.push(r.item);
      }
      ultimoAberto = saiu;
      assinatura = '';
      return atualizar(ultimo);
    }
    const ba = e.target.closest('[data-bau-auto]');
    if (ba) { acoes.definirAbrirBausAuto?.(ba.dataset.bauAuto === '1'); assinatura = ''; return atualizar(ultimo); }
    const ga = e.target.closest('[data-gestao-rar]');
    if (ga) { acoes.definirGestaoAuto?.(ga.dataset.gestaoRar, ga.dataset.gestaoModo); assinatura = ''; return atualizar(ultimo); }
    const ac = e.target.closest('[data-auto-compra]');
    if (ac) { acoes.definirAutoCompra?.(ac.dataset.autoCompra === '1'); assinatura = ''; return atualizar(ultimo); }
    const lm = e.target.closest('[data-limite]');
    if (lm) { acoes.limiteComida(Number(lm.dataset.limite)); assinatura = ''; return atualizar(ultimo); }
    const pf = e.target.closest('[data-preferir]');
    if (pf) { acoes.preferirComida(pf.dataset.preferir); assinatura = ''; return atualizar(ultimo); }
    const cb = e.target.closest('[data-cubo]');
    if (cb) { e.stopPropagation(); fechar(); acoes.abrirCubo(Number(cb.dataset.cubo)); return; }
    const b = e.target.closest('button[data-uid], button.expandir');
    if (!b) return;
    fechar();
    acoes.abrirForja(b.dataset.uid ?? null);
  });

  function abrir(estado, abaInicial) {
    if (abaInicial) aba = abaInicial;
    aberta = true;
    raiz.hidden = false;
    assinatura = '';
    atualizar(estado);
  }

  function fechar() {
    aberta = false;
    raiz.hidden = true;
  }

  function atualizar(estado) {
    ultimo = estado;
    if (!aberta) return;
    if (aba === 'comidas') return atualizarComidas(estado);
    if (aba === 'baus') return atualizarBaus(estado);
    const itens = estado.inventario;
    const cap = estado.bauCapacidade ?? BAU.inicial;
    const mats = estado.materiais ?? {};
    const nova = `${cap}|${itens.map((i) => i.uid + ':' + (i.refino ?? 0)).join(',')}|${JSON.stringify(mats)}|${Math.floor(estado.berries)}`;
    if (nova === assinatura) return;
    assinatura = nova;

    let slots = '';
    for (let i = 0; i < cap; i++) {
      const it = itens[i];
      if (!it) { slots += '<div class="inv-slot"></div>'; continue; }
      const r = RARIDADES_ITEM[it.raridade];
      slots += `<button class="inv-slot cheio" data-uid="${it.uid}" style="--rar:${r.cor}" title="${nomeItem(it)} · ${r.nome}">
        <img src="${iconeItem(it)}" alt="">${it.refino ? `<span class="ref">+${it.refino}</span>` : ''}${it.raridade !== 'cosmico' ? `<span class="inv-cubo" data-cubo="${it.uid}" title="Levar ao Cubo de Síntese">🧊</span>` : ''}</button>`;
    }
    if (cap < BAU.maximo) slots += '<button class="inv-slot expandir" title="Expandir baú (na Forja)">+</button>';
    for (let i = cap + 1; i < BAU.maximo; i++) slots += '<div class="inv-slot trancado"></div>';

    const materiais = Object.entries(MATERIAIS).map(([id, m]) =>
      `<span class="mat" title="${m.nome}"><img src="assets/equip/${m.sprite}.png" alt="">${num(mats[id] ?? 0)}</span>`).join('');

    corpo.innerHTML = `
      ${abas()}
      <div class="inv-grade">${slots}</div>
      <div class="inv-rodape">
        <span class="cap">${itens.length}/${cap}</span>
        ${materiais}
        <span class="dir">${berriesHtml(estado.berries)}</span>
      </div>`;
  }

  function abas() {
    return `<div class="inv-abas">
      <span class="${aba === 'itens' ? 'ativo' : ''}" data-aba="itens">Inventário</span>
      <span class="${aba === 'baus' ? 'ativo' : ''}" data-aba="baus">Baús</span>
      <span class="${aba === 'comidas' ? 'ativo' : ''}" data-aba="comidas">Comidas</span></div>`;
  }

  function atualizarBaus(estado) {
    const baus = estado.baus ?? {};
    const nova = `b|${JSON.stringify(baus)}|${estado.inventario.length}|${ultimoAberto.map((i) => i?.uid).join(',')}|${estado.abrirBausAuto}|${JSON.stringify(estado.gestaoAuto)}`;
    if (nova === assinatura) return;
    assinatura = nova;
    const pct = (g) => Object.entries(ITENS_DO_BAU[g]).map(([r, p]) => `${RARIDADES_ITEM[r].nome} ${p}%`).join(' · ');
    const cards = ordenarBaus(Object.entries(baus).filter(([, q]) => q > 0)).map(([chave, q]) => {
      const [set, grau] = chave.split('|');
      const g = GRAUS_BAU[grau];
      return `<div class="bau-card" style="--rar:${g.cor}" title="${pct(grau)}">
        <img src="assets/equip/bau_${set}.png" alt=""><span class="qtd">${num(q)}</span>
        <span class="bau-txt"><b style="color:${g.cor}">${g.nome}</b><small>Baú · ${nomeIlhaBau(set)}</small><small>${pct(grau)}</small></span>
        <span class="bau-btns"><button class="btn" data-abrir-bau="${chave}">Abrir</button>
        ${q > 1 ? `<button class="btn" data-abrir-bau="${chave}" data-todos="1">Todos</button>` : ''}</span></div>`;
    }).join('');
    const saiu = ultimoAberto.map((it) => it
      ? `<div class="inv-slot cheio" style="--rar:${RARIDADES_ITEM[it.raridade].cor}" title="${nomeItem(it)} · ${RARIDADES_ITEM[it.raridade].nome}"><img src="${iconeItem(it)}" alt=""></div>`
      : '<p class="vazio">Baú de itens cheio — libere espaço na Forja.</p>').join('');
    const setsVistos = [...new Set(Object.keys(baus).map((c) => c.split('|')[0]))];
    const auto = Boolean(estado.abrirBausAuto);
    const gestao = ['comum', 'incomum', 'raro'].map((r) => {
      const modo = estado.gestaoAuto?.[r] ?? 'guardar';
      return `<span class="bau-gestao-rar"><b style="color:${RARIDADES_ITEM[r].cor}">${RARIDADES_ITEM[r].nome}</b>
        <button class="${modo === 'vender' ? 'ativo' : ''}" data-gestao-rar="${r}" data-gestao-modo="vender">Vender</button>
        <button class="${modo === 'guardar' ? 'ativo' : ''}" data-gestao-rar="${r}" data-gestao-modo="guardar">Guardar</button></span>`;
    }).join('');
    corpo.innerHTML = `
      ${abas()}
      <div class="comida-limite bau-auto">Abrir baús sozinho
        <button class="${auto ? 'ativo' : ''}" data-bau-auto="1">Sim</button><button class="${auto ? '' : 'ativo'}" data-bau-auto="0">Não</button>
        <small>${auto ? 'Cada baú abre ao cair (se houver vaga) e a peça segue a regra abaixo. Legendary em diante sempre fica.' : 'Os baús ficam guardados até você abrir.'}</small></div>
      ${auto ? `<div class="comida-limite bau-gestao">${gestao}</div>` : ''}
      ${Object.keys(baus).length && estado.inventario.length >= (estado.bauCapacidade ?? BAU.inicial) ? '<p class="vazio bau-cheio-aviso">⚠ Mochila cheia: os baús não abrem até você liberar espaço (venda no NPC ou expanda o porão).</p>' : ''}
      <div class="bau-lista">${cards || '<p class="vazio">Nenhum baú. Os monstros de cada ilha do East Blue deixam cair o baú do set daquela ilha; os chefes sempre deixam.</p>'}</div>
      ${saiu ? `<div class="comida-titulo">Saiu do baú</div><div class="inv-grade">${saiu}</div>` : ''}
      ${setsVistos.map((id) => painelSet(SETS[id], 0) + (SETS[id].chefePecas.length
        ? `<p class="bau-chefe">${SETS[id].chefeNome} também pode soltar (${Math.round(CHANCE_PECA_CHEFE_ILHA * 100)}% por vitória, peças mais fortes): ${SETS[id].chefePecas.map((b) => BASES[b].nome).join(', ')}.</p>` : '')).join('')}
      <div class="inv-rodape"><span class="cap">${estado.inventario.length}/${estado.bauCapacidade ?? BAU.inicial}</span></div>`;
  }

  function atualizarComidas(estado) {
    const estoque = estado.comidas ?? {};
    const nvMax = Math.max(1, ...estado.party.map((id) => estado.tripulantes[id]?.nivel ?? 1));
    const limite = estado.comidaAuto ?? 0.5;
    const pref = estado.comidaPreferida ?? null;
    const autoC = estado.comidaAutoCompra !== false;
    const nova = `c|${JSON.stringify(estoque)}|${nvMax}|${limite}|${pref}|${Math.floor(estado.berries)}|${autoC}`;
    if (nova === assinatura) return;
    assinatura = nova;
    const dica = (k, c) => `${c.nome} · Nv ${c.nivel} · ${textoCuraComida(c)}`;
    const meus = Object.entries(estoque).filter(([k, q]) => q > 0 && COMIDAS[k])
      .sort(([a], [b]) => COMIDAS[b].nivel - COMIDAS[a].nivel)
      .map(([k, q]) => `<div class="inv-slot cheio${k === pref ? ' comida-pref' : ''}" data-preferir="${k}" title="${dica(k, COMIDAS[k])} — clique para ${k === pref ? 'voltar ao automático' : 'comer esta automaticamente'}" style="--rar:${k === pref ? '#c9a24a' : COMIDAS[k].nivel > nvMax ? '#7a3a30' : '#4a4640'}">
        <img src="assets/equip/${COMIDAS[k].sprite}.png" alt=""><span class="qtd">${num(q)}</span></div>`).join('');
    const prefTxt = pref && COMIDAS[pref]
      ? `Comendo: <b>${COMIDAS[pref].nome}</b>${(estoque[pref] ?? 0) > 0 ? '' : ' (acabou — usando a melhor)'} <button data-preferir="${pref}">Automático</button>`
      : 'Comendo: <b>a melhor do estoque</b> — clique numa comida para fixá-la';
    const loja = Object.entries(COMIDAS).filter(([, c]) => c.fonte === 'comum' && c.nivel <= nvMax)
      .sort(([, a], [, b]) => b.cura - a.cura).slice(0, 12)
      .map(([k, c]) => `<button class="comida-loja" data-comprar="${k}" title="${dica(k, c)}" ${estado.berries < c.preco * 10 ? 'disabled' : ''}>
        <img src="assets/equip/${c.sprite}.png" alt=""><span>${c.nome}<small>${textoCuraComida(c)}</small></span>
        <b>10 × ${berriesHtml(c.preco)}</b></button>`).join('');
    const limites = [0.3, 0.5, 0.7, 0.9].map((v) =>
      `<button class="${Math.abs(v - limite) < 0.01 ? 'ativo' : ''}" data-limite="${v}">${v * 100}%</button>`).join('');
    corpo.innerHTML = `
      ${abas()}
      <div class="comida-limite">Comer sozinho abaixo de ${limites}</div>
      <div class="comida-limite">Comprar sozinho quando acabar
        <button class="${autoC ? 'ativo' : ''}" data-auto-compra="1">Sim</button><button class="${autoC ? '' : 'ativo'}" data-auto-compra="0">Não</button>
        <small>Monstros não soltam comida: só os chefes (elite). Compra 20 da comida comum da sua faixa.</small></div>
      <div class="comida-limite">${prefTxt}</div>
      <div class="inv-grade">${meus || '<p class="vazio">Sem comida — sem comida não há cura!</p>'}</div>
      <div class="comida-titulo">Loja</div>
      <div class="comida-lista">${loja}</div>
      <div class="inv-rodape"><span class="dir">${berriesHtml(estado.berries)}</span></div>`;
  }

  return { abrir, fechar, atualizar };
}
