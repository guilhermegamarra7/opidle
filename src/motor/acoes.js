import { TRIPULANTES } from '../dados/tripulacao.js';
import { ZONAS } from '../dados/mundo.js';
import { statsEfetivos, pontosGastos, pontosTotais } from './habilidades.js';
import { HABILIDADES, MAX_EQUIPADAS, arvoreDe, liberada } from '../dados/habilidades.js';
import { mudarZona, trocarTripulante, defenderEvento } from './combate.js';
import { TAMANHO_PARTY, vagasParty } from '../dados/config.js';
import { tripulantesEmExpedicao } from './expedicoes.js';
import { emTreino } from './dojo.js';
import {
  forjar, refinar, reforjar, expandirBau, sintetizar,
} from './itens.js';
import { resgatarMarco } from './bestiario.js';
import { iniciarExpedicao, coletarExpedicao, cancelarExpedicao } from './expedicoes.js';

export { mudarZona, defenderEvento };

export function podeDesafiarChefe(estado) {
  if (estado.zonaAtual === -1) return false;
  const zona = ZONAS[estado.zonaAtual];
  const prog = estado.zonas[estado.zonaAtual];
  const c = estado.campo;
  return Boolean(
    zona?.chefe && !zona.instancia && !prog?.concluida && prog?.abates >= zona?.meta &&
    !c.inimigos.some((e) => e.chefe) && !c.ondas && !c.querChefe && c.recuo <= 0,
  );
}

export function desafiarChefe(estado) {
  if (!podeDesafiarChefe(estado)) return false;
  estado.campo.querChefe = true;
  return true;
}

export function definirAutoAvancar(estado, ligado, ev) {
  estado.autoAvancar = ligado;
  if (!ligado) return;
  const fronteira = estado.zonas.findLastIndex((z) => z.liberada);
  mudarZona(estado, fronteira, ev);
  if (podeDesafiarChefe(estado)) desafiarChefe(estado);
}

export function podeEscalar(estado, id) {
  if (!TRIPULANTES[id] || !estado.tripulantes[id].obtido || estado.party.includes(id)) return false;
  if (estado.partyAntesColiseu) return false;
  if (tripulantesEmExpedicao(estado).has(id)) return false;
  if (emTreino(estado, id)) return false;
  const vagas = vagasParty(estado);
  return vagas === 1 || estado.party.length < vagas;
}

export function escalar(estado, id) {
  if (!podeEscalar(estado, id)) return false;
  const sai = estado.party.length >= vagasParty(estado) ? estado.party[estado.party.length - 1] : null;
  trocarTripulante(estado, id, sai);
  return true;
}

export function tirarDeCampo(estado, id) {
  if (!estado.party.includes(id) || estado.party.length <= 1) return false;
  trocarTripulante(estado, null, id);
  return true;
}

export function moverNaFila(estado, id, delta) {
  const i = estado.party.indexOf(id);
  const j = i + delta;
  if (i < 0 || j < 0 || j >= estado.party.length) return false;
  const party = [...estado.party];
  [party[i], party[j]] = [party[j], party[i]];
  estado.party = party;
  return true;
}

const ORDEM_PAPEL = { tanque: 0, dano: 1, suporte: 2 };
export function ordenarFila(estado) {
  estado.party = [...estado.party].sort(
    (a, b) => (ORDEM_PAPEL[TRIPULANTES[a].papel] ?? 1) - (ORDEM_PAPEL[TRIPULANTES[b].papel] ?? 1),
  );
}

export function alternarHabilidade(estado, id, habId) {
  const t = estado.tripulantes[id];
  if (HABILIDADES[habId]?.heroi !== id) return null;
  if (t.habilidades.includes(habId)) return null;
  if (!liberada(HABILIDADES[habId], t.nivel)) return null;
  let saiu = null;
  if (t.habilidades.length >= MAX_EQUIPADAS) saiu = t.habilidades.shift();
  t.habilidades.push(habId);
  t.recargas[habId] = Math.min(t.recargas[habId] ?? 0, HABILIDADES[habId].recarga ?? 0);
  return saiu;
}

