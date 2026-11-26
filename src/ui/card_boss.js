import {
  TOTAL_FRAGMENTOS, totalFragmentos, fragmentosBoss, somarFragmento, fragmentosNoInventario, guardarFragmento,
  ativarFragmento, ativarTodosFragmentos, cardCompleto, chefeDaZona,
  arenaDoChefe, fragmentosPendentesTotal, chefeComPendentes,
} from '../motor/fragmentos.js';
import { GEMAS_ALVIDA } from '../dados/config.js';
import { CRISTAIS } from '../dados/gacha.js';

export {
  TOTAL_FRAGMENTOS, totalFragmentos, fragmentosBoss, somarFragmento, fragmentosNoInventario, guardarFragmento,
  ativarFragmento, ativarTodosFragmentos, cardCompleto, chefeDaZona,
  arenaDoChefe, fragmentosPendentesTotal, chefeComPendentes,
};

export const ICONE_PECA_CARTAZ = 'assets/ui/peca_cartaz.png';

export const CARDS_BOSS = {
  alvida: {
    nome: 'Alvida', art: 'da', titulo: 'Clava de Ferro', crew: 'Piratas da Alvida',
    pb: 'assets/cards/alvida_pb.webp', cor: 'assets/cards/alvida_cor.webp',
  },
  morgan: {
    nome: 'Morgan', art: 'do', titulo: 'Mão de Machado', crew: 'Marinha · 153ª Base',
    pb: 'assets/cards/morgan_pb.webp', cor: 'assets/cards/morgan_cor.webp',
    pilula: true,
  },
  buggy: {
    nome: 'Buggy', art: 'do', titulo: 'O Palhaço', crew: 'Piratas do Buggy',
    pb: 'assets/cards/buggy_pb.webp', cor: 'assets/cards/buggy_cor.webp', pilula: true,
  },
  smoker: {
    nome: 'Tashigi & Smoker', art: 'do', titulo: 'Caçador Branco', crew: 'Marinha · Loguetown',
    pb: 'assets/cards/smoker_pb.webp', cor: 'assets/cards/smoker_cor.webp',
  },
  krieg: {
    nome: 'Krieg', art: 'do', titulo: 'Almirante da Armada Pirata', crew: 'Armada de Krieg',
    pb: 'assets/cards/krieg_pb.webp', cor: 'assets/cards/krieg_cor.webp',
  },
  kuro: {
    nome: 'Kuro', art: 'do', titulo: 'Cem Planos', crew: 'Piratas do Gato Preto',
    pb: 'assets/cards/kuro_pb.webp', cor: 'assets/cards/kuro_cor.webp',
  },
  arlong: {
    nome: 'Arlong', art: 'do', titulo: 'Serra', crew: 'Piratas do Arlong',
    pb: 'assets/cards/arlong_pb.webp', cor: 'assets/cards/arlong_cor.webp',
  },
  ursoVermelho: {
    nome: 'Urso Vermelho', art: 'do', titulo: 'Fera da Geleira', crew: 'Ilha de Samui',
    pb: 'assets/cards/ursoVermelho_pb.webp', cor: 'assets/cards/ursoVermelho_cor.webp', pilula: true,
  },
  giant_spider: {
    nome: 'Aranha Gigante Vermelha', art: 'da', titulo: 'Rainha do Ninho', crew: 'Kumo Island',
    pb: 'assets/cards/giant_spider_pb.webp', cor: 'assets/cards/giant_spider_cor.webp', pilula: true,
  },
  hipporila: {
    nome: 'Hipporila', art: 'do', titulo: 'Rei dos Animais Raros', crew: 'Ilha dos Animais Raros',
    pb: 'assets/cards/hipporila_pb.webp', cor: 'assets/cards/hipporila_cor.webp', pilula: true,
  },
};

