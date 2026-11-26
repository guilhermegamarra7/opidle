import { TRIPULANTES } from '../dados/tripulacao.js';
import { INIMIGOS, ZONAS, DEPOT, TEMPO_CHEFE, ILHAS, EVENTOS, BAUS, PESO_GEMAS_BAU, nivelLibera, chefeBloqueandoZona, zonaBloqueadaLancamento } from '../dados/mundo.js';
import { HABILIDADES, KITS, MAX_EQUIPADAS, liberada, DOTS } from '../dados/habilidades.js';
import { GOLPES } from '../dados/golpes.js';
import { GANHO, ENERGIA_MAX, ENERGIA_INICIAL, custoUltimate } from '../dados/energia.js';
import { CRISTAIS } from '../dados/gacha.js';
import { MISSOES_VAGA, GEMAS_ALVIDA, GEMAS_INVASAO, LIMITE_GEMAS_INVASAO_DIA, PENALIDADE_XP_MORTE } from '../dados/config.js';
import { hojeIsoLocal } from './tempo.js';
import { rolarDrop, gerarItem, valorVenda, darBauDaIlha, setDaZona } from './itens.js';
import { DIFICULDADES_SEMANAIS, MOEDAS_CHEFE_BASE, LOJA_COLISEU, CHEFES_SEMANAIS } from '../dados/chefes_ilha.js';
import { GRAUS_COLISEU, TOKENS_POR_CHEFE_DO_DIA } from '../dados/sets.js';
import { BASES, BAU } from '../dados/itens.js';
import { passoComida, rolarComida, consumirCuraProxima } from './comidas.js';
import { CHANCE_FRAGMENTO, chefeDaZona, cabeFragmento, guardarFragmento, cardCompleto } from './fragmentos.js';
import { REGRAS, statsInimigo, xpParaSubir, xpDoAbate, forcaColiseu, xpDoHeroi, multXpDistancia, tetoXpAtivo } from './formulas.js';
import { PODER_EQUIP, XP_DISTANCIA, ouroMob, OURO_CHEFE } from '../dados/balanceamento.js';
import { statsEfetivos, modificadores, outfitAtual } from './habilidades.js';
import { registrarAbateBestiario } from './bestiario.js';
import { bonusBiblioteca } from './navio.js';
import { aleatorio, inteiro, escolher, escolherPorPeso } from './rng.js';
import { curarTodos } from './estado.js';
import { mapaDaZona, primeiroPasso, cheb, MAX_TILES, definirPasseantes } from './mapa.js';
import { andarDe, escadaEm, livreNoAndar } from './lobby.js';
import { TRIPULANTES as _T } from '../dados/tripulacao.js';
import {
  calcularBounty, registrarProgressoDiaria,
} from './sistemas.js';

const VIZINHOS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const VISAO_X = 13;
const VISAO_Y = 8;
const ocupado = new Uint8Array(MAX_TILES);
let muros = [];

export function limparMuros() {
  for (const m of muros) {
    const mp = mapaDaZona(m.zona);
    for (const [x, y, antes] of m.tiles) mp.bloq[y * mp.w + x] = antes;
  }
  muros = [];
}

function direcao(dx, dy, atual) {
  if (dx === 0 && dy === 0) return atual;
  if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? 1 : 3;
  return dy > 0 ? 2 : 0;
}

export function passo(estado, dt, ev) {
  estado.tempo += dt;
  if (estado.viagem && navegar(estado, dt, ev)) return;
  if (estado.partyAntesColiseu && !estado.viagem && ZONAS[estado.zonaAtual]?.semanal === undefined) restaurarParty(estado);
  const c = estado.campo;
  if (ZONAS[estado.zonaAtual]?.instancia && !estado.instancia) sairDaInstancia(estado, ev);
  const reservas = Object.keys(estado.tripulantes)
    .filter((id) => estado.tripulantes[id].obtido && !estado.party.includes(id))
    .slice(0, 12)
    .map((id) => ({ nome: _T[id].curto, outfit: _T[id].outfit, heroi: true }));
  if (definirPasseantes(reservas) && estado.zonaAtual === -1) c.zona = null;
  if (c.zona !== estado.zonaAtual) posicionarParty(estado, true);
  else if (estado.party.some((id) => !c.party[id])) posicionarParty(estado, false);
  const mapa = mapaDaZona(estado.zonaAtual);
  const isDepot = estado.zonaAtual === -1;
  const zona = isDepot ? DEPOT : (ZONAS[estado.zonaAtual] ?? ZONAS[0]);
  const zonaAntes = estado.zonaAtual;

  for (const id of estado.party) avancarMovimento(c.party[id], dt);
  for (const e of c.inimigos) avancarMovimento(e, dt);
  for (const b of c.bichos ?? []) avancarMovimento(b, dt);

  ocupado.fill(0);
  companheiros = estado.party.filter((id) => estado.tripulantes[id].ko <= 0).map((id) => c.party[id]);
  for (const id of estado.party) {
    if (estado.tripulantes[id].ko <= 0) marcar(c.party[id], mapa);
  }
  for (const e of c.inimigos) marcar(e, mapa);
  for (const i of c.iscas ?? []) ocupado[i.y * mapa.w + i.x] = 1;
  if (muros.length) {
    for (const m of muros) {
      if ((m.resta -= dt) > 0 && m.zona === estado.zonaAtual) continue;
      m.resta = 0;
      const mp = mapaDaZona(m.zona);
      for (const [x, y, antes] of m.tiles) mp.bloq[y * mp.w + x] = antes;
    }
    muros = muros.filter((m) => m.resta > 0);
  }
  for (const b of c.bichos ?? []) if (!b.breeze && !b.comp) marcar(b, mapa);

  if (isDepot) {
    c.timerSpawn = Infinity;
    c.querChefe = false;
    c.timerChefe = 0;
    c.ondas = null;
    c.inimigos = [];
    c.alvo = 0;
    c.campos = [];
    c.iscas = [];
    c.bichos = [];
    c.bolasPretas = [];
    c.impactos = [];
    c.teleportes = [];
    for (const id of estado.party) {
      const t = estado.tripulantes[id];
      const s = statsEfetivos(estado, id);
      t.buffs = [];
      t.ko = 0;
      t.hp = Math.min(s.hpMax, t.hp + s.hpMax * 0.5 * dt);
    }
    return;
  }

  for (const id of estado.party) {
    const t = estado.tripulantes[id];
    if (t.buffs.length) t.buffs = t.buffs.filter((b) => (b.resta -= dt) > 0);
    if (t.silencio > 0) t.silencio = Math.max(0, t.silencio - dt);
    if (t.firme > 0) t.firme = Math.max(0, t.firme - dt);
    if (t.dashPendente && (t.dashPendente.resta -= dt) <= 0) {
      const dp = t.dashPendente;
      t.dashPendente = null;
      const q = c.party[id];
      if (q && dp.fura) {
        const mapa = mapaDaZona(estado.zonaAtual);
        const [vx, vy] = VIZINHOS[dp.dir];
        let pouso = null;
        for (let k = 1; k <= dp.n; k++) {
          const x = q.x + vx * k, y = q.y + vy * k, i = y * mapa.w + x;
          if (x < 1 || y < 1 || x >= mapa.w - 1 || y >= mapa.h - 1) break;
          if (!mapa.bloq[i] && !ocupado[i]) pouso = [x, y];
        }
        if (pouso) moverPara(q, pouso[0], pouso[1], 0.08, mapa);
        q.dir = dp.dir;
        ev.push({ tipo: 'dashPassou', de: id, x: q.x, y: q.y });
      } else if (q) {
        const olha = dp.dir;
        atravessar(estado, id, dp.dir, dp.n, 0.08);
        q.dir = olha;
        ev.push({ tipo: 'dashPassou', de: id, x: q.x, y: q.y });
      }
    }
    if (t.noAr > 0 && (t.noAr -= dt) <= 0) pousarGancho(estado, id, ev);
    if (t.encolhido) {
      if (t.encolhido.espera > 0) t.encolhido.espera -= dt;
      else if ((t.encolhido.resta -= dt) <= 0) t.encolhido = null;
    }
  }
  for (const e of c.inimigos) if (e.preso && (e.preso.resta -= dt) <= 0) e.preso = null;
  if (c.iscas?.length) {
    for (const i of c.iscas) {
      i.idade = (i.idade ?? 0) + dt;
      const cfg = HABILIDADES[i.hab]?.isca;
      const da = c.party[i.de]?.acao;
      if (cfg?.copia && da && !da.copiada && !(cfg.naoCopia ?? []).includes(da.golpe)) {
        da.copiada = true;
        i.acao = { golpe: da.golpe, t: 0, dur: da.dur, ...(da.ciclo ? { ciclo: da.ciclo } : {}) };
        if (da.x !== undefined && (da.x !== i.x || da.y !== i.y)) i.dir = direcao(da.x - i.x, da.y - i.y, i.dir);
      }
      if (i.acao && (i.acao.t += dt) >= i.acao.dur) i.acao = null;
      if ((i.resta -= dt) <= 0) ev.push({ tipo: 'iscaSumiu', hab: i.hab, x: i.x, y: i.y, dir: i.dir });
    }
    c.iscas = c.iscas.filter((i) => i.resta > 0);
  }
  for (const id of estado.party) {
    const cp = TRIPULANTES[id].companheira;
    if (!cp || estado.tripulantes[id].ko > 0 || !c.party[id]) continue;
    if ((c.bichos ??= []).some((b) => b.de === id && b.comp)) continue;
    const q = c.party[id];
    const pos = ladoLivre(mapa, q) ?? { x: q.x, y: q.y };
    c.bichos.push({ uid: c.uid++, de: id, comp: true, outfit: cp.outfit, x: pos.x, y: pos.y, dir: q.dir, mov: null, acao: null, timer: 0, resta: 1e9 });
  }
  if (c.bichos?.length) {
    for (const b of c.bichos) {
      if ((b.resta -= dt) <= 0 || estado.tripulantes[b.de]?.ko > 0 || !estado.party.includes(b.de)) {
        b.resta = 0;
        if (!b.breeze && !b.comp) ocupado[b.y * mapa.w + b.x] = 0;
        if (!b.comp) ev.push({ tipo: 'bichoSumiu', hab: b.hab, x: b.x, y: b.y });
      }
    }
    c.bichos = c.bichos.filter((b) => b.resta > 0);
  }
  atualizarBolasPretas(estado, dt);
  if (c.campos?.length) {
    c.campos = c.campos.filter((f) => (f.resta -= dt) > 0);
    for (const f of c.campos) {
      if (f.segue && c.party[f.de]) ({ x: f.x, y: f.y } = c.party[f.de]);
    }
  }

  const stats = {};
  for (const id of estado.party) stats[id] = statsEfetivos(estado, id);
  envenenados(estado, stats, dt, ev);
  if (estado.party.some((id) => !stats[id])) return;

  for (const id of estado.party) {
    const t = estado.tripulantes[id];
    const s = stats[id];
    if (t.ko > 0) {
      c.party[id].acao = null;
      t.ko -= dt;
      if (t.ko <= 0) {
        t.ko = 0;
        t.hp = Math.max(1, Math.round(s.hpMax * REGRAS.hpRevive));
        t.timer = 0;
        desocuparSeColidir(c.party[id], mapa);
        marcar(c.party[id], mapa);
        ev.push({ tipo: 'revive', id });
      }
      continue;
    }
    if (REGRAS.regenPorSeg) t.hp = Math.min(s.hpMax, t.hp + s.hpMax * REGRAS.regenPorSeg * dt);
    passoSetsEspeciais(t, dt);
    passoComida(estado, id, s.hpMax, dt, ev);
  }

  if (c.recuo > 0) {
    c.recuo -= dt;
    if (c.recuo <= 0) {
      c.recuo = 0;
      curarTodos(estado);
      if (REGRAS.hpAposDerrota < 1) for (const id of estado.party) estado.tripulantes[id].hp = Math.max(1, Math.round(estado.tripulantes[id].hp * REGRAS.hpAposDerrota));
      posicionarParty(estado, false);
      ev.push({ tipo: 'reagrupou' });
    }
    return;
  }

  if (c.querChefe && zona.chefe) iniciarChefe(estado, mapa, ev);
  const chefe = c.inimigos.find((e) => e.chefe);
  if (chefe || c.ondas) {
    c.timerChefe -= dt;
    if (c.timerChefe <= 0) {
      falharChefe(estado, 'tempo', ev);
      return;
    }
    if (c.ondas && !c.inimigos.some((e) => e.onda)) proximaOnda(estado, mapa, ev);
  } else if (c.inimigos.length < limiteMobs(zona, mapa)) {
    c.timerSpawn -= dt;
    if (c.timerSpawn <= 0) {
      c.timerSpawn = REGRAS.respawn;
      const pos = tileLivreLonge(estado, mapa, inicioProtegido(estado) ? REGRAS.inicioProtegido.nascerLonge : 7);
      if (pos) {
        const [n0, n1] = zona.evento ? (estado.evento?.mobs ?? [1, 5]) : (zona.mobs ?? zona.nivel);
        const teto = inicioProtegido(estado) || inicioSuave(estado) ? Math.max(...estado.party.map((p) => estado.tripulantes[p].nivel)) : Infinity;
        const M = REGRAS.matilha;
        let qtd = 1;
        if (M && !inicioProtegido(estado)) {
          const [a, b] = estado.party.length < 3 ? M.pequena : [M.min, M.max];
          qtd = Math.min(inteiro(estado, a, b), limiteMobs(zona, mapa) - c.inimigos.length);
        }
        const grupo = qtd > 1 ? c.uid : null;
        for (let k = 0; k < qtd; k++) {
          const onde = k === 0 ? pos : tileLivrePerto(estado, mapa, pos, M.raio);
          if (!onde) break;
          const [id] = escolherPorPeso(estado, zona.inimigos, (par) => par[1]);
          const e = criarInimigo(estado, id, Math.min(inteiro(estado, n0, n1), Math.max(n0, teto)), onde, mapa, ev);
          if (e && grupo != null) {
            e.matilha = grupo;
            e.hpMax = e.hp = Math.max(1, Math.round(e.hpMax * (M.hp ?? 1)));
            e.atk *= M.atk ?? 1;
          }
        }
      }
    }
  }

  atualizarBau(estado, mapa, dt, ev);
  atualizarEvento(estado, dt, ev);
  if (estado.zonaAtual !== zonaAntes) return;

  if (c.bau && c.irAoBau) {
    const lid = liderDaFila(estado);
    const L = c.party[lid];
    if (L && cheb(L.x, L.y, c.bau.x, c.bau.y) <= 1) {
      abrirBau(estado, c.bau, ev);
      c.bau = null;
      c.irAoBau = false;
    } else {
      for (const id of estado.party) {
        if (estado.tripulantes[id].ko > 0) continue;
        const p = c.party[id];
        p.acao = null;
        if (p.mov) continue;
        if (id === lid) andarAte(p, mapa, (x, y) => cheb(x, y, c.bau.x, c.bau.y) <= 1, TRIPULANTES[id].passo * 0.8);
        else seguirFila(estado, id, mapa, TRIPULANTES[id].passo * 0.8);
      }
    }
  } else {
    c.irAoBau = false;
  }

  escolherAlvo(estado);
  if (!chefe && !c.ondas && !c.irAoBau) destravar(estado, mapa, ev);
  for (const id of estado.party) {
    if (c.irAoBau) break;
    if (estado.tripulantes[id].ko <= 0) agirTripulante(estado, id, stats, mapa, dt, ev);
    if (c.recuo > 0) return;
  }
  for (const b of c.bichos ?? []) if (!c.irAoBau) agirBicho(estado, b, stats, mapa, dt, ev);
  atualizarExplosoes(estado, dt, ev);
  atualizarImpactos(estado, stats, dt, ev);
  if (c.recuo > 0) return;
  for (const e of [...c.inimigos]) {
    if (c.inimigos.includes(e)) agirInimigo(estado, e, mapa, dt, ev);
    if (c.recuo > 0) return;
  }
}

function limiteMobs(zona, mapa) {
  if (!zona.inimigos?.length) return 0;
  if (zona.maxFixo) return zona.maxFixo;
  const porArea = Math.round((mapa.livres?.length ?? 300) / 28);
  const base = Math.max(zona.maxInimigos ?? 6, Math.min(40, Math.max(10, porArea)));
  const M = REGRAS.matilha;
  return M ? Math.min(Math.max(base, M.teto), Math.round(base * M.densidade)) : base;
}

function liderDaFila(estado) {
  return estado.party.find((id) => estado.tripulantes[id].ko <= 0);
}

function avancarMovimento(ent, dt) {
  if (!ent?.mov) return;
  ent.mov.t += dt;
  if (ent.mov.t >= ent.mov.dur) ent.mov = null;
}

function marcar(ent, mapa) {
  ocupado[ent.y * mapa.w + ent.x] = 1;
}

function livre(mapa) {
  return (x, y) => !ocupado[y * mapa.w + x];
}

function moverPara(ent, nx, ny, dur, mapa) {
  ocupado[ent.y * mapa.w + ent.x] = 0;
  ocupado[ny * mapa.w + nx] = 1;
  ent.dir = direcao(nx - ent.x, ny - ent.y, ent.dir);
  ent.mov = { dx: ent.x - nx, dy: ent.y - ny, t: 0, dur };
  ent.x = nx;
  ent.y = ny;
}

let companheiros = [];
function andarAte(ent, mapa, chegou, dur) {
  let prox = primeiroPasso(mapa, ent.x, ent.y, chegou, livre(mapa));
  if (!prox) {
    prox = primeiroPasso(mapa, ent.x, ent.y, chegou, () => true);
    if (prox && ocupado[prox.y * mapa.w + prox.x]) {
      const amigo = companheiros.includes(ent)
        && companheiros.find((p) => p !== ent && !p.mov && !p.acao && p.x === prox.x && p.y === prox.y);
      if (amigo) {
        const [ax, ay] = [ent.x, ent.y];
        moverPara(ent, prox.x, prox.y, dur, mapa);
        moverPara(amigo, ax, ay, dur, mapa);
        ocupado[prox.y * mapa.w + prox.x] = 1;
        return true;
      }
      prox = null;
    }
  }
  if (prox) moverPara(ent, prox.x, prox.y, dur, mapa);
  return Boolean(prox);
}

function desocuparSeColidir(ent, mapa) {
  if (!ocupado[ent.y * mapa.w + ent.x]) return;
  const prox = primeiroPasso(mapa, ent.x, ent.y, (x, y) => !ocupado[y * mapa.w + x], () => true, true);
  if (prox) {
    ent.x = prox.x;
    ent.y = prox.y;
  }
  ent.mov = null;
}

function vagasFormacao(mapa) {
  const { x: ex, y: ey } = mapa.entrada;
  const vagas = [];
  for (let dy = -4; dy <= 4; dy++) {
    for (let dx = -4; dx <= 4; dx++) {
      const x = ex + dx;
      const y = ey + dy;
      if (x < 0 || y < 0 || x >= mapa.w || y >= mapa.h || mapa.bloq[y * mapa.w + x]) continue;
      vagas.push({ x, y, ordem: Math.max(Math.abs(dx), Math.abs(dy)) * 10 + (dx > 0 ? 5 : 0) + Math.abs(dy) });
    }
  }
  return vagas.sort((a, b) => a.ordem - b.ordem);
}

function posicionarParty(estado, novaZona) {
  const c = estado.campo;
  const mapa = mapaDaZona(estado.zonaAtual);
  if (novaZona) {
    c.zona = estado.zonaAtual;
    c.inimigos = [];
    c.explosoes = [];
    c.campos = [];
    c.iscas = [];
    c.bichos = [];
    c.bolasPretas = [];
    c.impactos = [];
    c.teleportes = [];
    c.alvo = 0;
    c.timerSpawn = 0.6;
    c.timerChefe = 0;
    c.derrotasZona = 0;
  }
  const vagas = vagasFormacao(mapa);
  estado.party.forEach((id, i) => {
    const pos = vagas[i % vagas.length];
    c.party[id] = { x: pos.x, y: pos.y, dir: 1, mov: null };
  });
  for (const e of c.inimigos) {
    e.aggro = e.chefe;
    e.alvo = null;
  }
}

function tileLivrePerto(estado, mapa, pos, raio) {
  for (let tentativa = 0; tentativa < 20; tentativa++) {
    const x = pos.x + inteiro(estado, -raio, raio);
    const y = pos.y + inteiro(estado, -raio, raio);
    if (x < 0 || y < 0 || x >= mapa.w || y >= mapa.h) continue;
    const i = y * mapa.w + x;
    if (ocupado[i] || mapa.bloq[i]) continue;
    return { x, y };
  }
  return null;
}

function acordarMatilha(estado, e) {
  if (e.matilha == null) return;
  for (const o of estado.campo.inimigos) if (o.matilha === e.matilha) o.aggro = true;
}

function tileLivreLonge(estado, mapa, distMin) {
  const c = estado.campo;
  const vivos = estado.party.filter((id) => estado.tripulantes[id].ko <= 0).map((id) => c.party[id]);
  const livres = mapa.livres;
  if (!livres?.length) return null;
  for (let tentativa = 0; tentativa < 40; tentativa++) {
    const i = livres[inteiro(estado, 0, livres.length - 1)];
    const x = i % mapa.w;
    const y = (i - x) / mapa.w;
    if (ocupado[i]) continue;
    const minimo = tentativa < 30 ? distMin : 3;
    if (vivos.every((p) => cheb(p.x, p.y, x, y) >= minimo)) return { x, y };
  }
  return null;
}

function inicioProtegido(estado) {
  return !!REGRAS.inicioProtegido?.fases?.includes(ZONAS[estado.zonaAtual]?.id);
}
function inicioSuave(estado) {
  return !!REGRAS.inicioSuave?.fases?.includes(ZONAS[estado.zonaAtual]?.id);
}

