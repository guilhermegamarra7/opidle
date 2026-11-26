import { TRIPULANTES } from '../dados/tripulacao.js';
import {
  BASES, SLOTS, TIPOS_ITEM, RARIDADES_ITEM, NOMES_ATRIBUTO, MATERIAIS, ORDEM_MATERIAIS,
  REFINO_MAX, BONUS_REFINO, CHANCE_REFINO, MATERIAIS_REFINO,
  BAU, ORDEM_RARIDADE, CUBO,
} from '../dados/itens.js';
import { PODER_EQUIP } from '../dados/balanceamento.js';
import { htmlFaixaRaridades } from './card_drops.js';
import { baseReforma } from '../motor/formulas.js';
import {
  itemPorUid, donoDoItem, poderItem, pontosDoItem, podeRefinar,
  custoRefinoBerries, materiaisRefino, proximaRaridade, custoCubo, podeSintetizar,
  ilhaDoItem, indiceIlha, autoSelecionarCubo,
} from '../motor/itens.js';
import { num } from './formato.js';
import { nomeItem, iconeItem, textoAtributos, obterSetDoItem } from './ficha.js';

function nomeCurtoMaterial(id) {
  return MATERIAIS[id]?.nome?.replace('Lingote de ', '') || id;
}

function berriesBadge(v) {
  return `฿ ${num(v)}`;
}

function linhasEvolucaoAtributos(item, dono, nvDono) {
  const nv = item.refino ?? 0;
  const proxItem = { ...item, refino: nv + 1 };
  const fixosAtuais = PODER_EQUIP.ligado ? pontosDoItem(item, nvDono) : null;
  const fixosProx = PODER_EQUIP.ligado ? pontosDoItem(proxItem, nvDono) : null;
  const def = dono ? TRIPULANTES[dono] : null;
  const base = (k) => (def ? baseReforma(def, k) : PODER_EQUIP.ref[k]);
  const refAtual = 1 + nv * BONUS_REFINO;
  const refProx = 1 + (nv + 1) * BONUS_REFINO;

  const fmtPct = (v, r) => `+${((v * r) * 100).toFixed(1).replace('.', ',').replace(',0', '')}%`;

  return Object.entries(item.stats ?? {}).map(([k, v]) => {
    const label = NOMES_ATRIBUTO[k] ?? k;
    if (fixosAtuais && k === 'atkPct') {
      const a = Math.max(1, Math.round(fixosAtuais.atk * base('atk')));
      const p = Math.max(1, Math.round(fixosProx.atk * base('atk')));
      return { nome: label, atual: `+${num(a)}`, proximo: `+${num(p)}` };
    }
    if (fixosAtuais && k === 'hpPct') {
      const a = Math.max(1, Math.round(fixosAtuais.hp * base('hp')));
      const p = Math.max(1, Math.round(fixosProx.hp * base('hp')));
      return { nome: label, atual: `+${num(a)}`, proximo: `+${num(p)}` };
    }
    return {
      nome: label,
      atual: fmtPct(v, refAtual),
      proximo: fmtPct(v, refProx),
    };
  });
}

