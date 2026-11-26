import {
  SETS_EQUIPAMENTO, CALENDARIO_LOGIN, CONQUISTAS_CONTA, PASSE_MENSAL,
  MISSOES_DIARIAS, MARCOS_DIARIAS,
} from '../dados/sistemas.js';
import { TRIPULANTES } from '../dados/tripulacao.js';
import { ZONAS, INIMIGOS, zonaBloqueadaLancamento } from '../dados/mundo.js';
import { PODER_EQUIP, ouroMob } from '../dados/balanceamento.js';
import { BAU } from '../dados/itens.js';
import { CUSTO_X1, NIVEL_MIN_RMT_INICIANTE } from '../dados/gacha.js';
import { RMT_LIBERADO } from '../dados/config.js';
import { statsInimigo, REGRAS } from './formulas.js';
import { statsEfetivos } from './habilidades.js';
import { hojeIsoLocal, somarDiasIso, diffDiasIso } from './tempo.js';
import { garantirComercio, arredondarBrl } from './comercio.js';
import {
  garantirMissoesDiarias, registrarProgressoDiaria, progressoMissaoDiaria, contarMissoesDiariasConcluidas,
  missaoDiariaPronta, contarMissoesDiariasProntas, concluirMissaoDiaria,
} from './diarias_progresso.js';

export {
  garantirMissoesDiarias, registrarProgressoDiaria, progressoMissaoDiaria, contarMissoesDiariasConcluidas,
  missaoDiariaPronta, contarMissoesDiariasProntas, concluirMissaoDiaria,
};

export function inicializarSistemas(estado) {
  if (!estado.sistemas) {
    estado.sistemas = {};
  }
  const s = estado.sistemas;
  if (!s.bounty) s.bounty = { recompensa: 30000000, titulo: 'Novato do East Blue' };
  if (!s.afkLoot) {
    s.afkLoot = {
      ultimoResgate: Date.now(),
      berriesAcumulados: 0,
      materiaisAcumulados: { cobre: 0, ferro: 0, aco: 0 },
      segundosAcumulados: 0,
      tetoSegundos: 43200,
    };
  }
  delete s.mascote;
  for (const k of ['stamina', 'dailies', 'impelDown', 'weeklyBoss', 'timeAttack']) delete s[k];
  s.conquistasResgatadas ??= {};
  if (!s.calendario) {
    s.calendario = {
      diaAtual: 1,
      ultimoResgate: 0,
      diasResgatados: [],
      seletorSsrDisponivel: false,
    };
  }
  if (!s.passeMensal) {
    s.passeMensal = {
      expiraEmDia: null,
      ultimoDiaResgate: null,
      totalResgatado: 0,
      compras: 0,
    };
  } else {
    s.passeMensal.expiraEmDia ??= null;
    s.passeMensal.ultimoDiaResgate ??= null;
    s.passeMensal.totalResgatado ??= 0;
    s.passeMensal.compras ??= 0;
  }
  if (!estado.gacha.historico) estado.gacha.historico = [];
  if (estado.gacha.garantido5050 === undefined) estado.gacha.garantido5050 = false;
  garantirMissoesDiarias(estado);
  return s;
}

export function calcularBounty(estado) {
  const s = inicializarSistemas(estado);
  let somaNiveis = 0;
  for (const t of Object.values(estado.tripulantes)) {
    if (t.obtido) somaNiveis += (t.nivel || 1) + (t.estrelas || 1) * 5;
  }
  const abates = estado.stats?.abates || 0;
  const chefes = estado.stats?.chefes || 0;
  const zonasLiberadas = (estado.zonas || []).filter((z) => z.liberada).length;

  const recompensa = 30000000 + (somaNiveis * 850000) + (abates * 15000) + (chefes * 5000000) + (zonasLiberadas * 25000000);
  s.bounty.recompensa = recompensa;

  if (recompensa < 50000000) s.bounty.titulo = 'Novato do East Blue';
  else if (recompensa < 100000000) s.bounty.titulo = 'Supernova Emergente';
  else if (recompensa < 300000000) s.bounty.titulo = 'Terror do East Blue';
  else if (recompensa < 500000000) s.bounty.titulo = 'Ameaça da Grand Line';
  else if (recompensa < 1000000000) s.bounty.titulo = 'Comandante Notório';
  else s.bounty.titulo = 'Imperador dos Mares (Yonkou)';

  return s.bounty;
}