function escolherAlvo(estado) {
  const c = estado.campo;
  const ref = c.party[liderDaFila(estado)];
  if (!ref) return;
  const chefe = c.inimigos.find((e) => e.chefe);
  if (chefe) {
    c.alvo = chefe.uid;
    return;
  }
  if (inicioProtegido(estado)) {
    const vez = c.inimigos.find((e) => e.uid === c.engajado);
    if (vez) {
      c.alvo = vez.uid;
      return;
    }
  }
  const alvos = c.inimigos.filter((e) => !(e.vivos > 0));
  const perto = maisPerto(alvos, ref);
  const atual = alvos.find((e) => e.uid === c.alvo);
  const encostou = perto && atual && cheb(ref.x, ref.y, perto.x, perto.y) <= 2 && cheb(ref.x, ref.y, atual.x, atual.y) > 3;
  const desistiu = atual && atual.hp >= atual.hpMax && estado.tempo - (c.alvoDesde ?? 0) > 20;
  if (!perto) c.alvo = 0;
  else if (!atual || encostou || desistiu) {
    const novo = encostou ? perto : maisPertoAndando(estado, alvos, ref) ?? perto;
    c.alvoDesde = estado.tempo;
    c.alvo = novo.uid;
  }
}

const DESTRAVA_SEG = 30;
function destravar(estado, mapa, ev) {
  const c = estado.campo;
  c.ultimoDano ??= estado.tempo;
  const parado = estado.tempo - c.ultimoDano;
  if (!c.inimigos.length || parado < DESTRAVA_SEG) {
    if (!c.inimigos.length) c.ultimoDano = estado.tempo;
    c.destrava = 0;
    return;
  }
  const lid = liderDaFila(estado);
  const L = c.party[lid];
  if (!L) return;
  if (!c.destrava) {
    const alvos = c.inimigos.filter((e) => !(e.vivos > 0) && !protegido(e));
    const e = maisPertoAndando(estado, alvos, L) ?? maisPerto(alvos, L);
    if (e) {
      c.alvo = e.uid;
      c.alvoDesde = estado.tempo;
      e.aggro = true;
      e.alvo = lid;
    }
    c.destrava = 1;
  } else if (parado >= DESTRAVA_SEG * 2) {
    const vagas = vagasFormacao(mapa);
    estado.party.forEach((id, i) => {
      const p = c.party[id];
      const pos = vagas[i % vagas.length];
      ocupado[p.y * mapa.w + p.x] = 0;
      Object.assign(p, { x: pos.x, y: pos.y, mov: null, acao: null });
      if (estado.tripulantes[id].ko > 0) return;
      desocuparSeColidir(p, mapa);
      marcar(p, mapa);
    });
    for (const e of c.inimigos) if (!e.chefe) { e.aggro = false; e.alvo = null; }
    soltarMarinesPresos(estado, mapa, ev);
    c.alvo = 0;
    c.ultimoDano = estado.tempo;
    c.destrava = 0;
    ev.push({ tipo: 'reagrupou' });
  }
}

function maisPertoAndando(estado, lista, ref) {
  if (!lista.length) return null;
  const mapa = mapaDaZona(estado.zonaAtual);
  if (!mapa?.bloq) return null;
  const w = mapa.w;
  const porTile = new Map();
  for (const o of lista) if (!porTile.has(o.y * w + o.x)) porTile.set(o.y * w + o.x, o);
  const fixos = tilesFixos(estado, mapa);
  const livre = (x, y) => porTile.has(y * w + x) || !fixos.has(y * w + x);
  const achou = primeiroPasso(mapa, ref.x, ref.y, (x, y) => porTile.has(y * w + x), livre, true);
  return achou ? porTile.get(achou.y * w + achou.x) : null;
}

function tilesFixos(estado, mapa) {
  const s = new Set();
  for (const e of estado.campo.inimigos) if (INIMIGOS[e.id]?.fixo) s.add(e.y * mapa.w + e.x);
  return s;
}

function alcancaveis(estado, mapa, x0, y0) {
  const w = mapa.w;
  const fixos = tilesFixos(estado, mapa);
  const ok = new Uint8Array(w * mapa.h);
  const fila = [y0 * w + x0];
  ok[fila[0]] = 1;
  for (let i = 0; i < fila.length; i++) {
    const x = fila[i] % w;
    const y = (fila[i] - x) / w;
    for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
      const nx = x + dx;
      const ny = y + dy;
      const j = ny * w + nx;
      if (nx < 0 || ny < 0 || nx >= w || ny >= mapa.h || ok[j] || mapa.bloq[j] || fixos.has(j)) continue;
      ok[j] = 1;
      fila.push(j);
    }
  }
  return ok;
}

function soltarMarinesPresos(estado, mapa, ev) {
  const c = estado.campo;
  const lid = liderDaFila(estado);
  if (!lid) return;
  const ok = alcancaveis(estado, mapa, c.party[lid].x, c.party[lid].y);
  for (const e of [...c.inimigos]) {
    if (!e.dono || ok[e.y * mapa.w + e.x]) continue;
    remover(estado, e, ev, null);
    const a = c.inimigos.find((x) => x.uid === e.dono);
    if (!a?.filhos) continue;
    a.vivos--;
    a.filhos--;
    if (a.vivos > 0) a.hp = Math.round(a.hpMax * a.vivos / a.filhos);
    else Object.assign(a, { invocou: false, vivos: 0, filhos: 0, hp: a.hpMax });
  }
}

function maisPerto(lista, ref) {
  let melhor = null;
  let menor = Infinity;
  for (const o of lista) {
    const d = cheb(ref.x, ref.y, o.x, o.y) + Math.abs(ref.x - o.x + ref.y - o.y) * 0.01;
    if (d < menor) {
      menor = d;
      melhor = o;
    }
  }
  return melhor;
}

function agirTripulante(estado, id, stats, mapa, dt, ev) {
  const c = estado.campo;
  const t = estado.tripulantes[id];
  const p = c.party[id];
  const def = TRIPULANTES[id];
  const s = stats[id];
  if (t.noAr > 0) return;

  if (def.cura) {
    t.timerCura = Math.min(def.cura.intervalo, t.timerCura + dt);
    if (t.timerCura >= def.cura.intervalo && curar(estado, def.cura.pct * multCuraBonney(s), stats, ev)) t.timerCura = 0;
  }

  recarregar(t, dt);
  if (p.acao) {
    avancarAcao(estado, id, stats, dt, ev);
    if (c.recuo > 0) return;
    if (p.acao) {
      t.timer = Math.min(t.timer + dt, s.intervalo);
      return;
    }
  }
  usarHabilidades(estado, id, stats, ev);
  if (estado.campo.recuo > 0 || p.acao) return;

  const alvo = c.inimigos.find((e) => e.uid === c.alvo);
  if (!alvo) {
    t.timer = Math.min(t.timer + dt, s.intervalo);
    seguirFila(estado, id, mapa, def.passo);
    return;
  }

  const liderId = liderDaFila(estado);
  const lider = c.party[liderId];
  const liga = REGRAS.liga;
  if (cheb(p.x, p.y, alvo.x, alvo.y) > def.alcance) {
    t.timer = Math.min(t.timer + dt, s.intervalo);
    if (p.mov) return;
    if (id === liderId) {
      const atrasado = estado.party.some((o) => o !== id && estado.tripulantes[o].ko <= 0
        && cheb(c.party[o].x, c.party[o].y, p.x, p.y) > liga + 1);
      const chegou = (x, y) => cheb(x, y, alvo.x, alvo.y) <= def.alcance;
      if (!atrasado && !andarAte(p, mapa, chegou, passoHeroi(def.passo, s))) {
        const passo1 = primeiroPasso(mapa, p.x, p.y, chegou, () => true);
        const bloqueio = passo1 && c.inimigos.find((o) => o.x === passo1.x && o.y === passo1.y);
        c.alvo = bloqueio ? bloqueio.uid : 0;
      }
    } else if (cheb(p.x, p.y, lider.x, lider.y) > liga
      || !andarAte(p, mapa, (x, y) => cheb(x, y, alvo.x, alvo.y) <= def.alcance && cheb(x, y, lider.x, lider.y) <= liga, passoHeroi(def.passo, s))) {
      seguirFila(estado, id, mapa, passoHeroi(def.passo, s));
    }
    return;
  }

  {
    if (!p.mov) p.dir = direcao(alvo.x - p.x, alvo.y - p.y, p.dir);
    t.timer += dt * aceleracao(t);
    if (t.timer < s.intervalo) return;
    const alvoAtk = def.golpe?.bolaPreta ? escolherAlvoSemBola(estado, p, def, alvo) : alvo;
    if (condenado(c, alvoAtk, p)) {
      t.timer = s.intervalo;
      return;
    }
    if (!p.mov && alvoAtk !== alvo) p.dir = direcao(alvoAtk.x - p.x, alvoAtk.y - p.y, p.dir);
    const anim = GOLPES[outfitAtual(estado, id)];
    if (anim?.ataques.length) {
      if (p.mov) return;
      t.timer -= s.intervalo;
      p.rodizio = ((p.rodizio ?? -1) + 1) % anim.ataques.length;
      const golpe = anim.ataques[p.rodizio];
      const mira = { alvo: alvoAtk.uid, x: alvoAtk.x, y: alvoAtk.y, alcance: def.alcance, dano: Math.floor(s.atk) };
      iniciarAcao(p, golpe, anim.golpes[golpe], mira, s.intervalo);
      return;
    }
    t.timer -= s.intervalo;
    atacar(estado, id, alvoAtk, s, ev);
  }
}

function atacar(estado, id, alvo, s, ev) {
  const p = estado.campo.party[id];
  const crit = s.crit > 0 && aleatorio(estado) < s.crit;
  const dano = Math.max(1, Math.round(s.atk * (crit ? s.critMult : 1)));
  const imune = protegido(alvo);
  ev.push({ tipo: 'ataque', de: id, alvo: alvo.uid, dano: imune ? 0 : dano, crit: crit && !imune, imune, x: alvo.x, y: alvo.y, ox: p.x, oy: p.y });
  ferir(estado, id, alvo, dano, 0, s, ev);
  const gb = TRIPULANTES[id]?.golpe;
  if (gb?.veneno) envenenar(estado, id, { id: `${id}.basico`, veneno: gb.veneno }, alvo, s);
  if (gb?.bolaPreta) criarBolaPreta(estado, id, alvo);
  if (gb?.aCada && estado.campo.inimigos.includes(alvo)) {
    p.contaBasico = (p.contaBasico ?? 0) + 1;
    const extra = HABILIDADES[gb.aCada.hab];
    const hx = s.mods.hab[gb.aCada.hab] ?? { potencia: 1, raio: 0, atordoa: 0 };
    if (p.contaBasico >= gb.aCada.n && extra) {
      p.contaBasico = 0;
      areaEm(estado, id, extra, hx, s, { x: alvo.x, y: alvo.y, alvo: alvo.uid }, { tipo: 'habilidade', de: id, hab: extra.id, ox: p.x, oy: p.y }, ev);
    }
  }
  mudarEnergia(estado.tripulantes[id], GANHO.basicoSeg * s.intervalo);
}

export function mudarEnergia(t, v) {
  if (!v) return;
  if (v > 0 && t.buffs?.some((b) => HABILIDADES[b.hab]?.ultimate)) return;
  t.energia = Math.max(0, Math.min(ENERGIA_MAX, (t.energia ?? ENERGIA_INICIAL) + v));
}

function iniciarAcao(p, golpe, g, mira, limite = Infinity) {
  const k = Math.min(1, limite / g.dur);
  p.acao = { golpe, t: 0, dur: g.dur * k, impacto: g.impacto * k, ...(g.ciclo ? { ciclo: g.ciclo } : {}), ...mira };
  p.dir = mira.zona?.dir ?? direcao(mira.x - p.x, mira.y - p.y, p.dir);
}

function condenado(c, alvo, p) {
  let prometido = 0;
  for (const outro of companheiros) {
    const a = outro.acao;
    if (outro !== p && a && !a.feito && a.alvo === alvo.uid) prometido += a.dano ?? 0;
  }
  return prometido >= alvo.hp;
}

function avancarAcao(estado, id, stats, dt, ev) {
  const c = estado.campo;
  const p = c.party[id];
  const a = p.acao;
  a.t += dt;
  if (!a.feito && a.t + dt / 2 >= a.impacto) {
    a.feito = true;
    if (!acertar(estado, id, a, stats, ev)) {
      const t = estado.tripulantes[id];
      if (a.hab) { t.recargas[a.hab] = 0; t.energia = Math.max(0, Math.min(ENERGIA_MAX, (t.energia ?? ENERGIA_INICIAL) - (a.energia ?? 0))); }
      else t.timer = stats[id].intervalo;
    }
    const habR = a.hab && HABILIDADES[a.hab];
    if (habR?.recuaDepois) {
      const olha = p.dir;
      atravessar(estado, id, (olha + 2) % 4, habR.recua, Math.max(0.15, (a.dur - a.t) * 0.9));
      p.dir = olha;
    }
  }
  if (a.feito && a.hab && HABILIDADES[a.hab]?.controla && a.t > a.impacto + 0.2
    && !c.inimigos.some((e) => e.controlado?.hab === a.hab)) a.t = a.dur;
  if (a.foge && !a.foge.feito && a.t >= a.foge.apos) {
    a.foge.feito = true;
    const perto = c.inimigos.slice().sort((x, y) => cheb(x.x, x.y, p.x, p.y) - cheb(y.x, y.y, p.x, p.y))[0];
    if (perto) {
      const dx = p.x - perto.x, dy = p.y - perto.y;
      const dir = Math.abs(dx) >= Math.abs(dy) ? (dx >= 0 ? 1 : 3) : (dy >= 0 ? 2 : 0);
      atravessar(estado, id, dir, a.foge.tiles, a.foge.dur);
    }
  }
  if (a.volta && a.t >= a.volta.t) {
    const mapa = mapaDaZona(estado.zonaAtual);
    const olha = p.dir;
    if (!ocupado[a.volta.y * mapa.w + a.volta.x]) moverPara(p, a.volta.x, a.volta.y, 0.01, mapa);
    p.dir = olha;
    a.volta = null;
  }
  if (a.t + dt / 2 >= a.dur) p.acao = a.depois?.length ? { ...a, golpe: a.depois[0].golpe, t: 0, dur: a.depois[0].dur, ciclo: a.depois[0].ciclo, depois: a.depois.slice(1) } : null;
}

function alvoDoGolpe(c, p, a) {
  const mirado = c.inimigos.find((e) => e.uid === a.alvo);
  if (mirado && cheb(p.x, p.y, mirado.x, mirado.y) <= a.alcance + 1) return mirado;
  const atual = c.inimigos.find((e) => e.uid === c.alvo);
  return atual && cheb(p.x, p.y, atual.x, atual.y) <= a.alcance ? atual : null;
}

function acertar(estado, id, a, stats, ev) {
  const c = estado.campo;
  const p = c.party[id];
  const s = stats[id];
  if (!a.hab) {
    const alvo = alvoDoGolpe(c, p, a);
    if (alvo) atacar(estado, id, alvo, s, ev);
    return Boolean(alvo);
  }
  const hab = HABILIDADES[a.hab];
  const h = s.mods.hab[a.hab];
  if (!hab || !h) return true;
  const base = { tipo: 'habilidade', de: id, hab: hab.id, ox: p.x, oy: p.y };
  if (hab.tipo === 'golpe') {
    const alvo = alvoDoGolpe(c, p, a);
    return Boolean(alvo) && golpeEm(estado, id, hab, h, s, alvo, base, ev);
  }
  if (hab.multiAlvo) return multiAlvos(estado, id, hab, h, s, base, ev);
  if (hab.ricocheteia) {
    const z = a.zona ?? { x: a.x, y: a.y };
    if (!soltarArea(estado, id, hab, h, s, z, base, ev)) return false;
    const primeiro = c.inimigos.find((e) => e.uid === z.alvo) ?? { x: z.x, y: z.y, uid: z.alvo };
    agendarRicochete(estado, id, hab, { x: primeiro.x, y: primeiro.y }, [primeiro.uid], ev);
    return true;
  }
  if (hab.atrasoDano) {
    const z = a.zona ?? { x: a.x, y: a.y };
    if (!alvosDaArea(estado, id, hab, h, z).length) return false;
    (c.impactos ??= []).push({ resta: hab.atrasoDano, de: id, hab: hab.id, ...z });
    ev.push({ ...base, ...z, previa: true });
    return true;
  }
  return soltarArea(estado, id, hab, h, s, a.zona ?? { x: a.x, y: a.y }, base, ev);
}

function mirar(estado, id, hab, h) {
  const c = estado.campo;
  const p = c.party[id];
  if (hab.tipo === 'area') {
    const z = zonaDaArea(estado, id, hab, c.inimigos.find((e) => e.uid === c.alvo));
    const forcarVazio = estado.forcar === hab.id && hab.centro === 'si';
    if (!z || (!forcarVazio && !alvosDaArea(estado, id, hab, h, z).length)) return null;
    return { alvo: z.alvo ?? 0, x: z.x, y: z.y, zona: z };
  }
  const alvo = c.inimigos.find((e) => e.uid === c.alvo);
  if (!alvo || cheb(p.x, p.y, alvo.x, alvo.y) > hab.alcance || condenado(c, alvo, p)) return null;
  return { alvo: alvo.uid, x: alvo.x, y: alvo.y };
}

function conjurar(estado, id, hab, h, g, stats, ev) {
  const p = estado.campo.party[id];
  const deLonge = hab.teleporta || hab.puxa;
  if (p.mov && !(deLonge && mirar(estado, id, hab, h))) return false;
  if (deLonge) p.mov = null;
  const golpe = hab.id.split('.')[1];
  const gr = hab.ritmo ? { ...g, dur: g.dur * hab.ritmo, impacto: g.impacto * hab.ritmo } : g;
  const pose = hab.segura && hab.segura > gr.dur ? { ...gr, dur: hab.segura, impacto: gr.impacto, ciclo: gr.dur } : gr;
  if (hab.tipo === 'golpe' || hab.tipo === 'area') {
    const mira = mirar(estado, id, hab, h);
    if (!mira) return false;
    const dano = Math.floor(stats[id].atk * hab.mult * h.potencia);
    iniciarAcao(p, golpe, pose, { ...mira, hab: hab.id, alcance: hab.tipo === 'golpe' ? hab.alcance : 0, dano });
    if (hab.mira) ev.push({ tipo: 'mira', efeito: hab.mira.efeito, dur: hab.mira.dur, x: mira.x, y: mira.y });
    if (hab.foge) p.acao.foge = { ...hab.foge, feito: false };
    if (hab.passaPor && mira.zona?.dir !== undefined) estado.tripulantes[id].dashPendente = { dir: mira.zona.dir, n: hab.passaPor.n, resta: hab.passaPor.apos, fura: hab.passaPor.fura };
    if (hab.pula) ev.push({ tipo: 'saltoHeroi', de: id, dur: hab.pula.dur * 1000, altura: hab.pula.altura });
    if (hab.pulo) {
      const alvo = estado.campo.inimigos.find((e) => e.uid === mira.alvo);
      const mapa = mapaDaZona(estado.zonaAtual);
      if (alvo && cheb(p.x, p.y, alvo.x, alvo.y) > 1) {
        let melhor = null;
        for (const [dx, dy] of [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]]) {
          const x = alvo.x + dx, y = alvo.y + dy, i = y * mapa.w + x;
          if (x < 1 || y < 1 || x >= mapa.w - 1 || y >= mapa.h - 1 || mapa.bloq[i] || ocupado[i]) continue;
          const d = Math.hypot(x - p.x, y - p.y);
          if (!melhor || d < melhor.d) melhor = { x, y, d };
        }
        if (melhor) {
          moverPara(p, melhor.x, melhor.y, hab.pulo.dur, mapa);
          ev.push({ tipo: 'saltoHeroi', de: id, dur: hab.pulo.dur * 1000, altura: hab.pulo.altura ?? 32 });
        }
        p.dir = direcao(alvo.x - p.x, alvo.y - p.y, p.dir);
      }
      if (alvo) p.acao.zona = { x: alvo.x, y: alvo.y, alvo: alvo.uid };
    }
    if (hab.corrida) {
      const cr = hab.corrida;
      const mapa = mapaDaZona(estado.zonaAtual);
      const olha = p.dir;
      const [vx, vy] = VIZINHOS[olha];
      let pouso = null;
      for (let k = 1; k <= cr.tiles; k++) {
        const x = p.x + vx * k, y = p.y + vy * k, i = y * mapa.w + x;
        if (x < 1 || y < 1 || x >= mapa.w - 1 || y >= mapa.h - 1 || mapa.bloq[i] || ocupado[i]) break;
        pouso = [x, y];
      }
      const a = p.acao;
      if (pouso) {
        a.volta = { x: p.x, y: p.y, t: cr.volta };
        moverPara(p, pouso[0], pouso[1], cr.ida, mapa);
        p.dir = olha;
      }
      a.zona = { x: p.x, y: p.y };
      a.x = p.x; a.y = p.y;
    }
    if (hab.recua && !hab.recuaDepois) {
      const olha = p.dir;
      atravessar(estado, id, (olha + 2) % 4, hab.recua, pose.dur * 0.6);
      p.dir = olha;
    }
    return true;
  }
  if (!lancar(estado, id, hab, h, stats, ev)) return false;
  iniciarAcao(p, golpe, pose, { x: p.x, y: p.y, feito: true });
  return true;
}

