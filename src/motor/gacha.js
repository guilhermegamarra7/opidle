import { TRIPULANTES } from '../dados/tripulacao.js';
import {
  BANNERS, CUSTO_X1, CUSTO_X10, TAXAS, GARANTIA_SSR, SOFT_PITY_INICIO, SOFT_PITY_PASSO, GARANTIA_SR,
  FRAGMENTOS_DUPLICATA, ESTRELAS_MAX, CUSTO_ESTRELA,
  INICIO_SERVIDOR, DURACAO_BANNER_DIAS, CRONOGRAMA_BANNERS_28D, ROTACAO_BANNERS_POS_28D,
} from '../dados/gacha.js';
import { aleatorio, escolher } from './rng.js';
import {
  hojeIsoLocal, somarDiasIso, diffDiasIso, formatarDataCurta, formatarRestanteAteFimDoDia,
} from './tempo.js';

const POR_RARIDADE = { SSR: [], SR: [], R: [] };
for (const [id, def] of Object.entries(TRIPULANTES)) if (def.naGacha) POR_RARIDADE[def.raridade]?.push(id);

const BANNER_POR_ID = Object.fromEntries(BANNERS.map((b) => [b.id, b]));

export function custoInvocacao(qtd) {
  return qtd >= 10 ? CUSTO_X10 : CUSTO_X1 * qtd;
}

export function chavePityDe(bannerOuId) {
  const banner = typeof bannerOuId === 'string' ? BANNER_POR_ID[bannerOuId] : bannerOuId;
  if (banner?.tipo === 'iniciante') return 'iniciante';
  if (banner?.tipo === 'destaque') return 'destaque';
  return 'padrao';
}

export function regrasBanner(bannerOuId) {
  const b = typeof bannerOuId === 'string' ? BANNER_POR_ID[bannerOuId] : bannerOuId;
  const ehIniciante = b?.tipo === 'iniciante';
  const tem5050 = Boolean(b?.destaque && TRIPULANTES[b.destaque]?.raridade === 'SSR' && TRIPULANTES[b.destaque]?.naGacha);
  return {
    garantiaSSR: b?.garantia ?? GARANTIA_SSR,
    softInicio: b?.softPityInicio ?? SOFT_PITY_INICIO,
    softPasso: b?.softPityPasso ?? SOFT_PITY_PASSO,
    tem5050,
    ehIniciante,
    rmtNivelMin: b?.rmtNivelMin ?? 0,
  };
}

export function pityDe(estado, bannerId) {
  const g = estado.gacha;
  if (!g.pity) {
    g.pity = { padrao: { semSSR: g.semSSR ?? 0, semSR: 0, garantido5050: Boolean(g.garantido5050) } };
  }
  const chave = chavePityDe(bannerId);
  if (chave === 'destaque' && !g.pity.destaque) {
    let maxSemSSR = 0;
    let maxSemSR = 0;
    let garantido = false;
    for (const b of BANNERS) {
      if (b.tipo !== 'destaque') continue;
      const antigo = g.pity[b.id];
      if (!antigo) continue;
      maxSemSSR = Math.max(maxSemSSR, antigo.semSSR ?? 0);
      maxSemSR = Math.max(maxSemSR, antigo.semSR ?? 0);
      if (antigo.garantido5050) garantido = true;
      delete g.pity[b.id];
    }
    g.pity.destaque = { semSSR: maxSemSSR, semSR: maxSemSR, garantido5050: garantido };
  }
  const p = (g.pity[chave] ??= { semSSR: 0, semSR: 0, garantido5050: false });
  p.semSSR ??= 0;
  p.semSR ??= 0;
  p.garantido5050 = Boolean(p.garantido5050);
  return p;
}

