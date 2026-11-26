export const TAMANHO_PARTY = 3;
export const MISSOES_VAGA = [
  { vaga: 2, chefe: 'alvida', nome: 'Derrote a Alvida 1x' },
  { vaga: 3, chefe: 'buggy', nome: 'Derrote o Buggy 1x' },
];
export const GEMAS_INVASAO = 1;
export const LIMITE_GEMAS_INVASAO_DIA = 1;
export const GEMAS_ALVIDA = 9;
export const INICIAIS = {
  palha: ['luffy', 'zoro', 'robin', 'nami', 'franky', 'chopper', 'usopp'],
  voto: 'elenco',
};
export const TOPIDLE_URL = '';
export const VOTO_CHAVE = 'opidle_votou_topidle';
export function vagasParty(estado) {
  const v = 1 + MISSOES_VAGA.filter((m) => estado.chefesVencidos?.[m.chefe]).length;
  return Math.max(Math.min(v, TAMANHO_PARTY), estado.party?.length ?? 1);
}

export const USAR_CARDS_COMO_ICONE = true;
export const RMT_LIBERADO = false;
export const GRAND_LINE_LIBERADA = false;
export const DATA_GRAND_LINE = '10 de Dezembro';
export const PENALIDADE_XP_MORTE = 0.2;
