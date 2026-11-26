import { TRIPULANTES } from '../dados/tripulacao.js';
import { COMIDAS, MATERIAIS, ORDEM_MATERIAIS, BAU, BASES, TIPOS_ITEM, RARIDADES_ITEM } from '../dados/itens.js';
import { SETS, GRAUS_BAU, nomeIlhaBau, ordenarBaus } from '../dados/sets.js';
import { ALAS_NAVIO, ALA_POR_ID, NAVIO_MAX_NIVEL, PESQUISAS_PONEGLYPH, PESQUISA_POR_ID } from '../dados/navio.js';
import {
  nivelCabine, alaLiberada, proximaAla, custoMelhorarCabine, podeMelhorarCabine,
  nivelPesquisa, horasPesquisa, custoPesquisa, pesquisaAtiva, progressoPesquisa, motivoNaoPesquisa,
} from '../motor/navio.js';
import { statsEfetivos } from '../motor/habilidades.js';
import { DOJO, vagasDojo, treinosAtivos, nivelTeto, motivoNaoTreina, progressoTreino, nivelNoTreino, custoAcelerar, custoTreino, duracaoTreinoMs, treinoGratis } from '../motor/dojo.js';
import { duracao } from './formato.js';
import { podeComer, faixaComida, textoCuraComida } from '../motor/comidas.js';
import { custoExpansaoBau, totalBaus, donoDoItem, itemPorUid } from '../motor/itens.js';
import { num, berries, berriesHtml } from './formato.js';
import { nomeItem, iconeItem, textoAtributos, obterSetDoItem } from './ficha.js';

const LIMITE_AUTOCURA = [0.3, 0.5, 0.7, 0.9];

function avisoHtml(aviso, tipo) {
  if (!aviso) return '';
  return `<div class="navio-aviso ${tipo}" role="status">${aviso}</div>`;
}

function heroHtml(ala, statusTexto) {
  return `
    <article class="navio-hero">
      <img src="${ala.arte}" width="960" height="536" alt="">
      <header class="navio-hero-info">
        <div>
          <h3>${ala.nome}</h3>
          <p>${ala.desc}</p>
        </div>
        <span class="navio-hero-badge">${statusTexto}</span>
      </header>
    </article>`;
}

