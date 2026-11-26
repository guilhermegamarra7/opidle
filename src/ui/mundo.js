import { TRIPULANTES } from '../dados/tripulacao.js';
import { INIMIGOS, ZONAS, DEPOT } from '../dados/mundo.js';
import { mapaDaZona } from '../motor/mapa.js';

const especiaisDe = (tipo) => tipo?.especiais ?? (tipo?.especial ? [tipo.especial] : []);
import { andarDe, escadaEm, livresLobby, caminhoLobby, andaresVisiveis } from '../motor/lobby.js';
import { statsEfetivos, outfitAtual } from '../motor/habilidades.js';
import { HABILIDADES, DOTS } from '../dados/habilidades.js';
import { BASES, RARIDADES_ITEM } from '../dados/itens.js';

const COR_RARIDADE = Object.fromEntries(Object.entries(RARIDADES_ITEM).map(([k, r]) => [k, r.cor]));

const T = 32;
export let VISAO_W = 15;
export let VISAO_H = 11;
let ESCALA = 2;
const MS_FRAME_EFEITO = 90;
const OUTFIT_NAVIO = 1189;
const MS_TEXTO = 1000;

const EFEITO = {
  golpeRecebido: 1774,
  ko: 1025,
  abate: 1606,
  sumiu: 1606,
  surgiu: 956,
  surgiuChefe: 1069,
  cura: 1880,
  revive: 9,
  reagrupou: 1883,
};

const COR = {
  dano: '#ff4b3a',
  critico: '#ffd93d',
  recebido: '#ff9a3d',
  cura: '#6bff7e',
  berries: '#f4c542',
  habilidade: '#ff9a2a',
  fala: '#ffb347',
  esquiva: '#cfe0ff',
  veneno: '#b967ff',
  queima: '#ff6b2b',
};

function corVida(fracao) {
  if (fracao > 0.92) return '#00c000';
  if (fracao > 0.6) return '#60c060';
  if (fracao > 0.3) return '#c0c000';
  if (fracao > 0.08) return '#c03030';
  return '#c00000';
}

