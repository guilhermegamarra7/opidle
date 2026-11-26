export const CLASSES = {
  tanque: { nome: 'Tank', desc: 'Puxa o foco e aguenta o dano.', papel: 'tanque', frente: true,
    atk: 0.7, hp: 1.6, reducao: 0.15, aggro: 5, intervalo: 1.5, alcance: 1 },
  lutador: { nome: 'Lutador', desc: 'Corpo a corpo constante: combos e roubo de vida.', papel: 'dano', frente: true,
    atk: 1.15, hp: 1.2, reducao: 0.05, roubo: 0.05, aggro: 3, intervalo: 1.1, alcance: 1, crit: 0.12, critMult: 2 },
  especialista: { nome: 'Especialista', desc: 'Burst e crítico: derruba chefes.', papel: 'dano',
    atk: 1.4, hp: 1.1, aggro: 2, intervalo: 1.3, alcance: 1, crit: 0.25, critMult: 2.2 },
  atirador: { nome: 'Atirador', desc: 'Dano à distância e em área.', papel: 'dano',
    atk: 1.3, hp: 1.0, aggro: 1, intervalo: 1.3, alcance: 4, crit: 0.15, critMult: 2 },
  suporte: { nome: 'Suporte', desc: 'Cura, buff e controle.', papel: 'suporte',
    atk: 0.6, hp: 0.9, aggro: 1, intervalo: 1.2, alcance: 3, cura: { intervalo: 7, pct: 0.14 } },
};

export const BONUS_TIME = {
  classesDistintas: { min: 3, bonus: { atk: 0.1, hp: 0.1 } },
  comFrente: { bonus: { reducao: 0.05 } },
};

export const ELENCO = {
  kuma: ['SSR', 'tanque'], jinbe: ['SSR', 'tanque'],
  garp: ['SSR', 'lutador'], sabo: ['SSR', 'lutador'], hancock: ['SSR', 'lutador'],
  blackbeard: ['SSR', 'especialista'], mihawk: ['SSR', 'especialista'], doflamingo: ['SSR', 'especialista'],
  crocodile: ['SSR', 'lutador'], shanks: ['SSR', 'especialista'], rayleigh: ['SSR', 'especialista'],
  kizaru: ['SSR', 'atirador'], enel: ['SSR', 'atirador'], ace: ['SSR', 'atirador'], akainu: ['SSR', 'atirador'],
  brook_ts: ['SSR', 'suporte'], marco: ['SSR', 'suporte'], uta: ['SSR', 'suporte'], aokiji: ['SSR', 'suporte'],
  drake: ['SR', 'tanque'], urouge: ['SR', 'tanque'], franky: ['SR', 'tanque'], smoker: ['SR', 'tanque'], yonji: ['SR', 'tanque'], jesus: ['SR', 'tanque'], bartolomeo: ['SR', 'tanque'],
  bellamy: ['SR', 'lutador'], mr2: ['SR', 'lutador'], carrot: ['SR', 'lutador'], luffy: ['SR', 'lutador'], sanji: ['SR', 'lutador'], hina: ['SR', 'lutador'], ichiji: ['SR', 'lutador'], niji: ['SR', 'lutador'], rob_lucci: ['SR', 'lutador'],
  zoro: ['SR', 'especialista'], law: ['SR', 'especialista'], kid: ['SR', 'especialista'],
  hawkins: ['SR', 'especialista'], moria: ['SR', 'especialista'], killer: ['SR', 'especialista'],
  nami: ['SR', 'especialista'], robin: ['SR', 'especialista'],
  usopp: ['SR', 'atirador'],
  perona: ['SR', 'suporte'], brook: ['SR', 'suporte'], chopper: ['SR', 'suporte'], reiju: ['SR', 'suporte'], bonney: ['SR', 'suporte'],
  blueno: ['R', 'tanque'], arlong: ['R', 'tanque'], krieg: ['R', 'tanque'], alvida: ['R', 'tanque'], morgan: ['R', 'tanque'], bastille: ['R', 'tanque'],
  gin: ['R', 'lutador'], kuroobi: ['R', 'lutador'], dalmatian: ['R', 'lutador'],
  buggy: ['R', 'especialista'], rebecca: ['R', 'especialista'], kuro: ['R', 'especialista'], tashigi: ['R', 'especialista'], cabaji: ['R', 'especialista'],
  hatchan: ['R', 'atirador'], marguerite: ['R', 'atirador'], daddy: ['R', 'atirador'],
  mohji: ['R', 'suporte'], vivi: ['R', 'suporte'], leo: ['R', 'suporte'],
};

