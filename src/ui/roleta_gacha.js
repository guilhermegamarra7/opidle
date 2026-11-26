import { temArteHeroi, arteHeroi, focoCardHeroi } from '../dados/cards_herois.js';
import { htmlCardFormando, montarCard } from './revelar_card.js';
import { TRIPULANTES } from '../dados/tripulacao.js';
import { num, estrelasHtml } from './formato.js';

const POSTERS_OFICIAIS = {
  luffy: 'assets/posters/luffy.webp',
  zoro: 'assets/posters/zoro.webp',
  sanji: 'assets/posters/sanji.webp',
  nami: 'assets/posters/nami.webp',
  usopp: 'assets/posters/usopp.webp',
  chopper: 'assets/posters/chopper.webp',
  robin: 'assets/posters/robin.webp',
  franky: 'assets/posters/franky.webp',
  brook: 'assets/posters/brook.webp',
  jinbe: 'assets/posters/jinbe.webp',
  shanks: 'assets/posters/shanks.webp',
  blackbeard: 'assets/posters/blackbeard.webp',
  buggy: 'assets/posters/buggy.webp',
  ace: 'assets/posters/ace.webp',
  sabo: 'assets/posters/sabo.webp',
  law: 'assets/posters/law.webp',
  kid: 'assets/posters/kid.webp',
  mihawk: 'assets/posters/mihawk.webp',
  crocodile: 'assets/posters/crocodile.webp',
  kuma: 'assets/posters/kuma.webp',
  krieg: 'assets/posters/krieg.webp',
  mr2: 'assets/posters/mr2.webp',
};

const ROTULO_RARIDADE = {
  SSR: 'SSR · LENDÁRIO',
  SR: 'SR · ÉPICO',
  R: 'R · RARO',
};

let audioCtx = null;
function getAudioContext() {
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) audioCtx = new AudioContextClass();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
}

function tocarTick(vol = 0.25) {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(800, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(150, ctx.currentTime + 0.025);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1200, ctx.currentTime);

    gain.gain.setValueAtTime(vol, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.025);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 0.03);
  } catch (e) {}
}

function tocarRevelacao(raridade) {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    if (raridade === 'SSR') {
      const oscBass = ctx.createOscillator();
      const gainBass = ctx.createGain();
      oscBass.type = 'sine';
      oscBass.frequency.setValueAtTime(130, ctx.currentTime);
      oscBass.frequency.exponentialRampToValueAtTime(32, ctx.currentTime + 0.8);
      gainBass.gain.setValueAtTime(0.9, ctx.currentTime);
      gainBass.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.2);
      oscBass.connect(gainBass);
      gainBass.connect(ctx.destination);
      oscBass.start();
      oscBass.stop(ctx.currentTime + 1.3);

      const notas = [261.63, 329.63, 392.00, 493.88, 523.25];
      notas.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, ctx.currentTime + 0.08);
        gain.gain.setValueAtTime(0, ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0.2, ctx.currentTime + 0.15 + idx * 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.8);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + 0.05);
        osc.stop(ctx.currentTime + 2.0);
      });
    } else if (raridade === 'SR') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(160, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(45, ctx.currentTime + 0.6);
      gain.gain.setValueAtTime(0.65, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.8);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.9);

      [349.23, 440.0, 523.25].forEach((freq) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(freq, ctx.currentTime + 0.05);
        g.gain.setValueAtTime(0.18, ctx.currentTime + 0.1);
        g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.2);
        o.connect(g);
        g.connect(ctx.destination);
        o.start();
        o.stop(ctx.currentTime + 1.3);
      });
    } else {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, ctx.currentTime);
      gain.gain.setValueAtTime(0.35, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.55);
    }
  } catch (e) {}
}

