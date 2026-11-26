import { SETS } from './sets.js';

export const MULT_PRECO_NPC_EQUIP = 1;
export const MULT_PRECO_NPC_ARMA = 1.3;

export const SEMENTE_VERSAO_RMT = 2;

export const COR_RAR_PERGAMINHO = {
  comum: '#4a3525',
  incomum: '#1d6b34',
  raro: '#1558a8',
  lendario: '#b45309',
  imortal: '#b42318',
  arcana: '#6d28d9',
  alem: '#0f766e',
  celestial: '#8a6100',
  divino: '#9a4e00',
  cosmico: '#a21caf',
};

export const NPCS_ILHAS = [
  { setId: 'foosha', npcNome: 'Makino', loja: 'Taberna & Suprimentos de Foosha', foodId: 'opCoxaDeCarne' },
  { setId: 'shells', npcNome: 'Intendente Naval', loja: 'Quartel de Suprimentos', foodId: 'opOnigiri' },
  { setId: 'samui', npcNome: 'Caçador da Neve', loja: 'Posto dos Picos Nevados', foodId: 'opBanana' },
  { setId: 'orange', npcNome: 'Prefeito Boodle', loja: 'Mercado do Porto', foodId: 'opPedacoDeCarne' },
  { setId: 'raros', npcNome: 'Gaimon', loja: 'Baú da Floresta Rara', foodId: 'opUva' },
  { setId: 'syrup', npcNome: 'Ferreiro da Encosta', loja: 'Oficina de Vila Syrup', foodId: 'opMaca' },
  { setId: 'baratie', npcNome: 'Patty & Carne', loja: 'Despensa & Arsenal do Baratie', foodId: 'opBifePrime' },
  { setId: 'arlong', npcNome: 'Genzo', loja: 'Armazém de Cocoyasi', foodId: 'opLaranja' },
  { setId: 'kumo', npcNome: 'Mercador das Teias', loja: 'Acampamento da Costa', foodId: 'opCaudaDeCobra' },
  { setId: 'loguetown', npcNome: 'Ipponmatsu', loja: 'Loja de Armas de Loguetown', foodId: 'opGrandePedacoDeCarne' },
].map((n) => ({
  ...n,
  ilha: SETS[n.setId]?.zona ?? n.setId,
  icone: `assets/equip/bau_${n.setId}.png`,
}));

export const NPC_POR_SET = Object.fromEntries(NPCS_ILHAS.map((n) => [n.setId, n]));

