import { HABILIDADES, KITS, arvoreDe, pontosTalento } from '../dados/habilidades.js';
import { contarSets, bonusDosSets, nivelEspecial, SETS_DO_COLISEU } from '../dados/sets.js';
import { BONUS_ESTRELA } from '../dados/gacha.js';
import { BONUS_REFINO, BASES, COMIDAS } from '../dados/itens.js';
import { bonusBestiario } from './bestiario.js';
import { statsTripulante, bonusBerries, bonusSinergias, baseReforma, perfilSolo, REGRAS } from './formulas.js';
import { TRIPULANTES } from '../dados/tripulacao.js';
import { PODER_EQUIP } from '../dados/balanceamento.js';
import { pontosPorPct } from './itens.js';
import { bonusBiblioteca } from './navio.js';

const MUGIWARAS = new Set(['luffy', 'zoro', 'nami', 'usopp', 'sanji', 'chopper', 'robin', 'franky', 'brook', 'jinbe']);

export function outfitAtual(estado, id) {
  const buffs = estado.tripulantes[id]?.buffs ?? [];
  for (let i = buffs.length - 1; i >= 0; i--) {
    const hb = HABILIDADES[buffs[i].hab];
    if (hb?.transforma && !(hb.transformaApos && buffs[i].total - buffs[i].resta < hb.transformaApos)) return hb.transforma;
  }
  return TRIPULANTES[id].outfit;
}

export function modificadores(estado, id) {
  const t = estado.tripulantes[id];
  const m = {
    atkPct: 0, hpPct: 0, velPct: 0, critAdd: 0, roubo: 0, reducao: 0, esquiva: 0, berries: 0, hab: {},
    atkPontos: 0, hpPontos: 0,
  };
  const comprados = new Set(t.talentos ?? []);
  m.reducao += TRIPULANTES[id].reducao ?? 0;
  m.roubo += TRIPULANTES[id].roubo ?? 0;

  for (const habId of KITS[id] ?? []) {
    m.hab[habId] = { potencia: 1, recargaMult: 1, raio: 0, duracaoMult: 1, atordoa: 0 };
  }
  for (const no of arvoreDe(id)) {
    if (!comprados.has(no.id)) continue;
    const b = no.bonus;
    if (no.hab) {
      const h = m.hab[no.hab];
      h.potencia += b.potencia ?? 0;
      h.recargaMult -= b.recarga ?? 0;
      h.raio += b.raio ?? 0;
      h.duracaoMult += b.duracao ?? 0;
      h.atordoa += b.atordoa ?? 0;
    } else {
      m.atkPct += b.atkPct ?? 0;
      m.hpPct += b.hpPct ?? 0;
      m.velPct += b.velPct ?? 0;
    }
  }

  for (const habId of t.habilidades ?? []) {
    const hab = HABILIDADES[habId];
    if (hab?.tipo !== 'passiva') continue;
    const p = m.hab[habId].potencia;
    m.atkPct += (hab.atk ?? 0) * p;
    m.critAdd += (hab.crit ?? 0) * p;
    m.roubo += (hab.roubo ?? 0) * p;
    m.reducao += (hab.reducao ?? 0) * p;
    m.esquiva += (hab.esquiva ?? 0) * p;
    m.berries += (hab.berries ?? 0) * p;
    if (hab.nakama) {
      const caidos = estado.party.filter((x) => x !== id && MUGIWARAS.has(x.replace(/_ts$/, ''))
        && estado.tripulantes[x]?.ko > 0).length;
      m.atkPct += hab.nakama * p * caidos;
    }
  }

  const bSin = bonusSinergias(estado.party);
  m.critAdd += bSin.crit ?? 0;
  m.velPct += bSin.vel ?? 0;
  m.reducao += bSin.reducao ?? 0;

  const bBest = bonusBestiario(estado);
  m.atkPct += bBest.atkPct;
  m.hpPct += bBest.hpPct;
  m.velPct += bBest.velPct;
  m.critAdd += bBest.critAdd;
  m.reducao += bBest.reducao;
  m.esquiva += bBest.esquiva;
  m.berries += bBest.berries;
  m.contraInimigo = bBest.contraInimigo;

  const bBib = bonusBiblioteca(estado);
  m.atkPct += bBib.atkPct;
  m.hpPct += bBib.hpPct;
  m.berries += bBib.berriesPct;

  for (const uid of Object.values(t.equip ?? {})) {
    if (!uid) continue;
    const item = estado.inventario?.find((i) => i.uid === uid);
    if (!item) continue;
    const refMult = 1 + (item.refino ?? 0) * BONUS_REFINO;
    for (const [k, v] of Object.entries(item.stats ?? {})) {
      const val = v * refMult;
      if (PODER_EQUIP.ligado && (k === 'atkPct' || k === 'hpPct')) {
        m[k === 'atkPct' ? 'atkPontos' : 'hpPontos'] += val * pontosPorPct(item.zona, k, t.nivel);
        continue;
      }
      if (k === 'critAdd') m.critAdd += val;
      else m[k] = (m[k] ?? 0) + val;
    }
  }

  const vestidas = Object.values(t.equip ?? {}).filter(Boolean)
    .map((uid) => estado.inventario?.find((i) => i.uid === uid)?.base).filter(Boolean);
  const qtdSets = contarSets(vestidas, BASES);
  for (const [k, v] of Object.entries(bonusDosSets(qtdSets))) m[k] = (m[k] ?? 0) + v;
  m.setEspecial = {};
  for (const id of SETS_DO_COLISEU) {
    const nv = nivelEspecial(qtdSets, id);
    if (nv) m.setEspecial[id] = nv;
  }

  for (const b of t.buffs ?? []) {
    m.atkPct += b.atk ?? 0;
    m.velPct += b.vel ?? 0;
    m.reducao += b.reducao ?? 0;
    const hab = HABILIDADES[b.hab];
    if (hab?.invulneravel) m.invulneravel = true;
    if (hab?.reflete) m.reflete = Math.max(m.reflete ?? 0, hab.reflete);
  }
  m.reducao = Math.min(0.8, m.reducao);
  m.esquiva = Math.min(0.5, m.esquiva);
  return m;
}

