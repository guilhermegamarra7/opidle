import { CHOQUE_ENEL } from './habilidades.js';
import { CLASSES, ELENCO, classeDe } from './balanceamento.js';
import { USAR_CARDS_COMO_ICONE } from './config.js';
import { temArteHeroi, iconeCardHeroi } from './cards_herois.js';
export { CLASSES };

export const PAPEIS = {
  tanque: { nome: 'Tanque', desc: 'Segura os golpes inimigos.' },
  dano: { nome: 'Dano', desc: 'Derruba os inimigos rápido.' },
  suporte: { nome: 'Suporte', desc: 'Mantém a tripulação de pé.' },
};

export const TRIPULANTES = {
  luffy: {
    id: 'luffy',
    nome: 'Monkey D. Luffy',
    curto: 'Luffy',
    papel: 'tanque',
    raridade: 'SSR',
    outfit: 49,
    atk: 5,
    hp: 150,
    intervalo: 1.2,
    alcance: 2,
    passo: 0.28,
    aggro: 5,
    custoBase: 8,
    golpe: { efeito: 6058, efeitoCritico: 6058 },
    habilidade: { nome: 'Corpo de Borracha', desc: 'Atrai a maioria dos ataques inimigos.' },
    retrato: 'assets/retratos/luffy.png',
  },
  zoro: {
    id: 'zoro',
    nome: 'Roronoa Zoro',
    curto: 'Zoro',
    papel: 'dano',
    raridade: 'SSR',
    outfit: 82,
    atk: 9,
    hp: 95,
    intervalo: 1.5,
    alcance: 1,
    passo: 0.3,
    aggro: 2,
    crit: 0.2,
    critMult: 2.5,
    custoBase: 12,
    golpe: { efeito: 970, efeitoCritico: 970 },
    habilidade: { nome: 'Santoryu', desc: '20% de chance de golpe crítico (x2,5).' },
    retrato: 'assets/retratos/zoro.png',
  },
  nami: {
    id: 'nami',
    nome: 'Nami',
    curto: 'Nami',
    papel: 'suporte',
    raridade: 'SR',
    outfit: 'nami_op',
    atk: 3,
    hp: 75,
    intervalo: 1.0,
    alcance: 4,
    passo: 0.3,
    aggro: 1,
    cura: { intervalo: 6, pct: 0.18 },
    bonusBerries: 0.15,
    custoBase: 10,
    golpe: { missil: 'op156', efeito: 'op12', efeitoCritico: 'op12' },
    habilidade: {
      nome: 'Clima-Tact',
      desc: 'Ataca de longe (4 tiles). A cada 6s cura o aliado mais ferido (18% do HP). +15% de chance de baú.',
    },
    retrato: 'assets/retratos/nami.png',
  },
  usopp: {
    id: 'usopp',
    nome: 'Usopp',
    curto: 'Usopp',
    papel: 'dano',
    raridade: 'SR',
    outfit: 73,
    atk: 6,
    hp: 70,
    intervalo: 1.3,
    alcance: 5,
    passo: 0.3,
    aggro: 1,
    crit: 0.25,
    critMult: 2,
    custoBase: 11,
    golpe: { missil: 'op195', efeito: 953, efeitoCritico: 1394 },
    habilidade: { nome: 'Atirador', desc: 'Ataca de 5 tiles com a estilingue. 25% de crítico (x2).' },
    retrato: 'assets/retratos/usopp.png',
  },
  sanji: {
    id: 'sanji',
    nome: 'Sanji',
    curto: 'Sanji',
    papel: 'dano',
    raridade: 'SR',
    outfit: 185,
    atk: 8,
    hp: 100,
    intervalo: 1.0,
    alcance: 1,
    passo: 0.27,
    aggro: 2,
    crit: 0.15,
    critMult: 2.2,
    custoBase: 12,
    golpe: { efeito: 1025, efeitoCritico: 1025 },
    habilidade: { nome: 'Diable Jambe', desc: 'Chutes rápidos. 15% de crítico em chamas (x2,2).' },
    retrato: 'assets/retratos/sanji.png',
  },
  chopper: {
    id: 'chopper',
    nome: 'Tony Tony Chopper',
    curto: 'Chopper',
    papel: 'suporte',
    raridade: 'SR',
    outfit: 4241,
    atk: 3,
    hp: 90,
    intervalo: 1.2,
    alcance: 1,
    passo: 0.3,
    aggro: 2,
    cura: { intervalo: 5, pct: 0.15 },
    custoBase: 10,
    golpe: { efeito: 956, efeitoCritico: 1025 },
    habilidade: { nome: 'Médico de bordo', desc: 'A cada 5s cura o aliado mais ferido (15% do HP).' },
    retrato: 'assets/retratos/chopper.png',
  },
  robin: {
    id: 'robin',
    nome: 'Nico Robin',
    curto: 'Robin',
    papel: 'dano',
    raridade: 'SR',
    outfit: 'robin_op',
    atk: 7,
    hp: 75,
    intervalo: 1.4,
    alcance: 3,
    passo: 0.3,
    aggro: 1,
    crit: 0.1,
    critMult: 2,
    custoBase: 11,
    golpe: { efeito: 1124, efeitoCritico: 1125 },
    habilidade: { nome: 'Hana Hana no Mi', desc: 'Braços brotam no alvo a 3 tiles de distância.' },
    retrato: 'assets/retratos/robin.png',
  },
  franky: {
    id: 'franky',
    nome: 'Franky',
    curto: 'Franky',
    papel: 'tanque',
    raridade: 'SR',
    outfit: 666,
    atk: 6,
    hp: 160,
    intervalo: 1.5,
    alcance: 1,
    passo: 0.32,
    aggro: 4,
    custoBase: 11,
    golpe: { efeito: 6058, efeitoCritico: 1394 },
    habilidade: { nome: 'Ciborgue', desc: 'Muito HP e bate de perto (Strong Hammer). Atrai golpes.' },
    retrato: 'assets/retratos/franky.png',
  },
  brook: {
    id: 'brook',
    nome: 'Brook',
    curto: 'Brook',
    papel: 'dano',
    raridade: 'SR',
    outfit: 296,
    atk: 7,
    hp: 80,
    intervalo: 0.9,
    alcance: 1,
    passo: 0.26,
    aggro: 1,
    crit: 0.1,
    critMult: 2,
    custoBase: 11,
    golpe: { efeito: 970, efeitoCritico: 1876, efeitoDir: [988, 989, 988, -989], desvioDir: [[0, -32], [32, 0], [0, 32], [-32, 0]], filtroDir: 'hue-rotate(90deg) saturate(1.3)' },
    habilidade: { nome: 'Soul King', desc: 'Espadachim veloz: o ataque mais rápido da tripulação.' },
    retrato: 'assets/retratos/brook.png',
  },
  jinbe: {
    id: 'jinbe',
    nome: 'Jinbe',
    curto: 'Jinbe',
    papel: 'tanque',
    raridade: 'SR',
    outfit: 1792,
    atk: 6,
    hp: 170,
    intervalo: 1.4,
    alcance: 1,
    passo: 0.32,
    aggro: 4,
    custoBase: 12,
    golpe: { efeito: 6058, efeitoCritico: 6058 },
    habilidade: { nome: 'Karatê Homem-Peixe', desc: 'O tanque mais resistente. Atrai golpes.' },
    retrato: 'assets/retratos/jinbe.png',
  },
  ace: {
    id: 'ace',
    nome: 'Portgas D. Ace',
    curto: 'Ace',
    papel: 'dano',
    raridade: 'SSR',
    outfit: 528,
    atk: 11,
    hp: 110,
    intervalo: 1.4,
    alcance: 3,
    passo: 0.28,
    aggro: 2,
    crit: 0.15,
    critMult: 2,
    custoBase: 14,
    golpe: { missil: 560, efeito: 6981, efeitoCritico: 6981 },
    habilidade: { nome: 'Hiken', desc: 'Punho de fogo a 3 tiles. 15% de crítico (x2).' },
    retrato: 'assets/retratos/ace.png',
  },
  shanks: {
    id: 'shanks',
    nome: 'Shanks',
    curto: 'Shanks',
    papel: 'dano',
    raridade: 'SSR',
    outfit: 1758,
    atk: 13,
    hp: 140,
    intervalo: 1.5,
    alcance: 1,
    passo: 0.28,
    aggro: 3,
    crit: 0.25,
    critMult: 2.5,
    custoBase: 16,
    golpe: { efeito: 2578, efeitoCritico: 1025 },
    habilidade: { nome: 'Haki do Rei', desc: 'O golpe mais forte. 25% de crítico (x2,5).' },
    retrato: 'assets/retratos/shanks.png',
  },
  vivi: {
    id: 'vivi',
    nome: 'Nefertari Vivi',
    curto: 'Vivi',
    papel: 'suporte',
    raridade: 'R',
    outfit: 'vivi_op',
    atk: 3,
    hp: 65,
    intervalo: 1.1,
    alcance: 4,
    passo: 0.3,
    aggro: 1,
    cura: { intervalo: 8, pct: 0.1 },
    bonusBerries: 0.1,
    custoBase: 8,
    golpe: { missil: 'op214', efeito: 970, efeitoCritico: 970 },
    habilidade: { nome: 'Princesa de Alabasta', desc: 'Cura leve a cada 8s e +10% de chance de baú.' },
    retrato: 'assets/retratos/vivi.png',
  },
  bonney: {
    id: 'bonney',
    nome: 'Jewelry Bonney',
    curto: 'Bonney',
    papel: 'dano',
    raridade: 'SR',
    outfit: 482,
    atk: 7,
    hp: 85,
    intervalo: 1.1,
    alcance: 1,
    passo: 0.28,
    aggro: 2,
    crit: 0.15,
    critMult: 2.0,
    custoBase: 10,
    golpe: { efeito: 6058, efeitoCritico: 6058 },
    habilidade: { nome: 'Distorção Etária', desc: 'Atordoa inimigos em área e recupera a tripulação com banquetes.' },
    retrato: 'assets/retratos/bonney.png',
  },
  law: {
    id: 'law',
    nome: 'Trafalgar D. Water Law',
    curto: 'Law',
    papel: 'dano',
    raridade: 'SSR',
    outfit: 350,
    atk: 8,
    hp: 90,
    intervalo: 1.2,
    alcance: 1,
    passo: 0.28,
    aggro: 2,
    crit: 0.2,
    critMult: 2.2,
    custoBase: 12,
    golpe: { efeito: 970, efeitoCritico: 1025 },
    habilidade: { nome: 'Room & Shambles', desc: 'Cria campos espaciais, corta à distância e acelera os aliados.' },
    retrato: 'assets/retratos/law.png',
  },
  kid: {
    id: 'kid',
    nome: 'Eustass "Captain" Kid',
    curto: 'Kid',
    papel: 'tanque',
    raridade: 'SSR',
    outfit: 600,
    atk: 7,
    hp: 160,
    intervalo: 1.5,
    alcance: 2,
    passo: 0.32,
    aggro: 5,
    custoBase: 12,
    golpe: { missil: 158, efeito: 970, efeitoCritico: 1025 },
    habilidade: { nome: 'Magnetismo Brutal', desc: 'Atrai projéteis de sucata, esmaga com Punk Gibson e reduz dano.' },
    retrato: 'assets/retratos/kid.png',
  },
  killer: {
    id: 'killer',
    nome: 'Killer',
    curto: 'Killer',
    papel: 'dano',
    raridade: 'SR',
    outfit: 'killer_op',
    atk: 8,
    hp: 80,
    intervalo: 0.9,
    alcance: 1,
    passo: 0.25,
    aggro: 2,
    crit: 0.22,
    critMult: 2.0,
    custoBase: 10,
    golpe: { efeito: 970, efeitoCritico: 1025 },
    habilidade: { nome: 'Dança das Foices', desc: 'Ataques acrobáticos ultra-velozes e ondas cortantes sônicas.' },
    retrato: 'assets/retratos/killer.png',
  },
  mihawk: {
    id: 'mihawk',
    nome: 'Dracule Mihawk',
    curto: 'Mihawk',
    papel: 'dano',
    raridade: 'SSR',
    outfit: 1051,
    atk: 12,
    hp: 105,
    intervalo: 1.6,
    alcance: 1,
    passo: 0.3,
    aggro: 3,
    crit: 0.3,
    critMult: 3.0,
    custoBase: 15,
    golpe: { efeito: 970, efeitoCritico: 1876 },
    habilidade: { nome: 'Espada Negra Yoru', desc: 'Lâminas esmeralda cortadoras de galeões e críticos implacáveis (x3).' },
    retrato: 'assets/retratos/mihawk.png',
  },
  enel: {
    id: 'enel',
    nome: 'God Enel',
    curto: 'Enel',
    papel: 'dano',
    raridade: 'SSR',
    outfit: 1074,
    atk: 11,
    hp: 75,
    intervalo: 1.4,
    alcance: 5,
    passo: 0.3,
    aggro: 1,
    custoBase: 15,
    golpe: { missil: 519, efeito: 52, efeitoCritico: 52, choque: CHOQUE_ENEL },
    habilidade: { nome: 'Julgamento Divino', desc: 'Dispara raios celestes devastadores (El Thor) com alcance colossal.' },
    retrato: 'assets/retratos/enel.png',
  },
  reiju: {
    id: 'reiju',
    nome: 'Vinsmoke Reiju',
    curto: 'Reiju',
    papel: 'suporte',
    raridade: 'SR',
    outfit: 2059,
    atk: 5,
    hp: 85,
    intervalo: 1.1,
    alcance: 1,
    passo: 0.26,
    aggro: 1,
    cura: { intervalo: 6, pct: 0.2 },
    custoBase: 10,
    golpe: { efeito: 2842, efeitoCritico: 2849 },
    habilidade: { nome: 'Poison Pink', desc: 'Absorve venenos, cura a tripulação e desfere chutes Germa.' },
    retrato: 'assets/retratos/reiju.png',
  },
  krieg: {
    id: 'krieg',
    nome: 'Don Krieg',
    curto: 'Krieg',
    papel: 'tanque',
    raridade: 'SR',
    outfit: 'krieg_op',
    atk: 5,
    hp: 140,
    intervalo: 1.6,
    alcance: 2,
    passo: 0.35,
    aggro: 4,
    custoBase: 10,
    golpe: { efeito: 29, efeitoCritico: 7 },
    habilidade: { nome: 'Armadura Wootz', desc: 'Altíssima durabilidade, bombas venenosas MH5 e lança flamejante.' },
    retrato: 'assets/retratos/krieg.png',
  },
};

