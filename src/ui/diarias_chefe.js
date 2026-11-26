import { ZONAS, INIMIGOS } from '../dados/mundo.js';
import { semanaisChefe, semanalDisponivel, RECOMPENSA_SEMANAL, nivelSemanal, heroiPadraoColiseu } from '../motor/combate.js';
import { TRIPULANTES } from '../dados/tripulacao.js';
import { DIAS_SEMANA, DIFICULDADES_SEMANAIS, MOEDAS_CHEFE_BASE } from '../dados/chefes_ilha.js';
import { RARIDADES_ITEM } from '../dados/itens.js';
import { criarLoja } from './loja.js';
import { htmlCardFormando } from './revelar_card.js';
import { temArteHeroi, iconeCardHeroi, arteHeroi } from '../dados/cards_herois.js';

export function criarDiariasChefe(acoes, atlas = {}) {
  function iconeChefe(chefe, heroiId) {
    const hid = heroiId ?? chefe?.heroi;
    if (hid && temArteHeroi(hid)) {
      return `<img class="dc-icone-chefe" src="${iconeCardHeroi(hid)}" alt="" onerror="this.src='${arteHeroi(hid)}'">`;
    }
    const outfit = chefe?.outfit ?? chefe?.outfits?.[0];
    if (outfit == null) return '<span class="dc-icone-chefe"></span>';
    const o = atlas?.outfits?.[outfit] ?? {};
    const w = o.w ?? 64;
    const h = o.h ?? 64;
    const esc = (34 / Math.max(w, h)).toFixed(3);
    return `<span class="dc-icone-chefe sprite"><i style="background-image:url('assets/outfits/${outfit}.png');background-position:0 -${2 * h}px;width:${w}px;height:${h}px;transform:translate(-50%,-50%) scale(${esc})"></i></span>`;
  }

  const btn = document.createElement('button');
  btn.id = 'btnDiariasChefe';
  btn.className = 'btn-emblema-novo';
  btn.style.setProperty('--foil-mask', "url('../assets/icones_kit/coliseu.png')");
  btn.title = 'Coliseu e Loja (K)';
  btn.innerHTML = '<img src="assets/icones_kit/coliseu.png" alt="Coliseu"><span class="h-badge" hidden>0</span><span class="tecla-badge" aria-hidden="true">K</span>';
  document.getElementById('btnDiario')?.after(btn);

  const modal = document.createElement('div');
  modal.className = 'modal';
  modal.id = 'modalDiariasChefe';
  modal.hidden = true;
  modal.innerHTML = `
    <section class="janela modal-janela dc-janela" role="dialog" aria-modal="true">
      <header class="janela-titulo"><span>Coliseu & Loja</span><button class="fechar" data-fechar aria-label="Fechar">×</button></header>
      <div class="dc-corpo"></div>
    </section>`;
  document.body.append(modal);

  const corpo = modal.querySelector('.dc-corpo');
  const lojaComp = criarLoja(acoes);
  let estado = null;
  let abaAtiva = 'coliseu';
  let ultima = '';
  let heroiColiseu = null;

  const semanais = () => ZONAS.map((z, i) => [z, i]).filter(([z]) => z.semanal !== undefined);

  function disponiveis() {
    if (!estado) return 0;
    return semanais().filter(([, i]) => semanalDisponivel(estado, i)).length;
  }

  function renderDiarias() {
    const sem = semanaisChefe(estado);
    const donos = Object.keys(estado.tripulantes).filter((id) => estado.tripulantes[id].obtido && TRIPULANTES[id])
      .sort((a, b) => estado.tripulantes[b].nivel - estado.tripulantes[a].nivel);
    if (!donos.includes(heroiColiseu)) heroiColiseu = heroiPadraoColiseu(estado) ?? donos[0];
    const nv = nivelSemanal(estado, heroiColiseu);
    const escolha = `<label class="dc-heroi">Herói que entra (1 só): <select data-dc-heroi>${donos.map((id) =>
      `<option value="${id}" ${id === heroiColiseu ? 'selected' : ''}>${TRIPULANTES[id].nome} · Nv ${estado.tripulantes[id].nivel}</option>`).join('')}</select></label>`;
    const hoje = new Date().getDay();
    const linhasSem = semanais().sort(([a], [b]) => ((a.semanal + 6) % 7) - ((b.semanal + 6) % 7)).map(([z, i]) => {
      const chefe = INIMIGOS[z.chefe.id];
      const feito = sem.feitos.includes(z.id);
      const doDia = z.semanal === hoje;
      let acao;
      if (feito) acao = '<span class="dc-feito">Vencido nesta semana</span>';
      else if (!doDia) acao = `<span class="dc-trava">${DIAS_SEMANA[z.semanal]}</span>`;
      else acao = '';
      const difs = doDia && !feito ? `<div class="dc-difs">${DIFICULDADES_SEMANAIS.map((dif, k) => {
        const trava = nv < dif.req;
        const rar = Object.keys(dif.raridades).map((r) => RARIDADES_ITEM[r].nome).join('/');
        return `<button class="dc-dif${trava ? ' trancada' : ''}" data-dc-semanal="${i}" data-dc-dif="${k}" ${trava || estado.zonaAtual === i ? 'disabled' : ''}>
          <b>${dif.nome}</b><small>Nv ${dif.req}+ · ${MOEDAS_CHEFE_BASE * dif.moedas} moedas · ${Math.round(dif.chance * 100)}% ${rar}${dif.exclusivo ? ' · exclusivo' : ''}</small>
        </button>`;
      }).join('')}</div>` : '';
      return `
        <li class="${doDia ? 'hoje' : 'trancada'}${feito ? ' feita' : ''}">
          <div><b>${DIAS_SEMANA[z.semanal]} · ${chefe.nome}</b><small>${chefe.titulo}</small></div>
          ${acao}${difs}
        </li>`;
    }).join('');

    const moedas = (estado.moedasChefe ?? 0).toLocaleString('pt-BR');
    const tokens = (estado.tokensColiseu ?? 0).toLocaleString('pt-BR');

    const doDiaZ = semanais().find(([z]) => z.semanal === hoje);
    let destaque = '';
    if (doDiaZ) {
      const [z, i] = doDiaZ;
      const chefe = INIMIGOS[z.chefe.id];
      const hid = z.heroiChefe;
      const feito = sem.feitos.includes(z.id);
      const rar = TRIPULANTES[hid]?.raridade ?? 'R';
      const card = hid && temArteHeroi(hid)
        ? htmlCardFormando(hid, 'dc-destaque-card').replace('class="rv-card ', 'class="rv-card montado pulou ')
        : '';
      const difs = feito
        ? '<span class="dc-feito">Vencido nesta semana</span>'
        : `<div class="dc-difs">${DIFICULDADES_SEMANAIS.map((dif, k) => {
          const trava = nv < dif.req;
          const rarI = Object.keys(dif.raridades).map((r) => RARIDADES_ITEM[r].nome).join('/');
          return `<button class="dc-dif${trava ? ' trancada' : ''}" data-dc-semanal="${i}" data-dc-dif="${k}" ${trava || estado.zonaAtual === i ? 'disabled' : ''}>
            <b>${dif.nome}</b><small>Nv ${dif.req}+ · ${MOEDAS_CHEFE_BASE * dif.moedas} moedas · ${Math.round(dif.chance * 100)}% ${rarI}${dif.exclusivo ? ' · exclusivo' : ''}</small>
          </button>`;
        }).join('')}</div>`;
      destaque = `
        <div class="dc-destaque">
          <div class="dc-destaque-arte">${card}</div>
          <div class="dc-destaque-info">
            <span class="dc-destaque-selo">Chefe de hoje · ${DIAS_SEMANA[z.semanal]}</span>
            <h3 class="dc-destaque-nome rar-${rar}">${chefe.nome}</h3>
            <small class="dc-destaque-titulo">${chefe.titulo ?? ''}</small>
            ${escolha}
            ${difs}
          </div>
        </div>`;
    }
    const linhasOutros = semanais().filter(([z]) => z.semanal !== hoje)
      .sort(([a], [b]) => ((a.semanal - hoje + 7) % 7) - ((b.semanal - hoje + 7) % 7))
      .map(([z]) => {
        const chefe = INIMIGOS[z.chefe.id];
        const feito = sem.feitos.includes(z.id);
        const icone = iconeChefe(chefe, z.heroiChefe);
        return `<li class="trancada${feito ? ' feita' : ''}">
          ${icone}<div><b>${DIAS_SEMANA[z.semanal]} · ${chefe.nome}</b><small>${chefe.titulo}</small></div>
          ${feito ? '<span class="dc-feito">Vencido</span>' : `<span class="dc-trava">${DIAS_SEMANA[z.semanal]}</span>`}
        </li>`;
      }).join('');

    return `
      <div class="dc-card">
        <div class="dc-cab-secao">
          <h4 class="dc-titulo">Coliseu · chefe da semana</h4>
          <button class="dc-btn-atalho-loja" data-dc-aba="loja">Abrir Loja (${tokens} tokens · ${moedas})</button>
        </div>
        <p class="dc-dica">Um chefe por dia, vencido 1x por semana (vira na segunda). Toda dificuldade dá <b>${MOEDAS_CHEFE_BASE} moedas</b> de chefe; as mais altas dropam equipamento de grau maior. Sempre dá <b>${RECOMPENSA_SEMANAL.cristais} ${RECOMPENSA_SEMANAL.cristais > 1 ? 'gemas' : 'gema'}</b> + berries.</p>
        ${destaque || `${escolha}<ul class="dc-lista">${linhasSem}</ul>`}
        ${destaque ? `<h5 class="dc-subtitulo">Próximos chefes</h5><ul class="dc-lista">${linhasOutros}</ul>` : ''}
      </div>`;
  }

  function render() {
    if (!estado) return;
    const moedas = (estado.moedasChefe ?? 0).toLocaleString('pt-BR');
    const tokens = (estado.tokensColiseu ?? 0).toLocaleString('pt-BR');

    const abas = `
      <div class="dc-topo-bar">
        <div class="dc-abas" role="tablist">
          <button class="dc-aba${abaAtiva === 'coliseu' ? ' ativa' : ''}" data-dc-aba="coliseu" role="tab" aria-selected="${abaAtiva === 'coliseu'}">Coliseu</button>
          <button class="dc-aba${abaAtiva === 'loja' ? ' ativa' : ''}" data-dc-aba="loja" role="tab" aria-selected="${abaAtiva === 'loja'}">Loja do Coliseu</button>
        </div>
        <div class="dc-saldos">
          <span><b>${tokens}</b> tokens</span>
          <span><b>${moedas}</b> moedas</span>
        </div>
      </div>`;

    const miolo = abaAtiva === 'loja' ? lojaComp.renderHtml(estado) : renderDiarias();
    corpo.innerHTML = `${abas}<div class="dc-conteudo">${miolo}</div>`;
  }

  function atualizar(e) {
    estado = e;
    const n = disponiveis();
    const badge = btn.querySelector('.h-badge');
    badge.hidden = n === 0;
    badge.textContent = n;
    const sig = `${abaAtiva}|${estado.zonaAtual}|${estado.moedasChefe ?? 0}|${estado.tokensColiseu ?? 0}|${estado.inventario.length}|${semanaisChefe(estado).feitos.join()}|${new Date().getDay()}`;
    if (!modal.hidden && sig !== ultima) render();
    ultima = sig;
  }

  function abrir() {
    if (!estado) return;
    abaAtiva = 'coliseu';
    lojaComp.resetar();
    render();
    modal.hidden = false;
  }

  function fechar() {
    modal.hidden = true;
  }

  function alternar() {
    if (modal.hidden) abrir();
    else fechar();
  }

  btn.addEventListener('click', abrir);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !modal.hidden) modal.hidden = true;
  });

  modal.addEventListener('click', (ev) => {
    if (ev.target === modal || ev.target.closest('[data-fechar]')) {
      modal.hidden = true;
      return;
    }
    const aba = ev.target.closest('[data-dc-aba]');
    if (aba) {
      abaAtiva = aba.dataset.dcAba;
      if (abaAtiva === 'loja') lojaComp.resetar();
      render();
      return;
    }
    if (abaAtiva === 'loja' && lojaComp.tratarClique(ev.target)) {
      render();
      return;
    }
    const w = ev.target.closest('[data-dc-semanal]');
    if (w && !w.disabled) {
      acoes.entrarSemanal(Number(w.dataset.dcSemanal), Number(w.dataset.dcDif), heroiColiseu);
      modal.hidden = true;
    }
  });

  modal.addEventListener('change', (ev) => {
    const s = ev.target.closest('[data-dc-heroi]');
    if (!s) return;
    heroiColiseu = s.value;
    render();
  });

  return { atualizar, abrir, fechar, alternar };
}
