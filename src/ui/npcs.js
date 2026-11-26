import { textoCuraComida } from '../motor/comidas.js';
import { NPCS_ILHAS, NAMI_MERCHANT } from '../dados/comercio.js';
import { TIPOS_ITEM, RARIDADES_ITEM, BAU, BASES, ORDEM_RARIDADE } from '../dados/itens.js';
import { ZONAS } from '../dados/mundo.js';
import {
  ilhaDesbloqueada, motivoBloqueioIlha, catalogoNpcIlha,
} from '../motor/comercio.js';
import { zonaDoSet, faixaDaIlha, donoDoItem, valorVenda, itensQueNaoServem } from '../motor/itens.js';
import { textoAtributos, iconeItem, nomeItem } from './ficha.js';
import { num, berries, berriesHtml } from './formato.js';
import { VENDA_FRACAO } from '../dados/balanceamento.js';

const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

function formatarTemplate(tpl, vars) {
  return String(tpl ?? '').replace(/\{(\w+)\}/g, (_, k) => String(vars?.[k] ?? ''));
}

function itensVendaveis(estado) {
  return (estado.inventario ?? []).filter((i) => !RARIDADES_ITEM[i.raridade]?.travado && !donoDoItem(estado, i.uid));
}
const RAR_CONFIRMA = new Set(ORDEM_RARIDADE.slice(ORDEM_RARIDADE.indexOf('raro')));
const PCT_VENDA = Math.round(VENDA_FRACAO * 100);

function nivelFaixaLabel(setId) {
  const f = faixaDaIlha(zonaDoSet(setId));
  return f ? `Nv ${f.min}–${f.max}` : '';
}