const ESTILOS = {
  espadachim: { papel: 'dano', atk: 1.15, hp: 0.95, intervalo: 1.3, alcance: 1, passo: 0.28, aggro: 2, crit: 0.2, critMult: 2.3, golpe: { efeito: 287, efeitoCritico: 1876 } },
  lutador: { papel: 'dano', atk: 1, hp: 1.05, intervalo: 1.1, alcance: 1, passo: 0.27, aggro: 2, crit: 0.12, critMult: 2, golpe: { efeito: 1025, efeitoCritico: 1069 } },
  atirador: { papel: 'dano', atk: 0.85, hp: 0.75, intervalo: 1.3, alcance: 5, passo: 0.3, aggro: 1, crit: 0.22, critMult: 2, golpe: { missil: 510, efeito: 1394 } },
  usuario: { papel: 'dano', atk: 1, hp: 0.85, intervalo: 1.3, alcance: 3, passo: 0.29, aggro: 1, crit: 0.1, critMult: 2, golpe: { missil: 299, efeito: 1296 } },
  tanque: { papel: 'tanque', atk: 0.7, hp: 1.6, intervalo: 1.5, alcance: 1, passo: 0.32, aggro: 4, golpe: { efeito: 1009 } },
  suporte: { papel: 'suporte', atk: 0.5, hp: 0.85, intervalo: 1.1, alcance: 3, passo: 0.3, aggro: 1, cura: { intervalo: 7, pct: 0.14 }, golpe: { efeito: 1883 } },
};

