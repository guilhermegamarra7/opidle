import { TIPOS_EXPEDICAO, MAX_EXPEDICOES, CRISTAIS_EXPEDICAO_SEMANA, multBerriesExpedicao } from '../dados/expedicoes.js';
import { ZONAS } from '../dados/mundo.js';
import { comidaDaIlha } from './comidas.js';
import { emTreino } from './dojo.js';
import { semanaLocal } from './combate.js';

export function cristaisExpedicaoSemana(estado) {
  const semana = semanaLocal();
  estado.expedicoes ??= { ativas: [], uid: 1 };
  if (estado.expedicoes.cristaisSemana?.semana !== semana) estado.expedicoes.cristaisSemana = { semana, qtd: 0 };
  return estado.expedicoes.cristaisSemana;
}
export function cristaisExpedicaoRestantes(estado) {
  return Math.max(0, CRISTAIS_EXPEDICAO_SEMANA - cristaisExpedicaoSemana(estado).qtd);
}

export function maxExpedicoes() {
  return MAX_EXPEDICOES;
}
import { aleatorio, inteiro, escolherPorPeso } from './rng.js';
import { gerarItem, adicionarMateriais, setDaZona, darBauDaIlha } from './itens.js';
import { PESO_BAU_MOB } from '../dados/sets.js';
import { SETS } from '../dados/sets.js';
import { BAU } from '../dados/itens.js';

export function expedicoesAtivas(estado) {
  return estado.expedicoes?.ativas ?? [];
}

export function tripulantesEmExpedicao(estado) {
  const ids = new Set();
  for (const exp of expedicoesAtivas(estado)) {
    ids.add(exp.tripulanteId);
  }
  return ids;
}

export function tripulanteDisponivel(estado, heroiId) {
  const t = estado.tripulantes[heroiId];
  if (!t || !t.obtido) return false;
  if (estado.party.includes(heroiId)) return false;
  if (emTreino(estado, heroiId)) return false;
  return !tripulantesEmExpedicao(estado).has(heroiId);
}

export function podeIniciarExpedicao(estado, tipoId, heroiId) {
  const def = TIPOS_EXPEDICAO.find((x) => x.id === tipoId);
  if (!def) return false;
  if (expedicoesAtivas(estado).length >= maxExpedicoes(estado)) return false;
  return tripulanteDisponivel(estado, heroiId);
}

export function iniciarExpedicao(estado, tipoId, heroiId) {
  if (!podeIniciarExpedicao(estado, tipoId, heroiId)) return null;
  const def = TIPOS_EXPEDICAO.find((x) => x.id === tipoId);
  const zi = Math.max(0, estado.zonas.findLastIndex((z) => z.liberada));

  estado.expedicoes ??= { ativas: [], uid: 1 };
  const exp = {
    uid: estado.expedicoes.uid++,
    tipoId,
    tripulanteId: heroiId,
    inicio: Date.now(),
    duracao: def.duracao,
    zona: zi,
  };
  estado.expedicoes.ativas.push(exp);
  return exp;
}

export function tempoRestante(exp) {
  const decorrido = (Date.now() - exp.inicio) / 1000;
  return Math.max(0, exp.duracao - decorrido);
}

export function estaConcluida(exp) {
  return tempoRestante(exp) <= 0;
}

export function expedicoesProntas(estado) {
  return expedicoesAtivas(estado).filter(estaConcluida).length;
}

export function coletarExpedicao(estado, expUid) {
  estado.expedicoes ??= { ativas: [] };
  const idx = estado.expedicoes.ativas.findIndex((x) => x.uid === expUid);
  if (idx === -1) return null;
  const exp = estado.expedicoes.ativas[idx];
  if (!estaConcluida(exp)) return null;

  const def = TIPOS_EXPEDICAO.find((x) => x.id === exp.tipoId);
  const multZona = multBerriesExpedicao(ZONAS[exp.zona]?.nivel?.[0]);

  const berries = Math.round(def.berriesBase * multZona);
  estado.berries += berries;
  estado.berriesTotal += berries;

  const cristais = Math.min(def.cristais ?? 0, cristaisExpedicaoRestantes(estado));
  if (cristais > 0) {
    estado.gacha.cristais += cristais;
    cristaisExpedicaoSemana(estado).qtd += cristais;
  }

  const matsGanhos = {};
  for (const [mat, intervalo] of Object.entries(def.materiais ?? {})) {
    const qtd = inteiro(estado, intervalo[0], intervalo[1]);
    matsGanhos[mat] = qtd;
  }
  adicionarMateriais(estado, matsGanhos);

  let itemGanho = null;
  if (def.chanceItem && aleatorio(estado) < def.chanceItem) {
    const pesos = Object.entries(def.pesosItem);
    const raridade = escolherPorPeso(estado, pesos, ([, p]) => p)[0];
    const set = setDaZona(exp.zona);
    const base = set ? SETS[set].pecas[Math.floor(aleatorio(estado) * SETS[set].pecas.length)] : null;
    const item = gerarItem(estado, exp.zona, false, base, raridade);
    const cap = estado.bauCapacidade ?? BAU.inicial;
    if (estado.inventario.length < cap) {
      estado.inventario.push(item);
      itemGanho = item;
    }
  }

  let comidas = null;
  if (def.comidas) {
    const id = comidaDaIlha(exp.zona, def.comidas.fonte);
    const qtd = inteiro(estado, def.comidas.qtd[0], def.comidas.qtd[1]);
    if (id) {
      estado.comidas ??= {};
      estado.comidas[id] = (estado.comidas[id] ?? 0) + qtd;
      comidas = { id, qtd };
    }
  }
  const bau = def.bau ? darBauDaIlha(estado, exp.zona, PESO_BAU_MOB) : null;
  let fragmentos = 0;
  const t = estado.tripulantes[exp.tripulanteId];
  if (def.fragmentos && t) {
    t.fragmentos = (t.fragmentos ?? 0) + def.fragmentos;
    fragmentos = def.fragmentos;
  }

  estado.expedicoes.ativas.splice(idx, 1);

  return {
    exp,
    berries,
    cristais,
    materiais: matsGanhos,
    item: itemGanho,
    comidas,
    bau,
    fragmentos,
  };
}

export function cancelarExpedicao(estado, expUid) {
  estado.expedicoes ??= { ativas: [] };
  const idx = estado.expedicoes.ativas.findIndex((x) => x.uid === expUid);
  if (idx === -1) return false;
  estado.expedicoes.ativas.splice(idx, 1);
  return true;
}
