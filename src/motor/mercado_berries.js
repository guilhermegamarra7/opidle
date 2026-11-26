import { MERCADO_BERRIES, NPCS_ILHAS } from '../dados/comercio.js';
import { SETS } from '../dados/sets.js';
import { BAU, BASES, RARIDADES_ITEM } from '../dados/itens.js';
import { gerarItem, zonaDoSet, precoItem, itemPorUid, donoDoItem } from './itens.js';
import { escolher, escolherPorPeso, aleatorio } from './rng.js';
import { arredondarPreco } from '../dados/balanceamento.js';
import { ilhaDesbloqueada } from './comercio.js';

const VENDEDORES = ['MercadorDoPorto', 'FrotaDoLeste', 'CaçadorDeRelíquias', 'ArmazémDaMarinha', 'LojaDoIpponmatsu', 'Contrabandista', 'BazarDeLoguetown', 'VelhoFerreiro'];
const clonar = (it) => JSON.parse(JSON.stringify(it));

export function garantirMercadoBerries(estado) {
  estado.rmt ??= {};
  estado.rmt.berries ??= { ofertas: [], anuncios: [], historico: [], geradoEm: 0, chaveIlhas: '', uid: 1 };
  const m = estado.rmt.berries;
  m.ofertas ??= []; m.anuncios ??= []; m.historico ??= []; m.uid ??= 1; m.compras ??= {};
  return m;
}

export function faixaPrecoBerries(item) {
  const ref = Math.max(1, Math.round(precoItem(item)));
  return { ref, min: arredondarPreco(ref * MERCADO_BERRIES.faixa[0]), max: arredondarPreco(ref * MERCADO_BERRIES.faixa[1]) };
}

export function taxaBerries(preco) {
  const taxa = Math.round(preco * MERCADO_BERRIES.taxaPct);
  return { taxa, liquido: preco - taxa };
}

function ilhasAbertas(estado) {
  return NPCS_ILHAS.filter((n) => SETS[n.setId] && ilhaDesbloqueada(estado, n.ilha));
}

export function reporOfertasBerries(estado, agora = Date.now(), forcar = false) {
  const m = garantirMercadoBerries(estado);
  const ilhas = ilhasAbertas(estado);
  const chave = ilhas.map((n) => n.setId).join(',');
  if (!forcar && m.chaveIlhas === chave && agora - m.geradoEm < MERCADO_BERRIES.reporMs) return m.ofertas;
  const ofertas = [];
  for (const n of ilhas) {
    const zi = zonaDoSet(n.setId);
    for (let i = 0; i < MERCADO_BERRIES.ofertasPorIlha; i++) {
      const raridade = escolherPorPeso(estado, Object.entries(MERCADO_BERRIES.pesos), ([, p]) => p)[0];
      const item = gerarItem(estado, zi, false, escolher(estado, SETS[n.setId].pecas), raridade);
      const fator = MERCADO_BERRIES.fatorMercador[0] + aleatorio(estado) * (MERCADO_BERRIES.fatorMercador[1] - MERCADO_BERRIES.fatorMercador[0]);
      ofertas.push({ id: `mb_${m.uid++}`, setId: n.setId, ilha: n.ilha, vendedor: escolher(estado, VENDEDORES), preco: arredondarPreco(precoItem(item) * fator), item });
    }
  }
  m.ofertas = ofertas;
  m.geradoEm = agora;
  m.chaveIlhas = chave;
  return ofertas;
}

const chaveCompra = (o) => `${o.setId}|${BASES[o.item.base]?.tipo ?? '?'}`;
export function restamCompras(estado, oferta) {
  const m = garantirMercadoBerries(estado);
  return Math.max(0, MERCADO_BERRIES.limitePorIlhaTipo - (m.compras[chaveCompra(oferta)] ?? 0));
}

export function comprarOfertaBerries(estado, id) {
  const m = garantirMercadoBerries(estado);
  const i = m.ofertas.findIndex((o) => o.id === id);
  if (i < 0) return { ok: false, motivo: 'Oferta não está mais disponível.' };
  const o = m.ofertas[i];
  if (restamCompras(estado, o) <= 0) return { ok: false, motivo: `Limite de ${MERCADO_BERRIES.limitePorIlhaTipo} compras deste tipo de peça de ${o.ilha} atingido.` };
  if ((estado.berries ?? 0) < o.preco) return { ok: false, motivo: 'Berries insuficientes.' };
  if (estado.inventario.length >= (estado.bauCapacidade ?? BAU.inicial)) return { ok: false, motivo: 'Mochila cheia.' };
  estado.berries -= o.preco;
  m.ofertas.splice(i, 1);
  m.compras[chaveCompra(o)] = (m.compras[chaveCompra(o)] ?? 0) + 1;
  const novo = { ...clonar(o.item), uid: estado.itemUid++ };
  estado.inventario.push(novo);
  m.historico.unshift({ tipo: 'compra', base: novo.base, raridade: novo.raridade, preco: o.preco, em: Date.now() });
  m.historico = m.historico.slice(0, 50);
  return { ok: true, item: novo, preco: o.preco };
}

export function anunciarItemBerries(estado, uid, preco) {
  const m = garantirMercadoBerries(estado);
  const item = itemPorUid(estado, uid);
  if (!item) return { ok: false, motivo: 'Item não encontrado.' };
  if (donoDoItem(estado, uid)) return { ok: false, motivo: 'Desequipe o item antes de anunciar.' };
  if (RARIDADES_ITEM[item.raridade]?.travado) return { ok: false, motivo: 'Este grau não pode ser negociado.' };
  const f = faixaPrecoBerries(item);
  const p = Math.round(Number(preco));
  if (!Number.isFinite(p) || p < f.min || p > f.max) return { ok: false, motivo: `Preço fora da faixa (฿${f.min.toLocaleString('pt-BR')} a ฿${f.max.toLocaleString('pt-BR')}).` };
  estado.inventario = estado.inventario.filter((x) => x.uid !== uid);
  const a = { id: `mba_${m.uid++}`, preco: p, item: clonar(item), criadoEm: Date.now() };
  m.anuncios.unshift(a);
  return { ok: true, anuncio: a };
}

export function cancelarAnuncioBerries(estado, id) {
  const m = garantirMercadoBerries(estado);
  const i = m.anuncios.findIndex((a) => a.id === id);
  if (i < 0) return { ok: false, motivo: 'Anúncio não encontrado.' };
  const [a] = m.anuncios.splice(i, 1);
  const item = { ...a.item };
  if (!item.uid || itemPorUid(estado, item.uid)) item.uid = estado.itemUid++;
  estado.inventario.push(item);
  return { ok: true, anuncio: a };
}

export const nomeBase = (item) => BASES[item?.base]?.nome ?? item?.base ?? '';
