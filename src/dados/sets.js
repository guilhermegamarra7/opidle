import { BASES_ILHAS } from './itens_ilhas.js';

const PECA = {
  capacete: { hpPct: 0.04, reducao: 0.005 },
  peitoral: { hpPct: 0.05, reducao: 0.008 },
  calca: { hpPct: 0.04, velPct: 0.008 },
  arma: { atkPct: 0.05 },
  acessorio: { atkPct: 0.02, hpPct: 0.015 },
  emblema: { atkPct: 0.025, critAdd: 0.008 },
};

const SPRITE_POR_NOME = {};
for (const b of Object.values(BASES_ILHAS)) SPRITE_POR_NOME[b.nome] ??= b.sprite;

const SETS_ILHA = {
  foosha: {
    zona: 'Ilha Dawn', nome: 'Bandido das Montanhas', sub: 'Bandidos de Foosha & Higuma', chefeNome: 'Alvida',
    desc: 'Roupas rústicas e armas improvisadas para os primeiros passos em Dawn Island.',
    pecas: {
      capacete: ['Bandana de Bandido', null],
      peitoral: ['Camisa de Bandido', null],
      calca: ['Calça de Bandido', null],
      arma: ['Arma Velha', null],
      acessorio: ['Anel de Caveira', 22675, { roubo: 0.005 }],
      emblema: ['Emblema do Chapéu de Palha', null],
    },
    chefePecas: {
      arma: ['Clava da Alvida', null, { berries: 0.02 }],
    },
    bonus: { 2: { velPct: 0.03, hpPct: 0.03 }, 4: { berries: 0.05 }, 6: { atkPct: 0.06, hpPct: 0.06 } },
  },
  shells: {
    zona: 'Shells Town', nome: 'Recruta da Justiça Militar', sub: 'Marinheiro Recruta & Morgan', chefeNome: 'Morgan',
    desc: 'O uniforme de ordenança entregue a todo recruta que entra no quartel da Marinha.',
    pecas: {
      capacete: ['Boné de Recruta', null],
      peitoral: ['Camisa de Recruta', null],
      calca: ['Calça de Recruta', null],
      arma: ['Sabre', 'op_63518', { critAdd: 0.005 }],
      acessorio: ['Anel de Ônix', 22656],
      emblema: ['Emblema da Marinha', null],
    },
    chefePecas: {
      capacete: ['Mandíbula de Aço do Morgan', null],
      peitoral: ['Casaco do Morgan', null],
      calca: ['Calça do Morgan', null],
      arma: ['Machado de Mão do Morgan', null],
    },
    bonus: { 2: { hpPct: 0.05 }, 4: { reducao: 0.03 }, 6: { reducao: 0.04, hpPct: 0.08 } },
  },
  samui: {
    zona: 'Samui', nome: 'Urso Branco', sub: 'Caçadores dos Picos Nevados', chefeNome: 'Tashigi',
    desc: 'Peles grossas de urso para aguentar o frio e as garras das montanhas de Samui.',
    pecas: {
      capacete: ['Máscara de Urso Branco', null],
      peitoral: ['Casaco de Urso Branco', null],
      calca: ['Calça de Urso Branco', null],
      arma: ['Lâmina de Gelo', 'op_63612'],
      acessorio: ['Anel de Prata', null],
      emblema: ['Emblema da Bússola', 'op_63398'],
    },
    chefePecas: {
      capacete: ['Óculos da Tashigi', null],
      peitoral: ['Casaco da Tashigi', null],
      calca: ['Calça da Tashigi', null],
      arma: ['Meito: Shigure', null, { critAdd: 0.01 }],
    },
    bonus: { 2: { hpPct: 0.06 }, 4: { reducao: 0.03 }, 6: { atkPct: 0.07, roubo: 0.02 } },
  },
  orange: {
    zona: 'Orange Town', nome: 'Picadeiro do Buggy', sub: 'Bando do Palhaço', chefeNome: 'Buggy',
    desc: 'Figurino de circo que esconde facas e truques baratos no meio do espetáculo.',
    pecas: {
      capacete: ['Bandana de Novato', null],
      peitoral: ['Camisa de Novato', null],
      calca: ['Calça de Novato', null],
      arma: ['Alfange', 22624],
      acessorio: ['Bracelete de Argolas', 'op_63621'],
      emblema: ['Emblema do Buggy', null],
    },
    chefePecas: {
      capacete: ['Chapéu do Buggy', null],
      peitoral: ['Camisa do Buggy', null],
      calca: ['Calça do Buggy', null],
      arma: ['Espada de Carnaval', null],
      acessorio: ['Buggy Dama', null, { berries: 0.02 }],
    },
    bonus: { 2: { berries: 0.06 }, 4: { esquiva: 0.03 }, 6: { critAdd: 0.04, atkPct: 0.08 } },
  },
  raros: {
    zona: 'Ilha dos Animais Raros', nome: 'Rei da Selva', sub: 'Feras Híbridas & Hipporila', chefeNome: 'Hipporila',
    desc: 'Couro, presas e a coroa do rei dos macacos, arrancados das feras da ilha selvagem.',
    pecas: {
      capacete: ['Coroa Kongor', 'op_63493'],
      peitoral: ['Armadura Kongor', 'op_63503'],
      calca: ['Saia do Kongor', 'op_63513'],
      arma: ['Garra de Tigre', 'op_63532'],
      acessorio: ['Colar de Dente de Hipopótamo', 'op_63640'],
      emblema: ['Emblema do Tigre', 'op_63435'],
    },
    chefePecas: {
      calca: ['Calça do Hipporila', 'op_63586'],
      arma: ['Presa do Hipporila', 'op_63593', { critAdd: 0.01 }],
    },
    bonus: { 2: { atkPct: 0.04 }, 4: { velPct: 0.04 }, 6: { atkPct: 0.08, hpPct: 0.06 } },
  },
  syrup: {
    zona: 'Vila Syrup', nome: 'Gato Ladrão', sub: 'Piratas Black Cat', chefeNome: 'Kuro',
    desc: 'Roupas silenciosas para quem ataca antes do inimigo perceber.',
    pecas: {
      capacete: ['Bandana Blackcat', null],
      peitoral: ['Camisa Blackcat', null],
      calca: ['Calça Blackcat', null],
      arma: ['Chakram', null],
      acessorio: ['Colar do Gato Ladrão', 'op_63606'],
      emblema: ['Emblema BlackCat', null],
    },
    chefePecas: {
      capacete: ['Óculos do Kuro', null],
      peitoral: ['Casaco do Kuro', null],
      calca: ['Calça do Kuro', null],
      arma: ['Garras do Kuro', 'op_22610', { velPct: 0.01 }],
      acessorio: ['Colar de Ametista', null],
    },
    bonus: { 2: { velPct: 0.04 }, 4: { critAdd: 0.03 }, 6: { atkPct: 0.1, esquiva: 0.03 } },
  },
  baratie: {
    zona: 'Baratie', nome: 'Cozinha do Baratie', sub: 'Cozinheiros-lutadores do restaurante', chefeNome: 'Don Krieg',
    desc: 'Dólmã e utensílios de quem cozinha e chuta piratas no mesmo turno.',
    pecas: {
      capacete: ['Chapéu do Chef', null],
      peitoral: ['Camisa do Chef', null],
      calca: ['Calça do Chef', null],
      arma: ['Forquilha do Baratie', null],
      acessorio: ['Bracelete de Recife', 'op_63648'],
      emblema: ['Emblema da Armada Pirata', null],
    },
    chefePecas: {
      capacete: ['Bandana do Gin', null],
      peitoral: ['Armadura do Krieg', null],
      calca: ['Calça do Krieg', null],
      arma: ['Grande Lança de Batalha', null],
      emblema: ['Emblema da Armada de Krieg', 'op_22580'],
      acessorio: ['Anel de Aço', 60103],
    },
    bonus: { 2: { hpPct: 0.08 }, 4: { roubo: 0.03 }, 6: { hpPct: 0.12, reducao: 0.04 } },
  },
  arlong: {
    zona: 'Ilhas Conomi', nome: 'Tritão de Arlong Park', sub: 'Homens-peixe de Arlong', chefeNome: 'Arlong',
    desc: 'Equipamento dos homens-peixe que dominam as Ilhas Conomi.',
    pecas: {
      capacete: ['Bandana de Tritão', null],
      peitoral: ['Camisa de Tritão', null],
      calca: ['Calça de Tritão', null],
      arma: ['Arma do Tritão', 'op_63534'],
      acessorio: ['Colar de Dentes de Tubarão', 38364],
      emblema: ['Emblema do Arlong', 'op_63546'],
    },
    chefePecas: {
      capacete: ['Touca do Arlong', null],
      peitoral: ['Casaco do Arlong', SPRITE_POR_NOME['Camisa do Arlong']],
      calca: ['Shorts do Arlong', null],
      arma: ['Kiribachi', 'op_22621', { critAdd: 0.01 }],
      acessorio: ['Turbante do Mar', 'op_63557'],
    },
    bonus: { 2: { atkPct: 0.06 }, 4: { critAdd: 0.03 }, 6: { atkPct: 0.12, roubo: 0.03 } },
  },
  loguetown: {
    zona: 'Loguetown', nome: 'Caçador Branco', sub: 'Marinha de Loguetown & Smoker', chefeNome: 'Smoker',
    desc: 'O uniforme da base de Loguetown, onde o Rei dos Piratas nasceu e morreu.',
    pecas: {
      capacete: ['Boné da Marinha', null],
      peitoral: ['Camisa da Marinha', null],
      calca: ['Calça da Marinha', null],
      arma: ['Rifle Longo', 'op_63540', { critAdd: 0.005 }],
      acessorio: ['Anel da Cruz', 'op_63560'],
      emblema: ['Emblema do Smoker', 'op_63547'],
    },
    chefePecas: {
      peitoral: ['Casaco do Smoker', null],
      calca: ['Calça do Smoker', null],
      arma: ['Nanashaku Jitte', null],
    },
    bonus: { 2: { reducao: 0.04 }, 4: { velPct: 0.05 }, 6: { atkPct: 0.12, critAdd: 0.05 } },
  },
  kumo: {
    zona: 'Kumo Island', nome: 'Teia de Kumo', sub: 'Aranhas e caçadores da ilha',
    desc: 'Equipamento dos caçadores que sobrevivem às aranhas de Kumo.',
    pecas: {
      capacete: ['Bandana Verde', 22559],
      peitoral: ['Casaco Escarlate', 22504],
      calca: ['Calça de Linho', 22533],
      arma: ['Espada Lâmina de Aço', 22644],
      acessorio: ['Broche de Ouro', 52328],
      emblema: ['Escudo Tiki', 22643],
    },
    chefePecas: {},
    bonus: { 2: { esquiva: 0.04 }, 4: { critAdd: 0.05 }, 6: { atkPct: 0.15, velPct: 0.06 } },
  },
};

