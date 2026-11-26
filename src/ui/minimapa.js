import { mapaDaZona } from '../motor/mapa.js';

const CHAO = '#c9a46a';
const BLOQ = '#3a2412';
const PX = 3;

export function criarMinimapa(canvas) {
  const ctx = canvas.getContext('2d');
  const fundo = document.createElement('canvas');
  let mapaFeito = null;

  function prepararFundo(mapa) {
    fundo.width = mapa.w;
    fundo.height = mapa.h;
    const f = fundo.getContext('2d');
    const img = f.createImageData(mapa.w, mapa.h);
    const cor = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
    const [c, b] = [cor(CHAO), cor(BLOQ)];
    for (let i = 0; i < mapa.w * mapa.h; i++) {
      const p = mapa.bloq[i] ? b : c;
      img.data.set([p[0], p[1], p[2], 255], i * 4);
    }
    f.putImageData(img, 0, 0);
    mapaFeito = mapa;
  }

  function atualizar(estado) {
    const c = estado.campo;
    if (!c || c.zona !== estado.zonaAtual) return;
    const mapa = mapaDaZona(estado.zonaAtual);
    if (mapa !== mapaFeito) prepararFundo(mapa);

    const lider = estado.party.map((id) => c.party[id]).find((p) => p) ?? mapa.entrada;
    const vw = canvas.width / PX;
    const vh = canvas.height / PX;
    const ox = Math.max(0, Math.min(mapa.w - vw, lider.x - vw / 2));
    const oy = Math.max(0, Math.min(mapa.h - vh, lider.y - vh / 2));

    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = BLOQ;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(fundo, -ox * PX, -oy * PX, mapa.w * PX, mapa.h * PX);

    const ponto = (x, y, cor) => {
      ctx.fillStyle = cor;
      ctx.fillRect(Math.round((x - ox) * PX) - 1, Math.round((y - oy) * PX) - 1, PX + 1, PX + 1);
    };
    for (const e of c.inimigos ?? []) ponto(e.x, e.y, '#e0412f');
    for (const id of estado.party) {
      const p = c.party[id];
      if (p) ponto(p.x, p.y, '#5cf07a');
    }
  }

  return { atualizar };
}
