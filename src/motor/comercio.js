import {
  NPCS_ILHAS, NPC_POR_SET, MULT_PRECO_NPC_EQUIP, MULT_PRECO_NPC_ARMA,
  RMT_CONFIG, MODELOS_OFERTAS_RMT, SEMENTE_VERSAO_RMT,
} from '../dados/comercio.js';
import { SETS } from '../dados/sets.js';
import { BASES, COMIDAS, RARIDADES_ITEM, BAU, PRINCIPAIS, fatorSecundario } from '../dados/itens.js';
import { arredondarPreco } from '../dados/balanceamento.js';
import { ZONAS, nivelLibera, chefeBloqueandoZona } from '../dados/mundo.js';
import { TRIPULANTES } from '../dados/tripulacao.js';
import { HABILIDADES, KITS, MAX_EQUIPADAS, liberada } from '../dados/habilidades.js';
import { FRAGMENTOS_DUPLICATA, ESTRELAS_MAX } from '../dados/gacha.js';
import { RMT_LIBERADO } from '../dados/config.js';
import {
  gerarItem, zonaDoSet, valorVenda, precoItem, nivelRequisito, tierDaZona, itemPorUid, donoDoItem, equipar,
} from './itens.js';
import { comprarComida } from './comidas.js';
import { statsEfetivos } from './habilidades.js';
import { tirarDeCampo } from './acoes.js';
import { tripulantesEmExpedicao } from './expedicoes.js';
import { emTreino } from './dojo.js';

const FASES_ILHA_CACHE = new Map();

function clonarItem(item) {
  return { ...item, stats: { ...(item.stats ?? {}) } };
}

function habilidadesDoNivel(heroiId, nivel) {
  return (KITS[heroiId] ?? [])
    .filter((habId) => liberada(HABILIDADES[habId], nivel))
    .slice(0, MAX_EQUIPADAS);
}

export function arredondarBrl(valor) {
  return Math.round((Number(valor) || 0) * 100) / 100;
}

export function taxaRmt(precoBrl) {
  const bruto = arredondarBrl(precoBrl);
  const taxa = arredondarBrl(bruto * RMT_CONFIG.taxaPct);
  const liquido = arredondarBrl(Math.max(0, bruto - taxa));
  return { bruto, taxa, liquido };
}

function criarItemModeloRmt(estado, baseKey, setId, raridade, refino = 0) {
  const zi = setId && SETS[setId] ? zonaDoSet(setId) : 0;
  const item = gerarItem(estado, zi, false, baseKey, raridade);
  item.refino = Math.max(0, Math.floor(refino || 0));
  return item;
}

function gerarOfertasSementeRmt(estado) {
  const ofertas = [];
  for (const m of MODELOS_OFERTAS_RMT) {
    if (m.categoria === 'equipamento' || m.categoria === 'arma') {
      if (!BASES[m.base]) continue;
      ofertas.push({
        id: m.chave,
        categoria: m.categoria,
        precoBrl: arredondarBrl(m.precoBrl),
        vendedor: m.vendedor,
        proprio: false,
        criadoEm: 0,
        item: criarItemModeloRmt(estado, m.base, m.setId, m.raridade, m.refino),
      });
    } else if (m.categoria === 'gema' || m.categoria === 'berries') {
      ofertas.push({
        id: m.chave,
        categoria: m.categoria,
        qtd: m.qtd,
        precoBrl: arredondarBrl(m.precoBrl),
        vendedor: m.vendedor,
        proprio: false,
        criadoEm: 0,
      });
    } else if (m.categoria === 'personagem') {
      const def = TRIPULANTES[m.heroiId];
      if (!def) continue;
      const equipamentos = (m.pecas ?? [])
        .filter((p) => BASES[p.base])
        .map((p) => ({
          slot: p.slot,
          item: criarItemModeloRmt(estado, p.base, p.setId, p.raridade, p.refino),
        }));
      ofertas.push({
        id: m.chave,
        categoria: 'personagem',
        precoBrl: arredondarBrl(m.precoBrl),
        vendedor: m.vendedor,
        proprio: false,
        criadoEm: 0,
        comEquipamento: Boolean(m.comEquipamento && equipamentos.length > 0),
        heroi: {
          id: m.heroiId,
          nivel: m.nivel,
          xp: 0,
          estrelas: m.estrelas,
          fragmentos: 0,
          talentos: [],
        },
        equipamentos,
      });
    }
  }
  return ofertas;
}

