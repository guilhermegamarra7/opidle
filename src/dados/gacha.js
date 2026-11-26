export const CRISTAIS_INICIAIS = 0;
export const CUSTO_X1 = 1;
export const CUSTO_X10 = 9;

// Cenário C: SSR mais escasso para sustentar monetização (R$ 9 / 10 pulls) e valorizar o RMT.
export const TAXAS = { SSR: 0.012, SR: 0.168, R: 0.82 };
export const GARANTIA_SSR = 75;
export const SOFT_PITY_INICIO = 55;
export const SOFT_PITY_PASSO = 0.06;
export const GARANTIA_SR = 10;

// Banner de Iniciantes (único por conta): 1º SSR em até 20 pulls, venda RMT liberada no Nv 250.
export const GARANTIA_SSR_INICIANTE = 20;
export const SOFT_PITY_INICIANTE_INICIO = 15;
export const SOFT_PITY_INICIANTE_PASSO = 0.15;
export const NIVEL_MIN_RMT_INICIANTE = 250;

// Cronograma dos primeiros 28 dias de servidor (7 dias por banner rotativo de destaque).
export const INICIO_SERVIDOR = '2026-11-26';
export const DURACAO_BANNER_DIAS = 7;

export const CRONOGRAMA_BANNERS_28D = [
  { semana: 1, diaInicio: 1, diaFim: 7, bannerId: 'mihawk', rotulo: 'Lançamento · Semana 1' },
  { semana: 2, diaInicio: 8, diaFim: 14, bannerId: 'ace', rotulo: 'Chamas · Semana 2' },
  { semana: 3, diaInicio: 15, diaFim: 21, bannerId: 'hancock', rotulo: 'Imperatriz · Semana 3' },
  { semana: 4, diaInicio: 22, diaFim: 28, bannerId: 'shanks', rotulo: 'Fechamento do Mês · Yonkou' },
];

export const ROTACAO_BANNERS_POS_28D = ['blackbeard', 'uta', 'sabo', 'law', 'mihawk', 'ace', 'hancock', 'shanks'];

const TODOS_BANNERS = [
  {
    id: 'iniciante',
    tipo: 'iniciante',
    nome: 'Cartazes de Novatos',
    desc: 'Banner único de abertura: 1º SSR garantido em até 20 invocações. Heróis novos obtidos aqui só podem ser vendidos no RMT a partir do Nv 250.',
    arte: 'assets/banners/iniciante.webp',
    foco: '50% 45%',
    garantia: GARANTIA_SSR_INICIANTE,
    softPityInicio: SOFT_PITY_INICIANTE_INICIO,
    softPityPasso: SOFT_PITY_INICIANTE_PASSO,
    rmtNivelMin: NIVEL_MIN_RMT_INICIANTE,
  },
  { id: 'padrao', tipo: 'padrao', nome: 'Navegando pelo East Blue', desc: 'Todos os piratas disponíveis, com as taxas normais.', arte: 'assets/banners/padrao.webp', foco: '50% 45%' },
  { id: 'blackbeard', tipo: 'destaque', nome: 'Trevas & Terremoto', desc: 'Marshall D. Teach em destaque: 50% dos SSR sorteados são ele.', destaque: 'blackbeard', arte: 'assets/banners/teach.webp', foco: '50% 38%' },
  { id: 'law', tipo: 'destaque', nome: 'Cirurgião da Morte', desc: 'Trafalgar Law em destaque: 50% dos SR sorteados são ele.', destaque: 'law', arte: 'assets/banners/law.webp', foco: '50% 8%' },
  { id: 'ace', tipo: 'destaque', nome: 'Punho de Fogo', desc: 'Portgas D. Ace em destaque: 50% dos SSR sorteados são ele.', destaque: 'ace', arte: 'assets/banners/ace.webp', foco: '50% 55%' },
  { id: 'shanks', tipo: 'destaque', nome: 'O Ruivo do Novo Mundo', desc: 'Shanks em destaque: 50% dos SSR sorteados são o Yonkou.', destaque: 'shanks', arte: 'assets/banners/shanks.webp', foco: '60% 25%' },
  { id: 'mihawk', tipo: 'destaque', nome: 'Olhos de Gavião', desc: 'Dracule Mihawk em destaque: 50% dos SSR sorteados são ele.', destaque: 'mihawk', arte: 'assets/banners/mihawk.webp', foco: '60% 25%' },
  { id: 'uta', tipo: 'destaque', nome: 'A Diva do Mundo', desc: 'Uta em destaque: 50% dos SSR sorteados são ela.', destaque: 'uta', arte: 'assets/banners/uta.webp', foco: '55% 40%' },
  { id: 'sabo', tipo: 'destaque', nome: 'Chamas da Revolução', desc: 'Sabo em destaque: 50% dos SSR sorteados são ele.', destaque: 'sabo', arte: 'assets/banners/sabo.webp', foco: '50% 45%' },
  { id: 'hancock', tipo: 'destaque', nome: 'Imperatriz Pirata', desc: 'Boa Hancock em destaque: 50% dos SSR sorteados são ela.', destaque: 'hancock', arte: 'assets/banners/hancock.webp', foco: '60% 30%' },
];

export const BANNERS = TODOS_BANNERS;

export const FRAGMENTOS_DUPLICATA = { R: 10, SR: 20, SSR: 40 };

export const ESTRELAS_MAX = 5;
export const CUSTO_ESTRELA = [0, 0, 20, 40, 80, 160];
export const BONUS_ESTRELA = 0.2;

export const CRISTAIS = {
  primeiraVitoriaChefe: 1,
};
