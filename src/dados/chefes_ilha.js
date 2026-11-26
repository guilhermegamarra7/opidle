import { TRIPULANTES } from './tripulacao.js';
import { HABILIDADES, KITS, BASICOS } from './habilidades.js';

export const CHEFES_ILHA = [
  { ilha: 'foosha', zona: 'Ilha Dawn', heroi: 'alvida', titulo: 'Clava de Ferro', area: 'op_foosha_bandit', nome: 'Esconderijo dos Bandidos', hp: 11.7, atk: 0.22, tempo: 180 },
  { ilha: 'shells', zona: 'Shells Town', heroi: 'morgan', titulo: 'Mão de Machado', arena: 'arena_morgan', hp: 20.7, atk: 0.43 },
  { ilha: 'samui', zona: 'Samui', mob: 'ursoVermelho', titulo: 'Fera da Geleira', area: 'samui_geleira', nome: 'Geleira do Urso Vermelho', pos: [60, 48], hp: 20.2, atk: 1.44 },
  { ilha: 'orange', zona: 'Orange Town', heroi: 'buggy', titulo: 'Capitão do Bando do Palhaço', area: 'op_buggy', nome: 'Picadeiro do Buggy', hp: 33.8, atk: 1.36 },
  { ilha: 'syrup', zona: 'Vila Syrup', heroi: 'kuro', titulo: 'Cem Planos', area: 'op_kuro', nome: 'Ladeira do Capitão Kuro', hp: 79.6, atk: 2.95 },
  { ilha: 'baratie', zona: 'Baratie', heroi: 'krieg', titulo: 'Almirante da Armada Pirata', area: 'baratie_conves', nome: 'Convés do Baratie', hp: 79.4, atk: 3.86 },
  { ilha: 'arlong', zona: 'Ilhas Conomi', heroi: 'arlong', titulo: 'Serra', area: 'arlong_park_fortaleza', nome: 'Fortaleza de Arlong Park', hp: 71.2, atk: 2.89 },
  { ilha: 'loguetown', zona: 'Loguetown', heroi: 'smoker', titulo: 'Caçador Branco', area: 'op_smoker', nome: 'Quartel do Smoker', hp: 32.6, atk: 4.27,
    antes: [{ heroi: 'tashigi', titulo: 'Espadachim da Marinha', hp: 27.2, atk: 4.13 }] },
  { ilha: 'kumo', zona: 'Kumo Island', mob: 'giant_spider', nomeMob: 'Aranha Gigante Vermelha', outfits: [1170], titulo: 'Rainha do Ninho', area: 'kumo_gigantes', nome: 'Coração da Teia', hp: 83.0, atk: 8.46 },
];

