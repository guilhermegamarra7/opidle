import { ZONAS } from '../dados/mundo.js';

export const CHANCE_FRAGMENTO = 0.01;
export const TOTAL_FRAGMENTOS = 5;
export const FRAGMENTOS_CHEFE = { morgan: 4, krieg: 4, kuro: 6, arlong: 6, ursoVermelho: 3, giant_spider: 4, hipporila: 7 };
export const totalFragmentos = (heroi) => FRAGMENTOS_CHEFE[heroi] ?? TOTAL_FRAGMENTOS;

export function fragmentosBoss(estado, heroi) {
  return Math.min(totalFragmentos(heroi), estado?.pecasBoss?.[heroi] ?? 0);
}
export function somarFragmento(estado, heroi, qtd = 1) {
  estado.pecasBoss ??= {};
  estado.pecasBoss[heroi] = Math.max(0, Math.min(totalFragmentos(heroi), (estado.pecasBoss[heroi] ?? 0) + qtd));
}

export function fragmentosNoInventario(estado, heroi) {
  return estado?.fragmentosInv?.[heroi] ?? 0;
}
export function cabeFragmento(estado, heroi) {
  return fragmentosBoss(estado, heroi) + fragmentosNoInventario(estado, heroi) < totalFragmentos(heroi);
}
export const cardCompleto = (estado, heroi) => fragmentosBoss(estado, heroi) >= totalFragmentos(heroi);

export function guardarFragmento(estado, heroi) {
  if (!cabeFragmento(estado, heroi)) return false;
  estado.fragmentosInv ??= {};
  estado.fragmentosInv[heroi] = fragmentosNoInventario(estado, heroi) + 1;
  return true;
}
export function ativarFragmento(estado, heroi) {
  const T = totalFragmentos(heroi);
  const idx = fragmentosBoss(estado, heroi);
  const pend = fragmentosNoInventario(estado, heroi);
  if (pend <= 0 || idx >= T) return -1;
  estado.fragmentosInv[heroi] = pend - 1;
  somarFragmento(estado, heroi, 1);
  if (idx === T - 1) (estado.revelarCard ??= {})[heroi] = true;
  return idx;
}
export function ativarTodosFragmentos(estado, heroi, marcarRevelar = false) {
  const T = totalFragmentos(heroi);
  const inicio = fragmentosBoss(estado, heroi);
  const pend = fragmentosNoInventario(estado, heroi);
  const qtd = Math.min(pend, T - inicio);
  if (qtd <= 0) return null;
  estado.fragmentosInv ??= {};
  estado.fragmentosInv[heroi] = Math.max(0, pend - qtd);
  somarFragmento(estado, heroi, qtd);
  const fim = fragmentosBoss(estado, heroi);
  const completou = fim >= T;
  if (completou && marcarRevelar) (estado.revelarCard ??= {})[heroi] = true;
  return { heroi, inicio, fim, qtd, total: T, completou };
}

const cacheChefe = new Map();
export function chefeDaZona(zi) {
  if (cacheChefe.has(zi)) return cacheChefe.get(zi);
  const z = ZONAS[zi];
  const arena = z && !z.instancia && !z.evento ? ZONAS.find((a) => a.arenaDe && a.ilha === z.ilha) : null;
  const heroi = arena?.heroiChefe ?? null;
  cacheChefe.set(zi, heroi);
  return heroi;
}

const cacheArena = new Map();
export function arenaDoChefe(heroi) {
  if (cacheArena.has(heroi)) return cacheArena.get(heroi);
  const zi = ZONAS.findIndex((z) => z.arenaDe && z.heroiChefe === heroi);
  cacheArena.set(heroi, zi);
  return zi;
}

function chefesArenaUnicos() {
  const ids = new Set();
  for (const z of ZONAS) if (z.arenaDe && z.heroiChefe) ids.add(z.heroiChefe);
  return [...ids];
}

export function fragmentosPendentesTotal(estado) {
  let soma = 0;
  for (const h of chefesArenaUnicos()) {
    const falta = Math.max(0, totalFragmentos(h) - fragmentosBoss(estado, h));
    soma += Math.min(fragmentosNoInventario(estado, h), falta);
  }
  return soma;
}

export function chefeComPendentes(estado, heroiPreferido = null) {
  const lista = [];
  for (const h of chefesArenaUnicos()) {
    if (cardCompleto(estado, h)) continue;
    const total = totalFragmentos(h);
    const encaixados = fragmentosBoss(estado, h);
    const pendentes = Math.min(fragmentosNoInventario(estado, h), Math.max(0, total - encaixados));
    if (pendentes > 0) lista.push({ heroi: h, pendentes, encaixados, total, vaiCompletar: encaixados + pendentes >= total });
  }
  if (!lista.length) return null;
  return lista.find((x) => x.heroi === heroiPreferido) ?? lista[0];
}

export function limparExcedentesFragmentos(estado) {
  if (!estado) return;
  for (let zi = 0; zi < ZONAS.length; zi++) {
    const z = ZONAS[zi];
    if (!z.arenaDe || !z.heroiChefe) continue;
    const h = z.heroiChefe;
    if (estado.zonas?.[zi]?.concluida || estado.chefesVencidos?.[h]) {
      (estado.pecasBoss ??= {})[h] = totalFragmentos(h);
      if (estado.fragmentosInv) estado.fragmentosInv[h] = 0;
    }
  }
  if (estado.fragmentosInv) {
    for (const [h, q] of Object.entries(estado.fragmentosInv)) {
      const falta = Math.max(0, totalFragmentos(h) - fragmentosBoss(estado, h));
      estado.fragmentosInv[h] = Math.max(0, Math.min(q ?? 0, falta));
    }
  }
}