export function garantirComercio(estado) {
  if (!estado) return null;
  estado.rmt ??= {};
  const r = estado.rmt;
  r.saldoBrl = Number.isFinite(r.saldoBrl) ? arredondarBrl(r.saldoBrl) : RMT_CONFIG.saldoInicialBrl;
  if (!Array.isArray(r.anuncios)) r.anuncios = [];
  if (!Array.isArray(r.historico)) r.historico = [];
  if (!Number.isFinite(r.uid) || r.uid < 1) r.uid = 1;
  if (!Array.isArray(r.ofertasSemente) || r.sementeVersao !== SEMENTE_VERSAO_RMT) {
    r.ofertasSemente = gerarOfertasSementeRmt(estado);
    r.sementeVersao = SEMENTE_VERSAO_RMT;
  }
  return r;
}

export function fasesJogaveisDaIlha(ilhaNome) {
  if (FASES_ILHA_CACHE.has(ilhaNome)) return FASES_ILHA_CACHE.get(ilhaNome);
  const lista = [];
  ZONAS.forEach((z, zi) => {
    if (
      z?.ilha === ilhaNome &&
      !z.instancia &&
      !z.evento &&
      !z.semMobs &&
      z.semanal === undefined &&
      (z.nivel?.[1] ?? 0) > 0 &&
      z.inimigos?.length
    ) {
      lista.push(zi);
    }
  });
  lista.sort((a, b) => (ZONAS[a].nivel?.[0] ?? 0) - (ZONAS[b].nivel?.[0] ?? 0));
  FASES_ILHA_CACHE.set(ilhaNome, lista);
  return lista;
}

export function ilhaDesbloqueada(estado, ilhaNome) {
  return fasesJogaveisDaIlha(ilhaNome).some((zi) => Boolean(estado?.zonas?.[zi]?.liberada));
}

export function motivoBloqueioIlha(estado, ilhaNome) {
  const fases = fasesJogaveisDaIlha(ilhaNome);
  if (!fases.length) return 'Ilha indisponível';
  const primeira = fases[0];
  const z = ZONAS[primeira];
  const chefe = chefeBloqueandoZona(estado, primeira);
  const nvReq = nivelLibera(z);
  const maior = Math.max(1, ...(estado?.party ?? []).map((id) => estado?.tripulantes?.[id]?.nivel ?? 1));
  const partes = [];
  if (chefe) partes.push(`Derrote o chefe de ${chefe.ilha}`);
  if (maior < nvReq) partes.push(`Alcance Nv ${nvReq}`);
  return partes.length ? partes.join(' e ') : `Alcance Nv ${nvReq}`;
}

export function contarIlhasNpcDesbloqueadas(estado) {
  let abertas = 0;
  for (const n of NPCS_ILHAS) {
    if (ilhaDesbloqueada(estado, n.ilha)) abertas++;
  }
  return { abertas, total: NPCS_ILHAS.length };
}

export function precoNpcPeca(setId, baseKey) {
  const b = BASES[baseKey];
  if (!b) return 0;
  const zi = zonaDoSet(setId);
  const preco = precoItem({ base: baseKey, raridade: 'comum', zona: zi, refino: 0, nivelReq: nivelRequisito(zi) });
  const mult = b.tipo === 'arma' ? MULT_PRECO_NPC_ARMA : MULT_PRECO_NPC_EQUIP;
  return arredondarPreco(preco * mult);
}

export function previewPecaNpc(setId, baseKey) {
  const b = BASES[baseKey];
  if (!b) return null;
  const zi = zonaDoSet(setId);
  const f = tierDaZona(zi);
  const fSec = fatorSecundario(f);
  const stats = {};
  for (const [k, v] of Object.entries(b.stats ?? {})) {
    stats[k] = Math.round(v * (PRINCIPAIS.has(k) ? f : fSec) * 1000) / 1000;
  }
  return {
    uid: 0,
    base: baseKey,
    raridade: 'comum',
    zona: zi,
    nivelReq: nivelRequisito(zi),
    refino: 0,
    stats,
  };
}