function renderizarCartazHtml(heroiId, raridade) {
  const def = TRIPULANTES[heroiId] || TRIPULANTES.luffy;
  if (temArteHeroi(heroiId)) {
    return `
      <div class="roleta-poster-item ${raridade} eh-card" data-id="${heroiId}">
        <div class="roleta-poster-img-wrap">
          <img src="${arteHeroi(heroiId)}" alt="${def.nome}" class="roleta-poster-img roleta-card-img" width="150" height="202" decoding="async" style="object-position:${focoCardHeroi(heroiId)}">
        </div>
        <div class="roleta-poster-tier ${raridade}">
          <span class="roleta-tier-badge">${raridade}</span>
          <span class="roleta-poster-nome">${def.curto}</span>
        </div>
      </div>`;
  }

  const posterOficial = POSTERS_OFICIAIS[heroiId];
  const recompensa = (def.custoBase || 10) * 12500000;

  if (posterOficial) {
    return `
      <div class="roleta-poster-item ${raridade}" data-id="${heroiId}">
        <div class="roleta-poster-img-wrap">
          <img src="${posterOficial}" alt="${def.nome}" class="roleta-poster-img">
        </div>
        <div class="roleta-poster-tier ${raridade}">
          <span class="roleta-tier-badge">${raridade}</span>
          <span class="roleta-poster-nome">${def.curto}</span>
        </div>
      </div>`;
  }

  return `
    <div class="roleta-poster-item ${raridade} poster-procedural" data-id="${heroiId}">
      <div class="roleta-poster-img-wrap wanted-paper-theme">
        <div class="mini-wanted-topo">WANTED</div>
        <div class="mini-wanted-moldura">
          <img src="${def.retrato}" alt="${def.nome}" class="mini-wanted-retrato">
        </div>
        <div class="mini-wanted-sub">DEAD OR ALIVE</div>
        <div class="mini-wanted-nome">${def.curto.toUpperCase()}</div>
        <div class="mini-wanted-bounty">฿ ${num(recompensa)} -</div>
      </div>
      <div class="roleta-poster-tier ${raridade}">
        <span class="roleta-tier-badge">${raridade}</span>
        <span class="roleta-poster-nome">${def.curto}</span>
      </div>
    </div>`;
}

