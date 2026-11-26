import { TRIPULANTES, PAPEIS } from '../dados/tripulacao.js';
import { TIPOS_EXPEDICAO, CRISTAIS_EXPEDICAO_SEMANA, multBerriesExpedicao } from '../dados/expedicoes.js';
import { MATERIAIS, COMIDAS } from '../dados/itens.js';
import { ZONAS } from '../dados/mundo.js';
import {
  maxExpedicoes, cristaisExpedicaoSemana,
  expedicoesAtivas, tripulantesEmExpedicao, tripulanteDisponivel,
  tempoRestante, estaConcluida,
} from '../motor/expedicoes.js';
import { num, duracao } from './formato.js';
import { nomeItem } from './ficha.js';

export function criarExpedicoes(acoes) {
  const raiz = document.getElementById('expedicoes');
  const corpo = document.getElementById('expedicoesCorpo');
  const btnVoltar = document.getElementById('expVoltar');
  const gemasEl = document.getElementById('expGemasPill');
  const toastEl = document.getElementById('expToast');

  let aberta = false;
  let voltar = null;
  let tipoSelecionado = TIPOS_EXPEDICAO[0].id;
  let heroiSelecionado = null;
  let cancelandoUid = null;
  let cancelTimer = null;
  let toastTimer = null;
  let recemEnviadaUid = null;
  let recemTimer = null;
  let ultimaEstrutura = '';
  let focoAnterior = null;

  function mostrarToast(texto, tipo = 'bom') {
    if (!toastEl || !texto) return;
    toastEl.className = `exp-toast ${tipo}`;
    toastEl.textContent = texto;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      if (toastEl) toastEl.hidden = true;
    }, 3200);
  }

  function limparConfirmacao() {
    cancelandoUid = null;
    clearTimeout(cancelTimer);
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

    if (b.dataset.tipoExp) {
      tipoSelecionado = b.dataset.tipoExp;
      limparConfirmacao();
      ultimaEstrutura = '';
    } else if (b.dataset.heroiExp) {
      heroiSelecionado = b.dataset.heroiExp;
      limparConfirmacao();
      ultimaEstrutura = '';
    } else if (b.dataset.iniciarExp !== undefined) {
      if (tipoSelecionado && heroiSelecionado) {
        const heroiId = heroiSelecionado;
        const tipoId = tipoSelecionado;
        const exp = acoes.iniciar?.(tipoId, heroiId);
        if (exp) {
          const heroiNome = TRIPULANTES[heroiId]?.curto ?? TRIPULANTES[heroiId]?.nome ?? 'Tripulante';
          const missaoNome = TIPOS_EXPEDICAO.find((m) => m.id === tipoId)?.nome ?? 'expedição';
          recemEnviadaUid = exp.uid;
          clearTimeout(recemTimer);
          recemTimer = setTimeout(() => {
            recemEnviadaUid = null;
            ultimaEstrutura = '';
          }, 1100);
          mostrarToast(`${heroiNome} zarpou para ${missaoNome}!`, 'bom');
          heroiSelecionado = null;
          limparConfirmacao();
        }
        ultimaEstrutura = '';
      }
    } else if (b.dataset.coletarExp) {
      const uid = Number(b.dataset.coletarExp);
      const res = acoes.coletar?.(uid);
      if (res) {
        const partes = [`+฿ ${num(res.berries)}`];
        if (res.cristais > 0) partes.push(`+${res.cristais} ${res.cristais > 1 ? 'gemas' : 'gema'}`);
        for (const [m, q] of Object.entries(res.materiais ?? {})) {
          if (q > 0) {
            const nomeMat = MATERIAIS[m]?.nome?.replace('Lingote de ', '') || m;
            partes.push(`+${q} ${nomeMat}`);
          }
        }
        if (res.item) partes.push(nomeItem(res.item));
        if (res.comidas) partes.push(`+${res.comidas.qtd} ${COMIDAS[res.comidas.id]?.nome ?? 'comidas'}`);
        if (res.bau) partes.push('+1 baú do set');
        if (res.fragmentos) partes.push(`+${res.fragmentos} fragmentos`);
        mostrarToast(`Coletado: ${partes.join(' · ')}`, 'destaque');
      }
      limparConfirmacao();
      ultimaEstrutura = '';
    } else if (b.dataset.cancelarExp) {
      const uid = Number(b.dataset.cancelarExp);
      if (cancelandoUid === uid) {
        limparConfirmacao();
        acoes.cancelar?.(uid);
        mostrarToast('Expedição cancelada.', 'ruim');
      } else {
        cancelandoUid = uid;
        clearTimeout(cancelTimer);
        cancelTimer = setTimeout(() => {
          cancelandoUid = null;
          ultimaEstrutura = '';
        }, 4000);
      }
      ultimaEstrutura = '';
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && aberta) fechar();
  });

  function abrir(aoVoltar = null) {
    aberta = true;
    voltar = aoVoltar;
    if (btnVoltar) btnVoltar.hidden = !aoVoltar;
    if (toastEl) toastEl.hidden = true;
    limparConfirmacao();
    ultimaEstrutura = '';
    focoAnterior = document.activeElement;
    raiz.hidden = false;
    (aoVoltar ? btnVoltar : raiz.querySelector('[data-fechar]'))?.focus?.();
  }

  function fechar() {
    aberta = false;
    limparConfirmacao();
    clearTimeout(toastTimer);
    if (toastEl) toastEl.hidden = true;
    raiz.hidden = true;
    focoAnterior?.focus?.();
  }

  function atualizarTemporizadores(ativas) {
    for (const exp of ativas) {
      const pronta = estaConcluida(exp);
      const resta = tempoRestante(exp);
      const pct = Math.min(100, Math.max(0, Math.round(((exp.duracao - resta) / Math.max(1, exp.duracao)) * 100)));
      const barra = corpo.querySelector(`[data-exp-barra="${exp.uid}"]`);
      const tempoEl = corpo.querySelector(`[data-exp-tempo="${exp.uid}"]`);
      if (barra) barra.style.width = `${pct}%`;
      if (tempoEl) tempoEl.textContent = pronta ? 'Pronto!' : duracao(resta);
    }
  }

  function atualizar(estado) {
    if (!aberta) return;
    const ativas = expedicoesAtivas(estado);
    const emExp = Array.from(tripulantesEmExpedicao(estado));
    const reservasDisponiveis = Object.keys(TRIPULANTES).filter((id) => tripulanteDisponivel(estado, id));
    const gemasSemana = cristaisExpedicaoSemana(estado).qtd;

    if (gemasEl) {
      gemasEl.innerHTML = `<img class="gema" src="assets/ui/gema.png" width="15" height="15" alt=""> <b>${gemasSemana}/${CRISTAIS_EXPEDICAO_SEMANA}</b> <small>semana</small>`;
    }

    const est = JSON.stringify([
      tipoSelecionado,
      heroiSelecionado,
      ativas.map((x) => `${x.uid}:${estaConcluida(x) ? 1 : 0}`),
      emExp,
      reservasDisponiveis,
      cancelandoUid,
      recemEnviadaUid,
      gemasSemana,
      estado.party,
    ]);

    if (est !== ultimaEstrutura) {
      ultimaEstrutura = est;
      const scrollMissoes = corpo.querySelector('.exp-missoes-lista')?.scrollTop ?? 0;
      const scrollHerois = corpo.querySelector('.exp-herois-lista')?.scrollTop ?? 0;
      desenhar(estado, ativas, reservasDisponiveis, gemasSemana);
      const lm = corpo.querySelector('.exp-missoes-lista');
      const lh = corpo.querySelector('.exp-herois-lista');
      if (lm) lm.scrollTop = scrollMissoes;
      if (lh) lh.scrollTop = scrollHerois;
    } else {
      atualizarTemporizadores(ativas);
    }
  }

  function desenhar(estado, ativas, reservasDisponiveis, gemasSemana) {
    if (heroiSelecionado && !reservasDisponiveis.includes(heroiSelecionado)) {
      heroiSelecionado = null;
    }
    if (!heroiSelecionado && reservasDisponiveis.length) {
      heroiSelecionado = reservasDisponiveis[0];
    }

    const maxSlots = maxExpedicoes(estado);
    const slotsHtml = [];
    for (let slot = 0; slot < maxSlots; slot++) {
      const exp = ativas[slot];
      if (exp) {
        const def = TIPOS_EXPEDICAO.find((x) => x.id === exp.tipoId);
        const heroi = TRIPULANTES[exp.tripulanteId];
        const t = estado.tripulantes[exp.tripulanteId];
        const resta = tempoRestante(exp);
        const pronta = estaConcluida(exp);
        const pct = Math.min(100, Math.max(0, Math.round(((exp.duracao - resta) / Math.max(1, exp.duracao)) * 100)));
        const confirmando = cancelandoUid === exp.uid;

        slotsHtml.push(`
          <article class="exp-slot ativa${pronta ? ' concluida' : ''}${exp.uid === recemEnviadaUid ? ' recem-enviada' : ''}">
            <div class="exp-slot-topo">
              <span class="exp-slot-num">Vaga ${slot + 1}</span>
              <span class="exp-status-pill ${pronta ? 'pronta' : 'andamento'}">
                ${pronta ? 'Concluída' : 'Em andamento'}
              </span>
            </div>
            <h4 class="exp-slot-missao" title="${def?.nome || 'Expedição'}">${def?.nome || 'Expedição'}</h4>
            <div class="exp-slot-heroi">
              <div class="exp-retrato-box">
                <img src="${heroi?.retrato}" width="40" height="40" alt="">
                <span class="exp-rar-tag ${heroi?.raridade}">${heroi?.raridade}</span>
              </div>
              <div class="exp-heroi-dados">
                <b class="exp-heroi-nome">${heroi?.nome ?? ''}</b>
                <small class="exp-heroi-meta">Nv ${t?.nivel ?? 1} · ${PAPEIS[heroi?.papel]?.nome ?? ''}</small>
              </div>
            </div>
            <div class="exp-slot-rodape">
              <div class="exp-prog-bloco">
                <div class="exp-prog"><i data-exp-barra="${exp.uid}" style="width:${pct}%"></i></div>
                <b class="exp-tempo${pronta ? ' pronta' : ''}" data-exp-tempo="${exp.uid}">${pronta ? 'Pronto!' : duracao(resta)}</b>
              </div>
              ${pronta
                ? `<button type="button" class="exp-btn-ouro exp-btn-coletar" data-coletar-exp="${exp.uid}">Coletar</button>`
                : `<button type="button" class="exp-btn-cancelar${confirmando ? ' confirmar' : ''}" data-cancelar-exp="${exp.uid}" title="Clique duas vezes para cancelar a missão">${confirmando ? 'Confirmar?' : 'Cancelar'}</button>`}
            </div>
          </article>`);
      } else {
        slotsHtml.push(`
          <article class="exp-slot vazia">
            <span class="exp-ancora" aria-hidden="true">⚓</span>
            <b>Vaga ${slot + 1} · Disponível</b>
            <small>Escolha missão e tripulante abaixo</small>
          </article>`);
      }
    }

    const temVaga = ativas.length < maxSlots;
    const zi = Math.max(0, estado.zonas.findLastIndex((z) => z.liberada));

    const tiposHtml = TIPOS_EXPEDICAO.map((x) => {
      const ativo = x.id === tipoSelecionado;
      const bBase = Math.round(x.berriesBase * multBerriesExpedicao(ZONAS[zi]?.nivel?.[0]));
      const mats = Object.entries(x.materiais)
        .map(([m, [min, max]]) => `${min}-${max} ${MATERIAIS[m]?.nome?.replace('Lingote de ', '') || m}`)
        .join(', ');
      return `
        <button type="button" class="exp-missao-card${ativo ? ' ativo' : ''}" data-tipo-exp="${x.id}">
          <div class="exp-missao-topo">
            <img src="${x.icone}" width="24" height="24" alt="">
            <b>${x.nome}</b>
            <span class="exp-tempo-pill">${duracao(x.duracao)}</span>
          </div>
          <p class="exp-missao-desc">${x.desc}</p>
          <div class="exp-missao-rec">
            <span class="exp-rec-ouro">฿ ~${num(bBase)} · ${x.resumo}</span>
            <span class="exp-rec-verde">Lingotes: ${mats}</span>
          </div>
        </button>`;
    }).join('');

    const tripulantesHtml = reservasDisponiveis.length
      ? reservasDisponiveis.map((id) => {
        const def = TRIPULANTES[id];
        const t = estado.tripulantes[id];
        const ativo = id === heroiSelecionado;
        return `
          <button type="button" class="exp-heroi-card${ativo ? ' ativo' : ''}" data-heroi-exp="${id}">
            <div class="exp-retrato-box mini">
              <img src="${def.retrato}" width="36" height="36" alt="">
              <span class="exp-rar-tag ${def.raridade}">${def.raridade}</span>
            </div>
            <div class="exp-heroi-dados">
              <b>${def.curto}</b>
              <small>Nv ${t.nivel} · ${PAPEIS[def.papel]?.nome ?? ''}</small>
            </div>
          </button>`;
      }).join('')
      : `<div class="exp-vazio">
          <b>Nenhum reserva disponível</b>
          <small>Todos os tripulantes obtidos estão em campo ou já em expedição.</small>
        </div>`;

    const missaoSel = TIPOS_EXPEDICAO.find((m) => m.id === tipoSelecionado) ?? TIPOS_EXPEDICAO[0];
    const heroiSel = heroiSelecionado ? TRIPULANTES[heroiSelecionado] : null;
    const podeDespachar = temVaga && Boolean(heroiSelecionado && reservasDisponiveis.includes(heroiSelecionado));

    const resumoFooter = !temVaga
      ? `Todas as ${maxSlots} vagas ocupadas — aguarde o retorno ou colete acima.`
      : !heroiSel
        ? 'Libere ou invoque um tripulante reserva para zarpar.'
        : `<b>${missaoSel.nome}</b> (${duracao(missaoSel.duracao)}) · <b>${heroiSel.nome}</b>`;

    corpo.innerHTML = `
      <article class="exp-hero">
        <img src="assets/ui/navio_expedicoes.webp" width="960" height="536" alt="">
        <header class="exp-hero-info">
          <div>
            <h3>Expedições</h3>
            <p>Envie reservas ao mar para coletar Berries, Gemas, Lingotes e Equipamentos sem pausar o combate.</p>
          </div>
          <span class="exp-hero-badge">${ativas.length}/${maxSlots} em missão</span>
        </header>
      </article>
      <section class="exp-slots-grid" aria-label="Vagas de expedição">
        ${slotsHtml.join('')}
      </section>
      <section class="exp-nova-box">
        <header class="exp-nova-topo">
          <h4>Nova Expedição</h4>
          <span>Gemas semanais: <b>${gemasSemana}/${CRISTAIS_EXPEDICAO_SEMANA}</b> (reseta segunda)</span>
        </header>
        <div class="exp-despacho-grid">
          <div class="exp-col">
            <h5>1. Escolha a Missão</h5>
            <div class="exp-missoes-lista">${tiposHtml}</div>
          </div>
          <div class="exp-col">
            <h5>2. Tripulante Reserva (${reservasDisponiveis.length})</h5>
            <div class="exp-herois-lista">${tripulantesHtml}</div>
          </div>
        </div>
        <footer class="exp-acao-rodape">
          <div class="exp-resumo">${resumoFooter}</div>
          <button type="button" class="exp-btn-ouro exp-btn-zarpar" data-iniciar-exp ${podeDespachar ? '' : 'disabled'}>
            ⚓ Zarpar Expedição
          </button>
        </footer>
      </section>`;
  }

  return { abrir, fechar, atualizar, aberta: () => aberta };
}
