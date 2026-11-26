export const TIPOS_ITEM = {
  capacete: { nome: 'Capacete', icone: 60098 },
  peitoral: { nome: 'Armadura', icone: 22541 },
  calca: { nome: 'Calça', icone: 22465 },
  arma: { nome: 'Arma', icone: 8157 },
  acessorio: { nome: 'Acessório', icone: 60055 },
  emblema: { nome: 'Emblema', icone: 'op_22576' },
};

export const SLOTS = {
  capacete: { nome: 'Capacete', tipo: 'capacete' },
  peitoral: { nome: 'Armadura', tipo: 'peitoral' },
  calca: { nome: 'Calça', tipo: 'calca' },
  arma: { nome: 'Arma', tipo: 'arma' },
  acessorio: { nome: 'Acessório', tipo: 'acessorio' },
  emblema: { nome: 'Emblema', tipo: 'emblema' },
};
export const TIPO_ANTIGO = { colar: 'acessorio', anel: 'acessorio', offhand: 'emblema' };

export function slotsDoTipo(tipo) {
  return Object.keys(SLOTS).filter((s) => SLOTS[s].tipo === tipo);
}

export const RARIDADES_ITEM = {
  comum: { nome: 'Common', mult: 1, peso: 520, pesoChefe: 0, venda: 1, extras: 0, cor: '#d6d6d6' },
  incomum: { nome: 'Uncommon', mult: 1.15, peso: 260, pesoChefe: 0, venda: 2, extras: 0, cor: '#7bdc62' },
  raro: { nome: 'Rare', mult: 1.3, peso: 140, pesoChefe: 300, venda: 4, extras: 1, cor: '#5aa9ff' },
  lendario: { nome: 'Legendary', mult: 1.5, peso: 55, pesoChefe: 330, venda: 10, extras: 2, cor: '#ff9f2a' },
  imortal: { nome: 'Immortal', mult: 1.75, peso: 18, pesoChefe: 220, venda: 25, extras: 3, cor: '#ff5a4d',
    bonus: { reducao: 0.02, velPct: 0.03 } },
  arcana: { nome: 'Arcana', mult: 2, peso: 5, pesoChefe: 100, venda: 60, extras: 3, cor: '#c37bff',
    bonus: { reducao: 0.03, velPct: 0.04 } },
  alem: { nome: 'Beyond', mult: 2.3, peso: 1.5, pesoChefe: 35, venda: 150, extras: 4, cor: '#3ee6d6',
    bonus: { reducao: 0.04, velPct: 0.05 } },
  celestial: { nome: 'Celestial', mult: 2.6, peso: 0.4, pesoChefe: 10, venda: 0, extras: 4, cor: '#fff3a6', travado: true,
    bonus: { reducao: 0.05, velPct: 0.06, critAdd: 0.02 } },
  divino: { nome: 'Divine', mult: 3, peso: 0.1, pesoChefe: 4, venda: 0, extras: 5, cor: '#ffd23f', travado: true,
    bonus: { reducao: 0.06, velPct: 0.07, critAdd: 0.03 } },
  cosmico: { nome: 'Cosmic', mult: 3.5, peso: 0.02, pesoChefe: 1, venda: 400, extras: 5, cor: '#ff5ce1',
    bonus: { reducao: 0.08, velPct: 0.08, critAdd: 0.04, esquiva: 0.03 } },
};
export const ORDEM_RARIDADE = ['comum', 'incomum', 'raro', 'lendario', 'imortal', 'arcana', 'alem', 'celestial', 'divino', 'cosmico'];

export const CUBO = { qtd: 9, berries: [200, 600, 2000, 6000, 20000, 60000, 200000, 600000, 2000000] };

export const NOMES_ATRIBUTO = {
  atkPct: 'ATK',
  hpPct: 'HP',
  velPct: 'Velocidade',
  critAdd: 'Crítico',
  reducao: 'Redução de dano',
  roubo: 'Roubo de vida',
  esquiva: 'Esquiva',
  berries: 'Chance de baú',
};

