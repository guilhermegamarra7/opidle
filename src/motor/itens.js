import {
  BASES, SLOTS, TIPOS_ITEM, RARIDADES_ITEM, AFIXOS, CHANCE_DROP, CHANCE_EXCLUSIVO_CHEFE,
  BAU, MATERIAIS, CHANCE_MATERIAL, ILHAS_POR_MATERIAL, ORDEM_MATERIAIS, REFINO_MAX, BONUS_REFINO,
  CHANCE_REFINO, MATERIAIS_REFINO, QTD_LINGOTE_REFINO, MATERIAIS_REFORJA, RECEITAS, slotsDoTipo, ORDEM_RARIDADE, CUBO,
  forcaTier, PRINCIPAIS, fatorSecundario, BONUS_CHEFE, CHANCE_PECA_CHEFE, TIPO_ANTIGO,
} from '../dados/itens.js';
import { ZONAS } from '../dados/mundo.js';
import { SETS, SET_DA_ZONA, CHANCE_BAU, chanceBauBase, PESO_BAU_MOB, PESO_BAU_CHEFE, ITENS_DO_BAU, CHANCE_PECA_CHEFE_ILHA, PESO_PECA_CHEFE } from '../dados/sets.js';
import { curva, RARIDADE_MAX, precoItemNivel, VENDA_FRACAO } from '../dados/balanceamento.js';
import { heroiSozinho } from './formulas.js';
import { bonusBerriesEstado } from './habilidades.js';
import { PODER_EQUIP } from '../dados/balanceamento.js';
import { aleatorio, escolher, escolherPorPeso } from './rng.js';
import { bonusBiblioteca } from './navio.js';
import { registrarProgressoDiaria } from './diarias_progresso.js';

const BASES_NORMAIS = Object.keys(BASES).filter((k) => !BASES[k].heroi && !BASES[k].chefe && !BASES[k].set && !BASES[k].chefeDe);
const GENERICAS = BASES_NORMAIS.filter((k) => !BASES[k].ilha);

const POOL_ILHA = {};
export function poolDaZona(zi) {
  const ilha = ZONAS[zi]?.ilha ?? '';
  if (POOL_ILHA[ilha]) return POOL_ILHA[ilha];
  const proprias = BASES_NORMAIS.filter((k) => BASES[k].ilha === ilha);
  const tipos = new Set(proprias.map((k) => BASES[k].tipo));
  const pool = [...proprias, ...GENERICAS.filter((k) => !tipos.has(BASES[k].tipo))];
  POOL_ILHA[ilha] = pool;
  return pool;
}

export function pecasDoChefe(chefeId) {
  return Object.keys(BASES).filter((k) => BASES[k].chefe === chefeId);
}

export function tierDaZona(zi) {
  const z = ZONAS[zi] ?? ZONAS[0];
  return forcaTier(z.nivel?.[0] ?? 1);
}
const BASES_POR_TIPO = {};
for (const [k, def] of Object.entries(BASES)) {
  BASES_POR_TIPO[def.tipo] ??= [];
  BASES_POR_TIPO[def.tipo].push(k);
}

const KIT_COMUM = new Map();
function somaKitComum(zi, k) {
  const chave = `${zi}|${k}`;
  if (KIT_COMUM.has(chave)) return KIT_COMUM.get(chave);
  const set = setDaZona(zi);
  let soma = 0;
  if (set) {
    for (const b of SETS[set].pecas) soma += BASES[b].stats[k] ?? 0;
  } else {
    const porTipo = {};
    for (const b of poolDaZona(zi)) {
      const t = TIPO_ANTIGO[BASES[b].tipo] ?? BASES[b].tipo;
      (porTipo[t] ??= []).push(BASES[b].stats[k] ?? 0);
    }
    for (const vs of Object.values(porTipo)) soma += vs.reduce((a, v) => a + v, 0) / vs.length;
  }
  soma *= tierDaZona(zi);
  KIT_COMUM.set(chave, soma);
  return soma;
}
export function nivelDoEquip(zi) {
  const z = ZONAS[zi] ?? ZONAS[0];
  const [a, b] = z.nivel ?? [1, 1];
  return Math.max(1, Math.round((a + b) / 2));
}
export function equipDaZona(zi, k, nv = nivelDoEquip(zi)) {
  const h = heroiSozinho(nv, k === 'atkPct' ? 'atk' : 'hp');
  return Math.max(curva(nv) * (1 + somaKitComum(zi, k)) - h, PODER_EQUIP.pisoEquip * h);
}