export function catalogoNpcIlha(setId) {
  const npc = NPC_POR_SET[setId];
  const set = SETS[setId];
  if (!npc || !set) return null;

  const pecas = set.pecas ?? [];
  const equipamentos = pecas
    .filter((k) => BASES[k] && BASES[k].tipo !== 'arma')
    .map((base) => ({
      base,
      def: BASES[base],
      preco: precoNpcPeca(setId, base),
      preview: previewPecaNpc(setId, base),
    }));

  const armas = pecas
    .filter((k) => BASES[k] && BASES[k].tipo === 'arma')
    .map((base) => ({
      base,
      def: BASES[base],
      preco: precoNpcPeca(setId, base),
      preview: previewPecaNpc(setId, base),
    }));

  const foodDef = COMIDAS[npc.foodId];
  const food = foodDef && foodDef.fonte === 'comum' ? { id: npc.foodId, ...foodDef } : null;

  return { npc, set, equipamentos, armas, food };
}

export function comprarEquipamentoNpc(estado, setId, baseKey) {
  const npc = NPC_POR_SET[setId];
  const set = SETS[setId];
  if (!npc || !set) return { ok: false, motivo: 'NPC da ilha não encontrado.' };
  if (!set.pecas.includes(baseKey) || !BASES[baseKey]) {
    return { ok: false, motivo: 'Este NPC vende apenas o equipamento comum da ilha.' };
  }
  if (!ilhaDesbloqueada(estado, npc.ilha)) {
    return { ok: false, motivo: `Ilha bloqueada: ${motivoBloqueioIlha(estado, npc.ilha)}.` };
  }
  const cap = estado.bauCapacidade ?? BAU.inicial;
  if ((estado.inventario?.length ?? 0) >= cap) {
    return { ok: false, motivo: 'Mochila cheia! Venda itens ou expanda o baú.' };
  }
  const preco = precoNpcPeca(setId, baseKey);
  if ((estado.berries ?? 0) < preco) {
    return { ok: false, motivo: 'Berries insuficientes para comprar este item.' };
  }

  estado.berries -= preco;
  const item = gerarItem(estado, zonaDoSet(setId), false, baseKey, 'comum');
  estado.inventario.push(item);
  return { ok: true, item, preco };
}

export function comprarFoodNpc(estado, setId, foodId, qtd = 1) {
  const npc = NPC_POR_SET[setId];
  const food = COMIDAS[foodId];
  if (!npc || !food) return { ok: false, motivo: 'Alimento não encontrado.' };
  if (food.fonte !== 'comum' || food.ilha !== npc.ilha) {
    return { ok: false, motivo: 'Este NPC vende apenas a comida inicial da própria ilha.' };
  }
  if (!ilhaDesbloqueada(estado, npc.ilha)) {
    return { ok: false, motivo: `Ilha bloqueada: ${motivoBloqueioIlha(estado, npc.ilha)}.` };
  }
  const q = Math.floor(Number(qtd));
  if (!Number.isFinite(q) || q < 1) {
    return { ok: false, motivo: 'Quantidade inválida.' };
  }
  const preco = food.preco * q;
  if ((estado.berries ?? 0) < preco) {
    return { ok: false, motivo: 'Berries insuficientes para comprar esta comida.' };
  }
  if (!comprarComida(estado, foodId, q)) {
    return { ok: false, motivo: 'Não foi possível concluir a compra da comida.' };
  }
  return { ok: true, food, qtd: q, preco };
}

export function podeAnunciarItemRmt(estado, uid) {
  const item = itemPorUid(estado, uid);
  if (!item) return { ok: false, motivo: 'Item não encontrado na mochila.' };
  if (donoDoItem(estado, uid)) return { ok: false, motivo: 'Desequipe o item antes de anunciar.' };
  if (RARIDADES_ITEM[item.raridade]?.travado) {
    return { ok: false, motivo: `Itens ${RARIDADES_ITEM[item.raridade].nome} são vinculados à conta.` };
  }
  return { ok: true };
}

export function equipamentosDoHeroiParaRmt(estado, heroiId) {
  const t = estado?.tripulantes?.[heroiId];
  const negociaveis = [];
  const vinculados = [];
  if (!t) return { negociaveis, vinculados };
  for (const [slot, uid] of Object.entries(t.equip ?? {})) {
    if (!uid) continue;
    const item = itemPorUid(estado, uid);
    if (!item) continue;
    if (RARIDADES_ITEM[item.raridade]?.travado) vinculados.push({ slot, item });
    else negociaveis.push({ slot, item });
  }
  return { negociaveis, vinculados };
}