const BASE_RARIDADE = {
  R: { atk: 6, hp: 80, custo: 8 },
  SR: { atk: 7.5, hp: 95, custo: 10 },
  SSR: { atk: 10, hp: 115, custo: 13 },
};

const pct = (v) => `${Math.round(v * 100)}%`;
const virgula = (v) => String(v).replace('.', ',');

function descricao(d) {
  const partes = [];
  if (d.papel === 'tanque') partes.push('Muito HP. Atrai a maioria dos ataques inimigos.');
  if (d.alcance > 1) partes.push(`Ataca de ${d.alcance} tiles.`);
  if (d.crit) partes.push(`${pct(d.crit)} de crítico (x${virgula(d.critMult)}).`);
  if (d.cura) partes.push(`A cada ${d.cura.intervalo}s cura o aliado mais ferido (${pct(d.cura.pct)} do HP).`);
  if (d.bonusBerries) partes.push(`+${pct(d.bonusBerries)} de chance de baú.`);
  return partes.join(' ');
}

function heroi({ id, estilo, raridade, traco, retrato = id, ...ajustes }) {
  ajustes.estilo = estilo;
  ajustes.traco = traco;
  const { atk, hp, ...regras } = ESTILOS[estilo];
  const base = BASE_RARIDADE[raridade];
  const def = {
    id,
    raridade,
    ...regras,
    atk: Math.round(base.atk * atk * 10) / 10,
    hp: Math.round(base.hp * hp),
    custoBase: base.custo,
    retrato: `assets/retratos/${retrato}.png`,
    ...ajustes,
  };
  def.habilidade = { nome: traco, desc: descricao(def) };
  TRIPULANTES[id] = def;
}