const PECAS5 = [
  '0 0, 56 0, 54 18, 59 24, 52 40, 0 43',
  '56 0, 100 0, 100 46, 76 43, 70 47, 52 40, 59 24, 54 18',
  '0 43, 52 40, 49 55, 43 60, 46 73, 0 71',
  '52 40, 70 47, 76 43, 100 46, 100 69, 46 73, 43 60, 49 55',
  '0 71, 46 73, 100 69, 100 100, 0 100',
];
const VOO5 = [[-60, -50, -18], [60, -55, 16], [-70, 10, -12], [70, 5, 14], [0, 70, 6]];
const PECAS4 = [
  '0 0, 52 0, 49 20, 55 26, 50 46, 0 48',
  '52 0, 100 0, 100 50, 72 47, 66 52, 50 46, 55 26, 49 20',
  '0 48, 50 46, 47 66, 53 72, 50 100, 0 100',
  '50 46, 66 52, 72 47, 100 50, 100 100, 50 100, 53 72, 47 66',
];
const VOO4 = [[-60, -50, -18], [60, -55, 16], [-60, 45, -12], [60, 45, 14]];
function gerarPecas(n) {
  const linhas = Math.ceil(n / 2), ys = Array.from({ length: linhas + 1 }, (_, r) => Math.round((r * 100) / linhas));
  const pecas = [];
  for (let r = 0; r < linhas; r++) {
    const y0 = ys[r], y1 = ys[r + 1], ym = Math.round((y0 + y1) / 2);
    if (r === linhas - 1 && n % 2) { pecas.push(`0 ${y0}, 100 ${y0}, 100 ${y1}, 0 ${y1}`); continue; }
    pecas.push(`0 ${y0}, 50 ${y0}, 46 ${ym}, 50 ${y1}, 0 ${y1}`);
    pecas.push(`50 ${y0}, 100 ${y0}, 100 ${y1}, 50 ${y1}, 46 ${ym}`);
  }
  return pecas;
}
const PECAS_N = {};
const pecasDe = (heroi) => {
  const n = totalFragmentos(heroi);
  return n === 4 ? PECAS4 : n === 5 ? PECAS5 : (PECAS_N[n] ??= gerarPecas(n));
};
const vooDe = (heroi) => {
  const n = totalFragmentos(heroi);
  if (n === 4) return VOO4;
  if (n === 5) return VOO5;
  return pecasDe(heroi).map((p, i) => [p.startsWith('0 ') && !p.includes('100 ') ? -60 : p.startsWith('50 ') ? 60 : 0, -50 + (100 * i) / n, (i % 2 ? 14 : -14)]);
};

const vistos = {};

export function prepararAnimacaoCard(heroi, inicio) {
  vistos[heroi] = inicio;
}