export const AFK_FRACAO = 0.25;
export const AFK_TETO_S = 12 * 3600;

const sortearQtd = (media) => Math.floor(media) + (Math.random() < media % 1 ? 1 : 0);

export function encherAfkLoot(estado, segundos, berriesPorSeg) {
  const s = inicializarSistemas(estado);
  const afk = s.afkLoot;
  const teto = afk.tetoSegundos ?? AFK_TETO_S;
  const seg = Math.max(0, Math.min(segundos, teto - afk.segundosAcumulados));
  if (seg <= 0) return 0;
  afk.segundosAcumulados += seg;
  const ganho = Math.floor(Math.max(0, berriesPorSeg) * AFK_FRACAO * seg);
  afk.berriesAcumulados += ganho;

  const maiorZona = Math.max(1, (estado.zonas || []).filter((z) => z.liberada).length);
  afk.materiaisAcumulados.cobre += sortearQtd(0.05 * seg);
  if (maiorZona >= 3) afk.materiaisAcumulados.ferro = (afk.materiaisAcumulados.ferro ?? 0) + sortearQtd(0.015 * seg);
  if (maiorZona >= 5) afk.materiaisAcumulados.aco = (afk.materiaisAcumulados.aco ?? 0) + sortearQtd(0.003 * seg);
  return ganho;
}

export function resgatarAfkLoot(estado) {
  const s = inicializarSistemas(estado);
  const afk = s.afkLoot;
  const berries = Math.floor(afk.berriesAcumulados);
  if (berries <= 0 && afk.segundosAcumulados < 5) return null;

  estado.berries += berries;
  estado.berriesTotal = (estado.berriesTotal || 0) + berries;
  estado.materiais.cobre += afk.materiaisAcumulados.cobre;
  estado.materiais.ferro = (estado.materiais.ferro ?? 0) + (afk.materiaisAcumulados.ferro ?? 0);
  estado.materiais.aco = (estado.materiais.aco ?? 0) + (afk.materiaisAcumulados.aco ?? 0);

  const resultado = {
    segundos: Math.floor(afk.segundosAcumulados),
    berries,
    materiais: { ...afk.materiaisAcumulados },
  };

  afk.segundosAcumulados = 0;
  afk.berriesAcumulados = 0;
  afk.materiaisAcumulados = { cobre: 0, ferro: 0, aco: 0 };
  afk.ultimoResgate = Date.now();
  return resultado;
}

export function progressoConquista(estado, conq) {
  if (!estado || !conq) return 0;
  switch (conq.tipo) {
    case 'cabine':
      return estado.navio?.cabineNivel ?? 0;
    case 'refino':
      return Math.max(0, ...(estado.inventario ?? []).map((i) => i.refino ?? 0));
    case 'tripulacao':
      return Object.values(estado.tripulantes ?? {}).filter((t) => t.obtido).length;
    case 'nivel_heroi':
      return Math.max(0, ...Object.values(estado.tripulantes ?? {}).filter((t) => t.obtido).map((t) => t.nivel ?? 1));
    case 'porao':
      return estado.bauCapacidade ?? BAU.inicial;
    default:
      return 0;
  }
}

export function resgatarConquista(estado, conqId) {
  const s = inicializarSistemas(estado);
  const conq = CONQUISTAS_CONTA.find((c) => c.id === conqId);
  if (!conq || s.conquistasResgatadas[conqId]) return null;
  if (progressoConquista(estado, conq) < conq.meta) return null;

  s.conquistasResgatadas[conqId] = true;
  if (conq.cristais) estado.gacha.cristais += conq.cristais;
  return conq;
}