heroi({ id: 'rayleigh', nome: 'Silvers Rayleigh', curto: 'Rayleigh', raridade: 'SSR', estilo: 'espadachim', outfit: 10131, traco: 'Rei das Trevas', crit: 0.25, golpe: { efeito: 970, efeitoCritico: 970 } });
heroi({ id: 'garp', nome: 'Monkey D. Garp', curto: 'Garp', raridade: 'SSR', estilo: 'lutador', outfit: 10113, traco: 'Herói da Marinha', hp: 140, golpe: { efeito: 6157, efeitoCritico: 1025 } });
heroi({ id: 'aokiji', nome: 'Aokiji (Kuzan)', curto: 'Aokiji', raridade: 'SSR', estilo: 'usuario', outfit: 7511, traco: 'Logia do Gelo', alcance: 1, golpe: { efeito: 7311, efeitoCritico: 7257 } });
heroi({ id: 'kizaru', nome: 'Kizaru (Borsalino)', curto: 'Kizaru', raridade: 'SSR', estilo: 'usuario', outfit: 863, traco: 'Logia da Luz', alcance: 2, intervalo: 1.1, golpe: { efeito: 1812, efeitoCritico: 1849 } });
heroi({ id: 'akainu', nome: 'Akainu (Sakazuki)', curto: 'Akainu', raridade: 'SSR', estilo: 'usuario', outfit: 7813, traco: 'Logia do Magma', golpe: { efeito: 6058, efeitoCritico: 7705 } });
heroi({ id: 'hancock', nome: 'Boa Hancock', curto: 'Hancock', raridade: 'SSR', estilo: 'usuario', outfit: 5760, traco: 'Imperatriz Pirata', alcance: 1, golpe: { efeito: 970, efeitoCritico: 1025 } });
heroi({ id: 'doflamingo', nome: 'Donquixote Doflamingo', curto: 'Doflamingo', raridade: 'SSR', estilo: 'usuario', outfit: 2322, traco: 'Ito Ito no Mi', alcance: 4, golpe: { efeito: 90065, efeitoCritico: 1025 } });
heroi({ id: 'blackbeard', nome: 'Marshall D. Teach', curto: 'Barba Negra', raridade: 'SSR', estilo: 'tanque', outfit: 2117, traco: 'Duas Akuma no Mi', golpe: { efeito: 1025, efeitoCritico: 2913 } });
heroi({ id: 'marco', nome: 'Marco, a Fênix', curto: 'Marco', raridade: 'SSR', estilo: 'suporte', outfit: 6852, traco: 'Chamas da Regeneração', atk: 6, hp: 120, alcance: 1, cura: { intervalo: 6, pct: 0.2 }, golpe: { efeito: 6803, efeitoCritico: 1025 } });
heroi({ id: 'uta', nome: 'Uta', curto: 'Uta', raridade: 'SSR', estilo: 'suporte', outfit: 7742, traco: 'Diva do Mundo', atk: 6, alcance: 4, bonusBerries: 0.15, golpe: { efeito: 7505, efeitoCritico: 7504 } });
heroi({ id: 'yamato', nome: 'Yamato', curto: 'Yamato', raridade: 'SSR', estilo: 'lutador', outfit: 10373, traco: 'Okuchi no Makami', alcance: 1, golpe: { efeito: 6058, efeitoCritico: 6058 } });
heroi({ id: 'crocodile', nome: 'Sir Crocodile', curto: 'Crocodile', raridade: 'SSR', estilo: 'usuario', outfit: 'crocodile_op', traco: 'Logia da Areia', alcance: 1, golpe: { efeito: 9, efeitoCritico: 1562, veneno: { mult: 0.3, duracao: 9 } } });
heroi({ id: 'luffy_ts', nome: 'Monkey D. Luffy (2 anos depois)', curto: 'Luffy TS', raridade: 'SSR', estilo: 'lutador', outfit: 'luffy_ts_op', traco: 'Haki do Rei', alcance: 2, hp: 135, golpe: { efeito: 5101, efeitoCritico: 5159 } });
heroi({ id: 'zoro_ts', nome: 'Roronoa Zoro (2 anos depois)', curto: 'Zoro TS', raridade: 'SSR', estilo: 'espadachim', outfit: 'zoro_ts_op', traco: 'Santoryu Ashura', crit: 0.25, critMult: 2.5, golpe: { efeito: 6058, efeitoCritico: 6058 } });
heroi({ id: 'sabo', nome: 'Sabo', curto: 'Sabo', raridade: 'SSR', estilo: 'lutador', outfit: 6587, traco: 'Mera Mera no Mi', alcance: 2, golpe: { efeito: 6058, efeitoCritico: 6638 } });

