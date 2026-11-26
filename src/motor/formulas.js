import { TRIPULANTES, SINERGIAS } from '../dados/tripulacao.js';
import { KIT_ESPERADO, forcaTier } from '../dados/itens.js';
import { curva, abatesPorNivel, CLASSES, BONUS_TIME, PODER_EQUIP, XP_DISTANCIA } from '../dados/balanceamento.js';

export const DT = 0.1;

export function multNivel(nv) {
  return PODER_EQUIP.ligado ? heroiSozinho(nv, 'atk') : curva(nv);
}

export function multHp(nv) {
  return PODER_EQUIP.ligado ? heroiSozinho(nv, 'hp') : curva(nv);
}

export function forcaEsperada(nv, k = 'atk') {
  return curva(nv) * (1 + KIT_ESPERADO[k] * forcaTier(nv));
}
export function heroiSozinho(nv, k = 'atk') {
  const n = Math.max(0, nv - 1);
  return Math.max(1 + PODER_EQUIP.porNivel * n, PODER_EQUIP.pisoHeroi * forcaEsperada(nv, k));
}

export function proximoMarco(nv) {
  return (Math.floor(nv / 10) + 1) * 10;
}

export function custoNivel(def, nv) {
  return Math.ceil(def.custoBase * 1.12 ** (nv - 1));
}

export function planoCompra(def, nv, berries, limite) {
  let qtd = 0;
  let custo = 0;
  while (qtd < limite) {
    const c = custoNivel(def, nv + qtd);
    if (custo + c > berries) break;
    custo += c;
    qtd++;
  }
  return { qtd, custo };
}

export function custoAcumulado(def, nv, qtd) {
  let custo = 0;
  for (let i = 0; i < qtd; i++) custo += custoNivel(def, nv + i);
  return custo;
}

export function xpParaSubir(nv) {
  return Math.round(20 * curva(nv) * abatesPorNivel(nv));
}

export function xpDoAbate(nivelInimigo, chefe = false) {
  return Math.max(1, Math.round(20 * curva(nivelInimigo) * (chefe ? 15 : 1)));
}

export function multXpDistancia(nivelHeroi, faixa) {
  const R = XP_DISTANCIA;
  const segura = Math.max(R.seguraMin, nivelHeroi * R.seguraPct);
  if (!faixa) return { mult: 1, dist: 0, segura };
  const [a, b] = faixa;
  const dist = Math.max(0, a - nivelHeroi, nivelHeroi - b);
  const mult = dist <= segura ? 1 : Math.max(R.piso, 1 - (dist - segura) * R.perdaPorNivel);
  return { mult, dist, segura };
}

export function tetoXpAtivo(nv, faixa) {
  if (!faixa) return false;
  const m = multXpDistancia(nv, faixa);
  return nv < faixa[0] && m.dist > m.segura;
}

export function xpDoHeroi(xp, nv, faixa, teto = false) {
  let g = xp * multXpDistancia(nv, faixa).mult;
  if (teto && tetoXpAtivo(nv, faixa)) g = Math.min(g, xpParaSubir(nv) * XP_DISTANCIA.tetoBarra);
  return Math.max(0, Math.round(g));
}

export function sinergiasAtivas(party) {
  return SINERGIAS.filter((s) => {
    const presentes = s.membros.filter((m) => party.includes(m)).length;
    return presentes >= (s.minMembros ?? s.membros.length);
  });
}

export function bonusSinergias(party) {
  const total = {};
  for (const s of sinergiasAtivas(party)) {
    for (const [k, v] of Object.entries(s.bonus)) total[k] = (total[k] ?? 0) + v;
  }
  const classes = party.map((id) => TRIPULANTES[id]?.classe).filter(Boolean);
  const somar = (b) => { for (const [k, v] of Object.entries(b)) total[k] = (total[k] ?? 0) + v; };
  if (new Set(classes).size >= BONUS_TIME.classesDistintas.min) somar(BONUS_TIME.classesDistintas.bonus);
  if (classes.some((c) => CLASSES[c].frente)) somar(BONUS_TIME.comFrente.bonus);
  return total;
}

export function forcaColiseu(d, zona = null) {
  const c = PODER_EQUIP.ligado ? PODER_EQUIP.coliseu[d.id] : null;
  const z = PODER_EQUIP.ligado && zona ? PODER_EQUIP.coliseuChefe?.[zona] : null;
  return { hp: d.hp * (c?.hp ?? 1) * (z?.hp ?? 1), atk: d.atk * (c?.atk ?? 1) * (z?.atk ?? 1) };
}

export function baseReforma(def, k = 'atk') {
  return PODER_EQUIP.ref[k] * (CLASSES[def.classe]?.[k] ?? 1) * (PODER_EQUIP.raridade[def.raridade] ?? 1);
}

