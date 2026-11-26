import LOBBY from '../dados/mapas/lobby_black_market.js';

export const ANDAR_PRINCIPAL = 5;

export function mapaLobby(npcs = []) {
  const { w, h } = LOBBY;
  const andares = {};
  const decos = [];
  for (const z of LOBBY.ordem) {
    const a = LOBBY.andares[z];
    const bloq = Uint8Array.from(a.bloq, (ch) => (ch === '1' ? 1 : 0));
    const tem = Uint8Array.from(a.tem, (ch) => (ch === '1' ? 1 : 0));
    andares[z] = { bloq, tem };
    for (const [x, y, obj] of a.decos) decos.push({ x, y, z, obj });
  }
  for (const npc of npcs) andares[npc.z ?? ANDAR_PRINCIPAL].bloq[npc.y * w + npc.x] = 1;
  const escadas = new Map();
  for (const e of LOBBY.escadas) {
    const [x, y, z] = e.de;
    const [px, py, pz] = e.para;
    escadas.set(`${z}:${y * w + x}`, { x: px, y: py, z: pz });
  }
  return {
    w, h, lobby: 'black_market', ordem: LOBBY.ordem, andares, escadas,
    bloq: andares[ANDAR_PRINCIPAL].bloq,
    objs: LOBBY.objs, decos, real: null, teto: false, chao: null,
    entrada: { x: LOBBY.entrada[0], y: LOBBY.entrada[1] }, npcs, estacoes: [],
  };
}

export function andarDe(p) {
  return p?.z ?? ANDAR_PRINCIPAL;
}

export function livreNoAndar(mapa, x, y, z) {
  const a = mapa.andares[z];
  return Boolean(a) && x >= 0 && y >= 0 && x < mapa.w && y < mapa.h && !a.bloq[y * mapa.w + x];
}

export function escadaEm(mapa, x, y, z) {
  return mapa.escadas.get(`${z}:${y * mapa.w + x}`) ?? null;
}

export function livresLobby(mapa) {
  const lista = [];
  for (const z of mapa.ordem) {
    const b = mapa.andares[z].bloq;
    for (let i = 0; i < b.length; i++) if (!b[i]) lista.push({ x: i % mapa.w, y: Math.floor(i / mapa.w), z });
  }
  return lista;
}

export function caminhoLobby(mapa, de, para, limite = 6000) {
  const { w } = mapa;
  const chave = (x, y, z) => `${z}:${y * w + x}`;
  const alvo = chave(para.x, para.y, para.z);
  const veio = new Map([[chave(de.x, de.y, de.z), null]]);
  const fila = [{ x: de.x, y: de.y, z: de.z, escada: false }];
  for (let k = 0; k < fila.length && k < limite; k++) {
    const n = fila[k];
    const kn = chave(n.x, n.y, n.z);
    if (kn === alvo) {
      const passos = [];
      for (let p = n; p && veio.get(chave(p.x, p.y, p.z)); p = veio.get(chave(p.x, p.y, p.z)).de) passos.unshift(p);
      return passos;
    }
    const viz = [];
    const sobe = escadaEm(mapa, n.x, n.y, n.z);
    if (sobe && k > 0) viz.push({ ...sobe, escada: true });
    else for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
      if (livreNoAndar(mapa, n.x + dx, n.y + dy, n.z)) viz.push({ x: n.x + dx, y: n.y + dy, z: n.z, escada: false });
    }
    for (const v of viz) {
      const kv = chave(v.x, v.y, v.z);
      if (veio.has(kv)) continue;
      veio.set(kv, { de: n });
      fila.push(v);
    }
  }
  return null;
}

export function andaresVisiveis(mapa, x, y, z) {
  const coberto = mapa.ordem.some((zz) => zz < z && mapa.andares[zz].tem[(y - (z - zz)) * mapa.w + x - (z - zz)]);
  return mapa.ordem.filter((zz) => zz >= z || !coberto);
}