heroi({ id: 'kuma', nome: 'Bartholomew Kuma', curto: 'Kuma', raridade: 'SR', estilo: 'tanque', outfit: 479, traco: 'Nikyu Nikyu no Mi', golpe: { efeito: 956, efeitoCritico: 1260 } });
heroi({ id: 'brook_ts', nome: 'Brook (2 anos depois)', curto: 'Brook TS', raridade: 'SR', estilo: 'espadachim', outfit: 5128, traco: 'Rei das Almas', intervalo: 1, golpe: { efeito: 0 } });
heroi({ id: 'chopper_ts', nome: 'Tony Tony Chopper (2 anos depois)', curto: 'Chopper TS', raridade: 'SR', estilo: 'suporte', outfit: 5420, traco: 'Médico Monstro', alcance: 4, cura: { intervalo: 5, pct: 0.16 }, golpe: { missil: 524, efeito: 5697, efeitoCritico: 1396 } });
heroi({ id: 'franky_ts', nome: 'Franky (2 anos depois)', curto: 'Franky TS', raridade: 'SR', estilo: 'tanque', outfit: 2156, traco: 'General Franky', alcance: 2, golpe: { efeito: 956, efeitoCritico: 1394 } });
heroi({ id: 'nami_ts', nome: 'Nami (2 anos depois)', curto: 'Nami TS', raridade: 'SR', estilo: 'suporte', outfit: 5196, traco: 'Sorcery Clima-Tact', atk: 4, alcance: 4, bonusBerries: 0.15, cura: { intervalo: 7, pct: 0.15 }, golpe: { missil: 310, efeito: 'op12', efeitoCritico: 'op12', bolaPreta: true } });
heroi({ id: 'robin_ts', nome: 'Nico Robin (2 anos depois)', curto: 'Robin TS', raridade: 'SR', estilo: 'usuario', outfit: 'robin_ts_op', traco: 'Hana Hana no Mi', alcance: 3, golpe: { efeito: 1124, efeitoCritico: 1125 } });
heroi({ id: 'usopp_ts', nome: 'Usopp (2 anos depois)', curto: 'Usopp TS', raridade: 'SR', estilo: 'atirador', outfit: 5254, traco: 'Pop Greens', alcance: 6, golpe: { missil: 525, efeito: 953, efeitoCritico: 953, aCada: { n: 3, hab: 'usopp_ts.special_ammo' } } });
heroi({ id: 'sanji_ts', nome: 'Sanji (2 anos depois)', curto: 'Sanji TS', raridade: 'SR', estilo: 'lutador', outfit: 5854, traco: 'Diable Jambe', intervalo: 1, crit: 0.15, critMult: 2.2, golpe: { efeito: 16, efeitoCritico: 16 } });
heroi({ id: 'ivankov', nome: 'Emporio Ivankov', curto: 'Ivankov', raridade: 'SR', estilo: 'suporte', outfit: 3780, traco: 'Horu Horu no Mi', cura: { intervalo: 6, pct: 0.16 }, golpe: { efeito: 956, efeitoCritico: 5757 } });
heroi({ id: 'rob_lucci', nome: 'Rob Lucci', curto: 'Lucci', raridade: 'SR', estilo: 'lutador', outfit: 'rob_lucci_op', traco: 'Rokushiki', crit: 0.18, golpe: { efeito: 6058, efeitoCritico: 6058 } });
heroi({ id: 'kaku', nome: 'Kaku', curto: 'Kaku', raridade: 'SR', estilo: 'espadachim', outfit: 8144, traco: 'Yontoryu', alcance: 2, golpe: { efeito: 1278, efeitoCritico: 5404 } });
heroi({ id: 'smoker', nome: 'Smoker', curto: 'Smoker', raridade: 'SR', estilo: 'tanque', outfit: 'smoker_op', traco: 'Logia da Fumaça', alcance: 2, golpe: { efeito: 1606, efeitoCritico: 5145 } });
heroi({ id: 'moria', nome: 'Gecko Moria', curto: 'Moria', raridade: 'SR', estilo: 'usuario', outfit: 7635, traco: 'Kage Kage no Mi', alcance: 3, golpe: { efeito: 7436, efeitoCritico: 7436 } });
heroi({ id: 'jesus', nome: 'Jesus Burgess', curto: 'Burgess', raridade: 'SR', estilo: 'tanque', outfit: 3458, traco: 'Campeão', atk: 6, golpe: { efeito: 970, efeitoCritico: 970 } });
heroi({ id: 'bartolomeo', nome: 'Bartolomeo', curto: 'Bartolomeo', raridade: 'SR', estilo: 'tanque', outfit: 1003, traco: 'Bari Bari no Mi', alcance: 4, golpe: { missil: 350, efeito: 6058, efeitoCritico: 6058 } });
heroi({ id: 'hawkins', nome: 'Basil Hawkins', curto: 'Hawkins', raridade: 'SR', estilo: 'usuario', outfit: 571, traco: 'Previsão das Cartas', alcance: 3, golpe: { efeito: 970, efeitoCritico: 970 } });
heroi({ id: 'capone', nome: 'Capone "Gang" Bege', curto: 'Capone', raridade: 'SR', estilo: 'atirador', outfit: 1465, traco: 'Shiro Shiro no Mi', hp: 95, golpe: { missil: 510, efeito: 1394, efeitoCritico: 5927 } });
heroi({ id: 'carrot', nome: 'Carrot', curto: 'Carrot', raridade: 'SR', estilo: 'lutador', outfit: 6752, traco: 'Mink Coelho', intervalo: 0.9, passo: 0.24, golpe: { efeito: 6058, efeitoCritico: 6058, porOutfit: { 6761: { efeito: 6724, efeitoCritico: 6724 } } } });
heroi({ id: 'ryuma', nome: 'Ryuma', curto: 'Ryuma', raridade: 'SR', estilo: 'espadachim', outfit: 6126, traco: 'Lenda de Wano', crit: 0.25, golpe: { efeito: 287, efeitoCritico: 6232 } });
heroi({ id: 'urouge', nome: 'Urouge', curto: 'Urouge', raridade: 'SR', estilo: 'tanque', outfit: 'urouge_op', traco: 'Monge Louco', atk: 6, golpe: { efeito: 6058, efeitoCritico: 6058 } });
heroi({ id: 'drake', nome: 'X Drake', curto: 'Drake', raridade: 'SR', estilo: 'tanque', outfit: 'drake_op', traco: 'Ryu Ryu no Mi: Alossauro', golpe: { efeito: 6058, efeitoCritico: 6058 } });
heroi({ id: 'ichiji', nome: 'Vinsmoke Ichiji', curto: 'Ichiji', raridade: 'SR', estilo: 'lutador', outfit: 2082, traco: 'Sparking Red', golpe: { efeito: 6058, efeitoCritico: 6058 } });
heroi({ id: 'niji', nome: 'Vinsmoke Niji', curto: 'Niji', raridade: 'SR', estilo: 'lutador', outfit: 1943, traco: 'Dengeki Blue', intervalo: 0.95, golpe: { efeito: 5248, efeitoCritico: 5238 } });
heroi({ id: 'yonji', nome: 'Vinsmoke Yonji', curto: 'Yonji', raridade: 'SR', estilo: 'tanque', outfit: 1932, traco: 'Winch Green', golpe: { efeito: 6058, efeitoCritico: 6058 } });
heroi({ id: 'arlong', nome: 'Arlong', curto: 'Arlong', raridade: 'SR', estilo: 'lutador', outfit: 'arlong_op', traco: 'Homem-Peixe Serra', hp: 110, golpe: { efeito: 942, efeitoCritico: 1876 } });
heroi({ id: 'mr1', nome: 'Mr. 1 (Daz Bonez)', curto: 'Mr. 1', raridade: 'SR', estilo: 'espadachim', outfit: 3864, traco: 'Supa Supa no Mi', hp: 100 });
heroi({ id: 'mr2', nome: 'Mr. 2 Bon Clay', curto: 'Mr. 2', raridade: 'SR', estilo: 'lutador', outfit: 'mr2_op', traco: 'Okama Kenpo', golpe: { efeito: 6058, efeitoCritico: 6058 } });
heroi({ id: 'buggy', nome: 'Buggy, o Palhaço', curto: 'Buggy', raridade: 'SR', estilo: 'usuario', outfit: 'buggy_op', traco: 'Bara Bara no Mi', golpe: { missil: 133, efeito: 6058, efeitoCritico: 6058 } });
heroi({ id: 'kuro', nome: 'Capitão Kuro', curto: 'Kuro', raridade: 'SR', estilo: 'espadachim', outfit: 'kuro_op', traco: 'Shakushi', intervalo: 1, golpe: { efeito: 942, efeitoCritico: 1876 } });
heroi({ id: 'apoo', nome: 'Scratchmen Apoo', curto: 'Apoo', raridade: 'SR', estilo: 'usuario', outfit: 'apoo_op', traco: 'Oto Oto no Mi', alcance: 4, golpe: { efeito: 1157, efeitoCritico: 2397 } });
heroi({ id: 'ohm', nome: 'Ohm', curto: 'Ohm', raridade: 'SR', estilo: 'espadachim', outfit: 1424, traco: 'Eisen Dial', alcance: 2, golpe: { efeito: 287, efeitoCritico: 2340 } });

