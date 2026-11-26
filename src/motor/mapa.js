import { ZONAS, DEPOT } from '../dados/mundo.js';
import { MAPAS_REAIS } from '../dados/mapas/index.js';
import { aleatorio } from './rng.js';
import { mapaLobby } from './lobby.js';

export const LARGURA = 26;
export const ALTURA = 20;
export const MAX_TILES = 210 * 210;

const cache = new Map();

let passeantesAtuais = [];
let assinaturaPasseantes = '';
export function definirPasseantes(herois = []) {
  const assinatura = herois.map((h) => h.outfit).join(',');
  if (assinatura === assinaturaPasseantes) return false;
  passeantesAtuais = herois;
  assinaturaPasseantes = assinatura;
  return true;
}

export function mapaDaZona(zi) {
  if (zi === -1) {
    if (!cache.has(-1) || cache.get(-1).assinatura !== assinaturaPasseantes) {
      const lobby = mapaLobby(DEPOT.npcs ?? []);
      lobby.livres = tilesLivres(lobby);
      lobby.passeantes = passeantesAtuais;
      lobby.assinatura = assinaturaPasseantes;
      cache.set(-1, lobby);
    }
    return cache.get(-1);
  }
  if (!cache.has(zi)) {
    const def = ZONAS[zi] ?? ZONAS[0];
    const mapa = def.area
      ? mapaReal(def.area, def.npcs ?? [])
      : gerarMapa(def.mapa, zi, def.npcs ?? [], def.bioma ?? 'costeiro');
    mapa.livres = tilesLivres(mapa);
    cache.set(zi, mapa);
  }
  return cache.get(zi);
}

function mapaReal(id, npcs) {
  const d = MAPAS_REAIS[id];
  const bloq = Uint8Array.from(d.bloq, (c) => (c === '1' ? 1 : 0));
  for (const npc of npcs) bloq[npc.y * d.w + npc.x] = 1;
  const alcancado = new Uint8Array(d.w * d.h);
  const pilha = [d.entrada[1] * d.w + d.entrada[0]];
  alcancado[pilha[0]] = 1;
  while (pilha.length) {
    const i = pilha.pop();
    const x = i % d.w;
    for (const j of [x > 0 ? i - 1 : -1, x < d.w - 1 ? i + 1 : -1, i - d.w, i + d.w]) {
      if (j >= 0 && j < bloq.length && !bloq[j] && !alcancado[j]) { alcancado[j] = 1; pilha.push(j); }
    }
  }
  for (let i = 0; i < bloq.length; i++) if (!alcancado[i]) bloq[i] = 1;
  const decos = d.decos.map(([x, y, obj]) => ({ x, y, obj }));
  return {
    w: d.w, h: d.h, real: id, teto: d.teto, objs: d.objs,
    chao: null, bloq, decos, entrada: { x: d.entrada[0], y: d.entrada[1] }, npcs, estacoes: [],
  };
}

function tilesLivres(mapa) {
  const livres = [];
  for (let y = 1; y < mapa.h - 1; y++) {
    for (let x = 1; x < mapa.w - 1; x++) if (!mapa.bloq[y * mapa.w + x]) livres.push(y * mapa.w + x);
  }
  return livres;
}

export function cheb(ax, ay, bx, by) {
  return Math.max(Math.abs(ax - bx), Math.abs(ay - by));
}

function sortearPeso(r, pares) {
  const total = pares.reduce((s, p) => s + p[1], 0);
  let x = aleatorio(r) * total;
  for (const [valor, peso] of pares) {
    x -= peso;
    if (x < 0) return valor;
  }
  return pares[pares.length - 1][0];
}

function sortear(r, lista) {
  return lista[Math.floor(aleatorio(r) * lista.length)];
}

function foraDaIlha(x, y, w, h, zi, r) {
  if (x <= 1 || y <= 1 || x >= w - 2 || y >= h - 2) return true;

  const cx = (w - 1) / 2;
  const cy = (h - 1) / 2;
  const nx = (x - cx) / ((w - 2) / 2);
  const ny = (y - cy) / ((h - 2) / 2);
  const dist = Math.hypot(nx, ny);
  const ang = Math.atan2(ny, nx);

  const s1 = Math.sin(ang * 3 + zi * 1.5);
  const s2 = Math.cos(ang * 4 - zi * 2.1);
  const s3 = Math.sin(ang * 6 + zi * 0.7);
  const limite = 0.83 + s1 * 0.09 + s2 * 0.07 + s3 * 0.04;

  return dist >= limite;
}