const FASES_ILHA = {};
function fasesDaIlha(ilha) {
  if (FASES_ILHA[ilha]) return FASES_ILHA[ilha];
  const lista = [];
  ZONAS.forEach((z, zi) => {
    if (z.ilha === ilha && !z.instancia && !z.evento && !z.semMobs && z.semanal === undefined && z.nivel?.[1] > 0 && z.inimigos?.length) lista.push(zi);
  });
  lista.sort((a, b) => ZONAS[a].nivel[0] - ZONAS[b].nivel[0]);
  FASES_ILHA[ilha] = lista;
  return lista;
}
export function faixaDaIlha(zi) {
  const ilha = ZONAS[zi]?.ilha;
  if (!ilha || !SET_DA_ZONA[ilha]) return null;
  const fases = fasesDaIlha(ilha);
  if (!fases.length) return null;
  return { min: Math.max(1, ZONAS[fases[0]].nivel[0]), max: ZONAS[fases.at(-1)].nivel[1], teto: nivelDoEquip(fases.at(-1)), fases };
}
export function referenciaDaPeca(zi, nivel = null) {
  const f = faixaDaIlha(zi);
  if (!f) return { zona: zi, nivel: nivelDoEquip(zi) };
  const nv = Math.min(f.teto, Math.max(f.min, Math.round(nivel ?? f.teto)));
  let zona = f.fases[0];
  for (const fz of f.fases) if (ZONAS[fz].nivel[0] <= nv) zona = fz;
  return { zona, nivel: nv };
}
export function pontosPorPct(zi, k, nivel = null) {
  const z = zi ?? 0;
  const soma = somaKitComum(z, k);
  if (!(soma > 0)) return 0;
  const ref = referenciaDaPeca(z, nivel);
  return equipDaZona(ref.zona, k, ref.nivel) / soma;
}
export function pontosDoItem(item, nivel = null) {
  const ref = 1 + (item.refino ?? 0) * BONUS_REFINO;
  return {
    atk: (item.stats?.atkPct ?? 0) * ref * pontosPorPct(item.zona, 'atkPct', nivel),
    hp: (item.stats?.hpPct ?? 0) * ref * pontosPorPct(item.zona, 'hpPct', nivel),
  };
}
export function darArmaInicial(estado, heroi) {
  const zi = ZONAS.findIndex((_, i) => setDaZona(i));
  const set = zi >= 0 ? setDaZona(zi) : null;
  const base = set ? SETS[set].pecas.find((b) => BASES[b].tipo === 'arma') : null;
  if (!base) return null;
  const item = gerarItem(estado, zi, false, base, 'comum');
  item.nivelReq = 1;
  estado.inventario.push(item);
  estado.tripulantes[heroi].obtido = true;
  equipar(estado, heroi, item.uid, 'arma');
  return item;
}

export function itemPorUid(estado, uid) {
  return estado.inventario.find((i) => i.uid === uid) ?? null;
}

export function ondeEquipado(estado, uid) {
  if (!uid) return [null, null];
  for (const [id, t] of Object.entries(estado.tripulantes)) {
    for (const [slot, itemUid] of Object.entries(t.equip ?? {})) {
      if (itemUid === uid) return [id, slot];
    }
  }
  return [null, null];
}

export function donoDoItem(estado, uid) {
  return ondeEquipado(estado, uid)[0];
}

export function nivelPrecoItem(item) {
  const z = ZONAS[item.zona] ?? ZONAS[0];
  const [n0, n1] = z.mobs ?? z.nivel ?? [1, 1];
  return Math.max(item.nivelReq ?? 1, Math.round((n0 + n1) / 2));
}
export function precoItem(item) {
  const multRefino = 1 + (item.refino ?? 0) * 0.2;
  return precoItemNivel(nivelPrecoItem(item), item.raridade) * multRefino;
}
export function valorVenda(item) {
  return Math.max(1, Math.round(precoItem(item) * VENDA_FRACAO));
}