export function calcularBerriesFarm10h(estado) {
  const obtidos = Object.entries(estado?.tripulantes ?? {}).filter(([, t]) => t?.obtido);
  let heroiId = estado?.party?.[0] || 'luffy';
  let bestNv = -1;
  let bestDps = -1;
  for (const [id, t] of obtidos) {
    const s = statsEfetivos({ ...estado, party: [id] }, id);
    const nv = t.nivel ?? 1;
    if (nv > bestNv || (nv === bestNv && s.dps > bestDps)) {
      bestNv = nv;
      bestDps = s.dps;
      heroiId = id;
    }
  }
  if (bestNv < 1) bestNv = estado?.tripulantes?.[heroiId]?.nivel ?? 1;

  let zi = ZONAS.findLastIndex(
    (z, i) => estado?.zonas?.[i]?.liberada && !z.instancia && !z.evento && z.semanal === undefined && !zonaBloqueadaLancamento(z),
  );
  if (zi < 0) zi = 0;
  const z = ZONAS[zi];
  const faixa = z.mobs ?? z.nivel ?? [1, 1];
  const nvMob = Math.round((faixa[0] + faixa[1]) / 2);
  const comKit = !(REGRAS.inicioProtegido?.fases?.includes(z.id));
  const soloMob = REGRAS.mobPorParty?.[1] ?? { hp: 1, atk: 1 };
  const pz = PODER_EQUIP.ligado ? PODER_EQUIP.zonas[z.id] : null;
  let pesoTot = 0;
  let hpSum = 0;
  let dpsMobSum = 0;
  for (const [idIn, peso] of z.inimigos ?? []) {
    const tipo = INIMIGOS[idIn];
    if (!tipo) continue;
    const st = statsInimigo(tipo, nvMob, false, comKit);
    const hp = Math.max(1, Math.round(st.hpMax * soloMob.hp * (z.forca ?? 1) * (pz?.hp ?? 1)));
    const atk = st.atk * soloMob.atk * (z.forca ?? 1) * (pz?.atk ?? 1);
    pesoTot += peso;
    hpSum += hp * peso;
    dpsMobSum += (atk / (st.intervalo || 1.5)) * peso;
  }
  const hpMob = pesoTot > 0 ? hpSum / pesoTot : 50;
  const dpsMob = pesoTot > 0 ? dpsMobSum / pesoTot : 5;
  const estSolo = { ...estado, party: [heroiId] };
  const stHeroi = statsEfetivos(estSolo, heroiId);
  const habsAtivas = (estado?.tripulantes?.[heroiId]?.habilidades ?? []).length;
  const dpsEf = stHeroi.dps * (1 + Math.min(0.45, habsAtivas * 0.1));
  const ttk = hpMob / Math.max(1, dpsEf);
  const hpEf = stHeroi.hpMax / Math.max(0.2, 1 - (stHeroi.mods?.reducao ?? 0));
  const danoPorAbate = dpsMob * ttk;
  const eficiencia = danoPorAbate > hpEf * 0.45 ? Math.max(0.25, (hpEf * 0.45) / danoPorAbate) : 1;
  const abatesSeg = (1 / (ttk + 2.2)) * eficiencia;
  const berriesAbate = ouroMob(nvMob);
  const berriesPorHora = Math.round(abatesSeg * 3600 * berriesAbate);
  const berries = Math.max(100, Math.round(abatesSeg * 36000 * berriesAbate));
  return { berries, berriesPorHora, heroiId, nivel: bestNv, zonaIdx: zi, zonaNome: z.nome, ttk, eficiencia };
}

export function enviarCartaCorreio(estado, { id, de, assunto, texto, premio }) {
  if (!estado || !id) return null;
  estado.social ??= {};
  estado.social.correio ??= [];
  estado.social.apagadas ??= [];
  if (estado.social.correio.some((m) => m.id === id)) return null;
  const carta = {
    id,
    de: de ?? 'News Coo',
    assunto: assunto ?? 'Recompensa',
    texto: texto ?? '',
    premio: premio ?? null,
    em: Date.now(),
    lida: false,
    resgatada: !premio,
  };
  estado.social.correio.unshift(carta);
  return carta;
}