const SETS_COLISEU = {
  law: {
    nome: 'Sala Cirúrgica Mortal', sub: 'Trafalgar D. Water Law', papel: 'DPS Puro / Carrasco / Crítico Preciso',
    desc: 'Para quem causa dano mantendo o posicionamento: mais ataque enquanto a vida estiver alta.',
    pecas: { capacete: 'Chapéu do Law', peitoral: 'Casaco do Law', calca: 'Calça do Law', emblema: 'Emblema do Law', acessorio: 'Colar do Law', arma: 'Kikoku do Law' },
    extra: { atkPct: 0.01, critAdd: 0.004 },
    textos: { 2: '+5% de ataque acima de 80% de vida.', 5: '+10% de ataque acima de 75% de vida.' },
  },
  kid: {
    nome: 'Titã Magnético de Ferro', sub: 'Eustass "Captain" Kid', papel: 'Tank / Bruiser / Colosso Indestrutível',
    desc: 'A blindagem magnética liga quando a vida cai e segura a defesa por mais 10 s.',
    pecas: { capacete: 'Óculos do Kid', peitoral: 'Jaqueta do Kid', calca: 'Calça do Kid', emblema: 'Emblema do Kid', acessorio: 'Colar do Kid', arma: 'Faca e Pistola do Kid' },
    extra: { hpPct: 0.01, reducao: 0.004 },
    textos: { 2: '+15% de defesa abaixo de 40% de vida (dura 10 s depois de sair do limite).', 5: '+30% de defesa abaixo de 60% de vida (dura 10 s depois de sair do limite).' },
  },
  killer: {
    nome: 'Lâminas Tempestuosas', sub: '"Massacre Soldier" Killer', papel: 'Speed Demon / Flanker / Alta Mobilidade',
    desc: 'Agilidade e velocidade de corrida para chegar primeiro e sair das áreas dos chefes.',
    pecas: { capacete: 'Máscara do Killer', peitoral: 'Camisa do Killer', calca: 'Calça do Killer', emblema: 'Emblema do Killer', acessorio: 'Colar do Killer', arma: 'Punishers do Killer' },
    extra: { velPct: 0.008, esquiva: 0.004 },
    textos: { 2: '+10% de velocidade de movimento.', 5: '+20% de velocidade de movimento.' },
  },
  bonney: {
    nome: 'Juventude & Vitalidade Voraz', sub: 'Jewelry Bonney', papel: 'Healer / Suporte / Sustentação Absoluta',
    desc: 'Para curandeiros e suportes: aumenta a cura que o herói faz nos aliados e em si mesmo.',
    pecas: { capacete: 'Chapéu da Bonney', peitoral: 'Jaqueta da Bonney', calca: 'Shorts da Bonney', emblema: 'Emblema da Bonney', acessorio: 'Colar da Bonney', arma: 'Carnona da Bonney' },
    extra: { hpPct: 0.01, roubo: 0.003 },
    textos: { 2: '+5% de cura em aliados e em si mesmo.', 5: '+10% de cura em aliados e em si mesmo.' },
  },
  marco: {
    nome: 'Fênix Imortal das Chamas Azuis', sub: 'Marco the Phoenix', papel: 'Anti-Burst / Auto-Ressurreição / Raid Survival',
    desc: 'As chamas da Fênix impedem que o herói caia por dano súbito em lutas difíceis.',
    pecas: { capacete: 'Óculos do Marco', peitoral: 'Camisa do Marco', calca: 'Calça do Marco', emblema: 'Emblema do Marco', acessorio: 'Cinto do Marco', arma: 'Espada de Gelo do Marco' },
    extra: { hpPct: 0.01, reducao: 0.003 },
    textos: { 2: 'Recupera 10% da vida ao levar um golpe de mais de 25% da vida máxima (recarga 10 min).', 5: 'Evita a morte uma vez, voltando com 25% da vida (recarga 30 min).' },
  },
};