export const AFIXOS = {
  atkPct: 0.02,
  hpPct: 0.025,
  velPct: 0.015,
  critAdd: 0.01,
  reducao: 0.01,
  roubo: 0.01,
  esquiva: 0.01,
  berries: 0.02,
};

import { BASES_ILHAS, COMIDAS } from './itens_ilhas.js';
import { precoComida } from './balanceamento.js';
import { BASES_SETS } from './sets.js';

export { COMIDAS };
for (const c of Object.values(COMIDAS)) c.preco = precoComida(c.nivel, c.fonte);

export const TIER_POR_NIVEL = [[1, 1], [40, 1.8], [75, 2.8], [120, 3.8], [180, 5], [250, 6.4], [340, 8], [420, 9.2], [500, 10.4]];
export function forcaTier(nivel) {
  const T = TIER_POR_NIVEL;
  if (nivel <= T[0][0]) return T[0][1];
  for (let i = 1; i < T.length; i++) {
    const [a, va] = T[i - 1];
    const [b, vb] = T[i];
    if (nivel <= b) return va + ((vb - va) * (nivel - a)) / (b - a);
  }
  const [b, vb] = T[T.length - 1];
  return vb + (1.2 * (nivel - b)) / 100;
}
export const PRINCIPAIS = new Set(['atkPct', 'hpPct']);
export const fatorSecundario = (f) => 1 + (f - 1) * 0.25;
export const BONUS_CHEFE = 1.25;
export const CHANCE_PECA_CHEFE = 0.5;

export const KIT_ESPERADO = { atk: 0.14, hp: 0.18 };

