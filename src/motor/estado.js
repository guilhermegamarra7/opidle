import { ESTOQUE_INICIAL, LIMITE_PADRAO } from './comidas.js';
import { PARTY_INICIAL, TRIPULANTES } from '../dados/tripulacao.js';
import { ZONAS, INIMIGOS, nivelLibera, chefeBloqueandoZona, zonaBloqueadaLancamento } from '../dados/mundo.js';
import { TAMANHO_PARTY } from '../dados/config.js';
import { KITS, HABILIDADES, MAX_EQUIPADAS, EQUIPADAS_INICIAIS, liberada } from '../dados/habilidades.js';
import { CRISTAIS_INICIAIS, CRISTAIS } from '../dados/gacha.js';
import { SLOTS, BAU, BASES } from '../dados/itens.js';
import { statsEfetivos } from './habilidades.js';
import { inicializarSistemas } from './sistemas.js';
import { limparExcedentesFragmentos } from './fragmentos.js';
import { PODER_EQUIP } from '../dados/balanceamento.js';
import { darArmaInicial } from './itens.js';
import { novoNavio, garantirNavio } from './navio.js';
import { garantirComercio } from './comercio.js';

export const VERSAO_SAVE = 3;
export const MUNDO_VERSAO = 4;
export const MAPAS_VERSAO = 3;

export function novoEstado(semente = Date.now(), inicial = null) {
  const estado = {
    versao: VERSAO_SAVE,
    rng: semente >>> 0,
    tempo: 0,
    berries: 0,
    berriesTotal: 0,
    party: [],
    tripulantes: {},
    zonaAtual: 0,
    zonas: ZONAS.map((_, i) => ({ abates: 0, liberada: i === 0, concluida: false })),
    autoAvancar: false,
    campo: novoCampo(),
    gacha: { cristais: CRISTAIS_INICIAIS, pity: {}, invocacoes: 0, inicianteConcluido: false, tutorialEscalarVisto: false },
    invasoesDia: { dia: null, gemas: 0 },
    inventario: [],
    itemUid: 1,
    materiais: { cobre: 25, ferro: 8, aco: 0, ouro: 0, titanio: 0 },
    comidas: { ...ESTOQUE_INICIAL },
    comidaAuto: LIMITE_PADRAO,
    comidaHeroi: {},
    comidaPreferida: null,
    bauCapacidade: BAU.inicial,
    moedasChefe: 0,
    tokensColiseu: 0,
    baus: {},
    gestaoAuto: { comum: 'vender', incomum: 'vender', raro: 'guardar', lendario: 'guardar' },
    abrirBausAuto: false,
    abrirBausAutoManual: false,
    tutorialBauVisto: false,
    bestiario: { abates: {}, marcos: {} },
    expedicoes: { ativas: [], uid: 1 },
    navio: novoNavio(),
    stats: { abates: 0, chefes: 0, derrotas: 0 },
    mundoVersao: MUNDO_VERSAO,
    mapasVersao: MAPAS_VERSAO,
    salvoEm: Date.now(),
  };
  for (const id of Object.keys(TRIPULANTES)) estado.tripulantes[id] = novoTripulante(id);
  const ordem = { tanque: 0, dano: 1, suporte: 2 };
  estado.party = partyInicial(estado).sort((a, b) => (ordem[TRIPULANTES[a].papel] ?? 1) - (ordem[TRIPULANTES[b].papel] ?? 1));
  const heroiInicial = inicial || 'luffy';
  if (heroiInicial && TRIPULANTES[heroiInicial]) {
    const t = estado.tripulantes[heroiInicial];
    t.obtido = true;
    t.estrelas = Math.max(1, t.estrelas);
    estado.party = [heroiInicial];
    estado.inicial = heroiInicial;
    if (PODER_EQUIP.ligado && PODER_EQUIP.armaInicial) darArmaInicial(estado, heroiInicial);
  }

  inicializarSistemas(estado);
  curarTodos(estado);
  garantirComercio(estado);
  return estado;
}

function novoEquip() {
  const eq = {};
  for (const k of Object.keys(SLOTS)) eq[k] = null;
  return eq;
}

const LIBERADOS_EXTRA = [];