export function criarNavio(acoes) {
  const raiz = document.getElementById('modalNavio');
  const btnVoltar = document.getElementById('navioVoltar');
  const tituloEl = document.getElementById('navioTitulo');
  const berriesEl = document.getElementById('navioBerries');
  const mapaView = document.getElementById('navioMapaView');
  const barraEl = document.getElementById('navioBarra');
  const salaView = document.getElementById('navioSalaView');
  const tagCabineEl = document.getElementById('tagCabineLvl');
  const badgeCabineUp = document.getElementById('badgeCabineUp');

  let aberta = false;
  let vista = 'mapa';
  let filtroCozinha = 'fortes';
  let filtroNivelCozinha = 'todos';
  let filtroTipoBau = 'todos';
  let itemPoraoSelUid = null;
  let ultimoExpRange = null;
  let aviso = '';
  let avisoTipo = 'info';
  let assinatura = '';
  let ultimo = null;

  const poraoTip = document.createElement('div');
  poraoTip.className = 'pg-card navio-porao-tip';
  poraoTip.hidden = true;
  document.body.append(poraoTip);

  function esconderTip() {
    if (poraoTip) poraoTip.hidden = true;
  }

  function definirAviso(texto, tipo = 'info') {
    aviso = texto;
    avisoTipo = tipo;
    assinatura = '';
  }

  function voltarMapa() {
    esconderTip();
    vista = 'mapa';
    definirAviso('');
    if (ultimo) atualizar(ultimo);
  }

  function abrir(estado, salaInicial = 'mapa') {
    esconderTip();
    if (estado) ultimo = estado;
    aberta = true;
    aviso = '';
    avisoTipo = 'info';
    assinatura = '';
    const salaValida = salaInicial !== 'mapa'
      && ALA_POR_ID[salaInicial]
      && !ALA_POR_ID[salaInicial].modalExterno
      && ultimo
      && alaLiberada(ultimo, salaInicial);
    vista = salaValida ? salaInicial : 'mapa';
    if (raiz) raiz.hidden = false;
    if (ultimo) atualizar(ultimo);
    const foco = vista !== 'mapa' ? btnVoltar : raiz?.querySelector('[data-fechar]');
    foco?.focus?.();
  }

  function fechar() {
    esconderTip();
    aberta = false;
    vista = 'mapa';
    aviso = '';
    assinatura = '';
    if (raiz) raiz.hidden = true;
  }

  function alternar(estado) {
    if (aberta) fechar();
    else abrir(estado);
  }

  raiz?.addEventListener('click', (e) => {
    if (e.target === raiz || e.target.closest('[data-fechar]')) {
      fechar();
    }
  });

  btnVoltar?.addEventListener('click', voltarMapa);

  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !aberta) return;
    if (vista !== 'mapa') voltarMapa();
    else fechar();
  });

  mapaView?.addEventListener('click', (e) => {
    if (!ultimo) return;
    if (e.target.closest('[data-ir-cabine]')) {
      vista = 'cabine';
      definirAviso('');
      atualizar(ultimo);
      return;
    }
    const btnAla = e.target.closest('[data-ala]');
    if (!btnAla) return;
    const alaId = btnAla.dataset.ala;
    const ala = ALA_POR_ID[alaId];
    if (!ala) return;

    if (!alaLiberada(ultimo, alaId)) {
      definirAviso(
        `Melhore a Cabine do Capitão para o lvl ${ala.nivelReq} para desbloquear ${ala.artigo} ${ala.nome}.`,
        'ruim',
      );
      atualizar(ultimo);
      return;
    }

    if (ala.modalExterno === 'forja') {
      fechar();
      acoes.abrirForja?.();
      return;
    }
    if (ala.modalExterno === 'expedicoes') {
      fechar();
      acoes.abrirExpedicoes?.();
      return;
    }

    vista = alaId;
    definirAviso('');
    atualizar(ultimo);
    btnVoltar?.focus?.();
  });

  salaView?.addEventListener('mouseover', (e) => {
    if (vista !== 'porao' || !ultimo) return;
    const el = e.target.closest('.navio-slot.cheio[data-porao-item]');
    if (!el) return;
    const it = itemPorUid(ultimo, Number(el.dataset.poraoItem));
    if (!it) { esconderTip(); return; }
    const r = RARIDADES_ITEM[it.raridade];
    const b = BASES[it.base];
    const tipo = TIPOS_ITEM[b?.tipo]?.nome ?? '';
    const dono = donoDoItem(ultimo, it.uid);
    const set = obterSetDoItem(it);
    const nvDono = dono ? ultimo.tripulantes[dono]?.nivel : null;
    const atrs = textoAtributos(it, dono, nvDono).split(' · ').filter(Boolean).map((a) => `<li>${a}</li>`).join('');
    poraoTip.innerHTML = `
      <div class="pgc-topo" style="--rar:${r.cor}">
        <img src="${iconeItem(it)}" alt="">
        <div>
          <b>${nomeItem(it)}${it.refino ? ` +${it.refino}` : ''}</b>
          <small>${r.nome} · ${tipo}</small>
        </div>
      </div>
      ${atrs ? `<ul class="pgc-atr">${atrs}</ul>` : ''}
      ${set ? `<div class="pgc-set">Set: ${set.nome}</div>` : ''}
      <div class="pgc-req">Nível necessário: ${it.nivelReq ?? 1}+</div>
      ${dono ? `<div class="pgc-dono"><img src="${TRIPULANTES[dono].retrato}" alt="">Equipado em ${TRIPULANTES[dono].nome}</div>` : ''}
      <div class="pgc-dica">Clique para inspecionar e Encantar</div>`;
    poraoTip.hidden = false;
    const rect = el.getBoundingClientRect();
    const w = poraoTip.offsetWidth || 232;
    const h = poraoTip.offsetHeight || 140;
    let x = rect.right + 8;
    let y = rect.top;
    if (x + w > window.innerWidth - 8) x = rect.left - w - 8;
    if (y + h > window.innerHeight - 8) y = window.innerHeight - h - 8;
    poraoTip.style.left = `${Math.max(8, x)}px`;
    poraoTip.style.top = `${Math.max(8, y)}px`;
  });

  salaView?.addEventListener('mouseout', (e) => {
    if (!e.relatedTarget?.closest?.('.navio-slot.cheio[data-porao-item]')) esconderTip();
  });

  salaView?.addEventListener('click', (e) => {
    if (!ultimo) return;
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    const ds = b.dataset;

    if (ds.uparCabine !== undefined) {
      const res = acoes.melhorarCabine?.(false);
      if (res) {
        definirAviso(
          res.desbloqueada
            ? `Cabine elevada ao Nv ${res.nivel}! Nova ala desbloqueada: ${res.desbloqueada.nome}!`
            : `Cabine elevada ao Nv ${res.nivel}!`,
          'bom',
        );
      } else {
        definirAviso('Berries insuficientes para melhorar a Cabine.', 'ruim');
      }
    } else if (ds.abrirAla) {
      const ala = ALA_POR_ID[ds.abrirAla];
      if (!ala || !alaLiberada(ultimo, ala.id)) return;
      if (ala.modalExterno === 'forja') { fechar(); acoes.abrirForja?.(); return; }
      if (ala.modalExterno === 'expedicoes') { fechar(); acoes.abrirExpedicoes?.(); return; }
      vista = ala.id;
      definirAviso('');
    } else if (ds.cozFiltro) {
      filtroCozinha = ds.cozFiltro;
      definirAviso('');
    } else if (ds.cozNivel !== undefined) {
      filtroNivelCozinha = ds.cozNivel;
      definirAviso('');
    } else if (ds.cozLimite) {
      acoes.limiteComida?.(Number(ds.cozLimite));
      definirAviso(`Auto-cura ajustada para abaixo de ${Math.round(Number(ds.cozLimite) * 100)}% do HP.`, 'bom');
    } else if (ds.cozHeroi) {
      acoes.comidaDoHeroi?.(ds.cozHeroi, ds.cozComida || null);
      const nomeH = TRIPULANTES[ds.cozHeroi]?.curto ?? 'Herói';
      definirAviso(ds.cozComida ? `${nomeH} vai comer ${COMIDAS[ds.cozComida]?.nome}.` : `${nomeH} volta ao automático.`, 'info');
    } else if (ds.cozPreferir) {
      acoes.preferirComida?.(ds.cozPreferir);
      const prefAtual = ultimo.comidaPreferida === ds.cozPreferir;
      definirAviso(
        prefAtual
          ? `${COMIDAS[ds.cozPreferir]?.nome ?? 'Comida'} definida como preferida.`
          : 'Auto-comer voltou a escolher a melhor comida do estoque.',
        'info',
      );
    } else if (ds.cozComprar) {
      const id = ds.cozComprar;
      const qtd = Math.max(1, Number(ds.qtd) || 1);
      if (acoes.comprarComida?.(id, qtd)) {
        definirAviso(`Comprou ${qtd}x ${COMIDAS[id]?.nome ?? 'comida'}!`, 'bom');
      } else {
        definirAviso('Berries insuficientes para comprar esta comida.', 'ruim');
      }
    } else if (ds.dojoTreinar) {
      const r = acoes.treinarDojo?.(ds.dojoTreinar);
      if (r && typeof r === 'object') definirAviso(`${TRIPULANTES[ds.dojoTreinar].curto} começou a treinar: Nv ${r.de} ➔ ${r.ate} em ${duracao((r.fim - r.inicio) / 1000)}.`, 'bom');
      else definirAviso(r || 'Não foi possível treinar.', 'ruim');
    } else if (ds.dojoAcelerar) {
      const r = acoes.acelerarDojo?.(ds.dojoAcelerar);
      if (r) definirAviso(`Treino concluído por ${r.custo} ${r.custo > 1 ? 'gemas' : 'gema'}: Nv ${r.nivel}!`, 'bom');
      else definirAviso('Gemas insuficientes.', 'ruim');
    } else if (ds.dojoCancelar) {
      if (acoes.cancelarDojo?.(ds.dojoCancelar)) definirAviso('Treino cancelado (os níveis ganhos ficam).', 'info');
    } else if (ds.pesquisar) {
      const p = PESQUISA_POR_ID[ds.pesquisar];
      const a = acoes.iniciarPesquisa?.(ds.pesquisar);
      if (a) {
        definirAviso(`Decifrando ${p?.nome ?? 'a pesquisa'}: fica pronta em ${duracao((a.fim - a.inicio) / 1000)}.`, 'bom');
      } else {
        definirAviso(motivoNaoPesquisa(ultimo, ds.pesquisar) ?? 'Não foi possível pesquisar agora.', 'ruim');
      }
    } else if (ds.pesquisaCancelar !== undefined) {
      if (acoes.cancelarPesquisa?.()) definirAviso('Pesquisa cancelada (o tempo decifrado e as Berries pagas se perdem).', 'info');
    } else if (ds.expandirBau !== undefined) {
      const capAntes = ultimo.bauCapacidade ?? BAU.inicial;
      if (acoes.expandirBau?.()) {
        const capDepois = ultimo.bauCapacidade ?? (capAntes + BAU.passo);
        ultimoExpRange = { de: capAntes, ate: capDepois, expiraEm: Date.now() + 900 };
        definirAviso(`+10 espaços liberados no Porão de Carga (${capDepois}/${BAU.maximo})!`, 'bom');
      } else {
        definirAviso('Berries insuficientes ou limite máximo atingido.', 'ruim');
      }
    } else if (ds.slotBloq !== undefined) {
      definirAviso('Expanda a capacidade acima (+10 espaços) para destrancar novos espaços.', 'info');
      salaView?.querySelector('[data-expandir-bau]')?.focus?.();
    } else if (ds.poraoItem) {
      const uid = Number(ds.poraoItem);
      itemPoraoSelUid = itemPoraoSelUid === uid ? null : uid;
      assinatura = '';
    } else if (ds.abrirBau) {
      const chave = ds.abrirBau;
      const qtd = ds.todos === '1' ? Math.min(50, ultimo.baus?.[chave] ?? 1) : Math.max(1, Number(ds.qtd) || 1);
      const res = acoes.mostrarRevealBau?.(chave, qtd);
      if (res?.cheio && !res.itens?.length) {
        definirAviso('Porão cheio! Expanda a capacidade acima para abrir mais baús.', 'ruim');
      } else {
        definirAviso('');
      }
    } else if (ds.filtroBau) {
      filtroTipoBau = ds.filtroBau;
    } else if (ds.irEncantar) {
      esconderTip();
      fechar();
      acoes.abrirForja?.('refino', Number(ds.irEncantar), 'porao');
      return;
    } else if (ds.irForja !== undefined) {
      if (alaLiberada(ultimo, 'forja')) {
        esconderTip();
        fechar();
        acoes.abrirForja?.(null, null, 'porao');
        return;
      }
    }

    atualizar(ultimo);
  });

  function renderCabine(estado) {
    const ala = ALA_POR_ID.cabine;
    const nv = nivelCabine(estado);
    const prox = proximaAla(estado);
    const custo = custoMelhorarCabine(estado);
    const pode = podeMelhorarCabine(estado);

    const cardUpgrade = prox
      ? `
        <article class="navio-card-box navio-cabine-up">
          <div class="navio-up-preview">
            <img src="${prox.arte}" width="960" height="536" alt="">
            <div>
              <small class="navio-kicker">Próximo desbloqueio · Cabine Nv ${nv + 1}</small>
              <h4>${prox.nome}</h4>
              <p>${prox.desc}</p>
            </div>
          </div>
          <footer class="navio-up-acoes">
            <button type="button" class="navio-btn-ouro" data-upar-cabine ${pode ? '' : 'disabled'}>
              Melhorar Cabine (Nv ${nv} → ${nv + 1}) · ${berries(custo)}
            </button>
            ${!pode ? `<span class="navio-falta">Faltam ${berries(custo - Math.floor(estado.berries ?? 0))}</span>` : ''}
          </footer>
        </article>`
      : `
        <article class="navio-card-box navio-cabine-max">
          <h4>Navio no Nível Máximo (Nv ${NAVIO_MAX_NIVEL})</h4>
          <p>Todas as 7 alas do barco estão desbloqueadas e prontas para a tripulação.</p>
        </article>`;

    const roteiro = ALAS_NAVIO.map((a) => {
      const lib = alaLiberada(estado, a.id);
      const atual = a.id === 'cabine';
      return `
        <button type="button" class="navio-roteiro-item ${lib ? 'aberta' : 'trancada'}" data-abrir-ala="${a.id}" ${lib && !atual ? '' : 'disabled'}>
          <img src="${a.arte}" width="960" height="536" alt="">
          <span class="navio-roteiro-corpo">
            <small>Cabine Nv ${a.nivelReq}</small>
            <b>${a.nome}</b>
            <em>${atual ? 'Você está aqui' : (lib ? 'Desbloqueada · Abrir' : 'Trancada')}</em>
          </span>
        </button>`;
    }).join('');

    return `
      ${heroHtml(ala, `Nível ${nv} / ${NAVIO_MAX_NIVEL}`)}
      ${avisoHtml(aviso, avisoTipo)}
      ${cardUpgrade}
      <section class="navio-sec">
        <header class="navio-sec-topo">
          <h4>Alas do Navio</h4>
          <span>${nv + 1} de ${ALAS_NAVIO.length} desbloqueadas</span>
        </header>
        <div class="navio-roteiro">${roteiro}</div>
      </section>`;
  }

  function renderCozinha(estado) {
    const ala = ALA_POR_ID.cozinha;
    const lim = estado.comidaAuto ?? 0.5;
    const pref = estado.comidaPreferida;
    const est = estado.comidas ?? {};
    const nvMax = Math.max(1, ...estado.party.map((id) => estado.tripulantes[id]?.nivel ?? 1));

    const despensa = Object.entries(est)
      .filter(([k, q]) => q > 0 && COMIDAS[k])
      .sort(([a], [b]) => COMIDAS[b].nivel - COMIDAS[a].nivel);

    const disponiveis = Object.entries(COMIDAS).filter(([, c]) => c.fonte === 'elite' && c.nivel <= nvMax);
    const niveisDisp = [...new Set(disponiveis.map(([, c]) => c.nivel))].sort((a, b) => a - b);
    if (filtroNivelCozinha !== 'todos' && !niveisDisp.includes(Number(filtroNivelCozinha))) {
      filtroNivelCozinha = 'todos';
    }
    const porNivel = filtroNivelCozinha === 'todos'
      ? disponiveis
      : disponiveis.filter(([, c]) => c.nivel === Number(filtroNivelCozinha));
    const berriesAtuais = estado.berries ?? 0;
    const cardapio = (
      filtroCozinha === 'posso'
        ? porNivel.filter(([, c]) => berriesAtuais >= c.preco).sort(([, a], [, b]) => b.cura - a.cura || a.preco - b.preco)
        : filtroCozinha === 'baratas'
          ? [...porNivel].sort(([, a], [, b]) => a.preco - b.preco || b.cura - a.cura)
          : [...porNivel].sort(([, a], [, b]) => b.cura - a.cura || a.preco - b.preco)
    );

    const botoesLimite = LIMITE_AUTOCURA.map((v) => `
      <button type="button" class="navio-pill-btn ${Math.abs(v - lim) < 0.01 ? 'ativo' : ''}" data-coz-limite="${v}">
        ${Math.round(v * 100)}%
      </button>`).join('');

    const htmlDespensa = despensa.length
      ? despensa.map(([k, q]) => {
        const c = COMIDAS[k];
        const ehPref = pref === k;
        return `
          <button type="button" class="navio-comida-item ${ehPref ? 'pref' : ''}" data-coz-preferir="${k}">
            <img src="assets/equip/${c.sprite}.png" width="32" height="32" alt="">
            <span>
              <b>${c.nome}</b>
              <small>${textoCuraComida(c)}</small>
            </span>
            <em class="navio-comida-qtd">${ehPref ? '★ ' : ''}x${num(q)}</em>
          </button>`;
      }).join('')
      : '<p class="navio-vazio">Nenhuma comida no estoque ainda. Compre pratos no cardápio abaixo!</p>';

    const filtrosCardapio = [
      ['fortes', 'Mais fortes'],
      ['posso', 'Posso comprar'],
      ['baratas', 'Mais baratas'],
    ].map(([id, rot]) => `
      <button type="button" class="navio-pill-btn ${filtroCozinha === id ? 'ativo' : ''}" data-coz-filtro="${id}">${rot}</button>`).join('');

    const filtrosNivel = [
      ['todos', 'Todos'],
      ...niveisDisp.map((nv) => [String(nv), `Nv ${nv}`]),
    ].map(([id, rot]) => `
      <button type="button" class="navio-pill-btn ${filtroNivelCozinha === id ? 'ativo' : ''}" data-coz-nivel="${id}">${rot}</button>`).join('');

    const escolhas = estado.comidaHeroi ?? {};
    const heroisIds = [...estado.party, ...Object.keys(TRIPULANTES).filter((id) => !estado.party.includes(id))]
      .filter((id) => estado.tripulantes[id]?.obtido && TRIPULANTES[id]);
    const htmlHerois = heroisIds.map((id) => {
      const def = TRIPULANTES[id];
      const nv = estado.tripulantes[id].nivel ?? 1;
      const escolhida = escolhas[id];
      const validas = Object.keys(COMIDAS).filter((k) => podeComer(k, nv))
        .sort((a, b) => COMIDAS[b].cura - COMIDAS[a].cura);
      const invalida = escolhida && !podeComer(escolhida, nv);
      const chips = validas.map((k) => {
        const c = COMIDAS[k];
        const f = faixaComida(k);
        const q = est[k] ?? 0;
        return `<button type="button" class="coz-heroi-food ${k === escolhida ? 'ativo' : ''} ${q > 0 ? '' : 'vazia'}" data-coz-heroi="${id}" data-coz-comida="${k}"
          title="${c.nome} · Nv ${f.min}-${f.max === Infinity ? '∞' : f.max} · ${(c.cura * 100).toFixed(1)}%/s · estoque ${num(q)}">
          <img src="assets/equip/${c.sprite}.png" width="24" height="24" alt=""><span>${num(q)}</span></button>`;
      }).join('');
      return `
        <article class="coz-heroi-card ${estado.party.includes(id) ? 'na-party' : ''}">
          <img class="coz-heroi-ret" src="${def.retrato}" width="40" height="40" alt="">
          <div class="coz-heroi-info">
            <h5>${def.curto ?? def.nome} <small>Nv ${nv}</small></h5>
            <small>${escolhida && !invalida ? COMIDAS[escolhida].nome : invalida ? `${COMIDAS[escolhida].nome} fora da faixa — automático` : 'Automático'}</small>
          </div>
          <div class="coz-heroi-foods">
            <button type="button" class="coz-heroi-food auto ${!escolhida ? 'ativo' : ''}" data-coz-heroi="${id}" data-coz-comida="">Auto</button>
            ${chips}
          </div>
        </article>`;
    }).join('') || '<p class="navio-vazio">Nenhum herói na tripulação.</p>';

    const htmlCardapio = cardapio.length
      ? cardapio.map(([k, c]) => {
        const noEst = est[k] ?? 0;
        const p1 = c.preco;
        const p10 = c.preco * 10;
        return `
          <article class="navio-loja-card">
            <div class="navio-loja-topo">
              <img src="assets/equip/${c.sprite}.png" width="32" height="32" alt="">
              <div>
                <h5>${c.nome}</h5>
                <small>Nv ${c.nivel} · Estoque: ${num(noEst)}</small>
              </div>
            </div>
            <p class="navio-loja-attr">Regenera ${textoCuraComida(c)} · <b>+10% ATK</b> enquanto dura</p>
            <footer class="navio-loja-acoes">
              <button type="button" class="navio-btn-mad" data-coz-comprar="${k}" data-qtd="1" ${berriesAtuais < p1 ? 'disabled' : ''}>
                ×1 · ${berries(p1)}
              </button>
              <button type="button" class="navio-btn-ouro" data-coz-comprar="${k}" data-qtd="10" ${berriesAtuais < p10 ? 'disabled' : ''}>
                ×10 · ${berries(p10)}
              </button>
            </footer>
          </article>`;
      }).join('')
      : `<p class="navio-vazio">${filtroCozinha === 'posso' ? 'Berries insuficientes para comprar pratos deste filtro agora.' : 'Nenhum prato encontrado para este nível.'}</p>`;

    return `
      ${heroHtml(ala, `Cabine Nv ${ala.nivelReq}+`)}
      ${avisoHtml(aviso, avisoTipo)}
      <article class="navio-card-box navio-cozinha-config">
        <div class="navio-cfg-bloco">
          <b>Auto-comer abaixo de:</b>
          <div class="navio-pills">${botoesLimite}</div>
        </div>
        <div class="navio-cfg-bloco">
          <b>Preferida:</b>
          <span>${pref && COMIDAS[pref] ? COMIDAS[pref].nome : 'Automático (melhor do estoque)'}</span>
        </div>
      </article>
      <section class="navio-sec">
        <header class="navio-sec-topo">
          <h4>Comida de cada herói</h4>
          <span>Cada comida só serve na faixa de nível dela</span>
        </header>
        <div class="navio-coz-herois">${htmlHerois}</div>
      </section>
      <section class="navio-sec">
        <header class="navio-sec-topo">
          <h4>Despensa (Seu Estoque)</h4>
          <span>Clique em um prato para fixar ou liberar automático</span>
        </header>
        <div class="navio-despensa">${htmlDespensa}</div>
      </section>
      <section class="navio-sec">
        <header class="navio-sec-topo">
          <h4>Cardápio — Comprar Comida (${cardapio.length}/${disponiveis.length})</h4>
          <div class="navio-pills">${filtrosCardapio}</div>
        </header>
        <div class="navio-coz-niveis">
          <span class="navio-coz-niveis-rot">Nível:</span>
          <div class="navio-pills">${filtrosNivel}</div>
        </div>
        <div class="navio-grid">${htmlCardapio}</div>
      </section>`;
  }

  function renderTreinamento(estado) {
    const ala = ALA_POR_ID.treinamento;
    const agora = Date.now();
    const teto = nivelTeto(estado);
    const vagas = vagasDojo(estado);
    const ativos = treinosAtivos(estado);
    const gemas = estado.gacha?.cristais ?? 0;
    const gema = '<img class="gema" src="assets/ui/gema.png" width="14" height="14" alt="gemas">';

    const ativosHtml = ativos.map((a) => {
      const def = TRIPULANTES[a.id];
      const pct = Math.round(progressoTreino(a, agora) * 100);
      const custo = custoAcelerar(a, agora);
      return `
        <article class="navio-card-box navio-treino-card dojo-ativo">
          <div class="navio-treino-topo">
            <img src="${def.retrato}" width="48" height="48" alt="">
            <div>
              <h5>${def.nome}</h5>
              <small>Nv <b>${nivelNoTreino(a, agora)}</b> ➔ ${a.ate} · falta ${duracao(Math.max(0, (a.fim - agora) / 1000))}</small>
            </div>
          </div>
          <div class="navio-prog" aria-hidden="true"><span style="width:${pct}%"></span></div>
          <footer class="navio-treino-acoes">
            <button type="button" class="navio-btn-ouro" data-dojo-acelerar="${a.id}" ${gemas >= custo ? '' : 'disabled'}>Terminar agora · ${gema} ${num(custo)}</button>
            <button type="button" class="navio-btn-mad" data-dojo-cancelar="${a.id}">Parar</button>
          </footer>
        </article>`;
    }).join('');

    const candidatos = Object.keys(TRIPULANTES)
      .filter((id) => estado.tripulantes[id]?.obtido && !ativos.some((a) => a.id === id) && (estado.tripulantes[id].nivel ?? 1) < teto)
      .sort((a, b) => (estado.tripulantes[a].nivel ?? 1) - (estado.tripulantes[b].nivel ?? 1));
    const candHtml = candidatos.length ? candidatos.map((id) => {
      const def = TRIPULANTES[id];
      const t = estado.tripulantes[id];
      const motivo = motivoNaoTreina(estado, id);
      const custoB = custoTreino(estado, id);
      const durS = duracaoTreinoMs(t.nivel ?? 1, teto) / 1000;
      return `
        <article class="navio-card-box navio-treino-card">
          <div class="navio-treino-topo">
            <img src="${def.retrato}" width="48" height="48" alt="">
            <div>
              <h5>${def.nome}</h5>
              <small>Nv <b>${t.nivel}</b> ➔ ${teto} <span class="dojo-ganho">(+${teto - t.nivel})</span></small>
            </div>
          </div>
          <footer class="navio-treino-acoes">
            <button type="button" class="navio-btn-ouro" data-dojo-treinar="${id}" ${motivo ? `disabled title="${motivo}"` : ''}>Treinar ${duracao(durS)} · ${treinoGratis(estado, id) ? 'grátis (1º treino)' : berries(custoB)}</button>
            ${motivo ? `<small class="dojo-motivo">${motivo}</small>` : ''}
          </footer>
        </article>`;
    }).join('') : '<p class="navio-vazio">Todos os heróis já estão no nível do mais forte.</p>';

    return `
      ${heroHtml(ala, `Vagas ${ativos.length} / ${vagas}`)}
      ${avisoHtml(aviso, avisoTipo)}
      <p class="dojo-regra">O herói sobe até o nível do mais forte da tripulação (<b>Nv ${teto}</b>), mesmo com o jogo fechado. Tempo e Berries crescem com a subida (do Nv 1 ao 500 = 24 h; Nv 400 ➔ 500 ≈ ฿95 mi). O <b>1º treino de cada herói não cobra Berries</b>. Enquanto treina não luta nem vai em expedição. Terminar agora custa 1 ${gema} a cada ${DOJO.horasPorGema} h restantes.</p>
      ${ativos.length ? `<section class="navio-sec"><header class="navio-sec-topo"><h4>Treinando</h4></header><div class="navio-grid">${ativosHtml}</div></section>` : ''}
      <section class="navio-sec">
        <header class="navio-sec-topo"><h4>Podem treinar</h4><span>Do mais atrasado ao mais perto do teto</span></header>
        <div class="navio-grid">${candHtml}</div>
      </section>`;
  }

  function renderBiblioteca(estado) {
    const ala = ALA_POR_ID.biblioteca;
    const ativa = pesquisaAtiva(estado);
    const cards = PESQUISAS_PONEGLYPH.map((p) => {
      const nv = nivelPesquisa(estado, p.id);
      const max = nv >= p.max;
      const horas = horasPesquisa(estado, p.id);
      const esta = ativa?.id === p.id;
      const custoP = max ? 0 : custoPesquisa(estado, p.id);
      const semBerries = !max && (estado.berries ?? 0) < custoP;
      const pode = !max && !ativa && !semBerries;
      const pctAtual = Math.round(nv * p.porNivel * 100);
      const pctProx = Math.round((nv + 1) * p.porNivel * 100);
      const progPct = esta ? Math.round(progressoPesquisa(ativa) * 100) : Math.round((nv / p.max) * 100);
      const resta = esta ? Math.max(0, (ativa.fim - Date.now()) / 1000) : 0;
      const botao = max ? '<button type="button" class="navio-btn-mad" disabled>Pesquisa Concluída</button>'
        : esta ? `<button type="button" class="navio-btn-mad" data-pesquisa-cancelar="1" title="Cancelar (o tempo decifrado e as Berries pagas se perdem)">Decifrando · falta ${duracao(resta)}</button>`
          : `<button type="button" class="${pode ? 'navio-btn-ouro' : 'navio-btn-mad'}" data-pesquisar="${p.id}" ${pode ? '' : 'disabled'} title="${pode ? '' : semBerries ? 'Berries insuficientes' : 'Uma pesquisa por vez'}">Pesquisar · ${duracao(horas * 3600)} · ${berries(custoP)}</button>`;
      return `
        <article class="navio-card-box navio-pesquisa-card${esta ? ' ativa' : ''}">
          <header class="navio-pesquisa-topo">
            <h5>${p.nome}</h5>
            <span class="navio-lvl">Nv ${nv}/${p.max}</span>
          </header>
          <p class="navio-pesquisa-desc">${p.desc}: <b>+${pctAtual}%</b>${max ? ' (Máximo)' : ` → +${pctProx}%`}</p>
          <div class="navio-prog" aria-hidden="true"><span style="width:${progPct}%"></span></div>
          <footer>${botao}</footer>
        </article>`;
    }).join('');

    const status = ativa ? `Decifrando ${PESQUISA_POR_ID[ativa.id]?.nome ?? ''}` : 'Bônus de Conta';
    return `
      ${heroHtml(ala, status)}
      ${avisoHtml(aviso, avisoTipo)}
      <p class="dojo-regra">Uma inscrição por vez, no relógio real: a pesquisa continua com o jogo fechado. Cada nível leva mais tempo e custa mais Berries que o anterior (pagas ao começar).</p>
      <div class="navio-grid">${cards}</div>`;
  }

  function slotItemPoraoHtml(estado, it, selUid) {
    const r = RARIDADES_ITEM[it.raridade];
    const dono = donoDoItem(estado, it.uid);
    const donoHtml = dono ? `<img class="navio-slot-dono" src="${TRIPULANTES[dono].retrato}" alt="" title="Equipado em ${TRIPULANTES[dono].nome}">` : '';
    return `
      <button type="button" class="navio-slot cheio${it.uid === selUid ? ' sel' : ''}" data-porao-item="${it.uid}" style="--rar:${r.cor}" aria-label="${nomeItem(it)} (${r.nome})">
        <img src="${iconeItem(it)}" alt="">
        ${it.refino ? `<b class="navio-slot-ref">+${it.refino}</b>` : ''}
        ${donoHtml}
      </button>`;
  }

  function detalheItemPoraoHtml(estado, item) {
    if (!item) {
      return '<div class="navio-porao-detalhe vazio"><span>Clique em um equipamento acima para ver os atributos e <b>Encantar</b> na Forja.</span></div>';
    }
    const r = RARIDADES_ITEM[item.raridade];
    const b = BASES[item.base];
    const tipo = TIPOS_ITEM[b?.tipo]?.nome ?? '';
    const dono = donoDoItem(estado, item.uid);
    const nvDono = dono ? estado.tripulantes[dono]?.nivel : null;
    const set = obterSetDoItem(item);
    const encLiberada = alaLiberada(estado, 'forja');
    return `
      <article class="navio-porao-detalhe">
        <div class="navio-slot cheio" style="--rar:${r.cor}">
          <img src="${iconeItem(item)}" alt="">
          ${item.refino ? `<b class="navio-slot-ref">+${item.refino}</b>` : ''}
        </div>
        <div class="navio-porao-det-info">
          <div class="navio-porao-det-topo">
            <h5>${nomeItem(item)}${item.refino ? ` +${item.refino}` : ''}</h5>
            <span class="navio-rar-pill" style="--rar:${r.cor}">${r.nome}</span>
            <small>${tipo} · Nv ${item.nivelReq ?? 1}+</small>
          </div>
          <p class="navio-porao-det-atr">${textoAtributos(item, dono, nvDono) || 'Sem atributos extras'}</p>
          <div class="navio-porao-det-tags">
            ${set ? `<span>Set: ${set.nome}</span>` : ''}
            <span>${dono ? `Equipado em ${TRIPULANTES[dono].curto}` : 'Livre no Porão'}</span>
          </div>
        </div>
        <footer class="navio-porao-det-acoes">
          ${encLiberada
            ? `<button type="button" class="navio-btn-ouro" data-ir-encantar="${item.uid}">✨ Encantar</button>`
            : '<small class="navio-dica-forja">Forja: Cabine lvl 2</small>'}
        </footer>
      </article>`;
  }

  function renderPorao(estado) {
    const ala = ALA_POR_ID.porao;
    const inv = estado.inventario ?? [];
    const cap = estado.bauCapacidade ?? BAU.inicial;
    const usados = inv.length;
    const pctCap = Math.min(100, Math.round((usados / Math.max(1, cap)) * 100));
    const custoExp = custoExpansaoBau(estado);
    const podeExp = custoExp !== null && (estado.berries ?? 0) >= custoExp;

    if (itemPoraoSelUid && !itemPorUid(estado, itemPoraoSelUid)) itemPoraoSelUid = null;
    const itemSel = itemPoraoSelUid ? itemPorUid(estado, itemPoraoSelUid) : null;

    const tipos = [
      { id: 'todos', nome: 'Todos' },
      { id: 'livres', nome: 'Livres' },
      ...Object.entries(TIPOS_ITEM).map(([k, def]) => ({ id: k, nome: def.nome })),
    ];
    const botoesFiltro = tipos.map((t) => `
      <button type="button" class="navio-pill-btn${t.id === filtroTipoBau ? ' ativo' : ''}" data-filtro-bau="${t.id}">${t.nome}</button>
    `).join('');

    const itensVisiveis = filtroTipoBau === 'todos'
      ? inv
      : filtroTipoBau === 'livres'
        ? inv.filter((i) => !donoDoItem(estado, i.uid))
        : inv.filter((i) => BASES[i.base]?.tipo === filtroTipoBau);

    const animAtiva = Boolean(ultimoExpRange && Date.now() < ultimoExpRange.expiraEm);
    let gradeHtml = '';
    if (filtroTipoBau === 'todos') {
      const totalGrade = Math.max(BAU.maximo, cap, itensVisiveis.length);
      const partes = itensVisiveis.map((it) => slotItemPoraoHtml(estado, it, itemPoraoSelUid));
      for (let idx = itensVisiveis.length; idx < cap; idx++) {
        const recem = animAtiva && idx >= ultimoExpRange.de && idx < ultimoExpRange.ate;
        partes.push(`<div class="navio-slot vazio${recem ? ' recem-liberado' : ''}" aria-hidden="true"></div>`);
      }
      for (let idx = Math.max(cap, itensVisiveis.length); idx < totalGrade; idx++) {
        partes.push('<button type="button" class="navio-slot bloqueado" data-slot-bloq title="Espaço trancado — expanda no Porão de Carga"><img class="navio-slot-lock" src="assets/ui/ui_pg_lock.png" alt=""></button>');
      }
      gradeHtml = `<div class="navio-porao-grade">${partes.join('')}</div>`;
    } else if (itensVisiveis.length) {
      gradeHtml = `<div class="navio-porao-grade">${itensVisiveis.map((it) => slotItemPoraoHtml(estado, it, itemPoraoSelUid)).join('')}</div>`;
    } else {
      gradeHtml = '<p class="navio-vazio">Nenhum item deste filtro guardado no porão.</p>';
    }

    const lingotesHtml = ORDEM_MATERIAIS.map((id) => {
      const m = MATERIAIS[id];
      const q = estado.materiais?.[id] ?? 0;
      return `
        <div class="navio-mat-chip">
          <img src="assets/equip/${m.sprite}.png" width="24" height="24" alt="">
          <span>${m.nome.replace('Lingote de ', '')}</span>
          <b>${num(q)}</b>
        </div>`;
    }).join('');

    const bausLista = ordenarBaus(Object.entries(estado.baus ?? {}).filter(([, q]) => q > 0));
    const bausHtml = bausLista.length
      ? bausLista.map(([chave, q]) => {
        const [set, grau] = chave.split('|');
        const g = GRAUS_BAU[grau];
        const s = SETS[set];
        return `
          <article class="navio-card-box navio-bau-card">
            <div class="navio-bau-topo">
              <img src="assets/equip/bau_${set}.png" width="36" height="36" alt="">
              <div>
                <div class="navio-bau-titulo-linha">
                  <h5>${g?.nome ?? grau}</h5>
                  <span class="navio-rar-pill" style="--rar:${g?.cor ?? '#d6d6d6'}">${RARIDADES_ITEM[grau]?.nome ?? grau}</span>
                </div>
                <small>${nomeIlhaBau(set)} · Qtd: ${num(q)}</small>
              </div>
            </div>
            <footer class="navio-bau-acoes">
              <button type="button" class="navio-btn-mad" data-abrir-bau="${chave}" data-qtd="1">Abrir 1</button>
              ${q >= 10 ? `<button type="button" class="navio-btn-mad" data-abrir-bau="${chave}" data-qtd="10">Abrir 10</button>` : ''}
              ${q > 1 ? `<button type="button" class="navio-btn-ouro" data-abrir-bau="${chave}" data-todos="1">Abrir todos</button>` : ''}
            </footer>
          </article>`;
      }).join('')
      : '<p class="navio-vazio">Nenhum baú fechado guardado no porão.</p>';

    return `
      ${heroHtml(ala, `${usados} / ${cap} espaços`)}
      ${avisoHtml(aviso, avisoTipo)}
      <article class="navio-card-box navio-porao-cap">
        <div class="navio-porao-info">
          <div>
            <h4>Capacidade do Inventário</h4>
            <p>${usados} de ${cap} espaços liberados (máximo ${BAU.maximo})</p>
          </div>
          <div class="navio-porao-botoes">
            ${custoExp !== null
              ? `<button type="button" class="navio-btn-ouro" data-expandir-bau ${podeExp ? '' : 'disabled'}>Expandir +10 espaços · ${berries(custoExp)}</button>`
              : `<span class="navio-lvl">Capacidade Máxima (${BAU.maximo})</span>`}
            ${alaLiberada(estado, 'forja')
              ? '<button type="button" class="navio-btn-mad" data-ir-forja>Abrir Forja</button>'
              : ''}
          </div>
        </div>
        <div class="navio-prog" aria-hidden="true"><span style="width:${pctCap}%"></span></div>
      </article>
      <section class="navio-sec">
        <header class="navio-sec-topo">
          <h4>Itens no Porão (${itensVisiveis.length})</h4>
          <div class="navio-pills">${botoesFiltro}</div>
        </header>
        <div class="navio-card-box navio-porao-caixa">
          ${gradeHtml}
          ${detalheItemPoraoHtml(estado, itemSel)}
        </div>
      </section>
      <section class="navio-sec">
        <header class="navio-sec-topo">
          <h4>Baús Fechados (${num(totalBaus(estado))})</h4>
          <span>Abra para receber peças de set das ilhas</span>
        </header>
        <div class="navio-grid">${bausHtml}</div>
      </section>
      <section class="navio-sec">
        <header class="navio-sec-topo">
          <h4>Lingotes e Materiais</h4>
          <span>Usados na Forja para encantar</span>
        </header>
        <div class="navio-mats">${lingotesHtml}</div>
      </section>`;
  }

  function atualizarMapa(estado) {
    const nv = nivelCabine(estado);
    const podeUp = podeMelhorarCabine(estado);
    const prox = proximaAla(estado);
    const custo = custoMelhorarCabine(estado);

    if (tagCabineEl) {
      tagCabineEl.textContent = `Nv ${nv}`;
      tagCabineEl.hidden = false;
    }
    if (badgeCabineUp) badgeCabineUp.hidden = !podeUp;

    for (const ala of ALAS_NAVIO) {
      const btn = document.getElementById(ala.domId);
      if (!btn) continue;
      const lib = alaLiberada(estado, ala.id);
      btn.classList.toggle('desbloqueada', lib);
      btn.classList.toggle('bloqueada', !lib);
      btn.setAttribute('aria-disabled', lib ? 'false' : 'true');
      const arteEl = btn.querySelector('.navio-sala-arte');
      const placaEl = btn.querySelector('.navio-sala-placa');
      const lockEl = btn.querySelector('.navio-lock-card');
      if (arteEl) arteEl.hidden = !lib;
      if (placaEl) placaEl.hidden = !lib;
      if (lockEl) lockEl.hidden = lib;
    }

    if (barraEl) {
      const resumo = prox
        ? `<b>Cabine Nv ${nv}/${NAVIO_MAX_NIVEL}</b> · Próxima ala: <b>${prox.nome}</b> (${berries(custo)})`
        : `<b>Cabine Nv ${nv}/${NAVIO_MAX_NIVEL}</b> · Todas as alas desbloqueadas!`;
      barraEl.innerHTML = `
        <div class="navio-barra-texto">
          ${aviso ? `<span class="navio-barra-aviso">${aviso}</span>` : `<span>${resumo}</span>`}
        </div>
        <button type="button" class="navio-btn-ouro" data-ir-cabine>
          ${podeUp ? 'Melhorar Cabine ▲' : 'Abrir Cabine'}
        </button>`;
    }
  }

  function assinaturaEstado(estado) {
    const nv = nivelCabine(estado);
    const foods = Object.entries(estado.comidas ?? {}).filter(([, q]) => q > 0).sort(([a], [b]) => a.localeCompare(b));
    const baus = Object.entries(estado.baus ?? {}).filter(([, q]) => q > 0).sort(([a], [b]) => a.localeCompare(b));
    const nvsHerois = (estado.party ?? []).map((id) => `${id}:${estado.tripulantes[id]?.nivel ?? 1}`);
    const obtidosCount = Object.values(estado.tripulantes ?? {}).filter((t) => t.obtido).length;
    return JSON.stringify([
      vista,
      filtroCozinha,
      filtroNivelCozinha,
      filtroTipoBau,
      vista === 'treinamento' ? [Math.floor(Date.now() / 1000), estado.dojo, estado.gacha?.cristais, estado.party] : 0,
      itemPoraoSelUid,
      ultimoExpRange?.ate ?? 0,
      estado.itemUid,
      aviso,
      avisoTipo,
      nv,
      Math.floor(estado.berries ?? 0),
      estado.navio?.pesquisas ?? {},
      vista === 'biblioteca' ? [Math.floor(Date.now() / 1000), estado.navio?.pesquisaAtiva] : 0,
      estado.comidaAuto ?? 0.5,
      estado.comidaPreferida ?? null,
      foods,
      estado.bauCapacidade ?? BAU.inicial,
      estado.inventario?.length ?? 0,
      baus,
      estado.materiais ?? {},
      nvsHerois,
      obtidosCount,
    ]);
  }

  function atualizar(estado) {
    if (!estado) return;
    ultimo = estado;
    if (!aberta) return;

    const novaAssinatura = assinaturaEstado(estado);
    if (novaAssinatura === assinatura) return;
    assinatura = novaAssinatura;

    const emMapa = vista === 'mapa';
    if (vista !== 'porao') esconderTip();
    if (btnVoltar) btnVoltar.hidden = emMapa;
    if (tituloEl) tituloEl.textContent = emMapa ? 'Meu navio' : (ALA_POR_ID[vista]?.nome ?? 'Meu navio');
    if (berriesEl) berriesEl.innerHTML = berriesHtml(estado.berries ?? 0);
    if (mapaView) mapaView.hidden = !emMapa;
    if (salaView) salaView.hidden = emMapa;

    if (emMapa) {
      atualizarMapa(estado);
      return;
    }

    if (vista === 'cabine') salaView.innerHTML = renderCabine(estado);
    else if (vista === 'cozinha') salaView.innerHTML = renderCozinha(estado);
    else if (vista === 'treinamento') salaView.innerHTML = renderTreinamento(estado);
    else if (vista === 'biblioteca') salaView.innerHTML = renderBiblioteca(estado);
    else if (vista === 'porao') salaView.innerHTML = renderPorao(estado);
  }

  return { abrir, fechar, alternar, atualizar };
}