export const BASES = {
  ...BASES_ILHAS,
  ...BASES_SETS,

  espadaLonga: { nome: 'Espada Longa', tipo: 'arma', sprite: 8157, stats: { atkPct: 0.05 } },
  sabre: { nome: 'Sabre Pirata', tipo: 'arma', sprite: 22593, stats: { atkPct: 0.045, critAdd: 0.01 } },
  maca: { nome: 'Maça de Ferro', tipo: 'arma', sprite: 22594, stats: { atkPct: 0.06 } },
  mosquete: { nome: 'Mosquete', tipo: 'arma', sprite: 22595, stats: { atkPct: 0.04, critAdd: 0.02 } },
  pederneira: { nome: 'Pistola de Pederneira', tipo: 'arma', sprite: 22609, stats: { atkPct: 0.04, velPct: 0.02 } },
  garras: { nome: 'Garras de Gato', tipo: 'arma', sprite: 22610, stats: { atkPct: 0.035, velPct: 0.03 } },
  cimitarra: { nome: 'Cimitarra', tipo: 'arma', sprite: 22624, stats: { atkPct: 0.05 } },
  florete: { nome: 'Florete Dourado', tipo: 'arma', sprite: 22628, stats: { atkPct: 0.035, critAdd: 0.025 } },
  lamina: { nome: 'Lâmina de Aço', tipo: 'arma', sprite: 22644, stats: { atkPct: 0.055 } },
  luvas: { nome: 'Luvas de Boxe', tipo: 'arma', sprite: 22652, stats: { atkPct: 0.035, velPct: 0.035 } },
  socoIngles: { nome: 'Soco-inglês', tipo: 'arma', sprite: 9945, stats: { atkPct: 0.045, velPct: 0.015 } },
  espadaGelo: { nome: 'Espada de Gelo', tipo: 'arma', sprite: 10715, stats: { atkPct: 0.06, critAdd: 0.015 } },
  cutelo: { nome: 'Cutelo de Abordagem', tipo: 'arma', sprite: 22596, stats: { atkPct: 0.05, roubo: 0.01 } },
  machete: { nome: 'Machete', tipo: 'arma', sprite: 22608, stats: { atkPct: 0.045, velPct: 0.02 } },
  martelo: { nome: 'Martelo de Guerra', tipo: 'arma', sprite: 60094, stats: { atkPct: 0.065 } },
  machado: { nome: 'Machado Duplo', tipo: 'arma', sprite: 52326, stats: { atkPct: 0.055, critAdd: 0.01 } },

  escudoTiki: { nome: 'Escudo Tiki', tipo: 'offhand', sprite: 22643, stats: { reducao: 0.02, hpPct: 0.03 } },
  logPose: { nome: 'Log Pose', tipo: 'offhand', sprite: 52442, stats: { velPct: 0.02, berries: 0.03 } },
  bolaFerro: { nome: 'Bola de Ferro', tipo: 'offhand', sprite: 38346, stats: { atkPct: 0.03, reducao: 0.01 } },
  guardaChuva: { nome: 'Guarda-chuva de Batalha', tipo: 'offhand', sprite: 22632, stats: { esquiva: 0.02, velPct: 0.01 } },
  ancoraMao: { nome: 'Âncora de Mão', tipo: 'offhand', sprite: 31883, stats: { atkPct: 0.025, hpPct: 0.025 } },
  mapaTesouro: { nome: 'Mapa do Tesouro', tipo: 'offhand', sprite: 22601, stats: { berries: 0.05 } },
  pistolaCurta: { nome: 'Pistola Curta', tipo: 'offhand', sprite: 22620, stats: { atkPct: 0.025, critAdd: 0.015 } },

  palha: { nome: 'Chapéu de Palha', tipo: 'capacete', sprite: 22556, stats: { hpPct: 0.04, berries: 0.02 } },
  bandana: { nome: 'Bandana Verde', tipo: 'capacete', sprite: 22559, stats: { hpPct: 0.03, atkPct: 0.02 } },
  chef: { nome: 'Chapéu de Cozinheiro', tipo: 'capacete', sprite: 22573, stats: { hpPct: 0.06 } },
  chapeuRosa: { nome: 'Chapéu de Médico', tipo: 'capacete', sprite: 22571, stats: { hpPct: 0.04, reducao: 0.01 } },
  cowboy: { nome: 'Chapéu de Cowboy', tipo: 'capacete', sprite: 22524, stats: { hpPct: 0.05 } },
  xadrez: { nome: 'Bandana Xadrez', tipo: 'capacete', sprite: 22475, stats: { hpPct: 0.035, velPct: 0.015 } },
  tricornio: { nome: 'Tricórnio', tipo: 'capacete', sprite: 22543, stats: { hpPct: 0.045, reducao: 0.01 } },
  capitao: { nome: 'Chapéu de Capitão', tipo: 'capacete', sprite: 60108, stats: { hpPct: 0.04, atkPct: 0.015 } },
  cartola: { nome: 'Cartola', tipo: 'capacete', sprite: 60142, stats: { hpPct: 0.03, berries: 0.03 } },
  coroa: { nome: 'Coroa Real', tipo: 'capacete', sprite: 62266, stats: { hpPct: 0.05, berries: 0.02 } },
  elmoEspartano: { nome: 'Elmo Espartano', tipo: 'capacete', sprite: 8156, stats: { hpPct: 0.05, reducao: 0.015 } },
  elmoAco: { nome: 'Elmo de Aço', tipo: 'capacete', sprite: 60098, stats: { hpPct: 0.04, reducao: 0.02 } },
  elmoChifres: { nome: 'Elmo de Chifres', tipo: 'capacete', sprite: 49501, stats: { hpPct: 0.04, atkPct: 0.02 } },
  elmoDourado: { nome: 'Elmo Dourado', tipo: 'capacete', sprite: 31884, stats: { hpPct: 0.045, berries: 0.025 } },
  elmoLeao: { nome: 'Elmo do Leão', tipo: 'capacete', sprite: 23688, stats: { hpPct: 0.035, critAdd: 0.015 } },

  colete: { nome: 'Colete Vermelho', tipo: 'peitoral', sprite: 22557, stats: { hpPct: 0.05, atkPct: 0.01 } },
  camisa: { nome: 'Camisa de Linho', tipo: 'peitoral', sprite: 22461, stats: { hpPct: 0.06 } },
  coleteAzul: { nome: 'Colete de Navegador', tipo: 'peitoral', sprite: 22482, stats: { hpPct: 0.04, velPct: 0.015 } },
  casacoMarinha: { nome: 'Casaco da Marinha', tipo: 'peitoral', sprite: 22485, stats: { hpPct: 0.045, reducao: 0.015 } },
  casacoCapitao: { nome: 'Casaco de Capitão', tipo: 'peitoral', sprite: 22493, stats: { hpPct: 0.05, reducao: 0.01 } },
  casacoVermelho: { nome: 'Casaco Escarlate', tipo: 'peitoral', sprite: 22504, stats: { hpPct: 0.04, atkPct: 0.015 } },
  manto: { nome: 'Manto do Deserto', tipo: 'peitoral', sprite: 22525, stats: { hpPct: 0.045, reducao: 0.01 } },
  malha: { nome: 'Cota de Malha', tipo: 'peitoral', sprite: 22541, stats: { hpPct: 0.03, reducao: 0.025 } },
  dolma: { nome: 'Dólmã de Chef', tipo: 'peitoral', sprite: 22574, stats: { hpPct: 0.055 } },
  justica: { nome: 'Sobretudo da Justiça', tipo: 'peitoral', sprite: 38354, stats: { hpPct: 0.05, reducao: 0.015 } },

  jeans: { nome: 'Calça Jeans', tipo: 'calca', sprite: 22465, stats: { hpPct: 0.04, velPct: 0.01 } },
  cargo: { nome: 'Calça Cargo', tipo: 'calca', sprite: 22486, stats: { hpPct: 0.045, reducao: 0.01 } },
  terno: { nome: 'Calça de Terno', tipo: 'calca', sprite: 22494, stats: { hpPct: 0.03, velPct: 0.02 } },
  bermuda: { nome: 'Bermuda de Praia', tipo: 'calca', sprite: 22505, stats: { hpPct: 0.03, esquiva: 0.015 } },
  listrada: { nome: 'Calça Listrada de Palhaço', tipo: 'calca', sprite: 22489, stats: { hpPct: 0.035, berries: 0.02 } },
  couro: { nome: 'Calça de Couro', tipo: 'calca', sprite: 22545, stats: { hpPct: 0.04, reducao: 0.015 } },
  calcaMarinha: { nome: 'Calça da Marinha', tipo: 'calca', sprite: 22550, stats: { hpPct: 0.05 } },
  linho: { nome: 'Calça de Linho', tipo: 'calca', sprite: 22533, stats: { hpPct: 0.035, velPct: 0.015 } },
  explorador: { nome: 'Bermuda de Explorador', tipo: 'calca', sprite: 60100, stats: { hpPct: 0.035, esquiva: 0.01, berries: 0.01 } },
  estrelada: { nome: 'Calça Estrelada', tipo: 'calca', sprite: 61678, stats: { hpPct: 0.04, critAdd: 0.01 } },

  ancora: { nome: 'Colar de Âncora', tipo: 'colar', sprite: 22666, stats: { reducao: 0.02, hpPct: 0.02 } },
  jade: { nome: 'Pingente de Jade', tipo: 'colar', sprite: 22662, stats: { velPct: 0.03 } },
  caveira: { nome: 'Colar de Caveira', tipo: 'colar', sprite: 22674, stats: { critAdd: 0.025 } },
  dentes: { nome: 'Colar de Dentes de Tubarão', tipo: 'colar', sprite: 38364, stats: { atkPct: 0.03, critAdd: 0.01 } },
  perola: { nome: 'Colar de Pérola', tipo: 'colar', sprite: 38367, stats: { berries: 0.05 } },
  corrente: { nome: 'Broche de Ouro', tipo: 'colar', sprite: 52328, stats: { berries: 0.035, hpPct: 0.015 } },
  medalhao: { nome: 'Medalhão Azul', tipo: 'colar', sprite: 61721, stats: { hpPct: 0.03, velPct: 0.015 } },
  pena: { nome: 'Pena da Sorte', tipo: 'colar', sprite: 22668, stats: { critAdd: 0.015, berries: 0.02 } },
  presas: { nome: 'Colar de Presas', tipo: 'colar', sprite: 38348, stats: { atkPct: 0.035 } },
  cruz: { nome: 'Colar de Cruz', tipo: 'colar', sprite: 60112, stats: { roubo: 0.02, hpPct: 0.01 } },
  cordao: { nome: 'Cordão de Couro', tipo: 'colar', sprite: 22657, stats: { hpPct: 0.025, esquiva: 0.01 } },

  anelPrata: { nome: 'Anel de Prata', tipo: 'anel', sprite: 60055, stats: { velPct: 0.02, critAdd: 0.01 } },
  anelRubi: { nome: 'Anel de Rubi', tipo: 'anel', sprite: 60113, stats: { roubo: 0.03 } },
  anelOnix: { nome: 'Anel de Ônix', tipo: 'anel', sprite: 22656, stats: { atkPct: 0.025 } },
  anelAmetista: { nome: 'Anel de Ametista', tipo: 'anel', sprite: 22658, stats: { critAdd: 0.02 } },
  anelJade: { nome: 'Anel de Jade', tipo: 'anel', sprite: 22663, stats: { hpPct: 0.025, velPct: 0.01 } },
  anelAmbar: { nome: 'Anel de Âmbar', tipo: 'anel', sprite: 22669, stats: { berries: 0.03, hpPct: 0.01 } },
  anelCaveira: { nome: 'Anel de Caveira', tipo: 'anel', sprite: 22675, stats: { atkPct: 0.015, roubo: 0.015 } },
  anelAco: { nome: 'Anel de Aço', tipo: 'anel', sprite: 60103, stats: { reducao: 0.015, hpPct: 0.01 } },

  chapeuLuffy: {
    nome: 'Chapéu de Palha do Luffy', tipo: 'capacete', sprite: 22556, heroi: 'luffy',
    stats: { hpPct: 0.06, atkPct: 0.03, reducao: 0.02 },
  },
  wado: {
    nome: 'Wado Ichimonji', tipo: 'arma', sprite: 37026, heroi: 'zoro',
    stats: { atkPct: 0.07, critAdd: 0.03 },
  },
  climaTact: {
    nome: 'Clima-Tact', tipo: 'arma', sprite: 37018, heroi: 'nami',
    stats: { atkPct: 0.05, velPct: 0.03, berries: 0.03 },
  },
  kabuto: {
    nome: 'Kabuto', tipo: 'arma', sprite: 22641, heroi: 'usopp',
    stats: { atkPct: 0.05, critAdd: 0.04 },
  },
  rumbleBall: {
    nome: 'Frasco de Rumble Ball', tipo: 'offhand', sprite: 2015, heroi: 'chopper',
    stats: { atkPct: 0.03, hpPct: 0.04, velPct: 0.02 },
  },
  livroOhara: {
    nome: 'Livro de Ohara', tipo: 'offhand', sprite: 22623, heroi: 'robin',
    stats: { atkPct: 0.04, critAdd: 0.02, berries: 0.02 },
  },
  sungaFranky: {
    nome: 'Sunga do Franky', tipo: 'calca', sprite: 61719, heroi: 'franky',
    stats: { hpPct: 0.07, reducao: 0.02 },
  },
  soulSolid: {
    nome: 'Soul Solid', tipo: 'arma', sprite: 9496, heroi: 'brook',
    stats: { atkPct: 0.05, velPct: 0.04 },
  },
  colarAce: {
    nome: 'Colar de Contas do Ace', tipo: 'colar', sprite: 62092, heroi: 'ace',
    stats: { atkPct: 0.05, critAdd: 0.02 },
  },
  gryphon: {
    nome: 'Gryphon', tipo: 'arma', sprite: 22624, heroi: 'shanks',
    stats: { atkPct: 0.08, critAdd: 0.02 },
  },
  anelVivi: {
    nome: 'Anel Real de Alabasta', tipo: 'anel', sprite: 52445, heroi: 'vivi',
    stats: { hpPct: 0.03, berries: 0.05 },
  },
  oculosCoby: {
    nome: 'Óculos do Coby', tipo: 'capacete', sprite: 22492, heroi: 'coby',
    stats: { hpPct: 0.05, reducao: 0.015, velPct: 0.01 },
  },
};

