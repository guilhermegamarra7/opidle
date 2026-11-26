import {
  NAVIO_MAX_NIVEL, CUSTOS_CABINE, ALAS_NAVIO, ALA_POR_ID,
  PESQUISAS_PONEGLYPH, PESQUISA_POR_ID,
} from '../dados/navio.js';
import { precoBase, arredondarPreco } from '../dados/balanceamento.js';

export function novoNavio() {
  const pesquisas = {};
  for (const p of PESQUISAS_PONEGLYPH) pesquisas[p.id] = 0;
  return { cabineNivel: 0, pesquisas };
}

export function garantirNavio(estado) {
  if (!estado) return novoNavio();
  const base = novoNavio();
  const atual = estado.navio && typeof estado.navio === 'object' ? estado.navio : {};
  const cabineNivel = Math.max(0, Math.min(NAVIO_MAX_NIVEL, Math.floor(Number(atual.cabineNivel) || 0)));
  const pesquisas = { ...base.pesquisas };
  for (const p of PESQUISAS_PONEGLYPH) {
    const val = Math.floor(Number(atual.pesquisas?.[p.id]) || 0);
    pesquisas[p.id] = Math.max(0, Math.min(p.max, val));
  }
  const ativa = atual.pesquisaAtiva && PESQUISA_POR_ID[atual.pesquisaAtiva.id] ? atual.pesquisaAtiva : null;
  estado.navio = { cabineNivel, pesquisas, pesquisaAtiva: ativa };
  return estado.navio;
}

export function nivelCabine(estado) {
  const nv = Math.floor(Number(estado?.navio?.cabineNivel) || 0);
  return Math.max(0, Math.min(NAVIO_MAX_NIVEL, nv));
}

export function alaLiberada(estado, alaId) {
  const req = ALA_POR_ID[alaId]?.nivelReq ?? 99;
  return nivelCabine(estado) >= req;
}

export function proximaAla(estado) {
  const prox = nivelCabine(estado) + 1;
  return ALAS_NAVIO.find((a) => a.nivelReq === prox) ?? null;
}

export function custoMelhorarCabine(estado) {
  const nv = nivelCabine(estado);
  return nv < NAVIO_MAX_NIVEL ? CUSTOS_CABINE[nv] : null;
}

export function podeMelhorarCabine(estado) {
  const c = custoMelhorarCabine(estado);
  return c !== null && (estado?.berries ?? 0) >= c;
}

export function melhorarCabine(estado) {
  garantirNavio(estado);
  const nv = nivelCabine(estado);
  if (nv >= NAVIO_MAX_NIVEL) return null;
  const custo = CUSTOS_CABINE[nv];
  if ((estado.berries ?? 0) < custo) return null;
  estado.berries -= custo;
  const novoNv = nv + 1;
  estado.navio.cabineNivel = novoNv;
  return {
    nivel: novoNv,
    desbloqueada: ALAS_NAVIO.find((a) => a.nivelReq === novoNv) ?? null,
  };
}

export function nivelPesquisa(estado, id) {
  const p = PESQUISA_POR_ID[id];
  if (!p) return 0;
  const nv = Math.floor(Number(estado?.navio?.pesquisas?.[id]) || 0);
  return Math.max(0, Math.min(p.max, nv));
}

export function horasPesquisa(estado, id) {
  const p = PESQUISA_POR_ID[id];
  if (!p) return null;
  const nv = nivelPesquisa(estado, id);
  if (nv >= p.max) return null;
  return p.horasBase * (p.fatorTempo ** nv);
}

export const PESQUISA_BERRIES = { niveisPorPasso: 50, fator: 10 };
export function custoPesquisa(estado, id) {
  const p = PESQUISA_POR_ID[id];
  if (!p) return null;
  const nv = nivelPesquisa(estado, id);
  if (nv >= p.max) return null;
  return arredondarPreco(precoBase(PESQUISA_BERRIES.niveisPorPasso * (nv + 1)) * PESQUISA_BERRIES.fator);
}

export function pesquisaAtiva(estado) {
  return estado?.navio?.pesquisaAtiva ?? null;
}

export function motivoNaoPesquisa(estado, id) {
  if (!alaLiberada(estado, 'biblioteca')) return 'A Sala dos Poneglyphs ainda está fechada.';
  if (horasPesquisa(estado, id) === null) return 'Pesquisa no nível máximo.';
  const a = pesquisaAtiva(estado);
  if (a) return `Já há uma pesquisa em andamento (${PESQUISA_POR_ID[a.id]?.nome ?? a.id}).`;
  if ((estado.berries ?? 0) < custoPesquisa(estado, id)) return 'Berries insuficientes para esta pesquisa.';
  return null;
}

export function iniciarPesquisa(estado, id, agora = Date.now()) {
  if (motivoNaoPesquisa(estado, id)) return null;
  garantirNavio(estado);
  const ms = horasPesquisa(estado, id) * 3600000;
  const custo = custoPesquisa(estado, id);
  estado.berries -= custo;
  estado.navio.pesquisaAtiva = { id, inicio: agora, fim: agora + ms, custo };
  return estado.navio.pesquisaAtiva;
}

export function progressoPesquisa(a, agora = Date.now()) {
  if (!a) return 0;
  return Math.max(0, Math.min(1, (agora - a.inicio) / Math.max(1, a.fim - a.inicio)));
}

export function atualizarPesquisa(estado, agora = Date.now()) {
  const a = pesquisaAtiva(estado);
  if (!a || agora < a.fim) return null;
  const p = PESQUISA_POR_ID[a.id];
  const novoNv = Math.min(p.max, nivelPesquisa(estado, a.id) + 1);
  estado.navio.pesquisas[a.id] = novoNv;
  estado.navio.pesquisaAtiva = null;
  return { id: a.id, nivel: novoNv };
}

export function cancelarPesquisa(estado) {
  if (!pesquisaAtiva(estado)) return false;
  estado.navio.pesquisaAtiva = null;
  return true;
}

export function bonusBiblioteca(estado) {
  if (!estado?.navio?.pesquisas) {
    return { atkPct: 0, hpPct: 0, xpPct: 0, berriesPct: 0, dropPct: 0 };
  }
  return {
    atkPct: nivelPesquisa(estado, 'atk') * PESQUISA_POR_ID.atk.porNivel,
    hpPct: nivelPesquisa(estado, 'hp') * PESQUISA_POR_ID.hp.porNivel,
    xpPct: nivelPesquisa(estado, 'xp') * PESQUISA_POR_ID.xp.porNivel,
    berriesPct: nivelPesquisa(estado, 'berries') * PESQUISA_POR_ID.berries.porNivel,
    dropPct: nivelPesquisa(estado, 'drop') * PESQUISA_POR_ID.drop.porNivel,
  };
}