export function resgatarMarcoDiaria(estado, marcoId, agora = new Date()) {
  const md = garantirMissoesDiarias(estado, agora);
  const marco = MARCOS_DIARIAS.find((m) => m.id === marcoId);
  if (!marco || md.marcosResgatados[marcoId]) return null;
  if (contarMissoesDiariasConcluidas(estado, agora) < marco.req) return null;

  md.marcosResgatados[marcoId] = true;
  const cartaId = `diaria_${md.dia}_${marco.id}`;
  if (marco.tipo === 'berries10h') {
    const farm = calcularBerriesFarm10h(estado);
    enviarCartaCorreio(estado, {
      id: cartaId,
      de: 'Missões Diárias',
      assunto: `Recompensa Diária · ${marco.rotulo}`,
      texto: `Você completou ${marco.req} missões diárias hoje! Segue sua recompensa equivalente a 10h de farm (${TRIPULANTES[farm.heroiId]?.curto ?? farm.heroiId} Nv ${farm.nivel} em ${farm.zonaNome}).`,
      premio: { berries: farm.berries },
    });
    return { ...marco, berries: farm.berries, farm, enviadoCorreio: true, cartaId };
  }
  if (marco.tipo === 'moedasColiseu') {
    enviarCartaCorreio(estado, {
      id: cartaId,
      de: 'Missões Diárias',
      assunto: `Recompensa Diária · ${marco.rotulo}`,
      texto: `Você completou ${marco.req} missões diárias hoje! Colete suas ${marco.qtd} Moedas do Coliseu em anexo.`,
      premio: { moedasColiseu: marco.qtd },
    });
    return { ...marco, moedasColiseu: marco.qtd, enviadoCorreio: true, cartaId };
  }
  if (marco.tipo === 'cristais') {
    enviarCartaCorreio(estado, {
      id: cartaId,
      de: 'Missões Diárias',
      assunto: `Recompensa Diária · ${marco.rotulo}`,
      texto: `Parabéns por concluir todas as ${marco.req} missões diárias hoje! Colete sua Gema em anexo.`,
      premio: { cristais: marco.qtd },
    });
    return { ...marco, cristais: marco.qtd, enviadoCorreio: true, cartaId };
  }
  return null;
}

export function resgatarTodosMarcosDiarias(estado, agora = new Date()) {
  const res = [];
  for (const m of MARCOS_DIARIAS) {
    const ganho = resgatarMarcoDiaria(estado, m.id, agora);
    if (ganho) res.push(ganho);
  }
  return res;
}

export function temPendenciaDiario(estado, agora = new Date()) {
  const md = garantirMissoesDiarias(estado, agora);
  const concluidas = contarMissoesDiariasConcluidas(estado, agora);
  return contarMissoesDiariasProntas(estado, agora) > 0
    || MARCOS_DIARIAS.some((m) => concluidas >= m.req && !md.marcosResgatados[m.id]);
}

export function loginDisponivelHoje(estado, agora = new Date()) {
  const cal = inicializarSistemas(estado).calendario;
  if (cal.diasResgatados.includes(cal.diaAtual)) return false;
  return cal.ultimoDia !== hojeIsoLocal(agora) && cal.ultimoDia !== agora.toDateString();
}

export function resgatarLoginDia(estado, agora = new Date()) {
  const s = inicializarSistemas(estado);
  const cal = s.calendario;
  const dia = cal.diaAtual;
  if (!loginDisponivelHoje(estado, agora)) return null;

  const recompensa = CALENDARIO_LOGIN.find((c) => c.dia === dia);
  if (!recompensa) return null;

  cal.diasResgatados.push(dia);
  cal.ultimoResgate = agora.getTime();
  cal.ultimoDia = hojeIsoLocal(agora);

  if (recompensa.tipo === 'cristais') estado.gacha.cristais += recompensa.qtd;
  else if (recompensa.tipo === 'berries') estado.berries += recompensa.qtd;
  else if (recompensa.tipo === 'materiais') estado.materiais[recompensa.item] += recompensa.qtd;
  else if (recompensa.tipo === 'tiros') estado.gacha.cristais += recompensa.qtd * CUSTO_X1;
  else if (recompensa.tipo === 'seletor_ssr') cal.seletorSsrDisponivel = true;

  if (cal.diaAtual < 28) cal.diaAtual++;
  return recompensa;
}

export function escolherSsrSeletor(estado, heroId) {
  const s = inicializarSistemas(estado);
  if (!s.calendario.seletorSsrDisponivel) return false;
  const def = TRIPULANTES[heroId];
  if (!def || def.raridade !== 'SSR') return false;

  const t = estado.tripulantes[heroId];
  if (!t.obtido) {
    t.obtido = true;
    t.estrelas = 1;
    t.rmtNivelMin = Math.max(t.rmtNivelMin ?? 0, NIVEL_MIN_RMT_INICIANTE);
  } else {
    t.fragmentos = (t.fragmentos || 0) + 40;
  }
  s.calendario.seletorSsrDisponivel = false;
  return true;
}

export function diasRestantesPasse(estado, agora = new Date()) {
  const pm = inicializarSistemas(estado).passeMensal;
  if (!pm?.expiraEmDia) return 0;
  return Math.max(0, diffDiasIso(hojeIsoLocal(agora), pm.expiraEmDia) + 1);
}