for (const def of Object.values(BASES)) {
  def.tipo = TIPO_ANTIGO[def.tipo] ?? def.tipo;
  delete def.classe;
}

export const CHANCE_DROP = 0.06;
export const CHANCE_EXCLUSIVO_CHEFE = 0.06;

export const BAU = { inicial: 60, passo: 10, maximo: 120, custoBase: 400, fator: 2.4 };

export const MODOS_AUTO = {
  guardar: 'Guardar',
  vender: 'Vender',
};

export const MATERIAIS = {
  cobre: { nome: 'Lingote de Cobre', sprite: 28024 },
  ferro: { nome: 'Lingote de Ferro', sprite: 28026 },
  aco: { nome: 'Lingote de Aço', sprite: 28028 },
  ouro: { nome: 'Lingote de Ouro', sprite: 'ouro_lingote' },
  titanio: { nome: 'Lingote de Titânio', sprite: 28030 },
};
export const ORDEM_MATERIAIS = ['cobre', 'ferro', 'aco', 'ouro', 'titanio'];

export const CHANCE_MATERIAL = 0.05;
export const ILHAS_POR_MATERIAL = 2;

export const REFINO_MAX = 15;
export const BONUS_REFINO = 0.06;
export const CHANCE_REFINO = [1, 1, 1, 0.9, 0.85, 0.8, 0.7, 0.65, 0.6, 0.5, 0.45, 0.4, 0.35, 0.3, 0.25];
export const QTD_LINGOTE_REFINO = (nv) => 3 + nv;
export const MATERIAIS_REFINO = ORDEM_MATERIAIS.flatMap((m) => [3, 5, 8].map((q) => ({ [m]: q })));