export const GRAUS_COLISEU = [
  { raridade: 'raro', nivel: 50, custo: 4 },
  { raridade: 'lendario', nivel: 150, custo: 8 },
  { raridade: 'imortal', nivel: 250, custo: 12 },
  { raridade: 'arcana', nivel: 350, custo: 18 },
  { raridade: 'arcana', nivel: 500, custo: 22 },
];
export const TOKENS_POR_CHEFE_DO_DIA = 2;

export const CHANCE_PECA_CHEFE_ILHA = 0.15;
export const BONUS_PECA_CHEFE = 1.35;
export const PESO_PECA_CHEFE = { incomum: 35, raro: 45, lendario: 17, imortal: 3 };

const capital = (s) => s[0].toUpperCase() + s.slice(1);
const somar = (a, b = {}) => {
  const r = { ...a };
  for (const [k, v] of Object.entries(b)) r[k] = Math.round(((r[k] ?? 0) + v) * 10000) / 10000;
  return r;
};
const num = (s) => (typeof s === 'string' && /^\d+$/.test(s) ? Number(s) : s);

export const BASES_SETS = {};
export const SETS = {};
for (const [id, def] of Object.entries(SETS_ILHA)) {
  const pecas = [];
  const chefePecas = [];
  for (const [tipo, [nome, sprite, extra]] of Object.entries(def.pecas)) {
    const chave = `set${capital(id)}${capital(tipo)}`;
    BASES_SETS[chave] = { nome, tipo, sprite: num(sprite ?? SPRITE_POR_NOME[nome]), ilha: def.zona, set: id, stats: somar(PECA[tipo], extra) };
    pecas.push(chave);
  }
  for (const [tipo, [nome, sprite, extra]] of Object.entries(def.chefePecas)) {
    const chave = `chefe${capital(id)}${capital(tipo)}`;
    const stats = {};
    for (const [k, v] of Object.entries(somar(PECA[tipo], extra))) stats[k] = Math.round(v * BONUS_PECA_CHEFE * 10000) / 10000;
    BASES_SETS[chave] = { nome, tipo, sprite: num(sprite ?? SPRITE_POR_NOME[nome]), ilha: def.zona, chefeDe: id, stats };
    chefePecas.push(chave);
  }
  SETS[id] = { id, nome: def.nome, sub: def.sub, desc: def.desc, zona: def.zona, chefeNome: def.chefeNome, bonus: def.bonus, pecas, chefePecas, icone: `bau_${id}` };
}
for (const [id, def] of Object.entries(SETS_COLISEU)) {
  const pecas = [];
  for (const [tipo, nome] of Object.entries(def.pecas)) {
    const chave = `col${capital(id)}${capital(tipo)}`;
    BASES_SETS[chave] = { nome, tipo, sprite: `set_${id}_${tipo}`, set: id, coliseu: true, stats: somar(PECA[tipo], def.extra) };
    pecas.push(chave);
  }
  SETS[id] = { id, nome: def.nome, sub: def.sub, desc: def.desc, papel: def.papel, coliseu: true, textos: def.textos, bonus: { 2: {}, 5: {} }, pecas, icone: `set_${id}_capacete` };
}

