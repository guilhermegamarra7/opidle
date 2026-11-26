import { COMIDAS } from '../dados/itens.js';
import { HABILIDADES } from '../dados/habilidades.js';
import { TRIPULANTES } from '../dados/tripulacao.js';
import { classeDe } from '../dados/balanceamento.js';
import { ZONAS } from '../dados/mundo.js';
import { aleatorio } from './rng.js';

export const CURA_CLASSE = { tanque: 1.5, lutador: 1.1, especialista: 1, atirador: 1, suporte: 0.9 };
export const LIMITE_PADRAO = 0.5;
export const CHANCE_DROP_COMIDA = 0;
export const CHANCE_DROP_COMIDA_CHEFE = 0.25;
export const ESTOQUE_INICIAL = { opCoxaDeCarne: 30 };
export const RITMO_COMIDA = { velocidade: 3 };
export const COMIDA_LONGA = { ligado: true, duracao: 600, fatorCura: 3 };
export function textoCuraComida(c) {
  const ritmo = COMIDA_LONGA.ligado ? COMIDA_LONGA.fatorCura : RITMO_COMIDA.velocidade;
  const dur = COMIDA_LONGA.ligado ? COMIDA_LONGA.duracao : c.duracao / RITMO_COMIDA.velocidade;
  const durTxt = dur >= 60 ? `${Math.round(dur / 60)} min` : `${Math.round(dur)} s`;
  return `${(c.cura * ritmo * 100).toFixed(1).replace('.', ',')}% HP/s por ${durTxt}`;
}

export function curaPorSeg(id, comidaId) {
  const c = COMIDAS[comidaId];
  if (!c) return 0;
  const ritmo = COMIDA_LONGA.ligado ? COMIDA_LONGA.fatorCura : RITMO_COMIDA.velocidade;
  return c.cura * ritmo * (CURA_CLASSE[classeDe(TRIPULANTES[id] ?? {})] ?? 1);
}

const TIERS = [...new Set(Object.values(COMIDAS).map((c) => c.nivel))].sort((a, b) => a - b);
export function faixaComida(comidaId) {
  const c = COMIDAS[comidaId];
  if (!c) return null;
  const i = TIERS.indexOf(c.nivel);
  return { min: c.nivel, max: TIERS[i + 2] ?? Infinity };
}
export function podeComer(comidaId, nivel) {
  const f = faixaComida(comidaId);
  return !!f && nivel >= f.min && nivel <= f.max;
}

export function melhorComida(estado, nivel, heroiId) {
  for (const pref of [estado.comidaHeroi?.[heroiId], estado.comidaPreferida]) {
    if (pref && COMIDAS[pref] && (estado.comidas?.[pref] ?? 0) > 0 && podeComer(pref, nivel)) return pref;
  }
  let melhor = null;
  for (const [k, qtd] of Object.entries(estado.comidas ?? {})) {
    const c = COMIDAS[k];
    if (!c || qtd <= 0 || !podeComer(k, nivel)) continue;
    if (!melhor || c.cura * c.duracao > COMIDAS[melhor].cura * COMIDAS[melhor].duracao) melhor = k;
  }
  return melhor;
}

export function consumirCuraProxima(t) {
  const b = t.buffs?.find((x) => HABILIDADES[x.hab]?.curaProxima);
  if (!b) return 1;
  t.buffs = t.buffs.filter((x) => x !== b);
  return 1 + HABILIDADES[b.hab].curaProxima;
}

export function duracaoComida(comidaId) {
  const c = COMIDAS[comidaId];
  if (!c) return 0;
  return COMIDA_LONGA.ligado ? COMIDA_LONGA.duracao : c.duracao / RITMO_COMIDA.velocidade;
}

export function comer(estado, id, comidaId, ev) {
  const t = estado.tripulantes[id];
  const c = COMIDAS[comidaId];
  if (!t || !c || (estado.comidas?.[comidaId] ?? 0) <= 0 || !podeComer(comidaId, t.nivel)) return false;
  estado.comidas[comidaId]--;
  t.comida = { id: comidaId, resta: duracaoComida(comidaId), bonus: consumirCuraProxima(t) };
  ev?.push({ tipo: 'comeu', id, comida: comidaId });
  return true;
}

export function passoComida(estado, id, hpMax, dt, ev) {
  const t = estado.tripulantes[id];
  const limite = estado.comidaAuto ?? LIMITE_PADRAO;
  if (!t.comida && t.hp < hpMax * limite) {
    let k = melhorComida(estado, t.nivel, id);
    if (!k && estado.comidaAutoCompra !== false) k = autoComprarComida(estado, t.nivel, ev);
    if (k) comer(estado, id, k, ev);
  }
  if (!t.comida) return;
  t.hp = Math.min(hpMax, t.hp + hpMax * curaPorSeg(id, t.comida.id) * (t.comida.bonus ?? 1) * dt);
  t.comida.resta -= dt;
  if (t.comida.resta <= 0) t.comida = null;
}

export function comidaDaIlha(zi, fonte) {
  const z = ZONAS[zi] ?? {};
  const daFonte = Object.keys(COMIDAS).filter((k) => COMIDAS[k].fonte === fonte);
  const exata = daFonte.find((k) => COMIDAS[k].ilha === z.ilha);
  if (exata) return exata;
  const nv = z.nivel?.[0] ?? 1;
  return daFonte.filter((k) => COMIDAS[k].nivel <= nv).sort((x, y) => COMIDAS[x].nivel - COMIDAS[y].nivel).pop() ?? daFonte[0];
}

export function rolarComida(estado, zi, chefe) {
  if (aleatorio(estado) >= (chefe ? CHANCE_DROP_COMIDA_CHEFE : CHANCE_DROP_COMIDA)) return null;
  const k = comidaDaIlha(zi, chefe ? 'elite' : 'comum');
  if (!k) return null;
  const qtd = 1;
  estado.comidas ??= {};
  estado.comidas[k] = (estado.comidas[k] ?? 0) + qtd;
  return { id: k, qtd };
}

export const AUTO_COMPRA = 20;
export function autoComprarComida(estado, nivel, ev) {
  const k = Object.keys(COMIDAS).filter((x) => COMIDAS[x].fonte === 'comum' && podeComer(x, nivel)).sort((a, b) => COMIDAS[b].nivel - COMIDAS[a].nivel)[0];
  if (!k || !comprarComida(estado, k, AUTO_COMPRA)) return null;
  ev?.push({ tipo: 'comprouComida', comida: k, qtd: AUTO_COMPRA, custo: COMIDAS[k].preco * AUTO_COMPRA });
  return k;
}

export function comprarComida(estado, comidaId, qtd = 10) {
  const c = COMIDAS[comidaId];
  if (!c) return false;
  const custo = c.preco * qtd;
  if (estado.berries < custo) return false;
  estado.berries -= custo;
  estado.comidas ??= {};
  estado.comidas[comidaId] = (estado.comidas[comidaId] ?? 0) + qtd;
  return true;
}