export const MATERIAIS_REFORJA = {
  incomum: { ferro: 1 },
  raro: { ferro: 2 },
  lendario: { aco: 2 },
  imortal: { aco: 3, ouro: 1 },
  arcana: { ouro: 3 },
  alem: { ouro: 4, titanio: 1 },
  celestial: { titanio: 2 },
  divino: { titanio: 3 },
  cosmico: { titanio: 5 },
};

export const RECEITAS = {
  simples: {
    nome: 'Simples',
    materiais: { cobre: 12 },
    berries: 60, fatorPreco: 1,
    pesos: { comum: 50, incomum: 30, raro: 15, lendario: 5 },
  },
  reforcada: {
    nome: 'Reforçada',
    materiais: { cobre: 15, ferro: 6 },
    berries: 150, fatorPreco: 4,
    pesos: { raro: 65, lendario: 28, imortal: 7 },
  },
  obraPrima: {
    nome: 'Obra-prima',
    materiais: { ferro: 12, aco: 5 },
    berries: 400, fatorPreco: 15,
    pesos: { lendario: 70, imortal: 25, arcana: 5 },
  },
  lendaria: {
    nome: 'Lendária',
    materiais: { ouro: 12, titanio: 4 },
    berries: 1000, fatorPreco: 60,
    pesos: { imortal: 70, arcana: 30 },
    exclusivo: 0.15,
  },
};

export const grauItem = (raridade) => ORDEM_RARIDADE.indexOf(raridade) + 1;