export function htmlCardBoss(estado, heroi, { nivel, fases, zi, lib, atual }) {
  const c = CARDS_BOSS[heroi];
  const T = totalFragmentos(heroi), PECAS = pecasDe(heroi), VOO = vooDe(heroi);
  const n = fragmentosBoss(estado, heroi);
  const completo = n >= T;
  const prev = vistos[heroi];
  const inicio = prev !== undefined && prev < n ? prev : n;
  const qtdNovas = Math.max(0, n - inicio);
  const encaixando = qtdNovas > 0;
  const PASSO_S = 0.36;
  const revBase = encaixando ? ((qtdNovas - 1) * PASSO_S + 0.72).toFixed(2) : '0';
  const revelar = completo && (estado?.revelarCard?.[heroi] || (prev !== undefined && prev < T));
  if (revelar && estado.revelarCard) delete estado.revelarCard[heroi];
  vistos[heroi] = n;

  const pecas = PECAS.map((poly, i) => {
    const tem = i < n;
    const nova = tem && i >= inicio;
    const ultima = revelar && i === T - 1;
    const [dx, dy, r] = VOO[i] ?? [-60, -80, -18];
    const vars = nova
      ? `;--atraso:${((i - inicio) * PASSO_S).toFixed(2)}s;--fx:${(dx * 2.1).toFixed(0)}%;--fy:${(dy * 2.2).toFixed(0)}%;--fr:${(r * 2.0).toFixed(0)}deg`
      : '';
    return `<div class="cb-peca${tem ? ' tem' : ''}${nova ? ' nova' : ''}${ultima ? ' ultima' : ''}" style="clip-path:polygon(${poly.replace(/(\d+) (\d+)/g, '$1% $2%')})${vars}">
      <img src="${c.pb}" alt=""></div>`;
  }).join('');
  const contornos = PECAS.map((poly) => `<polygon points="${poly.replace(/, /g, ' ').replace(/(\d+) (\d+)/g, '$1,$2')}"/>`).join('');

  const pendentes = Math.min(fragmentosNoInventario(estado, heroi), Math.max(0, T - n));
  const pode = completo && lib && !atual;
  let botao;
  if (completo) {
    botao = `<button class="cb-btn pronto" data-arena="${zi}" ${pode ? '' : 'disabled'}>${atual ? 'LUTANDO' : lib ? `DESAFIAR ${c.nome.toUpperCase()} ➔` : `🔒 Nv ${nivel}`}</button>`;
  } else if (pendentes > 0) {
    const vaiCompletar = n + pendentes >= T;
    const label = vaiCompletar
      ? `<img class="ico-peca" src="${ICONE_PECA_CARTAZ}" alt=""> ENCAIXAR ${pendentes} PEÇA${pendentes > 1 ? 'S' : ''} E REVELAR!`
      : `<img class="ico-peca" src="${ICONE_PECA_CARTAZ}" alt=""> ENCAIXAR ${pendentes} PEÇA${pendentes > 1 ? 'S' : ''} (${n} ➔ ${n + pendentes}/${T})`;
    botao = `<button class="cb-btn encaixar${vaiCompletar ? ' revela' : ''}" data-encaixar-boss="${heroi}">${label}</button>`;
  } else {
    botao = '<button class="cb-btn" disabled>JUNTE AS PEÇAS PARA DESAFIAR</button>';
  }

  const contaHtml = completo
    ? `Cartaz completo · <b>${T}/${T}</b> <span class="cb-perm">✓ Liberado</span>`
    : `Peças ${c.art} ${c.nome}: <b>${n}/${T}</b>`;

  const vencido = Boolean(estado?.chefesVencidos?.[heroi]);
  const gemasChefe = heroi === 'alvida' ? GEMAS_ALVIDA : CRISTAIS.primeiraVitoriaChefe;
  const gemaHtml = vencido
    ? '<p class="cb-gema feita">✓ Gema da 1ª vitória resgatada</p>'
    : `<p class="cb-gema"><img src="assets/ui/gema.png" alt=""> 1ª vitória: <b>+${gemasChefe} ${gemasChefe > 1 ? 'gemas' : 'gema'}</b>${heroi === 'alvida' ? ' · libera as 10 primeiras invocações' : ''}</p>`;

  const segs = Array.from({ length: T }, (_, i) => {
    const tem = i < n;
    const nova = tem && i >= inicio;
    const st = nova ? ` style="--atraso:${((i - inicio) * PASSO_S + 0.55).toFixed(2)}s"` : '';
    return `<i class="${tem ? 'ok' : ''}${nova ? ' nova' : ''}"${st}></i>`;
  }).join('');

  return `
    <aside class="cb-boss${completo ? ' completo' : ''}${revelar ? ' revelar' : ''}${encaixando ? ' encaixando' : ''}"${revelar || encaixando ? ` style="--rev-base:${revBase}s"` : ''}${revelar ? ` data-destaque-boss="${heroi}" data-rev-base-ms="${Math.round(Number(revBase) * 1000)}"` : ''}>
      <header class="cb-cab"><span class="cb-cav">☠</span><div><small>BOSS DA ILHA</small><h4>${c.nome.toUpperCase()} <em>${c.titulo.toUpperCase()}</em></h4></div><span class="cb-nv">Nv ${nivel}</span></header>
      <div class="cb-card">
        <img class="cb-cor" src="${c.cor}" alt="${c.nome}">
        <div class="cb-pecas">${pecas}</div>
        <svg class="cb-linhas" viewBox="0 0 100 100" preserveAspectRatio="none">${contornos}</svg>
        <span class="cb-flash"></span>
        <span class="cb-feixe"></span>
        ${revelar ? `<span class="cb-faiscas">${Array.from({ length: 14 }, (_, k) => `<i style="--a:${Math.round(k * 360 / 14 + (k % 2) * 9)}deg;--d:${(k % 3) * 0.05}s"></i>`).join('')}</span>` : ''}
        <span class="cb-selo">${completo ? '☠' : `${n}/${T}`}</span>
        <div class="cb-placa${c.pilula ? ' com-pilula' : ''}"><small>BOSS</small><b>${c.nome}</b><span>${c.crew}</span></div>
      </div>
      <p class="cb-conta">${contaHtml}</p>
      ${gemaHtml}
      <div class="cb-segs" style="grid-template-columns:repeat(${T}, 1fr)">${segs}</div>
      ${botao}
    </aside>`;
}