function novoTripulante(id) {
  const obtido = PARTY_INICIAL.includes(id) || LIBERADOS_EXTRA.includes(id);
  return {
    obtido,
    estrelas: obtido ? 1 : 0,
    fragmentos: 0,
    rmtNivelMin: 0,
    nivel: 1,
    xp: 0,
    hp: 0,
    ko: 0,
    timer: 0,
    timerCura: 0,
    habilidades: (KITS[id] ?? []).filter((h) => liberada(HABILIDADES[h], 1)).slice(0, EQUIPADAS_INICIAIS),
    talentos: [],
    equip: novoEquip(),
    recargas: {},
    buffs: [],
  };
}

function partyInicial(estado, atual = []) {
  const obtidos = Object.keys(TRIPULANTES).filter((id) => estado.tripulantes[id].obtido);
  const ordem = [...atual, ...PARTY_INICIAL, ...obtidos];
  return [...new Set(ordem)].filter((id) => estado.tripulantes[id]?.obtido).slice(0, TAMANHO_PARTY);
}

export function novoCampo() {
  return {
    zona: null,
    party: {},
    inimigos: [],
    uid: 1,
    alvo: 0,
    timerSpawn: 0.6,
    querChefe: false,
    timerChefe: 0,
    recuo: 0,
  };
}

export function curarTodos(estado) {
  for (const id of estado.party) {
    const t = estado.tripulantes[id];
    t.buffs = [];
    t.hp = statsEfetivos(estado, id).hpMax;
    t.ko = 0;
    t.timer = 0;
    t.comida = null;
  }
}