const esp = (s, id) => s?.mods?.setEspecial?.[id] ?? 0;
function multLaw(estado, id, s) {
  const nv = esp(s, 'law');
  if (!nv) return 1;
  const f = estado.tripulantes[id].hp / s.hpMax;
  if (nv >= 5 && f > 0.75) return 1.1;
  return f > 0.8 ? 1.05 : 1;
}
function defesaKid(t, m, hpMax) {
  const nv = m.setEspecial?.kid ?? 0;
  if (!nv) return 0;
  const [limite, bonus] = nv >= 5 ? [0.6, 0.3] : [0.4, 0.15];
  if (t.hp / hpMax < limite) t.kidT = 10;
  return (t.kidT ?? 0) > 0 ? bonus : 0;
}
export function passoHeroi(passo, s) {
  const nv = esp(s, 'killer');
  return nv ? passo / (nv >= 5 ? 1.2 : 1.1) : passo;
}
export function multCuraBonney(s) {
  const nv = esp(s, 'bonney');
  return nv >= 5 ? 1.1 : nv ? 1.05 : 1;
}
function passoSetsEspeciais(t, dt) {
  if (t.kidT > 0) t.kidT = Math.max(0, t.kidT - dt);
  if (t.marcoCd2 > 0) t.marcoCd2 = Math.max(0, t.marcoCd2 - dt);
  if (t.marcoCd5 > 0) t.marcoCd5 = Math.max(0, t.marcoCd5 - dt);
}

function protegido(e) {
  return !!INIMIGOS[e.id]?.invoca?.vinculado;
}

function ferir(estado, id, e, dano, atordoa, s, ev) {
  const bonusContra = s.mods?.contraInimigo?.[e.id] ?? 0;
  const mLaw = multLaw(estado, id, s);
  const danoFinal = bonusContra > 0 || mLaw > 1 ? Math.max(1, Math.round(dano * (1 + bonusContra) * mLaw)) : dano;
  if (protegido(e)) {
    e.aggro = true;
    e.apanhou = true;
    return;
  }
  e.hp -= danoFinal;
  estado.campo.ultimoDano = estado.tempo;
  if (!e.aggro) { e.aggro = true; acordarMatilha(estado, e); }
  if (INIMIGOS[e.id]?.invoca?.aoApanhar) e.apanhou = true;
  if (atordoa > 0) e.atordoado = Math.max(e.atordoado ?? 0, atordoa);
  if (s.mods.roubo > 0) {
    const t = estado.tripulantes[id];
    t.hp = Math.min(s.hpMax, t.hp + danoFinal * s.mods.roubo * multCuraBonney(s));
  }
  if (e.hp <= 0 && estado.campo.inimigos.includes(e)) derrotarInimigo(estado, e, ev);
}

function aceleracao(t) {
  let x = 1;
  for (const b of t.buffs ?? []) x = Math.max(x, HABILIDADES[b.hab]?.aceleraRecarga ?? 1);
  return x;
}

function recarregar(t, dt) {
  dt *= aceleracao(t);
  for (const habId of t.habilidades) {
    if (HABILIDADES[habId]?.tipo === 'passiva') continue;
    t.recargas[habId] = Math.max(0, (t.recargas[habId] ?? 0) - dt);
  }
}

const TRAVA_ULT = 1;

function usarHabilidades(estado, id, stats, ev) {
  const t = estado.tripulantes[id];
  if (t.silencio > 0) return;
  const s = stats[id];
  const animados = GOLPES[outfitAtual(estado, id)]?.golpes;
  const p = estado.campo.party[id];
  const usada = p.usada ?? {};
  const fila = animados
    ? [...t.habilidades].sort((a, b) => (usada[a] ?? -1) - (usada[b] ?? -1))
    : t.habilidades;
  for (const habId of fila) {
    const hab = HABILIDADES[habId];
    if (!hab || hab.tipo === 'passiva' || hab.soPassiva || t.recargas[habId] > 0) continue;
    if (estado.forcar === habId) {
      t.buffs = t.buffs.filter((b) =>
        b.hab !== hab.semCom &&
        !HABILIDADES[b.hab]?.bloqueia?.includes(habId) &&
        !(HABILIDADES[b.hab]?.transforma && b.hab !== habId && b.hab !== hab.requer)
      );
      if (hab.requer && !t.buffs.some((b) => b.hab === hab.requer)) {
        const durReq = HABILIDADES[hab.requer]?.duracao ?? 20;
        const aposReq = HABILIDADES[hab.requer]?.transformaApos ?? 0;
        t.buffs.push({ hab: hab.requer, atk: HABILIDADES[hab.requer]?.atk ?? 0, resta: durReq, total: durReq + aposReq });
      }
    }
    if (hab.requer && !t.buffs.some((b) => b.hab === hab.requer)) continue;
    if (hab.requerApos && estado.forcar !== habId) {
      const bReq = t.buffs.find((b) => b.hab === hab.requer);
      const durTotal = bReq ? (bReq.total ?? HABILIDADES[hab.requer]?.duracao ?? 20) : 0;
      if (!bReq || durTotal - bReq.resta < hab.requerApos) continue;
    }
    if (t.buffs.some((b) => HABILIDADES[b.hab]?.bloqueia?.includes(habId))) continue;
    if (hab.semCom && t.buffs.some((b) => b.hab === hab.semCom)) continue;
    if (t.firme > 0 && (hab.dash || hab.gancho)) continue;
    if (!liberada(hab, t.nivel)) continue;
    const h = s.mods.hab[habId];
    const energia = t.energia ?? ENERGIA_INICIAL;
    const custo = hab.ultimate ? custoUltimate(h) : 0;
    if (custo && energia < custo - 1e-9 && estado.forcar !== habId) continue;
    const g = hab.semPose ? null : animados?.[habId.split('.')[1]];
    if (g ? conjurar(estado, id, hab, h, g, stats, ev) : lancar(estado, id, hab, h, stats, ev)) {
      t.recargas[habId] = hab.ultimate ? TRAVA_ULT : hab.recarga * h.recargaMult * REGRAS.recargaGlobal;
      if (hab.cargas > 1) {
        const usadas = ((t.cargasUsadas ??= {})[habId] ?? 0) + 1;
        if (usadas < hab.cargas) t.recargas[habId] = hab.entreCargas ?? 0.8;
        t.cargasUsadas[habId] = usadas < hab.cargas ? usadas : 0;
      }
      mudarEnergia(t, custo ? -Math.min(custo, energia) : GANHO.skill);
      if (g && p.acao) p.acao.energia = (t.energia ?? ENERGIA_INICIAL) - energia;
      if (animados) p.usada = { ...usada, [habId]: estado.tempo };
      if (hab.companheira) {
        const b = estado.campo.bichos?.find((x) => x.de === id && x.comp);
        if (b) { b.acao = { golpe: hab.companheira.golpe, t: 0, dur: hab.companheira.dur, ciclo: hab.companheira.ciclo, impacto: 0, feito: true }; b.dir = 2; }
      }
      if (hab.protege) {
        t.buffs = t.buffs.filter((b) => b.hab !== habId);
        t.buffs.push({ hab: habId, atk: 0, vel: 0, reducao: 0, resta: hab.protege, total: hab.protege });
      }
      if (hab.requer) {
        const b = t.buffs.find((x) => x.hab === hab.requer);
        const lista = HABILIDADES[hab.requer]?.acabaCom;
        if (b && lista?.includes(habId)) {
          b.usadas = [...new Set([...(b.usadas ?? []), habId])];
          if (lista.every((x) => b.usadas.includes(x))) b.resta = Math.min(b.resta, 1.2);
        }
      }
      if (hab.pose && !p.acao) {
        const alvo = estado.campo.inimigos.find((e) => e.uid === estado.campo.alvo);
        const [ax, ay] = alvo ? [alvo.x, alvo.y] : [p.x, p.y];
        if (!hab.atravessa && !hab.olhando && !hab.dash) p.dir = direcao(ax - p.x, ay - p.y, p.dir);
        const [e0, ...resto] = hab.pose;
        p.acao = { golpe: e0.golpe, t: 0, dur: e0.dur, ciclo: e0.ciclo, impacto: 0, feito: true, x: ax, y: ay, depois: resto };
      }
      if (!g && hab.trava && !p.acao) p.acao = { golpe: habId.split('.')[1], t: 0, dur: hab.trava, impacto: 0, feito: true, x: p.x, y: p.y };
      if (hab.firme) t.firme = hab.firme;
      if (hab.passaPor && !g && !t.dashPendente) {
        const alvoP = estado.campo.inimigos.find((e) => e.uid === estado.campo.alvo);
        const z = alvoP && zonaDaArea(estado, id, hab, alvoP);
        if (z?.dir !== undefined) t.dashPendente = { dir: z.dir, n: hab.passaPor.n, resta: hab.passaPor.apos, fura: hab.passaPor.fura };
      }
      const espera = hab.impacto ?? hab.trava ?? 0;
      if (hab.depois?.silencio) t.silencio = espera + hab.depois.silencio;
      if (hab.depois?.encolhe) t.encolhido = { espera, resta: hab.depois.silencio ?? 4, escala: hab.depois.encolhe };
      return;
    }
  }
}

function danoHabilidade(estado, s, mult) {
  const crit = s.crit > 0 && aleatorio(estado) < s.crit;
  return { dano: Math.max(1, Math.round(s.atk * mult * (crit ? s.critMult : 1))), crit };
}

function campoDe(c, id) {
  return c.campos?.find((f) => f.de === id) ?? null;
}

function noCampo(x, y, cx, cy, raio) {
  return (x - cx) ** 2 + (y - cy) ** 2 <= raio ** 2;
}

function multAlvo(estado, id, hab, e) {
  const f = campoDe(estado.campo, id);
  let m = f && noCampo(e.x, e.y, f.x, f.y, f.raio) ? f.dano : 1;
  if (hab.executa) m *= 2 - Math.max(0, e.hp) / e.hpMax;
  return m;
}

function zonaDaArea(estado, id, hab, alvo) {
  const c = estado.campo;
  const p = c.party[id];
  if (hab.centro === 'si') return { x: p.x, y: p.y };
  if (hab.centro === 'bicho') {
    const b = c.bichos?.find((x) => x.de === id);
    if (!b || b.resta > (hab.bichoAcaba ?? 1.5)) return null;
    return { x: b.x, y: b.y, bicho: b.uid };
  }
  if (hab.centro === 'campo') {
    const f = campoDe(c, id);
    return f ? { x: f.x, y: f.y, raioCampo: f.raio } : null;
  }
  if (hab.centro === 'zeusCluster') {
    const b = c.bichos?.find((x) => x.de === id && HABILIDADES[x.hab]?.invoca?.zeus);
    if (!b || (b.resta > 5.0 && estado.forcar !== hab.id)) return null;
    const candidatos = c.inimigos.filter((e) => !(e.sumido > 0) && cheb(p.x, p.y, e.x, e.y) <= (hab.alcance ?? 7));
    const pool = candidatos.length ? candidatos : c.inimigos.filter((e) => !(e.sumido > 0));
    if (!pool.length) return null;
    const r = hab.raio ?? 3;
    let melhor = null;
    for (const e of pool) {
      const viz = pool.filter((o) => cheb(o.x, o.y, e.x, e.y) <= r).length;
      const dist = cheb(b.x, b.y, e.x, e.y);
      if (!melhor || viz > melhor.viz || (viz === melhor.viz && dist < melhor.dist)) {
        melhor = { e, viz, dist };
      }
    }
    return melhor ? { x: melhor.e.x, y: melhor.e.y, alvo: melhor.e.uid, zeusUid: b.uid } : null;
  }
  if (!alvo || cheb(p.x, p.y, alvo.x, alvo.y) > hab.alcance || condenado(c, alvo, p)) return null;
  if (hab.forma !== 'linha' && hab.forma !== 'cone') return { x: alvo.x, y: alvo.y, alvo: alvo.uid };
  const dx = alvo.x - p.x, dy = alvo.y - p.y;
  let dir = direcao(dx, dy, p.dir);
  if (hab.olhando) {
    const z = { ox: p.x, oy: p.y, alvo: -1 };
    const conta = (d) => alvosDaArea(estado, id, hab, { raio: 0 }, { ...z, dir: d }).length;
    let d = p.dir ?? dir;
    if (!conta(d)) {
      const h = dx > 0 ? 1 : 3, v = dy > 0 ? 2 : 0;
      d = !dx ? v : !dy ? h : conta(h) >= conta(v) ? h : v;
    }
    p.dir = d;
    return { x: alvo.x, y: alvo.y, ox: p.x, oy: p.y, dir: d, alvo: alvo.uid };
  }
  if (hab.soNaFaixa) {
    const z = { ox: p.x, oy: p.y, alvo: alvo.uid };
    const conta = (d) => alvosDaArea(estado, id, hab, { raio: 0 }, { ...z, dir: d }).length;
    let melhor = conta(dir);
    for (const d of [0, 1, 2, 3]) {
      const n = conta(d);
      if (n > melhor) { melhor = n; dir = d; }
    }
    return { x: alvo.x, y: alvo.y, ox: p.x, oy: p.y, dir, alvo: alvo.uid };
  }
  if (dx && Math.abs(dx) === Math.abs(dy)) {
    const z = { ox: p.x, oy: p.y, alvo: alvo.uid };
    const conta = (d) => alvosDaArea(estado, id, hab, { raio: 0 }, { ...z, dir: d }).length;
    const h = dx > 0 ? 1 : 3, v = dy > 0 ? 2 : 0;
    dir = conta(h) >= conta(v) ? h : v;
  }
  return { x: alvo.x, y: alvo.y, ox: p.x, oy: p.y, dir, alvo: alvo.uid };
}

function raioArea(estado, id, hab, h) {
  const r = hab.reforco && estado.tripulantes[id].buffs.some((b) => b.hab === hab.reforco.buff) ? hab.reforco.raio ?? 0 : 0;
  return hab.raio + h.raio + r;
}

function alvosDaArea(estado, id, hab, h, z) {
  const c = estado.campo;
  if (hab.forma === 'linha' && z.dir !== undefined) {
    const n = hab.comprimento + h.raio;
    const largura = hab.largura ?? 0;
    const [vx, vy] = VIZINHOS[z.dir];
    return c.inimigos.filter((e) => {
      if (e.uid === z.alvo && !hab.soNaFaixa) return cheb(e.x, e.y, z.ox, z.oy) <= n;
      const frente = (e.x - z.ox) * vx + (e.y - z.oy) * vy;
      const lado = (e.x - z.ox) * vy - (e.y - z.oy) * vx;
      return Math.abs(lado) <= largura && frente >= 1 && frente <= n;
    });
  }
  if (hab.forma === 'cone' && z.dir !== undefined) {
    const n = hab.comprimento + h.raio;
    const [vx, vy] = VIZINHOS[z.dir];
    return c.inimigos.filter((e) => {
      if (e.uid === z.alvo) return true;
      const frente = (e.x - z.ox) * vx + (e.y - z.oy) * vy;
      const lado = (e.x - z.ox) * vy - (e.y - z.oy) * vx;
      return frente >= 1 && frente <= n && Math.abs(lado) <= Math.min(hab.largura ?? 2, Math.ceil(frente / 2));
    });
  }
  if (z.uids) return c.inimigos.filter((e) => z.uids.includes(e.uid));
  if (z.raioCampo) return c.inimigos.filter((e) => noCampo(e.x, e.y, z.x, z.y, z.raioCampo));
  if (z.anel !== undefined) return c.inimigos.filter((e) => cheb(e.x, e.y, z.x, z.y) === z.anel);
  const raio = raioArea(estado, id, hab, h);
  return c.inimigos.filter((e) => cheb(e.x, e.y, z.x, z.y) <= raio);
}

function puxar(estado, e, ox, oy, n) {
  const mapa = mapaDaZona(estado.zonaAtual);
  let [nx, ny] = [e.x, e.y];
  for (let k = 0; k < n; k++) {
    if (cheb(nx, ny, ox, oy) <= 1) break;
    const dx = -Math.sign(nx - ox), dy = -Math.sign(ny - oy);
    const livre = (tx, ty) => {
      const i = ty * mapa.w + tx;
      return !mapa.bloq[i] && !ocupado[i] && cheb(tx, ty, ox, oy) < cheb(nx, ny, ox, oy);
    };
    if (livre(nx + dx, ny + dy)) [nx, ny] = [nx + dx, ny + dy];
    else if (dx && livre(nx + dx, ny)) [nx, ny] = [nx + dx, ny];
    else if (dy && livre(nx, ny + dy)) [nx, ny] = [nx, ny + dy];
    else break;
  }
  if (nx === e.x && ny === e.y) return;
  const dir = e.dir;
  moverPara(e, nx, ny, 0.1 * Math.max(Math.abs(nx - e.x), Math.abs(ny - e.y)), mapa);
  e.dir = dir;
}

function direcaoDoRoll(estado, id, n) {
  const c = estado.campo;
  const p = c.party[id];
  const mapa = mapaDaZona(estado.zonaAtual);
  const perto = c.inimigos.filter((e) => cheb(e.x, e.y, p.x, p.y) <= 1);
  if (!perto.length) return null;
  const e = perto[0];
  const dx = Math.sign(p.x - e.x), dy = Math.sign(p.y - e.y);
  const dirDe = (vx, vy) => VIZINHOS.findIndex(([a, b]) => a === vx && b === vy);
  const longe = [];
  if (dx) longe.push(dirDe(dx, 0));
  if (dy) longe.push(dirDe(0, dy));
  const lados = new Set();
  for (const d of longe) { lados.add((d + 1) % 4); lados.add((d + 3) % 4); }
  const livre = (d) => {
    const [vx, vy] = VIZINHOS[d];
    const x = p.x + vx, y = p.y + vy;
    if (x < 1 || y < 1 || x >= mapa.w - 1 || y >= mapa.h - 1 || mapa.bloq[y * mapa.w + x]) return false;
    for (let k = 1; k <= n; k++) if (c.inimigos.some((m) => m.x === p.x + vx * k && m.y === p.y + vy * k)) return false;
    return !ocupado[y * mapa.w + x];
  };
  const ok = longe.filter(livre);
  if (ok.length) return ok[Math.floor(aleatorio(estado) * ok.length)];
  const lado = [...lados].filter((d) => !longe.includes(d) && livre(d));
  return lado.length ? lado[Math.floor(aleatorio(estado) * lado.length)] : null;
}

function atravessar(estado, id, dir, n, dur) {
  const p = estado.campo.party[id];
  const mapa = mapaDaZona(estado.zonaAtual);
  const [vx, vy] = VIZINHOS[dir];
  let pouso = null;
  for (let k = 1; k <= n; k++) {
    const [x, y] = [p.x + vx * k, p.y + vy * k];
    const i = y * mapa.w + x;
    if (x < 1 || y < 1 || x >= mapa.w - 1 || y >= mapa.h - 1 || mapa.bloq[i]) break;
    if (!ocupado[i]) pouso = [x, y];
  }
  if (!pouso) return;
  moverPara(p, pouso[0], pouso[1], dur, mapa);
  p.dir = dir;
}

function investir(estado, id, hab, dir) {
  const c = estado.campo;
  const p = c.party[id];
  const inv = hab.investida;
  const [vx, vy] = VIZINHOS[dir];
  const largura = hab.largura ?? 0;
  const presos = c.inimigos.filter((e) => {
    const frente = (e.x - p.x) * vx + (e.y - p.y) * vy;
    const lado = (e.x - p.x) * vy - (e.y - p.y) * vx;
    return frente >= 1 && frente <= (hab.comprimento ?? 2) && Math.abs(lado) <= largura;
  });
  const total = inv.tiles * inv.cada;
  for (const e of presos) { e.atordoado = Math.max(e.atordoado ?? 0, total + 0.1); e.dir = (dir + 2) % 4; }
  (c.investidas ??= []).push({ resta: 0, restantes: inv.tiles, de: id, dir, uids: presos.map((e) => e.uid), hab: hab.id });
  return presos.map((e) => e.uid);
}

function passoInvestida(estado, x, ev) {
  const c = estado.campo;
  const p = c.party[x.de];
  const inv = HABILIDADES[x.hab].investida;
  const mapa = mapaDaZona(estado.zonaAtual);
  const [vx, vy] = VIZINHOS[x.dir];
  const presos = c.inimigos.filter((e) => x.uids.includes(e.uid));
  const grupo = [p, ...presos];
  const livre = (q) => {
    const [nx, ny] = [q.x + vx, q.y + vy];
    const i = ny * mapa.w + nx;
    if (nx < 1 || ny < 1 || nx >= mapa.w - 1 || ny >= mapa.h - 1 || mapa.bloq[i]) return false;
    return !ocupado[i] || grupo.some((r) => r !== q && r.x === nx && r.y === ny);
  };
  const bateram = presos.filter((e) => !livre(e));
  if (!p || bateram.length || !livre(p)) {
    x.restantes = 0;
    const alvos = bateram.length ? bateram : presos;
    for (const e of alvos) e.atordoado = Math.max(e.atordoado ?? 0, inv.atordoa ?? 1.5);
    if (alvos.length) ev.push({ tipo: 'knockup', uids: alvos.map((e) => e.uid), dur: inv.knockup ?? 0.5 });
    return;
  }
  for (const q of grupo.sort((a, b) => ((b.x - a.x) * vx + (b.y - a.y) * vy))) {
    moverPara(q, q.x + vx, q.y + vy, inv.cada, mapa);
    q.dir = q === p ? x.dir : (x.dir + 2) % 4;
  }
  x.restantes--;
}

function empurrar(estado, e, ox, oy, n) {
  const mapa = mapaDaZona(estado.zonaAtual);
  const dx = Math.sign(e.x - ox);
  const dy = Math.sign(e.y - oy);
  if (!dx && !dy) return;
  let [nx, ny] = [e.x, e.y];
  for (let k = 0; k < n; k++) {
    const [px, py] = [nx + dx, ny + dy];
    const i = py * mapa.w + px;
    if (px < 1 || py < 1 || px >= mapa.w - 1 || py >= mapa.h - 1 || mapa.bloq[i] || ocupado[i]) break;
    [nx, ny] = [px, py];
  }
  if (nx === e.x && ny === e.y) return;
  const dir = e.dir;
  moverPara(e, nx, ny, 0.12 * Math.max(Math.abs(nx - e.x), Math.abs(ny - e.y)), mapa);
  e.dir = dir;
}