heroi({ id: 'kalifa', nome: 'Kalifa', curto: 'Kalifa', raridade: 'R', estilo: 'suporte', outfit: 8182, traco: 'Awa Awa no Mi', golpe: { efeito: 956, efeitoCritico: 7943 } });
heroi({ id: 'jabra', nome: 'Jabra', curto: 'Jabra', raridade: 'R', estilo: 'lutador', outfit: 7584, traco: 'Inu Inu no Mi: Lobo', golpe: { efeito: 956, efeitoCritico: 7914 } });
heroi({ id: 'blueno', nome: 'Blueno', curto: 'Blueno', raridade: 'R', estilo: 'tanque', outfit: 'blueno_op', traco: 'Doa Doa no Mi', golpe: { efeito: 956, efeitoCritico: 7914 } });
heroi({ id: 'marguerite', nome: 'Marguerite', curto: 'Marguerite', raridade: 'R', estilo: 'atirador', outfit: 'marguerite_op', traco: 'Guerreira Kuja', alcance: 6, golpe: { missil: 284, efeito: 6058, efeitoCritico: 6058 } });
heroi({ id: 'baby5', nome: 'Baby 5', curto: 'Baby 5', raridade: 'R', estilo: 'lutador', outfit: 7175, traco: 'Buki Buki no Mi', golpe: { efeito: 7190, efeitoCritico: 7189 } });
heroi({ id: 'bastille', nome: 'Bastille', curto: 'Bastille', raridade: 'R', estilo: 'espadachim', outfit: 'bastille_op', traco: 'Shark Cutter', hp: 90, golpe: { efeito: 6058, efeitoCritico: 6058 } });
heroi({ id: 'dalmatian', nome: 'Dalmatian', curto: 'Dalmatian', raridade: 'R', estilo: 'espadachim', outfit: 'dalmatian_op', traco: 'Inu Inu no Mi: Dálmata', golpe: { efeito: 6058, efeitoCritico: 6058 } });
heroi({ id: 'hina', nome: 'Hina', curto: 'Hina', raridade: 'R', estilo: 'usuario', outfit: 798, alcance: 1, traco: 'Ori Ori no Mi', golpe: { efeito: 970, efeitoCritico: 970 } });
heroi({ id: 'koala', nome: 'Koala', curto: 'Koala', raridade: 'R', estilo: 'lutador', outfit: 'koala_verde', traco: 'Karatê Homem-Peixe', golpe: { efeito: 3500, efeitoCritico: 1243 } });
heroi({ id: 'leo', nome: 'Leo & Mansherry', curto: 'Leo', raridade: 'R', estilo: 'suporte', outfit: 'leo_op', traco: 'Chiyu Chiyu no Mi', cura: { intervalo: 6, pct: 0.15 }, companheira: { outfit: 4987, passo: 0.22 }, golpe: { efeito: 970, efeitoCritico: 970 } });
heroi({ id: 'rebecca', nome: 'Rebecca', curto: 'Rebecca', raridade: 'R', estilo: 'espadachim', outfit: 2410, traco: 'Gladiadora Invicta', intervalo: 1.1, golpe: { efeito: 970, efeitoCritico: 970 } });
heroi({ id: 'vanaugur', nome: 'Van Augur', curto: 'Van Augur', raridade: 'R', estilo: 'atirador', outfit: 'vanaugur_op', traco: 'Atirador de Elite', alcance: 7, crit: 0.3, golpe: { missil: 389, efeito: 6058, efeitoCritico: 6058, saida: [[-8, -48], [36, -16], [-16, 36], [-48, -8]] } });
heroi({ id: 'satori', nome: 'Satori', curto: 'Satori', raridade: 'R', estilo: 'lutador', outfit: 1329, traco: 'Mantra', golpe: { efeito: 2238, efeitoCritico: 2235 } });
heroi({ id: 'gedatsu', nome: 'Gedatsu', curto: 'Gedatsu', raridade: 'R', estilo: 'lutador', outfit: 1337, traco: 'Jet Dial', golpe: { efeito: 956, efeitoCritico: 2262 } });
heroi({ id: 'shura', nome: 'Shura', curto: 'Shura', raridade: 'R', estilo: 'lutador', outfit: 1489, traco: 'Lança Flamejante', alcance: 2, golpe: { efeito: 2384, efeitoCritico: 2386 } });
heroi({ id: 'bepo', nome: 'Bepo', curto: 'Bepo', raridade: 'R', estilo: 'lutador', outfit: 3855, traco: 'Mink Urso', golpe: { efeito: 956, efeitoCritico: 4194 } });
heroi({ id: 'daddy', nome: 'Daddy Masterson', curto: 'Daddy', raridade: 'R', estilo: 'atirador', outfit: 'daddy_op', traco: 'Pistoleiro', alcance: 7, golpe: { missil: 'op335', efeito: 970, efeitoCritico: 970 } });
heroi({ id: 'doublefinger', nome: 'Miss Doublefinger (Zala)', curto: 'Doublefinger', raridade: 'R', estilo: 'usuario', outfit: 2340, traco: 'Toge Toge no Mi', alcance: 2, golpe: { efeito: 1533, efeitoCritico: 1533 } });
heroi({ id: 'tashigi', nome: 'Tashigi', curto: 'Tashigi', raridade: 'R', estilo: 'espadachim', outfit: 'tashigi_op', traco: 'Shigure', golpe: { efeito: 6058, efeitoCritico: 6058 } });
heroi({ id: 'wapol', nome: 'Wapol', curto: 'Wapol', raridade: 'R', estilo: 'tanque', outfit: 589, traco: 'Baku Baku no Mi', golpe: { efeito: 956, efeitoCritico: 1025 } });
heroi({ id: 'alvida', nome: 'Alvida', curto: 'Alvida', raridade: 'R', estilo: 'tanque', outfit: 'alvida_op', retrato: 'alvida2', traco: 'Sube Sube no Mi' });
heroi({ id: 'cabaji', nome: 'Cabaji', curto: 'Cabaji', raridade: 'R', estilo: 'espadachim', outfit: 'cabaji_op', traco: 'Acrobata', golpe: { efeito: 287, efeitoCritico: 1876 } });
heroi({ id: 'eric', nome: 'Eric "Furacão"', curto: 'Eric', raridade: 'R', estilo: 'espadachim', outfit: 8060, traco: 'Kamaitachi', alcance: 2, golpe: { efeito: 5462, efeitoCritico: 4373 } });
heroi({ id: 'goldenweek', nome: 'Miss Goldenweek', curto: 'Goldenweek', raridade: 'R', estilo: 'suporte', outfit: 1832, traco: 'Colors Trap', bonusBerries: 0.1, golpe: { efeito: 1296, efeitoCritico: 1296 } });
heroi({ id: 'hatchan', nome: 'Hatchan', curto: 'Hatchan', raridade: 'R', estilo: 'espadachim', outfit: 'hatchan_op', traco: 'Rokutoryu', hp: 95 });
heroi({ id: 'bellamy', nome: 'Bellamy', curto: 'Bellamy', raridade: 'SR', estilo: 'lutador', outfit: 'bellamy_op', traco: 'Bane Bane no Mi', hp: 100, golpe: { efeito: 6058, efeitoCritico: 6058 } });
heroi({ id: 'perona', nome: 'Perona', curto: 'Perona', raridade: 'SR', estilo: 'atirador', outfit: 'perona_op', traco: 'Horo Horo no Mi', alcance: 4, golpe: { efeito: 956, efeitoCritico: 956, missil: 293 } });
heroi({ id: 'jango', nome: 'Jango', curto: 'Jango', raridade: 'R', estilo: 'atirador', outfit: 'jango_op', traco: 'Hipnotizador', hp: 85 });
heroi({ id: 'kuroobi', nome: 'Kuroobi', curto: 'Kuroobi', raridade: 'R', estilo: 'lutador', outfit: 'kuroobi_op', traco: 'Caratê Homem-Peixe', hp: 105 });
heroi({ id: 'gin', nome: 'Gin', curto: 'Gin', raridade: 'R', estilo: 'lutador', outfit: 'gin_op', traco: 'Demônio de Krieg', hp: 95 });
heroi({ id: 'mohji', nome: 'Mohji e Richie', curto: 'Mohji', raridade: 'R', estilo: 'lutador', outfit: 'mohji_op', traco: 'Domador de Feras', golpe: { efeito: 942, efeitoCritico: 1876 } });
heroi({ id: 'morgan', nome: 'Capitão Morgan', curto: 'Morgan', raridade: 'R', estilo: 'tanque', outfit: 'morgan_op', traco: 'Mão de Machado', golpe: { efeito: 287, efeitoCritico: 1876 } });
heroi({ id: 'mr4', nome: 'Mr. 4 e Lassoo', curto: 'Mr. 4', raridade: 'R', estilo: 'tanque', outfit: 2961, traco: 'Taco de 4 Toneladas', golpe: { efeito: 7, efeitoCritico: 1394 } });