export const NAMI_MERCHANT = {
  nome: 'Nami',
  titulo: 'Navegadora & Mercadora',
  artePersonagem: 'assets/ui/npc_nami_personagem.png',
  fundoEstande: 'assets/ui/navio_cabine.webp',
  retrato: 'assets/icones_cards/nami.webp',
  falasPorIlha: {
    foosha: [
      'Bem-vindo ao meu estande! Aqui em Ilha Dawn eu separei os equipamentos comuns da Makino e muita coxa de carne pra viagem.',
      'Equipamento raro é só contra chefes ou lá no RMT, mas para sair de Vila Foosha bem equipado, meu preço é imbatível!',
    ],
    shells: [
      'Consegui uns suprimentos de Shells Town direto do quartel… sem ninguém perceber, claro! Que tal renovar o set?',
      'Os Onigiris daqui são ótimos para aguentar o machado do Morgan. Leva um pacote de 10 e ganha fôlego extra!',
    ],
    samui: [
      'Que frio congelante em Samui! Pelo menos as peles comuns e bananas daqui mantêm a tripulação de pé.',
      'Se deixar o estoque de comida zerar no gelo, eu cobro taxa de resgate, hein? Aproveita agora!',
    ],
    orange: [
      'Orange Town ainda tem marcas do circo do Buggy, então trouxe armaduras comuns e carne fresca para o bando.',
      'Cada Berry gasto no meu balcão volta em poder pro time — confia na sua navegadora!',
    ],
    raros: [
      'Até na Ilha dos Animais Raros eu abro meu bazar! Uvas frescas e equipamentos comuns direto do baú do Gaimon.',
      'Para quem quer farmar tranquilo antes de desafios maiores, esse set comum faz toda a diferença.',
    ],
    syrup: [
      'Direto da oficina da encosta de Vila Syrup: aço comum revisado e maçãs fresquinhas para o convés!',
      'Não economize na defesa contra o Bando Gato Preto — Berries sempre dá pra juntar mais depois!',
    ],
    baratie: [
      'O Bife Prime do Baratie quase faz o Sanji chorar de emoção… consegui um lote inteiro pro meu estande!',
      'Armadura comum da cozinha + arma afiada = zero desculpas para cair na luta contra o Don Krieg.',
    ],
    arlong: [
      'Das Ilhas Conomi só levo o melhor: as laranjas mais doces de Cocoyasi e o equipamento que o Genzo separou.',
      'Meu pomar não está à venda, viu?! Mas as laranjas de batalha e o set comum estão com desconto de amiga.',
    ],
    kumo: [
      'Kumo Island é cheia de emboscadas… ainda bem que garanti caudas de cobra e peças comuns no estoque.',
      'Olho no Log Pose e mão firme na carteira: pega uma arma comum antes de avançar pelas teias!',
    ],
    loguetown: [
      'Última parada antes da Grand Line! O Ipponmatsu me deixou revender o aço comum de Loguetown aqui no balcão.',
      'Grande Pedaço de Carne e kit completo — quem sai daqui bem equipado entra na Grand Line lucrando!',
    ],
  },
  falasExtras: [
    'Comércio limpo, sem juros abusivos… só uma humilde comissão de navegadora de 300% — brincadeirinha! Hehe.',
    'Lembrando: no meu estande só entram peças Common, armas comuns e Foods iniciais das ilhas que você já liberou.',
    'Meu Log Pose nunca falha e meu faro pra Berries também não! Clique na ilha acima para ver o estoque local.',
  ],
  falasBloqueada: [
    'Ei, capitão! Ainda não desbloqueamos {ilha} no mapa. {motivo} — negócios são negócios!',
    'Calma lá com os Berries! Primeiro libere {ilha} ({motivo}) e eu abro esse carregamento para você.',
  ],
  falasCompraEquip: [
    'Hehe, negócio fechado! {item} é seu — {preco} direto pro meu cofre… digo, pro tesouro do bando!',
    'Ótima escolha, capitão! {item} (Common) já foi pra sua mochila por {preco}.',
  ],
  falasCompraFood: [
    'Prontinho: {qtd}× {food} por {preco}! Só não deixe o Luffy devorar tudo antes do próximo chefe!',
    'Estoque reforçado! {qtd}× {food} garantidos por {preco}. Bom apetite pra tripulação!',
  ],
  falasErro: {
    berries: 'Sem Berries suficientes no bolso, capitão! Vai farmar mais piratas e volta no meu balcão!',
    mochila: 'Sua mochila está lotada! Venda ou desmanche algo antes de comprar mais equipamentos comigo.',
    bloqueada: 'Nada feito! Essa ilha ainda está trancada na nossa rota de navegação.',
  },
};

export const RMT_CONFIG = {
  taxaPct: 0.05,
  precoMinBrl: 1,
  precoMaxBrl: 50000,
  minBerries: 1000,
  saldoInicialBrl: 0,
};

export const MERCADO_BERRIES = {
  taxaPct: 0.10,
  faixa: [0.5, 1.5],
  fatorMercador: [0.9, 1.3],
  ofertasPorIlha: 6,
  pesos: { raro: 40, lendario: 35, imortal: 20, arcana: 5 },
  reporMs: 6 * 3600 * 1000,
  limitePorIlhaTipo: 5,
};

export const CATEGORIAS_RMT = [
  { id: 'equipamento', nome: 'Equipamentos' },
  { id: 'arma', nome: 'Armas' },
  { id: 'gema', nome: 'Gemas' },
  { id: 'berries', nome: 'Berries' },
  { id: 'personagem', nome: 'Personagens' },
];