function variante(estado, id, hab) {
  const v = hab.variante;
  return v && estado.tripulantes[id].buffs.some((b) => b.hab === v.buff) ? v : null;
}

function golpeEm(estado, id, hab, h, s, alvo, base, ev) {
  const v = variante(estado, id, hab);
  if (v) base = { ...base, variante: true };
  const { dano, crit } = danoHabilidade(estado, s, hab.mult * (v?.mult ?? 1) * h.potencia * multAlvo(estado, id, hab, alvo));
  const atordoa = hab.atordoa ? hab.atordoa + h.atordoa : 0;
  ev.push({ ...base, x: alvo.x, y: alvo.y, alvos: [{ uid: alvo.uid, x: alvo.x, y: alvo.y, dano, crit }] });
  ferir(estado, id, alvo, dano, atordoa, s, ev);
  lentificar(estado, hab, alvo);
  prender(estado, hab, alvo);
  imbuir(estado, id, hab, alvo, s);
  if (hab.empurra && estado.campo.inimigos.includes(alvo)) empurrar(estado, alvo, base.ox, base.oy, hab.empurra);
  if (hab.provoca) provocar(estado, id, hab.provoca, hab.provocaDur ?? 3);
  return true;
}

function provocar(estado, id, raio, dur) {
  const p = estado.campo.party[id];
  if (!p) return;
  for (const e of estado.campo.inimigos) {
    if (cheb(e.x, e.y, p.x, p.y) > raio) continue;
    e.aggro = true;
    e.alvo = id;
    e.provocado = { id, resta: dur };
  }
}

function prender(estado, hab, e) {
  if (!hab.prende || !estado.campo.inimigos.includes(e)) return;
  e.preso = { hab: hab.id, resta: hab.prende.duracao };
  e.atordoado = Math.max(e.atordoado ?? 0, hab.prende.duracao);
}

function controlar(estado, hab, e) {
  if (!hab.controla || !estado.campo.inimigos.includes(e)) return;
  if (e.chefe) e.atordoado = Math.max(e.atordoado ?? 0, hab.controla.chefe ?? 3);
  else e.controlado = { hab: hab.id, resta: hab.controla.duracao };
}

function agirControlado(estado, e, tipo, mapa, dt, ev) {
  const c = estado.campo;
  let alvo = null;
  let melhor = Infinity;
  for (const o of c.inimigos) {
    if (o === e || o.sumido > 0) continue;
    const d = cheb(o.x, o.y, e.x, e.y);
    if (d < melhor) { melhor = d; alvo = o; }
  }
  if (!alvo || melhor > 8) return;
  const alcance = tipo.alcance ?? 1;
  if (melhor <= alcance) {
    if (!e.mov) e.dir = direcao(alvo.x - e.x, alvo.y - e.y, e.dir);
    e.timer += dt;
    if (e.timer >= e.intervalo) {
      e.timer -= e.intervalo;
      const dano = Math.max(1, Math.round(e.atk));
      if (!protegido(alvo)) { alvo.hp -= dano; estado.campo.ultimoDano = estado.tempo; }
      ev.push({ tipo: 'controladoGolpe', x: alvo.x, y: alvo.y, ox: e.x, oy: e.y, dano });
      if (alvo.hp <= 0 && c.inimigos.includes(alvo)) derrotarInimigo(estado, alvo, ev);
    }
  } else if (!e.mov && !tipo.fixo) {
    andarAte(e, mapa, (x, y) => cheb(x, y, alvo.x, alvo.y) <= alcance, tipo.passo);
  }
}

function imbuir(estado, id, hab, e, s) {
  if (!estado.campo.inimigos.includes(e)) return;
  for (const bf of estado.tripulantes[id]?.buffs ?? []) {
    const hb = HABILIDADES[bf.hab];
    const k = hb?.imbui;
    if (k && hb[k] && !hab[k]) e[k] = { hab: hb.id, de: id, dano: Math.max(1, Math.round(s.atk * hb[k].mult)), resta: hb[k].duracao, tique: 1 };
  }
}

function envenenar(estado, id, hab, e, s) {
  if (!estado.campo.inimigos.includes(e)) return;
  imbuir(estado, id, hab, e, s);
  for (const k of DOTS) {
    if (hab[k]) e[k] = { hab: hab.id, de: id, dano: Math.max(1, Math.round(s.atk * hab[k].mult)), resta: hab[k].duracao, tique: 1 };
  }
}

function envenenados(estado, stats, dt, ev) {
  const c = estado.campo;
  for (const e of [...c.inimigos]) {
    for (const k of DOTS) {
      const v = e[k];
      if (!v || !c.inimigos.includes(e)) continue;
      v.resta -= dt;
      if ((v.tique -= dt) <= 0) {
        v.tique += 1;
        ev.push({ tipo: 'veneno', dot: k, hab: v.hab, uid: e.uid, x: e.x, y: e.y, dano: v.dano });
        ferir(estado, v.de, e, v.dano, 0, stats[v.de] ?? { mods: {} }, ev);
      }
      if (v.resta <= 0) e[k] = null;
    }
  }
}

function lentificar(estado, hab, e) {
  if (hab.lento && estado.campo.inimigos.includes(e)) e.lento = Math.max(e.lento ?? 0, hab.lento);
}

function pousarGancho(estado, id, ev) {
  const c = estado.campo;
  const p = c.party[id];
  const t = estado.tripulantes[id];
  const mapa = mapaDaZona(estado.zonaAtual);
  const n = t.ganchoTiles ?? 4;
  let melhor = null;
  for (let dy = -n; dy <= n; dy++) for (let dx = -n; dx <= n; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) < n - 1) continue;
    const x = p.x + dx, y = p.y + dy, i = y * mapa.w + x;
    if (x < 1 || y < 1 || x >= mapa.w - 1 || y >= mapa.h - 1 || mapa.bloq[i] || ocupado[i]) continue;
    const longe = Math.min(99, ...c.inimigos.map((e) => cheb(e.x, e.y, x, y)));
    if (!melhor || longe > melhor.longe) melhor = { x, y, longe };
  }
  if (melhor) moverPara(p, melhor.x, melhor.y, 0.01, mapa);
  ev.push({ tipo: 'ganchoDesce', de: id, x: p.x, y: p.y });
}

function agendarRicochete(estado, id, hab, de, ja, ev) {
  const r = hab.ricocheteia;
  if (ja.length >= r.n) return;
  const c = estado.campo;
  const prox = c.inimigos.filter((e) => !ja.includes(e.uid) && cheb(e.x, e.y, de.x, de.y) <= r.raio)
    .sort((a, b) => cheb(a.x, a.y, de.x, de.y) - cheb(b.x, b.y, de.x, de.y))[0];
  if (!prox) return;
  ev.push({ tipo: 'projetil', missil: r.missil, ox: de.x, oy: de.y, x: prox.x, y: prox.y, dur: r.cada });
  (c.impactos ??= []).push({ resta: r.cada, de: id, hab: hab.id, x: prox.x, y: prox.y, alvo: prox.uid, ricochete: [...ja, prox.uid] });
}

function multiAlvos(estado, id, hab, h, s, base, ev) {
  const c = estado.campo;
  const p = c.party[id];
  const pool = c.inimigos.filter((e) => cheb(p.x, p.y, e.x, e.y) <= hab.alcance && !condenado(c, e, p));
  if (!pool.length) return false;
  const sep = 2 * (hab.raio ?? 0) + 1;
  const escolhidos = [];
  while (escolhidos.length < hab.multiAlvo && pool.length) {
    const longe = pool.filter((e) => escolhidos.every((o) => cheb(e.x, e.y, o.x, o.y) >= sep));
    const de = longe.length ? longe : escolhidos.length ? [] : pool;
    if (!de.length) break;
    const e = de[Math.floor(aleatorio(estado) * de.length)];
    escolhidos.push(e);
    pool.splice(pool.indexOf(e), 1);
  }
  const ja = new Set();
  let algum = false;
  for (const e of escolhidos) {
    const z = { x: e.x, y: e.y, alvo: e.uid, so: (x) => !ja.has(x.uid) };
    const antes = ev.length;
    if (areaEm(estado, id, hab, h, s, z, base, ev)) algum = true;
    for (const x of ev.slice(antes)) for (const a of x.alvos ?? []) ja.add(a.uid);
  }
  return algum;
}

function areaEm(estado, id, hab, h, s, zona, base, ev) {
  const { so, ...z } = zona;
  const atingidos = alvosDaArea(estado, id, hab, h, z).filter((e) => !so || so(e));
  if (!atingidos.length) return false;
  const v = variante(estado, id, hab);
  if (v) base = { ...base, variante: true };
  const atordoa = hab.atordoa ? hab.atordoa + h.atordoa : 0;
  const golpes = atingidos.map((e) => ({ e, ...danoHabilidade(estado, s, hab.mult * (v?.mult ?? 1) * h.potencia * multAlvo(estado, id, hab, e)) }));
  ev.push({
    ...base, ...z, raio: z.raioCampo ?? (hab.forma === 'linha' || hab.forma === 'cone' ? undefined : raioArea(estado, id, hab, h)),
    alvos: golpes.map(({ e, dano, crit }) => ({ uid: e.uid, x: e.x, y: e.y, dano, crit })),
  });
  if (hab.rouboVida) {
    const t = estado.tripulantes[id];
    const total = golpes.reduce((a, g) => a + g.dano, 0);
    const cura = Math.round(total * hab.rouboVida);
    if (cura > 0 && t.ko <= 0) {
      t.hp = Math.min(s.hpMax, t.hp + cura);
      const p = estado.campo.party[id];
      if (p) ev.push({ tipo: 'cura', alvo: id, valor: cura, x: p.x, y: p.y });
    }
  }
  for (const g of golpes) {
    ferir(estado, id, g.e, g.dano, atordoa, s, ev);
    if (hab.viraBebe && estado.campo.inimigos.includes(g.e)) {
      g.e.bebe = { outfit: hab.viraBebe.outfit, resta: hab.viraBebe.duracao };
      g.e.atordoado = Math.max(g.e.atordoado ?? 0, hab.viraBebe.duracao);
    }
    lentificar(estado, hab, g.e);
    if (hab.confunde && estado.campo.inimigos.includes(g.e)) g.e.confuso = { hab: hab.id, resta: hab.confunde };
    if (hab.fraqueza && estado.campo.inimigos.includes(g.e)) g.e.fraco = { hab: hab.id, resta: hab.fraqueza.duracao, atk: hab.fraqueza.atk, vel: hab.fraqueza.vel ?? 0 };
    prender(estado, hab, g.e);
    controlar(estado, hab, g.e);
    envenenar(estado, id, hab, g.e, s);
    if (hab.empurra && estado.campo.inimigos.includes(g.e)) empurrar(estado, g.e, base.ox, base.oy, hab.empurra);
    if (hab.puxa && estado.campo.inimigos.includes(g.e)) {
      const [px, py] = hab.puxaCentro ? [z.x, z.y] : [base.ox, base.oy];
      if (hab.puxaComMissil) {
        const voo = (60 * Math.max(Math.abs(g.e.x - px), Math.abs(g.e.y - py)) + 80) / 1000;
        (estado.campo.puxoes ??= []).push({ resta: voo, uid: g.e.uid, ox: px, oy: py, n: hab.puxa });
      } else puxar(estado, g.e, px, py, hab.puxa);
    }
  }
  if (hab.geraBolasPretas) gerarBolasTrap(estado, id, hab.geraBolasPretas, ev);
  if (hab.detonaBolasPretas) detonarBolasPretas(estado, id, hab, h, s, ev);
  if (z.zeusUid) {
    for (const b of estado.campo.bichos ?? []) if (b.uid === z.zeusUid) b.resta = Math.min(b.resta, 0.05);
  }
  if (hab.provoca) provocar(estado, id, hab.provoca, hab.provocaDur ?? 3);
  copiarNaIsca(estado, id, hab, h, s, z, base, ev);
  return true;
}

function copiarNaIsca(estado, id, hab, h, s, z, base, ev) {
  if (base.copia || hab.teleporta) return;
  const c = estado.campo;
  const i = c.iscas?.find((x) => x.de === id);
  const k = i && HABILIDADES[i.hab]?.isca?.copia;
  if (!k || (i.idade ?? 0) < (HABILIDADES[i.hab].isca.surge ?? 0)) return;
  let zc = z;
  if (hab.centro === 'si') zc = { ...z, x: i.x, y: i.y };
  else if (z.dir !== undefined) zc = { ...z, ox: i.x, oy: i.y, dir: direcao(z.x - i.x, z.y - i.y, i.dir) };
  const fraca = { ...hab, mult: hab.mult * k, rouboVida: 0, provoca: 0, geraBolasPretas: 0, detonaBolasPretas: false };
  areaEm(estado, id, fraca, h, s, zc, { ...base, ox: i.x, oy: i.y, copia: true }, ev);
}

function soltarArea(estado, id, hab, h, s, z, base, ev) {
  if (!areaEm(estado, id, hab, h, s, z, base, ev)) return false;
  if (hab.invoca) invocarBicho(estado, id, hab, hab.invoca.duracao ?? 10, ev, z);
  for (let k = 1; k < (hab.golpes ?? 1); k++) {
    (estado.campo.impactos ??= []).push({ resta: k * hab.cadaGolpe, de: id, hab: hab.id, ...z });
  }
  return true;
}

function teleportar(estado, dt) {
  const c = estado.campo;
  if (!c.teleportes?.length) return;
  for (const x of c.teleportes) x.resta -= dt;
  const prontos = c.teleportes.filter((x) => x.resta <= 0);
  c.teleportes = c.teleportes.filter((x) => x.resta > 0);
  const mapa = mapaDaZona(estado.zonaAtual);
  for (const { de, alvo: uid, atras, desliza } of prontos) {
    const p = c.party[de];
    const e = c.inimigos.find((i) => i.uid === uid);
    if (!p || !e) continue;
    let melhor = null;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const [x, y] = [e.x + dx, e.y + dy];
        const i = y * mapa.w + x;
        if ((!dx && !dy) || x < 1 || y < 1 || x >= mapa.w - 1 || y >= mapa.h - 1 || mapa.bloq[i] || ocupado[i]) continue;
        const d = (atras ? -cheb(x, y, p.x, p.y) : cheb(x, y, p.x, p.y)) + (dx && dy ? 0.5 : 0);
        if (!melhor || d < melhor.d) melhor = { x, y, d };
      }
    }
    if (!melhor) continue;
    if (desliza) {
      moverPara(p, melhor.x, melhor.y, desliza, mapa);
      p.dir = direcao(e.x - p.x, e.y - p.y, p.dir);
      if (p.acao) { p.acao.x = e.x; p.acao.y = e.y; }
      continue;
    }
    ocupado[p.y * mapa.w + p.x] = 0;
    ocupado[melhor.y * mapa.w + melhor.x] = 1;
    p.x = melhor.x;
    p.y = melhor.y;
    p.mov = null;
    p.dir = direcao(e.x - p.x, e.y - p.y, p.dir);
    if (p.acao) { p.acao.x = e.x; p.acao.y = e.y; }
  }
}

function atualizarImpactos(estado, stats, dt, ev) {
  teleportar(estado, dt);
  const c = estado.campo;
  if (c.curasPend?.length) {
    for (const x of c.curasPend) x.resta -= dt;
    for (const x of c.curasPend.filter((y) => y.resta <= 0)) {
      const hab = HABILIDADES[x.hab];
      const s = stats[x.de];
      const p = c.party[x.de];
      const h = s?.mods.hab[x.hab];
      if (!hab || !h || !p || estado.tripulantes[x.de].ko > 0) continue;
      const curas = estado.party.filter((o) => estado.tripulantes[o].ko <= 0 && stats[o]).map((o) => {
        const valor = Math.round(stats[o].hpMax * hab.pct * h.potencia * multCuraBonney(s));
        estado.tripulantes[o].hp = Math.min(stats[o].hpMax, estado.tripulantes[o].hp + valor);
        return { id: o, valor };
      });
      ev.push({ tipo: 'habilidade', de: x.de, hab: x.hab, ox: p.x, oy: p.y, x: p.x, y: p.y, curas, impacto: true });
    }
    c.curasPend = c.curasPend.filter((y) => y.resta > 0);
  }
  if (c.investidas?.length) {
    for (const x of c.investidas) {
      x.resta -= dt;
      if (x.resta <= 0 && x.restantes > 0) {
        passoInvestida(estado, x, ev);
        x.resta += HABILIDADES[x.hab].investida.cada;
      }
    }
    c.investidas = c.investidas.filter((y) => y.restantes > 0);
  }
  if (c.tiros?.length) {
    for (const x of c.tiros) x.resta -= dt;
    for (const tiro of c.tiros.filter((y) => y.resta <= 0)) {
      const bruta = HABILIDADES[tiro.hab];
      const s = stats[tiro.de];
      const h = s?.mods.hab[tiro.hab];
      if (!bruta || !h || !c.party[tiro.de]) continue;
      const cm = bruta.chuvaMisseis;
      ev.push({ tipo: 'projetil', missil: cm.missil, ox: tiro.ox, oy: tiro.oy, x: tiro.x, y: tiro.y, dur: cm.voo ?? 0.1 });
      const n = Math.max(Math.abs(tiro.x - tiro.ox), Math.abs(tiro.y - tiro.oy));
      const um = { ...bruta, tipo: 'area', centro: 'alvo', raio: 0, mult: cm.mult, golpes: 1, atordoa: 0, efeitoAlvo: null };
      const base = { tipo: 'habilidade', de: tiro.de, hab: tiro.hab, ox: tiro.ox, oy: tiro.oy, impacto: true, tiro: true };
      for (let k = 1; k <= n; k++) {
        const tx = tiro.ox + Math.round(((tiro.x - tiro.ox) * k) / n), ty = tiro.oy + Math.round(((tiro.y - tiro.oy) * k) / n);
        areaEm(estado, tiro.de, um, h, s, { x: tx, y: ty }, base, ev);
      }
    }
    c.tiros = c.tiros.filter((y) => y.resta > 0);
  }
  if (c.puxoes?.length) {
    for (const x of c.puxoes) x.resta -= dt;
    for (const x of c.puxoes.filter((y) => y.resta <= 0)) {
      const e = c.inimigos.find((i) => i.uid === x.uid);
      if (e) puxar(estado, e, x.ox, x.oy, x.n);
    }
    c.puxoes = c.puxoes.filter((y) => y.resta > 0);
  }
  if (!c.impactos?.length) return;
  for (const x of c.impactos) x.resta -= dt;
  const prontos = c.impactos.filter((x) => x.resta <= 0);
  c.impactos = c.impactos.filter((x) => x.resta > 0);
  for (const { de, hab: habId, resta, ricochete, ...z } of prontos) {
    const s = stats[de];
    const bruta = HABILIDADES[habId];
    const hab = bruta?.pulso ? { ...bruta, ...bruta.pulso, tipo: 'area', centro: 'si' } : bruta;
    const h = s?.mods.hab[habId];
    if (!h || !hab) continue;
    if (hab.centro === 'si' && c.party[de]) { z.x = c.party[de].x; z.y = c.party[de].y; }
    if (hab.segueAlvo && z.alvo) {
      const e = c.inimigos.find((i) => i.uid === z.alvo);
      if (e) { z.x = e.x; z.y = e.y; }
    }
    const base = { tipo: 'habilidade', de, hab: habId, ox: z.ox ?? z.x, oy: z.oy ?? z.y, impacto: true };
    if (ricochete) {
      const e = c.inimigos.find((i) => i.uid === z.alvo);
      if (e) { z.x = e.x; z.y = e.y; }
      if (e && areaEm(estado, de, hab, h, s, { ...z, so: (i) => i.uid === e.uid }, { ...base, ox: z.x, oy: z.y }, ev)) agendarRicochete(estado, de, hab, { x: e.x, y: e.y }, ricochete, ev);
      continue;
    }
    if (!areaEm(estado, de, hab, h, s, z, base, ev) && bruta.pulso) ev.push({ ...base, x: z.x, y: z.y, alvos: [] });
    if (c.recuo > 0) return;
  }
}

