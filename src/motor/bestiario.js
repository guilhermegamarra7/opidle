import { BESTIARIO } from '../dados/bestiario.js';

export function registrarAbateBestiario(estado, inimigoId) {
  estado.bestiario ??= { abates: {}, marcos: {} };
  estado.bestiario.abates[inimigoId] = (estado.bestiario.abates[inimigoId] ?? 0) + 1;
}

export function abatesDoInimigo(estado, inimigoId) {
  return estado.bestiario?.abates?.[inimigoId] ?? 0;
}

export function marcoResgatado(estado, inimigoId, indiceMarco) {
  return Boolean(estado.bestiario?.marcos?.[inimigoId]?.includes(indiceMarco));
}

export function podeResgatarMarco(estado, inimigoId, indiceMarco) {
  const def = BESTIARIO[inimigoId];
  if (!def || !def.marcos[indiceMarco]) return false;
  const abates = abatesDoInimigo(estado, inimigoId);
  const meta = def.marcos[indiceMarco].abates;
  return abates >= meta && !marcoResgatado(estado, inimigoId, indiceMarco);
}

export function resgatarMarco(estado, inimigoId, indiceMarco) {
  if (!podeResgatarMarco(estado, inimigoId, indiceMarco)) return null;
  const def = BESTIARIO[inimigoId];
  const marco = def.marcos[indiceMarco];

  estado.bestiario ??= { abates: {}, marcos: {} };
  estado.bestiario.marcos[inimigoId] ??= [];
  estado.bestiario.marcos[inimigoId].push(indiceMarco);

  if (marco.cristais) {
    estado.gacha.cristais += marco.cristais;
  }
  if (marco.berries) {
    estado.berries += marco.berries;
    estado.berriesTotal += marco.berries;
  }

  return marco;
}

export function marcosPendentes(estado) {
  let total = 0;
  for (const [id, def] of Object.entries(BESTIARIO)) {
    for (let i = 0; i < def.marcos.length; i++) {
      if (podeResgatarMarco(estado, id, i)) total++;
    }
  }
  return total;
}

export function bonusBestiario(estado) {
  const b = {
    atkPct: 0,
    hpPct: 0,
    velPct: 0,
    critAdd: 0,
    reducao: 0,
    esquiva: 0,
    berries: 0,
    contraInimigo: {},
  };
  const marcos = estado.bestiario?.marcos ?? {};
  for (const [id, indices] of Object.entries(marcos)) {
    const def = BESTIARIO[id];
    if (!def) continue;
    for (const idx of indices) {
      const m = def.marcos[idx];
      if (!m) continue;
      if (m.bonusAtk) {
        b.contraInimigo[id] = (b.contraInimigo[id] ?? 0) + m.bonusAtk;
      }
      if (m.bonusHp) b.hpPct += m.bonusHp;
      if (m.bonusVel) b.velPct += m.bonusVel;
      if (m.bonusCrit) b.critAdd += m.bonusCrit;
      if (m.bonusReducao) b.reducao += m.bonusReducao;
      if (m.bonusEsquiva) b.esquiva += m.bonusEsquiva;
      if (m.bonusBerries) b.berries += m.bonusBerries;
    }
  }
  return b;
}