export function podeAnunciarHeroiRmt(estado, heroiId) {
  const t = estado?.tripulantes?.[heroiId];
  if (!TRIPULANTES[heroiId] || !t?.obtido) {
    return { ok: false, motivo: 'Tripulante ainda não obtido.' };
  }
  const nvMinRmt = t.rmtNivelMin ?? 0;
  if (nvMinRmt > 0 && (t.nivel ?? 1) < nvMinRmt) {
    return { ok: false, motivo: `Banner de Iniciantes: venda RMT liberada no Nv ${nvMinRmt} (atual: Nv ${t.nivel ?? 1})` };
  }
  const obtidos = Object.values(estado.tripulantes).filter((x) => x?.obtido).length;
  if (obtidos <= 1) {
    return { ok: false, motivo: 'Você não pode anunciar seu único tripulante.' };
  }
  if (tripulantesEmExpedicao(estado).has(heroiId)) {
    return { ok: false, motivo: 'Tripulante está em expedição no mar.' };
  }
  if (emTreino(estado, heroiId)) {
    return { ok: false, motivo: 'Tire o tripulante do dojo antes de anunciar.' };
  }
  if (estado.party.includes(heroiId) && estado.party.length <= 1) {
    return { ok: false, motivo: 'Escale outro tripulante em campo antes de anunciar este personagem.' };
  }
  return { ok: true };
}

export function anunciarRmt(estado, { categoria, precoBrl, itemUid = null, qtd = 0, heroiId = null, comEquipamento = false }) {
  garantirComercio(estado);
  if (!RMT_LIBERADO) {
    return { ok: false, motivo: 'Mercado RMT (R$) fechado no lançamento.' };
  }
  const preco = arredondarBrl(precoBrl);
  if (!Number.isFinite(preco) || preco < RMT_CONFIG.precoMinBrl || preco > RMT_CONFIG.precoMaxBrl) {
    return {
      ok: false,
      motivo: `Preço deve ficar entre R$ ${RMT_CONFIG.precoMinBrl} e R$ ${RMT_CONFIG.precoMaxBrl.toLocaleString('pt-BR')}.`,
    };
  }

  let payload = null;

  if (categoria === 'equipamento' || categoria === 'arma') {
    const check = podeAnunciarItemRmt(estado, itemUid);
    if (!check.ok) return check;
    const item = itemPorUid(estado, itemUid);
    const tipo = BASES[item.base]?.tipo;
    if (categoria === 'arma' && tipo !== 'arma') {
      return { ok: false, motivo: 'Selecione uma arma para esta categoria.' };
    }
    if (categoria === 'equipamento' && tipo === 'arma') {
      return { ok: false, motivo: 'Armas devem ser anunciadas na categoria Armas.' };
    }
    estado.inventario = estado.inventario.filter((i) => i.uid !== item.uid);
    payload = { item: clonarItem(item) };
  } else if (categoria === 'gema') {
    const q = Math.floor(Number(qtd));
    const disp = estado.gacha?.cristais ?? 0;
    if (!Number.isFinite(q) || q < 1 || q > disp) {
      return { ok: false, motivo: 'Quantidade de gemas inválida ou acima do saldo.' };
    }
    estado.gacha.cristais -= q;
    payload = { qtd: q };
  } else if (categoria === 'berries') {
    const q = Math.floor(Number(qtd));
    const disp = estado.berries ?? 0;
    if (!Number.isFinite(q) || q < RMT_CONFIG.minBerries || q > disp) {
      return { ok: false, motivo: `Informe entre ${RMT_CONFIG.minBerries.toLocaleString('pt-BR')} e seu saldo de Berries.` };
    }
    estado.berries -= q;
    payload = { qtd: q };
  } else if (categoria === 'personagem') {
    const check = podeAnunciarHeroiRmt(estado, heroiId);
    if (!check.ok) return check;
    if (estado.party.includes(heroiId)) tirarDeCampo(estado, heroiId);

    const t = estado.tripulantes[heroiId];
    const { negociaveis } = equipamentosDoHeroiParaRmt(estado, heroiId);
    for (const slot of Object.keys(t.equip ?? {})) t.equip[slot] = null;

    const equipEscrow = comEquipamento ? negociaveis : [];
    if (equipEscrow.length) {
      const uidsEscrow = new Set(equipEscrow.map((e) => e.item.uid));
      estado.inventario = estado.inventario.filter((i) => !uidsEscrow.has(i.uid));
    }

    payload = {
      comEquipamento: equipEscrow.length > 0,
      heroi: {
        id: heroiId,
        nivel: t.nivel ?? 1,
        xp: t.xp ?? 0,
        estrelas: Math.max(1, t.estrelas ?? 1),
        fragmentos: t.fragmentos ?? 0,
        rmtNivelMin: t.rmtNivelMin ?? 0,
        talentos: [...(t.talentos ?? [])],
      },
      equipamentos: equipEscrow.map(({ slot, item }) => ({ slot, item: clonarItem(item) })),
    };

    t.obtido = false;
    t.estrelas = 0;
    t.fragmentos = 0;
    t.rmtNivelMin = 0;
    t.nivel = 1;
    t.xp = 0;
    t.hp = 0;
    t.ko = 0;
    t.timer = 0;
    t.timerCura = 0;
    t.comida = null;
    t.talentos = [];
    t.buffs = [];
    t.recargas = {};
  } else {
    return { ok: false, motivo: 'Categoria inválida.' };
  }

  const anuncio = {
    id: `rmt_${estado.rmt.uid++}`,
    categoria,
    precoBrl: preco,
    vendedor: 'Você',
    proprio: true,
    criadoEm: Date.now(),
    ...payload,
  };
  estado.rmt.anuncios.unshift(anuncio);
  return { ok: true, anuncio };
}