function gerarMapa(def, zi, npcs, bioma = 'costeiro') {
  const w = LARGURA;
  const h = ALTURA;
  const r = { rng: 0x9e3779b9 ^ ((zi + 1) * 7919) };
  const chao = new Array(w * h);
  const bloq = new Uint8Array(w * h);
  const decos = [];
  const entrada = { x: 5, y: Math.floor(h / 2) };

  const chaoPadrao = def.chao[0][0];
  const clusters = [];
  const qtdClusters = 3 + Math.floor(aleatorio(r) * 3);
  for (let c = 0; c < qtdClusters; c++) {
    const tilePar = def.chao[Math.min(def.chao.length - 1, 1 + (c % (def.chao.length - 1)))];
    clusters.push({
      x: 5 + aleatorio(r) * (w - 10),
      y: 4 + aleatorio(r) * (h - 8),
      raio: 2.5 + aleatorio(r) * 3.5,
      tile: tilePar ? tilePar[0] : chaoPadrao,
    });
  }

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let escolhido = chaoPadrao;
      for (const cl of clusters) {
        if (Math.hypot(x - cl.x, y - cl.y) <= cl.raio) {
          escolhido = cl.tile;
          break;
        }
      }
      if (aleatorio(r) < 0.15) escolhido = sortearPeso(r, def.chao);
      chao[y * w + x] = escolhido;
    }
  }

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (foraDaIlha(x, y, w, h, zi, r)) {
        bloq[y * w + x] = 1;
        if ((x + y) % 2 === 0 || aleatorio(r) < 0.45) {
          decos.push({ x, y, item: sortear(r, def.borda) });
        }
      }
    }
  }

  for (const npc of npcs) bloq[npc.y * w + npc.x] = 1;

  const perto = (x, y, raio) => cheb(x, y, entrada.x, entrada.y) <= raio;
  const vizinhoBloqueado = (x, y) => {
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if ((dx || dy) && bloq[(y + dy) * w + x + dx] && !foraDaIlha(x + dx, y + dy, w, h, zi, r)) {
          return true;
        }
      }
    }
    return false;
  };

  for (let y = 2; y < h - 2; y++) {
    for (let x = 2; x < w - 2; x++) {
      if (bloq[y * w + x] || perto(x, y, 3)) continue;

      if (aleatorio(r) < def.obstaculos.densidade && !vizinhoBloqueado(x, y)) {
        const itemPrincipal = sortear(r, def.obstaculos.itens);
        bloq[y * w + x] = 1;
        decos.push({ x, y, item: itemPrincipal });

        if ([1739, 1740, 1747, 1770].includes(itemPrincipal) && aleatorio(r) < 0.6) {
          const adjX = x + (aleatorio(r) < 0.5 ? 1 : -1);
          if (adjX > 1 && adjX < w - 2 && !bloq[y * w + adjX] && !perto(adjX, y, 3)) {
            bloq[y * w + adjX] = 1;
            decos.push({ x: adjX, y, item: sortear(r, [1770, 1739, 1747]) });
          }
        }
      } else if (!bloq[y * w + x] && aleatorio(r) < def.enfeites.densidade) {
        decos.push({ x, y, item: sortear(r, def.enfeites.itens) });
      }
    }
  }

  const alcancado = new Uint8Array(w * h);
  const fila = [entrada.y * w + entrada.x];
  alcancado[fila[0]] = 1;
  while (fila.length) {
    const i = fila.pop();
    for (const v of [i - w, i + 1, i + w, i - 1]) {
      if (v >= 0 && v < w * h && !alcancado[v] && !bloq[v]) {
        alcancado[v] = 1;
        fila.push(v);
      }
    }
  }
  for (let i = 0; i < w * h; i++) {
    if (!alcancado[i]) bloq[i] = 1;
  }

  decos.sort((a, b) => a.y - b.y || a.x - b.x);
  return { w, h, chao, bloq, decos, entrada, npcs, estacoes: [] };
}

const MAX = MAX_TILES;
const marca = new Uint32Array(MAX);
const pai = new Int32Array(MAX);
const fila = new Int32Array(MAX);
let geracao = 0;

export function primeiroPasso(mapa, x0, y0, chegou, livre, destino = false) {
  if (chegou(x0, y0)) return null;
  const w = mapa.w;
  geracao++;
  const inicio = y0 * w + x0;
  let ini = 0;
  let fim = 0;
  fila[fim++] = inicio;
  marca[inicio] = geracao;
  pai[inicio] = -1;
  while (ini < fim) {
    const i = fila[ini++];
    const x = i % w;
    const y = (i - x) / w;
    for (let k = 0; k < 4; k++) {
      const nx = x + (k === 1 ? 1 : k === 3 ? -1 : 0);
      const ny = y + (k === 0 ? -1 : k === 2 ? 1 : 0);
      const j = ny * w + nx;
      if (nx < 0 || ny < 0 || nx >= w || ny >= mapa.h || marca[j] === geracao || mapa.bloq[j] || !livre(nx, ny)) continue;
      marca[j] = geracao;
      pai[j] = i;
      if (chegou(nx, ny)) {
        if (destino) return { x: nx, y: ny };
        let passo = j;
        while (pai[passo] !== inicio) passo = pai[passo];
        return { x: passo % w, y: Math.floor(passo / w) };
      }
      fila[fim++] = j;
    }
  }
  return null;
}