export function poderItem(item, nivel = null) {
  const refMult = 1 + (item.refino ?? 0) * BONUS_REFINO;
  if (PODER_EQUIP.ligado) {
    const pts = pontosDoItem(item, nivel);
    const forca = curva(referenciaDaPeca(item.zona ?? 0, nivel).nivel);
    let soma = pts.atk + pts.hp;
    for (const [k, v] of Object.entries(item.stats ?? {})) {
      if (k === 'atkPct' || k === 'hpPct') continue;
      const peso = k === 'critAdd' || k === 'reducao' || k === 'esquiva' ? 2 : 1;
      soma += v * refMult * peso * forca;
    }
    return soma;
  }
  let soma = 0;
  for (const [k, v] of Object.entries(item.stats ?? {})) {
    const peso = k === 'critAdd' || k === 'reducao' || k === 'esquiva' ? 2 : 1;
    soma += v * peso;
  }
  return soma * refMult;
}

export function statsTotaisItem(item) {
  const refMult = 1 + (item.refino ?? 0) * BONUS_REFINO;
  const resultado = {};
  for (const [k, v] of Object.entries(item.stats ?? {})) {
    resultado[k] = Math.round(v * refMult * 1000) / 1000;
  }
  return resultado;
}

function sortearAfixos(estado, baseKey, qtdAfixos, zi) {
  const stats = {};
  const baseDef = BASES[baseKey];
  const multZona = 1 + 0.2 * zi;

  for (const [k, v] of Object.entries(baseDef.stats)) {
    stats[k] = v;
  }

  const chavesAfixo = Object.keys(AFIXOS);
  for (let i = 0; i < qtdAfixos; i++) {
    const chave = escolher(estado, chavesAfixo);
    const valorBase = AFIXOS[chave];
    const valor = valorBase * multZona * (0.85 + 0.3 * aleatorio(estado));
    stats[chave] = (stats[chave] ?? 0) + valor;
  }

  for (const k of Object.keys(stats)) {
    stats[k] = Math.round(stats[k] * 1000) / 1000;
  }
  return stats;
}

export function gerarItem(estado, zi, chefe = false, baseForcada = null, raridadeForcada = null, chefeId = null) {
  let baseKey = baseForcada;
  if (!baseKey && chefe) {
    const pecas = chefeId ? pecasDoChefe(chefeId) : [];
    if (pecas.length && aleatorio(estado) < CHANCE_PECA_CHEFE) baseKey = escolher(estado, pecas);
    else if (aleatorio(estado) < CHANCE_EXCLUSIVO_CHEFE) {
      baseKey = escolher(estado, Object.keys(BASES).filter((k) => BASES[k].heroi));
    }
  }
  if (!baseKey) baseKey = escolher(estado, poolDaZona(zi));

  let raridade = raridadeForcada;
  if (!raridade) {
    const raridades = Object.entries(RARIDADES_ITEM).filter(([k, r]) => (chefe ? r.pesoChefe : r.peso) > 0 && raridadePermitida(k));
    raridade = escolherPorPeso(estado, raridades, ([, r]) => (chefe ? r.pesoChefe : r.peso))[0];
  }

  if (!raridadePermitida(raridade)) raridade = RARIDADE_MAX;
  const defBase = BASES[baseKey];
  const defRaridade = RARIDADES_ITEM[raridade];
  const f = tierDaZona(zi);
  const fSec = fatorSecundario(f);
  const multBase = defRaridade.mult * (defBase.chefe ? BONUS_CHEFE : 1);

  const stats = {};
  const somar = (k, v) => { stats[k] = Math.round(((stats[k] ?? 0) + v) * 1000) / 1000; };
  for (const [k, v] of Object.entries(defBase.stats)) {
    somar(k, v * multBase * (PRINCIPAIS.has(k) ? f : fSec) * (0.9 + 0.2 * aleatorio(estado)));
  }

  const chavesAfixo = Object.keys(AFIXOS);
  for (let i = 0; i < defRaridade.extras; i++) {
    const chave = escolher(estado, chavesAfixo);
    somar(chave, AFIXOS[chave] * (PRINCIPAIS.has(chave) ? f : fSec) * (0.85 + 0.3 * aleatorio(estado)));
  }

  for (const [k, v] of Object.entries(defRaridade.bonus ?? {})) somar(k, v * fSec);

  return {
    uid: estado.itemUid++,
    base: baseKey,
    raridade,
    zona: zi,
    nivelReq: nivelRequisito(zi),
    refino: 0,
    stats,
  };
}

