import { ZONAS, INIMIGOS, nivelLibera } from '../dados/mundo.js';

const DURACAO = 5200;
const fila = [];
let tocando = false;
let atlas = null;
fetch('assets/atlas.json').then((r) => r.json()).then((a) => { atlas = a; }).catch(() => {});

function retrato(id) {
  const o = INIMIGOS[id]?.outfits?.[0];
  const def = atlas?.outfits?.[o];
  if (!def) return '<span class="hd-retrato"></span>';
  const tam = 120;
  const k = Math.min(tam / def.w, tam / def.h) * (def.w > 64 ? 1.3 : 1.6);
  const [ax, ay] = def.ancora ?? [def.w / 2, def.h / 2];
  return `<span class="hd-retrato"><i style="width:${def.w}px;height:${def.h}px;background-image:url('assets/outfits/${o}.png');background-position:0 -${def.h * 2}px;transform:translate(${(tam / 2 - ax * k).toFixed(1)}px,${(tam / 2 - ay * k).toFixed(1)}px) scale(${k.toFixed(3)})"></i></span>`;
}

function tocar() {
  if (tocando) return;
  if (document.querySelector('.lvup')) { setTimeout(tocar, 400); return; }
  const zi = fila.shift();
  if (zi === undefined) return;
  const z = ZONAS[zi];
  if (!z) { tocar(); return; }
  tocando = true;
  const mobs = [...new Set((z.inimigos || []).map(([id]) => id))];
  const ilhaNova = ZONAS.findIndex((x) => x.ilha === z.ilha) === zi;
  const el = document.createElement('div');
  el.className = 'hd';
  el.innerHTML = `
    <div class="hd-escuro"></div>
    <div class="hd-raios"></div>
    <div class="hd-flash"></div>
    ${Array.from({ length: 18 }, (_, i) => `<i class="hd-faisca" style="--a:${(i * 360) / 18}deg;--d:${0.9 + (i % 4) * 0.08}s"></i>`).join('')}
    <section class="hd-card">
      <span class="hd-corrente esq"></span><span class="hd-corrente dir"></span>
      <span class="hd-cadeado">🔒</span>
      <header>${ilhaNova ? 'Nova ilha à vista!' : 'Nova hunt desbloqueada'}</header>
      <div class="hd-arte">${retrato(mobs[0])}</div>
      <b class="hd-nome">${z.nome}</b>
      <small class="hd-ilha">${z.ilha ?? ''} · Nv ${nivelLibera(z)}+</small>
      <div class="hd-mobs">${mobs.slice(0, 3).map((id) => `<span>${INIMIGOS[id]?.nome ?? id}</span>`).join('')}</div>
      <footer>${ilhaNova ? '🗺️ Abra a Carta Náutica para zarpar' : '⚓ Disponível na Carta Náutica'}</footer>
    </section>`;
  document.body.append(el);
  const sair = () => {
    if (!el.isConnected) return;
    el.classList.add('saindo');
    setTimeout(() => { el.remove(); tocando = false; tocar(); }, 450);
  };
  el.addEventListener('click', sair);
  setTimeout(sair, DURACAO);
}

export function mostrarHuntDesbloqueada(zi) {
  if (ZONAS[zi]?.instancia || ZONAS[zi]?.evento || ZONAS[zi]?.arenaDe) return;
  fila.push(zi);
  setTimeout(tocar, 600);
}
