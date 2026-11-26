import { CATEGORIAS_RMT, RMT_CONFIG, COR_RAR_PERGAMINHO } from '../dados/comercio.js';
import { BASES, RARIDADES_ITEM, ORDEM_RARIDADE, SLOTS, TIPOS_ITEM } from '../dados/itens.js';
import { TRIPULANTES, PAPEIS } from '../dados/tripulacao.js';
import {
  garantirComercio, taxaRmt, podeAnunciarItemRmt, podeAnunciarHeroiRmt,
  equipamentosDoHeroiParaRmt, resumoAnuncioRmt, arredondarBrl,
} from '../motor/comercio.js';
import { donoDoItem, itemPorUid } from '../motor/itens.js';
import { garantirMercadoBerries, reporOfertasBerries, faixaPrecoBerries, taxaBerries, restamCompras } from '../motor/mercado_berries.js';
import { MERCADO_BERRIES } from '../dados/comercio.js';
import { berries as fmtB } from './formato.js';
import { nomeItem, iconeItem, textoAtributos, obterSetDoItem } from './ficha.js';
import { num, brl, estrelasHtml, berriesHtml } from './formato.js';
import { RMT_LIBERADO } from '../dados/config.js';

const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const NOME_CAT = Object.fromEntries(CATEGORIAS_RMT.map((c) => [c.id, c.nome]));
const corRar = (rar) => COR_RAR_PERGAMINHO[rar] ?? '#3b2616';
const idxRar = (rar) => {
  const i = ORDEM_RARIDADE.indexOf(rar);
  return i >= 0 ? i : 0;
};

const SLOTS_EQUIP_SIDEBAR = [
  { id: 'todos', nome: 'Todos Equipamentos' },
  { id: 'capacete', nome: 'Capacetes' },
  { id: 'peitoral', nome: 'Armaduras' },
  { id: 'calca', nome: 'Calças' },
  { id: 'acessorio', nome: 'Acessórios' },
  { id: 'emblema', nome: 'Emblemas' },
];

function svgBerryMoeda() {
  return `<span class="com-berry-moeda" aria-hidden="true">฿</span>`;
}

function renderMiniIconesEquip(equipamentos = []) {
  if (!equipamentos.length) return '';
  return `<div class="rmt-mini-equips">${equipamentos.map(({ slot, item }) => {
    const rar = RARIDADES_ITEM[item.raridade] ?? RARIDADES_ITEM.comum;
    const ref = item.refino ? ` +${item.refino}` : '';
    const desc = `${SLOTS[slot]?.nome ?? slot}: ${nomeItem(item)}${ref} (${rar.nome}) · ${textoAtributos(item)}`;
    return `<span class="rmt-mini-slot" style="--rar:${corRar(item.raridade)}" title="${esc(desc)}">
      <img src="${iconeItem(item)}" alt="${esc(nomeItem(item))}">
      ${item.refino ? `<i>+${item.refino}</i>` : ''}
    </span>`;
  }).join('')}</div>`;
}