export const CLASSE_DO_ESTILO = { tanque: 'tanque', lutador: 'lutador', espadachim: 'especialista', atirador: 'atirador', suporte: 'suporte' };

export function classeDe(def) {
  if (ELENCO[def.id]) return ELENCO[def.id][1];
  if (def.estilo === 'usuario') return (def.alcance ?? 1) >= 3 ? 'atirador' : 'especialista';
  if (def.estilo) return CLASSE_DO_ESTILO[def.estilo];
  return def.papel === 'tanque' ? 'tanque' : def.papel === 'suporte' ? 'suporte' : (def.alcance ?? 1) >= 3 ? 'atirador' : 'especialista';
}

export function curva(nv) {
  const n = Math.max(0, nv - 1);
  return 1 + 0.12 * n + 0.0004 * n * n;
}

export const OURO_MOB = { inicio: 2, fim: 400, nivelFim: 500 };
export const OURO_CHEFE = 25;
export function ouroMob(nivel) {
  const t = Math.max(0, Math.min(1, (nivel - 1) / (OURO_MOB.nivelFim - 1)));
  return Math.max(1, Math.round(OURO_MOB.inicio * (OURO_MOB.fim / OURO_MOB.inicio) ** t));
}
export const PRECO = { inicio: 300, fim: 2_000_000, nivelFim: 500 };
export const RARIDADE_MAX = 'arcana';
export const FATOR_PRECO_RARIDADE = { comum: 1, incomum: 1.5, raro: 2.5, lendario: 5, imortal: 10, arcana: 100 };
export const VENDA_FRACAO = 0.02;
export function precoBase(nivel) {
  const t = Math.max(0, (nivel - 1) / (PRECO.nivelFim - 1));
  return PRECO.inicio * (PRECO.fim / PRECO.inicio) ** t;
}
export function arredondarPreco(v) {
  if (v < 100) return Math.max(10, Math.round(v / 10) * 10);
  const p = 10 ** (Math.floor(Math.log10(v)) - 1);
  return Math.round(v / p) * p;
}
export const PRECO_COMIDA = { kInicio: 0.3, kFim: 3, nivelRampa: 120, curva: 2, elite: 2 };
export function precoComida(nivel, fonte) {
  const t = Math.min(1, Math.max(0, (nivel - 1) / (PRECO_COMIDA.nivelRampa - 1)));
  const k = PRECO_COMIDA.kInicio + (PRECO_COMIDA.kFim - PRECO_COMIDA.kInicio) * t ** PRECO_COMIDA.curva;
  const comum = arredondarPreco(precoBase(nivel) * k);
  return fonte === 'elite' ? arredondarPreco(comum * PRECO_COMIDA.elite) : comum;
}

export function precoItemNivel(nivel, raridade) {
  return arredondarPreco(precoBase(nivel) * (FATOR_PRECO_RARIDADE[raridade] ?? FATOR_PRECO_RARIDADE.arcana));
}