function lancar(estado, id, hab, h, stats, ev) {
  const c = estado.campo;
  const p = c.party[id];
  const s = stats[id];
  const alvo = c.inimigos.find((e) => e.uid === c.alvo);
  const base = { tipo: 'habilidade', de: id, hab: hab.id, ox: p.x, oy: p.y };
  const vivos = estado.party.filter((x) => estado.tripulantes[x].ko <= 0);

  if (hab.tipo === 'golpe') {
    if (!alvo || cheb(p.x, p.y, alvo.x, alvo.y) > hab.alcance || condenado(c, alvo, p)) return false;
    return golpeEm(estado, id, hab, h, s, alvo, base, ev);
  }

  if (hab.tipo === 'area') {
    if (hab.multiAlvo) return multiAlvos(estado, id, hab, h, s, base, ev);
    const z = zonaDaArea(estado, id, hab, alvo);
    if (!z) return false;
    if (hab.impacto) {
      if (hab.chuvaMisseis) {
        const cm = hab.chuvaMisseis;
        const r = hab.raio;
        const borda = [];
        for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (Math.abs(dx) === r || Math.abs(dy) === r) borda.push([dx, dy]);
        for (let k = 0; k < cm.tiros; k++) {
          const [dx, dy] = borda[Math.floor(aleatorio(estado) * borda.length)];
          (c.tiros ??= []).push({ resta: cm.inicio + (cm.dur * k) / cm.tiros, de: id, hab: hab.id, ox: z.x + dx, oy: z.y + dy, x: z.x, y: z.y });
        }
      }
      if (hab.investida && z.dir !== undefined) z.uids = investir(estado, id, hab, z.dir);
      if (hab.teleporta) {
        if (!alvo || cheb(p.x, p.y, alvo.x, alvo.y) > hab.alcance) return false;
        (c.teleportes ??= []).push({ resta: hab.desliza ? 0 : hab.teleporta, de: id, alvo: alvo.uid, atras: hab.atras, desliza: hab.desliza ? hab.teleporta : 0 });
      } else if (!alvosDaArea(estado, id, hab, h, z).length) return false;
      if (Array.isArray(hab.ondas)) {
        for (const o of hab.ondas) (c.impactos ??= []).push({ resta: o.t, de: id, hab: hab.id, ...z, anel: o.raio });
      } else
      for (let k = 0; k < (hab.golpes ?? 1); k++) {
        (c.impactos ??= []).push({ resta: hab.impacto + k * (hab.cadaGolpe ?? 0), de: id, hab: hab.id, ...z });
      }
      ev.push({ ...base, ...z, previa: true });
      if (z.bicho) for (const b of c.bichos ?? []) if (b.uid === z.bicho) b.resta = Math.min(b.resta, 0.05);
      if (z.zeusUid) {
        const b = c.bichos?.find((x) => x.uid === z.zeusUid);
        if (b) {
          if (!b.breeze) ocupado[b.y * mapaDaZona(estado.zonaAtual).w + b.x] = 0;
          b.breeze = true;
          b.outfit = 5356;
          b.acao = null;
          b.mov = { dx: b.x - z.x, dy: b.y - z.y, t: 0, dur: 0.35 };
          b.x = z.x;
          b.y = z.y;
          b.resta = Math.max(b.resta, hab.impacto + 0.1);
        }
      }
      if (hab.some && alvo) {
        alvo.sumido = hab.impacto;
        alvo.atordoado = Math.max(alvo.atordoado ?? 0, hab.impacto);
      }
      if (hab.atravessa && z.dir !== undefined) atravessar(estado, id, z.dir, hab.atravessa, hab.atravessaDur ?? hab.impacto);
      return true;
    }
    return soltarArea(estado, id, hab, h, s, z, base, ev);
  }

  if (hab.tipo === 'cura') {
    const fracao = (x) => estado.tripulantes[x].hp / stats[x].hpMax;
    let alvos;
    if (hab.alvo === 'todos') {
      if (estado.forcar !== hab.id && !vivos.some((x) => fracao(x) < 0.95)) return false;
      alvos = vivos;
    } else {
      const ferido = vivos.reduce((a, b) => (fracao(b) < fracao(a) ? b : a), vivos[0]);
      if (!ferido || (estado.forcar !== hab.id && fracao(ferido) >= 0.7)) return false;
      alvos = [ferido];
    }
    const curas = alvos.map((x) => {
      const tx = estado.tripulantes[x];
      const valor = Math.round(stats[x].hpMax * hab.pct * h.potencia * multCuraBonney(s));
      tx.hp = Math.min(stats[x].hpMax, tx.hp + valor);
      if (hab.limpa) {
        tx.silencio = 0;
        tx.encolhido = null;
        tx.buffs = tx.buffs.filter((b) => !((b.atk ?? 0) < 0 || (b.vel ?? 0) < 0 || (b.reducao ?? 0) < 0));
        const q = c.party[x];
        if (q) { q.atordoado = 0; q.lento = 0; }
      }
      return { id: x, valor };
    });
    ev.push({ ...base, x: p.x, y: p.y, curas });
    for (let k = 1; k < (hab.curaTicks?.vezes ?? 1); k++) (c.curasPend ??= []).push({ resta: k * hab.curaTicks.cada, de: id, hab: hab.id });
    return true;
  }

  if (hab.tipo === 'buff' || hab.tipo === 'defesa') {
    if (hab.rola) {
      const dir = direcaoDoRoll(estado, id, hab.rola);
      if (dir === null) return false;
      atravessar(estado, id, dir, hab.rola, 0.45);
    } else if (hab.gancho) {
      const t = estado.tripulantes[id];
      const colado = c.inimigos.some((e) => cheb(e.x, e.y, p.x, p.y) <= 1);
      if (!colado && t.hp / s.hpMax >= 0.5 && estado.forcar !== hab.id) return false;
      t.noAr = hab.gancho.sobe;
      t.ganchoTiles = hab.gancho.tiles;
      for (const e of c.inimigos) if (e.provocado?.id === id) e.provocado = null;
      ev.push({ tipo: 'ganchoSobe', de: id, hab: hab.id, x: p.x, y: p.y, dur: hab.gancho.sobe });
    } else if (hab.dash) {
      const perto = c.inimigos.filter((e) => cheb(e.x, e.y, p.x, p.y) <= (hab.dash.perto ?? 2))
        .sort((a, b) => cheb(a.x, a.y, p.x, p.y) - cheb(b.x, b.y, p.x, p.y))[0];
      if (!perto && estado.forcar !== hab.id) return false;
      const ref = perto ?? alvo ?? { x: p.x + 1, y: p.y };
      const dx = p.x - ref.x, dy = p.y - ref.y;
      const longe = Math.abs(dx) >= Math.abs(dy) ? (dx >= 0 ? 1 : 3) : (dy >= 0 ? 2 : 0);
      const quer = hab.dash.atravessa ? (longe + 2) % 4 : longe;
      const [x0, y0] = [p.x, p.y];
      let dir = quer;
      for (const d of [quer, (quer + 2) % 4, (quer + 1) % 4, (quer + 3) % 4]) {
        atravessar(estado, id, d, hab.dash.n, hab.dash.dur);
        if (p.x !== x0 || p.y !== y0) { dir = d; break; }
      }
      if (p.x === x0 && p.y === y0) return false;
      p.dir = (!hab.pose && !hab.dash.atravessa) ? direcao(ref.x - p.x, ref.y - p.y, dir) : dir;
      ev.push({ tipo: 'dashHeroi', de: id, hab: hab.id, dir, x: p.x, y: p.y, dur: hab.dash.dur });
    } else if (hab.reforca) {
      const bs = (c.bichos ?? []).filter((b) => b.de === id && b.hab === hab.reforca.de);
      if (!bs.length && estado.forcar !== hab.id) return false;
      for (const b of bs) b.forte = { mult: hab.reforca.mult, resta: hab.reforca.duracao };
    } else if (hab.recuaBuff) {
      if (!alvo || cheb(p.x, p.y, alvo.x, alvo.y) > 5) return false;
      const olha = direcao(alvo.x - p.x, alvo.y - p.y, p.dir);
      p.dir = olha;
      atravessar(estado, id, (olha + 2) % 4, hab.recuaBuff, 0.4);
      p.dir = olha;
    } else
    if (estado.forcar === hab.id) {
    } else if (hab.tipo === 'buff') {
      if (!alvo || cheb(p.x, p.y, alvo.x, alvo.y) > 5) return false;
    } else {
      const t = estado.tripulantes[id];
      const perigo = c.inimigos.some((e) => e.aggro && cheb(e.x, e.y, p.x, p.y) <= 2);
      if (!perigo && t.hp / s.hpMax > 0.7) return false;
    }
    const duracao = hab.duracao * h.duracaoMult;
    if (hab.fraquezaArea) {
      const fa = hab.fraquezaArea;
      for (const e of c.inimigos) if (cheb(e.x, e.y, p.x, p.y) <= fa.raio) e.fraco = { hab: hab.id, resta: fa.duracao, atk: 0, vel: fa.vel };
    }
    const alvos = hab.alvo === 'party' ? vivos : [id];
    for (const x of alvos) {
      const tx = estado.tripulantes[x];
      tx.buffs = tx.buffs.filter((b) => b.hab !== hab.id);
      tx.buffs.push({
        hab: hab.id,
        atk: (hab.atk ?? 0) * h.potencia,
        vel: (hab.vel ?? 0) * h.potencia,
        reducao: (hab.reducao ?? 0) * h.potencia,
        resta: duracao,
        total: duracao,
      });
    }
    if (hab.pulso) {
      for (let k = 1; k * hab.pulso.cada <= duracao && (!hab.pulso.vezes || k <= hab.pulso.vezes); k++) {
        (c.impactos ??= []).push({ resta: k * hab.pulso.cada, de: id, hab: hab.id, x: p.x, y: p.y });
      }
    }
    if (hab.lento) {
      const r = hab.raioLento ?? campoDe(c, id)?.raio ?? 5;
      for (const e of c.inimigos) {
        if (cheb(e.x, e.y, p.x, p.y) > r) continue;
        lentificar(estado, hab, e);
        if (hab.efeitoLento) ev.push({ tipo: 'efeitoEm', efeito: hab.efeitoLento, x: e.x, y: e.y, atraso: hab.atrasoLento ?? 0 });
      }
    }
    if (hab.campo) {
      c.campos = (c.campos ?? []).filter((f) => f.de !== id);
      c.campos.push({
        uid: c.uid++, de: id, hab: hab.id, x: p.x, y: p.y,
        raio: hab.campo.raio, dano: hab.campo.dano, segue: Boolean(hab.campo.segue), dur: duracao, resta: duracao,
      });
    }
    if (hab.isca) {
      const mapa = mapaDaZona(estado.zonaAtual);
      let pos = { x: p.x, y: p.y };
      for (let k = 0; alvo && k < 2; k++) {
        const prox = primeiroPasso(mapa, pos.x, pos.y, (x, y) => cheb(x, y, alvo.x, alvo.y) <= 1, livre(mapa));
        if (prox) pos = prox;
      }
      c.iscas = (c.iscas ?? []).filter((i) => i.de !== id);
      const isca = { uid: c.uid++, de: id, hab: hab.id, x: pos.x, y: pos.y, dir: p.dir, resta: duracao };
      c.iscas.push(isca);
      ev.push({ tipo: 'iscaSurgiu', de: id, hab: hab.id, x: isca.x, y: isca.y });
      for (const e of c.inimigos) {
        if (cheb(e.x, e.y, isca.x, isca.y) > hab.isca.raio) continue;
        e.aggro = true;
        e.provocado = { isca: isca.uid, resta: duracao };
      }
    }
    if (hab.provoca) provocar(estado, id, hab.provoca, duracao);
    if (hab.invoca) invocarBicho(estado, id, hab, duracao, ev);
    if (hab.acertaPerto) {
      const ap = hab.acertaPerto;
      const perto = c.inimigos.filter((e) => cheb(e.x, e.y, p.x, p.y) <= ap.raio)
        .sort((a, b) => cheb(a.x, a.y, p.x, p.y) - cheb(b.x, b.y, p.x, p.y)).slice(0, ap.n);
      if (perto.length) {
        const golpes = perto.map((e) => ({ e, ...danoHabilidade(estado, s, ap.mult * h.potencia) }));
        ev.push({ tipo: 'acertaPerto', de: id, hab: hab.id, alvos: golpes.map(({ e, dano, crit }) => ({ x: e.x, y: e.y, dano, crit })) });
        for (const g of golpes) ferir(estado, id, g.e, g.dano, 0, s, ev);
      }
    }
    ev.push({ ...base, x: p.x, y: p.y, aliados: alvos });
    if (hab.muro) {
      const [vx, vy] = VIZINHOS[p.dir];
      const mapaM = mapaDaZona(estado.zonaAtual);
      const tiles = [];
      for (let k = -(hab.muro.largura ?? 2); k <= (hab.muro.largura ?? 2); k++) {
        const [x, y] = [p.x + vx + k * vy, p.y + vy + k * vx];
        if (x >= 1 && y >= 1 && x < mapaM.w - 1 && y < mapaM.h - 1 && !mapaM.bloq[y * mapaM.w + x]) tiles.push([x, y]);
      }
      for (const e of [...c.inimigos]) if (tiles.some(([x, y]) => e.x === x && e.y === y)) empurrar(estado, e, p.x, p.y, 1);
      const solidos = tiles.map(([x, y]) => {
        const i = y * mapaM.w + x;
        const antes = mapaM.bloq[i];
        mapaM.bloq[i] = 1;
        return [x, y, antes];
      });
      muros.push({ tiles: solidos, resta: hab.muro.duracao, zona: estado.zonaAtual });
    }
    return true;
  }
  return false;
}

function invocarBicho(estado, id, hab, duracao, ev, perto = null) {
  const c = estado.campo;
  const p = c.party[id];
  const mapa = mapaDaZona(estado.zonaAtual);
  for (const b of c.bichos ?? []) if (b.de === id && !b.comp) ocupado[b.y * mapa.w + b.x] = 0;
  c.bichos = (c.bichos ?? []).filter((b) => b.de !== id || b.comp);
  for (let k = 0; k < (hab.invoca.quantos ?? 1); k++) {
  let pos = null;
  if (perto) {
    for (const [vx, vy] of VIZINHOS) {
      const x = perto.x + vx, y = perto.y + vy, i = y * mapa.w + x;
      if (mapa.bloq[i] || ocupado[i]) continue;
      if (!pos || cheb(x, y, p.x, p.y) < cheb(pos.x, pos.y, p.x, p.y)) pos = { x, y };
    }
  }
  pos ??= primeiroPasso(mapa, p.x, p.y, (x, y) => !ocupado[y * mapa.w + x], () => true, true) ?? { x: p.x, y: p.y };
  const b = { uid: c.uid++, de: id, hab: hab.id, outfit: hab.invoca.outfit, x: pos.x, y: pos.y, dir: p.dir, mov: null, acao: null, timer: 0, resta: duracao };
  marcar(b, mapa);
  c.bichos.push(b);
  if (hab.invoca.provoca) {
    for (const e of c.inimigos) {
      if (cheb(e.x, e.y, b.x, b.y) > hab.invoca.provoca) continue;
      e.aggro = true;
      e.provocado = { bicho: b.uid, resta: duracao };
    }
  }
  ev.push({ tipo: 'bichoSurgiu', de: id, hab: hab.id, x: b.x, y: b.y });
  }
}

function ladoLivre(mapa, q) {
  const [vx, vy] = VIZINHOS[q.dir ?? 2];
  for (const [dx, dy] of [[-vx, -vy], [vy, -vx], [-vy, vx], [-vx + vy, -vy - vx], [-vx - vy, -vy + vx], [vx + vy, vy - vx], [vx - vy, vy + vx], [vx, vy]]) {
    const x = q.x + dx, y = q.y + dy, i = y * mapa.w + x;
    if (x < 1 || y < 1 || x >= mapa.w - 1 || y >= mapa.h - 1 || mapa.bloq[i] || ocupado[i]) continue;
    return { x, y };
  }
  return null;
}

function agirCompanheira(estado, b, mapa, dt) {
  const dono = estado.campo.party[b.de];
  if (!dono) return;
  b.montada = estado.tripulantes[b.de].buffs.some((x) => HABILIDADES[x.hab]?.monta);
  if (b.acao) {
    if ((b.acao.t += dt) >= b.acao.dur) b.acao = null;
    return;
  }
  if (b.mov) return;
  const d = cheb(b.x, b.y, dono.x, dono.y);
  if (d > 5 || b.montada) {
    const pos = ladoLivre(mapa, dono);
    if (pos) { b.x = pos.x; b.y = pos.y; b.mov = null; b.dir = dono.dir; }
  } else if (d === 0) {
    const pos = ladoLivre(mapa, dono);
    if (pos) { b.dir = direcao(pos.x - b.x, pos.y - b.y, b.dir); b.mov = { dx: b.x - pos.x, dy: b.y - pos.y, t: 0, dur: 0.22 }; b.x = pos.x; b.y = pos.y; }
  } else if (d > 1) {
    const passo = TRIPULANTES[b.de].companheira?.passo ?? 0.22;
    const prox = primeiroPasso(mapa, b.x, b.y, (x, y) => cheb(x, y, dono.x, dono.y) <= 1, (x, y) => !mapa.bloq[y * mapa.w + x]);
    if (prox) { b.dir = direcao(prox.x - b.x, prox.y - b.y, b.dir); b.mov = { dx: b.x - prox.x, dy: b.y - prox.y, t: 0, dur: passo }; b.x = prox.x; b.y = prox.y; }
  } else if (!dono.mov) b.dir = dono.dir;
}

function agirBicho(estado, b, stats, mapa, dt, ev) {
  if (b.comp) return agirCompanheira(estado, b, mapa, dt);
  const c = estado.campo;
  const inv = HABILIDADES[b.hab]?.invoca;
  const dono = c.party[b.de];
  const s = stats[b.de];
  if (!inv || !dono || !s) return;
  if (b.breeze) return;
  b.timer -= dt;
  if (b.forte?.resta > 0) b.forte.resta -= dt;
  if (inv.zeus && agirZeus(estado, b, inv, dono, s, mapa, dt, ev)) return;
  const alcance = inv.alcance ?? 1;
  if (b.acao) {
    const a = b.acao;
    a.t += dt;
    if (!a.feito && a.t + dt / 2 >= a.impacto) {
      a.feito = true;
      const alvo = c.inimigos.find((e) => e.uid === a.alvo);
      if (alvo && cheb(b.x, b.y, alvo.x, alvo.y) <= alcance + 1) {
        const { dano, crit } = danoHabilidade(estado, s, inv.mult * (b.forte?.resta > 0 ? b.forte.mult : 1));
        ev.push({ tipo: 'bichoGolpe', de: b.de, hab: b.hab, alvo: alvo.uid, dano, crit, x: alvo.x, y: alvo.y, ox: b.x, oy: b.y });
        ferir(estado, b.de, alvo, dano, 0, s, ev);
      }
    }
    if (a.t + dt / 2 >= a.dur) b.acao = null;
    return;
  }
  if (b.mov) return;
  let alvo = null;
  let melhor = Infinity;
  for (const e of c.inimigos) {
    if (e.sumido > 0 || cheb(e.x, e.y, dono.x, dono.y) > 6) continue;
    const d = cheb(e.x, e.y, b.x, b.y);
    if (d < melhor) { melhor = d; alvo = e; }
  }
  const encosta = (x, y) => (alcance <= 1 ? Math.abs(x - alvo.x) + Math.abs(y - alvo.y) === 1 : cheb(x, y, alvo.x, alvo.y) <= alcance);
  const preso = alvo && cheb(b.x, b.y, alvo.x, alvo.y) <= 1
    && !VIZINHOS.some(([vx, vy]) => !ocupado[(alvo.y + vy) * mapa.w + alvo.x + vx] && !mapa.bloq[(alvo.y + vy) * mapa.w + alvo.x + vx]);
  if (alvo && (encosta(b.x, b.y) || preso)) {
    b.dir = direcao(alvo.x - b.x, alvo.y - b.y, b.dir);
    if (b.timer > 0) return;
    b.timer = inv.intervalo ?? 1.2;
    const nomeG = inv.golpe ?? GOLPES[b.outfit]?.ataques?.[0];
    const g = GOLPES[b.outfit]?.golpes?.[nomeG];
    if (g) b.acao = { golpe: nomeG, t: 0, dur: g.dur, impacto: g.impacto, alvo: alvo.uid };
    else b.acao = { golpe: null, t: 0, dur: 0.01, impacto: 0, alvo: alvo.uid };
    return;
  }
  if (alvo) andarAte(b, mapa, encosta, inv.passo ?? 0.35);
  else if (cheb(b.x, b.y, dono.x, dono.y) > 2) andarAte(b, mapa, (x, y) => cheb(x, y, dono.x, dono.y) <= 1, inv.passo ?? 0.35);
}

function atualizarBolasPretas(estado, dt) {
  const c = estado.campo;
  if (!c.bolasPretas?.length) return;
  const ocupadas = new Set();
  const vivas = [];
  for (const b of c.bolasPretas) {
    if ((b.resta -= dt) <= 0) continue;
    const e = b.alvo ? c.inimigos.find((i) => i.uid === b.alvo) : null;
    if (e) {
      b.x = e.x;
      b.y = e.y;
      ocupadas.add(e.uid);
    } else {
      b.alvo = 0;
    }
    vivas.push(b);
  }
  for (const b of vivas) {
    if (b.alvo) continue;
    const perto = c.inimigos.find((e) => !(e.sumido > 0) && !ocupadas.has(e.uid) && cheb(e.x, e.y, b.x, b.y) <= 3);
    if (perto) {
      b.alvo = perto.uid;
      b.x = perto.x;
      b.y = perto.y;
      ocupadas.add(perto.uid);
    }
  }
  c.bolasPretas = vivas;
}

function escolherAlvoSemBola(estado, p, def, padrao) {
  const c = estado.campo;
  const ligadas = new Set((c.bolasPretas ?? []).map((b) => b.alvo).filter(Boolean));
  const candidatos = c.inimigos.filter(
    (e) => !(e.sumido > 0) && cheb(p.x, p.y, e.x, e.y) <= def.alcance && !ligadas.has(e.uid) && !condenado(c, e, p)
  );
  return candidatos.length ? candidatos[Math.floor(aleatorio(estado) * candidatos.length)] : padrao;
}

function criarBolaPreta(estado, id, alvo) {
  const c = estado.campo;
  if (!c.inimigos.includes(alvo)) return;
  const bolas = (c.bolasPretas ??= []);
  const ja = bolas.find((b) => b.alvo === alvo.uid);
  if (ja) {
    ja.x = alvo.x;
    ja.y = alvo.y;
    ja.resta = 18;
  } else if (bolas.length < 10) {
    bolas.push({ uid: c.uid++, de: id, alvo: alvo.uid, x: alvo.x, y: alvo.y, resta: 18 });
  }
}

