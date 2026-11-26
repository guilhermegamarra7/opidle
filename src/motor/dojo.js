import { TRIPULANTES } from '../dados/tripulacao.js';
import { statsEfetivos } from './habilidades.js';
import { nivelCabine } from './navio.js';
import { tripulantesEmExpedicao } from './expedicoes.js';
import { precoBase, arredondarPreco } from '../dados/balanceamento.js';

export const DOJO = { duracaoMs: 24 * 3600 * 1000, niveisNaDuracao: 499, minimoMs: 10 * 60 * 1000, horasPorGema: 4, nivelLibera: 4 };

export function custoTreinoBerries(de, ate) {
  let s = 0;
  for (let n = de + 1; n <= ate; n++) s += precoBase(n);
  return arredondarPreco(s);
}
export function duracaoTreinoMs(de, ate) {
  const frac = Math.max(0, ate - de) / DOJO.niveisNaDuracao;
  return Math.max(DOJO.minimoMs, Math.round(Math.min(1, frac) * DOJO.duracaoMs));
}
export function treinoGratis(estado, id) {
  return !(estado.dojo?.jaTreinou ?? []).includes(id);
}
export function custoTreino(estado, id) {
  const t = estado.tripulantes[id];
  if (!t) return 0;
  return treinoGratis(estado, id) ? 0 : custoTreinoBerries(t.nivel ?? 1, nivelTeto(estado));
}

export function vagasDojo(estado) {
  return Math.max(0, nivelCabine(estado) - DOJO.nivelLibera + 1);
}

export function treinosAtivos(estado) {
  return estado.dojo?.ativos ?? [];
}

export function emTreino(estado, id) {
  return treinosAtivos(estado).some((a) => a.id === id);
}

export function nivelTeto(estado) {
  let max = 1;
  for (const id of Object.keys(TRIPULANTES)) {
    const t = estado.tripulantes[id];
    if (t?.obtido) max = Math.max(max, t.nivel ?? 1);
  }
  return max;
}

export function motivoNaoTreina(estado, id) {
  const t = estado.tripulantes[id];
  if (!t?.obtido) return 'Herói não obtido.';
  if (emTreino(estado, id)) return 'Já está treinando.';
  if ((t.nivel ?? 1) >= nivelTeto(estado)) return 'Já está no nível do herói mais forte.';
  if (estado.party.includes(id)) return 'Tire o herói de campo para treinar.';
  if (tripulantesEmExpedicao(estado).has(id)) return 'Herói em expedição.';
  if (treinosAtivos(estado).length >= vagasDojo(estado)) return 'Todas as vagas do dojo estão ocupadas.';
  if ((estado.berries ?? 0) < custoTreino(estado, id)) return 'Berries insuficientes para o treino.';
  return null;
}

export function iniciarTreino(estado, id, agora = Date.now()) {
  if (motivoNaoTreina(estado, id)) return null;
  estado.dojo ??= { ativos: [] };
  estado.dojo.jaTreinou ??= [];
  const de = estado.tripulantes[id].nivel ?? 1;
  const ate = nivelTeto(estado);
  const custo = custoTreino(estado, id);
  estado.berries -= custo;
  if (!estado.dojo.jaTreinou.includes(id)) estado.dojo.jaTreinou.push(id);
  const a = { id, de, ate, inicio: agora, fim: agora + duracaoTreinoMs(de, ate), custo };
  estado.dojo.ativos.push(a);
  return a;
}

export function progressoTreino(a, agora = Date.now()) {
  return Math.max(0, Math.min(1, (agora - a.inicio) / (a.fim - a.inicio)));
}

export function nivelNoTreino(a, agora = Date.now()) {
  return a.de + Math.floor((a.ate - a.de) * progressoTreino(a, agora));
}

export function custoAcelerar(a, agora = Date.now()) {
  const restanteH = Math.max(0, a.fim - agora) / 3600000;
  return Math.max(1, Math.ceil(restanteH / DOJO.horasPorGema));
}

function aplicarNivel(estado, id, nivel) {
  const t = estado.tripulantes[id];
  if (nivel <= t.nivel) return 0;
  const hpAntes = statsEfetivos(estado, id).hpMax;
  const antes = t.nivel;
  t.nivel = nivel;
  if ((t.ko ?? 0) <= 0) t.hp = (t.hp ?? 0) + statsEfetivos(estado, id).hpMax - hpAntes;
  return nivel - antes;
}

export function atualizarDojo(estado, agora = Date.now()) {
  const ativos = treinosAtivos(estado);
  if (!ativos.length) return [];
  const prontos = [];
  for (const a of ativos) {
    aplicarNivel(estado, a.id, nivelNoTreino(a, agora));
    if (agora >= a.fim) prontos.push(a);
  }
  if (prontos.length) estado.dojo.ativos = ativos.filter((a) => !prontos.includes(a));
  return prontos;
}

export function acelerarTreino(estado, id, agora = Date.now()) {
  const a = treinosAtivos(estado).find((x) => x.id === id);
  if (!a) return null;
  const custo = custoAcelerar(a, agora);
  if ((estado.gacha?.cristais ?? 0) < custo) return null;
  estado.gacha.cristais -= custo;
  aplicarNivel(estado, id, a.ate);
  estado.dojo.ativos = treinosAtivos(estado).filter((x) => x !== a);
  return { custo, nivel: a.ate };
}

export function cancelarTreino(estado, id, agora = Date.now()) {
  const a = treinosAtivos(estado).find((x) => x.id === id);
  if (!a) return false;
  aplicarNivel(estado, id, nivelNoTreino(a, agora));
  estado.dojo.ativos = treinosAtivos(estado).filter((x) => x !== a);
  return true;
}
