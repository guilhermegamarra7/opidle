import { passo } from './combate.js';
import { DT } from './formulas.js';
import { BAU } from '../dados/itens.js';
import { gerarItem, valorVenda, rolarMaterial, darBauDaIlha, setDaZona } from './itens.js';
import { PESO_BAU_MOB, chanceBauBase } from '../dados/sets.js';
import { CHANCE_FRAGMENTO, chefeDaZona, cabeFragmento, guardarFragmento } from './fragmentos.js';
import { aleatorio } from './rng.js';
import { encherAfkLoot } from './sistemas.js';

export const MAX_OFFLINE = 8 * 3600;
export const MIN_OFFLINE = 60;
const AMOSTRA = 120;
const MAX_ITENS_OFFLINE = 12;

export function medirProducao(estado) {
  const copia = structuredClone(estado);
  copia.autoAvancar = false;
  copia.campo.querChefe = false;
  copia.campo.ondas = null;
  copia.campo.inimigos = copia.campo.inimigos.filter((e) => !e.chefe && !e.onda);
  const ev = [];
  for (let t = 0; t < AMOSTRA; t += DT) passo(copia, DT, ev);
  let abates = 0;
  let berries = 0;
  let drops = 0;
  for (const e of ev) {
    if (e.tipo !== 'abate' || e.chefe) continue;
    abates++;
    berries += e.berries;
    if (e.drop) drops++;
  }
  return { abatesPorSeg: abates / AMOSTRA, berriesPorSeg: berries / AMOSTRA, dropsPorSeg: drops / AMOSTRA };
}

export function calcularOffline(estado, segundosFora) {
  const tempo = Math.min(segundosFora, MAX_OFFLINE);
  const p = medirProducao(estado);
  return {
    fora: segundosFora,
    tempo,
    abates: Math.floor(p.abatesPorSeg * tempo),
    berries: Math.floor(p.berriesPorSeg * tempo),
    berriesPorSeg: p.berriesPorSeg,
    itens: Math.min(MAX_ITENS_OFFLINE, Math.floor(p.dropsPorSeg * tempo)),
    baus: estado.zonaAtual >= 0 && setDaZona(estado.zonaAtual)
      ? Math.min(MAX_ITENS_OFFLINE, Math.round(p.abatesPorSeg * tempo * chanceBauBase(setDaZona(estado.zonaAtual)))) : 0,
  };
}

export function aplicarOffline(estado, r) {
  const zi = estado.zonaAtual;
  estado.berries += r.berries;
  estado.berriesTotal += r.berries;
  estado.stats.abates += r.abates;
  if (zi >= 0) estado.zonas[zi].abates += r.abates;

  r.cristais = 0;

  r.novosItens = [];
  r.vendidos = 0;
  const cap = estado.bauCapacidade ?? BAU.inicial;
  for (let i = 0; i < r.itens; i++) {
    const item = gerarItem(estado, zi, false);
    if (estado.inventario.length < cap) {
      estado.inventario.push(item);
      r.novosItens.push(item);
    } else {
      const valor = valorVenda(item);
      estado.berries += valor;
      estado.berriesTotal += valor;
      r.vendidos += valor;
    }
  }
  r.bausGanhos = {};
  for (let i = 0; i < (r.baus ?? 0) && zi >= 0; i++) {
    const b = darBauDaIlha(estado, zi, PESO_BAU_MOB);
    if (!b) break;
    const k = `${b.set}|${b.grau}`;
    r.bausGanhos[k] = (r.bausGanhos[k] ?? 0) + 1;
  }
  r.afk = encherAfkLoot(estado, r.fora, r.berriesPorSeg);
  const matCount = Math.floor(r.abates * 0.04);
  for (let i = 0; i < Math.min(20, matCount); i++) rolarMaterial(estado, zi);
  r.fragmentos = null;
  const chefeIlha = zi >= 0 ? chefeDaZona(zi) : null;
  if (chefeIlha && cabeFragmento(estado, chefeIlha)) {
    let ganhos = 0;
    for (let i = 0; i < r.abates && cabeFragmento(estado, chefeIlha); i++) {
      if (aleatorio(estado) < CHANCE_FRAGMENTO && guardarFragmento(estado, chefeIlha)) ganhos++;
    }
    if (ganhos > 0) r.fragmentos = { heroi: chefeIlha, qtd: ganhos };
  }
  return r;
}