export function criarNpcs(acoes) {
  const dialog = document.getElementById('modalNpcs');
  const tablist = document.getElementById('npcsTablist');
  const painel = document.getElementById('npcsPainel');
  const berriesPill = document.getElementById('npcsBerriesPill');
  const mochilaPill = document.getElementById('npcsMochilaPill');
  const toastEl = document.getElementById('npcsToast');

  let ilhaSel = NPCS_ILHAS[0].setId;
  let filtroTipo = 'tudo';
  let confirmandoRar = null;
  let falaIdx = 0;
  let falaReacao = null;

  let ultimoEstado = null;
  let assinatura = '';
  let toastTimer = null;

  function obterFalaNami(npc, desbloqueada, motivoLock) {
    if (falaReacao) return falaReacao;
    if (!desbloqueada) {
      const lista = NAMI_MERCHANT.falasBloqueada;
      const tpl = lista[falaIdx % lista.length];
      return {
        texto: formatarTemplate(tpl, { ilha: npc.ilha, motivo: motivoLock || 'Avance nas ilhas anteriores' }),
        humor: 'alerta',
      };
    }
    const daIlha = NAMI_MERCHANT.falasPorIlha[npc.setId] ?? [];
    const lista = [...daIlha, ...NAMI_MERCHANT.falasExtras];
    return { texto: lista[falaIdx % lista.length] ?? '', humor: 'normal' };
  }

  function escolherFalaErro(motivo) {
    const m = String(motivo ?? '').toLowerCase();
    if (m.includes('mochila') || m.includes('espaço')) return NAMI_MERCHANT.falasErro.mochila;
    if (m.includes('berr')) return NAMI_MERCHANT.falasErro.berries;
    return NAMI_MERCHANT.falasErro.bloqueada;
  }

  function mostrarToast(texto, tipo = 'info') {
    if (!toastEl) return;
    toastEl.textContent = texto;
    toastEl.className = `com-toast ${tipo}`;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      if (toastEl) toastEl.hidden = true;
    }, 3400);
  }

  if (dialog && !('closedBy' in HTMLDialogElement.prototype)) {
    const fora = (e) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    let apertouFora = false;
    dialog.addEventListener('pointerdown', (e) => { apertouFora = fora(e); });
    dialog.addEventListener('pointerup', (e) => {
      if (apertouFora && fora(e)) dialog.close('fora');
    });
  }

  dialog?.addEventListener('close', () => {
    if (toastEl) toastEl.hidden = true;
    dialog.returnValue = '';
  });

  function construirTabsIniciais() {
    if (!tablist || tablist.children.length) return;
    const usaFocusgroup = Object.hasOwn(HTMLElement.prototype, 'focusGroup');
    tablist.innerHTML = NPCS_ILHAS.map((n, idx) => `
      <button type="button" role="tab" class="npc-tab" id="npc-tab-${esc(n.setId)}"
        data-npc-ilha="${esc(n.setId)}"
        aria-selected="${idx === 0 ? 'true' : 'false'}"
        ${idx === 0 ? 'focusgroupstart' : ''}
        ${!usaFocusgroup ? `tabindex="${idx === 0 ? '0' : '-1'}"` : ''}>
        <img class="npc-tab-ico" src="${esc(n.icone)}" alt="">
        <span class="npc-tab-nome">${esc(n.ilha)}</span>
        <img class="npc-tab-lock" src="assets/ui/ui_pg_lock.png" alt="Bloqueada" hidden>
      </button>`).join('');
  }

  function atualizarTabsUi(estado) {
    if (!tablist || !painel) return;
    construirTabsIniciais();
    const usaFocusgroup = Object.hasOwn(HTMLElement.prototype, 'focusGroup');
    const tabs = [...tablist.querySelectorAll('[role="tab"]')];
    let selecionada = null;
    for (const tab of tabs) {
      const setId = tab.dataset.npcIlha;
      const npc = NPCS_ILHAS.find((n) => n.setId === setId);
      const desb = npc ? ilhaDesbloqueada(estado, npc.ilha) : false;
      const ativo = setId === ilhaSel;
      tab.classList.toggle('bloqueada', !desb);
      const lockImg = tab.querySelector('.npc-tab-lock');
      if (lockImg) lockImg.hidden = desb;
      tab.setAttribute('aria-selected', String(ativo));
      tab.toggleAttribute('focusgroupstart', ativo);
      if (!usaFocusgroup) tab.tabIndex = ativo ? 0 : -1;
      if (ativo) selecionada = tab;
    }
    if (selecionada) {
      painel.setAttribute('aria-labelledby', selecionada.id);
      selecionada.scrollIntoView?.({ block: 'nearest', inline: 'nearest', container: 'nearest' });
    }
  }

  function selecionarIlha(setId) {
    if (!setId || setId === ilhaSel) return;
    ilhaSel = setId;
    falaReacao = null;
    falaIdx = 0;
    assinatura = '';
    if (ultimoEstado) renderizar(ultimoEstado, true);
  }

  tablist?.addEventListener('click', (e) => {
    const tab = e.target.closest('[role="tab"][data-npc-ilha]');
    if (!tab) return;
    selecionarIlha(tab.dataset.npcIlha);
  });

  if (tablist) {
    const usaFocusgroup = Object.hasOwn(HTMLElement.prototype, 'focusGroup');
    if (!usaFocusgroup) {
      tablist.addEventListener('keydown', (e) => {
        const tabs = [...tablist.querySelectorAll('[role="tab"]')];
        const i = tabs.indexOf(document.activeElement);
        if (i < 0) return;
        let prox = -1;
        if (e.key === 'ArrowRight') prox = (i + 1) % tabs.length;
        else if (e.key === 'ArrowLeft') prox = (i - 1 + tabs.length) % tabs.length;
        else if (e.key === 'Home') prox = 0;
        else if (e.key === 'End') prox = tabs.length - 1;
        if (prox < 0) return;
        e.preventDefault();
        const alvo = tabs[prox];
        selecionarIlha(alvo.dataset.npcIlha);
        alvo.focus();
      });
    } else {
      tablist.addEventListener('focusin', (e) => {
        const tab = e.target.closest('[role="tab"][data-npc-ilha]');
        if (tab && tab.dataset.npcIlha !== ilhaSel) selecionarIlha(tab.dataset.npcIlha);
      });
    }
  }

  dialog?.addEventListener('click', (e) => {
    if (e.target.closest('[data-fechar]')) {
      dialog.close('fechar');
      return;
    }
    const b = e.target.closest('button');
    if (!b || b.disabled || !ultimoEstado) return;
    const ds = b.dataset;

    if (ds.npcFalaProx !== undefined) {
      falaReacao = null;
      falaIdx += 1;
      assinatura = '';
    } else if (ds.npcFiltro !== undefined) {
      filtroTipo = ds.npcFiltro;
      confirmandoRar = null;
      assinatura = '';
    } else if (ds.npcVenderRar !== undefined) {
      const rar = ds.npcVenderRar;
      if (RAR_CONFIRMA.has(rar) && confirmandoRar !== rar) {
        confirmandoRar = rar;
      } else {
        confirmandoRar = null;
        const valor = acoes.venderPorRaridade?.(rar) ?? 0;
        if (valor) {
          mostrarToast(`Vendeu as peças ${RARIDADES_ITEM[rar]?.nome ?? rar} por ${berries(valor)}!`, 'bom');
          falaReacao = { texto: `Negócio fechado! ${berries(valor)} direto pro seu cofre. Volte sempre!`, humor: 'feliz' };
        } else {
          mostrarToast('Nenhuma peça livre desse grau para vender.', 'ruim');
        }
      }
      assinatura = '';
    } else if (ds.npcVenderSemUso !== undefined) {
      confirmandoRar = null;
      const r = acoes.venderQueNaoServem?.() ?? { total: 0, qtd: 0 };
      if (r.qtd) {
        mostrarToast(`Vendeu ${r.qtd} peça${r.qtd > 1 ? 's' : ''} que não serviam por ${berries(r.total)}!`, 'bom');
        falaReacao = { texto: `Limpei sua mochila: ${r.qtd} peça${r.qtd > 1 ? 's' : ''} por ${berries(r.total)}. O que presta eu deixei!`, humor: 'feliz' };
      } else mostrarToast('Nada para vender: tudo na mochila ainda serve.', 'info');
      assinatura = '';
    } else if (ds.npcVenderItem !== undefined) {
      confirmandoRar = null;
      const valor = acoes.venderItem?.(Number(ds.npcVenderItem)) ?? 0;
      if (valor) {
        mostrarToast(`Vendeu ${ds.npcNome || 'o item'} por ${berries(valor)}!`, 'bom');
        falaReacao = { texto: `${ds.npcNome || 'Isso'}? Fico com ele por ${berries(valor)}.`, humor: 'feliz' };
      } else {
        mostrarToast('Este item não pode ser vendido (equipado ou travado).', 'ruim');
      }
      assinatura = '';
    } else if (ds.npcComprarPeca !== undefined) {
      const setId = ds.npcSet || ilhaSel;
      const res = acoes.comprarEquipamentoNpc?.(setId, ds.npcComprarPeca);
      if (res?.ok) {
        mostrarToast(`Comprou ${res.item ? (TIPOS_ITEM[ds.npcTipo]?.nome ?? 'item') : 'item'} comum por ${berries(res.preco)}!`, 'bom');
        const lista = NAMI_MERCHANT.falasCompraEquip;
        falaReacao = {
          texto: formatarTemplate(lista[falaIdx % lista.length], {
            item: ds.npcNome || TIPOS_ITEM[ds.npcTipo]?.nome || 'item',
            preco: berries(res.preco),
          }),
          humor: 'feliz',
        };
        falaIdx += 1;
        assinatura = '';
      } else {
        mostrarToast(res?.motivo ?? 'Não foi possível comprar este item.', 'ruim');
        falaReacao = { texto: escolherFalaErro(res?.motivo), humor: 'alerta' };
        assinatura = '';
      }
    } else if (ds.npcComprarFood !== undefined) {
      const setId = ds.npcFoodSet || ilhaSel;
      const qtd = Math.max(1, Number(ds.qtd) || 1);
      const res = acoes.comprarFoodNpc?.(setId, ds.npcComprarFood, qtd);
      if (res?.ok) {
        mostrarToast(`Comprou ${res.qtd}x ${res.food.nome} por ${berries(res.preco)}!`, 'bom');
        const lista = NAMI_MERCHANT.falasCompraFood;
        falaReacao = {
          texto: formatarTemplate(lista[falaIdx % lista.length], {
            qtd: res.qtd,
            food: res.food.nome,
            preco: berries(res.preco),
          }),
          humor: 'feliz',
        };
        falaIdx += 1;
        assinatura = '';
      } else {
        mostrarToast(res?.motivo ?? 'Não foi possível comprar esta comida.', 'ruim');
        falaReacao = { texto: escolherFalaErro(res?.motivo), humor: 'alerta' };
        assinatura = '';
      }
    }

    renderizar(ultimoEstado, true);
  });

  function cardPecaNpc(estado, setId, entry, desbloqueada, mochilaCheia) {
    const { base, def, preco, preview } = entry;
    const tipoNome = TIPOS_ITEM[def.tipo]?.nome ?? def.tipo;
    const rarComum = RARIDADES_ITEM.comum;
    const naMochila = (estado.inventario ?? []).filter((i) => i.base === base && i.raridade === 'comum').length;
    const podeComprar = desbloqueada && !mochilaCheia && (estado.berries ?? 0) >= preco;
    const motivoDisabled = !desbloqueada
      ? 'Ilha bloqueada'
      : mochilaCheia
        ? 'Mochila cheia'
        : (estado.berries ?? 0) < preco
          ? 'Berries insuficientes'
          : '';

    return `
      <article class="com-card npc-item-card">
        <div class="npc-card-topo">
          <div class="com-slot-ico" style="--rar:${rarComum.cor}">
            <img src="${iconeItem(preview)}" alt="">
          </div>
          <div class="npc-card-tit">
            <div class="npc-card-nome-row">
              <strong>${esc(def.nome)}</strong>
              <span class="npc-rar-pill">${esc(rarComum.nome)}</span>
            </div>
            <small>${esc(tipoNome)} · Nv ${preview.nivelReq}+ · Na mochila: <b>${naMochila}</b></small>
          </div>
        </div>
        <p class="npc-card-attrs">${esc(textoAtributos(preview))}</p>
        <footer class="npc-card-rodape">
          <span class="npc-preco">${berries(preco)}<small class="npc-revenda" title="Quanto o NPC paga se você vender esta peça">Revenda ${berries(valorVenda(preview))}</small></span>
          <button type="button" class="com-btn-ouro"
            data-npc-comprar-peca="${esc(base)}" data-npc-set="${esc(setId)}" data-npc-tipo="${esc(def.tipo)}" data-npc-nome="${esc(def.nome)}"
            ${podeComprar ? '' : 'disabled'}
            ${motivoDisabled ? `title="${esc(motivoDisabled)}"` : ''}>
            ${desbloqueada ? 'Comprar' : 'Bloqueada'}
          </button>
        </footer>
      </article>`;
  }

  function cardFoodNpc(estado, setId, food, desbloqueada, compacto = false) {
    const est = estado.comidas?.[food.id] ?? 0;
    const berriesAtuais = estado.berries ?? 0;
    const botoes = [1, 10, 50].map((q) => {
      const custo = food.preco * q;
      const pode = desbloqueada && berriesAtuais >= custo;
      return `<button type="button" class="${q === 1 ? 'com-btn-mad' : 'com-btn-ouro'}"
        data-npc-comprar-food="${esc(food.id)}" data-npc-food-set="${esc(setId)}" data-qtd="${q}"
        ${pode ? '' : 'disabled'}>
        ×${q} · ${berries(custo)}
      </button>`;
    }).join('');

    return `
      <article class="com-card npc-food-card ${compacto ? 'compacto' : ''}">
        <div class="npc-card-topo">
          <div class="com-slot-ico" style="--rar:#4fa36b">
            <img src="assets/equip/${esc(food.sprite)}.png" alt="">
          </div>
          <div class="npc-card-tit">
            <div class="npc-card-nome-row">
              <strong>${esc(food.nome)}</strong>
              <span class="npc-food-pill">Food Inicial</span>
            </div>
            <small>${esc(food.ilha)} · Nv ${food.nivel}+ · Estoque: <b>${num(est)}</b></small>
          </div>
        </div>
        <p class="npc-card-attrs">Regenera ${textoCuraComida(food)}</p>
        <footer class="npc-food-acoes">${botoes}</footer>
      </article>`;
  }

  function secaoVenda(estado, completa) {
    const livres = itensVendaveis(estado);
    const porRar = new Map();
    for (const it of livres) {
      if (BASES[it.base]?.heroi) continue;
      const g = porRar.get(it.raridade) ?? { qtd: 0, total: 0 };
      g.qtd += 1;
      g.total += valorVenda(it);
      porRar.set(it.raridade, g);
    }
    const linhas = ORDEM_RARIDADE.filter((r) => porRar.has(r)).map((r) => {
      const g = porRar.get(r);
      const rd = RARIDADES_ITEM[r];
      const conf = confirmandoRar === r;
      return `<li class="npc-venda-linha" style="--rar:${rd.cor}">
          <span class="npc-venda-rar">${esc(rd.nome)}</span>
          <span class="npc-venda-qtd">${num(g.qtd)} peça${g.qtd > 1 ? 's' : ''}</span>
          <span class="npc-preco">${berries(g.total)}</span>
          <button type="button" class="${conf ? 'com-btn-ouro npc-venda-conf' : 'com-btn-mad'}" data-npc-vender-rar="${esc(r)}">${conf ? 'Confirmar venda' : 'Vender todas'}</button>
        </li>`;
    }).join('');
    const totalGeral = [...porRar.values()].reduce((a, g) => a + g.total, 0);
    const n = livres.length;
    const semUso = itensQueNaoServem(estado);
    const semUsoTotal = semUso.reduce((a, it) => a + valorVenda(it), 0);
    const hoje = estado.vendasDia?.dia === new Date().toDateString() ? estado.vendasDia : null;

    const resumo = `
      <article class="com-card npc-venda-card">
        <div class="npc-card-topo">
          <div class="com-slot-ico" style="--rar:#d9a441"><img src="assets/icones_kit/mercado.png" alt=""></div>
          <div class="npc-card-tit">
            <div class="npc-card-nome-row"><strong>Vender Equipamentos</strong><span class="npc-rar-pill">Paga ${PCT_VENDA}% do preço</span></div>
            <small>${num(n)} peça${n === 1 ? '' : 's'} livre${n === 1 ? '' : 's'} na mochila · lote ${berries(totalGeral)} · equipadas, Celestial e Divine não entram</small>
          </div>
        </div>
        <div class="npc-venda-semuso">
          <span><b>${num(semUso.length)}</b> peça${semUso.length === 1 ? '' : 's'} não serve${semUso.length === 1 ? '' : 'm'} pra ninguém · ${berries(semUsoTotal)}<small>Guarda o que é melhor que o vestido, grupos de Rare do Cubo e Legendary+ (venda no Mercado)</small></span>
          <button type="button" class="com-btn-ouro" data-npc-vender-sem-uso ${semUso.length ? '' : 'disabled'}>Vender o que não serve</button>
        </div>
        ${hoje ? `<p class="npc-venda-hoje">Vendido hoje: <b>${berries(hoje.berries)}</b> em ${num(hoje.itens)} peça${hoje.itens === 1 ? '' : 's'}</p>` : ''}
        ${linhas ? `<ul class="npc-venda-lista">${linhas}</ul>` : '<p class="npc-card-attrs">Nenhuma peça livre para vender.</p>'}
        ${!completa && n ? '<footer class="npc-card-rodape"><span></span><button type="button" class="com-btn-mad" data-npc-filtro="vender">Escolher peça por peça →</button></footer>' : ''}
      </article>`;

    let grade = '';
    if (completa && n) {
      const ordenados = [...livres].sort((a, b) => valorVenda(b) - valorVenda(a));
      grade = `<div class="npc-grid">${ordenados.map((it) => {
        const rd = RARIDADES_ITEM[it.raridade];
        const nome = nomeItem(it) + (it.refino ? ` +${it.refino}` : '');
        return `<article class="com-card npc-item-card">
          <div class="npc-card-topo">
            <div class="com-slot-ico" style="--rar:${rd.cor}"><img src="${iconeItem(it)}" alt=""></div>
            <div class="npc-card-tit">
              <div class="npc-card-nome-row"><strong>${esc(nome)}</strong><span class="npc-rar-pill npc-rar-cor" style="--rar:${rd.cor}">${esc(rd.nome)}</span></div>
              <small>${esc(TIPOS_ITEM[BASES[it.base]?.tipo]?.nome ?? '')} · Nv ${it.nivelReq ?? 1}+</small>
            </div>
          </div>
          <p class="npc-card-attrs">${esc(textoAtributos(it))}</p>
          <footer class="npc-card-rodape">
            <span class="npc-preco">${berries(valorVenda(it))}</span>
            <button type="button" class="com-btn-ouro" data-npc-vender-item="${it.uid}" data-npc-nome="${esc(nome)}">Vender</button>
          </footer>
        </article>`;
      }).join('')}</div>`;
    }

    return `<section class="npc-sec">
        <header class="npc-sec-topo">
          <h3>Vender ao NPC</h3>
          <small>A Nami compra qualquer peça livre por ${PCT_VENDA}% do preço (encantamento aumenta o valor)</small>
        </header>
        <div class="npc-grid npc-grid-venda">${resumo}</div>
        ${grade}
      </section>`;
  }

  function renderizar(estado, forcar = false) {
    if (!dialog?.open || !estado) return;
    ultimoEstado = estado;

    const berriesAtuais = estado.berries ?? 0;
    const invLen = estado.inventario?.length ?? 0;
    const invCap = estado.bauCapacidade ?? BAU.inicial;
    const mochilaCheia = invLen >= invCap;

    if (berriesPill) berriesPill.innerHTML = berriesHtml(berriesAtuais);
    if (mochilaPill) {
      mochilaPill.textContent = `Mochila ${invLen}/${invCap}`;
      mochilaPill.classList.toggle('cheia', mochilaCheia);
    }

    const liberadasKey = NPCS_ILHAS.map((n) => (ilhaDesbloqueada(estado, n.ilha) ? '1' : '0')).join('');
    const novaAssinatura = JSON.stringify([
      ilhaSel, filtroTipo, liberadasKey,
      falaIdx, falaReacao?.texto ?? '', falaReacao?.humor ?? '', confirmandoRar,
      berriesAtuais, invLen, invCap, estado.comidas, estado.vendasDia?.berries,
    ]);
    if (!forcar && novaAssinatura === assinatura) return;
    assinatura = novaAssinatura;

    atualizarTabsUi(estado);
    if (!painel) return;

    const cat = catalogoNpcIlha(ilhaSel);
    if (!cat) return;
    const { npc, set, equipamentos, armas, food } = cat;
    const desbloqueada = ilhaDesbloqueada(estado, npc.ilha);
    const motivoLock = desbloqueada ? '' : motivoBloqueioIlha(estado, npc.ilha);
    const faixa = nivelFaixaLabel(ilhaSel);
    const fala = obterFalaNami(npc, desbloqueada, motivoLock);

    const filtrosHtml = [
      ['tudo', 'Tudo'],
      ['equip', 'Equipamentos Comuns'],
      ['arma', 'Armas Comuns'],
      ['food', 'Foods Iniciais'],
      ['vender', 'Vender Equipamentos'],
    ].map(([id, rot]) => `
      <button type="button" class="com-pill-btn ${filtroTipo === id ? 'ativo' : ''}" data-npc-filtro="${id}">${rot}</button>
    `).join('');

    const secEquip = (filtroTipo === 'tudo' || filtroTipo === 'equip')
      ? `<section class="npc-sec">
          <header class="npc-sec-topo">
            <h3>Equipamentos Comuns (${equipamentos.length})</h3>
            <small>Peças padrão (Common) do set ${esc(set.nome)} · exclusivas para esta ilha</small>
          </header>
          <div class="npc-grid">${equipamentos.map((it) => cardPecaNpc(estado, ilhaSel, it, desbloqueada, mochilaCheia)).join('')}</div>
        </section>`
      : '';

    const secArmas = (filtroTipo === 'tudo' || filtroTipo === 'arma')
      ? `<section class="npc-sec">
          <header class="npc-sec-topo">
            <h3>Armas Comuns (${armas.length})</h3>
            <small>Armas comuns (Common) forjadas pelos mercadores da ilha</small>
          </header>
          <div class="npc-grid">${armas.map((it) => cardPecaNpc(estado, ilhaSel, it, desbloqueada, mochilaCheia)).join('')}</div>
        </section>`
      : '';

    const outrasFoods = NPCS_ILHAS
      .filter((n) => n.setId !== ilhaSel && ilhaDesbloqueada(estado, n.ilha))
      .map((n) => ({ setId: n.setId, food: catalogoNpcIlha(n.setId)?.food }))
      .filter((x) => x.food);

    const secFoods = (filtroTipo === 'tudo' || filtroTipo === 'food') && food
      ? `<section class="npc-sec">
          <header class="npc-sec-topo">
            <h3>Food Inicial da Ilha</h3>
            <small>Suprimento comum de cura passiva — ideal para sustentar a tripulação</small>
          </header>
          <div class="npc-grid npc-grid-food">${cardFoodNpc(estado, ilhaSel, food, desbloqueada)}</div>
          ${filtroTipo === 'food' && outrasFoods.length ? `
            <header class="npc-sec-topo npc-subsec-topo">
              <h3>Outras Foods Iniciais Desbloqueadas (${outrasFoods.length})</h3>
              <small>Reposição rápida de todas as ilhas que você já liberou</small>
            </header>
            <div class="npc-grid npc-grid-food">
              ${outrasFoods.map((x) => cardFoodNpc(estado, x.setId, x.food, true, true)).join('')}
            </div>` : ''}
        </section>`
      : '';

    painel.innerHTML = `
      <section class="npc-nami-stage ${desbloqueada ? 'aberta' : 'trancada'}" aria-label="Estande de vendas da Nami">
        <div class="npc-nami-estande">
          <img class="npc-estande-fundo" src="${esc(NAMI_MERCHANT.fundoEstande)}" alt="">
          <div class="npc-toldo" aria-hidden="true"></div>
          <span class="npc-poste esq" aria-hidden="true"></span>
          <span class="npc-poste dir" aria-hidden="true"></span>
          <img class="npc-nami-corpo" src="${esc(NAMI_MERCHANT.artePersonagem)}" alt="Nami em seu estande de vendas">
          <div class="npc-props-esq">
            <img class="npc-prop px" src="${esc(npc.icone)}" title="Baú de ${esc(npc.ilha)}" alt="">
            <img class="npc-prop px" src="assets/equip/op_23504.png" title="Tangerinas da Nami" alt="">
            <img class="npc-prop" src="assets/icones_kit/mercado.png" title="Moedas de Berry" alt="">
          </div>
          <div class="npc-props-dir">
            <img class="npc-prop px" src="assets/carta/elementos/bussola.png" title="Log Pose &amp; Bússola" alt="">
            <img class="npc-prop px" src="assets/carta/elementos/mapa_rolo.png" title="Mapas Náuticos" alt="">
            ${food ? `<img class="npc-prop px" src="assets/equip/${esc(food.sprite)}.png" title="${esc(food.nome)}" alt="">` : ''}
            <img class="npc-prop px" src="assets/equip/op_22327.png" title="Katana do East Blue" alt="">
          </div>
          <div class="npc-balcao" aria-hidden="true">
            <div class="npc-balcao-tampo"></div>
            <div class="npc-balcao-frente">
              <span class="npc-placa-madeira">Estande da Nami</span>
            </div>
          </div>
        </div>
        <div class="npc-nami-lado">
          <button type="button" class="npc-balao ${esc(fala.humor)}" data-npc-fala-prox title="Clique para ouvir outra fala da Nami">
            <div class="npc-balao-cab">
              <span>${esc(NAMI_MERCHANT.nome)} · ${esc(NAMI_MERCHANT.titulo)}</span>
              <span class="npc-balao-dica">💬 Outra fala</span>
            </div>
            <p class="npc-balao-txt">“${esc(fala.texto)}”</p>
          </button>
          <div class="npc-ilha-meta">
            <img class="npc-ilha-meta-ico" src="${esc(npc.icone)}" alt="">
            <div class="npc-ilha-meta-txt">
              <strong>${esc(npc.ilha)} (${esc(faixa)})</strong>
              <small>Set ${esc(set.nome)} · ${esc(npc.loja)} · Apenas Common &amp; Food inicial</small>
            </div>
            <span class="npc-status-pill ${desbloqueada ? 'aberta' : 'trancada'}">
              ${desbloqueada ? '✓ Ilha Desbloqueada' : '🔒 Ilha Bloqueada'}
            </span>
          </div>
        </div>
      </section>
      ${!desbloqueada ? `
        <div class="npc-lock-aviso">
          <img src="assets/ui/ui_pg_lock.png" alt="">
          <span>Você precisa desbloquear <b>${esc(npc.ilha)}</b> antes de comprar deste NPC. Requisito: <b>${esc(motivoLock)}</b>.</span>
        </div>` : ''}
      ${mochilaCheia ? '<div class="npc-mochila-aviso">⚠ Sua mochila está cheia — libere espaços antes de comprar equipamentos ou armas.</div>' : ''}
      <div class="com-pills npc-filtros">${filtrosHtml}</div>
      ${filtroTipo === 'tudo' || filtroTipo === 'vender' ? secaoVenda(estado, filtroTipo === 'vender') : ''}
      ${secEquip}
      ${secArmas}
      ${secFoods}`;
  }

  function abrir(estado, setIdInicial = null) {
    if (!dialog) return;
    falaReacao = null;
    falaIdx = 0;
    confirmandoRar = null;
    if (setIdInicial) {
      ilhaSel = setIdInicial;
    } else if (estado) {
      const ilhaAtual = estado.zonaAtual >= 0 ? ZONAS[estado.zonaAtual]?.ilha : null;
      const npcAtual = ilhaAtual ? NPCS_ILHAS.find((n) => n.ilha === ilhaAtual) : null;
      if (npcAtual) {
        ilhaSel = npcAtual.setId;
      } else {
        const primeiroDesbloqueado = NPCS_ILHAS.find((n) => ilhaDesbloqueada(estado, n.ilha));
        if (primeiroDesbloqueado && !ilhaDesbloqueada(estado, catalogoNpcIlha(ilhaSel)?.npc?.ilha)) {
          ilhaSel = primeiroDesbloqueado.setId;
        }
      }
    }
    ultimoEstado = estado;
    assinatura = '';
    construirTabsIniciais();
    if (!dialog.open) dialog.showModal();
    renderizar(estado, true);
  }

  function fechar() {
    if (dialog?.open) dialog.close('fechar');
  }

  function atualizar(estado) {
    if (!dialog?.open) return;
    renderizar(estado, false);
  }

  return { abrir, fechar, atualizar, aberta: () => Boolean(dialog?.open) };
}