export function htmlMiniFragmento(heroi, i) {
  const c = CARDS_BOSS[heroi];
  const poly = pecasDe(heroi)[i].replace(/(\d+) (\d+)/g, '$1% $2%');
  return `<span class="lc-frag-mini" style="--clip:polygon(${poly})"><img src="${c.pb}" alt=""></span>`;
}

let cancelarDestaqueAtivo = null;

export function cancelarDestaqueCard() {
  if (cancelarDestaqueAtivo) {
    cancelarDestaqueAtivo();
    cancelarDestaqueAtivo = null;
  }
}

export function dispararDestaqueSeHouver(raiz = document) {
  const bossEl = raiz?.querySelector?.('.cb-boss.revelar[data-destaque-boss]');
  if (!bossEl) return;

  const heroi = bossEl.dataset.destaqueBoss;
  const revBaseMs = Math.max(0, Number(bossEl.dataset.revBaseMs) || 0);
  bossEl.removeAttribute('data-destaque-boss');
  bossEl.removeAttribute('data-rev-base-ms');

  const c = CARDS_BOSS[heroi];
  if (!c) return;
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

  cancelarDestaqueCard();
  bossEl.classList.add('em-palco-centro');

  let tInicio = 0;
  let cancelado = false;

  const limparEspera = () => {
    cancelado = true;
    clearTimeout(tInicio);
    bossEl.classList.remove('em-palco-centro');
  };
  cancelarDestaqueAtivo = limparEspera;

  tInicio = setTimeout(() => {
    if (cancelado) return;
    const cardEl = bossEl.querySelector('.cb-card');
    if (!cardEl || !cardEl.isConnected) {
      limparEspera();
      cancelarDestaqueAtivo = null;
      return;
    }
    const r = cardEl.getBoundingClientRect();
    if (r.width < 10 || r.height < 10) {
      limparEspera();
      cancelarDestaqueAtivo = null;
      return;
    }

    const jr = bossEl.closest('.lc-janela, .fc-janela')?.getBoundingClientRect()
      ?? { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight };
    const escala = Math.max(1.22, Math.min(1.7, Math.min(window.innerHeight * 0.56, 420) / r.height));
    const alvoCx = jr.left + jr.width / 2;
    const alvoCy = jr.top + jr.height / 2 - 14;
    const dx = alvoCx - (r.left + r.width / 2);
    const dy = alvoCy - (r.top + r.height / 2);
    const legendaTop = Math.min(window.innerHeight - 62, Math.max(jr.top + 84, alvoCy + (r.height * escala) / 2 + 18));

    const clone = cardEl.cloneNode(true);
    clone.classList.remove('em-destaque', 'tcg-ativo');
    ['--rx', '--ry', '--mx', '--my', '--hx', '--hy', '--dist', '--holo-x', '--holo-y'].forEach((v) => clone.style.removeProperty(v));
    clone.querySelectorAll('.cb-peca').forEach((p) => {
      p.classList.remove('nova', 'ultima');
      const cp = p.style.clipPath;
      p.removeAttribute('style');
      if (cp) p.style.clipPath = cp;
    });

    const overlay = document.createElement('div');
    overlay.className = 'cb-destaque';
    overlay.innerHTML = `
      <div class="cb-destaque-fundo"></div>
      <div class="cb-destaque-voo">
        <div class="cb-destaque-raios"></div>
      </div>
      <div class="cb-destaque-legenda">
        <small>☠ CARTAZ COMPLETO!</small>
        <b>${c.nome} foi liberad${c.art === 'da' ? 'a' : 'o'} permanentemente</b>
      </div>
    `;
    const voo = overlay.querySelector('.cb-destaque-voo');
    voo.style.left = `${r.left}px`;
    voo.style.top = `${r.top}px`;
    voo.style.width = `${r.width}px`;
    voo.style.height = `${r.height}px`;
    voo.style.setProperty('--dx', `${dx}px`);
    voo.style.setProperty('--dy', `${dy}px`);
    voo.style.setProperty('--escala', `${escala}`);
    voo.appendChild(clone);

    const legenda = overlay.querySelector('.cb-destaque-legenda');
    legenda.style.left = `${alvoCx}px`;
    legenda.style.top = `${legendaTop}px`;

    cardEl.classList.add('em-destaque');
    bossEl.classList.remove('revelar', 'encaixando');
    document.body.appendChild(overlay);

    let tRev = 0;
    let tVolta = 0;
    let tFim = 0;
    let tPousou = 0;
    let voltando = false;
    let encerrado = false;
    const inicioCentro = performance.now();

    const aoEsc = (e) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      e.stopPropagation();
      if (performance.now() - inicioCentro >= 900) voltar();
    };

    const encerrar = () => {
      if (encerrado) return;
      encerrado = true;
      cancelado = true;
      clearTimeout(tRev);
      clearTimeout(tVolta);
      clearTimeout(tFim);
      clearTimeout(tPousou);
      document.removeEventListener('keydown', aoEsc, true);
      cardEl.classList.remove('em-destaque');
      bossEl.classList.remove('em-palco-centro', 'pousou');
      overlay.remove();
      if (cancelarDestaqueAtivo === encerrar) cancelarDestaqueAtivo = null;
    };

    const voltar = () => {
      if (voltando || encerrado) return;
      voltando = true;
      clearTimeout(tRev);
      clearTimeout(tVolta);

      clone.classList.remove('tcg-ativo');
      ['--rx', '--ry', '--mx', '--my', '--hx', '--hy', '--dist', '--holo-x', '--holo-y'].forEach((v) => clone.style.removeProperty(v));

      if (cardEl.isConnected) {
        const nr = cardEl.getBoundingClientRect();
        if (nr.width >= 10 && nr.height >= 10) {
          voo.style.left = `${nr.left}px`;
          voo.style.top = `${nr.top}px`;
          voo.style.width = `${nr.width}px`;
          voo.style.height = `${nr.height}px`;
          voo.style.setProperty('--dx', `${alvoCx - (nr.left + nr.width / 2)}px`);
          voo.style.setProperty('--dy', `${alvoCy - (nr.top + nr.height / 2)}px`);
          void voo.offsetWidth;
        }
      }

      overlay.classList.remove('no-centro');
      overlay.classList.add('voltando');

      tFim = setTimeout(() => {
        if (encerrado) return;
        document.removeEventListener('keydown', aoEsc, true);
        cardEl.classList.remove('em-destaque');
        bossEl.classList.remove('em-palco-centro');
        overlay.remove();
        encerrado = true;
        if (cancelarDestaqueAtivo === encerrar) cancelarDestaqueAtivo = null;
        if (bossEl.isConnected) {
          bossEl.classList.add('pousou');
          tPousou = setTimeout(() => bossEl.classList.remove('pousou'), 1900);
        }
      }, 600);
    };

    cancelarDestaqueAtivo = encerrar;
    document.addEventListener('keydown', aoEsc, true);
    overlay.addEventListener('click', () => { if (!voltando) voltar(); });

    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (!encerrado) overlay.classList.add('no-centro');
    }));

    tRev = setTimeout(() => {
      if (!encerrado) overlay.classList.add('revelando');
    }, 420);

    tVolta = setTimeout(voltar, 2650);
  }, revBaseMs + 100);
}

