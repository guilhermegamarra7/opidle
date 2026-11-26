import { TRIPULANTES } from '../dados/tripulacao.js';
import {
  BANNERS, TAXAS, GARANTIA_SSR, GARANTIA_SR, CUSTO_X1, CUSTO_X10, ESTRELAS_MAX,
} from '../dados/gacha.js';
import { num, estrelasHtml } from './formato.js';
import { iniciarRoletaGacha } from './roleta_gacha.js';
import { bannersAtivos, pityDe, regrasBanner } from '../motor/gacha.js';
import { ligarCardHeroi, classeDe } from './card_heroi.js';

const GEMA = '<img class="gema" src="assets/ui/gema.png" alt="cristais">';

const CARDS_FIGMA = {};

export function estrelasTexto(n) {
  return '★'.repeat(n) + '☆'.repeat(Math.max(0, ESTRELAS_MAX - n));
}

function fmtPct(v) {
  return `${Number((v * 100).toFixed(2))}%`.replace('.', ',');
}

export function criarTaverna(acoes) {
  const raiz = document.getElementById('taverna');
  const corpo = document.getElementById('tavernaCorpo');
  const cristaisTitulo = document.getElementById('tavernaCristais');
  let aberta = false;
  let banner = null;
  let resultados = [];
  let assinatura = '';
  let focoAnterior = null;
  let ultimoEstado = null;

  let verHistorico = false;
  let classe = 'todas';
  let bannerScrollPendente = false;
  let focoTabPendente = false;
  const CLASSES = { todas: 'Todas', lutador: 'Lutador', espadachim: 'Espadachim', atirador: 'Atirador', usuario: 'Usuário de Akuma', tanque: 'Tanque', suporte: 'Suporte' };
  const cardHeroi = ligarCardHeroi(corpo);
  const usaFocusgroup = typeof HTMLElement !== 'undefined' && Object.hasOwn(HTMLElement.prototype, 'focusGroup');

  function sincronizarAbasNav() {
    const wrap = corpo.querySelector('.banner-abas-wrap');
    const abasEl = wrap?.querySelector('.banner-abas');
    if (!wrap || !abasEl) return;
    const maxScroll = abasEl.scrollWidth - abasEl.clientWidth;
    wrap.classList.toggle('tem-esq', abasEl.scrollLeft > 4);
    wrap.classList.toggle('tem-dir', maxScroll - abasEl.scrollLeft > 4);
  }

  corpo.addEventListener('wheel', (e) => {
    const abasEl = e.target.closest('.banner-abas');
    if (!abasEl || abasEl.scrollWidth <= abasEl.clientWidth) return;
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      e.preventDefault();
      abasEl.scrollLeft += e.deltaY;
    }
  }, { passive: false });

  corpo.addEventListener('scroll', (e) => {
    if (e.target?.classList?.contains('banner-abas')) sincronizarAbasNav();
  }, true);

  function selecionarBanner(id, focarTab = false) {
    if (!id || id === banner) return;
    banner = id;
    bannerScrollPendente = true;
    focoTabPendente = focarTab;
    assinatura = '';
    if (ultimoEstado) atualizar(ultimoEstado);
  }

  corpo.addEventListener('keydown', (e) => {
    if (usaFocusgroup) return;
    const tab = e.target.closest('[role="tab"][data-banner]');
    if (!tab) return;
    const tabs = [...corpo.querySelectorAll('.banner-abas [role="tab"][data-banner]')];
    const i = tabs.indexOf(tab);
    if (i < 0) return;
    let prox = -1;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') prox = (i + 1) % tabs.length;
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') prox = (i - 1 + tabs.length) % tabs.length;
    else if (e.key === 'Home') prox = 0;
    else if (e.key === 'End') prox = tabs.length - 1;
    if (prox < 0) return;
    e.preventDefault();
    selecionarBanner(tabs[prox].dataset.banner, true);
  });

  if (usaFocusgroup) {
    corpo.addEventListener('focusin', (e) => {
      const tab = e.target.closest('[role="tab"][data-banner]');
      if (tab && tab.dataset.banner !== banner) {
        selecionarBanner(tab.dataset.banner, true);
      }
    });
  }

  raiz.addEventListener('click', (e) => {
    if (e.target === raiz || e.target.closest('[data-fechar]')) {
      fechar();
      return;
    }
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    if (b.dataset.abasNav) {
      const abasEl = corpo.querySelector('.banner-abas');
      if (abasEl) abasEl.scrollBy({ left: Number(b.dataset.abasNav) * 240, behavior: 'smooth' });
    } else if (b.dataset.banner) {
      selecionarBanner(b.dataset.banner, false);
    } else if (b.dataset.abrirCalendario !== undefined) {
      acoes.abrirCalendario?.();
    } else if (b.dataset.abrirPasse !== undefined) {
      acoes.abrirPasse?.();
    } else if (b.dataset.invocar) {
      const qtd = Number(b.dataset.invocar);
      const novos = acoes.invocar(banner, qtd);
      if (novos && novos.length > 0) {
        resultados = novos;
        assinatura = '';
      }
      if (novos && novos.length > 0) {
        iniciarRoletaGacha(novos, () => {
          assinatura = '';
          acoes.aposRoletaGacha?.(novos);
        });
      }
    } else if (b.dataset.classe) {
      classe = b.dataset.classe;
      assinatura = '';
    } else if (b.dataset.toggleHistorico !== undefined) {
      verHistorico = !verHistorico;
      assinatura = '';
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && aberta) fechar();
  });

  function abrir() {
    aberta = true;
    resultados = [];
    verHistorico = false;
    bannerScrollPendente = true;
    assinatura = '';
    focoAnterior = document.activeElement;
    raiz.hidden = false;
    raiz.querySelector('[data-fechar]').focus();
  }

  function fechar() {
    aberta = false;
    cardHeroi.esconder();
    raiz.hidden = true;
    focoAnterior?.focus?.();
  }

  function atualizar(estado) {
    if (!aberta) return;
    ultimoEstado = estado;
    const g = estado.gacha;
    const ativos = bannersAtivos(estado);
    if (!ativos.some((x) => x.id === banner)) {
      banner = ativos[0]?.id ?? BANNERS[0].id;
      bannerScrollPendente = true;
    }

    const b = ativos.find((x) => x.id === banner) ?? ativos[0];
    const pity = pityDe(estado, b.id);
    const regras = regrasBanner(b);
    const colecao = Object.keys(TRIPULANTES).map((id) => [estado.tripulantes[id].obtido, estado.tripulantes[id].estrelas]);
    const chaveAtivos = ativos.map((x) => `${x.id}:${x._rotacao?.restante?.texto ?? ''}`);
    const nova = JSON.stringify([
      g.cristais, g.inicianteConcluido, pity.semSSR, pity.semSR, pity.garantido5050,
      b.id, chaveAtivos, resultados.length, verHistorico, classe, g.historico?.length, colecao,
    ]);
    if (nova === assinatura) return;
    assinatura = nova;
    cristaisTitulo.textContent = num(g.cristais);

    const abas = ativos.map((x) => {
      const sel = x.id === b.id;
      const rot = x.tipo === 'iniciante'
        ? `${x.nome} · 1º SSR`
        : x._rotacao
          ? `${x.nome} (Sem. ${x._rotacao.semana})`
          : x.nome;
      return `<button type="button" role="tab" id="tavTab_${x.id}" class="banner-aba${sel ? ' ativa' : ''}" data-banner="${x.id}" aria-selected="${sel}"${sel ? ' focusgroupstart' : ''}${!usaFocusgroup ? ` tabindex="${sel ? 0 : -1}"` : ''}>${rot}</button>`;
    }).join('');

    const heroiB = TRIPULANTES[b.destaque];
    const badgePrazo = b._rotacao
      ? `<span class="bn-prazo">Semana ${b._rotacao.semana} · Termina em ${b._rotacao.restante.texto}</span>`
      : b.tipo === 'iniciante'
        ? `<span class="bn-prazo iniciante">Único · 1º SSR em até ${regras.garantiaSSR} tiros</span>`
        : '';

    const destaque = b.arte
      ? `<div class="bn-arte" style="--foco:${b.foco ?? '50% 40%'}">
           <img class="bn-img" src="${b.arte}" alt="${b.nome}">
           <div class="bn-faixa">${b.nome}</div>
           ${badgePrazo}
           ${heroiB ? `<div class="bn-heroi">
             <img src="${heroiB.retrato}" alt="">
             <div><small class="bn-rar ${heroiB.raridade}">${heroiB.raridade} · em destaque</small><b>${heroiB.nome}</b></div>
           </div>` : ''}
           ${heroiB ? `<span class="bn-taxa">50% dos ${heroiB.raridade}</span>` : ''}
         </div>`
      : b.destaque
        ? `<img class="banner-destaque" src="${TRIPULANTES[b.destaque].retrato}" alt="${TRIPULANTES[b.destaque].nome}">`
        : '<img class="banner-destaque" src="assets/ui/eastblue.png" alt="">';

    const faltam = Math.max(0, regras.garantiaSSR - pity.semSSR);

    const cartas = resultados.map((r, i) => {
      const def = TRIPULANTES[r.id];
      const cardFigma = CARDS_FIGMA[r.id];
      const figmaBadge = cardFigma ? '<span class="carta-figma-badge" title="Personagem com Card Lendário!">👑 CARD</span>' : '';
      const extra = r.novo
        ? '<span class="carta-novo">NOVO!</span>'
        : `<span class="carta-frag"><img src="assets/ui/fragmento.png" alt="">+${r.fragmentos}</span>`;
      return `
        <div data-heroi="${r.id}" class="carta-gacha ${r.raridade}${cardFigma ? ' tem-card-figma' : ''}" style="animation-delay:${i * 90}ms">
          <img src="${def.retrato}" alt="">
          <span class="raridade ${r.raridade}">${r.raridade}</span>
          <span class="carta-nome">${def.curto}</span>
          ${figmaBadge}
          ${extra}
        </div>`;
    }).join('');

    const obtidos = Object.keys(TRIPULANTES).filter((id) => TRIPULANTES[id].naGacha && estado.tripulantes[id].obtido).length;
    const colecaoHtml = Object.entries(TRIPULANTES).filter(([, d]) => d.naGacha && (classe === 'todas' || classeDe(d) === classe)).map(([id, def]) => {
      const t = estado.tripulantes[id];
      return `
        <div class="colecao-item${t.obtido ? '' : ' falta'}" data-heroi="${id}">
          <img src="${def.retrato}" alt="">
          <span class="raridade ${def.raridade}">${def.raridade}</span>
          <span class="colecao-estrelas">${t.obtido ? estrelasHtml(t.estrelas, ESTRELAS_MAX) : '?'}</span>
        </div>`;
    }).join('');

    const pctPity = Math.min(100, Math.round((pity.semSSR / regras.garantiaSSR) * 100));
    const softPct = Math.round((regras.softInicio / regras.garantiaSSR) * 1000) / 10;
    const ehSoftPity = pity.semSSR >= regras.softInicio;
    const ehGarantido100 = Boolean(pity.garantido5050);

    const tagsPity = [];
    if (regras.ehIniciante) {
      tagsPity.push('<span class="pity-badge iniciante" title="Banner único: ao tirar o 1º SSR este banner é concluído">ÚNICO · 1º SSR EM ATÉ 20</span>');
    } else if (b.tipo === 'destaque') {
      tagsPity.push('<span class="pity-badge compartilhado" title="Seu pity e 50/50 passam de uma semana para a outra nos banners de destaque">PITY COMPARTILHADO</span>');
      if (regras.tem5050) {
        tagsPity.push(
          ehGarantido100
            ? '<span class="pity-badge garantido" title="Você perdeu o último 50/50. O próximo SSR será 100% o herói do banner!">100% GARANTIDO NO BANNER</span>'
            : '<span class="pity-badge cincuenta" title="50% de chance de ser o herói em destaque e 50% de outro SSR livre">STATUS: 50/50 ATIVO</span>',
        );
      }
    } else {
      tagsPity.push('<span class="pity-badge cincuenta" title="Banner permanente com todos os piratas">BANNER PADRÃO</span>');
    }
    if (ehSoftPity) {
      tagsPity.push(`<span class="pity-badge soft" title="Soft Pity ativo! Taxa de SSR aumentada em +${Math.round(regras.softPasso * 100)}% por tiro">SOFT PITY (+${Math.round(regras.softPasso * 100)}%/tiro)</span>`);
    }

    let historicoHtml = '';
    if (verHistorico) {
      const ultimos = (g.historico || []).slice(0, 30);
      const linhasHist = ultimos.map((h) => {
        const hHeroi = TRIPULANTES[h.id]?.nome || h.id;
        const bannerNome = h.banner || BANNERS.find((x) => x.id === h.bannerId)?.nome || 'Padrão';
        let dataStr = h.hora || '';
        if (h.data) {
          const d = new Date(h.data);
          if (!Number.isNaN(d.getTime())) {
            dataStr = `${d.toLocaleDateString('pt-BR')} ${d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;
          }
        }
        return `
          <div class="hist-linha ${h.raridade}">
            <span class="hist-raridade ${h.raridade}">${h.raridade}</span>
            <b class="hist-heroi">${hHeroi}</b>
            <span class="hist-banner">${bannerNome}</span>
            <span class="hist-pity">${h.noPity ? '★ PITY' : `(${h.semSSR ?? 0}/${h.garantia || GARANTIA_SSR})`}</span>
            <time class="hist-data">${dataStr}</time>
          </div>`;
      }).join('');

      historicoHtml = `
        <div class="gacha-historico-painel">
          <div class="hist-topo">
            <b>📜 Histórico de Invocações (Últimos 30 giros)</b>
            <button type="button" class="btn-link" data-toggle-historico>Fechar Histórico</button>
          </div>
          <div class="hist-lista">${linhasHist || '<p class="vazio-msg">Nenhuma invocação registrada ainda neste mar.</p>'}</div>
        </div>`;
    }

    const abasElAnterior = corpo.querySelector('.banner-abas');
    const scrollAbasAnterior = abasElAnterior ? abasElAnterior.scrollLeft : 0;

    corpo.innerHTML = `
      <div class="banner-abas-wrap">
        <button class="banner-nav esq" type="button" data-abas-nav="-1" aria-label="Banners anteriores">&#8249;</button>
        <div class="banner-abas" role="tablist" focusgroup="tablist nomemory" aria-label="Banners disponíveis">${abas}</div>
        <button class="banner-nav dir" type="button" data-abas-nav="1" aria-label="Próximos banners">&#8250;</button>
      </div>
      <div class="banner${b.arte ? ' bn-pack' : ''}" role="tabpanel" aria-labelledby="tavTab_${b.id}">
        ${destaque}
        <div class="banner-info">
          <b>${b.nome}</b>
          <p class="banner-desc">${b.desc}</p>
          ${regras.rmtNivelMin > 0 ? `<p class="bn-aviso-rmt">⚠ Heróis novos obtidos aqui só podem ser anunciados no RMT ao atingir <b>Nv ${regras.rmtNivelMin}</b>.</p>` : ''}
          <div class="pity-container">
            <div class="pity-texto-linha">
              <span class="pity-titulo">Pity SSR garantido</span>
              <div class="pity-tags">${tagsPity.join('')}</div>
            </div>
            <div class="pity-barra" role="progressbar" aria-valuenow="${pity.semSSR}" aria-valuemin="0" aria-valuemax="${regras.garantiaSSR}">
              <i style="width:${pctPity}%"></i>
              <span class="pity-soft-marca" style="left:${softPct}%" title="Soft Pity no pull ${regras.softInicio} (+${Math.round(regras.softPasso * 100)}%/tiro)"></span>
              <span class="pity-barra-txt"><b>${pity.semSSR} / ${regras.garantiaSSR}</b> · Falta${faltam === 1 ? '' : 'm'} ${faltam}</span>
            </div>
          </div>
          <div class="banner-taxas-badges">
            <span class="taxa-pill ssr">SSR <b>${fmtPct(TAXAS.SSR)}</b></span>
            <span class="taxa-pill sr">SR <b>${fmtPct(TAXAS.SR)}</b></span>
            <span class="taxa-pill r">R <b>${fmtPct(TAXAS.R)}</b></span>
            <span class="taxa-pill info">1 SR+ a cada ${GARANTIA_SR}x</span>
            <span class="taxa-pill info">Soft Pity: pull ${regras.softInicio} (+${Math.round(regras.softPasso * 100)}%/tiro)</span>
          </div>
          <div class="banner-botoes">
            <button type="button" class="btn btn-pull btn-pull-x1" data-invocar="1" ${g.cristais < CUSTO_X1 ? 'disabled' : ''}>
              <span class="pull-rotulo">Invocar x1</span>
              <span class="pull-custo">${GEMA}<b>${CUSTO_X1}</b></span>
            </button>
            <button type="button" class="btn btn-primario btn-pull btn-pull-x10" data-invocar="10" ${g.cristais < CUSTO_X10 ? 'disabled' : ''}>
              <span class="pull-rotulo">Invocar x10</span>
              <span class="pull-custo">${GEMA}<b>${CUSTO_X10}</b></span>
            </button>
            <button type="button" class="btn btn-atalho-tav" data-abrir-calendario>📅 Cronograma (28D)</button>
            <button type="button" class="btn btn-atalho-tav ouro" data-abrir-passe>👑 Passe Mensal</button>
            <button type="button" class="btn btn-hist" data-toggle-historico>${verHistorico ? 'Ocultar Histórico' : 'Histórico'}</button>
          </div>
        </div>
      </div>
      ${historicoHtml}
      ${resultados.length ? `<h4>Resultado</h4><div class="resultados">${cartas}</div>` : ''}
      <h4>Coleção <small>${obtidos}/${Object.values(TRIPULANTES).filter((d) => d.naGacha).length} piratas · gemas vêm da 1ª vitória contra cada chefe, baús do mapa, bestiário, Coliseu, expedições, calendário e passe mensal</small></h4>
      <div class="colecao-filtro">${Object.entries(CLASSES).map(([k, n]) => {
        const qtd = Object.values(TRIPULANTES).filter((d) => d.naGacha && (k === 'todas' || classeDe(d) === k)).length;
        return `<button type="button" class="${k === classe ? 'ativo' : ''}" data-classe="${k}">${n} <small>${qtd}</small></button>`;
      }).join('')}</div>
      <div class="colecao">${colecaoHtml || '<p class="vazio-msg">Nenhum pirata dessa classe.</p>'}</div>`;

    const abasEl = corpo.querySelector('.banner-abas');
    if (abasEl) {
      abasEl.scrollTo({ left: scrollAbasAnterior, behavior: 'instant' });
      sincronizarAbasNav();
      requestAnimationFrame(sincronizarAbasNav);
      const abaAtiva = abasEl.querySelector('.banner-aba.ativa');
      if (focoTabPendente) {
        focoTabPendente = false;
        abaAtiva?.focus({ preventScroll: true });
      }
      if (bannerScrollPendente && abaAtiva) {
        bannerScrollPendente = false;
        abaAtiva.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      }
    }
  }

  return { abrir, fechar, atualizar };
}