export const MODELOS_OFERTAS_RMT = [
  { chave: 'seed_arm_foosha_c', categoria: 'equipamento', base: 'setFooshaPeitoral', setId: 'foosha', raridade: 'comum', refino: 0, precoBrl: 2.50, vendedor: 'DadanStore' },
  { chave: 'seed_arm_foosha_i', categoria: 'equipamento', base: 'setFooshaPeitoral', setId: 'foosha', raridade: 'incomum', refino: 2, precoBrl: 5.90, vendedor: 'FooshaGear' },
  { chave: 'seed_arm_foosha_r', categoria: 'equipamento', base: 'setFooshaPeitoral', setId: 'foosha', raridade: 'raro', refino: 4, precoBrl: 11.90, vendedor: 'BandidoLider' },

  { chave: 'seed_arm_shells_i', categoria: 'equipamento', base: 'chefeShellsPeitoral', setId: 'shells', raridade: 'incomum', refino: 0, precoBrl: 8.90, vendedor: 'Recruta153' },
  { chave: 'seed_arm_shells_r', categoria: 'equipamento', base: 'chefeShellsPeitoral', setId: 'shells', raridade: 'raro', refino: 2, precoBrl: 14.90, vendedor: 'CapitãoMorgan' },
  { chave: 'seed_arm_shells_l', categoria: 'equipamento', base: 'chefeShellsPeitoral', setId: 'shells', raridade: 'lendario', refino: 5, precoBrl: 29.90, vendedor: 'QuartelShells' },

  { chave: 'seed_arm_baratie_r', categoria: 'equipamento', base: 'chefeBaratiePeitoral', setId: 'baratie', raridade: 'raro', refino: 3, precoBrl: 24.90, vendedor: 'FrotaKrieg' },
  { chave: 'seed_arm_baratie_l', categoria: 'equipamento', base: 'chefeBaratiePeitoral', setId: 'baratie', raridade: 'lendario', refino: 6, precoBrl: 44.90, vendedor: 'WootzSteel' },
  { chave: 'seed_arm_baratie_m', categoria: 'equipamento', base: 'chefeBaratiePeitoral', setId: 'baratie', raridade: 'imortal', refino: 8, precoBrl: 74.90, vendedor: 'ChefZeff' },

  { chave: 'seed_arm_logue_l', categoria: 'equipamento', base: 'chefeLoguetownPeitoral', setId: 'loguetown', raridade: 'lendario', refino: 5, precoBrl: 54.90, vendedor: 'BaseLogue' },
  { chave: 'seed_arm_logue_m', categoria: 'equipamento', base: 'chefeLoguetownPeitoral', setId: 'loguetown', raridade: 'imortal', refino: 7, precoBrl: 84.90, vendedor: 'ComodoroSmoker' },
  { chave: 'seed_arm_logue_a', categoria: 'equipamento', base: 'chefeLoguetownPeitoral', setId: 'loguetown', raridade: 'arcana', refino: 9, precoBrl: 129.90, vendedor: 'CaçadorBranco' },

  { chave: 'seed_cap_syrup_r', categoria: 'equipamento', base: 'setSyrupCapacete', setId: 'syrup', raridade: 'raro', refino: 3, precoBrl: 14.90, vendedor: 'KayaShop' },
  { chave: 'seed_cap_syrup_l', categoria: 'equipamento', base: 'setSyrupCapacete', setId: 'syrup', raridade: 'lendario', refino: 5, precoBrl: 24.90, vendedor: 'BlackCatClub' },
  { chave: 'seed_cap_orange_l', categoria: 'equipamento', base: 'chefeOrangeCapacete', setId: 'orange', raridade: 'lendario', refino: 4, precoBrl: 27.90, vendedor: 'PicadeiroSul' },
  { chave: 'seed_cap_orange_m', categoria: 'equipamento', base: 'chefeOrangeCapacete', setId: 'orange', raridade: 'imortal', refino: 6, precoBrl: 49.90, vendedor: 'BuggyDelivery' },

  { chave: 'seed_cal_arlong_r', categoria: 'equipamento', base: 'chefeArlongCalca', setId: 'arlong', raridade: 'raro', refino: 3, precoBrl: 19.90, vendedor: 'PraiaCocoyasi' },
  { chave: 'seed_cal_arlong_l', categoria: 'equipamento', base: 'chefeArlongCalca', setId: 'arlong', raridade: 'lendario', refino: 5, precoBrl: 34.90, vendedor: 'HomemPeixe' },
  { chave: 'seed_cal_arlong_m', categoria: 'equipamento', base: 'chefeArlongCalca', setId: 'arlong', raridade: 'imortal', refino: 7, precoBrl: 59.90, vendedor: 'ArlongPark' },

  { chave: 'seed_ace_orange_r', categoria: 'equipamento', base: 'chefeOrangeAcessorio', setId: 'orange', raridade: 'raro', refino: 2, precoBrl: 12.90, vendedor: 'CircoBuggy' },
  { chave: 'seed_ace_orange_l', categoria: 'equipamento', base: 'chefeOrangeAcessorio', setId: 'orange', raridade: 'lendario', refino: 5, precoBrl: 24.90, vendedor: 'BaraBaraShop' },

  { chave: 'seed_emb_arlong_r', categoria: 'equipamento', base: 'setArlongEmblema', setId: 'arlong', raridade: 'raro', refino: 3, precoBrl: 16.90, vendedor: 'ConomiGuild' },
  { chave: 'seed_emb_arlong_l', categoria: 'equipamento', base: 'setArlongEmblema', setId: 'arlong', raridade: 'lendario', refino: 5, precoBrl: 31.90, vendedor: 'SolTritao' },

  { chave: 'seed_ar_foosha_i', categoria: 'arma', base: 'chefeFooshaArma', setId: 'foosha', raridade: 'incomum', refino: 0, precoBrl: 6.90, vendedor: 'MarujoEast' },
  { chave: 'seed_ar_foosha_r', categoria: 'arma', base: 'chefeFooshaArma', setId: 'foosha', raridade: 'raro', refino: 3, precoBrl: 12.90, vendedor: 'BandoAlvida' },
  { chave: 'seed_ar_foosha_l', categoria: 'arma', base: 'chefeFooshaArma', setId: 'foosha', raridade: 'lendario', refino: 5, precoBrl: 24.90, vendedor: 'FerroAlvida' },

  { chave: 'seed_ar_samui_r', categoria: 'arma', base: 'chefeSamuiArma', setId: 'samui', raridade: 'raro', refino: 3, precoBrl: 19.90, vendedor: 'FerreiroSamui' },
  { chave: 'seed_ar_samui_l', categoria: 'arma', base: 'chefeSamuiArma', setId: 'samui', raridade: 'lendario', refino: 6, precoBrl: 34.90, vendedor: 'EspadachimNorte' },
  { chave: 'seed_ar_samui_m', categoria: 'arma', base: 'chefeSamuiArma', setId: 'samui', raridade: 'imortal', refino: 8, precoBrl: 64.90, vendedor: 'DojoTashigi' },

  { chave: 'seed_ar_arlong_l', categoria: 'arma', base: 'chefeArlongArma', setId: 'arlong', raridade: 'lendario', refino: 5, precoBrl: 49.90, vendedor: 'SerraAzul' },
  { chave: 'seed_ar_arlong_m', categoria: 'arma', base: 'chefeArlongArma', setId: 'arlong', raridade: 'imortal', refino: 8, precoBrl: 79.90, vendedor: 'ParkConomi' },
  { chave: 'seed_ar_arlong_a', categoria: 'arma', base: 'chefeArlongArma', setId: 'arlong', raridade: 'arcana', refino: 10, precoBrl: 124.90, vendedor: 'MestreArlong' },

  { chave: 'seed_ar_logue_m', categoria: 'arma', base: 'chefeLoguetownArma', setId: 'loguetown', raridade: 'imortal', refino: 7, precoBrl: 89.90, vendedor: 'MarinhaQG' },
  { chave: 'seed_ar_logue_a', categoria: 'arma', base: 'chefeLoguetownArma', setId: 'loguetown', raridade: 'arcana', refino: 9, precoBrl: 139.90, vendedor: 'LogueArsenal' },

  { chave: 'seed_gm_1', categoria: 'gema', qtd: 50, precoBrl: 44.90, vendedor: 'TesouroEastBlue' },
  { chave: 'seed_gm_2', categoria: 'gema', qtd: 150, precoBrl: 129.00, vendedor: 'CofreGrandLine' },
  { chave: 'seed_gm_3', categoria: 'gema', qtd: 500, precoBrl: 399.00, vendedor: 'ReiDosMares' },

  { chave: 'seed_br_1', categoria: 'berries', qtd: 50000, precoBrl: 9.90, vendedor: 'MercadorNami' },
  { chave: 'seed_br_2', categoria: 'berries', qtd: 250000, precoBrl: 39.90, vendedor: 'CaravelaOuro' },
  { chave: 'seed_br_3', categoria: 'berries', qtd: 1000000, precoBrl: 129.90, vendedor: 'BancoAlabasta' },

  {
    chave: 'seed_pj_zoro_com',
    categoria: 'personagem',
    heroiId: 'zoro',
    nivel: 120,
    estrelas: 3,
    comEquipamento: true,
    precoBrl: 89.90,
    vendedor: 'DojoShimotsuki',
    pecas: [
      { slot: 'capacete', base: 'setOrangeCapacete', setId: 'orange', raridade: 'raro', refino: 4 },
      { slot: 'peitoral', base: 'setOrangePeitoral', setId: 'orange', raridade: 'raro', refino: 4 },
      { slot: 'calca', base: 'setOrangeCalca', setId: 'orange', raridade: 'raro', refino: 4 },
      { slot: 'arma', base: 'setOrangeArma', setId: 'orange', raridade: 'lendario', refino: 4 },
      { slot: 'acessorio', base: 'setOrangeAcessorio', setId: 'orange', raridade: 'raro', refino: 4 },
      { slot: 'emblema', base: 'setOrangeEmblema', setId: 'orange', raridade: 'raro', refino: 4 },
    ],
  },
  {
    chave: 'seed_pj_zoro_sem',
    categoria: 'personagem',
    heroiId: 'zoro',
    nivel: 60,
    estrelas: 1,
    comEquipamento: false,
    precoBrl: 29.90,
    vendedor: 'MercadorEast',
    pecas: [],
  },
  {
    chave: 'seed_pj_luffy_com',
    categoria: 'personagem',
    heroiId: 'luffy',
    nivel: 80,
    estrelas: 2,
    comEquipamento: true,
    precoBrl: 64.90,
    vendedor: 'VilaFoosha',
    pecas: [
      { slot: 'capacete', base: 'setFooshaCapacete', setId: 'foosha', raridade: 'incomum', refino: 3 },
      { slot: 'peitoral', base: 'setFooshaPeitoral', setId: 'foosha', raridade: 'raro', refino: 3 },
      { slot: 'calca', base: 'setFooshaCalca', setId: 'foosha', raridade: 'incomum', refino: 3 },
      { slot: 'arma', base: 'setFooshaArma', setId: 'foosha', raridade: 'raro', refino: 3 },
      { slot: 'acessorio', base: 'setFooshaAcessorio', setId: 'foosha', raridade: 'incomum', refino: 3 },
      { slot: 'emblema', base: 'setFooshaEmblema', setId: 'foosha', raridade: 'incomum', refino: 3 },
    ],
  },
  {
    chave: 'seed_pj_ace_com',
    categoria: 'personagem',
    heroiId: 'ace',
    nivel: 250,
    estrelas: 2,
    comEquipamento: true,
    precoBrl: 199.90,
    vendedor: 'DivisaoMobyDick',
    pecas: [
      { slot: 'capacete', base: 'setBaratieCapacete', setId: 'baratie', raridade: 'lendario', refino: 6 },
      { slot: 'peitoral', base: 'setBaratiePeitoral', setId: 'baratie', raridade: 'lendario', refino: 6 },
      { slot: 'arma', base: 'setBaratieArma', setId: 'baratie', raridade: 'imortal', refino: 6 },
      { slot: 'emblema', base: 'setBaratieEmblema', setId: 'baratie', raridade: 'lendario', refino: 6 },
    ],
  },
  {
    chave: 'seed_pj_mihawk_sem',
    categoria: 'personagem',
    heroiId: 'mihawk',
    nivel: 1,
    estrelas: 1,
    comEquipamento: false,
    precoBrl: 119.90,
    vendedor: 'IlhaKuraigana',
    pecas: [],
  },
  {
    chave: 'seed_pj_law_sem',
    categoria: 'personagem',
    heroiId: 'law',
    nivel: 180,
    estrelas: 2,
    comEquipamento: false,
    precoBrl: 54.90,
    vendedor: 'SubmarinoPolar',
    pecas: [],
  },
];