export function criarForja(acoes) {
  const raiz = document.getElementById('forja');
  const janela = raiz.querySelector('.fj-janela');
  const corpo = document.getElementById('forjaCorpo');
  const btnVoltar = document.getElementById('forjaVoltar');
  const berriesEl = document.getElementById('forjaBerries');
  const toastEl = document.getElementById('forjaToast');

  let aberta = false;
  let voltar = null;
  let abaAtiva = 'refino';
  let itemSelecionadoUid = null;
  let heroiRefino = null;
  let filtroCuboRar = 'todos';
  let filtroCuboIlha = 'todas';
  let cuboSel = [];
  let ultimoSintetizado = null;
  let toastTimer = null;
  let assinatura = '';
  let focoAnterior = null;

  let grausPopover = document.getElementById('forjaGrausPopover');
  if (!grausPopover && janela) {
    grausPopover = document.createElement('div');
    grausPopover.id = 'forjaGrausPopover';
    grausPopover.setAttribute('popover', 'auto');
    grausPopover.className = 'fj-graus-popover';
    const listaGraus = ORDEM_RARIDADE.map((r) => `
      <span class="fj-rar-pill" style="--rar:${RARIDADES_ITEM[r].cor}">${RARIDADES_ITEM[r].nome}</span>
    `).join('<span class="fj-seta-mini">›</span>');
    grausPopover.innerHTML = `
      <header class="fj-pop-topo">
        <b>Ordem dos 10 Graus de Síntese</b>
        <button type="button" class="fj-pop-fechar" popovertarget="forjaGrausPopover" popovertargetaction="hide" aria-label="Fechar guia">×</button>
      </header>
      <div class="fj-pop-graus">${listaGraus}</div>
      <p class="fj-pop-nota">Funda <b>${CUBO.qtd} itens livres da mesma ilha e do mesmo grau</b> para gerar 1 equipamento do grau seguinte naquela ilha.</p>`;
    janela.append(grausPopover);
  }

  function mostrarToast(texto, tipo = 'bom') {
    if (!toastEl || !texto) return;
    toastEl.className = `fj-toast ${tipo}`;
    toastEl.textContent = texto;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      if (toastEl) toastEl.hidden = true;
    }, 3400);
  }

  btnVoltar?.addEventListener('click', (e) => {
    e.stopPropagation();
    const cb = voltar;
    fechar();
    cb?.();
  });

  raiz.addEventListener('click', (e) => {
    if (e.target === raiz || e.target.closest('[data-fechar]')) {
      fechar();
      return;
    }
    const b = e.target.closest('button');
    if (!b || b.disabled) return;

    if (b.dataset.aba) {
      abaAtiva = b.dataset.aba;
      ultimoSintetizado = null;
      assinatura = '';
    } else if (b.dataset.heroiNav) {
      const lista = heroisObtidos(ultimoEstado);
      if (!lista.length) return;
      const i = Math.max(0, lista.indexOf(heroiRefino));
      heroiRefino = lista[(i + Number(b.dataset.heroiNav) + lista.length) % lista.length];
      itemSelecionadoUid = null;
      assinatura = '';
    } else if (b.dataset.selecionarItem) {
      itemSelecionadoUid = Number(b.dataset.selecionarItem);
      assinatura = '';
    } else if (b.dataset.irRefinar) {
      itemSelecionadoUid = Number(b.dataset.irRefinar);
      abaAtiva = 'refino';
      assinatura = '';
    } else if (b.dataset.refinarItem) {
      const uid = Number(b.dataset.refinarItem);
      const res = acoes.refinarItem?.(uid);
      if (res) {
        if (res.sucesso) {
          mostrarToast(`Encantamento +${res.novoNivel} concluído! (+${Math.round(res.novoNivel * BONUS_REFINO * 100)}% atributos)`, 'bom');
        } else {
          mostrarToast('Encantamento falhou! Materiais consumidos, mas o item foi preservado.', 'ruim');
        }
      }
      assinatura = '';
    } else if (b.dataset.cuboRar) {
      filtroCuboRar = b.dataset.cuboRar;
      ultimoSintetizado = null;
      if (cuboSel.length && filtroCuboRar !== 'todos') {
        const it0 = itemPorUid(ultimoEstado, cuboSel[0]);
        if (it0 && it0.raridade !== filtroCuboRar) cuboSel = [];
      }
      assinatura = '';
    } else if (b.dataset.cuboIlha) {
      filtroCuboIlha = b.dataset.cuboIlha;
      ultimoSintetizado = null;
      if (cuboSel.length && filtroCuboIlha !== 'todas') {
        const it0 = itemPorUid(ultimoEstado, cuboSel[0]);
        if (it0 && ilhaDoItem(it0) !== filtroCuboIlha) cuboSel = [];
      }
      assinatura = '';
    } else if (b.dataset.cuboItem) {
      const uid = Number(b.dataset.cuboItem);
      ultimoSintetizado = null;
      if (cuboSel.includes(uid)) {
        cuboSel = cuboSel.filter((u) => u !== uid);
      } else if (cuboSel.length < CUBO.qtd) {
        cuboSel = [...cuboSel, uid];
      }
      assinatura = '';
    } else if (b.dataset.cuboAuto !== undefined) {
      if (!ultimoEstado) return;
      let ids = autoSelecionarCubo(ultimoEstado, { raridade: filtroCuboRar, ilha: filtroCuboIlha });
      if (ids.length !== CUBO.qtd) {
        ids = autoSelecionarCubo(ultimoEstado);
        if (ids.length === CUBO.qtd) {
          const it0 = itemPorUid(ultimoEstado, ids[0]);
          if (it0) {
            filtroCuboRar = it0.raridade;
            filtroCuboIlha = ilhaDoItem(it0);
          }
        }
      }
      if (ids.length === CUBO.qtd) {
        cuboSel = ids;
        ultimoSintetizado = null;
        const it0 = itemPorUid(ultimoEstado, ids[0]);
        mostrarToast(
          `9 itens selecionados (${RARIDADES_ITEM[it0.raridade].nome} · ${ilhaDoItem(it0)}).`,
          'destaque',
        );
      }
      assinatura = '';
    } else if (b.dataset.cuboLimpar !== undefined) {
      cuboSel = [];
      ultimoSintetizado = null;
      assinatura = '';
    } else if (b.dataset.cuboSintetizar !== undefined) {
      const novo = acoes.sintetizar?.(cuboSel);
      if (novo) {
        ultimoSintetizado = novo;
        mostrarToast(`Síntese concluída: ${nomeItem(novo)} (${RARIDADES_ITEM[novo.raridade].nome})!`, 'bom');
      }
      cuboSel = [];
      assinatura = '';
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && aberta) {
      if (grausPopover?.matches?.(':popover-open')) return;
      fechar();
    }
  });

  let ultimoEstado = null;

  function abrir(aba = null, itemUid = null, aoVoltar = null) {
    aberta = true;
    voltar = aoVoltar;
    if (btnVoltar) btnVoltar.hidden = !aoVoltar;
    if (toastEl) toastEl.hidden = true;
    if (aba && aba !== 'bau') abaAtiva = aba;
    if (itemUid) itemSelecionadoUid = Number(itemUid);
    if (aba === 'cubo' && itemUid) {
      cuboSel = [Number(itemUid)];
      const it = ultimoEstado ? itemPorUid(ultimoEstado, Number(itemUid)) : null;
      if (it) {
        filtroCuboRar = it.raridade;
        filtroCuboIlha = ilhaDoItem(it);
      }
    }
    ultimoSintetizado = null;
    assinatura = '';
    focoAnterior = document.activeElement;
    raiz.hidden = false;
    (aoVoltar ? btnVoltar : raiz.querySelector('[data-fechar]'))?.focus?.();
  }

  function fechar() {
    aberta = false;
    clearTimeout(toastTimer);
    if (toastEl) toastEl.hidden = true;
    if (grausPopover?.matches?.(':popover-open')) {
      try { grausPopover.hidePopover(); } catch {  }
    }
    raiz.hidden = true;
    focoAnterior?.focus?.();
  }

  function atualizar(estado) {
    ultimoEstado = estado;
    if (!aberta) return;

    const inv = estado.inventario ?? [];
    const mats = estado.materiais ?? {};
    const cap = estado.bauCapacidade ?? BAU.inicial;
    if (berriesEl) berriesEl.textContent = berriesBadge(estado.berries ?? 0);

    const nova = JSON.stringify([
      abaAtiva,
      itemSelecionadoUid,
      heroiRefino,
      filtroCuboRar,
      filtroCuboIlha,
      cuboSel,
      ultimoSintetizado?.uid ?? null,
      Math.floor(estado.berries ?? 0),
      mats,
      inv.length,
      estado.itemUid,
      cap,
      estado.party,
    ]);
    if (nova === assinatura) return;
    assinatura = nova;

    const scrollEnc = corpo.querySelector('.fj-porao-grid')?.scrollTop ?? 0;
    const scrollCubo = corpo.querySelector('.fj-cubo-porao-grid')?.scrollTop ?? 0;
    desenhar(estado, mats, inv, cap);
    const encEl = corpo.querySelector('.fj-porao-grid');
    const cuboEl = corpo.querySelector('.fj-cubo-porao-grid');
    if (encEl) encEl.scrollTop = scrollEnc;
    if (cuboEl) cuboEl.scrollTop = scrollCubo;
  }

  function desenhar(estado, mats, inv, cap) {
    const recursosHero = `
      ${ORDEM_MATERIAIS.map((k) => {
        const def = MATERIAIS[k];
        return `
          <div class="fj-mat-chip" title="${def.nome}">
            <img src="assets/equip/${def.sprite}.png" width="18" height="18" alt="">
            <span>${nomeCurtoMaterial(k)}</span>
            <b>${num(mats[k] ?? 0)}</b>
          </div>`;
      }).join('')}
      <div class="fj-porao-chip" title="Capacidade do Porão de Carga">
        <span>Porão</span>
        <b>${inv.length}/${cap}</b>
      </div>`;

    const abas = [
      { id: 'refino', nome: '✨ Encantar (+0..+15)' },
      { id: 'cubo', nome: '🧊 Cubo de Síntese' },
    ].map((a) => `<button type="button" class="fj-aba${a.id === abaAtiva ? ' ativa' : ''}" data-aba="${a.id}">${a.nome}</button>`).join('');

    const itensLivres = inv.filter((i) => !donoDoItem(estado, i.uid));
    const conteudoAba = abaAtiva === 'cubo'
      ? desenharAbaCubo(estado, itensLivres)
      : desenharAbaEncantar(estado, mats, inv, itensLivres);

    corpo.innerHTML = `
      <article class="fj-hero">
        <img src="assets/ui/navio_forja.webp" width="960" height="536" alt="">
        <header class="fj-hero-info">
          <div class="fj-hero-txt">
            <h3>Oficina &amp; Forja</h3>
            <p>Encante equipamentos com lingotes ou funda ${CUBO.qtd} peças iguais da mesma ilha.</p>
          </div>
          <div class="fj-hero-recursos">${recursosHero}</div>
        </header>
      </article>
      ${htmlFaixaRaridades()}
      <nav class="fj-abas" aria-label="Abas da Forja">${abas}</nav>
      <div class="fj-conteudo">${conteudoAba}</div>`;
  }

  function heroisObtidos(estado) {
    if (!estado) return [];
    const ordem = (id) => (estado.party.includes(id) ? 0 : 1);
    return Object.keys(TRIPULANTES).filter((id) => estado.tripulantes[id]?.obtido)
      .sort((a, b) => ordem(a) - ordem(b) || (estado.tripulantes[b].nivel ?? 0) - (estado.tripulantes[a].nivel ?? 0));
  }

  function slotEncantarHtml(it, selUid, mini = false) {
    const r = RARIDADES_ITEM[it.raridade];
    return `
      <button type="button" class="fj-slot cheio${mini ? ' mini' : ''}${it.uid === selUid ? ' sel' : ''}" data-selecionar-item="${it.uid}" style="--rar:${r.cor}" title="${nomeItem(it)}${it.refino ? ` +${it.refino}` : ''} (${r.nome})">
        <img src="${iconeItem(it)}" alt="">
        ${it.refino ? `<b class="fj-slot-ref">+${it.refino}</b>` : ''}
      </button>`;
  }

  function desenharAbaEncantar(estado, mats, inv, itensLivres) {
    const listaHerois = heroisObtidos(estado);
    const donoAtual = donoDoItem(estado, itemSelecionadoUid);
    if (donoAtual) heroiRefino = donoAtual;
    if (!listaHerois.includes(heroiRefino)) heroiRefino = listaHerois[0] ?? null;

    if (itemSelecionadoUid && !itemPorUid(estado, itemSelecionadoUid)) {
      itemSelecionadoUid = null;
    }
    if (!itemSelecionadoUid && heroiRefino) {
      const equipados = estado.tripulantes[heroiRefino]?.equip ?? {};
      const primeiroUid = Object.keys(SLOTS).map((s) => equipados[s]).find((u) => itemPorUid(estado, u));
      if (primeiroUid) itemSelecionadoUid = primeiroUid;
    }
    if (!itemSelecionadoUid && itensLivres.length) {
      itemSelecionadoUid = itensLivres[0].uid;
    }

    const tHeroi = heroiRefino ? estado.tripulantes[heroiRefino] : null;
    const slotsEquipHtml = heroiRefino
      ? Object.keys(SLOTS).map((s) => {
        const it = itemPorUid(estado, tHeroi?.equip?.[s]);
        if (!it) {
          return `<div class="fj-slot vazio" title="${SLOTS[s].nome}"><span>${SLOTS[s].nome.slice(0, 5)}</span></div>`;
        }
        return slotEncantarHtml(it, itemSelecionadoUid, false);
      }).join('')
      : '';

    const livresOrd = [...itensLivres].sort((a, b) => poderItem(b) - poderItem(a));
    const livresHtml = livresOrd.length
      ? livresOrd.map((it) => slotEncantarHtml(it, itemSelecionadoUid, true)).join('')
      : '<p class="fj-vazio-mini">Nenhum equipamento livre no Porão.</p>';

    const colEsquerda = `
      <aside class="fj-painel fj-col-esq">
        ${heroiRefino ? `
          <div class="fj-heroi-nav">
            <button type="button" class="fj-seta" data-heroi-nav="-1" aria-label="Herói anterior">‹</button>
            <div class="fj-heroi-titulo">
              <b>${TRIPULANTES[heroiRefino].nome}</b>
              <span class="fj-nv-pill">Nv ${tHeroi.nivel}</span>
            </div>
            <button type="button" class="fj-seta" data-heroi-nav="1" aria-label="Próximo herói">›</button>
          </div>
          <div class="fj-heroi-topo">
            <img class="fj-retrato" src="${TRIPULANTES[heroiRefino].retrato}" width="72" height="72" alt="">
            <div class="fj-slots-equip">${slotsEquipHtml}</div>
          </div>` : ''}
        <div class="fj-subtopo">
          <h5>No Porão (${livresOrd.length} livres)</h5>
          <small>Clique para selecionar</small>
        </div>
        <div class="fj-porao-grid">${livresHtml}</div>
      </aside>`;

    const item = itemPorUid(estado, itemSelecionadoUid);
    let bancadaHtml = '';

    if (!item) {
      bancadaHtml = `
        <div class="fj-bancada-vazia">
          <b>Nenhum equipamento selecionado</b>
          <p>Clique em um dos slots do herói ou em um item do Porão à esquerda para encantar.</p>
        </div>`;
    } else {
      const nv = item.refino ?? 0;
      const refMax = nv >= REFINO_MAX;
      const r = RARIDADES_ITEM[item.raridade];
      const b = BASES[item.base];
      const tipo = TIPOS_ITEM[b?.tipo]?.nome ?? '';
      const dono = donoDoItem(estado, item.uid);
      const nvDono = dono ? estado.tripulantes[dono]?.nivel : null;
      const set = obterSetDoItem(item);
      const ilha = ilhaDoItem(item);

      if (refMax) {
        const bonusTotal = Math.round(REFINO_MAX * BONUS_REFINO * 100);
        const atrs = textoAtributos(item, dono, nvDono);
        bancadaHtml = `
          <article class="fj-evo-card maximo">
            <header class="fj-evo-topo">
              <div class="fj-slot cheio" style="--rar:${r.cor}">
                <img src="${iconeItem(item)}" alt="">
                <b class="fj-slot-ref">+${nv}</b>
              </div>
              <div class="fj-evo-ident">
                <div class="fj-evo-nome-linha">
                  <h4>${nomeItem(item)}</h4>
                  <span class="fj-rar-pill" style="--rar:${r.cor}">${r.nome}</span>
                </div>
                <small>${tipo} · ${ilha} · Nv ${item.nivelReq ?? 1}+${set ? ` · Set ${set.nome}` : ''}</small>
              </div>
              <span class="fj-evo-lvl ok">MÁXIMO +${REFINO_MAX}</span>
            </header>
            <p class="fj-max-texto">Potencial supremo atingido (+${bonusTotal}% em todos os atributos).</p>
            ${atrs ? `<p class="fj-max-atr">${atrs}</p>` : ''}
          </article>
          <p class="fj-garantia">🛡️ Este equipamento já está no encantamento máximo (+${REFINO_MAX}).</p>`;
      } else {
        const chance = Math.round((CHANCE_REFINO[nv] ?? 0.3) * 100);
        const custoB = custoRefinoBerries(item);
        const reqMats = materiaisRefino(item);
        let pode = (estado.berries ?? 0) >= custoB && podeRefinar(estado, item.uid);

        const matsHtml = Object.entries(reqMats).map(([m, q]) => {
          const tem = mats[m] ?? 0;
          if (tem < q) pode = false;
          return `
            <span class="fj-req-mat ${tem >= q ? 'ok' : 'falta'}">
              <img src="assets/equip/${MATERIAIS[m].sprite}.png" width="18" height="18" alt="">
              <b>${q} ${nomeCurtoMaterial(m)}</b>
              <small>(${num(tem)})</small>
            </span>`;
        }).join('');

        const linhasAttr = linhasEvolucaoAtributos(item, dono, nvDono).map((a) => `
          <div class="fj-attr-linha">
            <span>${a.nome}</span>
            <b>${a.atual}</b>
            <em class="fj-seta-mini">→</em>
            <b class="fj-attr-prox">${a.proximo}</b>
          </div>`).join('');

        const chanceCls = chance >= 70 ? 'ok' : chance >= 50 ? 'alerta' : 'falta';
        const bonusAntes = Math.round(nv * BONUS_REFINO * 100);
        const bonusDepois = Math.round((nv + 1) * BONUS_REFINO * 100);

        bancadaHtml = `
          <article class="fj-evo-card">
            <header class="fj-evo-topo">
              <div class="fj-slot cheio" style="--rar:${r.cor}">
                <img src="${iconeItem(item)}" alt="">
                ${nv ? `<b class="fj-slot-ref">+${nv}</b>` : ''}
              </div>
              <div class="fj-evo-ident">
                <div class="fj-evo-nome-linha">
                  <h4>${nomeItem(item)}</h4>
                  <span class="fj-rar-pill" style="--rar:${r.cor}">${r.nome}</span>
                </div>
                <small>${tipo} · ${ilha} · Nv ${item.nivelReq ?? 1}+${dono ? ` · ${TRIPULANTES[dono].curto}` : ' · Porão'}</small>
              </div>
              <span class="fj-evo-lvl">+${nv} → +${nv + 1}</span>
            </header>
            <div class="fj-attr-grid">${linhasAttr}</div>
            <footer class="fj-evo-sub">Bônus de atributos: <b>+${bonusAntes}% → +${bonusDepois}%</b></footer>
          </article>

          <div class="fj-custo-faixa">
            <span>Sucesso <b class="${chanceCls}">${chance}%</b></span>
            <span class="fj-sep" aria-hidden="true">·</span>
            ${matsHtml}
            <span class="fj-sep" aria-hidden="true">·</span>
            <span class="fj-req-berries ${(estado.berries ?? 0) >= custoB ? 'ok' : 'falta'}">฿ <b>${num(custoB)}</b></span>
          </div>

          <button type="button" class="fj-btn-ouro fj-btn-acao" data-refinar-item="${item.uid}" ${pode ? '' : 'disabled'}>
            ✨ Encantar para +${nv + 1}
          </button>

          <p class="fj-garantia">🛡️ Falhas não quebram nem regridem o item.</p>`;
      }
    }

    return `
      <div class="fj-grid-enc">
        ${colEsquerda}
        <section class="fj-painel fj-col-dir">${bancadaHtml}</section>
      </div>`;
  }

  function desenharAbaCubo(estado, itensLivres) {
    const evoluiveis = itensLivres.filter((i) => proximaRaridade(i.raridade));

    cuboSel = cuboSel.filter((u) => evoluiveis.some((i) => i.uid === u));
    if (cuboSel.length > 0) {
      const ref0 = evoluiveis.find((i) => i.uid === cuboSel[0]);
      if (!ref0) {
        cuboSel = [];
      } else {
        const ilha0 = ilhaDoItem(ref0);
        cuboSel = cuboSel.filter((u) => {
          const it = evoluiveis.find((x) => x.uid === u);
          return it && it.raridade === ref0.raridade && ilhaDoItem(it) === ilha0;
        });
      }
    }

    const escolhidos = cuboSel.map((u) => evoluiveis.find((i) => i.uid === u)).filter(Boolean);
    const itemRef = escolhidos[0] ?? null;
    const grau = itemRef?.raridade ?? null;
    const ilhaCubo = itemRef ? ilhaDoItem(itemRef) : null;
    const prox = grau ? proximaRaridade(grau) : null;
    const pronto = podeSintetizar(estado, cuboSel);

    const porRar = new Map();
    for (const it of evoluiveis) porRar.set(it.raridade, (porRar.get(it.raridade) ?? 0) + 1);
    if (filtroCuboRar !== 'todos' && !porRar.has(filtroCuboRar)) filtroCuboRar = 'todos';

    const filtrosRarHtml = [
      `<button type="button" class="fj-filtro-pill${filtroCuboRar === 'todos' ? ' ativo' : ''}" data-cubo-rar="todos">Todas (${evoluiveis.length})</button>`,
      ...ORDEM_RARIDADE.filter((r) => porRar.has(r)).map((r) => `
        <button type="button" class="fj-filtro-pill${filtroCuboRar === r ? ' ativo' : ''}" data-cubo-rar="${r}">
          ${RARIDADES_ITEM[r].nome} (${porRar.get(r)})
        </button>`),
    ].join('');

    const filtradosRar = filtroCuboRar === 'todos'
      ? evoluiveis
      : evoluiveis.filter((i) => i.raridade === filtroCuboRar);

    const porIlha = new Map();
    const gruposProntosIlha = new Set();
    const contagemIlhaRar = new Map();
    for (const it of filtradosRar) {
      const il = ilhaDoItem(it);
      porIlha.set(il, (porIlha.get(il) ?? 0) + 1);
      const chave = `${il}|${it.raridade}`;
      const n = (contagemIlhaRar.get(chave) ?? 0) + 1;
      contagemIlhaRar.set(chave, n);
      if (n >= CUBO.qtd) gruposProntosIlha.add(il);
    }
    if (filtroCuboIlha !== 'todas' && !porIlha.has(filtroCuboIlha)) filtroCuboIlha = 'todas';

    const ilhasOrd = [...porIlha.keys()].sort((a, b) => indiceIlha(a) - indiceIlha(b));
    const filtrosIlhaHtml = [
      `<button type="button" class="fj-filtro-pill${filtroCuboIlha === 'todas' ? ' ativo' : ''}" data-cubo-ilha="todas">Todas ilhas</button>`,
      ...ilhasOrd.map((il) => `
        <button type="button" class="fj-filtro-pill${gruposProntosIlha.has(il) ? ' pronta' : ''}${filtroCuboIlha === il ? ' ativo' : ''}" data-cubo-ilha="${il}" title="${gruposProntosIlha.has(il) ? 'Tem 9+ itens compatíveis!' : ''}">
          ${il} (${porIlha.get(il)})
        </button>`),
    ].join('');

    const visiveis = (filtroCuboIlha === 'todas'
      ? filtradosRar
      : filtradosRar.filter((i) => ilhaDoItem(i) === filtroCuboIlha)
    ).slice().sort((a, b) =>
      ORDEM_RARIDADE.indexOf(a.raridade) - ORDEM_RARIDADE.indexOf(b.raridade)
      || indiceIlha(ilhaDoItem(a)) - indiceIlha(ilhaDoItem(b))
      || (a.refino ?? 0) - (b.refino ?? 0)
      || poderItem(a) - poderItem(b),
    );

    const gradeHtml = visiveis.length
      ? visiveis.map((it) => {
        const r = RARIDADES_ITEM[it.raridade];
        const il = ilhaDoItem(it);
        const sel = cuboSel.includes(it.uid);
        const compativel = !grau || (it.raridade === grau && il === ilhaCubo);
        const tip = compativel
          ? `${nomeItem(it)}${it.refino ? ` +${it.refino}` : ''} · ${r.nome} · ${il}`
          : `Compatível apenas com ${ilhaCubo} (${RARIDADES_ITEM[grau].nome})`;
        return `
          <button type="button" class="fj-slot cheio mini${sel ? ' sel' : ''}${compativel ? '' : ' incompativel'}" data-cubo-item="${it.uid}" style="--rar:${r.cor}" title="${tip}" ${compativel ? '' : 'disabled'}>
            <img src="${iconeItem(it)}" alt="">
            ${it.refino ? `<b class="fj-slot-ref">+${it.refino}</b>` : ''}
          </button>`;
      }).join('')
      : '<p class="fj-vazio-mini">Nenhum item livre neste filtro que possa evoluir.</p>';

    const slots3x3 = Array.from({ length: CUBO.qtd }, (_, idx) => {
      const it = escolhidos[idx];
      if (!it) return '<span class="fj-cubo-slot vazio">?</span>';
      const r = RARIDADES_ITEM[it.raridade];
      return `
        <button type="button" class="fj-cubo-slot cheio" data-cubo-item="${it.uid}" style="--rar:${r.cor}" title="Remover ${nomeItem(it)}">
          <img src="${iconeItem(it)}" alt="">
          ${it.refino ? `<b class="fj-slot-ref">+${it.refino}</b>` : ''}
        </button>`;
    }).join('');

    let resSquareHtml = '<div class="fj-cubo-res vazio"><span>?</span></div><small class="fj-res-leg">Escolha 9 itens iguais da mesma ilha</small>';
    if (ultimoSintetizado && cuboSel.length === 0) {
      const rs = RARIDADES_ITEM[ultimoSintetizado.raridade];
      resSquareHtml = `
        <div class="fj-cubo-res feito" style="--rar:${rs.cor}">
          <img src="${iconeItem(ultimoSintetizado)}" alt="">
        </div>
        <div class="fj-res-info">
          <b>${nomeItem(ultimoSintetizado)}</b>
          <span class="fj-rar-pill" style="--rar:${rs.cor}">${rs.nome}</span>
          <small>${ilhaDoItem(ultimoSintetizado)} · ${textoAtributos(ultimoSintetizado)}</small>
        </div>`;
    } else if (prox) {
      const rp = RARIDADES_ITEM[prox];
      resSquareHtml = `
        <div class="fj-cubo-res alvo" style="--rar:${rp.cor}">
          <span>${rp.nome}</span>
        </div>
        <small class="fj-res-leg">${ilhaCubo} · 1 peça garantida</small>`;
    }

    const passoHtml = grau
      ? `
        <span class="fj-rar-pill" style="--rar:${RARIDADES_ITEM[grau].cor}">${RARIDADES_ITEM[grau].nome} (${cuboSel.length}/${CUBO.qtd})</span>
        <span class="fj-seta-mini">→</span>
        <span class="fj-rar-pill" style="--rar:${RARIDADES_ITEM[prox].cor}">${RARIDADES_ITEM[prox].nome}</span>
        <span class="fj-ilha-pill">🏝️ ${ilhaCubo}</span>`
      : `<span class="fj-cubo-hint">Regra: <b>${CUBO.qtd} itens da mesma ilha e grau</b></span>`;

    const autoFiltrado = autoSelecionarCubo(estado, { raridade: filtroCuboRar, ilha: filtroCuboIlha });
    const autoGeral = autoFiltrado.length === CUBO.qtd ? autoFiltrado : autoSelecionarCubo(estado);
    const temAuto = autoGeral.length === CUBO.qtd;

    return `
      <div class="fj-grid-cubo">
        <aside class="fj-painel fj-col-esq">
          <div class="fj-subtopo">
            <h5>Porão Filtrado (${visiveis.length})</h5>
            <small>Clique para montar no cubo</small>
          </div>
          <div class="fj-filtros-bloco">
            <div class="fj-filtros-linha">${filtrosRarHtml}</div>
            ${porIlha.size > 0 ? `<div class="fj-filtros-linha">${filtrosIlhaHtml}</div>` : ''}
          </div>
          <div class="fj-cubo-porao-grid">${gradeHtml}</div>
        </aside>

        <section class="fj-painel fj-col-dir fj-cubo-dir">
          <header class="fj-cubo-topo">
            <div class="fj-cubo-passo">${passoHtml}</div>
            <button type="button" class="fj-ajuda-btn" popovertarget="forjaGrausPopover" aria-label="Ver ordem dos 10 graus" title="Ordem completa dos 10 graus">?</button>
          </header>

          <div class="fj-cubo-mesa">
            <div class="fj-cubo-grade">${slots3x3}</div>
            <span class="fj-cubo-seta" aria-hidden="true">➜</span>
            <div class="fj-cubo-res-area">${resSquareHtml}</div>
          </div>

          <footer class="fj-cubo-rodape">
            <button type="button" class="fj-btn-auto" data-cubo-auto ${temAuto ? '' : 'disabled'} title="${temAuto ? 'Seleciona 9 itens mais baixos da mesma ilha e grau' : 'Precisa de 9 itens livres da mesma ilha e grau'}">
              ⚡ Auto-preencher 9×
            </button>
            <div class="fj-cubo-acoes">
              <button type="button" class="fj-btn-mad" data-cubo-limpar ${cuboSel.length ? '' : 'disabled'}>Limpar</button>
              <button type="button" class="fj-btn-ouro" data-cubo-sintetizar ${pronto ? '' : 'disabled'}>
                🧊 Sintetizar${grau ? ` · ฿ ${num(custoCubo(grau))}` : ''}
              </button>
            </div>
          </footer>
        </section>
      </div>`;
  }

  return { abrir, fechar, atualizar, aberta: () => aberta };
}