export function nivelRequisito(zi) {
  const z = ZONAS[zi];
  if (!z) return 1;
  const f = faixaDaIlha(zi);
  if (f) return f.min;
  return Math.max(1, z.desbloqueio ?? z.nivel?.[0] ?? 1);
}

export function podeUsarItem(estado, heroi, item) {
  return (estado.tripulantes[heroi]?.nivel ?? 0) >= (item.nivelReq ?? 1);
}

let _ordemIlhas = null;
function ordemIlhas() {
  if (!_ordemIlhas) {
    _ordemIlhas = [];
    for (const z of ZONAS) if (z?.ilha && !_ordemIlhas.includes(z.ilha)) _ordemIlhas.push(z.ilha);
  }
  return _ordemIlhas;
}

export function ilhaDoItem(item) {
  if (!item) return null;
  const setId = BASES[item.base]?.set;
  if (setId && SETS[setId]) return SETS[setId].zona ?? 'Coliseu';
  return ZONAS[item.zona]?.ilha ?? BASES[item.base]?.ilha ?? 'Geral';
}

export function indiceIlha(nomeIlha) {
  const idx = ordemIlhas().indexOf(nomeIlha);
  return idx >= 0 ? idx : 999;
}

export function raridadePermitida(raridade) {
  const i = ORDEM_RARIDADE.indexOf(raridade);
  return i >= 0 && i <= ORDEM_RARIDADE.indexOf(RARIDADE_MAX);
}

export function proximaRaridade(raridade) {
  const i = ORDEM_RARIDADE.indexOf(raridade);
  if (i >= ORDEM_RARIDADE.indexOf(RARIDADE_MAX)) return null;
  return i >= 0 && i < ORDEM_RARIDADE.length - 1 ? ORDEM_RARIDADE[i + 1] : null;
}

export function custoCubo(raridade) {
  return CUBO.berries[ORDEM_RARIDADE.indexOf(raridade)] ?? Infinity;
}

export function podeSintetizar(estado, uids) {
  if (!Array.isArray(uids) || uids.length !== CUBO.qtd || new Set(uids).size !== CUBO.qtd) return false;
  const itens = uids.map((u) => itemPorUid(estado, u));
  if (itens.some((i) => !i || donoDoItem(estado, i.uid))) return false;
  const rar = itens[0].raridade;
  const ilha = ilhaDoItem(itens[0]);
  if (!proximaRaridade(rar) || !ilha) return false;
  if (itens.some((i) => i.raridade !== rar || ilhaDoItem(i) !== ilha)) return false;
  return estado.berries >= custoCubo(rar);
}

export function autoSelecionarCubo(estado, { raridade = null, ilha = null } = {}) {
  const livres = (estado?.inventario ?? []).filter((i) => {
    if (!i || donoDoItem(estado, i.uid) || !proximaRaridade(i.raridade)) return false;
    if (raridade && raridade !== 'todos' && i.raridade !== raridade) return false;
    if (ilha && ilha !== 'todas' && ilhaDoItem(i) !== ilha) return false;
    return true;
  });

  const grupos = new Map();
  for (const it of livres) {
    const il = ilhaDoItem(it);
    if (!il) continue;
    const chave = `${il}|${it.raridade}`;
    let lista = grupos.get(chave);
    if (!lista) {
      lista = [];
      grupos.set(chave, lista);
    }
    lista.push(it);
  }

  const candidatos = [...grupos.entries()]
    .filter(([, lista]) => lista.length >= CUBO.qtd)
    .map(([chave, lista]) => {
      const [il, rar] = chave.split('|');
      return { il, rar, lista };
    });

  if (!candidatos.length) return [];

  candidatos.sort((a, b) =>
    ORDEM_RARIDADE.indexOf(a.rar) - ORDEM_RARIDADE.indexOf(b.rar)
    || indiceIlha(a.il) - indiceIlha(b.il)
    || b.lista.length - a.lista.length,
  );

  const escolhido = candidatos[0].lista.slice().sort((a, b) =>
    (a.refino ?? 0) - (b.refino ?? 0)
    || poderItem(a) - poderItem(b)
    || a.uid - b.uid,
  );

  return escolhido.slice(0, CUBO.qtd).map((i) => i.uid);
}

