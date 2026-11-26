import { MISSOES_DIARIAS } from '../dados/sistemas.js';
import { hojeIsoLocal } from './tempo.js';

export function garantirMissoesDiarias(estado, agora = new Date()) {
  if (!estado) return null;
  estado.sistemas ??= {};
  const hoje = hojeIsoLocal(agora);
  let md = estado.sistemas.missoesDiarias;
  if (!md || md.dia !== hoje) {
    md = {
      dia: hoje,
      progresso: { login: 1, abates: 0, tempo: 0, baus: 0, coliseu: 0 },
      concluidas: {},
      marcosResgatados: {},
    };
    estado.sistemas.missoesDiarias = md;
  } else {
    md.progresso ??= {};
    md.progresso.login = 1;
    for (const m of MISSOES_DIARIAS) {
      md.progresso[m.tipo] ??= 0;
    }
    md.concluidas ??= {};
    md.marcosResgatados ??= {};
  }
  return md;
}

export function registrarProgressoDiaria(estado, tipo, qtd = 1, agora = new Date()) {
  if (!estado || !(qtd > 0)) return 0;
  const md = garantirMissoesDiarias(estado, agora);
  md.progresso[tipo] = (md.progresso[tipo] ?? 0) + qtd;
  return md.progresso[tipo];
}

export function progressoMissaoDiaria(estado, missao, agora = new Date()) {
  if (!estado || !missao) return 0;
  const md = garantirMissoesDiarias(estado, agora);
  if (missao.tipo === 'login') return 1;
  return Math.floor(md.progresso?.[missao.tipo] ?? 0);
}

/** Verdadeiro quando atingiu a meta, mas ainda aguarda o jogador clicar em "Concluir". */
export function missaoDiariaPronta(estado, missao, agora = new Date()) {
  if (!estado || !missao) return false;
  const md = garantirMissoesDiarias(estado, agora);
  if (md.concluidas?.[missao.id]) return false;
  return progressoMissaoDiaria(estado, missao, agora) >= missao.meta;
}

export function contarMissoesDiariasProntas(estado, agora = new Date()) {
  return MISSOES_DIARIAS.filter((m) => missaoDiariaPronta(estado, m, agora)).length;
}

/** Conta apenas missões já concluídas manualmente pelo jogador no dia atual. */
export function contarMissoesDiariasConcluidas(estado, agora = new Date()) {
  if (!estado) return 0;
  const md = garantirMissoesDiarias(estado, agora);
  return MISSOES_DIARIAS.filter((m) => Boolean(md.concluidas?.[m.id])).length;
}

export function concluirMissaoDiaria(estado, missaoId, agora = new Date()) {
  const missao = MISSOES_DIARIAS.find((m) => m.id === missaoId);
  if (!missao || !missaoDiariaPronta(estado, missao, agora)) return null;
  const md = garantirMissoesDiarias(estado, agora);
  md.concluidas[missaoId] = true;
  return {
    missao,
    concluidas: contarMissoesDiariasConcluidas(estado, agora),
    total: MISSOES_DIARIAS.length,
  };
}