export function iniciarRoletaGacha(resultados, aoTerminar) {
  if (!resultados || resultados.length === 0) {
    aoTerminar?.();
    return;
  }

  getAudioContext();

  let modal = document.getElementById('modalRoletaWanted');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'modalRoletaWanted';
    modal.className = 'modal-roleta-wanted';
    document.body.appendChild(modal);
  }

  modal.hidden = false;

  const totalGiros = resultados.length;
  let indiceAtual = 0;
  let pularTudo = false;
  let timerAutoAvancar = null;
  const CHAVE_AUTO = 'opidle_gacha_auto_avancar';
  let autoAvancar = localStorage.getItem(CHAVE_AUTO) === '1';
  let timerFimGiro = null;
  let cancelarMontagem = null;
  let rafId = null;

  function limparTimers() {
    clearTimeout(timerAutoAvancar);
    clearTimeout(timerFimGiro);
    cancelarMontagem?.();
    cancelarMontagem = null;
    cancelAnimationFrame(rafId);
  }

  function montarEstruturaRoleta(indice) {
    modal.innerHTML = `
      <div class="roleta-container">
        <div class="roleta-header">
          <div class="roleta-header-titulo">
            <span class="icone-ancora">⚓</span>
            <b>RECOMPENSAS DA GRAND LINE</b>
            ${totalGiros > 1 ? `<span class="roleta-contador-badge">Carta <b>${indice + 1}</b> de <b>${totalGiros}</b></span>` : ''}
          </div>
          <button class="roleta-btn-pular" id="roletaBtnPular" title="Pular animação e ver todos os resultados">⏩ Pular Animação (Skip)</button>
        </div>

        <div class="roleta-card-horizontal">
          <div class="roleta-indicador">
            <div class="marcador-cima">▼</div>
            <div class="laser-linha"></div>
            <div class="marcador-baixo">▲</div>
          </div>

          <div class="roleta-trilho-viewport" id="roletaViewport">
            <div class="roleta-fita" id="roletaFita"></div>
          </div>
        </div>
      </div>

      <div class="roleta-revelacao-dramatica" id="roletaRevelacao" hidden></div>
      <div class="roleta-flash-bang" id="roletaFlash"></div>
    `;

    document.getElementById('roletaBtnPular')?.addEventListener('click', () => {
      executarPularTudo();
    });
  }

  function executarGiro(indice) {
    if (pularTudo) return;
    limparTimers();

    montarEstruturaRoleta(indice);

    const fita = document.getElementById('roletaFita');
    const viewport = document.getElementById('roletaViewport');
    const revelacao = document.getElementById('roletaRevelacao');
    const flashBang = document.getElementById('roletaFlash');

    const itemVencedor = resultados[indice];

    const INDICE_VENCEDOR = 37;
    const TOTAL_ITENS = 46;

    const gachaIds = Object.keys(TRIPULANTES).filter((id) => TRIPULANTES[id].naGacha && temArteHeroi(id));
    const todosIds = gachaIds.length ? gachaIds : Object.keys(TRIPULANTES);
    const ssrIds = todosIds.filter((id) => TRIPULANTES[id].raridade === 'SSR');
    const srIds = todosIds.filter((id) => TRIPULANTES[id].raridade === 'SR');
    const rIds = todosIds.filter((id) => TRIPULANTES[id].raridade === 'R');

    const itensTrilho = [];

    for (let i = 0; i < TOTAL_ITENS; i++) {
      if (i === INDICE_VENCEDOR) {
        itensTrilho.push({ id: itemVencedor.id, raridade: itemVencedor.raridade, vencedor: true });
      } else if (i === INDICE_VENCEDOR - 1 || i === INDICE_VENCEDOR + 1) {
        const randomSSR = ssrIds[Math.floor(Math.random() * ssrIds.length)];
        itensTrilho.push({ id: randomSSR, raridade: 'SSR' });
      } else {
        const rand = Math.random();
        let sorteado;
        if (rand < 0.22 && ssrIds.length) {
          sorteado = { id: ssrIds[Math.floor(Math.random() * ssrIds.length)], raridade: 'SSR' };
        } else if (rand < 0.58 && srIds.length) {
          sorteado = { id: srIds[Math.floor(Math.random() * srIds.length)], raridade: 'SR' };
        } else {
          sorteado = { id: rIds[Math.floor(Math.random() * rIds.length)], raridade: 'R' };
        }
        itensTrilho.push(sorteado);
      }
    }

    fita.innerHTML = itensTrilho.map((it) => renderizarCartazHtml(it.id, it.raridade)).join('');

    const LARGURA_CARD = 150;
    const GAP_CARD = 14;
    const PITCH = LARGURA_CARD + GAP_CARD;

    let ultimoIndiceTick = -1;
    let animandoGiro = true;

    const duracaoS = totalGiros > 1 ? 2.8 : 4.8;
    const duracaoMs = duracaoS * 1000;

    function revelarItem() {
      if (!animandoGiro || pularTudo) return;
      animandoGiro = false;
      cancelAnimationFrame(rafId);

      tocarRevelacao(itemVencedor.raridade);

      flashBang.className = `roleta-flash-bang ativo flash-${itemVencedor.raridade.toLowerCase()}`;
      setTimeout(() => { flashBang?.classList.remove('ativo'); }, 700);

      const container = modal.querySelector('.roleta-container');
      if (container) {
        container.classList.add(`shake-${itemVencedor.raridade.toLowerCase()}`);
        setTimeout(() => { container?.classList.remove(`shake-${itemVencedor.raridade.toLowerCase()}`); }, 800);
      }

      const def = TRIPULANTES[itemVencedor.id];
      const posterOficial = POSTERS_OFICIAIS[itemVencedor.id];
      const recompensa = (def.custoBase || 10) * 12500000;

      const comArte = temArteHeroi(itemVencedor.id);
      const imgPrincipal = comArte
        ? htmlCardFormando(itemVencedor.id, 'na-roleta')
        : posterOficial
          ? `<img src="${posterOficial}" alt="${def.nome}" class="card-revelado-poster">`
          : `<div class="card-revelado-procedural">
               <div class="mini-wanted-topo">WANTED</div>
               <img src="${def.retrato}" alt="${def.nome}" class="mini-wanted-retrato">
               <div class="mini-wanted-sub">DEAD OR ALIVE</div>
               <div class="mini-wanted-nome">${def.curto.toUpperCase()}</div>
               <div class="mini-wanted-bounty">฿ ${num(recompensa)} -</div>
             </div>`;

      const iv = itemVencedor;
      const badgeNovo = iv.novo
        ? ''
        : `<p class="card-revelado-dup">Duplicata! Você conseguiu <b>+${iv.fragmentos} fragmentos</b>${iv.fragProx != null
            ? ` · <b>${iv.fragTotal}/${iv.fragProx}</b> para ${iv.estrelas + 1}★`
            : ' · estrelas no máximo'}</p>`;

      const labelRar = ROTULO_RARIDADE[itemVencedor.raridade] ?? itemVencedor.raridade;

      const ehUltimo = indice >= totalGiros - 1;
      const textoBotaoAvancar = ehUltimo
        ? (totalGiros > 1 ? `📜 Ver Resumo Completo (${totalGiros}/${totalGiros})` : 'Concluir Invocação')
        : `▶ Próximo Personagem (${indice + 2}/${totalGiros})`;

      revelacao.hidden = false;
      revelacao.innerHTML = `
        ${totalGiros > 1 ? '<button class="roleta-btn-pular revelacao-skip" id="roletaBtnPularRev" title="Pular animação e ver todos os resultados">⏩ Pular Tudo (Skip)</button>' : ''}
        <div class="card-revelado-caixa ${itemVencedor.raridade.toLowerCase()}">
          <div class="card-revelado-midia rv-palco ${itemVencedor.raridade}${comArte ? ' com-card' : ''}">
            <div class="rv-glow-fundo"></div>
            <div class="rv-onda-circular"></div>
            <div class="rv-brasas" aria-hidden="true">
              <i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i>
            </div>
            ${iv.novo ? '<span class="card-revelado-tag-novo">NOVO</span>' : ''}
            ${imgPrincipal}
          </div>
          <div class="card-revelado-info">
            <h2 class="card-revelado-nome rar-${itemVencedor.raridade}" title="${labelRar}">${def.nome}</h2>
            <div class="card-revelado-estrelas">${estrelasHtml(iv.estrelas ?? 1)}</div>
            ${badgeNovo}

            <div class="card-revelado-acoes">
              <button class="btn-fechar-roleta" id="btnAvancarOuConcluir">${textoBotaoAvancar}</button>
              ${totalGiros > 1 ? `<button type="button" class="btn-auto-avancar${autoAvancar ? ' ligado' : ''}" id="btnAutoAvancar" aria-pressed="${autoAvancar}">Auto: ${autoAvancar ? 'Ligado' : 'Desligado'}</button>` : ''}
            </div>
          </div>
        </div>
      `;

      function avancarProximo() {
        limparTimers();
        if (pularTudo) return;

        if (ehUltimo) {
          if (totalGiros > 1) {
            mostrarResumoFinal();
          } else {
            fecharRoleta();
          }
        } else {
          indiceAtual++;
          executarGiro(indiceAtual);
        }
      }

      document.getElementById('btnAvancarOuConcluir')?.addEventListener('click', avancarProximo);
      document.getElementById('roletaBtnPularRev')?.addEventListener('click', executarPularTudo);
      if (comArte) cancelarMontagem = montarCard(revelacao);

      const agendarAuto = () => {
        clearTimeout(timerAutoAvancar);
        if (!autoAvancar || totalGiros <= 1) return;
        const tempoEspera = { SSR: 3600, SR: 2900, R: 2400 }[itemVencedor.raridade] ?? 2900;
        timerAutoAvancar = setTimeout(avancarProximo, tempoEspera);
      };
      document.getElementById('btnAutoAvancar')?.addEventListener('click', (ev) => {
        autoAvancar = !autoAvancar;
        localStorage.setItem(CHAVE_AUTO, autoAvancar ? '1' : '0');
        const b = ev.currentTarget;
        b.classList.toggle('ligado', autoAvancar);
        b.setAttribute('aria-pressed', String(autoAvancar));
        b.textContent = `Auto: ${autoAvancar ? 'Ligado' : 'Desligado'}`;
        agendarAuto();
      });
      agendarAuto();
    }

    requestAnimationFrame(() => {
      const viewportWidth = viewport.getBoundingClientRect().width || 800;

      const margemBorda = 8;
      const maxDeslocamento = (LARGURA_CARD / 2) - margemBorda;

      const u = (Math.random() - 0.5) * 2;
      const sinal = Math.sign(u) || (Math.random() > 0.5 ? 1 : -1);
      const jitter = sinal * Math.pow(Math.abs(u), 0.45) * maxDeslocamento;

      const destinoX = -(INDICE_VENCEDOR * PITCH + (LARGURA_CARD / 2) - (viewportWidth / 2) + jitter);

      fita.style.transition = `transform ${duracaoS}s cubic-bezier(0.12, 0.8, 0.15, 1.0)`;
      fita.style.transform = `translate3d(${destinoX}px, 0, 0)`;

      const centroX = viewport.getBoundingClientRect().left + (viewportWidth / 2);

      function checarTicks() {
        if (!animandoGiro || pularTudo) return;

        const fitaRect = fita.getBoundingClientRect();
        const progressoFita = (centroX - fitaRect.left);
        const indAtual = Math.floor(progressoFita / PITCH);

        if (indAtual >= 0 && indAtual !== ultimoIndiceTick && indAtual <= TOTAL_ITENS) {
          ultimoIndiceTick = indAtual;
          const velocidade = Math.max(0.1, 1 - (indAtual / INDICE_VENCEDOR));
          tocarTick(velocidade * 0.35);
        }

        rafId = requestAnimationFrame(checarTicks);
      }

      rafId = requestAnimationFrame(checarTicks);

      timerFimGiro = setTimeout(() => {
        if (animandoGiro && !pularTudo) {
          revelarItem();
        }
      }, duracaoMs + 180);
    });
  }

  function executarPularTudo() {
    pularTudo = true;
    limparTimers();
    mostrarResumoFinal();
  }

  function mostrarResumoFinal() {
    limparTimers();

    const temSSR = resultados.some((r) => r.raridade === 'SSR');
    const temSR = resultados.some((r) => r.raridade === 'SR');
    tocarRevelacao(temSSR ? 'SSR' : temSR ? 'SR' : 'R');

    const qtdSSR = resultados.filter((r) => r.raridade === 'SSR').length;
    const qtdSR = resultados.filter((r) => r.raridade === 'SR').length;
    const qtdR = resultados.filter((r) => r.raridade === 'R').length;

    modal.innerHTML = `
      <div class="roleta-resumo-completo">
        <div class="resumo-header">
          <div class="resumo-titulo-linha">
            <span class="icone-ancora">🏴‍☠️</span>
            <h2>RESUMO DA INVOCAÇÃO (${totalGiros} CARTAS)</h2>
          </div>
          <div class="resumo-estatisticas">
            ${qtdSSR ? `<span class="stat-badge ssr">★ ${qtdSSR} SSR Lendário${qtdSSR > 1 ? 's' : ''}</span>` : ''}
            ${qtdSR ? `<span class="stat-badge sr">✦ ${qtdSR} SR Épico${qtdSR > 1 ? 's' : ''}</span>` : ''}
            <span class="stat-badge r">● ${qtdR} R Raro${qtdR > 1 ? 's' : ''}</span>
          </div>
        </div>

        <div class="resumo-grade-cartazes">
          ${resultados.map((r, i) => {
            const def = TRIPULANTES[r.id];
            const posterOficial = POSTERS_OFICIAIS[r.id];
            const recompensa = (def.custoBase || 10) * 12500000;
            const extra = r.novo
              ? '<span class="resumo-selo-novo">NOVO!</span>'
              : `<span class="resumo-selo-frag">+${r.fragmentos} Frags</span>`;

            const comArte = temArteHeroi(r.id);
            const imgCard = comArte
              ? `<img src="${arteHeroi(r.id)}" alt="${def.nome}" class="resumo-poster-img" width="136" height="190" decoding="async" style="object-position:${focoCardHeroi(r.id)}"><i class="resumo-holo"></i>`
              : posterOficial
                ? `<img src="${posterOficial}" alt="${def.nome}" class="resumo-poster-img">`
                : `<div class="resumo-card-procedural">
                     <div class="mini-wanted-topo">WANTED</div>
                     <div class="resumo-procedural-frame">
                       <img src="${def.retrato}" alt="${def.nome}">
                     </div>
                     <div class="resumo-procedural-dados">
                       <div class="mini-wanted-sub">DEAD OR ALIVE</div>
                       <div class="mini-wanted-nome">${def.curto.toUpperCase()}</div>
                       <div class="mini-wanted-bounty">฿ ${num(recompensa)} -</div>
                     </div>
                   </div>`;

            return `
              <div class="resumo-cartaz-card ${r.raridade}${comArte ? ' eh-card' : ''}" style="animation-delay:${i * 50}ms">
                <div class="resumo-midia">
                  ${imgCard}
                </div>
                <div class="resumo-card-rodape ${r.raridade}">
                  <span class="resumo-raridade-tag">${r.raridade}</span>
                  ${extra}
                  <span class="resumo-card-nome">${def.curto}</span>
                </div>
              </div>`;
          }).join('')}
        </div>

        <div class="resumo-botoes-rodape">
          <button class="btn-fechar-roleta" id="btnConcluirResumo">⚔️ Concluir Invocação (Içar Velas)</button>
        </div>
      </div>
    `;

    document.getElementById('btnConcluirResumo')?.addEventListener('click', () => {
      fecharRoleta();
    });
  }

  function fecharRoleta() {
    limparTimers();
    modal.hidden = true;
    modal.innerHTML = '';
    aoTerminar?.();
  }

  executarGiro(0);
}