export function sintetizar(estado, uids) {
  if (!podeSintetizar(estado, uids)) return null;
  const itens = uids.map((u) => itemPorUid(estado, u));
  const rar = itens[0].raridade;
  const ilha = ilhaDoItem(itens[0]);
  estado.berries -= custoCubo(rar);
  const setIlha = SET_DA_ZONA[ilha] ?? null;
  let zi = Math.max(...itens.map((i) => i.zona ?? 0));
  if (setIlha && ZONAS[zi]?.ilha !== ilha) zi = zonaDoSet(setIlha);
  estado.inventario = estado.inventario.filter((i) => !uids.includes(i.uid));
  const set = setDaZona(zi);
  const novo = gerarItem(estado, zi, false, set ? escolher(estado, SETS[set].pecas) : null, proximaRaridade(rar));
  estado.inventario.push(novo);
  return novo;
}

export function materialDaZona(zi) {
  const idx = Math.max(0, ordemIlhas().indexOf(ZONAS[zi]?.ilha));
  return ORDEM_MATERIAIS[Math.min(ORDEM_MATERIAIS.length - 1, Math.floor(idx / ILHAS_POR_MATERIAL))];
}

export function rolarMaterial(estado, zi) {
  if (aleatorio(estado) >= CHANCE_MATERIAL) return null;
  const tipo = materialDaZona(zi);
  estado.materiais ??= {};
  estado.materiais[tipo] = (estado.materiais[tipo] ?? 0) + 1;
  return tipo;
}

export function setDaZona(zi) {
  return SET_DA_ZONA[ZONAS[zi]?.ilha] ?? null;
}
export function chaveBau(set, grau) {
  return `${set}|${grau}`;
}
export function zonaDoSet(set) {
  const fases = SETS[set]?.zona ? fasesDaIlha(SETS[set].zona) : [];
  return fases.length ? fases.at(-1) : 0;
}

function rolarBau(estado, zi, chefe, { garantir = false, naoAbrirAuto = false } = {}) {
  const set = setDaZona(zi);
  if (!set) return null;
  const chanceBau = Math.min(1, chanceBauBase(set) * (1 + bonusBiblioteca(estado).dropPct + Math.max(0, bonusBerriesEstado(estado))));
  if (!chefe && !garantir && aleatorio(estado) >= chanceBau) return null;
  return darBauDaIlha(estado, zi, chefe ? PESO_BAU_CHEFE : PESO_BAU_MOB, { naoAbrirAuto });
}

export function darBauDaIlha(estado, zi, pesos = PESO_BAU_CHEFE, { naoAbrirAuto = false } = {}) {
  const set = setDaZona(zi);
  if (!set) return null;
  const grau = escolherPorPeso(estado, Object.entries(pesos), ([, p]) => p)[0];
  estado.baus ??= {};
  const chave = chaveBau(set, grau);
  estado.baus[chave] = (estado.baus[chave] ?? 0) + 1;
  const aberto = !naoAbrirAuto && estado.abrirBausAuto ? abrirBauAuto(estado, chave) : null;
  return { set, grau, zona: zi, aberto };
}

export function abrirBauAuto(estado, chave) {
  if (estado.inventario.length >= (estado.bauCapacidade ?? BAU.inicial)) return null;
  const r = abrirBau(estado, chave);
  if (!r?.item) return null;
  const it = r.item;
  const modo = estado.gestaoAuto?.[it.raridade] ?? 'guardar';
  const proteger = ORDEM_RARIDADE.indexOf(it.raridade) >= ORDEM_RARIDADE.indexOf('lendario') || Boolean(BASES[it.base].heroi || BASES[it.base].chefe || BASES[it.base].chefeDe);
  if (!proteger && modo === 'vender') {
    const valor = vender(estado, it.uid);
    return { item: it, vendido: valor };
  }
  return { item: it, vendido: 0 };
}

export function registrarVendaDia(estado, valor) {
  if (!(valor > 0)) return;
  const hoje = new Date().toDateString();
  if (estado.vendasDia?.dia !== hoje) estado.vendasDia = { dia: hoje, berries: 0, itens: 0 };
  estado.vendasDia.berries += valor;
  estado.vendasDia.itens += 1;
}

export function totalBaus(estado) {
  return Object.values(estado.baus ?? {}).reduce((a, b) => a + b, 0);
}