export function estadoRotacaoBanners(agora = new Date()) {
  const hoje = hojeIsoLocal(agora);
  const diaServidor = Math.max(1, diffDiasIso(INICIO_SERVIDOR, hoje) + 1);
  const semanaAtual = Math.ceil(diaServidor / DURACAO_BANNER_DIAS);

  const cronograma28d = CRONOGRAMA_BANNERS_28D.map((item) => {
    const banner = BANNER_POR_ID[item.bannerId] ?? null;
    const heroi = banner?.destaque ? TRIPULANTES[banner.destaque] ?? null : null;
    const dataInicioIso = somarDiasIso(INICIO_SERVIDOR, item.diaInicio - 1);
    const dataFimIso = somarDiasIso(INICIO_SERVIDOR, item.diaFim - 1);
    const status = diaServidor > item.diaFim ? 'encerrado' : diaServidor < item.diaInicio ? 'breve' : 'ativo';
    return {
      semana: item.semana,
      diaInicio: item.diaInicio,
      diaFim: item.diaFim,
      bannerId: item.bannerId,
      rotulo: item.rotulo,
      banner,
      heroi,
      dataInicioIso,
      dataFimIso,
      dataInicioStr: formatarDataCurta(dataInicioIso),
      dataFimStr: formatarDataCurta(dataFimIso),
      status,
      restante: status === 'ativo' ? formatarRestanteAteFimDoDia(dataFimIso, agora) : null,
    };
  });

  let destaqueAtual;
  if (diaServidor <= CRONOGRAMA_BANNERS_28D.length * DURACAO_BANNER_DIAS) {
    destaqueAtual = cronograma28d.find((c) => c.status === 'ativo') ?? cronograma28d[0];
  } else {
    const semanasPos = semanaAtual - CRONOGRAMA_BANNERS_28D.length - 1;
    const bannerId = ROTACAO_BANNERS_POS_28D[semanasPos % ROTACAO_BANNERS_POS_28D.length];
    const banner = BANNER_POR_ID[bannerId] ?? null;
    const heroi = banner?.destaque ? TRIPULANTES[banner.destaque] ?? null : null;
    const diaInicio = (semanaAtual - 1) * DURACAO_BANNER_DIAS + 1;
    const diaFim = semanaAtual * DURACAO_BANNER_DIAS;
    const dataInicioIso = somarDiasIso(INICIO_SERVIDOR, diaInicio - 1);
    const dataFimIso = somarDiasIso(INICIO_SERVIDOR, diaFim - 1);
    destaqueAtual = {
      semana: semanaAtual,
      diaInicio,
      diaFim,
      bannerId,
      rotulo: `Rotação · Semana ${semanaAtual}`,
      banner,
      heroi,
      dataInicioIso,
      dataFimIso,
      dataInicioStr: formatarDataCurta(dataInicioIso),
      dataFimStr: formatarDataCurta(dataFimIso),
      status: 'ativo',
      restante: formatarRestanteAteFimDoDia(dataFimIso, agora),
    };
  }

  return { diaServidor, semanaAtual, destaqueAtual, cronograma28d };
}

export function bannersAtivos(estado, agora = new Date()) {
  const lista = [];
  if (!estado?.gacha?.inicianteConcluido && BANNER_POR_ID.iniciante) {
    lista.push(BANNER_POR_ID.iniciante);
  }
  const rotacao = estadoRotacaoBanners(agora);
  if (rotacao.destaqueAtual?.banner) {
    lista.push({ ...rotacao.destaqueAtual.banner, _rotacao: rotacao.destaqueAtual });
  }
  if (BANNER_POR_ID.padrao) {
    lista.push(BANNER_POR_ID.padrao);
  }
  return lista;
}

function sortearRaridade(estado, p, regras) {
  if (p.semSSR + 1 >= regras.garantiaSSR) return 'SSR';
  const bonusSoftPity = p.semSSR >= regras.softInicio
    ? (p.semSSR - (regras.softInicio - 1)) * regras.softPasso
    : 0;
  const r = aleatorio(estado);
  if (r < TAXAS.SSR + bonusSoftPity) return 'SSR';
  if (p.semSR + 1 >= GARANTIA_SR) return 'SR';
  if (r < TAXAS.SSR + bonusSoftPity + TAXAS.SR) return 'SR';
  return 'R';
}

