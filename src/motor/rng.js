export function aleatorio(estado) {
  let t = (estado.rng = (estado.rng + 0x6d2b79f5) >>> 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function inteiro(estado, min, max) {
  return min + Math.floor(aleatorio(estado) * (max - min + 1));
}

export function escolher(estado, lista) {
  return lista[Math.floor(aleatorio(estado) * lista.length)];
}

export function escolherPorPeso(estado, lista, peso) {
  const total = lista.reduce((s, x) => s + peso(x), 0);
  let r = aleatorio(estado) * total;
  for (const x of lista) {
    r -= peso(x);
    if (r < 0) return x;
  }
  return lista[lista.length - 1];
}