function gerarBolasTrap(estado, id, qtd, ev) {
  const c = estado.campo;
  const p = c.party[id];
  if (!p) return;
  const mapa = mapaDaZona(estado.zonaAtual);
  const bolas = (c.bolasPretas ??= []);
  const ligadas = new Set(bolas.map((b) => b.alvo).filter(Boolean));
  const inimigos = c.inimigos.filter((e) => !(e.sumido > 0) && cheb(e.x, e.y, p.x, p.y) <= 4);
  const semBola = inimigos.filter((e) => !ligadas.has(e.uid));
  const offsets = [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]];
  for (let k = 0; k < qtd; k++) {
    if (bolas.length >= 12) break;
    const alvo = semBola[k] ?? null;
    if (alvo) {
      bolas.push({ uid: c.uid++, de: id, alvo: alvo.uid, x: alvo.x, y: alvo.y, resta: 18 });
      ev.push({ tipo: 'projetil', missil: 310, ox: p.x, oy: p.y, x: alvo.x, y: alvo.y, dur: 0.22 });
    } else {
      const [dx, dy] = offsets[k % offsets.length];
      const bx = Math.max(1, Math.min(mapa.w - 2, p.x + dx));
      const by = Math.max(1, Math.min(mapa.h - 2, p.y + dy));
      bolas.push({ uid: c.uid++, de: id, alvo: 0, x: bx, y: by, resta: 18 });
      ev.push({ tipo: 'projetil', missil: 310, ox: p.x, oy: p.y, x: bx, y: by, dur: 0.22 });
    }
  }
}

function detonarBolasPretas(estado, id, hab, h, s, ev) {
  const c = estado.campo;
  const bolas = c.bolasPretas ?? [];
  if (!bolas.length) return;
  for (const b of bolas) {
    ev.push({ tipo: 'efeitoEm', efeito: 5577, x: b.x, y: b.y });
    const alvos = [];
    for (const e of [...c.inimigos]) {
      if (e.sumido > 0 || cheb(e.x, e.y, b.x, b.y) > 1) continue;
      const g = danoHabilidade(estado, s, hab.mult * 0.65 * h.potencia);
      alvos.push({ uid: e.uid, x: e.x, y: e.y, dano: g.dano, crit: g.crit });
      ferir(estado, id, e, g.dano, 0, s, ev);
      lentificar(estado, hab, e);
    }
    if (alvos.length) {
      ev.push({ tipo: 'habilidade', de: id, hab: hab.id, ox: b.x, oy: b.y, x: b.x, y: b.y, impacto: true, alvos });
    }
  }
  c.bolasPretas = [];
}

function agirZeus(estado, b, inv, dono, s, mapa, dt, ev) {
  const c = estado.campo;
  b.bolasComidas ??= 0;
  if (b.bolasComidas < 3) {
    if (!c.bolasPretas?.length) {
      b._timerBola = (b._timerBola ?? 0) + dt;
      if (b._timerBola >= 2.2) {
        b._timerBola = 0;
        (c.bolasPretas ??= []).push({ uid: c.uid++, de: b.de, alvo: 0, x: dono.x, y: dono.y, resta: 12 });
      }
    }
    if (c.bolasPretas?.length) {
      let alvoBola = c.bolasPretas[0];
      let melhorD = cheb(b.x, b.y, alvoBola.x, alvoBola.y);
      for (const bola of c.bolasPretas) {
        const d = cheb(b.x, b.y, bola.x, bola.y);
        if (d < melhorD) { melhorD = d; alvoBola = bola; }
      }
      if (melhorD <= 1) {
        c.bolasPretas = c.bolasPretas.filter((x) => x.uid !== alvoBola.uid);
        b.bolasComidas += 1;
        if (b.bolasComidas < 3) {
          b.outfit = 5349;
          ev.push({ tipo: 'efeitoEm', efeito: 3350, x: b.x, y: b.y });
        } else {
          b.outfit = 5350;
          ev.push({ tipo: 'efeitoEm', efeito: 5653, x: b.x, y: b.y });
        }
      } else if (!b.mov) {
        andarAte(b, mapa, (x, y) => cheb(x, y, alvoBola.x, alvoBola.y) <= 1, inv.passo ?? 0.25);
      }
      return true;
    }
    return false;
  }

  const perto = c.inimigos.filter((e) => !(e.sumido > 0) && cheb(e.x, e.y, b.x, b.y) <= 2);
  if (perto.length && b.timer <= 0) {
    b.timer = inv.intervalo ?? 1.0;
    ev.push({ tipo: 'efeitoEm', efeito: 5653, x: b.x, y: b.y });
    const mult = inv.mult * 1.35 * (b.forte?.resta > 0 ? b.forte.mult : 1);
    for (const e of [...perto]) {
      const { dano, crit } = danoHabilidade(estado, s, mult);
      ev.push({ tipo: 'bichoGolpe', de: b.de, hab: b.hab, alvo: e.uid, dano, crit, x: e.x, y: e.y, ox: b.x, oy: b.y });
      ferir(estado, b.de, e, dano, 0, s, ev);
    }
  }
  if (!perto.length && !b.mov) {
    const alvo = maisPerto(c.inimigos.filter((e) => !(e.sumido > 0)), b);
    if (alvo) andarAte(b, mapa, (x, y) => cheb(x, y, alvo.x, alvo.y) <= 2, inv.passo ?? 0.25);
    else if (cheb(b.x, b.y, dono.x, dono.y) > 2) andarAte(b, mapa, (x, y) => cheb(x, y, dono.x, dono.y) <= 1, inv.passo ?? 0.25);
  }
  return true;
}

function seguirFila(estado, id, mapa, dur) {
  const c = estado.campo;
  const p = c.party[id];
  if (p.mov) return;
  const i = estado.party.indexOf(id);
  const anterior = estado.party.slice(0, i).reverse().find((x) => estado.tripulantes[x].ko <= 0);
  if (!anterior) return;
  const lider = c.party[anterior];
  if (cheb(p.x, p.y, lider.x, lider.y) <= 1) return;
  andarAte(p, mapa, (x, y) => cheb(x, y, lider.x, lider.y) <= 1, dur);
}

function curar(estado, pct, stats, ev) {
  let alvo = null;
  let menor = 0.85;
  for (const id of estado.party) {
    const t = estado.tripulantes[id];
    if (t.ko > 0) continue;
    const fracao = t.hp / stats[id].hpMax;
    if (fracao < menor) {
      menor = fracao;
      alvo = id;
    }
  }
  if (!alvo) return false;
  const t = estado.tripulantes[alvo];
  const valor = Math.round(stats[alvo].hpMax * pct * consumirCuraProxima(t));
  t.hp = Math.min(stats[alvo].hpMax, t.hp + valor);
  ev.push({ tipo: 'cura', alvo, valor });
  return true;
}

export function ouroDaZona(zi, chefe = false, nivel = null) {
  const z = ZONAS[zi];
  const faixa = z && !z.instancia ? (z.mobs ?? z.nivel) : null;
  const nv = faixa ? Math.round((faixa[0] + faixa[1]) / 2) : (nivel ?? 1);
  return ouroMob(nv) * (chefe ? OURO_CHEFE : 1);
}
function ouroDoInimigo(estado, nivel, chefe) {
  return ouroDaZona(estado.zonaAtual, chefe, nivel);
}

function criarInimigo(estado, id, nivel, pos, mapa, ev, chefe = false) {
  const c = estado.campo;
  const tipo = INIMIGOS[id];
  const s = statsInimigo(tipo, nivel, chefe, chefe || !(inicioProtegido(estado) || inicioSuave(estado)));
  const porParty = !chefe && !ZONAS[estado.zonaAtual]?.instancia ? REGRAS.mobPorParty?.[estado.party.length] : null;
  if (porParty) { s.hpMax = Math.max(1, Math.round(s.hpMax * porParty.hp)); s.atk *= porParty.atk; }
  const forca = estado.zonaAtual >= 0 ? (ZONAS[estado.zonaAtual]?.forca ?? 1) : 1;
  s.hpMax = Math.max(1, Math.round(s.hpMax * forca));
  s.atk *= forca;
  const fc = chefe && estado.zonaAtual >= 0 ? ZONAS[estado.zonaAtual]?.forcaChefe : null;
  if (fc) { s.hpMax = Math.max(1, Math.round(s.hpMax * fc.hp)); s.atk *= fc.atk; }
  const pz = PODER_EQUIP.ligado && estado.zonaAtual >= 0 ? PODER_EQUIP.zonas[ZONAS[estado.zonaAtual]?.id] : null;
  if (pz) { s.hpMax = Math.max(1, Math.round(s.hpMax * (pz.hp ?? 1))); s.atk *= pz.atk ?? 1; }
  const e = {
    uid: c.uid++,
    id,
    outfit: escolher(estado, tipo.outfits),
    nivel,
    chefe,
    hp: s.hpMax,
    hpMax: s.hpMax,
    atk: s.atk,
    berries: ouroDoInimigo(estado, nivel, chefe),
    intervalo: s.intervalo,
    timer: 0,
    x: pos.x,
    y: pos.y,
    ox: pos.x,
    oy: pos.y,
    dir: 2,
    mov: null,
    aggro: chefe,
    alvo: null,
    trocaAlvo: 0,
    espera: aleatorio(estado) * 2,
  };
  c.inimigos.push(e);
  marcar(e, mapa);
  ev.push({ tipo: 'surgiu', uid: e.uid, id, chefe, x: e.x, y: e.y });
  return e;
}

function agirInimigo(estado, e, mapa, dt, ev) {
  const c = estado.campo;
  const tipo = INIMIGOS[e.id];
  if (e.acao) { e.acao.t += dt; if (e.acao.t >= e.acao.dur) e.acao = null; }
  const vivos = estado.party.filter((id) => estado.tripulantes[id].ko <= 0 && !(estado.tripulantes[id].noAr > 0));
  if (!vivos.length) return;

  if (e.sumido > 0) e.sumido -= dt;
  if (e.bebe && (e.bebe.resta -= dt) <= 0) e.bebe = null;
  if (e.chefe) resistirAtordoamento(e, dt, ev);
  if (e.atordoado > 0) {
    e.atordoado -= dt;
    if (e.chefe) {
      e.ccVisto = Math.max(0, e.atordoado);
      if (e.atordoado <= 0) e.imuneCC = REGRAS.chefeControle.imune;
    }
    return;
  }
  if (e.confuso?.resta > 0) {
    e.confuso.resta -= dt;
    if (!e.mov && !tipo.fixo) {
      const [vx, vy] = VIZINHOS[Math.floor(aleatorio(estado) * 4)];
      const [nx, ny] = [e.x + vx, e.y + vy];
      const i = ny * mapa.w + nx;
      if (nx > 0 && ny > 0 && nx < mapa.w - 1 && ny < mapa.h - 1 && !mapa.bloq[i] && !ocupado[i]) moverPara(e, nx, ny, (tipo.passo ?? 0.4) * 1.5, mapa);
    }
    return;
  }
  if (e.fraco?.resta > 0) {
    e.fraco.resta -= dt;
    dt *= 1 - e.fraco.vel;
  }
  const lerdo = e.lento > 0 ? 2 : 1;
  if (e.lento > 0) {
    e.lento -= dt;
    dt /= 2;
  }
  if (e.controlado) {
    if ((e.controlado.resta -= dt) <= 0) e.controlado = null;
    else {
      agirControlado(estado, e, tipo, mapa, dt, ev);
      return;
    }
  }
  if (e.provocado) {
    e.provocado.resta -= dt;
    const foi = e.provocado.isca ? !c.iscas?.some((i) => i.uid === e.provocado.isca)
      : e.provocado.bicho ? !c.bichos?.some((b) => b.uid === e.provocado.bicho) : !vivos.includes(e.provocado.id);
    if (e.provocado.resta <= 0 || foi) e.provocado = null;
  }
  const isca = (e.provocado?.isca && c.iscas.find((i) => i.uid === e.provocado.isca))
    || (e.provocado?.bicho && c.bichos?.find((b) => b.uid === e.provocado.bicho));
  if (isca) {
    if (cheb(e.x, e.y, isca.x, isca.y) <= (tipo.alcance ?? 1)) {
      if (!e.mov) e.dir = direcao(isca.x - e.x, isca.y - e.y, e.dir);
      e.timer += dt;
      if (e.timer >= e.intervalo) {
        e.timer -= e.intervalo;
        ev.push({ tipo: 'iscaGolpe', x: isca.x, y: isca.y, ox: e.x, oy: e.y });
      }
    } else if (!e.mov && !tipo.fixo) {
      andarAte(e, mapa, (x, y) => cheb(x, y, isca.x, isca.y) <= (tipo.alcance ?? 1), tipo.passo * lerdo);
    }
    return;
  }

  if (!e.aggro) {
    const lider = c.party[liderDaFila(estado)];
    if (lider && Math.abs(lider.x - e.x) <= VISAO_X && Math.abs(lider.y - e.y) <= VISAO_Y) {
      e.aggro = true;
      e.alvo = maisPerto(vivos.map((id) => ({ id, ...c.party[id] })), e)?.id;
    }
  }
  if (e.aggro && !e.chefe && inicioProtegido(estado)) {
    if (!c.inimigos.some((x) => x.uid === c.engajado)) c.engajado = e.uid;
    if (c.engajado !== e.uid) {
      e.aggro = false;
      e.alvo = null;
    }
  }
  if (!e.aggro) {
    vaguear(estado, e, mapa, tipo.passo * 1.4 * lerdo, dt);
    return;
  }

  if (e.provocado) {
    e.alvo = e.provocado.id;
  } else if (!vivos.includes(e.alvo)) {
    e.alvo = maisPerto(vivos.map((id) => ({ id, ...c.party[id] })), e)?.id;
  }
  let p = c.party[e.alvo];
  const alcance = tipo.alcance ?? 1;
  let dist = cheb(e.x, e.y, p.x, p.y);
  if (e.chefe && !e.provocado && dist > alcance) {
    let perto = null;
    for (const id of vivos) {
      const q = c.party[id];
      const d = cheb(e.x, e.y, q.x, q.y);
      if (d <= alcance && (!perto || d < perto.d)) perto = { id, d };
    }
    if (perto) {
      e.alvo = perto.id;
      p = c.party[perto.id];
      dist = perto.d;
    }
  }

  if (tipo.invoca && !(tipo.invoca.vinculado && e.invocou)) {
    e.recargaInv = (e.recargaInv ?? (tipo.invoca.aoApanhar ? 0 : tipo.invoca.recarga * 0.5)) - dt;
    if (e.recargaInv <= 0 && (!tipo.invoca.aoApanhar || e.apanhou)) {
      e.apanhou = false;
      e.recargaInv = tipo.invoca.recarga;
      invocar(estado, e, tipo.invoca, mapa, ev);
    }
  }

  const esps = especiaisDe(tipo);
  if (esps.length) {
    e.recargaEsps ??= esps.map((x) => x.recarga * aleatorio(estado));
    for (let k = 0; k < esps.length; k++) {
      const esp = esps[k];
      e.recargaEsps[k] -= dt;
      if (e.recargaEsps[k] > 0 || !especialInimigo(estado, e, esp, p, dist, ev, mapa, k)) continue;
      e.recargaEsps[k] = esp.recarga;
      if (esp.pose) e.acao = { golpe: esp.pose, t: 0, dur: esp.dur ?? 0.9 };
      return;
    }
  }

  if (dist <= alcance) {
    if (!e.mov) e.dir = direcao(p.x - e.x, p.y - e.y, e.dir);
    e.timer += dt;
    if (e.timer < e.intervalo) return;
    e.timer -= e.intervalo;
    if (tipo.poseGolpe) e.acao = { golpe: tipo.poseGolpe, t: 0, dur: Math.min(0.45, e.intervalo * 0.8) };
    golpear(estado, e, e.alvo, ev);
  } else {
    e.timer = Math.min(e.timer + dt, e.intervalo);
    if (!e.mov && !tipo.fixo) andarAte(e, mapa, (x, y) => cheb(x, y, p.x, p.y) <= alcance, tipo.passo * lerdo);
  }
}

function resistirAtordoamento(e, dt, ev) {
  const R = REGRAS.chefeControle;
  const visto = e.ccVisto ?? 0;
  if (e.avisoCC > 0) e.avisoCC -= dt;
  if (e.imuneCC > 0) {
    e.imuneCC -= dt;
    if (e.atordoado > visto + 1e-6) {
      e.atordoado = visto;
      e.bebe = null;
      if (!(e.avisoCC > 0)) {
        e.avisoCC = 1;
        ev.push({ tipo: 'esquiva', x: e.x, y: e.y, texto: 'Resistiu!' });
      }
    }
    return;
  }
  if (e.atordoado > visto + 1e-6) {
    e.atordoado = visto + (e.atordoado - visto) * R.duracao;
    if (e.bebe) e.bebe.resta = Math.min(e.bebe.resta, e.atordoado);
  }
}

export function especiaisDe(tipo) {
  return tipo?.especiais ?? (tipo?.especial ? [tipo.especial] : []);
}

function invocar(estado, e, inv, mapa, ev) {
  const c = estado.campo;
  const teto = inv.vinculado ? (inv.maxCampo ?? 30) : (inv.max ?? 6);
  if (c.inimigos.filter((o) => o.invocado).length >= teto) return;
  let n = 0;
  const lid = liderDaFila(estado);
  const alcanca = lid ? alcancaveis(estado, mapa, c.party[lid].x, c.party[lid].y) : null;
  const pedidos = [];
  for (const l of inv.lista ?? [{ id: inv.id, qtd: inv.qtd, raio: 2 }]) {
    for (let k = 0; k < l.qtd; k++) pedidos.push(l);
  }
  for (const l of pedidos) {
    const r = l.raio ?? 2;
    for (let t = 0; t < 16; t++) {
      const x = e.x + inteiro(estado, -r, r);
      const y = e.y + inteiro(estado, -r, r);
      if (x < 0 || y < 0 || x >= mapa.w || y >= mapa.h) continue;
      const i = y * mapa.w + x;
      if (mapa.bloq[i] || ocupado[i] || (alcanca && !alcanca[i])) continue;
      const novo = criarInimigo(estado, l.id, e.nivel, { x, y }, mapa, ev);
      novo.invocado = true;
      novo.aggro = true;
      if (inv.vinculado) novo.dono = e.uid;
      ocupado[i] = 1;
      n++;
      break;
    }
  }
  if (inv.vinculado) {
    if (!n) return;
    e.invocou = true;
    e.filhos = e.vivos = n;
  }
  ev.push({ tipo: 'invocou', uid: e.uid, x: e.x, y: e.y });
}

function especialInimigo(estado, e, esp, p, dist, ev, mapa, k = 0) {
  const c = estado.campo;
  if (esp.tipo === 'jato') {
    const dx = p.x - e.x;
    const dy = p.y - e.y;
    if (dist > esp.alcance || !(dx === 0 || dy === 0 || Math.abs(dx) === Math.abs(dy))) return false;
    const sx = Math.sign(dx);
    const sy = Math.sign(dy);
    const linha = [];
    for (let k = 1; k <= esp.alcance; k++) linha.push({ x: e.x + sx * k, y: e.y + sy * k });
    ev.push({ tipo: 'especialInimigo', k, forma: 'jato', de: e.uid, id: e.id, ox: e.x, oy: e.y, x: linha.at(-1).x, y: linha.at(-1).y, linha });
    for (const id of estado.party) {
      const q = c.party[id];
      if (estado.tripulantes[id].ko <= 0 && linha.some((t) => t.x === q.x && t.y === q.y)) golpear(estado, e, id, ev, esp.mult);
    }
    return true;
  }
  if (esp.tipo === 'investida') {
    const dx = p.x - e.x;
    const dy = p.y - e.y;
    if (dist > esp.alcance || dist < 2 || !(dx === 0 || dy === 0 || Math.abs(dx) === Math.abs(dy))) return false;
    const sx = Math.sign(dx);
    const sy = Math.sign(dy);

    const linha = [];
    for (let k = 1; k <= esp.alcance; k++) {
      const x = e.x + sx * k;
      const y = e.y + sy * k;
      if (!mapa || x < 1 || y < 1 || x >= mapa.w - 1 || y >= mapa.h - 1 || mapa.bloq[y * mapa.w + x]) break;
      linha.push({ x, y });
    }
    if (!linha.length) return false;
    const ox = e.x;
    const oy = e.y;
    const ocupado = (t) => estado.party.some((id) => c.party[id].x === t.x && c.party[id].y === t.y);
    const fim = [...linha].reverse().find((t) => !ocupado(t));
    ev.push({ tipo: 'especialInimigo', k, forma: 'jato', de: e.uid, id: e.id, ox, oy, x: linha.at(-1).x, y: linha.at(-1).y, linha });
    if (fim) { e.x = fim.x; e.y = fim.y; e.mov = null; }
    for (const id of estado.party) {
      const q = c.party[id];
      if (estado.tripulantes[id].ko <= 0 && linha.some((t) => t.x === q.x && t.y === q.y)) golpear(estado, e, id, ev, esp.mult);
    }
    return true;
  }
  if (esp.tipo === 'area') {
    if (dist > (INIMIGOS[e.id].alcance ?? 7)) return false;
    c.explosoes ??= [];
    const mult = e.chefe || INIMIGOS[e.id]?.chefe ? Math.min(esp.mult, REGRAS.areaChefeMax) : esp.mult;
    c.explosoes.push({ x: p.x, y: p.y, resta: esp.aviso, de: e.uid, mult, atk: e.atk, id: e.id, k });
    ev.push({ tipo: 'areaAviso', k, x: p.x, y: p.y, dur: esp.aviso, ox: e.x, oy: e.y, id: e.id });
    return true;
  }
  if (esp.tipo === 'socos') {
    if (dist > 1) return false;
    ev.push({ tipo: 'especialInimigo', k, forma: 'socos', de: e.uid, id: e.id, ox: e.x, oy: e.y, x: p.x, y: p.y });
    for (let k = 0; k < esp.golpes && c.recuo <= 0 && e.alvo; k++) golpear(estado, e, e.alvo, ev, esp.mult);
    return true;
  }
  return false;
}

