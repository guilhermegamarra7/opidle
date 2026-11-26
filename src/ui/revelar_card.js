import { TRIPULANTES } from '../dados/tripulacao.js';
import { ARTES_HEROIS, arteHeroi, temArteHeroi } from '../dados/cards_herois.js';

export { ARTES_HEROIS, arteHeroi, temArteHeroi };

const COLS = 5;
const LINS = 7;
const TEMPO_MONTAGEM_MS = 400;

const prefiereMovimentoReduzido = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export function revelarCards(ids) {
  const fila = ids.filter((id) => temArteHeroi(id));
  return new Promise((resolver) => {
    if (!fila.length) return resolver();
    const tela = document.createElement('div');
    tela.className = 'rv-tela';
    document.body.append(tela);
    let i = 0;
    let cancelarMontagem = null;

    const proximo = () => {
      cancelarMontagem?.();
      cancelarMontagem = null;
      if (i >= fila.length) {
        tela.classList.add('rv-saindo');
        setTimeout(() => { tela.remove(); resolver(); }, 320);
        return;
      }
      cancelarMontagem = mostrar(tela, fila[i++]);
    };

    tela.addEventListener('click', () => {
      const card = tela.querySelector('.rv-card');
      if (card && !card.classList.contains('montado')) {
        cancelarMontagem?.();
        cancelarMontagem = null;
        card.classList.add('montado', 'pulou');
      } else {
        proximo();
      }
    });
    proximo();
  });
}

export function htmlCardFormando(id, extraClasse = '') {
  const d = TRIPULANTES[id];
  const rar = d?.raridade ?? 'R';
  const [distMin, distSpan, rotMax] = rar === 'SSR'
    ? [300, 230, 165]
    : rar === 'SR'
      ? [260, 200, 145]
      : [220, 170, 115];

  const pecas = [];
  for (let y = 0; y < LINS; y++) {
    for (let x = 0; x < COLS; x++) {
      const ang = Math.random() * Math.PI * 2;
      const dist = distMin + Math.random() * distSpan;
      const dx = Math.cos(ang) * dist;
      const dy = Math.sin(ang) * dist;
      const rot = (Math.random() - 0.5) * rotMax;
      const atraso = (Math.random() * 0.6 + (x + y) * 0.06).toFixed(2);
      pecas.push(`<i class="rv-peca" style="
        left:${(x * 100) / COLS}%; top:${(y * 100) / LINS}%; width:${100 / COLS}%; height:${100 / LINS}%;
        background-size:${COLS * 100}% ${LINS * 100}%; background-position:${(x * 100) / (COLS - 1)}% ${(y * 100) / (LINS - 1)}%;
        --dx:${dx.toFixed(0)}px; --dy:${dy.toFixed(0)}px; --rot:${rot.toFixed(0)}deg; animation-delay:${atraso}s"></i>`);
    }
  }

  const qtdFaiscas = rar === 'SSR' ? 18 : rar === 'SR' ? 8 : 0;
  const faiscasHtml = qtdFaiscas
    ? `<span class="rv-faiscas">${Array.from({ length: qtdFaiscas }, (_, idx) => {
        const ang = Math.round((idx * 360) / qtdFaiscas + (idx % 2 ? 7 : -5));
        const raio = rar === 'SSR' ? 56 + (idx % 3) * 14 : 46 + (idx % 2) * 12;
        const atraso = ((idx % 4) * 0.07).toFixed(2);
        return `<i style="--a:${ang}deg;--dist:${raio}cqw;--d:${atraso}s"></i>`;
      }).join('')}</span>`
    : '';

  const arteUrl = typeof document !== 'undefined'
    ? new URL(arteHeroi(id), document.baseURI).href
    : arteHeroi(id);

  return `<div class="rv-card ${rar} ${extraClasse}" data-rar="${rar}" style="--arte:url('${arteUrl}')">
      <div class="rv-aura"></div>
      <div class="rv-pecas">${pecas.join('')}</div>
      <div class="rv-inteira"></div>
      <i class="rv-foil"></i>
      <i class="rv-holo"></i>
      <i class="rv-feixe"></i>
      <i class="rv-impacto"></i>
      ${faiscasHtml}
      <div class="rv-rotulo"><span class="rv-rar ${rar}">${rar}</span><b>${d?.nome ?? id}</b></div>
    </div>`;
}

export function montarCard(raiz) {
  const card = raiz?.classList?.contains('rv-card') ? raiz : raiz?.querySelector('.rv-card');
  if (!card) return () => {};
  if (prefiereMovimentoReduzido()) {
    card.classList.add('montado', 'pulou');
    return () => {};
  }
  let ativo = true;
  const timer = setTimeout(() => {
    if (!ativo || !card.isConnected) return;
    card.classList.add('montado');
  }, TEMPO_MONTAGEM_MS);

  const pularAoClicar = () => {
    if (!ativo || card.classList.contains('montado')) return;
    clearTimeout(timer);
    card.classList.add('montado', 'pulou');
  };
  card.addEventListener('click', pularAoClicar, { once: true });

  return () => {
    ativo = false;
    clearTimeout(timer);
    card.removeEventListener('click', pularAoClicar);
  };
}

function mostrar(tela, id) {
  const rar = TRIPULANTES[id]?.raridade ?? 'R';
  tela.innerHTML = `<div class="rv-raios ${rar}"></div>${htmlCardFormando(id)}<p class="rv-dica">Clique para acelerar ou continuar</p>`;
  return montarCard(tela);
}

if (typeof document !== 'undefined') {
  const INCLINACAO = { R: 8, SR: 14, SSR: 18 };
  const TILT_VARS = ['--rx', '--ry', '--mx', '--my', '--holo-x', '--holo-y', '--hue'];
  const alvo = (e) => e.target.closest?.('.rv-card.montado');

  document.addEventListener('pointermove', (e) => {
    if (prefiereMovimentoReduzido()) return;
    const card = alvo(e);
    if (!card) return;
    const r = card.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    const y = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
    const maxDeg = INCLINACAO[card.dataset.rar] ?? 10;

    card.classList.add('tcg-ativo');
    card.style.setProperty('--rx', `${((0.5 - y) * maxDeg).toFixed(2)}deg`);
    card.style.setProperty('--ry', `${((x - 0.5) * maxDeg).toFixed(2)}deg`);
    card.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`);
    card.style.setProperty('--my', `${(y * 100).toFixed(1)}%`);
    card.style.setProperty('--holo-x', `${(100 - x * 100).toFixed(1)}%`);
    card.style.setProperty('--holo-y', `${(100 - y * 100).toFixed(1)}%`);
    card.style.setProperty('--hue', `${((x - 0.5) * 120).toFixed(1)}deg`);
  });

  document.addEventListener('pointerout', (e) => {
    const card = alvo(e);
    if (!card || card.contains(e.relatedTarget)) return;
    card.classList.remove('tcg-ativo');
    TILT_VARS.forEach((v) => card.style.removeProperty(v));
  });
}