for (const def of Object.values(TRIPULANTES)) {
  if (ELENCO[def.id]) def.raridade = ELENCO[def.id][0];
  const classe = classeDe(def);
  const c = CLASSES[classe];
  const base = BASE_RARIDADE[def.raridade];
  def.classe = classe;
  def.naGacha = !!ELENCO[def.id];
  def.papel = c.papel;
  def.atk = Math.round(base.atk * c.atk * 10) / 10;
  def.hp = Math.round(base.hp * c.hp);
  def.custoBase = base.custo;
  def.aggro = c.aggro;
  def.reducao = c.reducao ?? 0;
  def.roubo = c.roubo ?? 0;
  def.intervalo ??= c.intervalo;
  def.alcance ??= c.alcance;
  if (c.crit != null && (def.crit ?? 0) < c.crit) { def.crit = c.crit; def.critMult = Math.max(def.critMult ?? 1, c.critMult); }
  if (c.cura && !def.cura) def.cura = { ...c.cura };
  if (def.traco) def.habilidade = { nome: def.traco, desc: descricao(def) };
  def.retratoPixel = def.retrato;
  if (USAR_CARDS_COMO_ICONE && temArteHeroi(def.id)) {
    def.retrato = iconeCardHeroi(def.id);
  }
}

export const PARTY_INICIAL = [];