export const PODER_EQUIP = {
  ligado: true,
  porNivel: 0.055,
  pisoHeroi: 0.25,
  pisoEquip: 0.6,
  ref: { atk: 7.5, hp: 95 },
  raridade: { R: 100 / 115, SR: 1, SSR: 125 / 115 },
  armaInicial: true,
  coliseu: {
    iniciante: { hp: 1.35, atk: 2.41 },
    grand_line: { hp: 1.57, atk: 2.78 },
    novo_mundo: { hp: 1.37, atk: 3.86 },
    rei: { hp: 1.25, atk: 2.92 },
  },
  coliseuChefe: {
    coliseu_enel: { hp: 1.12, atk: 1.25 },
    coliseu_ace: { hp: 1.07, atk: 1.15 },
    coliseu_blackbeard: { hp: 1.07, atk: 1.14 },
    coliseu_marco: { hp: 1.07, atk: 1.14 },
    coliseu_mihawk: { hp: 1.00, atk: 1.00 },
    coliseu_akainu: { hp: 1.04, atk: 1.09 },
    coliseu_shanks: { hp: 0.95, atk: 0.90 },
  },

  zonas: {
    foosha_macacos: { hp: 2.75, xp: 1.4 },
    foosha_lobos: { hp: 1.5, xp: 1.3 },
    foosha_javalis: { hp: 1.5, xp: 1.25 },
    foosha_jacares: { hp: 1.25, xp: 1.15 },
    foosha_bandidos: { hp: 1.5, xp: 1.1 },
    arena_foosha: { hp: 1.4, atk: 2.18 },
    arena_samui: { hp: 1.13, atk: 1.04 },
    arena_morgan: { hp: 1.11, atk: 1.47 },
    arena_orange: { hp: 1.30, atk: 0.86 },
    raros_hipporila: { hp: 0.82, atk: 1.04 },
    arena_syrup: { hp: 1.22, atk: 0.70 },
    arena_baratie: { hp: 1.08, atk: 0.69 },
    arena_arlong: { hp: 1.47, atk: 0.74 },
    arena_kumo: { hp: 1.29, atk: 0.78 },
    arena_loguetown: { hp: 1.41, atk: 0.80 },
  },
};

export const MARCOS_HORAS = [
  [1, 0],
  [15, 0.17],
  [40, 1],
  [75, 6],
  [120, 24],
  [180, 72],
  [250, 168],
  [340, 336],
  [420, 528],
  [500, 720],
];

export function segundosPorNivel(nv) {
  const M = MARCOS_HORAS;
  for (let i = 1; i < M.length; i++) {
    if (nv < M[i][0]) return ((M[i][1] - M[i - 1][1]) * 3600) / (M[i][0] - M[i - 1][0]);
  }
  const [a, b] = [M[M.length - 2], M[M.length - 1]];
  return ((b[1] - a[1]) * 3600) / (b[0] - a[0]) * 1.002 ** (nv - b[0]);
}

export const ABATES_POR_SEGUNDO = 0.7;

export function abatesPorNivel(nv) {
  return Math.max(6, segundosPorNivel(nv) * ABATES_POR_SEGUNDO);
}

export const XP_DISTANCIA = { seguraMin: 10, seguraPct: 0.1, perdaPorNivel: 0.02, piso: 0.05, tetoBarra: 0.1 };

const REMAP = [[0, 0], [1, 1], [15, 40], [30, 75], [45, 120], [60, 180], [75, 250], [90, 340], [96, 400], [99, 430], [105, 500]];
export function nivelMapa(antigo) {
  if (antigo <= 0) return antigo;
  for (let i = 1; i < REMAP.length; i++) {
    const [a0, n0] = REMAP[i - 1];
    const [a1, n1] = REMAP[i];
    if (antigo <= a1) return Math.round(n0 + ((antigo - a0) / (a1 - a0)) * (n1 - n0));
  }
  return Math.round(500 + (antigo - 105) * 2.5);
}

export const ALVO_SKILL = { golpe: 0.35, area: 0.25 };
export const PUXAO_SKILL = 0.7;
export const TEMPO_ULT = 30;