export const SET_DA_ZONA = Object.fromEntries(Object.values(SETS).filter((s) => s.zona).map((s) => [s.zona, s.id]));
export const SETS_DO_COLISEU = Object.values(SETS).filter((s) => s.coliseu).map((s) => s.id);

export const CHANCE_BAU = 0.005;
export const CHANCE_BAU_ILHA = {
  foosha: 0.03,
};
export function chanceBauBase(setId) {
  return CHANCE_BAU_ILHA[setId] ?? CHANCE_BAU;
}
export const GRAUS_BAU = {
  comum: { nome: 'Baú Comum', cor: '#d6d6d6' },
  incomum: { nome: 'Baú Incomum', cor: '#7bdc62' },
  raro: { nome: 'Baú Raro', cor: '#5aa9ff' },
};

export const ORDEM_GRAU_BAU = ['comum', 'incomum', 'raro'];

/** Nome curto da ilha dona do baú (1 baú por ilha, separado apenas por raridade). */
export function nomeIlhaBau(setId) {
  return SETS[setId]?.zona ?? SETS[setId]?.nome ?? setId ?? '';
}

/** Rótulo completo do baú: raridade + ilha (ex.: "Baú Incomum · Ilha Dawn"). */
export function rotuloBau(setId, grau) {
  const nomeGrau = GRAUS_BAU[grau]?.nome ?? 'Baú';
  const ilha = nomeIlhaBau(setId);
  return ilha ? `${nomeGrau} · ${ilha}` : nomeGrau;
}