export function pontosLivres(estado, id) {
  const t = estado.tripulantes[id];
  return pontosTotais(t) - pontosGastos(t);
}

export function podeComprarTalento(estado, id, noId) {
  const t = estado.tripulantes[id];
  const no = arvoreDe(id).find((n) => n.id === noId);
  if (!no || t.talentos.includes(noId) || pontosLivres(estado, id) <= 0) return false;
  return !no.requer || t.talentos.includes(no.requer);
}

export function comprarTalento(estado, id, noId) {
  if (!podeComprarTalento(estado, id, noId)) return false;
  const t = estado.tripulantes[id];
  const hpAntes = statsEfetivos(estado, id).hpMax;
  t.talentos.push(noId);
  if (t.ko <= 0) t.hp += statsEfetivos(estado, id).hpMax - hpAntes;
  return true;
}

export function resetarTalentos(estado, id) {
  const t = estado.tripulantes[id];
  t.talentos = [];
  t.hp = Math.min(t.hp, statsEfetivos(estado, id).hpMax);
}

export function definirGestaoAuto(estado, raridade, modo) {
  estado.gestaoAuto ??= {};
  estado.gestaoAuto[raridade] = modo;
}

export function expandirBauAcao(estado) {
  return expandirBau(estado);
}

export function forjarAcao(estado, tipo, receitaId) {
  return forjar(estado, tipo, receitaId);
}

export function refinarAcao(estado, uid) {
  return refinar(estado, uid);
}

export function sintetizarAcao(estado, uids) {
  return sintetizar(estado, uids);
}

export function reforjarAcao(estado, uid) {
  return reforjar(estado, uid);
}

export function resgatarMarcoBestiarioAcao(estado, inimigoId, indiceMarco) {
  return resgatarMarco(estado, inimigoId, indiceMarco);
}

export function iniciarExpedicaoAcao(estado, tipoId, heroiId) {
  return iniciarExpedicao(estado, tipoId, heroiId);
}

export function coletarExpedicaoAcao(estado, expUid) {
  return coletarExpedicao(estado, expUid);
}

export function cancelarExpedicaoAcao(estado, expUid) {
  return cancelarExpedicao(estado, expUid);
}

import {
  resgatarAfkLoot as resgatarAfkMotor, resgatarConquista as resgatarConquistaMotor,
  concluirMissaoDiaria as concluirMissaoDiariaMotor,
  resgatarMarcoDiaria as resgatarMarcoDiariaMotor, resgatarTodosMarcosDiarias as resgatarTodosMarcosDiariasMotor,
  resgatarLoginDia as resgatarLoginMotor, escolherSsrSeletor as escolherSsrMotor,
  comprarPasseMensal as comprarPasseMensalMotor, resgatarPasseMensalHoje as resgatarPasseMensalHojeMotor,
} from './sistemas.js';

export function resgatarAfkLootAcao(estado) {
  return resgatarAfkMotor(estado);
}

export function resgatarConquistaAcao(estado, conqId) {
  return resgatarConquistaMotor(estado, conqId);
}

export function concluirMissaoDiariaAcao(estado, missaoId) {
  return concluirMissaoDiariaMotor(estado, missaoId);
}

export function resgatarMarcoDiariaAcao(estado, marcoId) {
  return resgatarMarcoDiariaMotor(estado, marcoId);
}

export function resgatarTodosMarcosDiariasAcao(estado) {
  return resgatarTodosMarcosDiariasMotor(estado);
}

export function resgatarLoginDiaAcao(estado) {
  return resgatarLoginMotor(estado);
}

export function escolherSsrSeletorAcao(estado, heroiId) {
  return escolherSsrMotor(estado, heroiId);
}

export function comprarPasseMensalAcao(estado, opcoes) {
  return comprarPasseMensalMotor(estado, opcoes);
}

export function resgatarPasseMensalHojeAcao(estado) {
  return resgatarPasseMensalHojeMotor(estado);
}