export function criarMundo(canvas, atlas, onInteragir) {
  function ajustarTamanho() {
    const r = canvas.getBoundingClientRect();
    const w = Math.max(320, Math.round(r.width));
    const h = Math.max(240, Math.round(r.height));
    if (canvas.width === w && canvas.height === h) return;
    canvas.width = w;
    canvas.height = h;
    VISAO_W = w / (T * ESCALA);
    VISAO_H = h / (T * ESCALA);
  }
  ajustarTamanho();
  new ResizeObserver(ajustarTamanho).observe(canvas);
  const ctx = canvas.getContext('2d');
  const imagens = new Map();
  let efeitos = [];
  let misseis = [];
  let ocultos = {};
  let textos = [];
  let loot = [];
  let avisos = [];
  let zonaCache = -999;
  let chaoCanvas = null;
  let ultimaCamX = 0;
  let ultimaCamY = 0;
  let ultimoEstado = null;

  canvas.addEventListener('click', (ev) => {
    if (!ultimoEstado) return;
    const rect = canvas.getBoundingClientRect();
    const escalaX = canvas.width / rect.width / ESCALA;
    const escalaY = canvas.height / rect.height / ESCALA;
    const clickCanvasX = (ev.clientX - rect.left) * escalaX;
    const clickCanvasY = (ev.clientY - rect.top) * escalaY;
    const mundoX = (clickCanvasX + ultimaCamX) / T;
    const mundoY = (clickCanvasY + ultimaCamY) / T;

    const bau = ultimoEstado.campo.bau;
    if (ultimoEstado.zonaAtual !== -1) {
      if (bau && Math.hypot(mundoX - (bau.x + 0.5), mundoY - (bau.y + 0.5)) <= 1.5) {
        onInteragir?.('bauMapa');
        texto('A caminho do baú!', COR.fala, bau.x * T + T / 2, bau.y * T - 10, 0, false, true);
        return;
      }
      const mob = (ultimoEstado.campo.inimigos || []).filter((e) => e.hp > 0)
        .map((e) => [e, Math.hypot(mundoX - (e.x + 0.5), mundoY - (e.y + 0.5))])
        .filter(([, d]) => d <= 1.2).sort((a, b) => a[1] - b[1])[0]?.[0];
      if (mob) onInteragir?.(`mob:${mob.id}:${mob.chefe ? 1 : 0}`);
      return;
    }
    const mapa = mapaDaZona(-1);
    for (const est of (mapa.estacoes || [])) {
      const r = est.rect;
      const dentroRect = r && mundoX >= r.x && mundoX < r.x + r.w && mundoY >= r.y && mundoY < r.y + r.h;
      if (dentroRect || Math.hypot(mundoX - (est.x + 0.5), mundoY - (est.y + 0.5)) <= 1.3) {
        onInteragir?.(est.id);
        return;
      }
    }
    for (const npc of (mapa.npcs || [])) {
      if (Math.hypot(mundoX - (npc.x + 0.5), mundoY - (npc.y + 0.5)) <= 1.3) {
        if (npc.fala) {
          const pt = centroTile(npc.x, npc.y);
          texto(npc.fala, COR.fala, pt.x, pt.y - 36, 0, false, true);
        }
        return;
      }
    }
  });

  canvas.addEventListener('mousemove', (ev) => {
    const bau = ultimoEstado?.campo?.bau;
    if (!bau || ultimoEstado.zonaAtual === -1) { canvas.style.cursor = ''; return; }
    const rect = canvas.getBoundingClientRect();
    const mx = ((ev.clientX - rect.left) * (canvas.width / rect.width / ESCALA) + ultimaCamX) / T;
    const my = ((ev.clientY - rect.top) * (canvas.height / rect.height / ESCALA) + ultimaCamY) / T;
    canvas.style.cursor = Math.hypot(mx - bau.x - 0.5, my - bau.y - 0.5) <= 1.5 ? 'pointer' : '';
  });

  const ZOOMS_COMBATE = [1, 1.25, 1.5, 2, 2.5, 3];
  let zoomCombate = 1.5;
  let zoomIlha = 1.5;
  try { zoomCombate = Number(localStorage.getItem('opidle_zoom_combate')) || 1.5; } catch { zoomCombate = 1.5; }
  canvas.addEventListener('wheel', (ev) => {
    if (!ultimoEstado || ultimoEstado.zonaAtual === -1) return;
    ev.preventDefault();
    let i = ZOOMS_COMBATE.indexOf(zoomCombate);
    if (i < 0) i = 2;
    i = Math.max(0, Math.min(ZOOMS_COMBATE.length - 1, i + (ev.deltaY > 0 ? -1 : 1)));
    zoomCombate = ZOOMS_COMBATE[i];
    try { localStorage.setItem('opidle_zoom_combate', String(zoomCombate)); } catch {}
  }, { passive: false });

  canvas.addEventListener('wheel', (ev) => {
    if (!ultimoEstado || ultimoEstado.zonaAtual !== -1) return;
    ev.preventDefault();
    const z = zoomIlha * (ev.deltaY > 0 ? 0.9 : 1.1);
    zoomIlha = Math.max(0.5, Math.min(2.2, z));
  }, { passive: false });

  const falhas = new Map();
  function carregar(src, im) {
    im.onerror = () => {
      const n = (falhas.get(src) ?? 0) + 1;
      falhas.set(src, n);
      if (n <= 4) setTimeout(() => { if (imagens.get(src) === im) imagens.delete(src); }, 1500 * 2 ** n);
    };
    const n = falhas.get(src);
    im.src = n ? `${src}?t=${n}` : src;
  }
  function img(src) {
    let im = imagens.get(src);
    if (!im) {
      im = new Image();
      imagens.set(src, im);
      carregar(src, im);
    } else if (!im.src) {
      carregar(src, im);
    }
    return im.complete && im.naturalWidth ? im : null;
  }

  const fila = [];
  let ativos = 0;
  function bombear() {
    while (ativos < 24 && fila.length) {
      const [src, im] = fila.shift();
      if (im.src || imagens.get(src) !== im) continue;
      ativos++;
      const fim = () => { ativos--; bombear(); };
      im.addEventListener('load', fim, { once: true });
      im.addEventListener('error', fim, { once: true });
      carregar(src, im);
    }
  }
  function precarregar(src) {
    if (imagens.has(src)) return;
    const im = new Image();
    imagens.set(src, im);
    fila.push([src, im]);
  }
  for (const [lt, def] of Object.entries(atlas.outfits)) {
    precarregar(`assets/outfits/${lt}.png`);
    for (const g of Object.keys(def.golpes ?? {})) precarregar(`assets/outfits/${lt}.${g}.png`);
  }
  for (const id of Object.keys(atlas.efeitos)) precarregar(`assets/efeitos/${id}.png`);
  for (const id of Object.keys(atlas.misseis)) precarregar(`assets/misseis/${id}.png`);
  for (const id of Object.keys(atlas.itens)) precarregar(`assets/itens/${id}.png`);
  for (const id of atlas.chao) precarregar(`assets/chao/${id}.png`);
  bombear();

  function chaoDaZona(zi) {
    const mapa = mapaDaZona(zi);
    if (mapa.lobby) return img(`assets/mapas/${mapa.lobby}_fundo.png`);
    if (mapa.real) return img(`assets/mapas/${mapa.real}_chao.png`);
    if (zonaCache === zi && chaoCanvas?.pronto) return chaoCanvas;
    const defZona = zi === -1 ? DEPOT : (ZONAS[zi] ?? ZONAS[0]);
    const c = document.createElement('canvas');
    c.width = mapa.w * T;
    c.height = mapa.h * T;
    const g = c.getContext('2d');
    g.filter = defZona?.mapa?.tom ?? 'none';
    let pronto = true;
    for (let y = 0; y < mapa.h; y++) {
      for (let x = 0; x < mapa.w; x++) {
        const tile = img(`assets/chao/${mapa.chao[y * mapa.w + x]}.png`);
        if (tile) g.drawImage(tile, x * T, y * T);
        else pronto = false;
      }
    }
    c.pronto = pronto;
    zonaCache = zi;
    chaoCanvas = c;
    return c;
  }

  function posicao(ent, alfa) {
    let x = ent.x * T;
    let y = ent.y * T;
    let andando = false;
    let progresso = 1;
    if (ent.mov) {
      progresso = Math.min(1, (ent.mov.t + alfa) / ent.mov.dur);
      x += ent.mov.dx * T * (1 - progresso);
      y += ent.mov.dy * T * (1 - progresso);
      andando = progresso < 1;
    }
    return { x, y, andando, progresso };
  }

  function centroTile(x, y) {
    return { x: x * T + T / 2, y: y * T + T / 2 };
  }

  function efeito(id, px, py, atraso = 0, escala = 1, chao = false, filtro = null, ms = MS_FRAME_EFEITO) {
    const def = atlas.efeitos[id];
    if (!def) return;
    const ef = { id, px, py, inicio: performance.now() + atraso, def, escala, chao, filtro, ms };
    efeitos.push(ef);
    return ef;
  }

  function desenharEfeitos(lista, agora) {
    return lista.filter((ef) => {
      let quadro = Math.floor((agora - ef.inicio) / (ef.ms ?? MS_FRAME_EFEITO));
      if (quadro < 0) return true;
      if (quadro >= ef.def.fases) {
        if (!ef.segura || agora - ef.inicio >= ef.def.fases * (ef.ms ?? MS_FRAME_EFEITO) + ef.segura) return false;
        quadro = ef.def.fases - 1;
      }
      const folha = img(`assets/efeitos/${ef.id}.png`);
      if (folha) {
        const r = ef.def.res ?? 1;
        const w = ef.def.w * ef.escala;
        const h = ef.def.h * ef.escala;
        const x = Math.round(ef.px - w / 2);
        const y = Math.round(ef.py - h / 2);
        if (ef.espelho || ef.filtro) ctx.save();
        if (ef.filtro) ctx.filter = ef.filtro;
        if (ef.espelho) {
          ctx.translate(ef.espelho === 'x' ? 2 * x + w : 0, ef.espelho === 'y' ? 2 * y + h : 0);
          ctx.scale(ef.espelho === 'x' ? -1 : 1, ef.espelho === 'y' ? -1 : 1);
        }
        ctx.drawImage(folha, quadro * ef.def.w * r, 0, ef.def.w * r, ef.def.h * r, x, y, w, h);
        if (ef.espelho || ef.filtro) ctx.restore();
      }
      return true;
    });
  }

  function direcaoDe(dx, dy) {
    if (!dx && !dy) return undefined;
    if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? 1 : 3;
    return dy > 0 ? 2 : 0;
  }

  function efeitoNaLinha(ids, ox, oy, dir, ms = MS_FRAME_EFEITO, filtro = null, desvio = null, atraso = 0) {
    const id = typeof ids[dir] === 'string' ? ids[dir] : Math.abs(ids[dir]);
    const def = atlas.efeitos[id];
    if (!def) return null;
    const o = centroTile(ox, oy);
    const [vx, vy] = [[0, -1], [1, 0], [0, 1], [-1, 0]][dir];
    const meio = (vx ? def.w : def.h) / 2;
    const [dx, dy] = desvio ?? [0, 0];
    efeito(id, o.x + vx * meio + dx, o.y + vy * meio + dy, atraso, 1, false, filtro, ms);
    if (ids[dir] < 0) efeitos[efeitos.length - 1].espelho = vx ? 'x' : 'y';
  }

  function texto(conteudo, cor, px, py, atraso = 0, grande = false, fala = false) {
    textos.push({ conteudo, cor, px, py, inicio: performance.now() + atraso, grande, fala });
  }

  function magiaDeChefe(estado, esp, ox, oy, x, y) {
    const hab = esp?.hab && HABILIDADES[esp.hab];
    if (!hab) return false;
    const base = { tipo: 'habilidade', hab: esp.hab, de: null, ox, oy, x, y, dir: direcaoDe(x - ox, y - oy) ?? 2 };
    const alvos = [{ x, y }];
    if (hab.impacto) {
      magia(estado, { ...base, previa: true });
      setTimeout(() => magia(estado, { ...base, impacto: true, alvos }), hab.impacto * 1000);
    } else {
      magia(estado, { ...base, alvos });
    }
    return true;
  }

  let nevoas = [];
  let tremor = null;
  const knockups = new Map();
  function magia(estado, e) {
    const base = HABILIDADES[e.hab];
    if (!base) return;
    const hab = e.variante && base.variante ? { ...base, ...base.variante } : base;
    const c = estado.campo;
    const lancador = c.party[e.de] ? centroTile(c.party[e.de].x, c.party[e.de].y) : centroTile(e.ox, e.oy);
    if (!e.impacto) texto(hab.nome, COR.fala, lancador.x, lancador.y - 40, 0, false, true);
    const centro = centroTile(e.x, e.y);
    const dir = e.dir ?? (e.ox === undefined ? undefined : direcaoDe(e.x - e.ox, e.y - e.oy));
    const fe = hab.filtroEfeito ?? null;
    const msEf = hab.msEfeito ?? MS_FRAME_EFEITO;
    if (hab.efeitoDir && dir !== undefined && !e.impacto) {
      efeitoNaLinha(hab.efeitoDir, e.ox, e.oy, dir, msEf, fe, hab.desvioDir?.[dir]);
      const ef = atlas.efeitos[typeof hab.efeitoDir[dir] === 'string' ? hab.efeitoDir[dir] : Math.abs(hab.efeitoDir[dir])];
      if (hab.ocultaDir?.[dir] && ef && c.party[e.de]) ocultos[e.de] = performance.now() + ef.fases * msEf;
    }
    const def = atlas.efeitos[hab.efeito];
    const doCentro = def && def.w >= 128 && !hab.efeitoDir?.includes(hab.efeito);
    const escala = (hab.escalaEfeito ?? 1) * (hab.raio && e.raio > hab.raio ? e.raio / hab.raio : 1);
    if (!e.impacto && hab.oculta && c.party[e.de]) ocultos[e.de] = performance.now() + hab.oculta * 1000;
    if (!e.impacto && hab.efeitoNoHeroi && c.party[e.de]) {
      const v = hab.efeitoNoHeroi;
      const quem = c.party[e.de];
      const [dx, dy] = v.desvio ?? [0, 0];
      setTimeout(() => {
        const o = centroTile(quem.x, quem.y);
        efeito(v.efeito, o.x + dx, o.y + dy, 0, 1, false, null, v.ms ?? MS_FRAME_EFEITO);
      }, v.apos ?? 0);
    }
    if (!e.impacto && hab.alma && c.party[e.de]) {
      const v = hab.alma;
      const alvo = c.inimigos.find((i) => i.uid === c.alvo);
      if (alvo) {
        const o = centroTile(alvo.x, alvo.y);
        const d = direcaoDe(alvo.x - c.party[e.de].x, alvo.y - c.party[e.de].y) ?? 2;
        const t0 = performance.now() + (v.atraso ?? 0);
        const anda = (de, para, dir, inicio, dur) => misseis.push({ efeito: v.efeitos[dir], anima: v.ms ?? 100, origem: de, alvo: para, inicio, dur });
        anda(lancador, o, d, t0, v.ida);
        anda(o, { x: o.x + 0.01, y: o.y }, d, t0 + v.ida, v.fica);
        anda(o, lancador, (d + 2) % 4, t0 + v.ida + v.fica, v.volta);
      }
    }
    if (!e.impacto && hab.voos) {
      const t0 = performance.now();
      for (const v of hab.voos) {
      misseis.push({ efeito: v.efeitoDir ? v.efeitoDir[dirLanc] : v.efeito, quadro: v.quadro ?? 0, anima: v.anima, origem: { x: lancador.x + v.de[0], y: lancador.y + v.de[1] },
          alvo: { x: lancador.x + v.para[0], y: lancador.y + v.para[1] }, inicio: t0 + (v.inicio ?? 0), dur: v.dur });
      }
    }
    if (!e.impacto && hab.salto && c.party[e.de]) {
      const sl = hab.salto;
      const t0 = performance.now();
      saltos[e.de] = { inicio: t0, dur: sl.pontos ? sl.pontos.at(-1)[0] : sl.dur, altura: sl.altura, pontos: sl.pontos, fantasma: sl.fantasma, volta: sl.volta };
      for (const ms of sl.aneis?.em ?? []) efeito(sl.aneis.efeito, lancador.x, lancador.y - alturaSalto(saltos[e.de], ms), ms, 1, false, null, sl.aneis.ms ?? MS_FRAME_EFEITO);
      for (const q of sl.queda ?? []) efeito(q.efeito, lancador.x + (q.dx ?? 0), lancador.y + (q.dy ?? 0), sl.dur, q.escala ?? 1, false, null, q.ms ?? MS_FRAME_EFEITO);
    }
    if (hab.tremor && !e.previa) tremor = { fim: performance.now() + hab.tremor.dur, dur: hab.tremor.dur, forca: hab.tremor.forca };
    if (!e.impacto && hab.nevoa) nevoas.push({ ...hab.nevoa, inicio: performance.now() + (hab.nevoa.ini ?? 0), dur: hab.nevoa.dur });
    const el = hab.efeitoLancador;
    if (!e.impacto && el) {
      const ms = el.ms ?? MS_FRAME_EFEITO;
      for (const r of el.repete ?? []) efeito(el.efeito, lancador.x + (el.dx ?? 0), lancador.y + (el.dy ?? 0), r, el.escala ?? 1, !!el.chao, null, ms);
      const ef = efeito(el.efeito, lancador.x + (el.dx ?? 0), lancador.y + (el.dy ?? 0), el.atraso ?? 0, el.escala ?? 1, !!el.chao, null, ms);
      if (ef && el.de) ef.inicio -= el.de * ms;
      if (ef && el.esconde && c.party[e.de]) ocultos[e.de] = ef.inicio + ef.def.fases * ms;
    }
    if (!e.impacto && hab.garras && c.party[e.de]) {
      const g = hab.garras;
      const quem = c.party[e.de];
      const d = e.dir ?? quem.dir;
      const [vx, vy] = [[0, -1], [1, 0], [0, 1], [-1, 0]][d];
      for (const [tras, lado] of g.posicoes) {
        const ox = quem.x - vx * tras - vy * lado;
        const oy = quem.y - vy * tras + vx * lado;
        efeitoNaLinha(g.efeitoDir, ox, oy, d, g.ms ?? MS_FRAME_EFEITO, null, g.desvio?.[d], g.atraso ?? 0);
      }
    }
    if (!e.impacto && hab.vooDir && dir !== undefined) {
      const v = hab.vooDir;
      misseis.push({ efeito: v.efeitos[dir], quadro: 0, anima: v.anima ?? MS_FRAME_EFEITO, uma: true, origem: lancador, alvo: centro, inicio: performance.now(), dur: v.dur });
      if (v.explode) efeito(v.explode, centro.x, centro.y, v.dur);
    }
    const dirLanc = c.party[e.de]?.dir ?? 2;
    if (!e.impacto && hab.efeitoMao) {
      const [mx, my] = hab.efeitoMao.porDir[dirLanc];
      efeito(hab.efeitoMao.efeito, lancador.x + mx, lancador.y + my, 0, 1, false, null, hab.efeitoMao.ms ?? MS_FRAME_EFEITO);
    }
    if (!e.impacto && hab.voo) {
      const v = hab.voo;
      const [cx, cy] = v.chega ?? [0, 0];
      const [ox, oy] = v.deDir ? v.deDir[dirLanc] : [v.dx ?? 0, v.dy ?? 0];
      misseis.push({ efeito: v.efeitoDir ? v.efeitoDir[dirLanc] : v.efeito, quadro: v.quadro ?? 0, anima: v.anima, origem: { x: lancador.x + ox, y: lancador.y + oy },
        alvo: { x: centro.x + cx, y: centro.y + cy }, inicio: performance.now() + (v.inicio ?? 0), dur: v.dur });
    }
    if (e.impacto && hab.efeitoImpacto) efeito(hab.efeitoImpacto, centro.x, centro.y);
    const eid = hab.efeitoImpactoDir;
    if (e.impacto && eid && c.party[e.de]) {
      const q = c.party[e.de];
      const d = direcaoDe(e.x - q.x, e.y - q.y) ?? q.dir;
      const o = centroTile(q.x, q.y);
      const [vx, vy] = [[0, -1], [1, 0], [0, 1], [-1, 0]][d];
      const av = hab.avancoImpacto ?? 24;
      efeito(eid[d], o.x + vx * av, o.y + vy * av, 0, 1, false, null, msEf);
    }
    if (e.impacto) for (const id of hab.chaoImpacto ?? []) efeito(id, centro.x, centro.y, 0, 1, true);
    if (!e.previa && !e.impacto && !hab.impacto && hab.efeitoCentro) efeito(hab.efeitoCentro, centro.x, centro.y, 0, 1, false, null, hab.msCentro ?? MS_FRAME_EFEITO);
    if (hab.rajada && !e.previa && !e.impacto) {
      const rj = hab.rajada;
      const lista = rj.misseis ?? [rj.missil];
      const d = dir ?? 2;
      const [vx, vy] = [[0, -1], [1, 0], [0, 1], [-1, 0]][d];
      const t0 = performance.now();
      for (let k = 0; k < rj.n; k++) {
        let px, py;
        if (rj.cone) {
          const f = 1 + Math.random() * (rj.cone - 1);
          const l = (Math.random() * 2 - 1) * Math.min(2, f * 0.6);
          px = lancador.x + (vx * f + vy * l) * T;
          py = lancador.y + (vy * f - vx * l) * T;
        } else if (rj.espalha > 1) {
          const ang = Math.random() * Math.PI * 2, r = (0.6 + Math.random() * (rj.espalha - 0.6)) * T;
          px = lancador.x + Math.cos(ang) * r; py = lancador.y + Math.sin(ang) * r;
        } else {
          px = centro.x + (Math.random() - 0.5) * T * (rj.espalha ?? 0.3); py = centro.y + (Math.random() - 0.5) * T * (rj.espalha ?? 0.3);
        }
        const espera = k * rj.cada;
        const origem = rj.queda ? { x: px + rj.queda[0], y: py + rj.queda[1] } : lancador;
        const dur = 60 * Math.hypot(px - origem.x, py - origem.y) / T + 90;
        misseis.push({ id: lista[k % lista.length], origem, alvo: { x: px, y: py }, inicio: t0 + espera, dur });
        const ef = rj.efeitos?.[Math.floor(Math.random() * rj.efeitos.length)] ?? rj.efeito;
        if (ef) efeito(ef, px, py, espera + dur);
      }
    }
    if (hab.knockup) for (const a of e.alvos ?? []) knockups.set(a.uid, { inicio: performance.now(), dur: hab.knockup * 1000 });
    if (e.impacto && base.pulso?.efeito) efeito(base.pulso.efeito, centro.x, centro.y, 0, base.pulso.escala ?? 1, false, fe, msEf);
    if (e.previa) {
      if (hab.efeitoCentro) efeito(hab.efeitoCentro, centro.x, centro.y, 0, 1, !!hab.centroChao, null, hab.msCentro ?? MS_FRAME_EFEITO);
      if (doCentro) efeito(hab.efeito, centro.x, centro.y, 0, escala, false, fe, msEf);
    }
    let atraso = hab.vooDir && !e.previa ? hab.vooDir.dur : 0;
    if (hab.missil && !e.previa) {
      const dist = Math.max(Math.abs(e.x - e.ox), Math.abs(e.y - e.oy));
      atraso = 60 * dist + 80;
      const sd = hab.saida?.[c.party[e.de]?.dir ?? 2];
      const deOnde = sd ? { x: lancador.x + sd[0], y: lancador.y + sd[1] } : lancador;
      if (hab.clarao) efeito(hab.clarao, deOnde.x, deOnde.y);
      misseis.push({ id: hab.missil, origem: deOnde, alvo: centro, inicio: performance.now(), dur: atraso, filtro: hab.filtroMissil });
      if (hab.missilVolta) misseis.push({ id: hab.missil, origem: centro, alvo: lancador, inicio: performance.now() + atraso, dur: hab.missilVolta * 1000, filtro: hab.filtroMissil, ...(hab.missilVoltaDe ? { id: hab.missilVoltaDe } : {}) });
    }
    if (!e.impacto) {
      for (const c of hab.chao ?? []) efeito(c.efeito, centro.x, centro.y, atraso + (c.atraso ?? 0), c.escala ?? 1, true);
      for (const c of hab.camadas ?? []) {
        const ef = efeito(c.efeito, centro.x + (c.dx ?? 0), centro.y + (c.dy ?? 0), atraso + (c.atraso ?? 0), c.escala ?? 1, !!c.chao, c.filtro ?? fe, c.ms ?? MS_FRAME_EFEITO);
        if (ef && c.segura) ef.segura = c.segura * 1000;
      }
      if (hab.efeitoCentroDir) {
        const d = dir ?? 2;
        const [dx, dy] = hab.desvioCentroDir?.[d] ?? [0, 0];
        efeito(hab.efeitoCentroDir[d], centro.x + dx, centro.y + dy, 0, 1, false, null, msEf);
      }
      const comp = hab.efeitoCompanheira && estado.campo.bichos?.find((b) => b.de === e.de && b.comp);
      if (comp) for (const id of hab.efeitoCompanheira) { const q = centroTile(comp.x, comp.y); efeito(id, q.x, q.y); }
      const dCam = dir ?? c.party[e.de]?.dir;
      if (hab.camadasDir && dCam !== undefined) {
        for (const q of hab.camadasDir[dCam] ?? []) {
          const ef = efeito(q.efeito, lancador.x + (q.dx ?? 0) * T, lancador.y + (q.dy ?? 0) * T, atraso + (q.atraso ?? 0), q.escala ?? 1, !!q.chao, fe, q.ms ?? MS_FRAME_EFEITO);
          if (ef && q.segura) ef.segura = q.segura * 1000;
        }
      }
      const ch = hab.chuva;
      for (let k = 0; ch && k < ch.n; k++) {
        const ang = Math.random() * Math.PI * 2;
        const dist = Math.random() * ch.raio * T;
        efeito(ch.efeitos[k % ch.efeitos.length], centro.x + Math.cos(ang) * dist, centro.y + Math.sin(ang) * dist,
          atraso + (k / ch.n) * ch.dur, ch.escala ?? 1, false, ch.filtros?.[k % ch.filtros.length] ?? fe);
      }
    }
    if (hab.flechas && !e.previa && !e.impacto && e.dir !== undefined) {
      const fl = hab.flechas;
      const [vx, vy] = [[0, -1], [1, 0], [0, 1], [-1, 0]][e.dir];
      const tiles = [];
      for (let f = 1; f <= (hab.comprimento ?? 4); f++) {
        const m = Math.min(hab.largura ?? 2, Math.ceil(f / 2));
        for (let l = -m; l <= m; l++) tiles.push({ x: e.ox + vx * f + vy * l, y: e.oy + vy * f - vx * l });
      }
      const destinos = (e.alvos ?? []).map((a) => ({ x: a.x, y: a.y, ja: true }));
      for (let k = 0; k < fl.n; k++) destinos.push(tiles[Math.floor(Math.random() * tiles.length)]);
      for (const d of destinos) {
        const espera = d.ja ? 0 : Math.random() * fl.espalha;
        const p = centroTile(d.x, d.y);
        const jit = d.ja ? [0, 0] : [(Math.random() - 0.5) * 16, (Math.random() - 0.5) * 16];
        const alvoPx = { x: p.x + jit[0], y: p.y + jit[1] };
        const voo = 50 * Math.max(Math.abs(d.x - e.ox), Math.abs(d.y - e.oy)) + 60;
        misseis.push({ id: fl.missil, origem: lancador, alvo: alvoPx, inicio: performance.now() + espera, dur: voo });
        efeito(fl.efeito, alvoPx.x, alvoPx.y, espera + voo, 1, true, null, fl.ms ?? MS_FRAME_EFEITO);
      }
    }
    if (e.previa) return;
    for (const a of e.alvos ?? []) {
      const p = centroTile(a.x, a.y);
      if (hab.choque && a.uid !== undefined) choques.set(a.uid, { ate: performance.now() + atraso + hab.choque.ms, inicio: performance.now() + atraso, filtro: hab.choque.filtro });
      if (def && def.w < 128 && !hab.flechas && !hab.efeitoDir?.includes(hab.efeito)) efeito(hab.efeito, p.x, p.y, atraso, hab.escalaEfeito ?? 1, false, hab.filtroHit ?? fe, msEf);
      if (hab.efeitoAlvoDir && dir !== undefined) efeito(hab.efeitoAlvoDir[dir], p.x, p.y, atraso, 1, false, fe, msEf);
      if (hab.efeitoAlvo) efeito(hab.efeitoAlvo, p.x, p.y, atraso + (hab.atrasoAlvo ?? 0), hab.escalaAlvo ?? 1, false, hab.filtroEfeitoAlvo ?? fe);
      if (a.dano !== undefined) texto(a.crit ? `${a.dano}!` : `${a.dano}`, a.crit ? COR.critico : COR.habilidade, p.x, p.y - 16, atraso, true);
    }
    if (e.alvos?.length && doCentro && !e.impacto) efeito(hab.efeito, centro.x, centro.y, atraso, escala, false, fe, msEf);
    const fan = hab.fantasminhas;
    const vooAte = (p) => {
      if (!fan || (p.x === lancador.x && p.y === lancador.y)) return 0;
      const dur = 60 * Math.hypot(p.x - lancador.x, p.y - lancador.y) / T + 120;
      misseis.push({ id: fan.missil, origem: lancador, alvo: p, inicio: performance.now(), dur });
      return dur;
    };
    if (fan && !e.impacto && fan.raio) {
      const q = c.party[e.de];
      for (const m of c.inimigos) if (q && Math.max(Math.abs(m.x - q.x), Math.abs(m.y - q.y)) <= fan.raio) vooAte(centroTile(m.x, m.y));
    }
    for (const cura of e.curas ?? []) {
      const p = c.party[cura.id] ? centroTile(c.party[cura.id].x, c.party[cura.id].y) : null;
      if (!p) continue;
      const chega = vooAte(p);
      efeito(hab.efeito, p.x, p.y, chega, 1, false, fe, msEf);
      texto(`+${cura.valor}`, COR.cura, p.x, p.y - 16, chega);
    }
    const pose = c.party[e.de]?.acao;
    const naPose = pose?.golpe === e.hab.split('.')[1] ? pose.impacto * 1000 : 0;
    if (hab.campo) return;
    for (const id of e.aliados ?? []) {
      const p = c.party[id] ? centroTile(c.party[id].x, c.party[id].y) : null;
      if (p) efeito(hab.efeito, p.x, p.y, naPose + vooAte(p), 1, false, fe, msEf);
    }
  }

  const inicioCampo = new Map();
  const choques = new Map();
  const saltos = {};
  function desenharCampos(c, agora, alfa) {
    for (const f of c.campos ?? []) {
      const hab = HABILIDADES[f.hab];
      const cfg = hab?.campo;
      const def = atlas.efeitos[hab?.efeito];
      const folha = def && img(`assets/efeitos/${hab.efeito}.png`);
      if (!folha) continue;
      if (!inicioCampo.has(f.uid)) inicioCampo.set(f.uid, agora - (f.dur - f.resta) * 1000);
      const inicio = inicioCampo.get(f.uid);
      const [l0, l1] = cfg.loop ?? [0, def.fases - 1];
      const saida = (def.fases - 1 - l1) * MS_FRAME_EFEITO;
      const fim = inicio + f.dur * 1000;
      const t = agora - inicio;
      let quadro;
      if (t < l0 * MS_FRAME_EFEITO) quadro = Math.floor(t / MS_FRAME_EFEITO);
      else if (agora < fim - saida) quadro = l0 + (Math.floor((t - l0 * MS_FRAME_EFEITO) / MS_FRAME_EFEITO) % (l1 - l0 + 1));
      else quadro = Math.min(def.fases - 1, l1 + 1 + Math.floor((agora - (fim - saida)) / MS_FRAME_EFEITO));
      const r = def.res ?? 1;
      const esc = cfg.escala ?? 1;
      const dono = f.segue ? c.party[f.de] : null;
      const p = dono ? posicao(dono, alfa) : centroTile(f.x, f.y);
      if (dono) {
        p.x += T / 2;
        p.y += T / 2;
      }
      ctx.save();
      ctx.globalAlpha = cfg.alfa ?? 0.55;
      ctx.drawImage(folha, quadro * def.w * r, 0, def.w * r, def.h * r,
        Math.round(p.x - (def.w * esc) / 2), Math.round(p.y - (def.h * esc) / 2), def.w * esc, def.h * esc);
      ctx.restore();
    }
    if (inicioCampo.size > (c.campos?.length ?? 0) + 8) {
      const vivos = new Set((c.campos ?? []).map((f) => f.uid));
      for (const uid of inicioCampo.keys()) if (!vivos.has(uid)) inicioCampo.delete(uid);
    }
  }

  function processar(estado, ev) {
    const c = estado.campo;
    const posParty = (id) => (c.party[id] ? centroTile(c.party[id].x, c.party[id].y) : null);
    for (const e of ev) {
      switch (e.tipo) {
        case 'ataque': {
          const g0 = TRIPULANTES[e.de].golpe;
          const golpe = { ...g0, ...(g0.porOutfit?.[outfitAtual(estado, e.de)] ?? {}) };
          const alvo = centroTile(e.x, e.y);
          let atraso = 0;
          if (golpe.missil) {
            const origem = centroTile(e.ox, e.oy);
            const sd = golpe.saida?.[c.party[e.de]?.dir ?? 2];
            if (sd) { origem.x += sd[0]; origem.y += sd[1]; }
            const dist = Math.max(Math.abs(e.x - e.ox), Math.abs(e.y - e.oy));
            atraso = 70 * dist + 60;
            misseis.push({ id: golpe.missil, origem, alvo, inicio: performance.now(), dur: atraso });
          }
          efeito(e.crit && golpe.efeitoCritico ? golpe.efeitoCritico : golpe.efeito, alvo.x, alvo.y, atraso, golpe.escala ?? 1, false, golpe.filtro ?? null);
          if (golpe.efeitoJunto) efeito(golpe.efeitoJunto, alvo.x, alvo.y, atraso);
          if (golpe.choque) choques.set(e.alvo, { ate: performance.now() + atraso + golpe.choque.ms, inicio: performance.now() + atraso, filtro: golpe.choque.filtro });
          if (e.imune) texto('Imune!', COR.esquiva, alvo.x, alvo.y - 16, atraso);
          else texto(e.crit ? `${e.dano}!` : `${e.dano}`, e.crit ? COR.critico : COR.dano, alvo.x, alvo.y - 16, atraso, e.crit);
          break;
        }
        case 'habilidade':
          magia(estado, e);
          break;
        case 'veneno': {
          const p = centroTile(e.x, e.y);
          texto(`${e.dano}`, e.dot === 'queima' ? COR.queima : e.dot === 'sangra' ? COR.dano : COR.veneno, p.x, p.y - 16);
          const jorro = HABILIDADES[e.hab]?.[e.dot]?.jorro;
          if (jorro) efeito(jorro, p.x, p.y);
          break;
        }
        case 'esquiva':
          texto(e.texto ?? 'Esquivou!', COR.esquiva, e.x * T + T / 2, e.y * T, 0, false, true);
          break;
        case 'refletido': {
          const p = centroTile(e.x, e.y);
          const missil = INIMIGOS[e.id]?.especial?.missil ?? INIMIGOS[e.id]?.golpe?.missil;
          if (missil) misseis.push({ id: missil, origem: centroTile(e.ox, e.oy), alvo: p, inicio: performance.now(), dur: 220 });
          efeito(EFEITO.golpeRecebido, p.x, p.y, 220);
          texto(`${e.dano}`, COR.habilidade, p.x, p.y - 16, 220, true);
          break;
        }
        case 'golpe': {
          const p = centroTile(e.x, e.y);
          const golpe = INIMIGOS[e.id]?.golpe;
          let atraso = 0;
          if (golpe?.missil && e.ox !== undefined) {
            const dist = Math.max(Math.abs(e.x - e.ox), Math.abs(e.y - e.oy));
            atraso = 70 * dist + 60;
            misseis.push({ id: golpe.missil, origem: centroTile(e.ox, e.oy), alvo: p, inicio: performance.now(), dur: atraso });
          }
          efeito(golpe?.efeito ?? EFEITO.golpeRecebido, p.x, p.y, atraso);
          texto(`${e.dano}`, COR.recebido, p.x, p.y - 16, atraso);
          break;
        }
        case 'especialInimigo': {
          const esp = especiaisDe(INIMIGOS[e.id])[e.k ?? 0];
          if (!esp) break;
          if (magiaDeChefe(estado, esp, e.ox, e.oy, e.x, e.y)) break;
          const origem = centroTile(e.ox, e.oy);
          if (e.forma === 'jato') {
            const fim = centroTile(e.x, e.y);
            if (esp.missil) misseis.push({ id: esp.missil, origem, alvo: fim, inicio: performance.now(), dur: 320 });
            e.linha.forEach((t, k) => {
              const q = centroTile(t.x, t.y);
              efeito(esp.efeito, q.x, q.y, 60 + k * 60);
            });
          } else if (e.forma === 'socos') {
            const q = centroTile(e.x, e.y);
            for (let k = 0; k < (esp.golpes ?? 4); k++) efeito(esp.efeito, q.x + (k % 2 ? 6 : -6), q.y + (k % 3) * 4 - 4, k * 110);
            texto(esp.fala ?? 'Rajada!', COR.fala, origem.x, origem.y - 40, 0, false, true);
          }
          break;
        }
        case 'areaAviso': {
          const centro = centroTile(e.x, e.y);
          avisos.push({ x: centro.x, y: centro.y, inicio: performance.now(), dur: e.dur * 1000 });
          const esp = especiaisDe(INIMIGOS[e.id])[e.k ?? 0];
          if (esp?.missil) misseis.push({ id: esp.missil, origem: centroTile(e.ox, e.oy), alvo: centro, inicio: performance.now(), dur: e.dur * 1000 });
          break;
        }
        case 'explosao': {
          const q = centroTile(e.x, e.y);
          const esp = especiaisDe(INIMIGOS[e.id])[e.k ?? 0];
          const quem = esp?.hab && estado.campo.inimigos.find((x) => x.id === e.id);
          if (quem && magiaDeChefe(estado, esp, quem.x, quem.y, e.x, e.y)) break;
          efeito(esp?.efeito ?? 1394, q.x, q.y, 0, esp?.escalaEfeito ?? 1);
          break;
        }
        case 'ganchoSobe': {
          const p = centroTile(e.x, e.y);
          efeito(HABILIDADES[e.hab]?.gancho?.efeito, p.x, p.y - 32);
          saltos[e.de] = { inicio: performance.now() + 250, dur: 900, altura: 260 };
          ocultos[e.de] = performance.now() + e.dur * 1000;
          break;
        }
        case 'ganchoDesce': {
          const v = TRIPULANTES[e.de] && HABILIDADES[`${e.de}.grappling_hook`]?.gancho;
          const p = centroTile(e.x, e.y);
          if (v?.efeito) efeito(v.efeito, p.x, p.y - 32);
          delete ocultos[e.de];
          saltos[e.de] = { inicio: performance.now() - 175, dur: 350, altura: 220 };
          break;
        }
        case 'dashHeroi': {
          const d = HABILIDADES[e.hab]?.dash;
          const p = centroTile(e.x, e.y);
          const [ox, oy] = d?.desvio?.[e.dir] ?? [0, 0];
          const ef = d?.efeitos && efeito(d.efeitos[e.dir], p.x + ox, p.y + oy, 0, 1, false, null, (e.dur * 1000) / 4);
          if (ef) ocultos[e.de] = performance.now() + e.dur * 1000;
          break;
        }
        case 'mira': {
          const p = centroTile(e.x, e.y);
          const ef = efeito(e.efeito, p.x, p.y);
          if (ef) ef.segura = e.dur * 1000;
          break;
        }
        case 'saltoHeroi':
          saltos[e.de] = { inicio: performance.now(), dur: e.dur, altura: e.altura };
          break;
        case 'knockup': {
          for (const uid of e.uids) knockups.set(uid, { inicio: performance.now(), dur: e.dur * 1000 });
          break;
        }
        case 'efeitoEm': {
          const q = centroTile(e.x, e.y);
          efeito(e.efeito, q.x, q.y, (e.atraso ?? 0) * 1000);
          break;
        }
        case 'projetil': {
          misseis.push({ id: e.missil, origem: centroTile(e.ox, e.oy), alvo: centroTile(e.x, e.y), inicio: performance.now(), dur: e.dur * 1000 });
          break;
        }
        case 'cura': {
          const p = posParty(e.alvo);
          if (!p) break;
          efeito(EFEITO.cura, p.x, p.y);
          texto(`+${e.valor}`, COR.cura, p.x, p.y - 16);
          break;
        }
        case 'abate': {
          const p = centroTile(e.x, e.y);
          efeito(EFEITO.abate, p.x, p.y);
          texto(`+฿${e.berries}`, COR.berries, p.x, p.y - 30, 150, e.chefe);
          if (e.drop && !e.drop.vendido) {
            loot.push({ src: `assets/equip/${BASES[e.drop.base].sprite}.png`, cor: COR_RARIDADE[e.drop.raridade], px: p.x, py: p.y - 6, inicio: performance.now() + 200 });
          }
          if (e.bau) {
            const cor = { comum: COR_RARIDADE.comum, incomum: COR_RARIDADE.incomum, raro: COR_RARIDADE.raro }[e.bau.grau];
            loot.push({ src: `assets/equip/bau_${e.bau.set}.png`, cor, px: p.x, py: p.y - 6, inicio: performance.now() + 200 });
          }
          break;
        }
        case 'bauAberto': {
          const p = centroTile(e.x, e.y);
          efeito(EFEITO.surgiuChefe, p.x, p.y);
          const premio = e.berries ? `+฿${e.berries}` : e.xp ? `+${e.xp} XP` : e.cristais ? `+${e.cristais} ${e.cristais > 1 ? 'Gemas' : 'Gema'}` : e.bau ? 'Baú!' : 'Item!';
          texto(premio, COR.berries, p.x, p.y - 30, 100, true);
          if (e.cristais) loot.push({ src: 'assets/ui/gema.png', cor: '#5ef29a', px: p.x, py: p.y - 6, inicio: performance.now() + 200 });
          if (e.bau) loot.push({ src: `assets/equip/bau_${e.bau.set}.png`, cor: COR_RARIDADE[e.bau.grau], px: p.x, py: p.y - 6, inicio: performance.now() + 200 });
          if (e.item) loot.push({ src: `assets/equip/${BASES[e.item.base].sprite}.png`, cor: COR_RARIDADE[e.item.raridade], px: p.x, py: p.y - 6, inicio: performance.now() + 200 });
          break;
        }
        case 'controladoGolpe': {
          const p = centroTile(e.x, e.y);
          efeito(EFEITO.golpeRecebido, p.x, p.y);
          texto(`${e.dano}`, COR.dano, p.x, p.y - 16);
          break;
        }
        case 'acertaPerto': {
          const ap = HABILIDADES[e.hab]?.acertaPerto;
          for (const a of e.alvos) {
            const p = centroTile(a.x, a.y);
            if (ap?.efeito) efeito(ap.efeito, p.x, p.y, ap.atraso ?? 0, 1, false, null, ap.ms ?? MS_FRAME_EFEITO);
            texto(a.crit ? `${a.dano}!` : `${a.dano}`, a.crit ? COR.critico : COR.habilidade, p.x, p.y - 16, (ap?.atraso ?? 0) + 150, true);
          }
          break;
        }
        case 'bichoSurgiu':
        case 'bichoSumiu': {
          const p = centroTile(e.x, e.y);
          const inv = HABILIDADES[e.hab]?.invoca;
          const id = e.tipo === 'bichoSurgiu' ? inv?.efeitoSurge : inv?.efeitoSome;
          efeito(id ?? (e.tipo === 'bichoSurgiu' ? EFEITO.surgiu : EFEITO.sumiu), p.x, p.y);
          break;
        }
        case 'iscaSurgiu':
        case 'iscaSumiu': {
          const p = centroTile(e.x, e.y);
          const isca = HABILIDADES[e.hab]?.isca;
          let id = e.tipo === 'iscaSurgiu' ? isca?.efeitoSurge : isca?.efeitoSome;
          if (Array.isArray(id)) id = id[e.dir ?? 2];
          if (id) efeito(id, p.x, p.y);
          break;
        }
        case 'bichoGolpe': {
          const alvo = centroTile(e.x, e.y);
          const efg = HABILIDADES[e.hab]?.invoca?.efeitoGolpe;
          if (efg) efeito(efg, alvo.x, alvo.y);
          texto(e.crit ? `${e.dano}!` : `${e.dano}`, e.crit ? COR.critico : COR.dano, alvo.x, alvo.y - 16, 0, e.crit);
          break;
        }
        case 'surgiu': {
          const p = centroTile(e.x, e.y);
          efeito(e.chefe ? EFEITO.surgiuChefe : EFEITO.surgiu, p.x, p.y);
          break;
        }
        case 'sumiu': {
          const p = centroTile(e.x, e.y);
          efeito(EFEITO.sumiu, p.x, p.y);
          break;
        }
        case 'ko': {
          const p = centroTile(e.x, e.y);
          efeito(EFEITO.ko, p.x, p.y);
          break;
        }
        case 'revive': {
          const p = posParty(e.id);
          if (!p) break;
          efeito(EFEITO.revive, p.x, p.y);
          break;
        }
        case 'reagrupou':
          for (const id of estado.party) {
            const p = posParty(id);
            if (p) efeito(EFEITO.reagrupou, p.x, p.y);
          }
          break;
        case 'mudouZona':
          efeitos = [];
          avisos = [];
          misseis = [];
          textos = [];
          break;
        default:
          break;
      }
    }
    if (efeitos.length > 120) efeitos = efeitos.slice(-120);
    if (textos.length > 80) textos = textos.slice(-80);
  }

  function desenharCriatura(ent, outfit, alfa, agora, ko, estilo = null) {
    const def = atlas.outfits[outfit];
    const folha = img(`assets/outfits/${outfit}.png`);
    if (!def || !folha) return null;
    const pos = posicao(ent, alfa);
    const res = def.res ?? 1;
    const esc = (def.escala ?? 1) * (estilo?.escala ?? 1);
    if (estilo) {
      ctx.save();
      if (estilo.alfa !== undefined) ctx.globalAlpha = estilo.alfa;
      if (estilo.filtro) ctx.filter = estilo.filtro;
    }
    const r = desenharCriaturaCom(ent, def, folha, pos, res, esc, outfit, alfa, ko);
    if (estilo) ctx.restore();
    return r;
  }

  function desenharCriaturaCom(ent, def, folha, pos, res, esc, outfit, alfa, ko) {
    const pes = 15 * (1 - esc);
    const topo = esc === 1
      ? pos.y - (def.topo ?? Math.max(0, def.h - 64) * 0.6) - 6
      : pos.y + 23 - ((def.topo ?? 0) + 29) * esc;
    const suave = esc !== 1;
    if (suave) {
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
    }
    const acao = ko ? null : ent.acao;
    const g = acao ? def.golpes?.[acao.golpe] : null;
    const folhaGolpe = g ? img(`assets/outfits/${outfit}.${acao.golpe}.png`) : null;
    if (folhaGolpe) {
      const total = g.fases * (g.voltas ?? 1);
      const prog = acao.ciclo ? (((acao.t + alfa) % acao.ciclo) / acao.ciclo) : (acao.t + alfa) / acao.dur;
      const quadro = Math.max(0, Math.min(total - 1, Math.floor(prog * total)));
      const gx = Math.round(pos.x + T / 2 - g.ancora[0] * esc - 4);
      const gy = Math.round(pos.y + T / 2 - g.ancora[1] * esc - 6 + pes);
      ctx.drawImage(folhaGolpe, (quadro % g.fases) * g.w * res, ent.dir * g.h * res, g.w * res, g.h * res, gx, gy, g.w * esc, g.h * esc);
      if (suave) ctx.imageSmoothingEnabled = false;
      return { cx: pos.x + T / 2 - 4, topo };
    }
    let frame = 0;
    if (def.ciclo) {
      frame = Math.floor(performance.now() / def.ciclo) % def.fases;
    } else if (pos.andando && def.passos) {
      frame = 1 + (Math.floor(pos.progresso * def.passos) % def.passos);
    } else if (pos.andando && def.fases > 1) {
      const paridade = (ent.x + ent.y) % 2;
      frame = 1 + ((Math.floor(pos.progresso * 2) + paridade) % (def.fases - 1));
    }
    const flutua = !ko && def.flutua ? Math.round(Math.sin(performance.now() / 130) * def.flutua) : 0;
    const dx = Math.round(pos.x + T / 2 - def.ancora[0] * esc - 4);
    const dy = Math.round(pos.y + T / 2 - def.ancora[1] * esc - 6 + pes + flutua);
    if (ko) {
      ctx.save();
      ctx.globalAlpha = 0.55;
      ctx.filter = 'grayscale(1) brightness(0.7)';
    }
    ctx.drawImage(folha, frame * def.w * res, (ko ? 2 : ent.dir) * def.h * res, def.w * res, def.h * res, dx, dy, def.w * esc, def.h * esc);
    if (ko) ctx.restore();
    if (suave) ctx.imageSmoothingEnabled = false;
    return { cx: pos.x + T / 2 - 4, topo };
  }

  function desenharAuras(t, ent, outfit, alfa, agora) {
    desenharAurasLista((t.buffs ?? []).map((b) => HABILIDADES[b.hab]?.aura), ent, outfit, alfa, agora);
  }

  function desenharAurasLista(auras, ent, outfit, alfa, agora) {
    for (const au of auras) {
      const def = au && atlas.efeitos[au.efeito];
      const folha = def && img(`assets/efeitos/${au.efeito}.png`);
      const od = atlas.outfits[outfit];
      if (!folha || !od) continue;
      const [l0, l1] = au.loop ?? [0, def.fases - 1];
      const q = Math.floor(agora / MS_FRAME_EFEITO);
      const quadro = l0 + (q % (l1 - l0 + 1));
      const pos = posicao(ent, alfa);
      const corpo = Math.max(od.w, od.h) * (od.escala ?? 1) * 0.8;
      const lado = au.lado ?? corpo * (au.escala ?? 1);
      const r = def.res ?? 1;
      ctx.save();
      ctx.globalAlpha = au.alfa ?? 0.75;
      if (au.filtro) ctx.filter = au.filtro;
      ctx.drawImage(folha, quadro * def.w * r, 0, def.w * r, def.h * r,
        Math.round(pos.x + T / 2 - 4 - lado / 2 + (au.dx ?? 0)), Math.round(pos.y + T / 2 - 6 - lado * 0.6 + (au.dy ?? 0)), lado, lado * def.h / def.w);
      ctx.restore();
    }
  }

  function estiloDoTripulante(t) {
    let alfa;
    let filtro;
    for (const b of t.buffs ?? []) {
      const hab = HABILIDADES[b.hab];
      if (hab?.some) alfa = 0.2;
      if (hab?.matiz) filtro = hab.matiz;
      if (hab?.contorno) filtro = `${filtro ?? ''} drop-shadow(0 0 1px ${hab.contorno}) drop-shadow(0 0 2px ${hab.contorno})`.trim();
    }
    const escala = t.encolhido && !(t.encolhido.espera > 0) ? t.encolhido.escala : 1;
    return alfa !== undefined || filtro || escala !== 1 ? { alfa, filtro, escala } : null;
  }

  function desenharDeco(d, mapa, alfa, agora) {
    if (d.predio) {
      const im = img(`assets/ilha/${d.predio}.png`);
      if (im) ctx.drawImage(im, d.px * T, d.py * T);
      return;
    }
    if (d.outfit) {
      if (d.navio) {
        ctx.save();
        const cx = d.x * T + T / 2;
        const cy = d.y * T + T / 2;
        ctx.translate(cx, cy);
        ctx.scale(1.7, 1.7);
        ctx.translate(-cx, -cy);
        desenharCriatura({ x: d.x, y: d.y, dir: d.dir ?? 2, mov: null }, d.outfit, 0, agora, false);
        ctx.restore();
        return;
      }
      desenharCriatura({ x: d.x, y: d.y, dir: d.dir ?? 2, mov: null }, d.outfit, 0, agora, false);
      return;
    }
    if (d.obj) {
      const [w, h, dx, dy] = mapa.objs[d.obj];
      const im = img(`assets/mapas/obj/${d.obj}.png`);
      if (im) ctx.drawImage(im, d.x * T + T - w - dx, d.y * T + T - h - dy);
      return;
    }
    const def = atlas.itens[d.item];
    const im = img(`assets/itens/${d.item}.png`);
    if (!def || !im) return;
    ctx.drawImage(im, d.x * T - (def.w - T) - def.desloc[0], d.y * T - (def.h - T) - def.desloc[1]);
  }

  function estrelas(cx, y, agora) {
    ctx.font = '700 9px Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#000';
    ctx.fillStyle = '#ffe14a';
    for (let i = 0; i < 3; i++) {
      const a = agora / 260 + (i * Math.PI * 2) / 3;
      const x = cx + Math.cos(a) * 9;
      const yy = y + Math.sin(a) * 2.5;
      ctx.strokeText('✦', x, yy);
      ctx.fillText('✦', x, yy);
    }
  }

  function desenharAuraMaestria(id, cx, cy, agora) {
    ctx.save();
    const pulso = Math.sin(agora / 220) * 0.2 + 0.8;
    const raio = 16 * pulso;

    if (id === 'luffy') {
      const grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, raio + 8);
      grad.addColorStop(0, 'rgba(255, 60, 100, 0.55)');
      grad.addColorStop(0.6, 'rgba(255, 120, 160, 0.25)');
      grad.addColorStop(1, 'rgba(255, 200, 220, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, raio + 8, 0, Math.PI * 2);
      ctx.fill();

      for (let i = 0; i < 3; i++) {
        const tOffset = (agora / 300 + i * 2) % 3;
        const vx = cx + Math.sin(agora / 200 + i) * 10;
        const vy = cy - tOffset * 10;
        ctx.fillStyle = `rgba(255, 230, 240, ${Math.max(0, 0.5 - tOffset * 0.15)})`;
        ctx.beginPath();
        ctx.arc(vx, vy, 2.5 + tOffset * 1.2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (id === 'zoro') {
      const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, raio + 10);
      grad.addColorStop(0, 'rgba(40, 255, 120, 0.55)');
      grad.addColorStop(0.7, 'rgba(20, 180, 80, 0.25)');
      grad.addColorStop(1, 'rgba(10, 100, 40, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, raio + 10, 0, Math.PI * 2);
      ctx.fill();
    } else if (id === 'sanji') {
      const grad = ctx.createRadialGradient(cx, cy + 6, 2, cx, cy + 6, raio + 6);
      grad.addColorStop(0, 'rgba(255, 140, 20, 0.7)');
      grad.addColorStop(0.6, 'rgba(255, 60, 10, 0.3)');
      grad.addColorStop(1, 'rgba(180, 30, 0, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy + 6, raio + 6, 0, Math.PI * 2);
      ctx.fill();
    } else if (id === 'enel') {
      const grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, raio + 10);
      grad.addColorStop(0, 'rgba(255, 245, 100, 0.6)');
      grad.addColorStop(0.6, 'rgba(100, 200, 255, 0.3)');
      grad.addColorStop(1, 'rgba(40, 120, 255, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, raio + 10, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.2;
      for (let k = 0; k < 2; k++) {
        const rAng = (agora / 100 + k * 3) % (Math.PI * 2);
        const ex = cx + Math.cos(rAng) * (raio + 4);
        const ey = cy + Math.sin(rAng) * (raio + 4);
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(ex, ey);
        ctx.stroke();
      }
    } else if (id === 'law') {
      ctx.strokeStyle = 'rgba(70, 230, 255, 0.7)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx, cy, raio + 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(40, 200, 255, 0.15)';
      ctx.fill();
    } else {
      const grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, raio + 8);
      grad.addColorStop(0, 'rgba(255, 220, 70, 0.55)');
      grad.addColorStop(0.6, 'rgba(220, 160, 20, 0.25)');
      grad.addColorStop(1, 'rgba(150, 90, 0, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, raio + 8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function rotuloNpc(nome, cx, topo) {
    ctx.font = '700 10px Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#000';
    ctx.lineJoin = 'round';
    ctx.strokeText(nome, cx, topo - 3);
    ctx.fillStyle = '#9fd3ff';
    ctx.fillText(nome, cx, topo - 3);
  }

  const padroes = {};
  function padrao(src) {
    if (padroes[src]) return padroes[src];
    const im = img(src);
    if (!im) return null;
    padroes[src] = ctx.createPattern(im, 'repeat');
    return padroes[src];
  }

  function desenharViagem(estado, agora) {
    const v = estado.viagem;
    const esc = 2;
    const w = canvas.width / esc;
    const h = canvas.height / esc;
    ctx.setTransform(esc, 0, 0, esc, 0, 0);
    ctx.imageSmoothingEnabled = false;
    const agua = padrao('assets/ilha/oceano.png');
    const desloc = (agora / 1000) * 40;
    ctx.save();
    ctx.translate(-(desloc % 512), 0);
    ctx.fillStyle = agua ?? '#1f5fb8';
    ctx.fillRect(0, 0, w + 512, h);
    ctx.restore();
    const outfit = OUTFIT_NAVIO;
    if (outfit) {
      const balanco = Math.sin(agora / 400) * 2;
      const cx = w / 2;
      const cy = h / 2 + balanco;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(1.7, 1.7);
      ctx.translate(-T / 2, -T / 2);
      desenharCriatura({ x: 0, y: 0, dir: 1, mov: null }, outfit, 0, agora, false);
      ctx.restore();
    }
    const destino = ZONAS[v.destino]?.ilha ?? 'o Black Market';
    const resta = Math.max(0, Math.ceil(v.dur - v.t));
    ctx.font = 'bold 9px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(0,0,0,.55)';
    const ly = h / 2 + 34;
    ctx.fillRect(w / 2 - 80, ly, 160, 26);
    ctx.fillStyle = '#ffd98a';
    ctx.fillText(`⚓ Navegando para ${destino}`, w / 2, ly + 11);
    ctx.fillStyle = '#fff';
    ctx.fillText(`chegada em ${resta}s`, w / 2, ly + 22);
    ctx.textAlign = 'left';
  }

  let passeio = { assinatura: null, lista: [], ultimo: 0 };
  function passeantes(mapa, estado, agora) {
    if (passeio.assinatura !== mapa.assinatura) {
      const livres = livresLobby(mapa).filter((t) => !escadaEm(mapa, t.x, t.y, t.z));
      passeio = {
        assinatura: mapa.assinatura,
        ultimo: agora,
        livres,
        lista: (mapa.passeantes ?? []).map((p, k) => {
          const t = livres[(k * 7919 + 13) % Math.max(1, livres.length)] ?? { ...mapa.entrada, z: 5 };
          return { ...p, x: t.x, y: t.y, z: t.z, dir: 2, mov: null, espera: Math.random() * 3, rota: null };
        }),
      };
    }
    const dt = Math.min(0.25, (agora - passeio.ultimo) / 1000);
    passeio.ultimo = agora;
    const chave = (x, y, z) => `${z}:${x},${y}`;
    const ocupado = new Set(estado.party.map((id) => {
      const p = estado.campo.party[id];
      return p ? chave(p.x, p.y, andarDe(p)) : '';
    }));
    for (const p of passeio.lista) ocupado.add(chave(p.x, p.y, p.z));
    for (const p of passeio.lista) {
      if (p.mov) {
        p.mov.t += dt;
        if (p.mov.t >= p.mov.dur) p.mov = null;
        continue;
      }
      p.espera -= dt;
      if (p.espera > 0) continue;
      if (!p.rota?.length) {
        p.rota = null;
        p.espera = 1 + Math.random() * 4;
        if (Math.random() < 0.45 && passeio.livres.length) {
          const alvo = passeio.livres[Math.floor(Math.random() * passeio.livres.length)];
          p.rota = caminhoLobby(mapa, p, alvo);
          if (p.rota) p.espera = 0;
        }
        if (!p.rota) {
          const [dx, dy] = [[0, -1], [1, 0], [0, 1], [-1, 0]][Math.floor(Math.random() * 4)];
          p.rota = caminhoLobby(mapa, p, { x: p.x + dx, y: p.y + dy, z: p.z }, 10);
        }
        continue;
      }
      const prox = p.rota[0];
      if (ocupado.has(chave(prox.x, prox.y, prox.z))) {
        p.espera = 0.4 + Math.random();
        if (Math.random() < 0.3) p.rota = null;
        continue;
      }
      p.rota.shift();
      ocupado.delete(chave(p.x, p.y, p.z));
      ocupado.add(chave(prox.x, prox.y, prox.z));
      if (prox.escada) {
        p.mov = null;
      } else {
        const dx = prox.x - p.x;
        const dy = prox.y - p.y;
        p.dir = dy < 0 ? 0 : dx > 0 ? 1 : dy > 0 ? 2 : 3;
        p.mov = { dx: -dx, dy: -dy, t: 0, dur: 0.45 };
      }
      p.x = prox.x;
      p.y = prox.y;
      p.z = prox.z;
      p.espera = 0;
    }
    return passeio.lista;
  }

  function rotuloEstacao(est, cx, topo, agora) {
    const pulso = Math.sin(agora / 250) * 2;
    const y = topo + pulso;
    ctx.font = '700 9px Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const paddingX = 6;
    const w = ctx.measureText(est.rotulo).width + paddingX * 2;
    const h = 15;
    const x0 = Math.round(cx - w / 2);
    const y0 = Math.round(y - h / 2);

    ctx.fillStyle = 'rgba(21, 14, 9, 0.88)';
    ctx.strokeStyle = '#e2ab55';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x0, y0, w, h, 4);
    else ctx.rect(x0, y0, w, h);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffdf7a';
    ctx.fillText(est.rotulo, cx, y);
  }

  function rotulo(nome, fracao, cx, topo) {
    const cor = corVida(fracao);
    ctx.font = '700 10px Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#000';
    ctx.lineJoin = 'round';
    ctx.strokeText(nome, cx, topo - 7);
    ctx.fillStyle = cor;
    ctx.fillText(nome, cx, topo - 7);
    const bw = 27;
    const bx = Math.round(cx - bw / 2);
    const by = Math.round(topo - 4);
    ctx.fillStyle = '#000';
    ctx.fillRect(bx - 1, by - 1, bw + 2, 5);
    ctx.fillStyle = cor;
    ctx.fillRect(bx, by, Math.max(1, Math.round(bw * fracao)), 3);
  }

  function desenhar(estado, alfa) {
    const agora = performance.now();
    ultimoEstado = estado;
    const c = estado.campo;
    if (estado.viagem) {
      desenharViagem(estado, agora);
      return;
    }
    const zi = estado.zonaAtual;
    const mapa = mapaDaZona(zi);
    if (c.zona !== zi) return;

    const escala = mapa.lobby ? zoomIlha : zoomCombate;
    if (escala !== ESCALA) {
      ESCALA = escala;
      VISAO_W = canvas.width / (T * ESCALA);
      VISAO_H = canvas.height / (T * ESCALA);
    }
    const refId = estado.party.find((id) => estado.tripulantes[id].ko <= 0) ?? estado.party[0];
    if (!c.party[refId]) return;
    const ref = posicao(c.party[refId], alfa);
    const eixo = (tam, vis, alvo) => (tam <= vis ? (tam - vis) / 2 : Math.max(0, Math.min(tam - vis, alvo - vis / 2 + T / 2)));
    const camX = Math.round(eixo(mapa.w * T, VISAO_W * T, ref.x));
    const camY = Math.round(eixo(mapa.h * T, VISAO_H * T, ref.y));
    ultimaCamX = camX;
    ultimaCamY = camY;

    ctx.setTransform(ESCALA, 0, 0, ESCALA, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#0b0705';
    ctx.fillRect(0, 0, VISAO_W * T, VISAO_H * T);
    let tx = 0, ty = 0;
    if (tremor && agora < tremor.fim) {
      const f = (tremor.fim - agora) / tremor.dur;
      const a = tremor.forca * Math.min(1, f * 4);
      tx = Math.round(Math.sin(agora / 23) * a);
      ty = Math.round(Math.cos(agora / 31) * a * 0.6);
    }
    ctx.translate(-camX + tx, -camY + ty);
    const chao = chaoDaZona(zi);
    if (chao) ctx.drawImage(chao, 0, 0);

    avisos = avisos.filter((a) => {
      const p = (agora - a.inicio) / a.dur;
      if (p >= 1) return false;
      ctx.save();
      ctx.fillStyle = `rgba(220, 30, 20, ${0.12 + 0.18 * p})`;
      ctx.fillRect(a.x - T * 1.5, a.y - T * 1.5, T * 3, T * 3);
      ctx.strokeStyle = 'rgba(255, 60, 40, .9)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(a.x, a.y, T * 1.5 * p, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = Math.floor(agora / 150) % 2 ? '#ff2a1a' : '#ffd23f';
      ctx.beginPath();
      ctx.moveTo(a.x, a.y - 9);
      ctx.lineTo(a.x + 9, a.y + 7);
      ctx.lineTo(a.x - 9, a.y + 7);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#000';
      ctx.fillRect(a.x - 1, a.y - 4, 2, 6);
      ctx.restore();
      return true;
    });

    if (c.bau) {
      const q = centroTile(c.bau.x, c.bau.y);
      ctx.save();
      ctx.globalAlpha = 0.45 + 0.25 * Math.sin(agora / 200);
      ctx.fillStyle = '#ffe680';
      ctx.beginPath();
      ctx.arc(q.x, q.y + 4, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    desenharCampos(c, agora, alfa);
    efeitos = efeitos.filter((ef) => !ef.chao).concat(desenharEfeitos(efeitos.filter((ef) => ef.chao), agora));

    const x0 = Math.floor(camX / T) - 1;
    const x1 = Math.ceil((camX + VISAO_W * T) / T) + 3;
    const y0 = Math.floor(camY / T) - 1;
    const y1 = Math.ceil((camY + VISAO_H * T) / T) + 3;
    const dentro = (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1;
    const fila = [];
    for (const d of mapa.decos) {
      if (dentro(d.x, d.y)) fila.push({ z: d.z, y: d.y, x: d.x, ordem: 0, desenhar: () => desenharDeco(d, mapa, alfa, agora) });
    }
    if (c.bau && dentro(c.bau.x, c.bau.y)) {
      const b = { x: c.bau.x, y: c.bau.y, item: 1740 };
      fila.push({ y: b.y, x: b.x, ordem: 0, desenhar: () => desenharDeco(b, mapa, alfa, agora) });
    }
    const rotulos = [];
    if (zi === -1 && mapa.estacoes) {
      for (const est of mapa.estacoes) {
        if (dentro(est.x, est.y)) {
          rotulos.push(() => rotuloEstacao(est, est.x * T + T / 2, est.y * T - 8, agora));
        }
      }
    }
    if (mapa.lobby && mapa.comPasseantes) {
      for (const p of passeantes(mapa, estado, agora)) {
        if (!dentro(p.x, p.y)) continue;
        fila.push({
          z: p.z,
          y: p.y,
          x: p.x,
          ordem: 1,
          desenhar: () => {
            const r = desenharCriatura(p, p.outfit, 0, agora, false);
            if (r && p.heroi) rotulos.push(() => rotuloNpc(p.nome, r.cx, r.topo));
          },
        });
      }
    }
    for (const npc of mapa.npcs) {
      if (!dentro(npc.x, npc.y)) continue;
      const ent = { x: npc.x, y: npc.y, dir: 2, mov: null };
      fila.push({
        z: npc.z,
        y: npc.y,
        x: npc.x,
        ordem: 1,
        desenhar: () => {
          const r = desenharCriatura(ent, npc.outfit, alfa, agora, false);
          if (r) rotulos.push(() => rotuloNpc(npc.nome, r.cx, r.topo));
        },
      });
    }
    for (const id of mapa.lobby ? estado.party.slice(0, 1) : estado.party) {
      const p = c.party[id];
      const t = estado.tripulantes[id];
      const ko = t.ko > 0;
      const noChao = p.acao?.hab && HABILIDADES[p.acao.hab]?.poseNoChao;
      fila.push({
        z: p.z,
        y: noChao ? -1e6 : p.y,
        x: p.x,
        ordem: ko ? -1 : 1,
        desenhar: () => {
          if (!ko && id !== 'law' && (t.estrelas >= 5 || t.nivel >= 50)) {
            const pos = posicao(p, alfa);
            desenharAuraMaestria(id, pos.x + T / 2, pos.y + T / 2 + 4, agora);
          }
          const sl = saltos[id];
          let ent = p;
          let estiloSalto = null;
          if (sl) {
            const ms = agora - sl.inicio;
            if (ms >= sl.dur) delete saltos[id];
            else if (ms > 0) {
              ent = { ...p, y: p.y - alturaSalto(sl, ms) / T };
              const fa = sl.fantasma;
              if (fa && ms >= fa[0] && ms < (sl.volta ?? fa[1])) {
                const k = Math.min(1, (ms - fa[0]) / (fa[1] - fa[0]));
                estiloSalto = { alfa: 0.8 * (1 - k), filtro: 'grayscale(1) brightness(1.7)' };
              }
            }
          }
          const r = desenharCriatura(ent, outfitAtual(estado, id), alfa, agora, ko, ko ? null : ocultos[id] > performance.now() ? { alfa: 0 } : estiloSalto ?? estiloDoTripulante(t));
          if (r && !ko) desenharAuras(t, p, outfitAtual(estado, id), alfa, agora);
          if (r && !ko && !(ocultos[id] > performance.now())) {
            const fracao = t.hp / statsEfetivos(estado, id).hpMax;
            rotulos.push(() => rotulo(TRIPULANTES[id].curto, fracao, r.cx, r.topo));
          }
        },
      });
    }
    for (const i of c.iscas ?? []) {
      fila.push({ y: i.y, x: i.x, ordem: 1, desenhar: () => {
        const isca = HABILIDADES[i.hab]?.isca;
        if ((i.idade ?? 0) < (isca?.surge ?? 0)) return;
        desenharCriatura({ x: i.x, y: i.y, dir: i.dir, acao: i.acao }, outfitAtual(estado, i.de), alfa, agora, false, { alfa: isca?.alfa ?? 0.85 });
      } });
    }
    for (const b of c.bichos ?? []) {
      if (b.montada) continue;
      fila.push({ y: b.y, x: b.x, ordem: 1, desenhar: () => {
        const au = b.forte?.resta > 0 && HABILIDADES[b.hab] && Object.values(HABILIDADES).find((h) => h.reforca?.de === b.hab)?.reforca?.aura;
        if (au) desenharAurasLista([au], b, b.outfit, alfa, agora);
        const r = desenharCriatura(b, b.outfit, alfa, agora, false);
        const nome = HABILIDADES[b.hab]?.invoca?.nome;
        if (r && nome) {
          const y = r.topo + 4;
          ctx.font = '700 7px Verdana, sans-serif';
          ctx.textAlign = 'center';
          ctx.lineWidth = 2;
          ctx.strokeStyle = '#000';
          ctx.strokeText(nome, r.cx, y);
          ctx.fillStyle = '#9fd3ff';
          ctx.fillText(nome, r.cx, y);
          const frac = Math.max(0, Math.min(1, b.resta / (HABILIDADES[b.hab]?.duracao ?? b.resta)));
          ctx.fillStyle = '#000';
          ctx.fillRect(Math.round(r.cx - 9), y + 2, 18, 3);
          ctx.fillStyle = '#3ad13a';
          ctx.fillRect(Math.round(r.cx - 8), y + 3, Math.round(16 * frac), 1);
        }
      } });
    }
    for (const b of c.bolasPretas ?? []) {
      fila.push({ y: b.y + 0.05, x: b.x, ordem: 2, desenhar: () => {
        const e = b.alvo && c.inimigos.find((i) => i.uid === b.alvo);
        const ent = e ? { x: e.x + 0.28, y: e.y - 0.18, dir: 2, mov: e.mov } : { x: b.x, y: b.y, dir: 2, mov: null };
        desenharCriatura(ent, 5270, alfa, agora, false);
      } });
    }
    for (const e of c.inimigos) {
      if (e.sumido > 0) continue;
      fila.push({
        y: e.y,
        x: e.x,
        ordem: 1,
        desenhar: () => {
          const preso = e.preso && HABILIDADES[e.preso.hab]?.prende;
          const ch = choques.get(e.uid);
          const choque = ch && agora >= ch.inicio && agora < ch.ate ? ch.filtro : null;
          if (ch && agora >= ch.ate) choques.delete(e.uid);
          const ku = knockups.get(e.uid);
          const kt = ku ? (performance.now() - ku.inicio) / ku.dur : 1;
          const ente = kt >= 0 && kt < 1 ? { ...e, y: e.y - Math.sin(Math.PI * kt) * 0.6 } : e;
          if (ku && kt >= 1) knockups.delete(e.uid);
          const r = desenharCriatura(ente, e.bebe?.outfit ?? e.outfit, alfa, agora, false, choque ? { filtro: choque } : preso ? { filtro: preso.filtroAlvo ?? 'brightness(0.55) saturate(0.7)' } : null);
          const controle = e.controlado && HABILIDADES[e.controlado.hab]?.controla?.aura;
          const fraco = e.fraco?.resta > 0 && (HABILIDADES[e.fraco.hab]?.fraqueza?.aura ?? HABILIDADES[e.fraco.hab]?.fraquezaArea?.aura);
          const confuso = e.confuso?.resta > 0 && HABILIDADES[e.confuso.hab]?.auraConfuso;
          const auras = [preso?.aura, controle, fraco, confuso, ...DOTS.map((k) => e[k] && HABILIDADES[e[k].hab]?.[k]?.aura)].filter(Boolean);
          if (r && auras.length) desenharAurasLista(auras, e, e.bebe?.outfit ?? e.outfit, alfa, agora);
          if (r) {
            rotulos.push(() => rotulo(INIMIGOS[e.id].nome, Math.max(0, e.hp) / e.hpMax, r.cx, r.topo));
            if (e.atordoado > 0) rotulos.push(() => estrelas(r.cx, r.topo - 18, agora));
          }
        },
      });
    }
    fila.sort((a, b) => a.y - b.y || a.ordem - b.ordem || a.x - b.x);
    if (mapa.lobby) {
      const lider = c.party[estado.party[0]];
      const visiveis = lider ? andaresVisiveis(mapa, lider.x, lider.y, andarDe(lider)) : mapa.ordem;
      for (const z of visiveis) {
        const camada = img(`assets/mapas/${mapa.lobby}_z${z}.png`);
        if (camada) ctx.drawImage(camada, 0, 0);
        for (const item of fila) if ((item.z ?? 5) === z) item.desenhar();
      }
    } else {
      for (const item of fila) item.desenhar();
    }

    if (mapa.teto) {
      const teto = img(`assets/mapas/${mapa.real}_teto.png`);
      if (teto) ctx.drawImage(teto, 0, 0);
    }

    efeitos = desenharEfeitos(efeitos.filter((ef) => !ef.chao), agora).concat(efeitos.filter((ef) => ef.chao));

    misseis = misseis.filter((m) => {
      const p = (agora - m.inicio) / m.dur;
      if (p < 0) return true;
      if (p >= 1) return false;
      if (m.efeito !== undefined) {
        const de = atlas.efeitos[m.efeito];
        const fe = img(`assets/efeitos/${m.efeito}.png`);
        if (de && fe) {
          const r = de.res ?? 1;
          const x = m.origem.x + (m.alvo.x - m.origem.x) * p, y = m.origem.y + (m.alvo.y - m.origem.y) * p;
          const q = m.anima ? (m.uma ? Math.min(de.fases - 1, Math.floor((agora - m.inicio) / m.anima)) : Math.floor(agora / m.anima) % de.fases) : m.quadro;
          ctx.drawImage(fe, q * de.w * r, 0, de.w * r, de.h * r, Math.round(x - de.w / 2), Math.round(y - de.h / 2), de.w, de.h);
        }
        return true;
      }
      const def = atlas.misseis[m.id];
      const folha = img(`assets/misseis/${m.id}.png`);
      if (folha && def) {
        const ang = Math.atan2(m.alvo.y - m.origem.y, m.alvo.x - m.origem.x);
        const oct = Math.round(ang / (Math.PI / 4));
        const sx = Math.round(Math.cos(oct * Math.PI / 4));
        const sy = Math.round(Math.sin(oct * Math.PI / 4));
        const linha = def.px * def.py === 9 ? (sy + 1) * 3 + (sx + 1) : 0;
        const quadro = Math.floor(agora / MS_FRAME_EFEITO) % def.fases;
        const x = m.origem.x + (m.alvo.x - m.origem.x) * p;
        const y = m.origem.y + (m.alvo.y - m.origem.y) * p;
        if (m.filtro) {
          ctx.save();
          ctx.filter = m.filtro;
        }
        ctx.drawImage(folha, quadro * def.w, linha * def.h, def.w, def.h,
          Math.round(x - def.w / 2), Math.round(y - def.h / 2), def.w, def.h);
        if (m.filtro) ctx.restore();
      }
      return true;
    });

    nevoas = nevoas.filter((n) => agora < n.inicio + n.dur);
    for (const n of nevoas) {
      const f = (agora - n.inicio) / n.dur;
      if (f < 0) continue;
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = (n.alfa ?? 0.45) * Math.sin(Math.PI * f);
      ctx.fillStyle = n.cor ?? '#dfe6ee';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.restore();
    }
    for (const r of rotulos) r();

    loot = loot.filter((l) => {
      const p = (agora - l.inicio) / 1600;
      if (p < 0) return true;
      if (p >= 1) return false;
      const im = img(l.src);
      if (im) {
        const y = l.py - p * 22;
        ctx.globalAlpha = p < 0.75 ? 1 : 1 - (p - 0.75) / 0.25;
        ctx.save();
        ctx.shadowColor = l.cor;
        ctx.shadowBlur = 8;
        ctx.drawImage(im, Math.round(l.px - 16), Math.round(y - 16), 32, 32);
        ctx.restore();
        ctx.globalAlpha = 1;
      }
      return true;
    });

    textos = textos.filter((tx) => {
      const p = (agora - tx.inicio) / MS_TEXTO;
      if (p < 0) return true;
      if (p >= 1) return false;
      ctx.globalAlpha = p < 0.7 ? 1 : 1 - (p - 0.7) / 0.3;
      ctx.font = tx.fala ? '700 10px Verdana, sans-serif' : `${tx.grande ? 14 : 11}px GameHits, Impact, sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#000';
      const y = tx.py - p * (tx.fala ? 12 : 26);
      ctx.strokeText(tx.conteudo, tx.px, y);
      ctx.fillStyle = tx.cor;
      ctx.fillText(tx.conteudo, tx.px, y);
      ctx.globalAlpha = 1;
      return true;
    });
  }

  function limpar() {
    efeitos = [];
    avisos = [];
    misseis = [];
    textos = [];
    loot = [];
  }

  return { processar, desenhar, limpar };
}

function alturaSalto(sl, ms) {
  if (!sl.pontos) {
    const f = ms / sl.dur;
    return f <= 0 || f >= 1 ? 0 : sl.altura * 4 * f * (1 - f);
  }
  let [t0, h0] = [0, 0];
  for (const [t1, h1, curva] of sl.pontos) {
    if (ms <= t1) {
      const f = t1 > t0 ? Math.max(0, (ms - t0) / (t1 - t0)) : 1;
      const k = curva === 'in' ? f * f : curva === 'out' ? 1 - (1 - f) * (1 - f) : f * f * (3 - 2 * f);
      return h0 + (h1 - h0) * k;
    }
    [t0, h0] = [t1, h1];
  }
  return h0;
}