function devolverItemParaMochila(estado, item) {
  const copia = clonarItem(item);
  if (!copia.uid || itemPorUid(estado, copia.uid)) {
    copia.uid = estado.itemUid++;
  }
  estado.inventario.push(copia);
  return copia;
}

export function cancelarAnuncioRmt(estado, anuncioId) {
  garantirComercio(estado);
  const idx = estado.rmt.anuncios.findIndex((a) => a.id === anuncioId);
  if (idx < 0) return { ok: false, motivo: 'Anúncio não encontrado.' };
  const [anuncio] = estado.rmt.anuncios.splice(idx, 1);

  if (anuncio.categoria === 'equipamento' || anuncio.categoria === 'arma') {
    devolverItemParaMochila(estado, anuncio.item);
  } else if (anuncio.categoria === 'gema') {
    estado.gacha.cristais = (estado.gacha.cristais ?? 0) + (anuncio.qtd ?? 0);
  } else if (anuncio.categoria === 'berries') {
    estado.berries = (estado.berries ?? 0) + (anuncio.qtd ?? 0);
  } else if (anuncio.categoria === 'personagem') {
    const h = anuncio.heroi;
    const t = estado.tripulantes[h.id];
    if (t) {
      t.obtido = true;
      t.nivel = Math.max(1, h.nivel ?? 1);
      t.xp = h.xp ?? 0;
      t.estrelas = Math.max(1, h.estrelas ?? 1);
      t.fragmentos = h.fragmentos ?? 0;
      t.rmtNivelMin = h.rmtNivelMin ?? 0;
      t.talentos = [...(h.talentos ?? [])];
      t.habilidades = habilidadesDoNivel(h.id, t.nivel);
      t.buffs = [];
      t.recargas = {};
      t.ko = 0;
      for (const { slot, item } of anuncio.equipamentos ?? []) {
        const restaurado = devolverItemParaMochila(estado, item);
        t.equip ??= {};
        t.equip[slot] = restaurado.uid;
      }
      t.hp = statsEfetivos(estado, h.id).hpMax;
    }
  }

  return { ok: true, anuncio };
}