export function criarRmt(acoes) {
  const dialog = document.getElementById('modalRmt');
  const tituloEl = document.getElementById('rmtTitulo');
  const tablist = document.getElementById('rmtTablist');
  const sidebar = document.getElementById('rmtSidebar');
  const painel = document.getElementById('rmtPainel');
  const saldoPill = document.getElementById('rmtSaldoPill');
  const gemasPill = document.getElementById('rmtGemasPill');
  const berriesPill = document.getElementById('rmtBerriesPill');
  const toastEl = document.getElementById('rmtToast');

  let abaAtiva = RMT_LIBERADO ? 'comprar' : 'berries';
  let catCompra = 'todos';
  let slotCompra = 'todos';
  let filtroEquipHeroi = 'todos';
  let filtroRaridade = 'todas';
  let buscaTexto = '';
  let ordenacao = 'menor';
  let grupoEquipAberto = true;
  let grupoHeroiAberto = true;

  let detalheGrupo = null;
  let checkoutId = null;
  let metodoPagto = 'saldo';

  let venderCat = 'equipamento';
  let venderItemUid = null;
  let venderHeroiId = null;
  let venderComEquip = true;
  let venderQtd = 10;
  let venderPreco = '25';

  let mbRar = 'todas';
  let mbIlha = 'todas';
  let mbItemUid = null;
  let mbPreco = '';
  const soDigitos = (t) => Number(String(t ?? '').replace(/[^0-9]/g, ''));

  let ultimoEstado = null;
  let assinatura = '';
  let toastTimer = null;

  function mostrarToast(texto, tipo = 'info') {
    if (!toastEl) return;
    toastEl.textContent = texto;
    toastEl.className = `com-toast ${tipo}`;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      if (toastEl) toastEl.hidden = true;
    }, 3600);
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
    checkoutId = null;
    if (toastEl) toastEl.hidden = true;
    dialog.returnValue = '';
  });

  function atualizarTabsUi() {
    if (!tablist || !painel) return;
    const tabs = [...tablist.querySelectorAll('[role="tab"]')];
    const usaFocusgroup = Object.hasOwn(HTMLElement.prototype, 'focusGroup');
    let selecionado = null;
    for (const tab of tabs) {
      const ativo = tab.dataset.rmtAba === abaAtiva;
      const fechada = !RMT_LIBERADO && tab.dataset.rmtAba !== 'berries';
      tab.setAttribute('aria-selected', String(ativo));
      tab.toggleAttribute('focusgroupstart', ativo);
      tab.classList.toggle('rmt-tab-fechada', fechada);
      const rotuloEl = tab.querySelector('span:not(.cm-rail-ico)');
      if (rotuloEl) {
        tab.dataset.rotuloBase ??= rotuloEl.textContent.trim();
        rotuloEl.textContent = fechada ? `${tab.dataset.rotuloBase} 🔒` : tab.dataset.rotuloBase;
      }
      tab.title = fechada ? 'Mercado RMT (R$) fechado no lançamento' : '';
      if (!usaFocusgroup) tab.tabIndex = ativo ? 0 : -1;
      if (ativo) selecionado = tab;
    }
    if (selecionado) {
      painel.setAttribute('aria-labelledby', selecionado.id);
    }
  }

  function selecionarAba(novaAba) {
    if (!novaAba || novaAba === abaAtiva) return;
    abaAtiva = novaAba;
    checkoutId = null;
    detalheGrupo = null;
    atualizarTabsUi();
    assinatura = '';
    if (ultimoEstado) renderizar(ultimoEstado, true);
  }

  tablist?.addEventListener('click', (e) => {
    const tab = e.target.closest('[role="tab"][data-rmt-aba]');
    if (!tab) return;
    selecionarAba(tab.dataset.rmtAba);
  });

  if (tablist) {
    const usaFocusgroup = Object.hasOwn(HTMLElement.prototype, 'focusGroup');
    if (!usaFocusgroup) {
      tablist.addEventListener('keydown', (e) => {
        const tabs = [...tablist.querySelectorAll('[role="tab"]')];
        const i = tabs.indexOf(document.activeElement);
        if (i < 0) return;
        let prox = -1;
        if (e.key === 'ArrowDown' || e.key === 'ArrowRight') prox = (i + 1) % tabs.length;
        else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') prox = (i - 1 + tabs.length) % tabs.length;
        else if (e.key === 'Home') prox = 0;
        else if (e.key === 'End') prox = tabs.length - 1;
        if (prox < 0) return;
        e.preventDefault();
        const alvo = tabs[prox];
        selecionarAba(alvo.dataset.rmtAba);
        alvo.focus();
      });
    } else {
      tablist.addEventListener('focusin', (e) => {
        const tab = e.target.closest('[role="tab"][data-rmt-aba]');
        if (tab && tab.dataset.rmtAba !== abaAtiva) selecionarAba(tab.dataset.rmtAba);
      });
    }
  }

  sidebar?.addEventListener('toggle', (e) => {
    const det = e.target;
    if (det.dataset?.cmGrupo === 'equip') grupoEquipAberto = det.open;
    else if (det.dataset?.cmGrupo === 'personagem') grupoHeroiAberto = det.open;
  }, true);

  dialog?.addEventListener('click', (e) => {
    if (e.target.closest('[data-fechar]')) {
      dialog.close('fechar');
      return;
    }
    const b = e.target.closest('button');
    if (!b || b.disabled || !ultimoEstado) return;
    const ds = b.dataset;

    if (ds.rmtIrAba !== undefined) {
      selecionarAba(ds.rmtIrAba);
      return;
    }

    if (ds.mbRar !== undefined) { mbRar = ds.mbRar; assinatura = ''; renderizar(ultimoEstado, true); return; }
    if (ds.mbIlha !== undefined) { mbIlha = ds.mbIlha; assinatura = ''; renderizar(ultimoEstado, true); return; }
    if (ds.mbComprar !== undefined) {
      const res = acoes.comprarBerries?.(ds.mbComprar);
      mostrarToast(res?.ok ? `Comprou por ${fmtB(res.preco)}!` : (res?.motivo ?? 'Não foi possível comprar.'), res?.ok ? 'bom' : 'ruim');
      assinatura = ''; renderizar(ultimoEstado, true); return;
    }
    if (ds.mbItem !== undefined) {
      mbItemUid = Number(ds.mbItem);
      const it = itemPorUid(ultimoEstado, mbItemUid);
      mbPreco = it ? String(faixaPrecoBerries(it).ref) : '';
      assinatura = ''; renderizar(ultimoEstado, true); return;
    }
    if (ds.mbAnunciar !== undefined) {
      const res = acoes.anunciarBerries?.(mbItemUid, soDigitos(mbPreco));
      if (res?.ok) { mbItemUid = null; mbPreco = ''; mostrarToast(`Anunciado por ${fmtB(res.anuncio.preco)}.`, 'bom'); }
      else mostrarToast(res?.motivo ?? 'Não foi possível anunciar.', 'ruim');
      assinatura = ''; renderizar(ultimoEstado, true); return;
    }
    if (ds.mbCancelar !== undefined) {
      const res = acoes.cancelarBerries?.(ds.mbCancelar);
      if (res?.ok) mostrarToast('Anúncio cancelado: o item voltou para a mochila.', 'info');
      assinatura = ''; renderizar(ultimoEstado, true); return;
    }

    if (ds.cmCat !== undefined) {
      catCompra = ds.cmCat;
      slotCompra = ds.cmSlot ?? 'todos';
      filtroEquipHeroi = ds.cmHeroiEq ?? 'todos';
      detalheGrupo = null;
      checkoutId = null;
      if (catCompra === 'equipamento') grupoEquipAberto = true;
      if (catCompra === 'personagem') grupoHeroiAberto = true;
      assinatura = '';
    } else if (ds.cmGrupoBase !== undefined) {
      detalheGrupo = { tipo: 'base', base: ds.cmGrupoBase };
      checkoutId = null;
      assinatura = '';
    } else if (ds.cmGrupoHeroi !== undefined) {
      detalheGrupo = { tipo: 'heroi', heroiId: ds.cmGrupoHeroi };
      checkoutId = null;
      assinatura = '';
    } else if (ds.rmtVoltar !== undefined) {
      detalheGrupo = null;
      checkoutId = null;
      assinatura = '';
    } else if (ds.rmtAbrirCheckout !== undefined) {
      checkoutId = ds.rmtAbrirCheckout;
      const oferta = ultimoEstado.rmt?.ofertasSemente?.find((o) => o.id === checkoutId);
      const saldo = ultimoEstado.rmt?.saldoBrl ?? 0;
      metodoPagto = oferta && saldo >= oferta.precoBrl ? 'saldo' : 'pix';
      assinatura = '';
      renderizar(ultimoEstado, true);
      painel?.querySelector('[data-checkout-cancelar]')?.focus();
      return;
    } else if (ds.checkoutMetodo !== undefined) {
      metodoPagto = ds.checkoutMetodo;
      assinatura = '';
    } else if (ds.checkoutCancelar !== undefined) {
      checkoutId = null;
      assinatura = '';
    } else if (ds.checkoutConfirmar !== undefined) {
      const res = acoes.comprarRmt?.(ds.checkoutConfirmar, metodoPagto);
      if (res?.ok) {
        checkoutId = null;
        mostrarToast(`Compra concluída: ${resumoAnuncioRmt(res.anuncio)}!`, 'bom');
        if (detalheGrupo && ofertasDoDetalhe(ultimoEstado).length === 0) {
          detalheGrupo = null;
        }
        assinatura = '';
      } else {
        mostrarToast(res?.motivo ?? 'Não foi possível concluir a compra.', 'ruim');
      }
    } else if (ds.venderCat !== undefined) {
      venderCat = ds.venderCat;
      venderItemUid = null;
      venderHeroiId = null;
      venderQtd = venderCat === 'berries'
        ? Math.min(ultimoEstado.berries ?? 0, 10000)
        : Math.min(ultimoEstado.gacha?.cristais ?? 0, 10);
      assinatura = '';
    } else if (ds.venderItem !== undefined) {
      venderItemUid = Number(ds.venderItem);
      assinatura = '';
    } else if (ds.venderHeroi !== undefined) {
      venderHeroiId = ds.venderHeroi;
      assinatura = '';
    } else if (ds.venderPresetQtd !== undefined) {
      venderQtd = Math.max(0, Number(ds.venderPresetQtd) || 0);
      assinatura = '';
    } else if (ds.venderAnunciar !== undefined) {
      const res = acoes.anunciarRmt?.({
        categoria: venderCat,
        precoBrl: Number(String(venderPreco).replace(',', '.')),
        itemUid: venderItemUid,
        qtd: venderQtd,
        heroiId: venderHeroiId,
        comEquipamento: venderComEquip,
      });
      if (res?.ok) {
        venderItemUid = null;
        venderHeroiId = null;
        mostrarToast(`Anúncio publicado por ${brl(res.anuncio.precoBrl)}!`, 'bom');
        abaAtiva = 'carteira';
        atualizarTabsUi();
        assinatura = '';
      } else {
        mostrarToast(res?.motivo ?? 'Não foi possível anunciar.', 'ruim');
      }
    } else if (ds.rmtCancelarAnuncio !== undefined) {
      const res = acoes.cancelarAnuncioRmt?.(ds.rmtCancelarAnuncio);
      if (res?.ok) {
        mostrarToast('Anúncio cancelado e ativo devolvido.', 'info');
        assinatura = '';
      } else {
        mostrarToast(res?.motivo ?? 'Não foi possível cancelar.', 'ruim');
      }
    }

    renderizar(ultimoEstado, true);
  });

  dialog?.addEventListener('change', (e) => {
    const el = e.target;
    if (el.id === 'rmtOrdem') {
      ordenacao = el.value;
      assinatura = '';
      if (ultimoEstado) renderizar(ultimoEstado, true);
    } else if (el.id === 'rmtFiltroRar') {
      filtroRaridade = el.value;
      detalheGrupo = null;
      checkoutId = null;
      assinatura = '';
      if (ultimoEstado) renderizar(ultimoEstado, true);
    } else if (el.matches('[data-vender-com-equip]')) {
      venderComEquip = Boolean(el.checked);
      assinatura = '';
      if (ultimoEstado) renderizar(ultimoEstado, true);
    }
  });

  dialog?.addEventListener('input', (e) => {
    const el = e.target;
    if (el.matches('[data-mb-preco]')) {
      mbPreco = el.value;
      const it = itemPorUid(ultimoEstado, mbItemUid);
      const resumo = painel?.querySelector('.mb-resumo');
      if (it && resumo) resumo.innerHTML = resumoPrecoBerries(it, soDigitos(mbPreco));
    } else if (el.id === 'rmtBusca') {
      buscaTexto = el.value;
      atualizarListaOfertasDom();
    } else if (el.matches('[data-vender-preco]')) {
      venderPreco = el.value;
      atualizarResumoTaxaDom();
    } else if (el.matches('[data-vender-qtd]')) {
      venderQtd = Math.max(0, Math.floor(Number(el.value) || 0));
      const hint = painel?.querySelector('.rmt-qtd-resumo');
      if (hint) {
        hint.textContent = venderCat === 'gema'
          ? `${num(venderQtd)} gemas selecionadas`
          : `฿ ${num(venderQtd)} Berries selecionados`;
      }
      atualizarResumoTaxaDom();
    }
  });

  function podePublicarAnuncio(estado) {
    const pNum = arredondarBrl(String(venderPreco).replace(',', '.'));
    return (
      Number.isFinite(pNum) && pNum >= RMT_CONFIG.precoMinBrl && pNum <= RMT_CONFIG.precoMaxBrl &&
      ((venderCat === 'equipamento' || venderCat === 'arma') ? Boolean(venderItemUid)
        : venderCat === 'personagem' ? Boolean(venderHeroiId && podeAnunciarHeroiRmt(estado, venderHeroiId).ok)
          : venderCat === 'gema' ? (venderQtd >= 1 && venderQtd <= (estado.gacha?.cristais ?? 0))
            : (venderQtd >= RMT_CONFIG.minBerries && venderQtd <= (estado.berries ?? 0)))
    );
  }

  function atualizarResumoTaxaDom() {
    if (!ultimoEstado) return;
    const p = Math.max(0, arredondarBrl(String(venderPreco).replace(',', '.')));
    const box = painel?.querySelector('.rmt-taxa-resumo');
    if (box) {
      const { taxa, liquido } = taxaRmt(p);
      box.innerHTML = `
        <div><span>Taxa do Mercado (5%)</span><b>− ${brl(taxa)}</b></div>
        <div class="liquido"><span>Você recebe em Saldo RMT</span><b>${brl(liquido)}</b></div>`;
    }
    const btn = painel?.querySelector('[data-vender-anunciar]');
    if (btn) {
      btn.textContent = `Anunciar no RMT · ${brl(p)}`;
      btn.disabled = !podePublicarAnuncio(ultimoEstado);
    }
  }

  function filtrarOfertas(estado) {
    const lista = [...(estado.rmt?.ofertasSemente ?? [])];
    const q = buscaTexto.trim().toLowerCase();
    return lista.filter((o) => {
      if (catCompra !== 'todos' && o.categoria !== catCompra) return false;
      if (catCompra === 'equipamento' && slotCompra !== 'todos') {
        if (BASES[o.item?.base]?.tipo !== slotCompra) return false;
      }
      if (catCompra === 'personagem' && filtroEquipHeroi !== 'todos') {
        const temEq = Boolean(o.comEquipamento && o.equipamentos?.length);
        if (filtroEquipHeroi === 'com' && !temEq) return false;
        if (filtroEquipHeroi === 'sem' && temEq) return false;
      }
      if (filtroRaridade !== 'todas') {
        if (o.categoria === 'equipamento' || o.categoria === 'arma') {
          if (o.item?.raridade !== filtroRaridade) return false;
        } else {
          return false;
        }
      }
      if (q) {
        const txt = `${resumoAnuncioRmt(o)} ${o.vendedor} ${NOME_CAT[o.categoria] ?? ''}`.toLowerCase();
        if (!txt.includes(q)) return false;
      }
      return true;
    });
  }

  function agruparParaLista(ofertas) {
    const grupos = [];
    const porBase = new Map();
    const porHeroi = new Map();

    for (const o of ofertas) {
      if (o.categoria === 'equipamento' || o.categoria === 'arma') {
        const chave = o.item.base;
        let g = porBase.get(chave);
        if (!g) {
          g = { tipo: 'base', chave, base: chave, categoria: o.categoria, ofertas: [] };
          porBase.set(chave, g);
          grupos.push(g);
        }
        g.ofertas.push(o);
      } else if (o.categoria === 'personagem') {
        const chave = o.heroi.id;
        let g = porHeroi.get(chave);
        if (!g) {
          g = { tipo: 'heroi', chave, heroiId: chave, categoria: 'personagem', ofertas: [] };
          porHeroi.set(chave, g);
          grupos.push(g);
        }
        g.ofertas.push(o);
      } else {
        grupos.push({ tipo: 'direto', chave: o.id, categoria: o.categoria, ofertas: [o] });
      }
    }

    for (const g of grupos) {
      g.ofertas.sort((a, b) => a.precoBrl - b.precoBrl || idxRar(a.item?.raridade) - idxRar(b.item?.raridade));
      g.minPreco = Math.min(...g.ofertas.map((o) => o.precoBrl));
      g.maxPreco = Math.max(...g.ofertas.map((o) => o.precoBrl));
    }

    grupos.sort((a, b) => (ordenacao === 'maior' ? b.minPreco - a.minPreco : a.minPreco - b.minPreco));
    return grupos;
  }

  function ofertasDoDetalhe(estado) {
    if (!detalheGrupo) return [];
    const todas = estado.rmt?.ofertasSemente ?? [];
    if (detalheGrupo.tipo === 'base') {
      return todas
        .filter((o) => (o.categoria === 'equipamento' || o.categoria === 'arma') && o.item?.base === detalheGrupo.base)
        .sort((a, b) => idxRar(a.item?.raridade) - idxRar(b.item?.raridade) || a.precoBrl - b.precoBrl);
    }
    if (detalheGrupo.tipo === 'heroi') {
      return todas
        .filter((o) => o.categoria === 'personagem' && o.heroi?.id === detalheGrupo.heroiId)
        .sort((a, b) => a.precoBrl - b.precoBrl);
    }
    return [];
  }

  function renderCheckoutInline(estado) {
    if (!checkoutId) return '';
    const oferta = estado.rmt?.ofertasSemente?.find((o) => o.id === checkoutId);
    if (!oferta) return '';
    const saldo = estado.rmt?.saldoBrl ?? 0;
    const podeSaldo = saldo >= oferta.precoBrl;
    const detalheEquips = oferta.categoria === 'personagem' && oferta.equipamentos?.length
      ? `<ul class="rmt-checkout-equips">${oferta.equipamentos.map(({ slot, item }) => {
        const rar = RARIDADES_ITEM[item.raridade] ?? RARIDADES_ITEM.comum;
        const ref = item.refino ? ` +${item.refino}` : '';
        return `<li>
          <img src="${iconeItem(item)}" alt="">
          <span><b>${esc(SLOTS[slot]?.nome ?? slot)}:</b> <em style="color:${corRar(item.raridade)}">${esc(nomeItem(item))}${ref}</em> (${esc(rar.nome)}) · ${esc(textoAtributos(item))}</span>
        </li>`;
      }).join('')}</ul>`
      : '';

    return `
      <section class="rmt-checkout-box" aria-label="Confirmação de compra">
        <div class="rmt-checkout-topo">
          <div>
            <small>Confirmar Compra RMT</small>
            <h2>${esc(resumoAnuncioRmt(oferta))}</h2>
            <p>Vendedor: <b>${esc(oferta.vendedor)}</b> · Valor: <b>${brl(oferta.precoBrl)}</b></p>
          </div>
          <span class="rmt-checkout-valor">${brl(oferta.precoBrl)}</span>
        </div>
        ${detalheEquips}
        <div class="rmt-checkout-metodos">
          <span>Pagamento:</span>
          <button type="button" class="com-pill-btn ${metodoPagto === 'saldo' ? 'ativo' : ''}" data-checkout-metodo="saldo" ${podeSaldo ? '' : 'disabled'}>
            Saldo RMT (${brl(saldo)})
          </button>
          <button type="button" class="com-pill-btn ${metodoPagto === 'pix' ? 'ativo' : ''}" data-checkout-metodo="pix">
            PIX Instantâneo (Simulação R$)
          </button>
        </div>
        <footer class="rmt-checkout-acoes">
          <button type="button" class="com-btn-mad" data-checkout-cancelar autofocus>Cancelar</button>
          <button type="button" class="com-btn-ouro" data-checkout-confirmar="${esc(oferta.id)}" ${metodoPagto === 'saldo' && !podeSaldo ? 'disabled' : ''}>
            Confirmar Compra · ${brl(oferta.precoBrl)}
          </button>
        </footer>
      </section>`;
  }

  function renderLinhaGrupo(g) {
    if (g.tipo === 'base') {
      const refOferta = g.ofertas[g.ofertas.length - 1];
      const def = BASES[g.base];
      const tipoNome = TIPOS_ITEM[def?.tipo]?.nome ?? def?.tipo ?? '';
      const set = obterSetDoItem(refOferta.item);
      const rarsUnicas = [...new Set(g.ofertas.map((o) => o.item.raridade))]
        .sort((a, b) => idxRar(a) - idxRar(b));
      const maiorRar = rarsUnicas[rarsUnicas.length - 1] ?? 'comum';
      const pillsRar = rarsUnicas.map((r) => {
        const info = RARIDADES_ITEM[r] ?? RARIDADES_ITEM.comum;
        return `<span class="cm-rar-dot" style="--rar:${corRar(r)}">${esc(info.nome)}</span>`;
      }).join('');
      const faixa = g.minPreco === g.maxPreco
        ? `<strong>${brl(g.minPreco)}</strong>`
        : `<strong>${brl(g.minPreco)}</strong><small>até ${brl(g.maxPreco)}</small>`;

      return `
        <button type="button" class="cm-row" data-cm-grupo-base="${esc(g.base)}">
          <div class="cm-row-item">
            <span class="com-slot-ico" style="--rar:${corRar(maiorRar)}">
              <img src="${iconeItem(refOferta.item)}" alt="">
            </span>
            <div class="cm-row-txt">
              <strong style="color:${corRar(maiorRar)}">${esc(def?.nome ?? g.base)}</strong>
              <small>${esc(tipoNome)}${set ? ` · Set ${esc(set.nome)}` : ''} · Nv ${refOferta.item.nivelReq ?? 1}+</small>
              <div class="cm-rar-dots">${pillsRar}</div>
            </div>
          </div>
          <div class="cm-row-preco">
            <small>${g.ofertas.length > 1 ? 'A partir de' : 'Preço'}</small>
            ${faixa}
          </div>
          <div class="cm-row-estoque">
            <small>Em estoque</small>
            <b>${g.ofertas.length}</b>
          </div>
          <span class="cm-row-seta" aria-hidden="true">›</span>
        </button>`;
    }

    if (g.tipo === 'heroi') {
      const def = TRIPULANTES[g.heroiId];
      const temCom = g.ofertas.some((o) => o.comEquipamento && o.equipamentos?.length);
      const temSem = g.ofertas.some((o) => !o.comEquipamento || !o.equipamentos?.length);
      const badges = [
        temCom ? '<span class="rmt-equip-badge com">Com equip.</span>' : '',
        temSem ? '<span class="rmt-equip-badge sem">Sem equip.</span>' : '',
      ].filter(Boolean).join('');
      const faixa = g.minPreco === g.maxPreco
        ? `<strong>${brl(g.minPreco)}</strong>`
        : `<strong>${brl(g.minPreco)}</strong><small>até ${brl(g.maxPreco)}</small>`;

      return `
        <button type="button" class="cm-row" data-cm-grupo-heroi="${esc(g.heroiId)}">
          <div class="cm-row-item">
            <div class="rmt-heroi-ret cm-heroi-ret">
              <img src="${esc(def?.retrato ?? '')}" alt="${esc(def?.nome ?? '')}">
              <span>${esc(def?.raridade ?? '')}</span>
            </div>
            <div class="cm-row-txt">
              <strong>${esc(def?.nome ?? g.heroiId)}</strong>
              <small>${esc(PAPEIS[def?.papel]?.nome ?? def?.papel ?? '')} · ${g.ofertas.length} oferta${g.ofertas.length > 1 ? 's' : ''}</small>
              <div class="cm-rar-dots">${badges}</div>
            </div>
          </div>
          <div class="cm-row-preco">
            <small>${g.ofertas.length > 1 ? 'A partir de' : 'Preço'}</small>
            ${faixa}
          </div>
          <div class="cm-row-estoque">
            <small>Em estoque</small>
            <b>${g.ofertas.length}</b>
          </div>
          <span class="cm-row-seta" aria-hidden="true">›</span>
        </button>`;
    }

    const o = g.ofertas[0];
    const ehGema = o.categoria === 'gema';
    const unit = ehGema
      ? `${brl(o.precoBrl / Math.max(1, o.qtd))} / gema`
      : `${brl((o.precoBrl / Math.max(1, o.qtd)) * 10000)} / 10k`;
    return `
      <div class="cm-row cm-row-direto">
        <div class="cm-row-item">
          <span class="com-slot-ico ${ehGema ? 'com-slot-gema' : 'com-slot-berry'}">
            ${ehGema ? '<img class="gema" src="assets/ui/gema.png" alt="">' : svgBerryMoeda()}
          </span>
          <div class="cm-row-txt">
            <strong>${ehGema ? `${num(o.qtd)} Gemas` : `฿ ${num(o.qtd)} Berries`}</strong>
            <small>Vendedor: ${esc(o.vendedor)} · ${unit}</small>
          </div>
        </div>
        <div class="cm-row-preco">
          <small>Preço</small>
          <strong>${brl(o.precoBrl)}</strong>
        </div>
        <div class="cm-row-estoque">
          <small>Estoque</small>
          <b>1</b>
        </div>
        <button type="button" class="com-btn-ouro" data-rmt-abrir-checkout="${esc(o.id)}">Comprar</button>
      </div>`;
  }

  function renderListaOfertasHtml(estado) {
    const ofertas = filtrarOfertas(estado);
    const grupos = agruparParaLista(ofertas);
    if (!grupos.length) {
      return '<p class="com-vazio">Nenhuma oferta disponível para os filtros selecionados.</p>';
    }
    return `
      <div class="cm-lista-cab">
        <span>Item / Categoria</span>
        <span>Preço Base</span>
        <span>Em Estoque</span>
        <span aria-hidden="true"></span>
      </div>
      <div class="cm-lista">${grupos.map(renderLinhaGrupo).join('')}</div>`;
  }

  function atualizarListaOfertasDom() {
    if (!ultimoEstado || abaAtiva !== 'comprar' || detalheGrupo) return;
    const wrap = painel?.querySelector('#rmtListaWrap');
    if (wrap) wrap.innerHTML = renderListaOfertasHtml(ultimoEstado);
  }

  function renderDetalheGrupo(estado) {
    const ofertas = ofertasDoDetalhe(estado);
    if (!ofertas.length) {
      return `
        <div class="cm-detalhe-topo">
          <button type="button" class="com-btn-mad" data-rmt-voltar>← Voltar</button>
          <p class="com-vazio">Este item não possui mais ofertas no momento.</p>
        </div>`;
    }

    if (detalheGrupo.tipo === 'base') {
      const refItem = ofertas[0].item;
      const def = BASES[detalheGrupo.base];
      const set = obterSetDoItem(refItem);
      const tipoNome = TIPOS_ITEM[def?.tipo]?.nome ?? def?.tipo ?? '';

      const linhas = ofertas.map((o) => {
        const it = o.item;
        const rar = RARIDADES_ITEM[it.raridade] ?? RARIDADES_ITEM.comum;
        const ref = it.refino ? ` +${it.refino}` : '';
        const sel = checkoutId === o.id;
        return `
          <div class="cm-rar-row ${sel ? 'em-checkout' : ''}">
            <div class="cm-rar-info">
              <span class="com-slot-ico pq" style="--rar:${corRar(it.raridade)}">
                <img src="${iconeItem(it)}" alt="">
                ${it.refino ? `<span class="com-ref">+${it.refino}</span>` : ''}
              </span>
              <div>
                <strong style="color:${corRar(it.raridade)}">${esc(rar.nome)}${ref}</strong>
                <small>${esc(textoAtributos(it) || 'Sem atributos extras')}</small>
              </div>
            </div>
            <div class="cm-rar-vend">
              <small>Vendedor</small>
              <span>${esc(o.vendedor)}</span>
            </div>
            <div class="cm-rar-preco">
              <small>Preço</small>
              <b>${brl(o.precoBrl)}</b>
            </div>
            <button type="button" class="com-btn-ouro" data-rmt-abrir-checkout="${esc(o.id)}">
              ${sel ? 'No checkout' : 'Comprar'}
            </button>
          </div>`;
      }).join('');

      return `
        <div class="cm-detalhe">
          <div class="cm-detalhe-topo">
            <button type="button" class="com-btn-mad" data-rmt-voltar>← Voltar</button>
            <span class="com-slot-ico" style="--rar:${corRar(ofertas[ofertas.length - 1].item.raridade)}">
              <img src="${iconeItem(refItem)}" alt="">
            </span>
            <div>
              <h2>${esc(def?.nome ?? detalheGrupo.base)}</h2>
              <small>${esc(tipoNome)}${set ? ` · Set ${esc(set.nome)}` : ''} · Nv necessário: ${refItem.nivelReq ?? 1}+</small>
            </div>
          </div>
          ${renderCheckoutInline(estado)}
          <div class="cm-rar-tabela">
            <header class="cm-rar-cab">
              <span>Preço por Raridade &amp; Atributos</span>
              <span>Vendedor</span>
              <span>Valor (R$)</span>
              <span></span>
            </header>
            ${linhas}
          </div>
        </div>`;
    }

    const def = TRIPULANTES[detalheGrupo.heroiId];
    const linhas = ofertas.map((o) => {
      const h = o.heroi;
      const eqs = o.equipamentos ?? [];
      const temEquip = Boolean(o.comEquipamento && eqs.length);
      const sel = checkoutId === o.id;
      return `
        <div class="cm-rar-row cm-rar-row-heroi ${sel ? 'em-checkout' : ''}">
          <div class="cm-rar-info">
            <div>
              <div class="cm-heroi-det-badges">
                <strong>Nv ${num(h.nivel)}</strong>
                <span class="rmt-estrelas-row">${estrelasHtml(h.estrelas)}</span>
                <span class="rmt-equip-badge ${temEquip ? 'com' : 'sem'}">
                  ${temEquip ? `Com ${eqs.length} equip.` : 'Sem equipamentos'}
                </span>
              </div>
              ${temEquip ? renderMiniIconesEquip(eqs) : '<small>Tripulante avulso (sem peças equipadas)</small>'}
            </div>
          </div>
          <div class="cm-rar-vend">
            <small>Vendedor</small>
            <span>${esc(o.vendedor)}</span>
          </div>
          <div class="cm-rar-preco">
            <small>Preço</small>
            <b>${brl(o.precoBrl)}</b>
          </div>
          <button type="button" class="com-btn-ouro" data-rmt-abrir-checkout="${esc(o.id)}">
            ${sel ? 'No checkout' : 'Comprar'}
          </button>
        </div>`;
    }).join('');

    return `
      <div class="cm-detalhe">
        <div class="cm-detalhe-topo">
          <button type="button" class="com-btn-mad" data-rmt-voltar>← Voltar</button>
          <div class="rmt-heroi-ret cm-heroi-ret">
            <img src="${esc(def?.retrato ?? '')}" alt="">
            <span>${esc(def?.raridade ?? '')}</span>
          </div>
          <div>
            <h2>${esc(def?.nome ?? detalheGrupo.heroiId)}</h2>
            <small>${esc(PAPEIS[def?.papel]?.nome ?? def?.papel ?? '')} · ${ofertas.length} oferta${ofertas.length > 1 ? 's' : ''} disponível${ofertas.length > 1 ? 'eis' : ''}</small>
          </div>
        </div>
        ${renderCheckoutInline(estado)}
        <div class="cm-rar-tabela">
          <header class="cm-rar-cab">
            <span>Oferta &amp; Equipamentos</span>
            <span>Vendedor</span>
            <span>Valor (R$)</span>
            <span></span>
          </header>
          ${linhas}
        </div>
      </div>`;
  }

  function renderSidebar(estado) {
    if (!RMT_LIBERADO) {
      reporOfertasBerries(estado);
      const m = garantirMercadoBerries(estado);
      return `
        <section class="cm-saldo-box">
          <small>Saldo em Berries</small>
          <strong>฿ ${num(estado.berries ?? 0)}</strong>
          <button type="button" class="cm-saldo-btn" data-rmt-ir-aba="berries">Ver Mercado em Berries</button>
          <div class="cm-saldo-meta">
            <span>Gemas: <b>${num(estado.gacha?.cristais ?? 0)}</b></span>
            <span>Ofertas Berries: <b>${num(m.ofertas?.length ?? 0)}</b></span>
            <span>Meus anúncios: <b>${num(m.anuncios?.length ?? 0)}</b></span>
            <span>Mercado RMT (R$): <b>🔒 Em breve</b></span>
          </div>
        </section>
        <nav class="cm-cats" aria-label="Mercado disponível">
          <button type="button" class="cm-cat-btn ${abaAtiva === 'berries' ? 'ativo' : ''}" data-rmt-ir-aba="berries">
            <span>🪙 Mercado em Berries</span><b>${num(m.ofertas?.length ?? 0)}</b>
          </button>
        </nav>`;
    }
    const r = garantirComercio(estado);
    const ofertas = r.ofertasSemente ?? [];

    const saldoBox = `
      <section class="cm-saldo-box">
        <small>Saldo RMT</small>
        <strong>${brl(r.saldoBrl)}</strong>
        <button type="button" class="cm-saldo-btn" data-rmt-ir-aba="carteira">Gerenciar Carteira</button>
        <div class="cm-saldo-meta">
          <span>Gemas: <b>${num(estado.gacha?.cristais ?? 0)}</b></span>
          <span>Berries: <b>฿ ${num(estado.berries ?? 0)}</b></span>
          <span>Taxa de venda: <b>5%</b></span>
        </div>
      </section>`;

    if (abaAtiva === 'comprar') {
      const cntTodos = ofertas.length;
      const cntArma = ofertas.filter((o) => o.categoria === 'arma').length;
      const eqOfertas = ofertas.filter((o) => o.categoria === 'equipamento');
      const cntGemas = ofertas.filter((o) => o.categoria === 'gema').length;
      const cntBerries = ofertas.filter((o) => o.categoria === 'berries').length;
      const pjOfertas = ofertas.filter((o) => o.categoria === 'personagem');
      const pjCom = pjOfertas.filter((o) => o.comEquipamento && o.equipamentos?.length).length;
      const pjSem = pjOfertas.length - pjCom;

      const subEquips = SLOTS_EQUIP_SIDEBAR.map((s) => {
        const qtd = s.id === 'todos'
          ? eqOfertas.length
          : eqOfertas.filter((o) => BASES[o.item?.base]?.tipo === s.id).length;
        const ativo = catCompra === 'equipamento' && slotCompra === s.id;
        return `
          <button type="button" class="cm-subcat-btn ${ativo ? 'ativo' : ''}" data-cm-cat="equipamento" data-cm-slot="${s.id}">
            <span>${esc(s.nome)}</span>
            <b>${qtd}</b>
          </button>`;
      }).join('');

      const subHerois = [
        ['todos', 'Todos Personagens', pjOfertas.length],
        ['com', 'Com Equipamento', pjCom],
        ['sem', 'Sem Equipamento', pjSem],
      ].map(([id, nome, qtd]) => {
        const ativo = catCompra === 'personagem' && filtroEquipHeroi === id;
        return `
          <button type="button" class="cm-subcat-btn ${ativo ? 'ativo' : ''}" data-cm-cat="personagem" data-cm-heroi-eq="${id}">
            <span>${esc(nome)}</span>
            <b>${qtd}</b>
          </button>`;
      }).join('');

      return `
        ${saldoBox}
        <nav class="cm-cats" aria-label="Categorias do Mercado RMT">
          <button type="button" class="cm-cat-btn ${catCompra === 'todos' ? 'ativo' : ''}" data-cm-cat="todos">
            <span>🏪 Todos os Itens</span><b>${cntTodos}</b>
          </button>
          <button type="button" class="cm-cat-btn ${catCompra === 'arma' ? 'ativo' : ''}" data-cm-cat="arma">
            <span>⚔️ Armas</span><b>${cntArma}</b>
          </button>
          <details class="cm-cat-group" data-cm-grupo="equip" ${grupoEquipAberto ? 'open' : ''}>
            <summary><span>🛡️ Equipamentos</span><b>${eqOfertas.length}</b></summary>
            <div class="cm-subcats">${subEquips}</div>
          </details>
          <button type="button" class="cm-cat-btn ${catCompra === 'gema' ? 'ativo' : ''}" data-cm-cat="gema">
            <span class="cm-cat-gema"><img class="gema" src="assets/ui/gema.png" alt=""> Gemas</span><b>${cntGemas}</b>
          </button>
          <button type="button" class="cm-cat-btn ${catCompra === 'berries' ? 'ativo' : ''}" data-cm-cat="berries">
            <span>🪙 Berries</span><b>${cntBerries}</b>
          </button>
          <details class="cm-cat-group" data-cm-grupo="personagem" ${grupoHeroiAberto ? 'open' : ''}>
            <summary><span>🏴‍☠️ Personagens</span><b>${pjOfertas.length}</b></summary>
            <div class="cm-subcats">${subHerois}</div>
          </details>
        </nav>`;
    }

    if (abaAtiva === 'vender') {
      const inv = estado.inventario ?? [];
      const eqLivres = inv.filter((i) => BASES[i.base]?.tipo !== 'arma' && podeAnunciarItemRmt(estado, i.uid).ok).length;
      const arLivres = inv.filter((i) => BASES[i.base]?.tipo === 'arma' && podeAnunciarItemRmt(estado, i.uid).ok).length;
      const herois = Object.keys(TRIPULANTES).filter((id) => podeAnunciarHeroiRmt(estado, id).ok).length;
      const counts = {
        equipamento: eqLivres,
        arma: arLivres,
        gema: estado.gacha?.cristais ?? 0,
        berries: Math.floor((estado.berries ?? 0) / 1000) + 'k',
        personagem: herois,
      };
      return `
        ${saldoBox}
        <nav class="cm-cats" aria-label="Categorias para anunciar">
          ${CATEGORIAS_RMT.map((c) => `
            <button type="button" class="cm-cat-btn ${venderCat === c.id ? 'ativo' : ''}" data-vender-cat="${c.id}">
              <span>${esc(c.nome)}</span><b>${counts[c.id]}</b>
            </button>`).join('')}
        </nav>`;
    }

    return `
      ${saldoBox}
      <nav class="cm-cats" aria-label="Atalhos da Carteira">
        <button type="button" class="cm-cat-btn" data-rmt-ir-aba="comprar"><span>🛒 Voltar às Compras</span><b>${ofertas.length}</b></button>
        <button type="button" class="cm-cat-btn" data-rmt-ir-aba="vender"><span>💰 Novo Anúncio</span><b>+</b></button>
      </nav>`;
  }

  function renderAbaComprar(estado) {
    if (detalheGrupo) return renderDetalheGrupo(estado);

    const r = garantirComercio(estado);
    const rarOpts = [
      '<option value="todas">Todas raridades</option>',
      ...ORDEM_RARIDADE.slice(0, 7).map((key) => `<option value="${key}" ${filtroRaridade === key ? 'selected' : ''}>${esc(RARIDADES_ITEM[key].nome)}</option>`),
    ].join('');

    const tituloFiltro = catCompra === 'todos'
      ? 'Todos os Itens'
      : catCompra === 'equipamento'
        ? (slotCompra === 'todos' ? 'Equipamentos' : (SLOTS_EQUIP_SIDEBAR.find((s) => s.id === slotCompra)?.nome ?? 'Equipamentos'))
        : (NOME_CAT[catCompra] ?? 'Ofertas');

    return `
      <div class="cm-topbar">
        <span class="cm-crumb">${esc(tituloFiltro)}</span>
        <select id="rmtFiltroRar" class="com-select" aria-label="Filtrar por raridade">${rarOpts}</select>
        <input type="search" id="rmtBusca" class="com-input cm-busca" value="${esc(buscaTexto)}" placeholder="Buscar item, herói ou vendedor..." aria-label="Buscar ofertas RMT">
        <select id="rmtOrdem" class="com-select" aria-label="Ordenar ofertas">
          <option value="menor" ${ordenacao === 'menor' ? 'selected' : ''}>Menor preço</option>
          <option value="maior" ${ordenacao === 'maior' ? 'selected' : ''}>Maior preço</option>
        </select>
        <button type="button" class="com-btn-mad" data-rmt-ir-aba="carteira">Status (${r.anuncios.length})</button>
      </div>
      ${renderCheckoutInline(estado)}
      <div id="rmtListaWrap">${renderListaOfertasHtml(estado)}</div>`;
  }

  function renderAbaVender(estado) {
    let listaHtml = '';
    let previewHtml = '';

    if (venderCat === 'equipamento' || venderCat === 'arma') {
      const itens = (estado.inventario ?? []).filter((it) => {
        const tipo = BASES[it.base]?.tipo;
        return venderCat === 'arma' ? tipo === 'arma' : tipo !== 'arma';
      }).sort((a, b) => (donoDoItem(estado, a.uid) ? 1 : 0) - (donoDoItem(estado, b.uid) ? 1 : 0) || b.uid - a.uid);

      if (!venderItemUid || !itens.some((i) => i.uid === venderItemUid && podeAnunciarItemRmt(estado, i.uid).ok)) {
        const primeiroLivre = itens.find((i) => podeAnunciarItemRmt(estado, i.uid).ok);
        venderItemUid = primeiroLivre?.uid ?? null;
      }

      listaHtml = itens.length
        ? `<div class="rmt-lista-ativos">${itens.map((it) => {
          const check = podeAnunciarItemRmt(estado, it.uid);
          const rar = RARIDADES_ITEM[it.raridade] ?? RARIDADES_ITEM.comum;
          const ref = it.refino ? ` +${it.refino}` : '';
          const dono = donoDoItem(estado, it.uid);
          const sel = venderItemUid === it.uid;
          const status = !check.ok
            ? (dono ? `Equipado (${TRIPULANTES[dono]?.curto ?? dono})` : 'Vinculado')
            : `Nv ${it.nivelReq ?? 1}+`;
          return `
            <button type="button" class="rmt-ativo-btn ${sel ? 'selecionado' : ''}" data-vender-item="${it.uid}" ${check.ok ? '' : 'disabled'}>
              <span class="com-slot-ico pq" style="--rar:${corRar(it.raridade)}"><img src="${iconeItem(it)}" alt=""></span>
              <span class="rmt-ativo-info">
                <b style="color:${corRar(it.raridade)}">${esc(nomeItem(it))}${ref}</b>
                <small>${esc(rar.nome)} · ${esc(status)}</small>
              </span>
            </button>`;
        }).join('')}</div>`
        : `<p class="com-vazio">Nenhum(a) ${venderCat === 'arma' ? 'arma' : 'equipamento'} na mochila.</p>`;

      const itemSel = venderItemUid ? itemPorUid(estado, venderItemUid) : null;
      if (itemSel) {
        const rar = RARIDADES_ITEM[itemSel.raridade] ?? RARIDADES_ITEM.comum;
        const ref = itemSel.refino ? ` +${itemSel.refino}` : '';
        previewHtml = `
          <div class="rmt-preview-card">
            <div class="com-slot-ico" style="--rar:${corRar(itemSel.raridade)}"><img src="${iconeItem(itemSel)}" alt=""></div>
            <div>
              <strong style="color:${corRar(itemSel.raridade)}">${esc(nomeItem(itemSel))}${ref}</strong>
              <small>${esc(rar.nome)} · ${esc(textoAtributos(itemSel) || 'Sem atributos extras')}</small>
            </div>
          </div>`;
      } else {
        previewHtml = '<p class="com-vazio-mini">Selecione um item livre da lista à esquerda (itens equipados ou Celestial/Divine não podem ser anunciados diretamente).</p>';
      }
    } else if (venderCat === 'gema' || venderCat === 'berries') {
      const ehGema = venderCat === 'gema';
      const saldo = ehGema ? (estado.gacha?.cristais ?? 0) : (estado.berries ?? 0);
      const min = ehGema ? 1 : RMT_CONFIG.minBerries;
      if (venderQtd > saldo) venderQtd = saldo;
      if (venderQtd < min && saldo >= min) venderQtd = min;

      const presets = ehGema
        ? [10, 50, 100, saldo].filter((v, i, arr) => v > 0 && arr.indexOf(v) === i)
        : [10000, 50000, 250000, 1000000, saldo].filter((v, i, arr) => v >= min && v <= saldo && arr.indexOf(v) === i);

      listaHtml = `
        <div class="rmt-moeda-box">
          <div class="rmt-moeda-saldo">
            <span>Saldo disponível:</span>
            <b>${ehGema ? `${num(saldo)} Gemas` : `฿ ${num(saldo)} Berries`}</b>
          </div>
          <label class="com-label">
            Quantidade para anunciar (${ehGema ? 'mín. 1' : `mín. ฿ ${num(min)}`}):
            <input type="number" class="com-input" data-vender-qtd min="${min}" max="${Math.max(min, saldo)}" step="${ehGema ? 1 : 1000}" value="${venderQtd}" ${saldo < min ? 'disabled' : ''}>
          </label>
          <div class="com-pills">
            ${presets.map((v) => `<button type="button" class="com-pill-btn" data-vender-preset-qtd="${v}">${v === saldo ? 'Tudo' : num(v)}</button>`).join('')}
          </div>
          <small class="rmt-qtd-resumo">${ehGema ? `${num(venderQtd)} gemas selecionadas` : `฿ ${num(venderQtd)} Berries selecionados`}</small>
        </div>`;

      previewHtml = `
        <div class="rmt-preview-card">
          <div class="com-slot-ico ${ehGema ? 'com-slot-gema' : 'com-slot-berry'}">
            ${ehGema ? '<img class="gema" src="assets/ui/gema.png" alt="">' : svgBerryMoeda()}
          </div>
          <div>
            <strong>${ehGema ? `${num(venderQtd)} Gemas` : `฿ ${num(venderQtd)} Berries`}</strong>
            <small>${saldo < min ? 'Saldo insuficiente para anunciar nesta categoria.' : 'O saldo anunciado fica reservado até a venda ou cancelamento.'}</small>
          </div>
        </div>`;
    } else if (venderCat === 'personagem') {
      const herois = Object.keys(TRIPULANTES)
        .filter((id) => estado.tripulantes[id]?.obtido)
        .sort((a, b) => (podeAnunciarHeroiRmt(estado, b).ok ? 1 : 0) - (podeAnunciarHeroiRmt(estado, a).ok ? 1 : 0) || (estado.tripulantes[b].nivel ?? 1) - (estado.tripulantes[a].nivel ?? 1));

      if (!venderHeroiId || !herois.includes(venderHeroiId)) {
        venderHeroiId = herois.find((id) => podeAnunciarHeroiRmt(estado, id).ok) ?? null;
      }

      listaHtml = herois.length
        ? `<div class="rmt-lista-ativos">${herois.map((id) => {
          const t = estado.tripulantes[id];
          const def = TRIPULANTES[id];
          const check = podeAnunciarHeroiRmt(estado, id);
          const { negociaveis } = equipamentosDoHeroiParaRmt(estado, id);
          const sel = venderHeroiId === id;
          return `
            <button type="button" class="rmt-ativo-btn ${sel ? 'selecionado' : ''}" data-vender-heroi="${id}" ${check.ok ? '' : 'disabled'}>
              <img class="rmt-ativo-ret" src="${esc(def.retrato)}" alt="">
              <span class="rmt-ativo-info">
                <b>${esc(def.nome)} (${esc(def.raridade)})</b>
                <small>Nv ${num(t.nivel)} · ${negociaveis.length} equip.${check.ok ? '' : ` · ${check.motivo}`}</small>
              </span>
            </button>`;
        }).join('')}</div>`
        : '<p class="com-vazio">Nenhum tripulante obtido disponível.</p>';

      if (venderHeroiId && estado.tripulantes[venderHeroiId]?.obtido) {
        const t = estado.tripulantes[venderHeroiId];
        const def = TRIPULANTES[venderHeroiId];
        const { negociaveis, vinculados } = equipamentosDoHeroiParaRmt(estado, venderHeroiId);
        const labelPecas = negociaveis.length === 1 ? 'peça negociável' : 'peças negociáveis';
        const slotsPreview = Object.entries(SLOTS).map(([slotKey, slotDef]) => {
          const uid = t.equip?.[slotKey];
          const it = uid ? itemPorUid(estado, uid) : null;
          if (!it) {
            return `<span class="rmt-slot-mini vazio" title="${esc(slotDef.nome)}: vazio">${esc(slotDef.nome.slice(0, 3))}</span>`;
          }
          const rar = RARIDADES_ITEM[it.raridade] ?? RARIDADES_ITEM.comum;
          const travado = Boolean(rar.travado);
          return `<span class="rmt-slot-mini ${travado || !venderComEquip ? 'fora' : 'incluso'}" style="--rar:${corRar(it.raridade)}" title="${esc(slotDef.nome)}: ${esc(nomeItem(it))} (${esc(rar.nome)})${travado ? ' — vinculado, fica na mochila' : ''}">
            <img src="${iconeItem(it)}" alt="">
          </span>`;
        }).join('');

        previewHtml = `
          <div class="rmt-preview-card">
            <img class="rmt-ativo-ret grande" src="${esc(def.retrato)}" alt="">
            <div>
              <strong>${esc(def.nome)} (${esc(def.raridade)})</strong>
              <small>Nv ${num(t.nivel)} · ${t.estrelas}★ · ${esc(PAPEIS[def.papel]?.nome ?? def.papel)}</small>
            </div>
          </div>
          <label class="rmt-check-equip">
            <input type="checkbox" data-vender-com-equip ${venderComEquip ? 'checked' : ''} ${negociaveis.length ? '' : 'disabled'}>
            <span>Incluir equipamentos vestidos (${negociaveis.length} ${labelPecas})</span>
          </label>
          <div class="rmt-slots-6">${slotsPreview}</div>
          ${vinculados.length ? `<small class="rmt-aviso-vinc">⚠ ${vinculados.length} peça(s) Celestial/Divine vinculada(s) voltam para sua mochila.</small>` : ''}`;
      } else {
        previewHtml = '<p class="com-vazio-mini">Selecione um tripulante disponível para anunciar (com ou sem os equipamentos vestidos).</p>';
      }
    }

    const pNum = Math.max(0, arredondarBrl(String(venderPreco).replace(',', '.')));
    const { taxa, liquido } = taxaRmt(pNum);
    const podePublicar = podePublicarAnuncio(estado);

    return `
      <div class="rmt-vender-split">
        <section class="rmt-vender-col">
          <h2>1. Escolha (${esc(NOME_CAT[venderCat] ?? venderCat)})</h2>
          ${listaHtml}
        </section>
        <section class="rmt-vender-col rmt-vender-form">
          <h2>2. Detalhes &amp; Preço em R$</h2>
          ${previewHtml}
          <label class="com-label">
            Preço do anúncio (R$ ${RMT_CONFIG.precoMinBrl} a R$ ${num(RMT_CONFIG.precoMaxBrl)}):
            <input type="number" class="com-input" data-vender-preco min="${RMT_CONFIG.precoMinBrl}" max="${RMT_CONFIG.precoMaxBrl}" step="0.5" value="${esc(venderPreco)}">
          </label>
          <div class="rmt-taxa-resumo">
            <div><span>Taxa do Mercado (5%)</span><b>− ${brl(taxa)}</b></div>
            <div class="liquido"><span>Você recebe em Saldo RMT</span><b>${brl(liquido)}</b></div>
          </div>
          <button type="button" class="com-btn-ouro rmt-btn-anunciar" data-vender-anunciar ${podePublicar ? '' : 'disabled'}>
            Anunciar no RMT · ${brl(pNum)}
          </button>
        </section>
      </div>`;
  }

  function renderAbaCarteira(estado) {
    const r = garantirComercio(estado);
    const meus = r.anuncios ?? [];
    const hist = r.historico ?? [];

    const meusHtml = meus.length
      ? meus.map((a) => `
        <li class="rmt-meu-item">
          <div>
            <strong>${esc(resumoAnuncioRmt(a))}</strong>
            <small>${esc(NOME_CAT[a.categoria] ?? a.categoria)} · Anunciado por <b>${brl(a.precoBrl)}</b></small>
          </div>
          <div class="rmt-meu-acoes">
            <button type="button" class="com-btn-mad" data-rmt-cancelar-anuncio="${esc(a.id)}">Cancelar e devolver</button>
          </div>
        </li>`).join('')
      : '<p class="com-vazio">Você não tem anúncios ativos no momento. Crie um na aba Vender!</p>';

    const histHtml = hist.length
      ? hist.map((h) => `
        <li class="rmt-hist-item ${h.tipo}">
          <div>
            <b>${h.tipo === 'venda' ? 'Venda concluída' : 'Compra'} · ${esc(h.resumo)}</b>
            <small>${h.tipo === 'venda' ? `Taxa ${brl(h.taxaBrl ?? 0)} · Líquido ${brl(h.liquidoBrl ?? h.precoBrl)}` : `Pago via ${h.metodo === 'pix' ? 'PIX (simulado)' : 'Saldo RMT'}`}</small>
          </div>
          <span class="rmt-hist-val">${h.tipo === 'venda' ? '+' : '−'} ${brl(h.tipo === 'venda' ? (h.liquidoBrl ?? h.precoBrl) : h.precoBrl)}</span>
        </li>`).join('')
      : '<p class="com-vazio">Nenhuma movimentação registrada ainda.</p>';

    return `
      <div class="rmt-carteira-aviso">
        <b>Modo local (Fase 0–4):</b> compras, vendas e Saldo RMT em dinheiro real são simulados e salvos localmente no navegador até a integração cloud.
      </div>
      <div class="rmt-carteira-resumo">
        <div><small>Saldo RMT</small><strong>${brl(r.saldoBrl)}</strong></div>
        <div><small>Meus anúncios</small><strong>${meus.length}</strong></div>
        <div><small>Transações</small><strong>${hist.length}</strong></div>
      </div>
      <section class="rmt-sec">
        <h2>Meus Anúncios Ativos</h2>
        <ul class="rmt-lista-simples">${meusHtml}</ul>
      </section>
      <section class="rmt-sec">
        <h2>Histórico RMT</h2>
        <ul class="rmt-lista-simples">${histHtml}</ul>
      </section>`;
  }

  function resumoPrecoBerries(item, preco) {
    const f = faixaPrecoBerries(item);
    const ok = preco >= f.min && preco <= f.max;
    const { taxa, liquido } = taxaBerries(preco || 0);
    return `Referência <b>${fmtB(f.ref)}</b> · faixa ${fmtB(f.min)} – ${fmtB(f.max)}<br>
      ${ok ? `Você recebe <b>${fmtB(liquido)}</b> (taxa de ${Math.round(MERCADO_BERRIES.taxaPct * 100)}%: ${fmtB(taxa)})` : '<span class="mb-fora">Preço fora da faixa</span>'}`;
  }

  function cardItemBerries(item, rodape) {
    const rar = RARIDADES_ITEM[item.raridade] ?? RARIDADES_ITEM.comum;
    return `<article class="com-card mb-card" style="--rar:${corRar(item.raridade)}">
      <div class="mb-topo">
        <span class="com-slot-ico" style="--rar:${rar.cor}"><img src="${iconeItem(item)}" alt=""></span>
        <div class="mb-tit">
          <strong>${esc(nomeItem(item))}${item.refino ? ` +${item.refino}` : ''}</strong>
          <small><span style="color:${corRar(item.raridade)};font-weight:800">${esc(rar.nome)}</span> · ${esc(TIPOS_ITEM[BASES[item.base]?.tipo]?.nome ?? '')} · Nv ${item.nivelReq ?? 1}+</small>
        </div>
      </div>
      <p class="mb-attrs">${esc(textoAtributos(item))}</p>
      ${rodape ? `<footer class="mb-rodape">${rodape}</footer>` : ''}
    </article>`;
  }

  function renderAbaBerries(estado) {
    reporOfertasBerries(estado);
    const m = garantirMercadoBerries(estado);
    const saldo = estado.berries ?? 0;
    const ilhas = [...new Set(m.ofertas.map((o) => o.ilha))];
    const rars = ['raro', 'lendario', 'imortal', 'arcana'];
    const lista = m.ofertas
      .filter((o) => (mbRar === 'todas' || o.item.raridade === mbRar) && (mbIlha === 'todas' || o.ilha === mbIlha))
      .sort((a, b) => b.preco - a.preco);
    const pills = (vals, atual, attr, rotulo) => [['todas', 'Todas'], ...vals.map((v) => [v, rotulo(v)])]
      .map(([v, r]) => `<button type="button" class="com-pill-btn ${atual === v ? 'ativo' : ''}" data-${attr}="${esc(v)}">${esc(r)}</button>`).join('');
    const ofertasHtml = lista.length ? lista.map((o) => {
      const resta = restamCompras(estado, o);
      const motivo = resta <= 0 ? 'Limite deste tipo de peça nesta ilha' : saldo < o.preco ? 'Berries insuficientes' : '';
      return cardItemBerries(o.item, `
        <span class="mb-preco">${fmtB(o.preco)}</span>
        <small class="mb-vend">${esc(o.vendedor)} · ${esc(o.ilha)} · restam ${resta}/${MERCADO_BERRIES.limitePorIlhaTipo}</small>
        <button type="button" class="com-btn-ouro" data-mb-comprar="${o.id}" ${motivo ? `disabled title="${motivo}"` : ''}>${resta <= 0 ? 'Limite' : 'Comprar'}</button>`);
    }).join('')
      : '<p class="mb-vazio">Nenhuma oferta com esse filtro.</p>';

    const livres = (estado.inventario ?? []).filter((it) => !donoDoItem(estado, it.uid) && !RARIDADES_ITEM[it.raridade]?.travado)
      .sort((a, b) => faixaPrecoBerries(b).ref - faixaPrecoBerries(a).ref).slice(0, 40);
    const sel = mbItemUid != null ? itemPorUid(estado, mbItemUid) : null;
    const venderHtml = `
      <div class="mb-vender">
        <div class="mb-picker">${livres.length ? livres.map((it) => `
          <button type="button" class="mb-pick ${it.uid === mbItemUid ? 'sel' : ''}" data-mb-item="${it.uid}" style="--rar:${corRar(it.raridade)}" title="${esc(nomeItem(it))} · ref ${fmtB(faixaPrecoBerries(it).ref)}">
            <img src="${iconeItem(it)}" alt="">${it.refino ? `<i>+${it.refino}</i>` : ''}
          </button>`).join('') : '<p class="mb-vazio">Nenhum item livre na mochila.</p>'}</div>
        ${sel ? `<div class="mb-form">
          ${cardItemBerries(sel, '')}
          <label class="mb-label">Preço em Berries <input type="text" inputmode="numeric" data-mb-preco value="${esc(mbPreco)}"></label>
          <p class="mb-resumo">${resumoPrecoBerries(sel, soDigitos(mbPreco))}</p>
          <button type="button" class="com-btn-ouro" data-mb-anunciar>Anunciar por Berries</button>
        </div>` : '<p class="mb-dica">Escolha um item para anunciar.</p>'}
      </div>`;

    const anunciosHtml = m.anuncios.length ? m.anuncios.map((a) => cardItemBerries(a.item, `
        <span class="mb-preco">${fmtB(a.preco)}</span>
        <button type="button" class="com-btn-mad" data-mb-cancelar="${a.id}">Cancelar</button>`)).join('')
      : '<p class="mb-vazio">Você não tem anúncios em Berries.</p>';

    return `
      <section class="mb-sec">
        <header class="mb-sec-topo"><h3>Mercado em Berries</h3>
          <small>Itens de set das ilhas que você já abriu, de Rare a Arcana. Preço de referência = valor do item (Arcana Nv 500 ≈ ฿200 mi). Até ${MERCADO_BERRIES.limitePorIlhaTipo} compras por ilha e por tipo de peça. Saldo: <b>${fmtB(saldo)}</b></small></header>
        <div class="com-pills">${pills(rars, mbRar, 'mb-rar', (r) => RARIDADES_ITEM[r].nome)}</div>
        <div class="com-pills">${pills(ilhas, mbIlha, 'mb-ilha', (i) => i)}</div>
        <div class="mb-grid">${ofertasHtml}</div>
      </section>
      <section class="mb-sec">
        <header class="mb-sec-topo"><h3>Vender por Berries</h3>
          <small>Anuncie entre ${Math.round(MERCADO_BERRIES.faixa[0] * 100)}% e ${Math.round(MERCADO_BERRIES.faixa[1] * 100)}% do valor de referência. Na venda, ${Math.round(MERCADO_BERRIES.taxaPct * 100)}% de taxa somem do jogo.</small></header>
        ${venderHtml}
      </section>
      <section class="mb-sec">
        <header class="mb-sec-topo"><h3>Meus anúncios em Berries (${m.anuncios.length})</h3></header>
        <div class="mb-grid">${anunciosHtml}</div>
      </section>`;
  }

  function renderRmtFechado() {
    return `
      <section class="rmt-fechado-box" aria-label="Mercado RMT fechado">
        <span class="rmt-fechado-selo">🔒 MERCADO RMT FECHADO NO LANÇAMENTO</span>
        <h2>Mercado RMT (R$) em breve</h2>
        <p>O comércio em dinheiro real estará fechado durante o lançamento para priorizar a progressão e a economia inicial.</p>
        <p>O <b>Mercado em Berries</b> segue ativo para comprar e vender peças entre jogadores usando Berries!</p>
        <button type="button" class="com-btn-ouro" data-rmt-ir-aba="berries">Ir para o Mercado em Berries ➔</button>
      </section>`;
  }

  function renderizar(estado, forcar = false) {
    if (!dialog?.open || !estado) return;
    ultimoEstado = estado;
    const r = garantirComercio(estado);

    if (tituloEl) {
      tituloEl.textContent = RMT_LIBERADO ? 'Mercado RMT · Dinheiro Real' : 'Mercado · Berries (RMT em breve)';
    }
    if (saldoPill) {
      saldoPill.hidden = !RMT_LIBERADO;
      saldoPill.textContent = brl(r.saldoBrl);
    }
    if (gemasPill) gemasPill.innerHTML = `<img class="gema" src="assets/ui/gema.png" alt=""> ${num(estado.gacha?.cristais ?? 0)}`;
    if (berriesPill) berriesPill.innerHTML = berriesHtml(estado.berries ?? 0);

    const focado = document.activeElement;
    if (!forcar && focado && dialog.contains(focado) && focado.matches('input, select, textarea')) {
      return;
    }

    const novaAssinatura = JSON.stringify([
      abaAtiva, catCompra, slotCompra, filtroEquipHeroi, filtroRaridade, buscaTexto, ordenacao,
      detalheGrupo, checkoutId, metodoPagto, grupoEquipAberto, grupoHeroiAberto,
      venderCat, venderItemUid, venderHeroiId, venderComEquip, mbRar, mbIlha, mbItemUid,
      estado.rmt?.berries?.ofertas?.length, estado.rmt?.berries?.anuncios?.length,
      r.saldoBrl, r.anuncios.length, r.ofertasSemente.length, r.historico.length,
      estado.berries, estado.gacha?.cristais, estado.inventario?.length,
    ]);
    if (!forcar && novaAssinatura === assinatura) return;
    assinatura = novaAssinatura;

    atualizarTabsUi();
    if (sidebar) sidebar.innerHTML = renderSidebar(estado);
    if (!painel) return;
    if (abaAtiva === 'berries') painel.innerHTML = renderAbaBerries(estado);
    else if (!RMT_LIBERADO) painel.innerHTML = renderRmtFechado();
    else if (abaAtiva === 'comprar') painel.innerHTML = renderAbaComprar(estado);
    else if (abaAtiva === 'vender') painel.innerHTML = renderAbaVender(estado);
    else painel.innerHTML = renderAbaCarteira(estado);
  }

  function abrir(estado, aba = null) {
    if (!dialog) return;
    if (aba) abaAtiva = aba;
    else if (!RMT_LIBERADO) abaAtiva = 'berries';
    checkoutId = null;
    ultimoEstado = estado;
    assinatura = '';
    if (!dialog.open) dialog.showModal();
    renderizar(estado, true);
    if (!RMT_LIBERADO && abaAtiva === 'berries') {
      tablist?.querySelector('[data-rmt-aba="berries"]')?.focus({ preventScroll: true });
    }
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