function atualizarExplosoes(estado, dt, ev) {
  const c = estado.campo;
  if (!c.explosoes?.length) return;
  for (const x of c.explosoes) x.resta -= dt;
  const prontas = c.explosoes.filter((x) => x.resta <= 0);
  c.explosoes = c.explosoes.filter((x) => x.resta > 0);
  for (const b of prontas) {
    ev.push({ tipo: 'explosao', x: b.x, y: b.y, id: b.id, k: b.k ?? 0 });
    const atirador = { uid: b.de, atk: b.atk, id: b.id };
    for (const id of estado.party) {
      const q = c.party[id];
      if (estado.tripulantes[id].ko <= 0 && cheb(q.x, q.y, b.x, b.y) <= 1) golpear(estado, atirador, id, ev, b.mult);
      if (c.recuo > 0) return;
    }
  }
}

function vaguear(estado, e, mapa, dur, dt) {
  e.espera -= dt;
  if (e.espera > 0 || e.mov) return;
  e.espera = 1.5 + aleatorio(estado) * 2.5;
  const [dx, dy] = VIZINHOS[inteiro(estado, 0, 3)];
  const nx = e.x + dx;
  const ny = e.y + dy;
  if (nx < 1 || ny < 1 || nx >= mapa.w - 1 || ny >= mapa.h - 1) return;
  const i = ny * mapa.w + nx;
  if (!mapa.bloq[i] && !ocupado[i] && cheb(nx, ny, e.ox, e.oy) <= 3) moverPara(e, nx, ny, dur, mapa);
}

function golpear(estado, e, id, ev, mult = 1) {
  const t = estado.tripulantes[id];
  const p = estado.campo.party[id];
  if (!t || !p || t.ko > 0) return;
  const m = modificadores(estado, id);
  if (m.esquiva > 0 && aleatorio(estado) < m.esquiva) {
    ev.push({ tipo: 'esquiva', alvo: id, x: p.x, y: p.y });
    return;
  }
  const bContra = t.buffs.find((b) => HABILIDADES[b.hab]?.contra);
  if (bContra) {
    const ct = HABILIDADES[bContra.hab].contra;
    t.buffs = t.buffs.filter((b) => b !== bContra);
    const perto = estado.campo.inimigos.filter((x) => cheb(x.x, x.y, p.x, p.y) <= ct.raio)
      .sort((a, b) => cheb(a.x, a.y, p.x, p.y) - cheb(b.x, b.y, p.x, p.y)).slice(0, ct.alvos);
    for (const x of perto) x.atordoado = Math.max(x.atordoado ?? 0, ct.atordoa);
    ev.push({ tipo: 'esquiva', alvo: id, x: p.x, y: p.y, texto: 'Contra-ataque!' });
    if (ct.efeito) ev.push({ tipo: 'efeitoEm', efeito: ct.efeito, x: p.x, y: p.y, atraso: 0 });
    for (const x of perto) if (ct.efeitoAlvo) ev.push({ tipo: 'efeitoEm', efeito: ct.efeitoAlvo, x: x.x, y: x.y, atraso: 0.15 });
    if (ct.knockup) ev.push({ tipo: 'knockup', uids: perto.map((x) => x.uid), dur: ct.knockup });
    return;
  }
  if (m.invulneravel) {
    const atirador = estado.campo.inimigos.find((x) => x.uid === e.uid);
    const volta = atirador && m.reflete > 0 && !protegido(atirador) ? Math.max(1, Math.round(e.atk * mult * m.reflete)) : 0;
    ev.push({ tipo: 'esquiva', alvo: id, x: p.x, y: p.y, texto: volta ? 'Refletiu!' : 'Imune!' });
    if (volta) {
      atirador.hp -= volta;
      ev.push({ tipo: 'refletido', heroi: id, uid: atirador.uid, id: atirador.id, dano: volta, x: atirador.x, y: atirador.y, ox: p.x, oy: p.y });
      if (atirador.hp <= 0) derrotarInimigo(estado, atirador, ev);
    }
    return;
  }
  const hpMax = statsEfetivos(estado, id).hpMax;
  const reducao = Math.min(0.9, m.reducao + defesaKid(t, m, hpMax));
  const fraco = e.fraco?.resta > 0 ? e.fraco.atk : 1;
  const dano = Math.max(1, Math.round(e.atk * mult * fraco * (0.85 + 0.3 * aleatorio(estado)) * (1 - reducao)));
  t.hp -= dano;
  mudarEnergia(t, (GANHO.danoPct * 100 * dano) / hpMax);
  ev.push({ tipo: 'golpe', de: e.uid, id: e.id, alvo: id, dano, x: p.x, y: p.y, ox: e.x, oy: e.y });
  const marco = m.setEspecial?.marco ?? 0;
  if (marco >= 5 && t.hp <= 0 && !(t.marcoCd5 > 0)) {
    t.hp = Math.round(hpMax * 0.25);
    t.marcoCd5 = 1800;
    ev.push({ tipo: 'cura', alvo: id, valor: t.hp, texto: 'Fênix!' });
    return;
  }
  if (marco && t.hp > 0 && dano > hpMax * 0.25 && !(t.marcoCd2 > 0)) {
    const valor = Math.round(hpMax * 0.1);
    t.hp = Math.min(hpMax, t.hp + valor);
    t.marcoCd2 = 600;
    ev.push({ tipo: 'cura', alvo: id, valor });
  }
  if (t.hp > 0) return;
  t.hp = 0;
  t.ko = REGRAS.tempoKO;
  t.timer = 0;
  const perdaXp = Math.min(t.xp ?? 0, Math.floor(xpParaSubir(t.nivel) * PENALIDADE_XP_MORTE));
  t.xp = Math.max(0, (t.xp ?? 0) - perdaXp);
  ocupado[p.y * mapaDaZona(estado.zonaAtual).w + p.x] = 0;
  ev.push({ tipo: 'ko', id, x: p.x, y: p.y, xpPerdido: perdaXp });
  if (estado.party.every((x) => estado.tripulantes[x].ko > 0)) derrota(estado, ev);
}

function remover(estado, e, ev, motivo) {
  const c = estado.campo;
  c.inimigos = c.inimigos.filter((x) => x !== e);
  ocupado[e.y * mapaDaZona(estado.zonaAtual).w + e.x] = 0;
  if (c.alvo === e.uid) c.alvo = 0;
  if (motivo) ev.push({ tipo: motivo, uid: e.uid, id: e.id, x: e.x, y: e.y });
}

export function faixaDaCacada(zi, nivelMob = null) {
  const z = ZONAS[zi];
  if (z?.instancia && z.chefe?.nivel) return [z.chefe.nivel, z.chefe.nivel];
  const f = z?.mobs ?? z?.nivel;
  if (f?.[1] > 0) return f;
  return nivelMob ? [nivelMob, nivelMob] : null;
}

export function xpNaZona(estado, id, zi) {
  const t = estado.tripulantes[id];
  const faixa = faixaDaCacada(zi);
  const { mult } = multXpDistancia(t.nivel, faixa);
  if (!faixa) return { mult, teto: false, faixaTxt: '', motivo: '' };
  const meio = Math.round((faixa[0] + faixa[1]) / 2);
  const teto = !ZONAS[zi]?.instancia && tetoXpAtivo(t.nivel, faixa)
    && xpDoAbate(meio) * mult > xpParaSubir(t.nivel) * XP_DISTANCIA.tetoBarra;
  const faixaTxt = faixa[0] === faixa[1] ? `Nv ${faixa[0]}` : `Nv ${faixa[0]}–${faixa[1]}`;
  const lado = t.nivel < faixa[0] ? 'abaixo' : 'acima';
  const motivo = mult >= 1 && !teto ? `XP cheio: nível perto da caçada (${faixaTxt})`
    : `Nível muito ${lado} da caçada (${faixaTxt}): ${Math.round(mult * 100)}% do XP`
      + (teto ? `, e cada abate dá no máximo ${Math.round(XP_DISTANCIA.tetoBarra * 100)}% da barra` : '');
  return { mult, teto, faixaTxt, motivo };
}

export function ganharXp(estado, xp, ev, fonte = null) {
  for (const id of estado.party) {
    const t = estado.tripulantes[id];
    if (t.ko > 0) continue;
    t.xp = (t.xp ?? 0) + (fonte ? xpDoHeroi(xp, t.nivel, fonte.faixa, fonte.teto) : Math.round(xp));
    let subiu = 0;
    while (t.xp >= xpParaSubir(t.nivel)) {
      const hpAntes = statsEfetivos(estado, id).hpMax;
      t.xp -= xpParaSubir(t.nivel);
      t.nivel++;
      subiu++;
      if (t.ko <= 0) t.hp += statsEfetivos(estado, id).hpMax - hpAntes;
    }
    if (subiu) {
      ev.push({ tipo: 'subiuNivel', id, nivel: t.nivel });
      for (const habId of KITS[id] ?? []) {
        const hab = HABILIDADES[habId];
        if (t.habilidades.includes(habId) || !liberada(hab, t.nivel) || liberada(hab, t.nivel - subiu)) continue;
        if (t.habilidades.length < MAX_EQUIPADAS) t.habilidades.push(habId);
        ev.push({ tipo: 'novaHabilidade', id, hab: habId });
      }
    }
  }
  liberarPorNivel(estado, ev);
}

export function liberarPorNivel(estado, ev) {
  const maior = Math.max(1, ...estado.party.map((id) => estado.tripulantes[id]?.nivel ?? 1));
  ZONAS.forEach((z, i) => {
    const prog = estado.zonas[i];
    if (z.instancia || prog.liberada || zonaBloqueadaLancamento(z) || maior < nivelLibera(z)) return;
    if (chefeBloqueandoZona(estado, i)) return;
    prog.liberada = true;
    ev.push({ tipo: 'zonaLiberada', zona: i });
  });
}

function derrotarInimigo(estado, e, ev) {
  const c = estado.campo;
  const zi = estado.zonaAtual;
  const zona = ZONAS[zi];
  const prog = estado.zonas[zi];

  remover(estado, e, ev, null);
  if (e.dono) {
    const a = c.inimigos.find((x) => x.uid === e.dono);
    if (a?.filhos) {
      a.vivos--;
      const hp = Math.round(a.hpMax * a.vivos / a.filhos);
      ev.push({ tipo: 'esquiva', x: a.x, y: a.y, texto: `-${a.hp - hp}` });
      a.hp = hp;
      if (a.vivos <= 0) derrotarInimigo(estado, a, ev);
    }
  }
  registrarAbateBestiario(estado, e.id);
  calcularBounty(estado);

  const ganho = ouroDaZona(estado.zonaAtual, e.chefe, e.nivel);
  e.berries = ganho;
  const xpPoder = PODER_EQUIP.ligado ? (PODER_EQUIP.zonas[zona?.id]?.xp ?? 1) : 1;
  ganharXp(estado, Math.round(xpDoAbate(e.nivel, e.chefe) * (zona?.ritmo ?? 1) * xpPoder * (1 + bonusBiblioteca(estado).xpPct)), ev,
    { faixa: faixaDaCacada(zi, e.nivel), teto: !e.chefe });
  estado.berries += ganho;
  estado.berriesTotal += ganho;
  const primeiroAbate = !estado.tutorialBauVisto && estado.stats.abates === 0 && !e.chefe && !zona?.evento && Boolean(setDaZona(zi));
  estado.stats.abates++;
  registrarProgressoDiaria(estado, 'abates', 1);
  const comida = rolarComida(estado, zi, e.chefe);
  const drop = rolarDrop(
    estado,
    zi,
    e.chefe,
    e.chefe ? (zona?.chefe?.id ?? e.id) : null,
    primeiroAbate ? { garantirBau: true, naoAbrirAuto: true } : undefined,
  );
  if (primeiroAbate && drop?.bau) {
    estado.tutorialBauVisto = true;
    ev.push({ tipo: 'primeiroBau', bau: drop.bau });
  }
  const chefeIlha = e.chefe || zona?.evento ? null : chefeDaZona(zi);
  const fragmento = chefeIlha && cabeFragmento(estado, chefeIlha) && aleatorio(estado) < CHANCE_FRAGMENTO
    && guardarFragmento(estado, chefeIlha) ? chefeIlha : null;
  ev.push({
    tipo: 'abate', uid: e.uid, id: e.id, chefe: e.chefe, berries: ganho, x: e.x, y: e.y, fragmento,
    drop: drop?.item && {
      uid: drop.item.uid,
      base: drop.item.base,
      raridade: drop.item.raridade,
      vendido: drop.vendido,
      bauCheio: drop.bauCheio,
    },
    bau: drop?.bau,
    material: drop?.material,
    comida,
  });

  const fila = e.chefe ? zona?.chefe?.sequencia : null;
  if (fila && (c.chefeSeq ?? 0) < fila.length - 1) {
    c.chefeSeq = (c.chefeSeq ?? 0) + 1;
    curarTodos(estado);
    c.timerChefe = zona.chefe.tempo ?? TEMPO_CHEFE;
    ev.push({ tipo: 'proximoChefe', id: fila[c.chefeSeq].id, n: c.chefeSeq + 1, total: fila.length });
    soltarChefe(estado, mapaDaZona(zi), ev);
    return;
  }
  if (e.chefe) {
    c.chefeSeq = 0;
    c.timerChefe = 0;
    c.timerSpawn = REGRAS.respawn;
    estado.stats.chefes++;
    ev.push({ tipo: 'chefeDerrotado', id: e.id, zona: zi });
    estado.chefesVencidos ??= {};
    const heroiDoChefe = ZONAS[zi]?.heroiChefe;
    const primeira = !estado.chefesVencidos[e.id];
    let ehAlvida = false;
    for (const id of new Set([e.id, ...(heroiDoChefe ? [heroiDoChefe] : [])])) {
      if (id === 'alvida') ehAlvida = true;
      if (estado.chefesVencidos[id]) continue;
      estado.chefesVencidos[id] = true;
      const m = MISSOES_VAGA.find((x) => x.chefe === id);
      if (m) ev.push({ tipo: 'vagaLiberada', vaga: m.vaga, missao: m.nome });
    }
    if (primeira) {
      if (ehAlvida) {
        ganharCristais(estado, GEMAS_ALVIDA, 'alvida', ev);
        ev.push({ tipo: 'gachaLiberado', gemas: GEMAS_ALVIDA });
      } else ganharCristais(estado, CRISTAIS.primeiraVitoriaChefe, 'chefe', ev);
    }
    if (ZONAS[zi]?.semanal !== undefined) cumprirSemanal(estado, zi, e, ev);
    if (ZONAS[zi]?.arenaDe && estado.zonas[zi]) {
      if (estado.zonas[zi].concluida) cumprirDiariaChefe(estado, zi, e, ev);
      else ev.push({ tipo: 'diariaLiberada', id: e.id });
      estado.zonas[zi].concluida = true;
    }
    sairDaInstancia(estado, ev);
    concluirZona(estado, ev);
    liberarPorNivel(estado, ev);
    return;
  }

  prog.abates++;
  if (zona.evento && estado.evento?.ativo) {
    estado.evento.abates++;
    if (estado.evento.abates >= zona.meta) concluirEvento(estado, true, ev);
    return;
  }
  if (estado.autoAvancar && c.farmAntes > 0 && --c.farmAntes === 0 && estado.zonas[zi + 1]?.liberada) {
    ev.push({ tipo: 'autoTentaDeNovo', zona: zi + 1 });
    mudarZona(estado, zi + 1, ev);
    return;
  }
  if (prog.concluida || prog.abates < zona.meta) return;
  if (!zona.chefe) {
    concluirZona(estado, ev);
  } else {
    if (prog.abates === zona.meta) ev.push({ tipo: 'chefeDisponivel', zona: zi });
    if (estado.autoAvancar) c.querChefe = true;
  }
}

function ganharCristais(estado, qtd, motivo, ev) {
  if (!(qtd > 0)) return;
  estado.gacha.cristais += qtd;
  ev.push({ tipo: 'cristais', qtd, motivo });
}

function iniciarChefe(estado, mapa, ev) {
  const c = estado.campo;
  const zona = ZONAS[estado.zonaAtual];
  c.querChefe = false;
  for (const e of [...c.inimigos]) remover(estado, e, ev, 'sumiu');
  if (zona.chefe.instancia) {
    const ai = ZONAS.findIndex((z) => z.id === zona.chefe.instancia);
    if (ai >= 0) {
      estado.instancia = { de: estado.zonaAtual };
      estado.zonaAtual = ai;
      if (estado.zonas[ai]) estado.zonas[ai].liberada = true;
      c.querChefe = true;
      c.explosoes = [];
      ev.push({ tipo: 'mudouZona', zona: ai });
      return;
    }
  }
  c.timerChefe = zona.chefe.tempo ?? TEMPO_CHEFE;
  c.chefeSeq = 0;
  if (zona.chefe.ondas?.length) {
    c.ondas = { atual: -1, total: zona.chefe.ondas.length };
    proximaOnda(estado, mapa, ev);
    return;
  }
  soltarChefe(estado, mapa, ev);
}

function soltarChefe(estado, mapa, ev) {
  const c = estado.campo;
  const zona = ZONAS[estado.zonaAtual];
  const [px, py] = zona.chefe.pos ?? [];
  const fixo = px !== undefined && !mapa.bloq[py * mapa.w + px] ? { x: px, y: py } : null;
  const pos = pertoDoTime(estado, mapa, fixo) ?? fixo ?? tileLivreLonge(estado, mapa, 8);
  if (!pos) return;
  const atual = zona.chefe.sequencia?.[c.chefeSeq ?? 0] ?? zona.chefe;
  const chefe = criarInimigo(estado, atual.id, atual.nivel, pos, mapa, ev, true);
  c.alvo = chefe.uid;
}

function pertoDoTime(estado, mapa, de) {
  const L = estado.campo.party[liderDaFila(estado)];
  if (!L) return null;
  const d = REGRAS.chefePerto;
  const vago = (x, y) => !ocupado[y * mapa.w + x];
  if (de) {
    if (cheb(de.x, de.y, L.x, L.y) <= d) return de;
    const t = primeiroPasso(mapa, de.x, de.y, (x, y) => cheb(x, y, L.x, L.y) <= d && vago(x, y), () => true, true);
    if (t) return t;
  }
  return primeiroPasso(mapa, L.x, L.y, (x, y) => cheb(x, y, L.x, L.y) >= d && vago(x, y), () => true, true);
}

function proximaOnda(estado, mapa, ev) {
  const c = estado.campo;
  const zona = ZONAS[estado.zonaAtual];
  const o = c.ondas;
  o.atual++;
  if (o.atual >= o.total) {
    c.ondas = null;
    soltarChefe(estado, mapa, ev);
    return;
  }
  const [n0, n1] = zona.mobs ?? zona.nivel;
  for (const [id, qtd] of zona.chefe.ondas[o.atual]) {
    for (let k = 0; k < qtd; k++) {
      const pos = tileLivreLonge(estado, mapa, 6);
      if (!pos) continue;
      const e = criarInimigo(estado, id, n1, pos, mapa, ev);
      e.onda = true;
      e.aggro = true;
    }
  }
  ev.push({ tipo: 'onda', onda: o.atual + 1, total: o.total });
}

function falharChefe(estado, motivo, ev, { semSair = false } = {}) {
  const c = estado.campo;
  for (const e of c.inimigos.filter((x) => x.chefe || x.onda)) remover(estado, e, ev, 'sumiu');
  c.ondas = null;
  c.chefeSeq = 0;
  c.timerChefe = 0;
  c.timerSpawn = REGRAS.respawn;
  estado.autoAvancar = false;
  const z = ZONAS[estado.zonaAtual]?.chefe;
  ev.push({ tipo: 'chefeFalhou', motivo, id: typeof z === 'string' ? z : z?.id });
  if (!semSair) sairDaInstancia(estado, ev);
}

function sairDaInstancia(estado, ev) {
  restaurarParty(estado);
  if (!ZONAS[estado.zonaAtual]?.instancia) return;
  const de = estado.instancia?.de ?? ZONAS.findIndex((z) => z.chefe?.instancia === ZONAS[estado.zonaAtual].id);
  estado.instancia = null;
  estado.campo.querChefe = false;
  estado.zonaAtual = de === -1 ? -1 : Math.max(0, de);
  ev.push({ tipo: 'mudouZona', zona: estado.zonaAtual });
}

function derrota(estado, ev) {
  const c = estado.campo;
  const zonaOrigem = estado.zonaAtual;
  const lugarOrigem = zonaOrigem === -1 ? DEPOT.nome : (ZONAS[zonaOrigem]?.nome || 'alto-mar');
  estado.stats.derrotas++;
  if (c.inimigos.some((e) => e.chefe) || c.ondas) falharChefe(estado, 'derrota', ev, { semSair: true });
  restaurarParty(estado);
  estado.instancia = null;
  if (estado.evento?.ativo) estado.evento = null;
  estado.viagem = null;
  c.alvo = 0;
  c.querChefe = false;
  c.ondas = null;
  c.recuo = 0;
  c.explosoes = [];
  c.inimigos = [];
  curarTodos(estado);
  if (estado.zonaAtual !== -1) {
    estado.zonaAtual = -1;
    posicionarParty(estado, true);
    ev.push({ tipo: 'mudouZona', zona: -1, teleporte: true });
  }
  ev.push({ tipo: 'derrota', lugar: lugarOrigem, xpPct: Math.round(PENALIDADE_XP_MORTE * 100) });
}