export function passeAtivo(estado, agora = new Date()) {
  return diasRestantesPasse(estado, agora) > 0;
}

export function passeResgateDisponivelHoje(estado, agora = new Date()) {
  const pm = inicializarSistemas(estado).passeMensal;
  return passeAtivo(estado, agora) && pm.ultimoDiaResgate !== hojeIsoLocal(agora);
}

export function comprarPasseMensal(estado, { metodo = 'pix' } = {}, agora = new Date()) {
  const pm = inicializarSistemas(estado).passeMensal;
  const rmt = garantirComercio(estado);
  const diasAtuais = diasRestantesPasse(estado, agora);
  if (diasAtuais + PASSE_MENSAL.duracaoDias > PASSE_MENSAL.maxDiasAcumulados) {
    return {
      ok: false,
      motivo: `Limite de acúmulo do Passe Mensal (${PASSE_MENSAL.maxDiasAcumulados} dias) atingido.`,
    };
  }
  if (metodo === 'saldo' && !RMT_LIBERADO) {
    return { ok: false, motivo: 'Pagamento via Saldo RMT indisponível no momento. Use PIX.' };
  }
  if (metodo === 'saldo' && (rmt.saldoBrl ?? 0) < PASSE_MENSAL.precoBrl) {
    return { ok: false, motivo: 'Saldo RMT insuficiente. Use PIX ou adicione saldo.' };
  }
  if (metodo === 'saldo') {
    rmt.saldoBrl = arredondarBrl((rmt.saldoBrl ?? 0) - PASSE_MENSAL.precoBrl);
  }
  const hoje = hojeIsoLocal(agora);
  pm.expiraEmDia = diasAtuais > 0
    ? somarDiasIso(pm.expiraEmDia, PASSE_MENSAL.duracaoDias)
    : somarDiasIso(hoje, PASSE_MENSAL.duracaoDias - 1);
  pm.compras = (pm.compras ?? 0) + 1;

  rmt.historico.unshift({
    id: `hist_${agora.getTime()}_${Math.floor(Math.random() * 1000)}`,
    tipo: 'compra',
    categoria: 'passe',
    metodo,
    precoBrl: PASSE_MENSAL.precoBrl,
    resumo: `${PASSE_MENSAL.nome} (+${PASSE_MENSAL.duracaoDias} dias)`,
    em: agora.getTime(),
  });
  rmt.historico = rmt.historico.slice(0, 50);

  return {
    ok: true,
    diasRestantes: diasRestantesPasse(estado, agora),
    expiraEmDia: pm.expiraEmDia,
  };
}

export function resgatarPasseMensalHoje(estado, agora = new Date()) {
  if (!passeResgateDisponivelHoje(estado, agora)) return null;
  const pm = inicializarSistemas(estado).passeMensal;
  pm.ultimoDiaResgate = hojeIsoLocal(agora);
  const gemas = PASSE_MENSAL.gemasPorDia;
  estado.gacha.cristais = (estado.gacha.cristais ?? 0) + gemas;
  pm.totalResgatado = (pm.totalResgatado ?? 0) + gemas;
  return { gemas, diasRestantes: diasRestantesPasse(estado, agora) };
}

export function calcularBonusSets(estado, heroiId) {
  const t = estado.tripulantes[heroiId];
  if (!t || !t.equip) return {};

  const contagemSets = {};
  for (const item of Object.values(t.equip)) {
    if (!item) continue;
    for (const [setId, setDef] of Object.entries(SETS_EQUIPAMENTO)) {
      if (setDef.itens.includes(item.sprite)) {
        contagemSets[setId] = (contagemSets[setId] || 0) + 1;
      }
    }
  }

  const bonusAtivos = { atkPct: 0, hpPct: 0, velPct: 0, reducaoDano: 0, critPct: 0 };
  for (const [setId, qtd] of Object.entries(contagemSets)) {
    const setDef = SETS_EQUIPAMENTO[setId];
    if (qtd >= 2 && setDef.bonus2) {
      for (const [k, v] of Object.entries(setDef.bonus2)) bonusAtivos[k] = (bonusAtivos[k] || 0) + v;
    }
    if (qtd >= 4 && setDef.bonus4) {
      for (const [k, v] of Object.entries(setDef.bonus4)) bonusAtivos[k] = (bonusAtivos[k] || 0) + v;
    }
  }
  return bonusAtivos;
}