export function abrirBau(estado, chave) {
  if (!(estado.baus?.[chave] > 0)) return null;
  if (estado.inventario.length >= (estado.bauCapacidade ?? BAU.inicial)) return { cheio: true };
  const [set, grau] = chave.split('|');
  const def = SETS[set];
  if (!def) return null;
  estado.baus[chave]--;
  if (!estado.baus[chave]) delete estado.baus[chave];
  const raridade = escolherPorPeso(estado, Object.entries(ITENS_DO_BAU[grau]), ([, p]) => p)[0];
  const item = gerarItem(estado, zonaDoSet(set), false, escolher(estado, def.pecas), raridade);
  estado.inventario.push(item);
  registrarProgressoDiaria(estado, 'baus', 1);
  return { item };
}

export function rolarDrop(estado, zi, chefe, chefeId = null, opcoes = {}) {
  const materialDropado = rolarMaterial(estado, zi);

  const set = setDaZona(zi);
  if (set) {
    const bau = rolarBau(estado, zi, chefe, {
      garantir: Boolean(opcoes?.garantirBau),
      naoAbrirAuto: Boolean(opcoes?.naoAbrirAuto),
    });
    const pecas = chefe ? SETS[set].chefePecas : [];
    if (!pecas.length || aleatorio(estado) >= CHANCE_PECA_CHEFE_ILHA) {
      return bau || materialDropado ? { bau, material: materialDropado } : null;
    }
    const raridade = escolherPorPeso(estado, Object.entries(PESO_PECA_CHEFE), ([, p]) => p)[0];
    const item = gerarItem(estado, zi, false, escolher(estado, pecas), raridade);
    if (estado.inventario.length >= (estado.bauCapacidade ?? BAU.inicial)) {
      const valor = valorVenda(item);
      estado.berries += valor;
      estado.berriesTotal += valor;
      return { bau, item, vendido: valor, bauCheio: true, material: materialDropado };
    }
    estado.inventario.push(item);
    return { bau, item, vendido: 0, material: materialDropado };
  }

  const chanceDrop = CHANCE_DROP * (1 + bonusBiblioteca(estado).dropPct);
  if (!chefe && aleatorio(estado) >= chanceDrop) {
    return materialDropado ? { material: materialDropado } : null;
  }

  const item = gerarItem(estado, zi, chefe, null, null, chefeId);
  const modoAuto = estado.gestaoAuto?.[item.raridade] ?? 'guardar';

  const proteger = ORDEM_RARIDADE.indexOf(item.raridade) >= ORDEM_RARIDADE.indexOf('lendario') || Boolean(BASES[item.base].heroi || BASES[item.base].chefe || BASES[item.base].chefeDe);

  if (!proteger && modoAuto === 'vender') {
    const valor = valorVenda(item);
    estado.berries += valor;
    estado.berriesTotal += valor;
    return { item, vendido: valor, material: materialDropado };
  }

  const cap = estado.bauCapacidade ?? BAU.inicial;
  if (estado.inventario.length >= cap) {
    const valor = valorVenda(item);
    estado.berries += valor;
    estado.berriesTotal += valor;
    return { item, vendido: valor, bauCheio: true, material: materialDropado };
  }

  estado.inventario.push(item);
  return { item, vendido: 0, material: materialDropado };
}

export function equipar(estado, heroi, uid, slotAlvo = null) {
  const item = itemPorUid(estado, uid);
  const t = estado.tripulantes[heroi];
  if (!item || !t?.obtido) return false;

  const defBase = BASES[item.base];
  if (!podeUsarItem(estado, heroi, item)) return false;

  let slot = slotAlvo;
  if (slot) {
    if (SLOTS[slot].tipo !== defBase.tipo) return false;
  } else {
    const slotsCompativeis = slotsDoTipo(defBase.tipo);
    slot = slotsCompativeis.find((s) => !t.equip[s]) ?? slotsCompativeis[0];
  }

  t.equip ??= {};
  const [donoAtual, slotAtual] = ondeEquipado(estado, uid);
  if (donoAtual) {
    estado.tripulantes[donoAtual].equip[slotAtual] = null;
  }

  t.equip[slot] = uid;
  return true;
}

export function desequipar(estado, heroi, slot) {
  const t = estado.tripulantes[heroi];
  if (!t?.equip?.[slot]) return false;
  t.equip[slot] = null;
  return true;
}