/** Ordena entradas [chave, qtd] de baús por ordem das ilhas e depois Comum -> Incomum -> Raro. */
export function ordenarBaus(entries) {
  const ordemSet = Object.keys(SETS);
  return [...(entries ?? [])].sort(([a], [b]) => {
    const [setA, grauA] = a.split('|');
    const [setB, grauB] = b.split('|');
    const idxSetA = ordemSet.indexOf(setA);
    const idxSetB = ordemSet.indexOf(setB);
    const sa = idxSetA === -1 ? 999 : idxSetA;
    const sb = idxSetB === -1 ? 999 : idxSetB;
    if (sa !== sb) return sa - sb;
    const idxGrauA = ORDEM_GRAU_BAU.indexOf(grauA);
    const idxGrauB = ORDEM_GRAU_BAU.indexOf(grauB);
    const ga = idxGrauA === -1 ? 99 : idxGrauA;
    const gb = idxGrauB === -1 ? 99 : idxGrauB;
    if (ga !== gb) return ga - gb;
    return a.localeCompare(b);
  });
}
export const PESO_BAU_MOB = { comum: 60, incomum: 30, raro: 10 };
export const PESO_BAU_CHEFE = { incomum: 65, raro: 35 };
export const ITENS_DO_BAU = {
  comum: { comum: 72, incomum: 24, raro: 4 },
  incomum: { comum: 30, incomum: 50, raro: 17, lendario: 3 },
  raro: { incomum: 25, raro: 50, lendario: 21, imortal: 4 },
};

export function contarSets(basesVestidas, BASES) {
  const qtd = {};
  for (const b of basesVestidas) {
    const s = BASES[b]?.set;
    if (s) qtd[s] = (qtd[s] ?? 0) + 1;
  }
  return qtd;
}

export function bonusDosSets(qtdPorSet) {
  const total = {};
  for (const [id, n] of Object.entries(qtdPorSet)) {
    for (const [req, stats] of Object.entries(SETS[id]?.bonus ?? {})) {
      if (n < Number(req)) continue;
      for (const [k, v] of Object.entries(stats)) total[k] = (total[k] ?? 0) + v;
    }
  }
  return total;
}

export function nivelEspecial(qtdPorSet, id) {
  const n = qtdPorSet[id] ?? 0;
  return n >= 5 ? 5 : n >= 2 ? 2 : 0;
}