export const CHEFES_SEMANAIS = [
  { dia: 1, heroi: 'enel', titulo: 'Deus de Skypiea', hp: 22, atk: 3.2 },
  { dia: 2, heroi: 'ace', titulo: 'Punhos de Fogo', hp: 22, atk: 3.3 },
  { dia: 3, heroi: 'blackbeard', titulo: 'Barba Negra', hp: 26, atk: 3.4 },
  { dia: 4, heroi: 'marco', titulo: 'A Fênix', hp: 28, atk: 3.0 },
  { dia: 5, heroi: 'mihawk', titulo: 'O Maior Espadachim', hp: 24, atk: 3.6 },
  { dia: 6, heroi: 'akainu', titulo: 'Almirante Cão Vermelho', hp: 28, atk: 3.6 },
  { dia: 0, heroi: 'shanks', titulo: 'O Ruivo', hp: 30, atk: 3.8 },
];
export const MOEDAS_CHEFE_BASE = 25;
export const _MOEDAS_ANTES = 10;
export const DIFICULDADES_SEMANAIS = [
  { id: 'iniciante', hp: 0.51, atk: 0.056, tempo: 100, nome: 'Iniciante', req: 50, nivel: [50, 100], moedas: 1, chance: 0.25, raridades: { raro: 85, lendario: 15 } },
  { id: 'grand_line', hp: 0.79, atk: 0.09, tempo: 120, nome: 'Grand Line', req: 150, nivel: [150, 250], moedas: 1, chance: 0.5, raridades: { lendario: 60, imortal: 40 } },
  { id: 'novo_mundo', hp: 0.99, atk: 0.083, tempo: 150, nome: 'Novo Mundo', req: 300, nivel: [300, 400], moedas: 1, chance: 0.6, raridades: { lendario: 40, imortal: 60 } },
  { id: 'rei', hp: 1.2, atk: 0.11, tempo: 120, nome: 'Rei dos Piratas', req: 450, nivel: [450, 500], moedas: 1, chance: 0.35, raridades: { imortal: 75, arcana: 25 }, exclusivo: true },
];
export const LOJA_COLISEU = {
  contrato: { nome: 'Contrato', custo: 600, limite: 1 },
  fragmentos: { nome: 'Fragmentos', qtd: 10, custo: 60, limite: 3 },
  gerais: [
    { id: 'bau_arcana', nome: 'Baú Arcana', desc: 'Equipamento Arcana no nível da tripulação', custo: 800, limite: 1, raridade: 'arcana' },
    { id: 'cristais', nome: '1 gema', desc: 'Para o gacha', custo: 70, limite: 3, cristais: 1 },
  ],
};
export const DIAS_SEMANA = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

const pose = (nome) => nome.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
const limitar = (v, a, b) => Math.max(a, Math.min(b, v));

function especialDe(h, i) {
  const efeito = typeof h.efeito === 'number' ? h.efeito : typeof h.efeitoAlvo === 'number' ? h.efeitoAlvo : 970;
  const base = { recarga: limitar(Math.round(h.recarga * 0.35) + i * 2, 6, 16), efeito, pose: h.id.split('.').pop(), dur: 1.0, fala: `${h.nome}!`, hab: h.id };
  const mult = limitar(h.mult ?? 2, 1.6, 3);
  if ((h.golpes ?? 1) > 1) return { ...base, tipo: 'socos', golpes: Math.min(h.golpes, 5), mult: limitar(mult / h.golpes * 1.4, 0.4, 0.8) };
  if (h.forma === 'linha') return { ...base, tipo: 'jato', alcance: limitar(h.comprimento ?? 3, 3, 6), mult };
  if ((h.raio ?? 0) >= 1 || (h.alcance ?? 1) >= 3) return { ...base, tipo: 'area', aviso: 1.0, mult, escalaEfeito: 1.3 };
  return { ...base, tipo: 'socos', golpes: 3, mult: limitar(mult / 2.5, 0.45, 0.8) };
}

function criarChefeMob(INIMIGOS, cfg) {
  const base = INIMIGOS[cfg.mob];
  const id = `${cfg.mob}_chefe`;
  INIMIGOS[id] = {
    ...base,
    ...(cfg.nomeMob ? { nome: cfg.nomeMob } : {}),
    ...(cfg.outfits ? { outfits: cfg.outfits } : {}),
    titulo: cfg.titulo,
    chefe: true,
    hp: cfg.hp,
    atk: cfg.atk,
    berries: cfg.berries ?? 30,
    intervalo: cfg.intervalo ?? 1.6,
  };
  return id;
}