export function normalizar(salvo) {
  const base = novoEstado(salvo?.rng);
  if (!salvo || (salvo.versao !== 2 && salvo.versao !== VERSAO_SAVE)) return base;
  const estado = { ...base, ...salvo, versao: VERSAO_SAVE };

  if (salvo.tripulantes?.coby && !salvo.tripulantes?.bonney) {
    salvo.tripulantes.bonney = { ...salvo.tripulantes.coby, habilidades: KITS.bonney.slice(0, EQUIPADAS_INICIAIS) };
  }
  if (salvo.party) {
    salvo.party = salvo.party.map((p) => (p === 'coby' ? 'bonney' : p));
  }

  estado.tripulantes = {};
  for (const id of Object.keys(TRIPULANTES)) {
    const antigo = salvo.tripulantes?.[id] ?? {};
    const t = { ...novoTripulante(id), ...antigo };
    if (antigo.obtido === undefined) {
      t.obtido = t.obtido || antigo.nivel > 1 || antigo.talentos?.length > 0 || salvo.party?.includes(id);
      t.estrelas = t.obtido ? Math.max(1, t.estrelas) : 0;
    }
    t.habilidades = (KITS[id] ?? []).filter((h) => liberada(HABILIDADES[h], t.nivel));

    if (t.nivel >= 9999) {
      t.nivel = 1;
      t.xp = 0;
    }

    const eqAntigo = antigo.equip ?? {};
    const eqNovo = novoEquip();
    if (eqAntigo.cabeca) eqNovo.capacete = eqAntigo.cabeca;
    if (eqAntigo.roupa) eqNovo.peitoral = eqAntigo.roupa;
    eqNovo.acessorio = eqAntigo.anel1 ?? eqAntigo.colar ?? eqAntigo.anel2 ?? null;
    if (eqAntigo.offhand) eqNovo.emblema = eqAntigo.offhand;
    for (const [k, v] of Object.entries(eqAntigo)) {
      if (k in eqNovo && v) eqNovo[k] = v;
    }
    t.equip = eqNovo;
    estado.tripulantes[id] = t;
  }

  for (const id of LIBERADOS_EXTRA) {
    if (estado.tripulantes[id]) {
      estado.tripulantes[id].obtido = true;
      estado.tripulantes[id].estrelas = Math.max(1, estado.tripulantes[id].estrelas || 1);
    }
  }

  if (salvo.mundoVersao === 2) {
    const antigas = salvo.zonas ?? [];
    const passouDeFoosha = antigas.slice(2).some((z) => z?.liberada);
    const novas = [];
    for (let i = 0; i < 4; i++) novas.push({ abates: 0, liberada: i === 0 || passouDeFoosha, concluida: passouDeFoosha });
    salvo.zonas = [...novas, ...antigas.slice(2)];
    if (salvo.zonaAtual >= 2) salvo.zonaAtual += 2;
    else if (salvo.zonaAtual >= 0) salvo.zonaAtual = 0;
    salvo.campo = undefined;
    salvo.mundoVersao = 3;
  }
  if (salvo.mundoVersao === 3) {
    salvo.zonas = (salvo.zonas ?? []).slice(0, 4);
    if (salvo.zonaAtual > 3) salvo.zonaAtual = Math.max(0, salvo.zonas.findLastIndex((z) => z?.liberada));
    salvo.campo = undefined;
    salvo.mundoVersao = MUNDO_VERSAO;
  }
  if (salvo.mundoVersao === MUNDO_VERSAO) {
    const ids = salvo.zonaIds ?? ZONAS.map((z) => z.id).filter((id) => id !== 'foosha_monte_corvo');
    const RENOMEADAS = { ilha_dawn_foosha: 'foosha_macacos', ilha_dawn_dadan: 'foosha_lobos', ilha_dawn_costa: 'foosha_javalis', foosha_monte_corvo: 'foosha_jacares', shells_mata: 'shells_cobras', shells_clareira: 'shells_vespas', shells_cidade: 'shells_centopeias', orange_portoes: 'orange_ruas', orange_muralhas: 'orange_cidade', orange_acampamento: 'orange_praca_buggy', orange_fortaleza: 'orange_praca_buggy', orange_navio: 'orange_esgoto_fundo', orange_buggy: 'orange_praca_buggy', syrup_fazendas: 'syrup_javalis', syrup_colina: 'syrup_vespas', syrup_cacadores: 'syrup_gato_preto', syrup_ladeira_norte: 'syrup_macacos' };
    for (let i = 0; i < ids.length; i++) ids[i] = RENOMEADAS[ids[i]] ?? ids[i];
    const porId = Object.fromEntries(ids.map((id, i) => [id, salvo.zonas?.[i]]));
    estado.zonas = base.zonas.map((z, i) => ({ ...z, ...(porId[ZONAS[i].id] ?? {}) }));
    if (salvo.zonaAtual >= 0) {
      const novo = ZONAS.findIndex((z) => z.id === ids[salvo.zonaAtual]);
      salvo.zonaAtual = novo >= 0 ? novo : 0;
    }
  } else {
    const NIVEL_MAX_ANTIGO = [3, 7, 12, 17, 22, 27, 33];
    const ultima = (salvo.zonas ?? []).findLastIndex((z) => z?.liberada);
    const alcancado = NIVEL_MAX_ANTIGO[Math.max(0, ultima)] ?? 3;
    estado.zonas = base.zonas.map((z, i) => ({ ...z, liberada: i === 0 || ZONAS[i].nivel[0] <= alcancado }));
    if (salvo.zonaAtual >= 0) salvo.zonaAtual = estado.zonas.findLastIndex((z) => z.liberada);
    salvo.campo = undefined;
  }
  estado.mundoVersao = MUNDO_VERSAO;
  estado.gacha = {
    ...base.gacha,
    ...(salvo.gacha ?? {}),
    inicianteConcluido: Boolean(salvo.gacha?.inicianteConcluido),
    tutorialEscalarVisto: salvo.gacha?.tutorialEscalarVisto ?? ((salvo.gacha?.invocacoes ?? 0) > 0),
  };
  estado.invasoesDia = salvo.invasoesDia ? { ...base.invasoesDia, ...salvo.invasoesDia } : { ...base.invasoesDia };
  estado.materiais = { ...base.materiais, ...(salvo.materiais ?? {}) };
  if (salvo.materiais && ('prata' in salvo.materiais || 'cristal' in salvo.materiais)) {
    estado.materiais.ferro = (salvo.materiais.ferro ?? 0) + (salvo.materiais.prata ?? 0);
    estado.materiais.titanio = (salvo.materiais.titanio ?? 0) + (salvo.materiais.cristal ?? 0);
    delete estado.materiais.prata;
    delete estado.materiais.cristal;
  }
  estado.bauCapacidade = Math.max(salvo.bauCapacidade ?? BAU.inicial, BAU.inicial);
  estado.abrirBausAutoManual = Boolean(salvo.abrirBausAutoManual);
  estado.abrirBausAuto = estado.abrirBausAutoManual ? Boolean(salvo.abrirBausAuto) : false;
  estado.tutorialBauVisto = salvo.tutorialBauVisto ?? ((salvo.stats?.abates ?? 0) > 0);
  if (salvo.vendasDia) estado.vendasDia = salvo.vendasDia;
  estado.baus = {};
  for (const [chave, q] of Object.entries(salvo.baus ?? {})) {
    if (!(q > 0)) continue;
    const k = chave.split('|').slice(0, 2).join('|');
    estado.baus[k] = (estado.baus[k] ?? 0) + q;
  }
  estado.moedasChefe = salvo.moedasChefe ?? 0;
  estado.tokensColiseu = salvo.tokensColiseu ?? 0;
  estado.gestaoAuto = { ...base.gestaoAuto, ...(salvo.gestaoAuto ?? {}) };
  delete estado.gestaoAuto.epico;
  for (const r in estado.gestaoAuto) if (estado.gestaoAuto[r] === 'desmontar') estado.gestaoAuto[r] = 'vender';
  estado.bestiario = { abates: {}, marcos: {}, ...(salvo.bestiario ?? {}) };
  estado.expedicoes = { ativas: [], uid: 1, ...(salvo.expedicoes ?? {}) };
  estado.expedicoes.ativas = estado.expedicoes.ativas.filter((exp) => TRIPULANTES[exp.tripulanteId]);

  estado.inventario = (salvo.inventario ?? []).filter((item) => BASES[item.base]);
  const uids = new Set(estado.inventario.map((i) => i.uid));
  for (const t of Object.values(estado.tripulantes)) {
    for (const [slot, uid] of Object.entries(t.equip ?? {})) {
      const item = uid && estado.inventario.find((i) => i.uid === uid);
      if (uid && (!uids.has(uid) || BASES[item.base].tipo !== SLOTS[slot].tipo)) t.equip[slot] = null;
    }
  }
  for (const item of estado.inventario) {
    if (item.raridade === 'epico') item.raridade = 'raro';
    item.nivelReq ??= 1;
  }
  estado.stats = { ...base.stats, ...salvo.stats };

  estado.campo = { ...base.campo, ...salvo.campo };
  if (salvo.mapasVersao !== MAPAS_VERSAO) estado.campo = { ...base.campo };
  estado.mapasVersao = MAPAS_VERSAO;
  estado.campo.inimigos = estado.campo.inimigos.filter((e) => INIMIGOS[e.id]);
  for (const e of estado.campo.inimigos) {
    const outfits = INIMIGOS[e.id]?.outfits ?? [];
    if (!outfits.includes(e.outfit)) e.outfit = outfits[0];
  }

  const antes = (salvo.party ?? []).filter((id) => estado.tripulantes[id]?.obtido);
  estado.inicial = salvo.inicial ?? null;
  estado.party = estado.inicial && antes.length ? antes : partyInicial(estado, antes);
  for (const id of Object.keys(estado.campo.party)) {
    if (!estado.party.includes(id)) delete estado.campo.party[id];
  }
  if (estado.party.some((id) => !estado.campo.party[id])) estado.campo.zona = null;
  for (const id of estado.party) {
    if (!salvo.party?.includes(id)) {
      const t = estado.tripulantes[id];
      t.hp = statsEfetivos(estado, id).hpMax;
      t.ko = 0;
    }
  }
  estado.zonaAtual = Math.max(-1, Math.min(salvo.zonaAtual !== undefined ? salvo.zonaAtual : 0, ZONAS.length - 1));
  const maior = Math.max(1, ...estado.party.map((id) => estado.tripulantes[id]?.nivel ?? 1));
  ZONAS.forEach((z, i) => {
    if (zonaBloqueadaLancamento(z)) {
      estado.zonas[i].liberada = false;
    } else if (!z.instancia) {
      estado.zonas[i].liberada = i === 0 || (maior >= nivelLibera(z) && !chefeBloqueandoZona(estado, i));
    }
  });
  if (estado.zonaAtual >= 0 && (!estado.zonas[estado.zonaAtual]?.liberada || zonaBloqueadaLancamento(ZONAS[estado.zonaAtual]))) {
    estado.zonaAtual = Math.max(0, estado.zonas.findLastIndex((z, idx) => !ZONAS[idx].instancia && !ZONAS[idx].evento && !zonaBloqueadaLancamento(ZONAS[idx]) && z.liberada));
    estado.campo.zona = null;
  }
  estado.autoAvancar = false;
  inicializarSistemas(estado);
  garantirNavio(estado);
  limparExcedentesFragmentos(estado);
  garantirComercio(estado);
  return estado;
}