if (typeof document !== 'undefined') {
  const alvo = (e) => e.target.closest?.('.cb-boss.completo .cb-card, .cb-destaque.revelando:not(.voltando) .cb-card');
  document.addEventListener('pointermove', (e) => {
    const el = alvo(e);
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    const y = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
    el.classList.add('tcg-ativo');
    el.style.setProperty('--rx', `${((0.5 - y) * 16).toFixed(2)}deg`);
    el.style.setProperty('--ry', `${((x - 0.5) * 16).toFixed(2)}deg`);
    el.style.setProperty('--holo-x', `${(100 - x * 100).toFixed(1)}%`);
    el.style.setProperty('--holo-y', `${(100 - y * 100).toFixed(1)}%`);
    el.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`);
    el.style.setProperty('--my', `${(y * 100).toFixed(1)}%`);
    el.style.setProperty('--hx', `${(50 + (x - 0.5) * 60).toFixed(1)}%`);
    el.style.setProperty('--hy', `${(50 + (y - 0.5) * 60).toFixed(1)}%`);
    el.style.setProperty('--dist', Math.min(1, Math.hypot(x - 0.5, y - 0.5) * 2).toFixed(3));
  });
  document.addEventListener('pointerout', (e) => {
    const el = alvo(e);
    if (!el || el.contains(e.relatedTarget)) return;
    el.classList.remove('tcg-ativo');
    ['--rx', '--ry', '--mx', '--my', '--hx', '--hy', '--dist', '--holo-x', '--holo-y'].forEach((v) => el.style.removeProperty(v));
  });
}