export function vender(estado, uid) {
  if (RARIDADES_ITEM[itemPorUid(estado, uid)?.raridade]?.travado) return 0;
  const item = itemPorUid(estado, uid);
  if (!item || donoDoItem(estado, uid)) return 0;
  estado.inventario = estado.inventario.filter((i) => i.uid !== uid);
  const valor = valorVenda(item);
  estado.berries += valor;
  estado.berriesTotal += valor;
  registrarVendaDia(estado, valor);
  return valor;
}

export function adicionarMateriais(estado, mats) {
  estado.materiais ??= {};
  for (const [k, v] of Object.entries(mats)) {
    estado.materiais[k] = (estado.materiais[k] ?? 0) + v;
  }
}

export function venderPorRaridade(estado, raridade) {
  let total = 0;
  for (const item of [...estado.inventario]) {
    if (item.raridade === raridade && !donoDoItem(estado, item.uid) && !BASES[item.base].heroi) {
      total += vender(estado, item.uid);
    }
  }
  return total;
}

export function pecaServe(estado, it, grupos = null) {
  for (const id of estado.party ?? []) {
    const t = estado.tripulantes[id];
    if (!t || !podeUsarItem(estado, id, it)) continue;
    for (const slot of slotsDoTipo(BASES[it.base]?.tipo)) {
      const at = t.equip?.[slot] ? itemPorUid(estado, t.equip[slot]) : null;
      if (!at || poderItem(it, t.nivel) > poderItem(at, t.nivel)) return true;
    }
  }
  if (it.raridade === 'raro' && grupos) return (grupos[`${ilhaDoItem(it)}|raro`] ?? 0) >= 3;
  return false;
}
export function itensQueNaoServem(estado) {
  const grupos = {};
  for (const it of estado.inventario) { const k = `${ilhaDoItem(it)}|${it.raridade}`; grupos[k] = (grupos[k] ?? 0) + 1; }
  const limite = ORDEM_RARIDADE.indexOf('lendario');
  return estado.inventario.filter((it) => ORDEM_RARIDADE.indexOf(it.raridade) < limite && !donoDoItem(estado, it.uid)
    && !BASES[it.base]?.heroi && !RARIDADES_ITEM[it.raridade]?.travado && !pecaServe(estado, it, grupos));
}
export function venderQueNaoServem(estado) {
  let total = 0, qtd = 0;
  for (const it of itensQueNaoServem(estado)) { const v = vender(estado, it.uid); if (v) { total += v; qtd++; } }
  return { total, qtd };
}

export function venderComuns(estado) {
  return venderPorRaridade(estado, 'comum');
}

const RAR_TETO_REFINO = 'imortal';
export function custoRefinoBerries(item) {
  const rar = ORDEM_RARIDADE.indexOf(item.raridade) > ORDEM_RARIDADE.indexOf(RAR_TETO_REFINO) ? RAR_TETO_REFINO : item.raridade;
  return Math.round(precoItemNivel(nivelPrecoItem(item), rar) * 0.1 * (1.3 ** (item.refino ?? 0)));
}

export function materiaisRefino(item) {
  const nv = item?.refino ?? 0;
  return { [materialDaZona(item?.zona ?? 0)]: QTD_LINGOTE_REFINO(nv) };
}

export function podeRefinar(estado, uid) {
  const item = itemPorUid(estado, uid);
  if (!item || (item.refino ?? 0) >= REFINO_MAX) return false;
  const nv = item.refino ?? 0;
  const custoB = custoRefinoBerries(item);
  if (estado.berries < custoB) return false;
  const matsReq = materiaisRefino(item);
  for (const [mat, qtd] of Object.entries(matsReq)) {
    if ((estado.materiais?.[mat] ?? 0) < qtd) return false;
  }
  return true;
}

export function refinar(estado, uid) {
  const item = itemPorUid(estado, uid);
  if (!podeRefinar(estado, uid)) return null;
  const nv = item.refino ?? 0;
  const custoB = custoRefinoBerries(item);
  estado.berries -= custoB;
  const matsReq = materiaisRefino(item);
  for (const [mat, qtd] of Object.entries(matsReq)) {
    estado.materiais[mat] -= qtd;
  }

  const chance = CHANCE_REFINO[nv] ?? 0.3;
  const sucesso = aleatorio(estado) < chance;
  if (sucesso) {
    item.refino = nv + 1;
  }
  return { sucesso, novoNivel: item.refino };
}