export function invocar(estado, bannerId, qtd, agora = new Date()) {
  const banner = bannersAtivos(estado, agora).find((b) => b.id === bannerId);
  if (!banner) return null;
  const custo = custoInvocacao(qtd);
  const g = estado.gacha;
  if (g.cristais < custo) return null;
  g.cristais -= custo;
  if (!g.historico) g.historico = [];

  const resultados = [];
  for (let i = 0; i < qtd; i++) {
    const bannerAtual = banner.tipo === 'iniciante' && g.inicianteConcluido
      ? BANNER_POR_ID.padrao
      : banner;
    const regras = regrasBanner(bannerAtual);
    const p = pityDe(estado, bannerAtual.id);
    const pityAntes = p.semSSR;
    const raridade = sortearRaridade(estado, p, regras);
    const veioNoPity = raridade === 'SSR' && (pityAntes + 1) >= regras.garantiaSSR;

    p.semSSR = raridade === 'SSR' ? 0 : p.semSSR + 1;
    p.semSR = raridade === 'SSR' || raridade === 'SR' ? 0 : p.semSR + 1;
    g.invocacoes++;

    let id;
    if (raridade === 'SSR') {
      if (regras.tem5050) {
        if (p.garantido5050 || aleatorio(estado) < 0.5) {
          id = bannerAtual.destaque;
          p.garantido5050 = false;
        } else {
          const outrosSsr = POR_RARIDADE.SSR.filter((s) => s !== bannerAtual.destaque);
          id = escolher(estado, outrosSsr.length ? outrosSsr : POR_RARIDADE.SSR);
          p.garantido5050 = true;
        }
      } else {
        id = escolher(estado, POR_RARIDADE.SSR);
      }
      if (bannerAtual.tipo === 'iniciante') {
        g.inicianteConcluido = true;
      }
    } else if (
      bannerAtual.destaque &&
      TRIPULANTES[bannerAtual.destaque]?.raridade === raridade &&
      TRIPULANTES[bannerAtual.destaque].naGacha &&
      aleatorio(estado) < 0.5
    ) {
      id = bannerAtual.destaque;
    } else {
      id = escolher(estado, POR_RARIDADE[raridade]);
    }

    const t = estado.tripulantes[id];
    let resItem;
    if (!t.obtido) {
      t.obtido = true;
      t.estrelas = 1;
      if (regras.rmtNivelMin > 0) {
        t.rmtNivelMin = Math.max(t.rmtNivelMin ?? 0, regras.rmtNivelMin);
      }
      resItem = { id, raridade, novo: true, fragmentos: 0, rmtNivelMin: t.rmtNivelMin || 0 };
    } else {
      const ganho = FRAGMENTOS_DUPLICATA[raridade];
      t.fragmentos += ganho;
      resItem = { id, raridade, novo: false, fragmentos: ganho };
    }
    resItem.estrelas = Math.max(1, t.estrelas || 1);
    resItem.fragTotal = t.fragmentos || 0;
    resItem.fragProx = resItem.estrelas >= ESTRELAS_MAX ? null : CUSTO_ESTRELA[resItem.estrelas + 1];
    resultados.push(resItem);

    g.historico.unshift({
      id,
      raridade,
      bannerId: bannerAtual.id,
      banner: bannerAtual.nome,
      data: agora.getTime(),
      semSSR: raridade === 'SSR' ? pityAntes + 1 : p.semSSR,
      garantia: regras.garantiaSSR,
      noPity: veioNoPity,
    });
    if (g.historico.length > 50) g.historico.pop();
  }
  return resultados;
}

export function custoProximaEstrela(t) {
  return t.estrelas >= ESTRELAS_MAX ? null : CUSTO_ESTRELA[t.estrelas + 1];
}

export function evoluir(estado, id) {
  const t = estado.tripulantes[id];
  const custo = custoProximaEstrela(t);
  if (!t.obtido || custo === null || t.fragmentos < custo) return false;
  t.fragmentos -= custo;
  t.estrelas++;
  return true;
}