export function comprarAnuncioRmt(estado, anuncioId, { metodo = 'saldo' } = {}) {
  garantirComercio(estado);
  if (!RMT_LIBERADO) {
    return { ok: false, motivo: 'Mercado RMT (R$) fechado no lançamento.' };
  }
  const idx = estado.rmt.ofertasSemente.findIndex((a) => a.id === anuncioId);
  if (idx < 0) return { ok: false, motivo: 'Oferta não está mais disponível.' };
  const oferta = estado.rmt.ofertasSemente[idx];

  if (metodo === 'saldo' && (estado.rmt.saldoBrl ?? 0) < oferta.precoBrl) {
    return { ok: false, motivo: 'Saldo RMT insuficiente. Use PIX (simulação) ou adicione saldo.' };
  }

  const cap = estado.bauCapacidade ?? BAU.inicial;
  const itensEntrega = oferta.categoria === 'equipamento' || oferta.categoria === 'arma'
    ? 1
    : oferta.categoria === 'personagem'
      ? (oferta.equipamentos?.length ?? 0)
      : 0;
  if (itensEntrega > 0 && (estado.inventario?.length ?? 0) + itensEntrega > cap) {
    return { ok: false, motivo: `Mochila precisa de ${itensEntrega} espaço(s) livre(s).` };
  }

  if (metodo === 'saldo') {
    estado.rmt.saldoBrl = arredondarBrl((estado.rmt.saldoBrl ?? 0) - oferta.precoBrl);
  }
  estado.rmt.ofertasSemente.splice(idx, 1);

  if (oferta.categoria === 'equipamento' || oferta.categoria === 'arma') {
    const novo = { ...clonarItem(oferta.item), uid: estado.itemUid++ };
    estado.inventario.push(novo);
  } else if (oferta.categoria === 'gema') {
    estado.gacha.cristais = (estado.gacha.cristais ?? 0) + oferta.qtd;
  } else if (oferta.categoria === 'berries') {
    estado.berries = (estado.berries ?? 0) + oferta.qtd;
    estado.berriesTotal = (estado.berriesTotal ?? 0) + oferta.qtd;
  } else if (oferta.categoria === 'personagem') {
    const h = oferta.heroi;
    const def = TRIPULANTES[h.id];
    const t = estado.tripulantes[h.id];
    if (t && def) {
      if (t.obtido) {
        t.nivel = Math.max(t.nivel ?? 1, h.nivel ?? 1);
        t.estrelas = Math.min(ESTRELAS_MAX, Math.max(t.estrelas ?? 1, h.estrelas ?? 1));
        t.fragmentos = (t.fragmentos ?? 0) + (FRAGMENTOS_DUPLICATA[def.raridade] ?? 10);
      } else {
        t.obtido = true;
        t.nivel = Math.max(1, h.nivel ?? 1);
        t.xp = h.xp ?? 0;
        t.estrelas = Math.min(ESTRELAS_MAX, Math.max(1, h.estrelas ?? 1));
        t.fragmentos = h.fragmentos ?? 0;
        t.talentos = [...(h.talentos ?? [])];
        t.buffs = [];
        t.recargas = {};
        t.ko = 0;
      }
      t.habilidades = habilidadesDoNivel(h.id, t.nivel);
      for (const { slot, item } of oferta.equipamentos ?? []) {
        const novo = { ...clonarItem(item), uid: estado.itemUid++ };
        estado.inventario.push(novo);
        if (!t.equip?.[slot]) equipar(estado, h.id, novo.uid, slot);
      }
      t.hp = statsEfetivos(estado, h.id).hpMax;
    }
  }

  estado.rmt.historico.unshift({
    id: `hist_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
    tipo: 'compra',
    categoria: oferta.categoria,
    metodo,
    precoBrl: oferta.precoBrl,
    resumo: resumoAnuncioRmt(oferta),
    em: Date.now(),
  });
  estado.rmt.historico = estado.rmt.historico.slice(0, 50);

  return { ok: true, anuncio: oferta };
}

export function resumoAnuncioRmt(a) {
  if (!a) return '';
  if (a.categoria === 'equipamento' || a.categoria === 'arma') {
    const b = BASES[a.item?.base];
    const ref = a.item?.refino ? ` +${a.item.refino}` : '';
    const rar = RARIDADES_ITEM[a.item?.raridade]?.nome ?? '';
    return `${b?.nome ?? 'Item'}${ref} (${rar})`;
  }
  if (a.categoria === 'gema') return `${a.qtd} Gemas`;
  if (a.categoria === 'berries') return `฿ ${(a.qtd ?? 0).toLocaleString('pt-BR')} Berries`;
  if (a.categoria === 'personagem') {
    const nome = TRIPULANTES[a.heroi?.id]?.nome ?? a.heroi?.id ?? 'Personagem';
    const eq = a.equipamentos?.length ? ` · Com ${a.equipamentos.length} equip.` : ' · Sem equip.';
    return `${nome} (Nv ${a.heroi?.nivel ?? 1} · ${a.heroi?.estrelas ?? 1}★${eq})`;
  }
  return '';
}