export function statsTripulante(id, nv, party) {
  const def = TRIPULANTES[id];
  const m = multNivel(nv);
  const bonus = bonusSinergias(party);
  const baseAtk = PODER_EQUIP.ligado ? baseReforma(def, 'atk') : def.atk;
  const baseHp = PODER_EQUIP.ligado ? baseReforma(def, 'hp') : def.hp;
  const atk = baseAtk * m * (1 + (bonus.atk ?? 0));
  const crit = def.crit ?? 0;
  const critMult = def.critMult ?? 1;
  return {
    atk,
    hpMax: Math.round(baseHp * multHp(nv) * (1 + (bonus.hp ?? 0))),
    intervalo: def.intervalo,
    crit,
    critMult,
    dps: (atk * (1 + crit * (critMult - 1))) / def.intervalo,
  };
}

export function bonusBerries(party) {
  return party.reduce((s, id) => s + (TRIPULANTES[id].bonusBerries ?? 0), 0);
}

export const MOB = { hp: 0.3, atk: 0.525, berries: 0.55 };

export function statsInimigo(tipo, nivel, chefe = false, comKit = true) {
  const m = chefe ? { hp: 1, atk: 1, berries: 1 } : MOB;
  const kit = comKit ? forcaTier(nivel) : 0;
  return {
    hpMax: Math.max(1, Math.round(110 * tipo.hp * m.hp * curva(nivel) * (1 + KIT_ESPERADO.atk * kit))),
    atk: 11 * tipo.atk * m.atk * curva(nivel) * (1 + KIT_ESPERADO.hp * kit),
    berries: Math.ceil(2.3 * tipo.berries * m.berries * curva(nivel) ** 1.2),
    intervalo: tipo.intervalo,
  };
}

export const REGRAS = {
  regenPorSeg: 0,
  tempoKO: 60,
  hpRevive: 0.5,
  tempoRecuo: 12,
  respawn: 0.45,
  liga: 3,
  matilha: { min: 3, max: 5, raio: 2, pequena: [2, 3], densidade: 2, teto: 60, hp: 0.55, atk: 0.45 },
  recargaGlobal: 0.9,
  chefeControle: { duracao: 0.5, imune: 5 },
  chefePerto: 4,
  areaChefeMax: 2,
  inicioProtegido: { fases: ['foosha_macacos'], nascerLonge: 10 },
  hpAposDerrota: 0.5,
  mobPorParty: { 1: { hp: 0.34, atk: 0.34 }, 2: { hp: 0.67, atk: 0.55 } },
  inicioSuave: { fases: [] },
  solo: {
    tanque: { atk: 1.06, hp: 1 },
    lutador: { atk: 1.02, hp: 1.02 },
    especialista: { atk: 1.09, hp: 1.33 },
    atirador: { atk: 1.09, hp: 1.35 },
    suporte: { atk: 1.46, hp: 1.21 },
  },
  soloHeroi: {
    aokiji: { atk: 1.29, hp: 1.14 },
    luffy: { atk: 1.11, hp: 1.11 },
    bartolomeo: { atk: 1.39, hp: 1.00 },
    jesus: { atk: 1.07, hp: 1.00 },
    ichiji: { atk: 1.07, hp: 1.07 },
    killer: { atk: 1.02, hp: 1.07 },
    blueno: { atk: 1.21, hp: 1.00 },
    krieg: { atk: 1.23, hp: 1.00 },
    alvida: { atk: 1.23, hp: 1.00 },
    bastille: { atk: 1.09, hp: 1.00 },
    gin: { atk: 1.08, hp: 1.08 },
    kuroobi: { atk: 1.33, hp: 1.33 },
    buggy: { atk: 1.09, hp: 1.33 },
    rebecca: { atk: 1.02, hp: 1.07 },
    kuro: { atk: 1.05, hp: 1.19 },
    tashigi: { atk: 1.04, hp: 1.14 },
    cabaji: { atk: 1.10, hp: 1.39 },
    hatchan: { atk: 1.12, hp: 1.45 },
    marguerite: { atk: 1.09, hp: 1.32 },
    mohji: { atk: 1.95, hp: 1.40 },
    vivi: { atk: 1.73, hp: 1.32 },
    bellamy: { atk: 1.13, hp: 1.13 },
    dalmatian: { atk: 1.235, hp: 1.235 },
    daddy: { atk: 1.10, hp: 1.37 },
  },
};

REGRAS.ajusteHeroi = {
  rebecca: { atk: 1.6, hp: 1.6 },
  hatchan: { atk: 1.6, hp: 1.6 },
  aokiji: { atk: 1.45, hp: 1.45 },
  cabaji: { atk: 1.6, hp: 1.6 },
  mohji: { atk: 1.3, hp: 1.3 },
};

REGRAS.tanqueRei = { difIndice: 3, atk: 1.3 };
REGRAS.comidaEliteAtk = 1.1;

export function perfilSolo(estado, id) {
  if (estado.party?.length !== 1 || estado.party[0] !== id) return null;
  const c = REGRAS.solo[TRIPULANTES[id]?.classe];
  const h = REGRAS.soloHeroi[id];
  const rei = TRIPULANTES[id]?.classe === 'tanque' && estado.semanalDif === REGRAS.tanqueRei.difIndice ? REGRAS.tanqueRei.atk : 1;
  if (!c && !h && rei === 1) return null;
  return { atk: (c?.atk ?? 1) * (h?.atk ?? 1) * rei, hp: (c?.hp ?? 1) * (h?.hp ?? 1) };
}