function criarChefeHeroi(INIMIGOS, cfg, nEsp) {
  const heroi = TRIPULANTES[cfg.heroi];
  const id = `${cfg.heroi}_chefe`;
  const danos = (KITS[cfg.heroi] ?? []).map((k) => HABILIDADES[k])
    .filter((h) => h && (h.tipo === 'area' || h.tipo === 'golpe') && h.mult)
    .sort((a, b) => (a.nivel ?? 1) - (b.nivel ?? 1))
    .slice(0, nEsp);
  const basico = BASICOS[cfg.heroi];
  INIMIGOS[id] = {
    nome: heroi.nome,
    titulo: cfg.titulo,
    outfits: [heroi.outfit],
    poseGolpe: basico ? pose(basico.nome) : undefined,
    chefe: true,
    heroi: cfg.heroi,
    hp: cfg.hp,
    atk: cfg.atk,
    berries: cfg.berries ?? 30,
    intervalo: cfg.intervalo ?? 1.5,
    passo: 0.4,
    alcance: heroi.alcance ?? 7,
    especiais: danos.map(especialDe),
  };
  return id;
}

export function registrarChefesIlha(INIMIGOS, ZONAS) {
  for (const cfg of CHEFES_ILHA) {
    const heroi = cfg.mob ? null : TRIPULANTES[cfg.heroi];
    if (!cfg.mob && !heroi) continue;
    const id = cfg.mob ? criarChefeMob(INIMIGOS, cfg) : criarChefeHeroi(INIMIGOS, cfg, 3);
    const nomeChefe = cfg.mob ? INIMIGOS[id].nome : heroi.nome, curto = cfg.mob ? INIMIGOS[id].nome : heroi.curto;

    const fases = ZONAS.filter((z) => z.ilha === cfg.zona && !z.instancia);
    const topo = Math.max(...fases.map((z) => z.nivel?.[1] ?? 1));
    const chefe = { id, nivel: topo, tempo: cfg.tempo ?? 120, ...(cfg.pos ? { pos: cfg.pos } : {}) };
    if (cfg.antes?.length) {
      const fila = cfg.antes.map((a) => ({ id: criarChefeHeroi(INIMIGOS, a, 3), nivel: topo }));
      chefe.sequencia = [...fila, { id, nivel: topo }];
    }
    for (const z of fases) z.chefe = null;

    let arena = cfg.arena && ZONAS.find((z) => z.id === cfg.arena);
    if (arena) {
      arena.chefe = { ...chefe, pos: arena.chefe?.pos };
    } else {
      arena = {
        id: `arena_${cfg.ilha}`,
        instancia: true,
        ilha: cfg.zona,
        nome: cfg.nome,
        sub: `Arena de ${curto}. Derrote ${nomeChefe}!`,
        area: cfg.area,
        nivel: [Math.max(1, topo - 3), topo],
        mobs: [Math.max(1, topo - 3), topo],
        inimigos: [],
        maxInimigos: 0,
        meta: 0,
        chefe,
        mapa: { chao: [[21783, 1]] },
      };
      ZONAS.push(arena);
    }
    arena.arenaDe = cfg.ilha;
    arena.heroiChefe = cfg.heroi ?? cfg.mob;
    arena.area = cfg.area ?? arena.area;
    if (cfg.nome) arena.nome = cfg.nome;
  }
  registrarSemanais(INIMIGOS, ZONAS);
}

function registrarSemanais(INIMIGOS, ZONAS) {
  for (const cfg of CHEFES_SEMANAIS) {
    const heroi = TRIPULANTES[cfg.heroi];
    if (!heroi) continue;
    const id = criarChefeHeroi(INIMIGOS, { berries: 60, intervalo: 1.3, ...cfg }, 4);
    ZONAS.push({
      id: `coliseu_${cfg.heroi}`,
      instancia: true,
      semanal: cfg.dia,
      heroiChefe: cfg.heroi,
      ilha: 'Coliseu',
      nome: 'Coliseu',
      sub: `Desafio de ${DIAS_SEMANA[cfg.dia]}: ${heroi.nome}`,
      area: 'op_coliseu',
      nivel: [1, 1],
      mobs: [1, 1],
      inimigos: [],
      maxInimigos: 0,
      meta: 0,
      chefe: { id, nivel: 1, tempo: 240 },
      mapa: { chao: [[21783, 1]] },
    });
  }
}