function concluirZona(estado, ev) {
  const zi = estado.zonaAtual;
  const prog = estado.zonas[zi];
  if (!prog) return;
  const primeiraVez = !prog.concluida;
  prog.concluida = true;
  let prox = zi + 1;
  while (ZONAS[prox]?.instancia) prox++;
  if (prox >= ZONAS.length || zonaBloqueadaLancamento(ZONAS[prox])) {
    if (primeiraVez) ev.push({ tipo: 'arcoConcluido' });
    return;
  }
}

export function trocarTripulante(estado, entra, sai) {
  const c = estado.campo;
  const mapa = mapaDaZona(estado.zonaAtual);
  const lugar = (sai && c.party[sai]) || c.party[estado.party[0]] || mapa.entrada;
  const i = sai ? estado.party.indexOf(sai) : estado.party.length;
  const party = estado.party.filter((id) => id !== sai);
  if (entra) party.splice(i, 0, entra);
  estado.party = party;
  if (sai) delete c.party[sai];
  if (!entra) return;

  const tomado = new Set();
  for (const id of party) {
    const p = c.party[id];
    if (id !== entra && p && estado.tripulantes[id].ko <= 0) tomado.add(p.y * mapa.w + p.x);
  }
  for (const e of c.inimigos) tomado.add(e.y * mapa.w + e.x);
  let pos = { x: lugar.x, y: lugar.y };
  if (tomado.has(pos.y * mapa.w + pos.x)) {
    pos = primeiroPasso(mapa, pos.x, pos.y, (x, y) => !tomado.has(y * mapa.w + x), () => true, true) ?? pos;
  }
  c.party[entra] = { x: pos.x, y: pos.y, dir: 2, mov: null };
  const t = estado.tripulantes[entra];
  t.buffs = [];
  t.hp = statsEfetivos(estado, entra).hpMax;
  t.ko = 0;
  t.timer = 0;
}

export function mudarZona(estado, zi, ev) {
  if (zi === estado.zonaAtual) return false;
  if (zi >= 0 && zonaBloqueadaLancamento(ZONAS[zi])) return false;
  if (zi !== -1 && !estado.zonas[zi]?.liberada) return false;
  if (ZONAS[zi]?.evento) return false;
  if (ZONAS[zi]?.instancia) return false;
  estado.instancia = null;
  restaurarParty(estado);
  if (estado.evento?.ativo) estado.evento = null;
  estado.campo.querChefe = false;
  estado.campo.ondas = null;
  if (ilhaDaZona(zi) !== ilhaDaZona(estado.zonaAtual)) {
    estado.viagem = { de: estado.zonaAtual, destino: zi, t: 0, dur: TEMPO_VIAGEM };
    if (ev) ev.push({ tipo: 'zarpou', zona: zi });
    return true;
  }
  estado.viagem = null;
  estado.zonaAtual = zi;
  if (ev) ev.push({ tipo: 'mudouZona', zona: zi });
  return true;
}

export const RECOMPENSA_DIARIA_CHEFE = { cristais: 0, berriesX: 15 };

function hojeLocal() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function diariasChefe(estado) {
  const hoje = hojeLocal();
  if (estado.diariasChefe?.dia !== hoje) estado.diariasChefe = { dia: hoje, feitos: [] };
  return estado.diariasChefe;
}

function cumprirDiariaChefe(estado, zi, e, ev) {
  const d = diariasChefe(estado);
  const id = ZONAS[zi].id;
  if (d.feitos.includes(id)) return;
  d.feitos.push(id);
  const berries = Math.round(e.berries * RECOMPENSA_DIARIA_CHEFE.berriesX);
  estado.berries += berries;
  if (RECOMPENSA_DIARIA_CHEFE.cristais) ganharCristais(estado, RECOMPENSA_DIARIA_CHEFE.cristais, 'diaria', ev);
  ev.push({ tipo: 'diariaCumprida', id: e.id, berries });
}

export const RECOMPENSA_SEMANAL = { cristais: 1, berriesX: 40 };

export function semanaLocal() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function semanaisChefe(estado) {
  const semana = semanaLocal();
  if (estado.semanaisChefe?.semana !== semana) estado.semanaisChefe = { semana, feitos: [] };
  return estado.semanaisChefe;
}

export function semanalDisponivel(estado, zi) {
  const z = ZONAS[zi];
  if (z?.semanal === undefined) return false;
  return z.semanal === new Date().getDay() && !semanaisChefe(estado).feitos.includes(z.id);
}

export function nivelSemanal(estado, heroi = null) {
  if (heroi) return estado.tripulantes[heroi]?.nivel ?? 1;
  return Math.max(1, ...estado.party.map((id) => estado.tripulantes[id]?.nivel ?? 1));
}

export function heroiPadraoColiseu(estado) {
  return [...estado.party].sort((a, b) => (estado.tripulantes[b]?.nivel ?? 1) - (estado.tripulantes[a]?.nivel ?? 1))[0];
}

function restaurarParty(estado) {
  const antes = estado.partyAntesColiseu;
  if (!antes) return;
  delete estado.partyAntesColiseu;
  const volta = antes.filter((id) => estado.tripulantes[id]?.obtido);
  if (volta.length) estado.party = volta;
}

export function entrarSemanal(estado, zi, dif, ev, heroi = null) {
  if (!semanalDisponivel(estado, zi) || estado.zonaAtual === zi) return false;
  const d = DIFICULDADES_SEMANAIS[dif];
  heroi ??= heroiPadraoColiseu(estado);
  if (!d || !estado.tripulantes[heroi]?.obtido) return false;
  const nvHeroi = nivelSemanal(estado, heroi);
  if (nvHeroi < d.req) return false;
  const z = ZONAS[zi];
  const nv = Math.max(d.nivel[0], Math.min(d.nivel[1], nvHeroi));
  z.chefe.nivel = nv;
  z.nivel = [nv, nv];
  z.forcaChefe = forcaColiseu(d, z.id);
  z.chefe.tempo = d.tempo ?? 240;
  estado.partyAntesColiseu ??= [...estado.party];
  estado.party = [heroi];
  curarTodos(estado);
  const atual = ZONAS[estado.zonaAtual];
  estado.instancia = { de: atual?.instancia ? (estado.instancia?.de ?? 0) : estado.zonaAtual };
  estado.semanalDif = dif;
  if (estado.evento?.ativo) estado.evento = null;
  estado.campo.ondas = null;
  estado.campo.querChefe = true;
  if (estado.zonas[zi]) estado.zonas[zi].liberada = true;
  estado.viagem = { de: estado.zonaAtual, destino: zi, t: 0, dur: TEMPO_VIAGEM };
  registrarProgressoDiaria(estado, 'coliseu', 1);
  if (ev) ev.push({ tipo: 'zarpou', zona: zi });
  return true;
}

function cumprirSemanal(estado, zi, e, ev) {
  const s = semanaisChefe(estado);
  const id = ZONAS[zi].id;
  if (s.feitos.includes(id)) return;
  s.feitos.push(id);
  const d = DIFICULDADES_SEMANAIS[estado.semanalDif ?? 0] ?? DIFICULDADES_SEMANAIS[0];
  const berries = Math.round(e.berries * RECOMPENSA_SEMANAL.berriesX);
  estado.berries += berries;
  ganharCristais(estado, RECOMPENSA_SEMANAL.cristais, 'semanal', ev);
  const moedas = MOEDAS_CHEFE_BASE * d.moedas;
  estado.moedasChefe = (estado.moedasChefe ?? 0) + moedas;
  estado.tokensColiseu = (estado.tokensColiseu ?? 0) + TOKENS_POR_CHEFE_DO_DIA;
  let item = null;
  if (aleatorio(estado) < d.chance) {
    const raridade = escolherPorPeso(estado, Object.entries(d.raridades), ([, p]) => p)[0];
    const heroi = INIMIGOS[e.id]?.heroi;
    const exclusivas = d.exclusivo && heroi ? Object.keys(BASES).filter((k) => BASES[k].heroi === heroi) : [];
    const base = exclusivas.length ? escolher(estado, exclusivas) : null;
    item = gerarItem(estado, zi, true, base, raridade, e.id);
    if (estado.inventario.length < (estado.bauCapacidade ?? BAU.inicial)) estado.inventario.push(item);
    else { estado.berries += valorVenda(item); item = { ...item, vendido: true }; }
  }
  estado.semanalDif = null;
  ev.push({ tipo: 'semanalCumprida', id: e.id, berries, moedas, tokens: TOKENS_POR_CHEFE_DO_DIA, dif: d.nome,
    item: item && { base: item.base, raridade: item.raridade, vendido: item.vendido } });
}

export function lojaColiseu(estado) {
  const semana = semanaLocal();
  if (estado.lojaColiseu?.semana !== semana) estado.lojaColiseu = { semana, compras: {} };
  return estado.lojaColiseu;
}

export function ofertasColiseu(estado) {
  const L = LOJA_COLISEU;
  const lista = [];
  for (const { heroi } of CHEFES_SEMANAIS) {
    const t = estado.tripulantes[heroi];
    const nome = TRIPULANTES[heroi]?.nome ?? heroi;
    if (!t?.obtido) lista.push({ id: `contrato_${heroi}`, heroi, nome: `${L.contrato.nome}: ${nome}`, desc: 'Recruta o herói', custo: L.contrato.custo, limite: L.contrato.limite });
    else lista.push({ id: `frag_${heroi}`, heroi, nome: `${L.fragmentos.qtd} fragmentos: ${nome}`, desc: 'Para subir estrelas', custo: L.fragmentos.custo, limite: L.fragmentos.limite, fragmentos: L.fragmentos.qtd });
  }
  for (const g of L.gerais) lista.push({ ...g });
  const compras = lojaColiseu(estado).compras;
  for (const o of lista) o.resta = o.limite == null ? Infinity : o.limite - (compras[o.id] ?? 0);
  return lista;
}

export function comprarColiseu(estado, id, ev) {
  const o = ofertasColiseu(estado).find((x) => x.id === id);
  if (!o || o.resta <= 0 || (estado.moedasChefe ?? 0) < o.custo) return false;
  if (o.raridade && estado.inventario.length >= (estado.bauCapacidade ?? BAU.inicial)) return false;
  estado.moedasChefe -= o.custo;
  const loja = lojaColiseu(estado);
  loja.compras[id] = (loja.compras[id] ?? 0) + 1;
  let item = null;
  if (id.startsWith('contrato_')) {
    const t = estado.tripulantes[o.heroi];
    t.obtido = true;
    t.estrelas = Math.max(1, t.estrelas ?? 0);
  } else if (o.fragmentos) {
    estado.tripulantes[o.heroi].fragmentos = (estado.tripulantes[o.heroi].fragmentos ?? 0) + o.fragmentos;
  } else if (o.cristais) {
    ganharCristais(estado, o.cristais, 'loja', ev);
  } else if (o.raridade) {
    const nv = nivelSemanal(estado);
    const zi = zonaDoNivel(nv);
    item = gerarItem(estado, zi, true, null, o.raridade);
    estado.inventario.push(item);
  }
  ev?.push({ tipo: 'compraColiseu', id, nome: o.nome, custo: o.custo, item: item && { base: item.base, raridade: item.raridade } });
  return true;
}

function zonaDoNivel(nv) {
  let melhor = 0;
  ZONAS.forEach((z, i) => {
    const n = z.nivel?.[0] ?? 0;
    if (!z.instancia && n > 0 && n <= nv && n >= (ZONAS[melhor].nivel?.[0] ?? 0)) melhor = i;
  });
  return melhor;
}

export function podeComprarPecaColiseu(estado, base, g) {
  const grau = GRAUS_COLISEU[g];
  return Boolean(grau && BASES[base]?.coliseu) && (estado.tokensColiseu ?? 0) >= grau.custo
    && estado.inventario.length < (estado.bauCapacidade ?? BAU.inicial);
}

export function comprarPecaColiseu(estado, base, g, ev) {
  if (!podeComprarPecaColiseu(estado, base, g)) return null;
  const grau = GRAUS_COLISEU[g];
  estado.tokensColiseu -= grau.custo;
  const zi = zonaDoNivel(grau.nivel);
  const item = gerarItem(estado, zi, false, base, grau.raridade);
  item.nivelReq = grau.nivel;
  estado.inventario.push(item);
  ev?.push({ tipo: 'compraColiseu', id: base, nome: BASES[base].nome, custo: grau.custo, item: { base, raridade: item.raridade } });
  return item;
}

export function arenaLiberada(estado, zi) {
  const z = ZONAS[zi];
  if (!z?.arenaDe || zonaBloqueadaLancamento(z)) return false;
  const ultima = ZONAS.findLastIndex((x) => x.ilha === z.ilha && !x.instancia);
  const maior = Math.max(1, ...estado.party.map((id) => estado.tripulantes[id]?.nivel ?? 1));
  if (!estado.zonas[ultima]?.liberada || maior < (z.chefe?.nivel ?? 0)) return false;
  return !z.heroiChefe || cardCompleto(estado, z.heroiChefe);
}

export function entrarArena(estado, zi, ev) {
  if (!arenaLiberada(estado, zi) || estado.zonaAtual === zi) return false;
  const z = ZONAS[zi];
  const atual = ZONAS[estado.zonaAtual];
  const mesmaIlha = atual?.ilha === z.ilha && !atual.instancia;
  estado.instancia = { de: mesmaIlha ? estado.zonaAtual : ZONAS.findIndex((x) => x.ilha === z.ilha && !x.instancia) };
  if (estado.evento?.ativo) estado.evento = null;
  const c = estado.campo;
  c.ondas = null;
  c.querChefe = true;
  if (estado.zonas[zi]) estado.zonas[zi].liberada = true;
  if (!mesmaIlha && ilhaDaZona(zi) !== ilhaDaZona(estado.zonaAtual)) {
    estado.viagem = { de: estado.zonaAtual, destino: zi, t: 0, dur: TEMPO_VIAGEM };
    if (ev) ev.push({ tipo: 'zarpou', zona: zi });
    return true;
  }
  estado.viagem = null;
  estado.zonaAtual = zi;
  if (ev) ev.push({ tipo: 'mudouZona', zona: zi });
  return true;
}

const TEMPO_VIAGEM = 5;

function ilhaDaZona(zi) {
  return zi === -1 ? 'casa' : ZONAS[zi]?.ilha;
}

function navegar(estado, dt, ev) {
  const v = estado.viagem;
  v.t += dt;
  if (v.t < v.dur) return true;
  estado.viagem = null;
  estado.zonaAtual = v.destino;
  ev.push({ tipo: 'mudouZona', zona: v.destino });
  return false;
}

export function irAoBau(estado) {
  if (!estado.campo.bau) return false;
  estado.campo.irAoBau = true;
  return true;
}

function atualizarBau(estado, mapa, dt, ev) {
  const c = estado.campo;
  const zona = ZONAS[estado.zonaAtual];
  if (!zona || zona.evento || zona.instancia) return;
  c.timerBau = (c.timerBau ?? BAUS.intervalo) - dt;
  if (c.timerBau <= 0) {
    c.timerBau = BAUS.intervalo;
    if (!c.bau && aleatorio(estado) < BAUS.chance) {
      const pos = tileLivreLonge(estado, mapa, 10);
      if (pos) {
        c.bau = pos;
        ev.push({ tipo: 'bauSurgiu', x: pos.x, y: pos.y });
      }
    }
  }
  if (!c.bau) return;
  const lider = c.party[liderDaFila(estado)];
  if (!lider) return;
  const naTela = (o) => Math.abs(o.x - lider.x) <= VISAO_X && Math.abs(o.y - lider.y) <= VISAO_Y;
  if (!naTela(c.bau) || c.inimigos.some(naTela)) return;
  abrirBau(estado, c.bau, ev);
  c.bau = null;
}

function abrirBau(estado, pos, ev) {
  const premio = { x: pos.x, y: pos.y };
  premio.cristais = Number(escolherPorPeso(estado, Object.entries(PESO_GEMAS_BAU), ([, p]) => p)[0]);
  ganharCristais(estado, premio.cristais, 'bau', ev);
  ev.push({ tipo: 'bauAberto', ...premio });
}

export function gemasInvasaoHoje(estado, agora = new Date()) {
  const dia = hojeIsoLocal(agora);
  if (estado.invasoesDia?.dia !== dia) estado.invasoesDia = { dia, gemas: 0 };
  return estado.invasoesDia;
}

export function gemasInvasaoRestantes(estado, agora = new Date()) {
  return Math.max(0, LIMITE_GEMAS_INVASAO_DIA - gemasInvasaoHoje(estado, agora).gemas);
}

function atualizarEvento(estado, dt, ev) {
  const zona = ZONAS[estado.zonaAtual];
  const e = estado.evento;
  if (e?.ativo) {
    e.resta -= dt;
    if (e.resta <= 0) concluirEvento(estado, false, ev);
    return;
  }
  if (e && !e.ativo) {
    e.prazo -= dt;
    if (e.prazo <= 0) {
      estado.evento = null;
      ev.push({ tipo: 'eventoPerdido', zona: e.zona });
    }
    return;
  }
  if (!zona || zona.evento || zona.instancia) return;
  const alvo = EVENTOS.porIlha[zona.ilha];
  if (!alvo) return;
  estado.timerEvento = (estado.timerEvento ?? EVENTOS.intervalo) - dt;
  if (estado.timerEvento > 0) return;
  estado.timerEvento = EVENTOS.intervalo;
  if (aleatorio(estado) >= EVENTOS.chance) return;
  const zi = ZONAS.findIndex((z) => z.id === alvo);
  const [n0, n1] = zona.mobs ?? zona.nivel;
  estado.evento = { zona: zi, origem: estado.zonaAtual, mobs: [n0, n1], prazo: EVENTOS.prazoAceitar, ativo: false, abates: 0 };
  ev.push({ tipo: 'eventoInvasao', zona: zi, gemasDisponiveis: gemasInvasaoRestantes(estado) });
}

export function defenderEvento(estado, ev) {
  const e = estado.evento;
  if (!e || e.ativo) return false;
  estado.zonas[e.zona].liberada = true;
  estado.zonas[e.zona].abates = 0;
  e.ativo = true;
  e.resta = EVENTOS.duracao;
  e.abates = 0;
  estado.zonaAtual = e.zona;
  estado.campo.querChefe = false;
  ev?.push({ tipo: 'mudouZona', zona: e.zona });
  return true;
}

export function concluirEvento(estado, venceu, ev, agora = new Date()) {
  const e = estado.evento;
  if (!e) return;
  estado.evento = null;
  if (venceu) {
    const cristais = Math.min(GEMAS_INVASAO, gemasInvasaoRestantes(estado, agora));
    if (cristais > 0) {
      gemasInvasaoHoje(estado, agora).gemas += cristais;
      ganharCristais(estado, cristais, 'evento', ev);
    }
    const bauIlha = darBauDaIlha(estado, e.origem);
    let item = null;
    if (!bauIlha) {
      item = gerarItem(estado, e.origem, true);
      estado.inventario.push(item);
    }
    const zona = ZONAS[e.origem];
    const [n0, n1] = zona.mobs ?? zona.nivel;
    const xp = xpDoAbate(Math.round((n0 + n1) / 2)) * 60;
    ganharXp(estado, xp, ev, { faixa: faixaDaCacada(e.origem), teto: false });
    ev.push({ tipo: 'eventoVencido', zona: e.zona, cristais, xp, item: item && { base: item.base, raridade: item.raridade }, bau: bauIlha && { set: bauIlha.set, grau: bauIlha.grau } });
  } else {
    ev.push({ tipo: 'eventoFalhou', zona: e.zona });
  }
  estado.zonaAtual = e.origem;
  ev.push({ tipo: 'mudouZona', zona: e.origem });
}

export function andarNaIlha(estado, dx, dy) {
  if (estado.zonaAtual !== -1) return false;
  const c = estado.campo;
  const mapa = mapaDaZona(-1);
  const fila = estado.party.slice(0, 1).map((id) => c.party[id]).filter(Boolean);
  const lider = fila[0];
  if (!lider || lider.mov) return false;
  const z = andarDe(lider);
  const nx = lider.x + dx;
  const ny = lider.y + dy;
  lider.dir = direcao(dx, dy, lider.dir);
  if (!livreNoAndar(mapa, nx, ny, z)) return false;
  if (fila.slice(1).some((p) => andarDe(p) === z && p.x === nx && p.y === ny && p !== fila[1])) return false;
  const escada = escadaEm(mapa, nx, ny, z);
  if (escada) {
    const vagas = vagasPerto(mapa, escada, fila.length);
    fila.forEach((p, k) => {
      const v = vagas[k] ?? escada;
      p.x = v.x;
      p.y = v.y;
      p.z = escada.z;
      p.mov = null;
    });
    return true;
  }
  const dur = 0.22;
  let alvo = { x: nx, y: ny, z };
  for (const p of fila) {
    const antes = { x: p.x, y: p.y, z: andarDe(p) };
    if (antes.x === alvo.x && antes.y === alvo.y && antes.z === alvo.z) break;
    p.dir = direcao(alvo.x - p.x, alvo.y - p.y, p.dir);
    p.mov = antes.z === alvo.z ? { dx: p.x - alvo.x, dy: p.y - alvo.y, t: 0, dur } : null;
    p.x = alvo.x;
    p.y = alvo.y;
    p.z = alvo.z;
    alvo = antes;
  }
  return true;
}

function vagasPerto(mapa, de, n) {
  const vagas = [];
  const visto = new Set([`${de.x},${de.y}`]);
  const fila = [de];
  for (let k = 0; k < fila.length && vagas.length < n && k < 400; k++) {
    const p = fila[k];
    if (!escadaEm(mapa, p.x, p.y, de.z)) vagas.push(p);
    for (const [dx, dy] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) {
      const q = { x: p.x + dx, y: p.y + dy };
      if (visto.has(`${q.x},${q.y}`) || !livreNoAndar(mapa, q.x, q.y, de.z)) continue;
      visto.add(`${q.x},${q.y}`);
      fila.push(q);
    }
  }
  return vagas;
}