export function podeReforjar(estado, uid) {
  const item = itemPorUid(estado, uid);
  if (!item || item.raridade === 'comum') return false;
  const req = MATERIAIS_REFORJA[item.raridade];
  if (!req) return false;
  for (const [mat, qtd] of Object.entries(req)) {
    if ((estado.materiais?.[mat] ?? 0) < qtd) return false;
  }
  return true;
}

export function reforjar(estado, uid) {
  const item = itemPorUid(estado, uid);
  if (!podeReforjar(estado, uid)) return false;
  const req = MATERIAIS_REFORJA[item.raridade];
  for (const [mat, qtd] of Object.entries(req)) {
    estado.materiais[mat] -= qtd;
  }

  const defBase = BASES[item.base];
  const defRaridade = RARIDADES_ITEM[item.raridade];
  const mult = defRaridade.mult * (1 + 0.2 * item.zona);

  const stats = {};
  for (const [k, v] of Object.entries(defBase.stats)) {
    stats[k] = Math.round(v * mult * (0.85 + 0.3 * aleatorio(estado)) * 1000) / 1000;
  }
  for (let i = 0; i < defRaridade.extras; i++) {
    const chave = escolher(estado, Object.keys(AFIXOS));
    const valor = AFIXOS[chave] * (1 + 0.15 * item.zona) * (0.85 + 0.3 * aleatorio(estado));
    stats[chave] = Math.round(((stats[chave] ?? 0) + valor) * 1000) / 1000;
  }
  item.stats = stats;
  return true;
}

export function custoForjaBerries(receitaId, zi) {
  const r = RECEITAS[receitaId];
  if (!r) return 0;
  const z = ZONAS[zi] ?? ZONAS[0];
  const [n0, n1] = z.mobs ?? z.nivel ?? [1, 1];
  return precoItemNivel(Math.round((n0 + n1) / 2), 'comum') * (r.fatorPreco ?? 1);
}

export function podeForjar(estado, tipo, receitaId) {
  const r = RECEITAS[receitaId];
  if (!r || !TIPOS_ITEM[tipo]) return false;
  const zi = Math.max(0, estado.zonas.findLastIndex((z) => z.liberada));
  if (estado.berries < custoForjaBerries(receitaId, zi)) return false;
  for (const [mat, qtd] of Object.entries(r.materiais)) {
    if ((estado.materiais?.[mat] ?? 0) < qtd) return false;
  }
  const cap = estado.bauCapacidade ?? BAU.inicial;
  if (estado.inventario.length >= cap) return false;
  return true;
}

export function forjar(estado, tipo, receitaId) {
  if (!podeForjar(estado, tipo, receitaId)) return null;
  const r = RECEITAS[receitaId];
  const zi = Math.max(0, estado.zonas.findLastIndex((z) => z.liberada));

  estado.berries -= custoForjaBerries(receitaId, zi);
  for (const [mat, qtd] of Object.entries(r.materiais)) {
    estado.materiais[mat] -= qtd;
  }

  const pesos = Object.entries(r.pesos);
  const raridade = escolherPorPeso(estado, pesos, ([, peso]) => peso)[0];

  let baseKey = null;
  if (r.exclusivo && aleatorio(estado) < r.exclusivo) {
    const exclusivos = Object.keys(BASES).filter((k) => BASES[k].tipo === tipo && BASES[k].heroi);
    if (exclusivos.length) baseKey = escolher(estado, exclusivos);
  }
  if (!baseKey) {
    const compativeis = (BASES_POR_TIPO[tipo] ?? []).filter((k) => !BASES[k].heroi && !BASES[k].set && !BASES[k].chefeDe);
    baseKey = escolher(estado, compativeis.length ? compativeis : BASES_NORMAIS);
  }

  const item = gerarItem(estado, zi, false, baseKey, raridade);
  estado.inventario.push(item);
  return item;
}

export function custoExpansaoBau(estado) {
  const cap = estado.bauCapacidade ?? BAU.inicial;
  if (cap >= BAU.maximo) return null;
  const passos = Math.floor((cap - BAU.inicial) / BAU.passo);
  return Math.round(BAU.custoBase * (BAU.fator ** passos));
}

export function expandirBau(estado) {
  const custo = custoExpansaoBau(estado);
  if (custo === null || estado.berries < custo) return false;
  estado.berries -= custo;
  estado.bauCapacidade = (estado.bauCapacidade ?? BAU.inicial) + BAU.passo;
  return true;
}