export const SINERGIAS = [
  {
    id: 'mugiwara',
    nome: 'Chapéus de Palha',
    membros: ['luffy', 'zoro', 'nami'],
    bonus: { atk: 0.1 },
    desc: '+10% de ataque com Luffy, Zoro e Nami juntos.',
  },
  {
    id: 'mugiwaraTS',
    nome: 'Reencontro em Sabaody',
    membros: ['luffy_ts', 'zoro_ts', 'nami_ts', 'usopp_ts', 'sanji_ts', 'chopper_ts', 'robin_ts', 'franky_ts', 'brook_ts'],
    minMembros: 3,
    bonus: { atk: 0.12, hp: 0.08 },
    desc: '+12% de ATK e +8% de HP com 3 Chapéus de Palha de 2 anos depois.',
  },
  {
    id: 'asl',
    nome: 'Irmãos ASL',
    membros: ['luffy', 'luffy_ts', 'ace', 'sabo'],
    minMembros: 2,
    bonus: { atk: 0.15 },
    desc: '+15% de ATK com Luffy, Ace e Sabo juntos (2 bastam).',
  },
  {
    id: 'supernovas',
    nome: 'Pior Geração',
    membros: ['bonney', 'law', 'kid', 'killer', 'hawkins', 'capone', 'apoo', 'urouge', 'drake'],
    minMembros: 2,
    bonus: { atk: 0.12, crit: 0.1 },
    desc: '+12% de ATK e +10% de crítico com Supernovas juntos.',
  },
  {
    id: 'germa',
    nome: 'Sangue Vinsmoke',
    membros: ['sanji', 'sanji_ts', 'reiju', 'ichiji', 'niji', 'yonji'],
    minMembros: 2,
    bonus: { vel: 0.15, atk: 0.08 },
    desc: '+15% de velocidade e +8% de ATK com os irmãos Vinsmoke.',
  },
  {
    id: 'shichibukai',
    nome: 'Senhores da Guerra',
    membros: ['mihawk', 'jinbe', 'law', 'crocodile', 'doflamingo', 'hancock', 'kuma', 'moria', 'blackbeard', 'buggy'],
    minMembros: 2,
    bonus: { atk: 0.12, reducao: 0.1 },
    desc: '+12% de ATK e +10% de redução de dano com Shichibukais juntos.',
  },
  {
    id: 'almirantes',
    nome: 'Três Almirantes',
    membros: ['aokiji', 'kizaru', 'akainu'],
    minMembros: 2,
    bonus: { atk: 0.15, reducao: 0.05 },
    desc: '+15% de ATK e +5% de redução de dano com Almirantes juntos.',
  },
  {
    id: 'marinha',
    nome: 'Justiça da Marinha',
    membros: ['garp', 'smoker', 'tashigi', 'hina', 'dalmatian', 'bastille', 'morgan'],
    minMembros: 2,
    bonus: { reducao: 0.1, hp: 0.1 },
    desc: '+10% de HP e +10% de redução de dano com oficiais da Marinha.',
  },
  {
    id: 'cp9',
    nome: 'CP9',
    membros: ['rob_lucci', 'kaku', 'jabra', 'blueno', 'kalifa'],
    minMembros: 2,
    bonus: { atk: 0.1, crit: 0.08 },
    desc: '+10% de ATK e +8% de crítico com agentes do CP9.',
  },
  {
    id: 'baroque',
    nome: 'Baroque Works',
    membros: ['crocodile', 'mr1', 'mr2', 'doublefinger', 'mr4', 'goldenweek'],
    minMembros: 2,
    bonus: { atk: 0.1, vel: 0.08 },
    desc: '+10% de ATK e +8% de velocidade com agentes da Baroque Works.',
  },
  {
    id: 'barbanegra',
    nome: 'Piratas do Barba Negra',
    membros: ['blackbeard', 'jesus', 'vanaugur'],
    minMembros: 2,
    bonus: { atk: 0.12, hp: 0.05 },
    desc: '+12% de ATK e +5% de HP com a tripulação do Barba Negra.',
  },
  {
    id: 'skypiea',
    nome: 'Exército de Deus',
    membros: ['enel', 'satori', 'gedatsu', 'ohm', 'shura'],
    minMembros: 2,
    bonus: { crit: 0.08, atk: 0.06 },
    desc: '+6% de ATK e +8% de crítico com Enel e os sacerdotes.',
  },
  {
    id: 'eastblue',
    nome: 'Vilões do East Blue',
    membros: ['buggy', 'mohji', 'cabaji', 'alvida', 'kuro', 'krieg', 'arlong', 'hatchan'],
    minMembros: 2,
    bonus: { atk: 0.08, hp: 0.08 },
    desc: '+8% de ATK e de HP com vilões do East Blue juntos.',
  },
  {
    id: 'minks',
    nome: 'Minks',
    membros: ['carrot', 'bepo'],
    bonus: { vel: 0.15 },
    desc: '+15% de velocidade com Carrot e Bepo juntos.',
  },
  {
    id: 'kuja',
    nome: 'Piratas Kuja',
    membros: ['hancock', 'marguerite'],
    bonus: { crit: 0.1 },
    desc: '+10% de crítico com Hancock e Marguerite juntas.',
  },
];