export function statsEfetivos(estado, id) {
  const t = estado.tripulantes[id];
  const s = statsTripulante(id, t.nivel, estado.party);
  const m = modificadores(estado, id);
  const estrela = (1 + BONUS_ESTRELA) ** Math.max(0, (t.estrelas ?? 1) - 1);
  const def = TRIPULANTES[id];
  const bSin = m.atkPontos || m.hpPontos ? bonusSinergias(estado.party) : {};
  const atkEquip = m.atkPontos ? m.atkPontos * baseReforma(def, 'atk') * (1 + (bSin.atk ?? 0)) : 0;
  const hpEquip = m.hpPontos ? m.hpPontos * baseReforma(def, 'hp') * (1 + (bSin.hp ?? 0)) : 0;
  const solo = perfilSolo(estado, id);
  const aj = REGRAS.ajusteHeroi?.[id];
  const elite = t.comida && COMIDAS[t.comida.id]?.fonte === 'elite' ? REGRAS.comidaEliteAtk ?? 1 : 1;
  const atk = (s.atk + atkEquip) * estrela * (1 + m.atkPct) * (solo?.atk ?? 1) * (aj?.atk ?? 1) * elite;
  const intervalo = s.intervalo / (1 + m.velPct);
  const crit = Math.min(0.9, s.crit + m.critAdd);
  const critMult = s.critMult > 1 ? s.critMult : 2;
  return {
    ...s,
    atk,
    hpMax: Math.round((s.hpMax + hpEquip) * estrela * (1 + m.hpPct) * (solo?.hp ?? 1) * (aj?.hp ?? 1)),
    atkEquip,
    hpEquip,
    parteEquip: { atk: atkEquip / Math.max(1e-9, s.atk + atkEquip), hp: hpEquip / Math.max(1e-9, s.hpMax + hpEquip) },
    intervalo,
    crit,
    critMult,
    dps: (atk * (1 + crit * (critMult - 1))) / intervalo,
    mods: m,
  };
}

export function bonusBerriesEstado(estado) {
  let total = bonusBerries(estado.party);
  for (const id of estado.party) total += modificadores(estado, id).berries;
  if (estado.party.length > 1) {
    total -= (bonusBestiario(estado).berries + bonusBiblioteca(estado).berriesPct) * (estado.party.length - 1);
  }
  return total;
}

export function pontosGastos(t) {
  return (t.talentos ?? []).length;
}

export function pontosTotais(t) {
  return pontosTalento(t.nivel) + Math.max(0, (t.estrelas ?? 1) - 1);
}
