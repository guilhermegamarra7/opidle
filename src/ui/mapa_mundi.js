import {
  htmlCardBoss, CARDS_BOSS, ICONE_PECA_CARTAZ, fragmentosBoss, totalFragmentos,
  ativarTodosFragmentos, prepararAnimacaoCard, dispararDestaqueSeHouver, cancelarDestaqueCard, fragmentosNoInventario, cardCompleto, arenaDoChefe,
} from './card_boss.js';
import { CHEFES_ILHA } from '../dados/chefes_ilha.js';
import { ZONAS, DEPOT, INIMIGOS, ILHAS, nivelLibera, chefeBloqueandoZona } from '../dados/mundo.js';
import { num } from './formato.js';
import { arenaLiberada, xpNaZona, ouroDaZona } from '../motor/combate.js';
import { TRIPULANTES } from '../dados/tripulacao.js';
import { temArteHeroi, arteHeroi, focoCardHeroi } from '../dados/cards_herois.js';
import { tabelaDrops } from '../motor/drops.js';
import { SETS, CHANCE_PECA_CHEFE_ILHA } from '../dados/sets.js';
import { BASES, TIPOS_ITEM } from '../dados/itens.js';
import { CHANCE_FRAGMENTO } from '../motor/fragmentos.js';
import { GRAND_LINE_LIBERADA, DATA_GRAND_LINE } from '../dados/config.js';

const $ = (id) => document.getElementById(id);
const fmtPctDrop = (p) => {
  const v = p * 100;
  if (v > 0 && v < 0.01) return `${v.toFixed(3).replace(/0+$/, '').replace(/\.$/, '')}%`.replace('.', ',');
  const s = v >= 10
    ? (Math.abs(v - Math.round(v)) < 0.05 ? v.toFixed(0) : v.toFixed(1))
    : v >= 1 ? v.toFixed(1).replace(/\.0$/, '') : v.toFixed(2);
  return `${s}%`.replace('.', ',');
};

export const ILHAS_EAST_BLUE_INFO = {
  foosha: {
    id: 'foosha',
    nome: 'Vila Foosha & Ilha Dawn',
    regiao: 'East Blue',
    emoji: '🏝️',
    sub: 'A vila natal de Luffy: a floresta dos macacos, os platôs dos lobos e javalis, o pântano dos jacarés e o esconderijo dos bandidos.',
    zonas: ['foosha_macacos', 'foosha_lobos', 'foosha_javalis', 'foosha_jacares', 'foosha_bandidos'],
    pin: { x: 86.4, y: 43.9 },
    barco: 0,
    nivelFaixa: 'Nv 1–15',
  },
  shells: {
    id: 'shells',
    nome: 'Shells Town',
    regiao: 'East Blue',
    emoji: '⚓',
    sub: 'A base naval da Marinha governada com punho de ferro pelo Capitão Morgan e cercada de matas perigosas.',
    zonas: ['shells_cobras', 'shells_vespas', 'shells_centopeias', 'shells_base'],
    pin: { x: 72.1, y: 53.6 },
    barco: 1,
    nivelFaixa: 'Nv 15–30',
  },
  orange: {
    id: 'orange',
    nome: 'Orange Town',
    regiao: 'East Blue',
    emoji: '🎪',
    sub: 'A cidade portuária dos cães abandonados tomada pelo infame Bando do Palhaço Buggy.',
    zonas: ['orange_ruas', 'orange_esgoto', 'orange_cidade', 'orange_esgoto_fundo', 'orange_praca_buggy'],
    pin: { x: 59.6, y: 67.0 },
    barco: 2,
    nivelFaixa: 'Nv 30–45',
  },
  samui: {
    id: 'samui',
    nome: 'Ilha Samui',
    regiao: 'East Blue',
    emoji: '❄️',
    sub: 'Picos gélidos de neve perpétua habitados por lobos brancos, tigres de montanha e ursos polares.',
    zonas: ['samui_lobos', 'samui_tigres', 'samui_ursos'],
    pin: { x: 65.0, y: 26.8 },
    barco: 2,
    nivelFaixa: 'Nv 20–30',
  },
  raros: {
    id: 'raros',
    nome: 'Ilha dos Animais Raros',
    regiao: 'East Blue',
    emoji: '🦛',
    sub: 'A ilha selvagem onde vivem as espécies híbridas de East Blue, governada pelo Hipporila.',
    zonas: ['raros_serpentes', 'raros_macacos', 'raros_vespas', 'raros_panda', 'raros_centopeias', 'raros_zebratrich', 'raros_tigres'],
    pin: { x: 54.7, y: 39.7 },
    barco: 2,
    nivelFaixa: 'Nv 120–180',
  },
  syrup: {
    id: 'syrup',
    nome: 'Vila Syrup',
    regiao: 'East Blue',
    emoji: '🌱',
    sub: 'As encostas e ladeiras pacíficas onde Usopp protegia Kaya contra a armada do Capitão Kuro.',
    zonas: ['syrup_javalis', 'syrup_vespas', 'syrup_gato_preto', 'syrup_macacos', 'syrup_gorilas', 'syrup_ladeira_kuro'],
    pin: { x: 39.3, y: 66.5 },
    barco: 2,
    nivelFaixa: 'Nv 45–60',
  },
  baratie: {
    id: 'baratie',
    nome: 'Restaurante Baratie',
    regiao: 'East Blue',
    emoji: '🍖',
    sub: 'O lendário restaurante flutuante em alto-mar comandado pelo Chef Zeff e onde Sanji se uniu ao bando.',
    zonas: ['baratie_recifes', 'baratie_navio', 'baratie_polvos', 'baratie_porao'],
    pin: { x: 25.7, y: 58.5 },
    barco: 3,
    nivelFaixa: 'Nv 60–75',
  },
  arlong: {
    id: 'arlong',
    nome: 'Arlong Park & Conomi',
    regiao: 'East Blue',
    emoji: '🦈',
    sub: 'O império marítimo dos Homens-Peixe que dominou as Ilhas Conomi e a Praia de Cocoyasi.',
    zonas: ['coco_homens_peixe', 'coco_jacares', 'coco_lobos', 'coco_toupeiras', 'coco_octopus', 'coco_panteras', 'arlong_park'],
    pin: { x: 16.4, y: 64.6 },
    barco: 3,
    nivelFaixa: 'Nv 75–90',
  },
  loguetown: {
    id: 'loguetown',
    nome: 'Loguetown',
    regiao: 'East Blue',
    emoji: '👑',
    sub: 'A Cidade do Começo e do Fim, onde Gol D. Roger nasceu e foi executado, iniciando a Grande Era dos Piratas.',
    zonas: ['logue_arena', 'logue_gladiadores', 'logue_esgoto', 'logue_forte', 'logue_plataforma'],
    pin: { x: 6.8, y: 10.4 },
    barco: 3,
    nivelFaixa: 'Nv 90–105',
  },
};

export const GRAND_LINE_PARADISE_SAGAS = {
  lost_island: {
    id: 'lost_island',
    nome: 'Lost Island',
    regiao: 'Grand Line',
    emoji: '🐒',
    sub: 'A ilha perdida tomada por Monkeys e Mantis gigantes.',
    nivelFaixa: 'Nv 105–115',
    zonas: ['lost_cidade', 'lost_alto', 'lost_mata', 'lost_morro'],
    pin: { x: 13, y: 22 },
    barco: 4,
  },
  kumo: {
    id: 'kumo',
    nome: 'Kumo Island',
    regiao: 'East Blue',
    emoji: '🕷️',
    sub: 'A ilha das aranhas: piratas na costa leste e tocas de aranhas gigantes no subsolo.',
    nivelFaixa: 'Nv 113–122',
    zonas: ['kumo_piratas', 'kumo_toca', 'kumo_ninho', 'kumo_gigantes'],
    pin: { x: 15.5, y: 24 },
    barco: 4,
  },
  gunkan_island: {
    id: 'gunkan_island',
    nome: 'Gunkan Island',
    regiao: 'Grand Line',
    emoji: '🦅',
    sub: 'Bandits na superfície e os Sennenryu nas grutas submersas.',
    nivelFaixa: 'Nv 115–125',
    zonas: ['gunkan_mata', 'gunkan_sub1', 'gunkan_sub2', 'gunkan_ninho'],
    pin: { x: 13, y: 66 },
    barco: 4,
  },
  whisky_peak: {
    id: 'whisky_peak',
    nome: 'Whisky Peak',
    regiao: 'Grand Line',
    emoji: '🌵',
    sub: 'A cidade dos cactos que recebe piratas com festa, onde os Millions da Baroque Works caçam recompensas.',
    nivelFaixa: 'Nv 125–135',
    zonas: ['whisky_portao', 'whisky_ruas', 'whisky_taverna', 'whisky_porto'],
    pin: { x: 13, y: 44 },
    barco: 4,
  },
  little_garden: {
    id: 'little_garden',
    nome: 'Little Garden',
    regiao: 'Grand Line',
    emoji: '🦖',
    sub: 'A ilha pré-histórica dos gigantes, cheia de dinossauros.',
    nivelFaixa: 'Nv 135–145',
    zonas: ['little_oeste', 'little_sul', 'little_norte', 'little_trilhas'],
    pin: { x: 22, y: 60 },
    barco: 4,
  },
  g7: {
    id: 'g7',
    nome: 'G-7 Marine Base',
    regiao: 'Grand Line',
    emoji: '⚓',
    sub: 'A base da Marinha na Grand Line: recrutas, Elite Marines, o alarme e o Vice-Almirante Garp.',
    nivelFaixa: 'Nv 145–152',
    zonas: ['g7_patio', 'g7_ala_sul', 'g7_quartel', 'g7_alarme', 'g7_ringue'],
    pin: { x: 25, y: 18 },
    barco: 4,
  },
  drum: {
    id: 'drum',
    nome: 'Ilha de Drum (Reino de Sakura)',
    regiao: 'Grand Line',
    emoji: '🏔️',
    sub: 'Inverno eterno: Wolves, Lapahns e o temível Dire Wolf.',
    nivelFaixa: 'Nv 145–175',
    zonas: ['drum_lobos', 'drum_bunny', 'drum_vila', 'drum_leste'],
    pin: { x: 18.8, y: 31.4 },
    barco: 4,
  },
  nanimonai: {
    id: 'nanimonai',
    nome: 'Nanimonai · Ilha dos Pássaros',
    regiao: 'Grand Line',
    emoji: '🐦',
    sub: 'Rochedos no meio do mar onde vivem os Hatchlings e os Birds gigantes.',
    nivelFaixa: 'Nv 175–185',
    zonas: ['nanimonai_ninho', 'nanimonai_oeste', 'nanimonai_leste', 'nanimonai_sul'],
    pin: { x: 27, y: 22 },
    barco: 4,
  },
  nige_hashiru: {
    id: 'nige_hashiru',
    nome: 'Nige Hashiru',
    regiao: 'Grand Line',
    emoji: '🥷',
    sub: 'A ilha dos ninjas, sumôs e samurais.',
    nivelFaixa: 'Nv 185–200',
    zonas: ['nige_porto', 'nige_cidade', 'nige_dojo', 'nige_castelo'],
    pin: { x: 30, y: 38 },
    barco: 4,
  },
  alabasta: {
    id: 'alabasta',
    nome: 'Reino de Alabasta',
    regiao: 'Grand Line',
    emoji: '🏜️',
    sub: 'O reino do deserto: Geckos, Rhinoceros, Leões e o Rei Escorpião.',
    nivelFaixa: 'Nv 200–280',
    zonas: ['alabasta_leste', 'alabasta_sul', 'alabasta_oeste', 'alabasta_dunas'],
    pin: { x: 31.9, y: 77.1 },
    barco: 5,
  },
  jaya: {
    id: 'jaya',
    nome: 'Jaya & Mock Town',
    regiao: 'Grand Line',
    emoji: '🌴',
    sub: 'A ilha sem lei cercada pela selva densa dos primatas.',
    nivelFaixa: 'Nv 280–320',
    zonas: ['jaya_selva'],
    pin: { x: 36.1, y: 56.4 },
    barco: 6,
  },
  skypiea: {
    id: 'skypiea',
    nome: 'Skypiea · Ilha do Céu',
    regiao: 'Grand Line',
    emoji: '☁️',
    sub: 'Upper Yard, o mar de nuvens brancas e o Santuário do Deus Enel (200M Volts).',
    nivelFaixa: 'Nv 320–400',
    zonas: ['skypiea_shandora', 'skypiea_santuario'],
    pin: { x: 47.9, y: 31.4 },
    barco: 6,
  },
  water7: {
    id: 'water7',
    nome: 'Water 7 · Metrópole dos Canais',
    regiao: 'Grand Line',
    emoji: '🌊',
    sub: 'A lendária cidade dos carpinteiros da Galley-La e os canais de Yagara Bull.',
    nivelFaixa: 'Nv 400–450',
    zonas: ['water7_canais'],
    pin: { x: 54.2, y: 62.9 },
    barco: 6,
  },
  enies_lobby: {
    id: 'enies_lobby',
    nome: 'Enies Lobby & CP9',
    regiao: 'Grand Line',
    emoji: '⚖️',
    sub: 'A ilha judiciária do Governo Mundial e o confronto contra Rob Lucci na Torre da Justiça.',
    nivelFaixa: 'Nv 450–520',
    zonas: ['enies_patio', 'enies_torre'],
    pin: { x: 58.3, y: 68.6 },
    barco: 6,
  },
  thriller_bark: {
    id: 'thriller_bark',
    nome: 'Thriller Bark · Triângulo Florian',
    regiao: 'Grand Line',
    emoji: '👻',
    sub: 'O navio-ilha fantasma de Gecko Moriah, o zumbi lendário Ryuma e o titã Oars.',
    nivelFaixa: 'Nv 520–620',
    zonas: ['thriller_cemiterio', 'thriller_mansao', 'thriller_patio'],
    pin: { x: 63.9, y: 50.7 },
    barco: 6,
  },
  sabaody: {
    id: 'sabaody',
    nome: 'Arquipélago Sabaody',
    regiao: 'Grand Line',
    emoji: '🌳',
    sub: 'Manguezais de árvores Yarukiman onde os piratas preparam seus navios.',
    nivelFaixa: 'Nv 620–680',
    zonas: ['sabaody_manguezais'],
    pin: { x: 77.4, y: 31.1 },
    barco: 6,
  },
  amazon_lily: {
    id: 'amazon_lily',
    nome: 'Amazon Lily · Ilha das Kuja',
    regiao: 'Grand Line',
    emoji: '🐍',
    sub: 'A terra das guerreiras Kuja governada pela Imperatriz Pirata Boa Hancock.',
    nivelFaixa: 'Nv 680–720',
    zonas: ['amazon_lily_arena'],
    pin: { x: 83.7, y: 58.0 },
    barco: 6,
  },
  kuraigana: {
    id: 'kuraigana',
    nome: 'Kuraigana',
    regiao: 'Grand Line',
    emoji: '🦍',
    sub: 'A ilha sombria de Mihawk, dominada pelos Humandrills.',
    nivelFaixa: 'Nv 620–640',
    zonas: ['kuraigana_floresta', 'kuraigana_ruinas', 'kuraigana_norte', 'kuraigana_sul'],
    pin: { x: 76, y: 70 },
    barco: 6,
  },
  impel_down: {
    id: 'impel_down',
    nome: 'Impel Down · A Grande Prisão Submarina',
    regiao: 'Grand Line',
    emoji: '⛓️',
    sub: 'Os seis níveis do inferno subaquático guardados pelo diretor Magellan.',
    nivelFaixa: 'Nv 720–780',
    zonas: ['impel_nivel1', 'impel_nivel4', 'impel_nivel6'],
    pin: { x: 85.5, y: 72.0 },
    barco: 6,
  },
  marineford: {
    id: 'marineford',
    nome: 'Marineford · QG da Marinha',
    regiao: 'Grand Line',
    emoji: '⚓',
    sub: 'A Praça da Execução e a baía congelada onde ocorreu a Guerra dos Melhores.',
    nivelFaixa: 'Nv 780–850',
    zonas: ['marineford_baia', 'marineford_praca'],
    pin: { x: 91.5, y: 76.0 },
    barco: 6,
  },
};

export const NOVO_MUNDO_SAGAS = {
  punk_hazard: {
    id: 'punk_hazard',
    nome: 'Punk Hazard',
    regiao: 'Novo Mundo',
    emoji: '🌋',
    sub: 'A ilha dividida entre gelo e fogo do cientista louco Caesar Clown.',
    nivelFaixa: 'Nv 850–920',
    zonas: ['punk_hazard_chamas', 'punk_hazard_lab'],
    pin: { x: 23.5, y: 47.0 },
    barco: 6,
  },
  dressrosa: {
    id: 'dressrosa',
    nome: 'Reino de Dressrosa',
    regiao: 'Novo Mundo',
    emoji: '🎪',
    sub: 'O Coliseu Corrida e os segredos do Shichibukai Donquixote Doflamingo.',
    nivelFaixa: 'Nv 920–1000',
    zonas: ['dressrosa_coliseu'],
    pin: { x: 43.3, y: 35.0 },
    barco: 6,
  },
  whole_cake: {
    id: 'whole_cake',
    nome: 'Whole Cake Island',
    regiao: 'Novo Mundo',
    emoji: '🍰',
    sub: 'A Floresta da Sedução e o palácio da Yonkou Charlotte Linlin (Big Mom).',
    nivelFaixa: 'Nv 1000–1100',
    zonas: ['whole_cake_floresta'],
    pin: { x: 61.5, y: 46.0 },
    barco: 6,
  },
  wano: {
    id: 'wano',
    nome: 'País de Wano & Onigashima',
    regiao: 'Novo Mundo',
    emoji: '🏯',
    sub: 'A terra feudal dos samurais e a fortaleza na caveira de Kaido das Cem Feras.',
    nivelFaixa: 'Nv 1100–1250',
    zonas: ['wano_kuri', 'wano_onigashima', 'wano_cupula'],
    pin: { x: 86.0, y: 49.0 },
    barco: 6,
  },
};

function faixaIlha(info) {
  const nv = (info.zonas ?? []).map((z) => (typeof z === 'number' ? ZONAS[z] : ZONAS.find((x) => x.id === z))?.nivel).filter(Boolean);
  if (!nv.length) return info.nivelFaixa;
  return `Nv ${Math.min(...nv.map((n) => n[0]))}–${Math.max(...nv.map((n) => n[1]))}`;
}

function rotuloNivel(z) {
  if (!z) return '';
  if (z.nivel && Array.isArray(z.nivel)) return `Nv ${z.nivel[0]}–${z.nivel[1]}`;
  if (z.desbloqueio !== undefined) return z.desbloqueio ? `Nv ${z.desbloqueio}+` : 'Nv 1+';
  return `Nv ${z.nivelMin || 1}+`;
}

const CARTA_EAST_BLUE = [
  { id: 'foosha', arte: 'ilha_dawn', x: 86, y: 34, w: 16, porto: [-10, 6] },
  { id: 'shells', arte: 'ilha_shells', x: 68, y: 15, w: 15, porto: [-10, 6] },
  { id: 'orange', arte: 'ilha_orange', x: 67, y: 60, w: 15, porto: [-10, 4] },
  { id: 'syrup', arte: 'ilha_syrup', x: 48, y: 38, w: 15, porto: [10, 6] },
  { id: 'baratie', arte: 'ilha_baratie', x: 45, y: 76, w: 12, porto: [9, 2] },
  { id: 'arlong', arte: 'ilha_conomi', x: 27, y: 22, w: 16, porto: [10, 8] },
  { id: 'loguetown', arte: 'ilha_loguetown', x: 26, y: 72, w: 15, porto: [10, 4] },
];

const EFEITOS_EAST_BLUE = '';

function htmlCartaViva(estado, selecionada, barco) {
  const ilhas = CARTA_EAST_BLUE.map((c) => {
    const info = ILHAS_EAST_BLUE_INFO[c.id];
    const liberada = info.zonas.some((zi) => estado?.zonas?.[zi]?.liberada);
    const aqui = info.zonas.includes(estado?.zonaAtual);
    const cls = `cv-ilha${liberada ? '' : ' bloqueada'}${selecionada === c.id ? ' selecionada' : ''}`;
    return `
      <button class="${cls}" data-pin-ilha="${c.id}" style="left:${c.x}%;top:${c.y}%;width:${c.w}%;--atraso:${(c.x % 7) * -0.6}s">
        <span class="cv-espuma"></span>
        <img src="assets/carta/${c.arte}.png" alt="" draggable="false">
        ${liberada ? '' : '<span class="cv-nevoa"><img src="assets/carta/nuvem1.png" alt=""><img src="assets/carta/nuvem3.png" alt=""></span>'}
        <span class="cv-placa"><b>${info.nome}</b><small>${liberada ? faixaIlha(info) : '🔒 ' + faixaIlha(info)}</small>${aqui ? '<i>📍 Aqui</i>' : ''}</span>
      </button>`;
  }).join('');

  const pts = CARTA_EAST_BLUE.map((c) => [c.x, c.y]);
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1]; const [x1, y1] = pts[i];
    d += ` Q${(x0 + x1) / 2 + (y1 - y0) * 0.25} ${(y0 + y1) / 2 - (x1 - x0) * 0.1} ${x1} ${y1}`;
  }

  return `
    <div class="nautica-body carta-viva">
      <div class="cv-palco">
      <div class="cv-mar"></div><div class="cv-brilho"></div>
      ${EFEITOS_EAST_BLUE}
      <svg class="cv-rota" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="${d}"/></svg>
      ${ilhas}
      <div class="cv-barco${barco.esquerda ? ' esquerda' : ''}" style="left:${barco.de[0]}%;top:${barco.de[1]}%" data-para="${barco.para[0]},${barco.para[1]}">
        <img src="assets/carta/barco.png" alt="Going Merry" draggable="false">
      </div>
      <div class="cv-nuvens">
        <img src="assets/carta/nuvem1.png" style="top:4%;--v:95s;--d:-20s;width:16%" alt="">
        <img src="assets/carta/nuvem2.png" style="top:44%;--v:120s;--d:-70s;width:13%" alt="">
        <img src="assets/carta/nuvem3.png" style="top:78%;--v:105s;--d:-45s;width:11%" alt="">
        <img src="assets/carta/nuvem4.png" style="top:18%;--v:140s;--d:-100s;width:9%" alt="">
      </div>
      </div>
    </div>`;
}

const MAPAS_OPIDLE = {
  east: {
    img: 'assets/mapas/op_east_blue.webp', w: 3398, h: 2041, d: 240,
    ilhas: [
      ['foosha', 2725, 575, 200], ['shells', 2441, 404, 380], ['samui', 2426, 745], ['orange', 2232, 1003, 280],
      ['raros', 1860, 810, 260], ['syrup', 1568, 1226, 280], ['baratie', 1164, 1342, 160], ['arlong', 826, 928, 340], ['loguetown', 548, 1754, 230],
      ['kumo', 713, 1470, 200],
    ],
    enfeites: [['Tequila Wolf', 1888, 96], ['Marine Base', 1728, 1450], ['Marine Headquarters', 230, 1365]],
    saida: { x: 278, y: 1940, para: 'gl', rotulo: 'Reverse Mountain · Grand Line ▶' },
  },
  gl: {
    img: 'assets/mapas/op_grand_line.webp', w: 4517, h: 1353, d: 170,
    ilhas: [
      ['lost_island', 670, 840], ['gunkan_island', 545, 740], ['whisky_peak', 614, 428], ['little_garden', 1264, 603, 200], ['g7', 1756, 276],
      ['nanimonai', 1208, 1110, 200], ['drum', 2139, 957, 300], ['nige_hashiru', 2525, 892], ['alabasta', 2308, 502, 260],
      ['alabasta', 2664, 477, 260], ['jaya', 2832, 835, 200], ['skypiea', 3025, 785], ['water7', 3475, 775],
      ['enies_lobby', 3854, 858], ['thriller_bark', 3522, 300, 220], ['sabaody', 4037, 616, 200], ['amazon_lily', 3626, 1246, 200],
      ['kuraigana', 3782, 410], ['impel_down', 4028, 1196], ['marineford', 4164, 882],
    ],
    enfeites: [['Boin Archipelago', 981, 816], ['Long Ring Long Land', 3185, 578], ['Banaro Island', 3343, 940], ['Fish-Man Island', 4328, 523]],
    saida: { x: 172, y: 588, para: 'east', rotulo: '◀ Twin Cape · East Blue' },
  },
};
const ROTA_PARAISO = { ...ILHAS_EAST_BLUE_INFO, ...GRAND_LINE_PARADISE_SAGAS };
const ORDEM_EAST = ['foosha', 'shells', 'samui', 'orange', 'raros', 'syrup', 'baratie', 'arlong', 'loguetown', 'kumo'];
const CHAVE_REVELADAS = 'opidle_ilhas_reveladas';
function lerReveladas() {
  try { const v = localStorage.getItem(CHAVE_REVELADAS); return v ? new Set(JSON.parse(v)) : null; } catch { return null; }
}
function salvarReveladas(set) {
  try { localStorage.setItem(CHAVE_REVELADAS, JSON.stringify([...set])); } catch {  }
}

for (const lista of [ILHAS_EAST_BLUE_INFO, GRAND_LINE_PARADISE_SAGAS, NOVO_MUNDO_SAGAS]) {
  for (const info of Object.values(lista)) {
    info.zonas = info.zonas.map((id) => ZONAS.findIndex((z) => z.id === id)).filter((i) => i >= 0);
  }
}

export function criarMapaMundi(acoes) {
  const modal = $('mapaMundi');
  const corpo = $('mapaMundiCorpo');
  let estadoAtual = null;

  let abaAtiva = 'paraiso';
  let ilhaSelecionadaId = 'foosha';
  let barcoEm = null;
  let metadeGL = false;
  const GRAND_LINE_BLOQUEADA = !GRAND_LINE_LIBERADA;
  let cartasAbertas = false;
  let faseSel;
  let bauGrauSel = 'comum';
  let pecaDropSel = null;
  let atlas = null;
  fetch('assets/atlas.json').then((r) => r.json()).then((a) => { atlas = a; if (cartasAbertas && !modal.hidden) renderizar(); }).catch(() => {});

  function fechar() {
    cancelarDestaqueCard();
    modal.hidden = true;
    cartasAbertas = false;
  }

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || modal.hidden) return;
    if (document.querySelector('.cb-destaque')) return;
    e.stopPropagation();
    if (cartasAbertas) { cartasAbertas = false; renderizar(); } else fechar();
  }, true);

  let revelando = null;

  function abrir(estado) {
    if (estado) estadoAtual = estado;
    detectarIlhaAtual();
    const libs = ORDEM_EAST.filter((k) => ROTA_PARAISO[k]?.zonas.some(isZonaLiberada));
    let vistas = lerReveladas();
    if (!vistas) { vistas = new Set(libs); salvarReveladas(vistas); }
    revelando = libs.find((k) => !vistas.has(k)) ?? null;
    modal.hidden = false;
    vista = { z: 1, x: 0, y: 0, metade: null };
    const za = estadoAtual?.zonaAtual;
    const ilhaAqui = !revelando && Object.keys(ROTA_PARAISO).find((k) => ROTA_PARAISO[k]?.zonas?.includes(za));
    cartasAbertas = !!ilhaAqui;
    if (ilhaAqui) { ilhaSelecionadaId = ilhaAqui; faseSel = undefined; bauGrauSel = 'comum'; pecaDropSel = null; }
    renderizar();
    const alvo = revelando ?? ilhaSugerida();
    const zoom = revelando ? 2.6 : 2.1;
    requestAnimationFrame(() => requestAnimationFrame(() => focarIlha(alvo, zoom)));
    if (revelando) tocarRevelacao(revelando, vistas);
  }

  function ilhaSugerida() {
    const za = estadoAtual?.zonaAtual;
    const aqui = ORDEM_EAST.find((k) => ROTA_PARAISO[k]?.zonas.includes(za));
    if (aqui) return aqui;
    const lider = estadoAtual?.tripulantes?.[estadoAtual?.party?.[0]];
    const nv = lider?.nivel ?? 1;
    const faixa = (k) => {
      const ns = ROTA_PARAISO[k].zonas.map((zi) => ZONAS[zi]?.nivel).filter(Boolean);
      return ns.length ? [Math.min(...ns.map((n) => n[0])), Math.max(...ns.map((n) => n[1]))] : [Infinity, -Infinity];
    };
    const naFaixa = ORDEM_EAST.find((k) => { const [a, b] = faixa(k); return nv >= a && nv <= b; });
    if (naFaixa) return naFaixa;
    return nv > faixa(ORDEM_EAST.at(-1))[1] ? ORDEM_EAST.at(-1) : ORDEM_EAST[0];
  }

  function focarIlha(key, z) {
    const m = MAPAS_OPIDLE[metadeGL ? 'gl' : 'east'];
    const pos = m.ilhas.find(([k]) => k === key);
    const rol = corpo.querySelector('.mapa-paraiso .mp-rolagem');
    const carta = rol?.querySelector('.mp-carta');
    if (!pos || !carta) return;
    const [, x, y, d = m.d] = pos;
    const px = (x / m.w) * carta.offsetWidth, py = ((y - d * 0.3) / m.h) * carta.offsetHeight;
    vista.z = z;
    vista.x = rol.clientWidth / 2 - carta.offsetLeft - px * z;
    vista.y = rol.clientHeight / 2 - carta.offsetTop - py * z;
    carta.classList.add('mp-voo');
    aplicarVista();
    setTimeout(() => carta.classList.remove('mp-voo'), 1300);
  }

  function tocarRevelacao(key, vistas) {
    const info = ROTA_PARAISO[key];
    setTimeout(() => {
      const btn = corpo.querySelector(`.mp-ilha[data-pin-ilha="${key}"]`);
      const rol = corpo.querySelector('.mp-rolagem');
      if (!btn || !rol) return;
      btn.classList.add('revelando');
      rol.insertAdjacentHTML('beforeend', `
        <div class="mp-revelacao">
          <div class="mp-rev-faixa"><small>Nova ilha desbloqueada</small><b>${info.nome}</b><span>${faixaIlha(info)}</span></div>
        </div>`);
      setTimeout(() => rol.classList.add('tremendo'), 900);
      setTimeout(() => rol.classList.remove('tremendo'), 1400);
      setTimeout(() => {
        btn.classList.remove('bloqueada');
        corpo.querySelectorAll(`.mp-rotulo[data-grupo="${key}"]`).forEach((r) => {
          r.classList.remove('bloqueada');
          r.querySelector('small').textContent = faixaIlha(info);
        });
      }, 1100);
      setTimeout(() => {
        btn.classList.remove('revelando');
        corpo.querySelector('.mp-revelacao')?.remove();
      }, 4200);
      vistas.add(key);
      salvarReveladas(vistas);
      revelando = null;
    }, 1000);
  }

  function detectarIlhaAtual() {
    if (!estadoAtual) return;
    const za = estadoAtual.zonaAtual;
    if (za === -1) {
      abaAtiva = 'depot';
      return;
    }
    for (const [key, info] of Object.entries(ILHAS_EAST_BLUE_INFO)) {
      if (info.zonas.includes(za)) {
        abaAtiva = 'paraiso';
        metadeGL = false;
        ilhaSelecionadaId = key;
        return;
      }
    }
    for (const [key, saga] of Object.entries(GRAND_LINE_PARADISE_SAGAS)) {
      if (saga.zonas.includes(za)) {
        abaAtiva = 'paraiso';
        metadeGL = !GRAND_LINE_BLOQUEADA;
        ilhaSelecionadaId = key;
        return;
      }
    }
    for (const [key, saga] of Object.entries(NOVO_MUNDO_SAGAS)) {
      if (saga.zonas.includes(za)) {
        abaAtiva = 'novo_mundo';
        ilhaSelecionadaId = key;
        return;
      }
    }
    abaAtiva = 'paraiso';
    ilhaSelecionadaId = 'foosha';
  }

  corpo.addEventListener('click', (e) => {
    if (e.target.matches('[data-fechar]') || e.target.closest('[data-fechar]')) {
      fechar();
      return;
    }

    const btnAba = e.target.closest('[data-aba]');
    if (btnAba) {
      abaAtiva = btnAba.dataset.aba;
      cartasAbertas = false;
      renderizar();
      return;
    }

    const seta = e.target.closest('[data-metade]');
    if (seta) {
      if (seta.disabled || (GRAND_LINE_BLOQUEADA && seta.dataset.metade === 'gl')) return;
      metadeGL = seta.dataset.metade === 'gl';
      renderizar();
      return;
    }

    const pin = e.target.closest('[data-pin-ilha]');
    if (pin) {
      ilhaSelecionadaId = pin.dataset.pinIlha;
      cartasAbertas = true;
      faseSel = undefined;
      bauGrauSel = 'comum';
      pecaDropSel = null;
      renderizar();
      return;
    }

    const btnBau = e.target.closest('[data-bau-grau]');
    if (btnBau) {
      bauGrauSel = btnBau.dataset.bauGrau;
      if (pecaDropSel?.origem === 'chefe') pecaDropSel = null;
      atualizarCardDrops();
      return;
    }
    const btnPeca = e.target.closest('[data-drop-peca]');
    if (btnPeca) {
      const origem = btnPeca.dataset.dropOrigem;
      const chave = btnPeca.dataset.dropPeca;
      pecaDropSel = pecaDropSel?.origem === origem && pecaDropSel?.chave === chave ? null : { origem, chave };
      atualizarCardDrops();
      return;
    }

    const encB = e.target.closest('[data-encaixar-boss]');
    if (encB) {
      const h = encB.dataset.encaixarBoss;
      const res = ativarTodosFragmentos(estadoAtual, h);
      if (res) {
        prepararAnimacaoCard(h, res.inicio);
        acoes.salvar?.();
        trocarFase();
      }
      return;
    }

    const noFase = e.target.closest('[data-fase-no]');
    if (noFase) { faseSel = Number(noFase.dataset.faseNo); trocarFase(); return; }
    if (e.target.closest('[data-fechar-gaveta]')) { faseSel = null; trocarFase(); return; }

    if (e.target.closest('[data-fechar-cartas]') || e.target.classList.contains('fc-fundo')) {
      cancelarDestaqueCard();
      cartasAbertas = false;
      renderizar();
      return;
    }

    const btnZarpar = e.target.closest('[data-zarpar]');
    if (btnZarpar && !btnZarpar.disabled) {
      const zi = Number(btnZarpar.dataset.zarpar);
      acoes.mudarZona(zi);
      fechar();
      return;
    }

    const btnArena = e.target.closest('[data-arena]');
    if (btnArena && !btnArena.disabled) {
      acoes.entrarArena(Number(btnArena.dataset.arena));
      fechar();
      return;
    }

    const btnVoltarDepot = e.target.closest('[data-voltar-depot]');
    if (btnVoltarDepot && !btnVoltarDepot.disabled) {
      acoes.mudarZona(-1);
      fechar();
      return;
    }
  });

  modal.addEventListener('click', (e) => {
    if (e.target === modal) fechar();
  });

  const ZOOM_MAX = 4;
  let vista = { z: 1, x: 0, y: 0, metade: null };
  function aplicarVista() {
    const rol = corpo.querySelector('.mapa-paraiso .mp-rolagem');
    const carta = rol?.querySelector('.mp-carta');
    if (!carta) return;
    const metade = metadeGL ? 'gl' : 'east';
    if (vista.metade !== metade) vista = { z: 1, x: 0, y: 0, metade };
    const W = rol.clientWidth, H = rol.clientHeight;
    const bx = carta.offsetLeft, by = carta.offsetTop, w = carta.offsetWidth * vista.z, h = carta.offsetHeight * vista.z;
    const limitar = (t, base, tam, janela) => (tam <= janela ? (janela - tam) / 2 - base : Math.min(-base, Math.max(janela - base - tam, t)));
    vista.x = limitar(vista.x, bx, w, W);
    vista.y = limitar(vista.y, by, h, H);
    carta.style.transformOrigin = '0 0';
    carta.style.transform = `translate(${vista.x}px, ${vista.y}px) scale(${vista.z})`;
    rol.classList.toggle('com-zoom', vista.z > 1);
  }

  let arraste = null;
  corpo.addEventListener('pointerdown', (e) => {
    const rol = e.target.closest('.mapa-paraiso .mp-rolagem');
    if (rol && e.button === 0) arraste = { x: e.clientX, y: e.clientY, ix: vista.x, iy: vista.y, moveu: false };
  });
  window.addEventListener('pointermove', (e) => {
    if (!arraste) return;
    const dx = e.clientX - arraste.x, dy = e.clientY - arraste.y;
    if (Math.abs(dx) + Math.abs(dy) > 4) arraste.moveu = true;
    if (!arraste.moveu) return;
    vista.x = arraste.ix + dx;
    vista.y = arraste.iy + dy;
    aplicarVista();
  });
  window.addEventListener('pointerup', () => { setTimeout(() => { arraste = null; }, 0); });
  corpo.addEventListener('click', (e) => { if (arraste?.moveu) { e.stopPropagation(); e.preventDefault(); } }, true);
  corpo.addEventListener('wheel', (e) => {
    const rol = e.target.closest('.mapa-paraiso .mp-rolagem');
    const carta = rol?.querySelector('.mp-carta');
    if (!carta) return;
    e.preventDefault();
    const z = Math.min(ZOOM_MAX, Math.max(1, vista.z * (e.deltaY < 0 ? 1.2 : 1 / 1.2)));
    const r = rol.getBoundingClientRect();
    const sx = e.clientX - r.left - carta.offsetLeft, sy = e.clientY - r.top - carta.offsetTop;
    vista.x = sx - ((sx - vista.x) / vista.z) * z;
    vista.y = sy - ((sy - vista.y) / vista.z) * z;
    vista.z = z;
    aplicarVista();
  }, { passive: false });
  window.addEventListener('resize', aplicarVista);

  corpo.addEventListener('mouseover', (e) => {
    const g = e.target.closest?.('[data-grupo]');
    const key = g?.dataset.grupo ?? null;
    corpo.querySelectorAll('.mp-ilha, .mp-rotulo').forEach((el) => el.classList.toggle('acesa', el.dataset.grupo === key));
  });

  function isZonaLiberada(zi) {
    return Boolean(estadoAtual?.zonas[zi]?.liberada);
  }

  function getStatusZona(zi) {
    const z = ZONAS[zi];
    if (!z) return { classe: 'bloqueada', texto: 'Bloqueada' };
    const prog = estadoAtual?.zonas[zi];
    const liberada = isZonaLiberada(zi);
    if (!liberada) {
      const bloq = chefeBloqueandoZona(estadoAtual, zi);
      const nomeChefe = bloq ? (INIMIGOS[bloq.chefeId]?.nome ?? 'o chefe da ilha') : null;
      const maior = Math.max(1, ...(estadoAtual?.party ?? []).map((id) => estadoAtual.tripulantes[id]?.nivel ?? 1));
      const precisaNv = maior < nivelLibera(z);
      return {
        classe: 'bloqueada',
        texto: bloq
          ? (precisaNv ? `🔒 Nv ${nivelLibera(z)} + Derrote ${nomeChefe}` : `🔒 Derrote ${nomeChefe}`)
          : `🔒 Nv ${nivelLibera(z)} necessário`,
      };
    }
    if (prog?.concluida) {
      return {
        classe: 'concluida',
        texto: `✓ Concluída (${num(prog.abates || 0)} abates)`,
      };
    }
    return {
      classe: 'liberada',
      texto: `✓ Liberada (${num(prog?.abates || 0)} abates)`,
    };
  }

  function retrato(id, tam) {
    const o = INIMIGOS[id]?.outfits?.[0];
    const def = atlas?.outfits?.[o];
    if (!def) return `<span class="vi-retrato" style="width:${tam}px;height:${tam}px"></span>`;
    const k = Math.min(tam / def.w, tam / def.h) * (def.w > 64 ? 1.3 : 1.6);
    const [ax, ay] = def.ancora ?? [def.w / 2, def.h / 2];
    return `<span class="vi-retrato" style="width:${tam}px;height:${tam}px"><i style="width:${def.w}px;height:${def.h}px;background-image:url('assets/outfits/${o}.png');background-position:0 -${def.h * 2}px;transform:translate(${(tam / 2 - ax * k).toFixed(1)}px,${(tam / 2 - ay * k).toFixed(1)}px) scale(${k.toFixed(3)})"></i></span>`;
  }

  function cartaChefe(info, i) {
    const zi = ZONAS.findIndex((z) => z.arenaDe === info.id);
    if (zi < 0) return '';
    const z = ZONAS[zi];
    const chefe = INIMIGOS[z.chefe.id];
    const lib = arenaLiberada(estadoAtual, zi);
    const venceu = estadoAtual?.zonas[zi]?.concluida;
    const atual = estadoAtual?.zonaAtual === zi;
    return `
      <div class="fc-carta chefe arena${lib ? '' : ' bloqueada'}${venceu ? ' concluida' : ''}" style="--i:${i}">
        <div class="fc-topo"><span class="fc-fase">CHEFE</span><span class="fc-sep">·</span><span class="fc-nivel">Nv ${z.chefe.nivel}</span></div>
        <div class="fc-arte">
          ${retrato(z.chefe.id, 96)}
          ${lib ? '' : '<span class="fc-cadeado">BLOQUEADO</span>'}
        </div>
        <h4><span>${chefe.nome}</span>${chefe.titulo ? `<small class="fc-epiteto">${chefe.titulo}</small>` : ''}</h4>
        <div class="fc-mobs"><span>${z.nome}</span></div>
        <div class="fc-rodape">
          <div class="fc-drops">${venceu ? 'Derrotado' : '1 contra a tripulação'}</div>
          <button class="fc-entrar" data-arena="${zi}" ${!lib || atual ? 'disabled' : ''}>${atual ? 'Lutando' : lib ? 'Enfrentar' : `Nv ${z.chefe.nivel}`}</button>
        </div>
      </div>`;
  }

  const POS_FASES = {
    foosha_macacos: [0.825, 0.563], foosha_lobos: [0.452, 0.634], foosha_javalis: [0.452, 0.311],
    foosha_jacares: [0.320, 0.709], foosha_bandidos: [0.164, 0.559],
    shells_cobras: [0.815, 0.723], shells_vespas: [0.329, 0.506], shells_centopeias: [0.275, 0.349], shells_base: [0.566, 0.538],
    samui_lobos: [0.675, 0.627], samui_tigres: [0.354, 0.400], samui_ursos: [0.568, 0.264],
    samui_ursos_vermelhos: [0.700, 0.300],
    orange_ruas: [0.629, 0.770], orange_cidade: [0.489, 0.402], orange_esgoto: [0.521, 0.460], orange_esgoto_fundo: [0.560, 0.560], orange_praca_buggy: [0.376, 0.406],
    syrup_javalis: [0.725, 0.565], syrup_vespas: [0.840, 0.279], syrup_gato_preto: [0.745, 0.667],
    syrup_macacos: [0.230, 0.614], syrup_gorilas: [0.235, 0.295], syrup_ladeira_kuro: [0.625, 0.700],
    baratie_recifes: [0.270, 0.347], baratie_navio: [0.730, 0.582], baratie_porao: [0.707, 0.445],
    baratie_polvos: [0.421, 0.506],
    coco_jacares: [0.562, 0.779], coco_lobos: [0.832, 0.592], coco_homens_peixe: [0.174, 0.644],
    coco_octopus: [0.485, 0.613], coco_panteras: [0.590, 0.179], coco_toupeiras: [0.700, 0.380],
    arlong_park: [0.160, 0.800],
    logue_arena: [0.171, 0.645], logue_gladiadores: [0.637, 0.495], logue_esgoto: [0.737, 0.654], logue_forte: [0.341, 0.614],
    logue_plataforma: [0.510, 0.320],
  };
  const MAPA_FASES = {
    foosha: ['ilha_foosha_op.png', 2.1417], shells: ['ilha_shells_op.png', 1.7731], samui: ['ilha_samui_op.png', 0.9345],
    orange: ['ilha_orange_op.png', 0.9080], syrup: ['ilha_syrup_op.png', 1.5455], baratie: ['ilha_baratie_op.png', 1.4490],
    arlong: ['ilha_arlong_op.png', 1.3771], loguetown: ['ilha_logue_op.png', 2.1422],
  };
  const imagemIlha = (info) => {
    const m = MAPA_FASES[info.id];
    if (m) return { imagem: `assets/mapas/${m[0]}`, proporcao: m[1] };
    return ILHAS[info.nome]?.imagem ? ILHAS[info.nome] : null;
  };
  function espalhar(pos, prop, minimo = 0.17) {
    for (let it = 0; it < 40; it++) {
      let mexeu = false;
      for (let i = 0; i < pos.length; i++) for (let j = i + 1; j < pos.length; j++) {
        const dx = (pos[j][0] - pos[i][0]) * prop, dy = pos[j][1] - pos[i][1];
        const d = Math.hypot(dx, dy) || 1e-3;
        if (d >= minimo) continue;
        const k = (minimo - d) / 2 / d;
        pos[i] = [pos[i][0] - (dx * k) / prop, pos[i][1] - dy * k];
        pos[j] = [pos[j][0] + (dx * k) / prop, pos[j][1] + dy * k];
        mexeu = true;
      }
      for (const p of pos) { p[0] = Math.min(0.93, Math.max(0.07, p[0])); p[1] = Math.min(0.9, Math.max(0.1, p[1])); }
      if (!mexeu) break;
    }
    return pos;
  }
  function posicoesAuto(n) {
    return Array.from({ length: n }, (_, i) => [0.12 + (0.76 * i) / Math.max(1, n - 1), i % 2 ? 0.66 : 0.36]);
  }
  function infoZona(zi) {
    const z = ZONAS[zi];
    const lib = isZonaLiberada(zi);
    const atual = estadoAtual?.zonaAtual === zi;
    const prog = estadoAtual?.zonas[zi];
    const mobs = [...new Set((z.inimigos || []).map(([id]) => id))];
    const chefeId = typeof z.chefe === 'string' ? z.chefe : z.chefe?.id;
    const berries = ouroDaZona(zi);
    const lista = chefeId && !mobs.includes(chefeId) ? [chefeId, ...mobs] : mobs;
    const ilhaZ = ZONAS.find((x) => x.arenaDe && x.ilha === z.ilha && x.chefe?.id);
    return { z, lib, atual, prog, mobs: lista, retr: lista[0] ?? ilhaZ?.chefe.id, berries };
  }
  function xpDaParty(zi, lateral = false) {
    const party = estadoAtual?.party ?? [];
    if (!party.length) return '';
    const chips = party.map((id) => {
      const x = xpNaZona(estadoAtual, id, zi);
      if (!x.faixaTxt) return '';
      const cls = x.mult >= 1 && !x.teto ? 'xp-cheio' : x.mult <= 0.1 || x.teto ? 'xp-ruim' : 'xp-meio';
      const nome = TRIPULANTES[id]?.curto ?? TRIPULANTES[id]?.nome ?? id;
      const pct = `${Math.round(x.mult * 100)}%${x.teto ? '⛔' : ''}`;
      const tit = `${nome} (Nv ${estadoAtual.tripulantes[id].nivel}) · ${pct} XP · ${x.motivo}`;
      if (!temArteHeroi(id)) return `<span class="${cls}" title="${tit}">${nome} ${pct}</span>`;
      return `<div class="fm-carta ${cls}" title="${tit}"><img src="${arteHeroi(id)}" alt="${nome}" loading="lazy" style="object-position:${focoCardHeroi(id)}"><span>${pct}</span></div>`;
    }).join('');
    if (!chips) return '';
    return lateral ? `<div class="fm-xp lc-xp">${chips}</div>` : `<div class="fm-xp"><b>XP</b>${chips}</div>`;
  }
  function gavetaFase(zi, i) {
    const { z, lib, atual, prog, mobs, retr, berries } = infoZona(zi);
    const abates = prog?.abates || 0, meta = z.meta || 0;
    const pct = meta ? Math.min(100, Math.round((abates / meta) * 100)) : 0;
    const maior = Math.max(1, ...(estadoAtual?.party ?? []).map((id) => estadoAtual.tripulantes[id]?.nivel ?? 1));
    const rotBotao = atual ? 'Caçando aqui' : lib ? 'Zarpar / Entrar'
      : (chefeBloqueandoZona(estadoAtual, zi) && maior >= nivelLibera(z) ? '🔒 Derrote o chefe' : `🔒 Nv ${nivelLibera(z)}`);
    return `
      <div class="fm-cab"><div><span class="fm-etq">Fase ${i + 1}</span><h4>${z.nome}</h4></div><span class="fm-nv">${rotuloNivel(z)}</span></div>
      <div class="fm-linha">
        <div class="fm-sprite">${retrato(retr, 64)}</div>
        <div class="fm-info">
          ${mobs.length ? `<ul class="fm-mobs">${mobs.map((id) => `<li>${INIMIGOS[id]?.nome ?? id}</li>`).join('')}</ul>` : `<p class="fm-duelo">${z.sub ?? ''}</p>`}
          <dl class="fm-dados"><dt>Berries</dt><dd>฿ ${num(berries)} por abate</dd><dt>Abates</dt><dd>${num(abates)} / ${num(meta)}${meta && abates >= meta ? ' ✓' : ''}</dd></dl>
        </div>
      </div>
      ${xpDaParty(zi)}
      <div class="fm-barra"><i style="width:${pct}%"></i></div>
      <button class="fm-entrar" data-zarpar="${zi}" ${!lib || atual ? 'disabled' : ''}>${rotBotao}</button>`;
  }
  function gavetaChefe(zi) {
    const z = ZONAS[zi];
    const chefe = INIMIGOS[z.chefe.id];
    const lib = arenaLiberada(estadoAtual, zi);
    const venceu = estadoAtual?.zonas[zi]?.concluida;
    const atual = estadoAtual?.zonaAtual === zi;
    return `
      <div class="fm-cab"><div><span class="fm-etq">Chefe da ilha</span><h4>${chefe.nome}${chefe.titulo ? ` <small>${chefe.titulo}</small>` : ''}</h4></div><span class="fm-nv">Nv ${z.chefe.nivel}</span></div>
      <div class="fm-linha">
        <div class="fm-sprite">${retrato(z.chefe.id, 64)}</div>
        <div class="fm-info">
          <ul class="fm-mobs"><li>${z.nome}</li></ul>
          <dl class="fm-dados"><dt>Combate</dt><dd>1 × tripulação</dd><dt>Status</dt><dd>${venceu ? 'Derrotado' : lib ? 'Disponível' : 'Bloqueado'}</dd></dl>
        </div>
      </div>
      ${xpDaParty(zi)}
      <button class="fm-entrar" data-arena="${zi}" ${!lib || atual ? 'disabled' : ''}>${atual ? 'Lutando' : lib ? 'Enfrentar' : `🔒 Nv ${z.chefe.nivel}`}</button>`;
  }
  function curva(pts) {
    if (pts.length < 2) return '';
    let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] ?? pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] ?? p2;
      const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
      const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
      d += ` C${c1.map((v) => v.toFixed(1)).join(' ')} ${c2.map((v) => v.toFixed(1)).join(' ')} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
    }
    return d;
  }
  function marNautico(W, H) {
    const linhas = [];
    for (let x = W / 12; x < W; x += W / 12) linhas.push(`<line x1="${x.toFixed(1)}" y1="0" x2="${x.toFixed(1)}" y2="${H}"/>`);
    for (let y = H / 6; y < H; y += H / 6) linhas.push(`<line x1="0" y1="${y.toFixed(1)}" x2="${W}" y2="${y.toFixed(1)}"/>`);
    const cx = W * 0.93, cy = H * 0.16, r = H * 0.11;
    const raios = Array.from({ length: 16 }, (_, k) => {
      const a = (k * Math.PI) / 8, rr = k % 4 === 0 ? r : k % 2 ? r * 0.45 : r * 0.7;
      return `<line x1="${cx}" y1="${cy}" x2="${(cx + Math.sin(a) * rr).toFixed(1)}" y2="${(cy - Math.cos(a) * rr).toFixed(1)}"/>`;
    }).join('');
    return `<svg class="fm-mar" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">
      <g class="fm-grade">${linhas.join('')}</g>
      <g class="fm-rosa"><circle cx="${cx}" cy="${cy}" r="${r}"/><circle cx="${cx}" cy="${cy}" r="${(r * 0.62).toFixed(1)}"/>${raios}
        <text x="${cx}" y="${(cy - r - 6).toFixed(1)}" text-anchor="middle">N</text></g>
    </svg>`;
  }
  function atualizarCardDrops() {
    const atual = corpo.querySelector('.lc-drops');
    const info = dictAtual()[ilhaSelecionadaId];
    if (!atual || !info) return;
    const ziChefe = ZONAS.findIndex((z) => z.arenaDe === info.id);
    const heroiBoss = ziChefe >= 0 ? ZONAS[ziChefe].heroiChefe : undefined;
    const tmp = document.createElement('div');
    tmp.innerHTML = htmlCardDropsIlha(info, heroiBoss);
    const novo = tmp.firstElementChild;
    if (novo) atual.replaceWith(novo);
  }

  function htmlCardDropsIlha(info, heroiBoss) {
    const ziRef = info.zonas?.[0];
    if (ziRef === undefined || ziRef < 0) return '';
    const t = tabelaDrops(estadoAtual, ziRef, false);
    if (!t) return '';
    const setDef = t.set ? SETS[t.set] : null;
    const bauSrc = setDef ? `assets/equip/bau_${t.set}.png` : 'assets/equip/8157.png';
    const bauAlt = setDef ? `Baú de ${setDef.zona}` : 'Equipamentos';
    const resumo = setDef
      ? (t.bonusBau > 0
        ? `<span class="lcd-pill" title="Base ${fmtPctDrop(t.chanceBauBase)} + ${fmtPctDrop(t.bonusBau)} de bônus (Biblioteca, Bestiário, heróis, itens e Rotas) = ${fmtPctDrop(t.chanceBau)} por abate">Baú ${fmtPctDrop(t.chanceBauBase)} ➔ <b>${fmtPctDrop(t.chanceBau)}</b></span>`
        : `<span class="lcd-pill" title="Chance total de dropar um baú por abate">Baú ${fmtPctDrop(t.chanceBau)}</span>`)
      : `<span class="lcd-pill">Equip ${fmtPctDrop(t.linhas.find((l) => l.tipo === 'equip')?.pct ?? 0)}</span>`;

    const itens = t.linhas.map((l) => {
      let rar = '#c98a2a';
      let rarTxt = '#f2c14e';
      let tit = `${l.nome} · ${fmtPctDrop(l.pct)} por abate`;
      if (l.tipo === 'bau') {
        rar = l.cor;
        rarTxt = l.grau === 'comum' ? '#ece4d4' : l.cor;
        const rarsTxt = (l.raridades ?? []).map((r) => `${r.nome} ${fmtPctDrop(r.pct)}`).join(', ');
        tit = `${l.nome} · ${fmtPctDrop(l.pct)} por abate · Raridades: ${rarsTxt} · Clique para ver raridades`;
        const ativo = pecaDropSel?.origem !== 'chefe' && bauGrauSel === l.grau;
        return `<li class="lcd-slot"><button type="button" class="lcd-item lcd-bau-btn bau-${l.grau}${ativo ? ' ativo' : ''}" data-bau-grau="${l.grau}" aria-pressed="${ativo}" style="--rar:${rar};--rar-txt:${rarTxt}" title="${tit}">
          <span class="lcd-ico"><img class="suave" src="${l.icone}" width="28" height="28" alt="" loading="lazy"></span>
          <span class="lcd-nome">${l.nomeCurto ?? l.nome}</span>
          <span class="lcd-pct">${fmtPctDrop(l.pct)}</span>
        </button></li>`;
      }
      if (l.tipo === 'comida') {
        rar = '#d47a3e';
        rarTxt = '#ffc794';
      } else if (l.tipo === 'fragmento') {
        rar = '#e0ad3b';
        rarTxt = '#ffe08a';
        tit = `Peça do cartaz do chefe · ${fmtPctDrop(l.pct)} por abate até completar o cartaz`;
      }
      const imgCls = l.tipo === 'fragmento' ? 'suave' : 'pixel';
      return `<li class="lcd-item" style="--rar:${rar};--rar-txt:${rarTxt}" title="${tit}">
        <span class="lcd-ico"><img class="${imgCls}" src="${l.icone}" width="28" height="28" alt="" loading="lazy"></span>
        <span class="lcd-nome">${l.nomeCurto ?? l.nome}</span>
        <span class="lcd-pct">${fmtPctDrop(l.pct)}</span>
      </li>`;
    });

    if (t.fragmentoCompleto && heroiBoss && CARDS_BOSS[heroiBoss]) {
      const totFrag = totalFragmentos(heroiBoss);
      itens.push(`<li class="lcd-item feito" style="--rar:#2f8a4b;--rar-txt:#8ff0aa" title="Cartaz do chefe completo — peças não dropam mais (chance base: ${fmtPctDrop(t.chanceFragmento)})">
        <span class="lcd-ico"><img class="suave" src="${ICONE_PECA_CARTAZ}" width="28" height="28" alt="" loading="lazy"></span>
        <span class="lcd-nome">Peça Cartaz</span>
        <span class="lcd-pct ok">✓ ${totFrag}/${totFrag}</span>
      </li>`);
    }

    let rodape = '';
    if (setDef) {
      const nPecas = setDef.pecas.length || 6;
      const pctPeca = fmtPctDrop(1 / nPecas);
      const bauLinha = t.linhas.find((l) => l.tipo === 'bau' && l.grau === bauGrauSel) ?? t.linhas.find((l) => l.tipo === 'bau');

      let rarsTit = '';
      let rarsChips = '';
      if (pecaDropSel?.origem === 'chefe' && setDef.chefePecas?.includes(pecaDropSel.chave)) {
        const nChefe = setDef.chefePecas.length || 1;
        const base = BASES[pecaDropSel.chave];
        rarsTit = `<b>${base?.nome ?? 'Peça do Chefe'}</b> · <small>Chefe (${fmtPctDrop(CHANCE_PECA_CHEFE_ILHA)} / ${nChefe} ${nChefe > 1 ? 'peças' : 'peça'})</small>`;
        rarsChips = (t.raridadesPecaChefe ?? []).map((r) => {
          const porChefe = (CHANCE_PECA_CHEFE_ILHA / nChefe) * r.pct;
          return `<span class="lcd-rar-chip" style="--rar:${r.cor}" title="${base?.nome}: ${fmtPctDrop(r.pct)} de sair ${r.nome} quando dropa · ${fmtPctDrop(porChefe)} por vitória no chefe"><i></i><b>${r.nome}</b> ${fmtPctDrop(porChefe)}<small>/chefe</small></span>`;
        }).join('');
      } else if (pecaDropSel?.origem === 'bau' && setDef.pecas.includes(pecaDropSel.chave) && bauLinha) {
        const base = BASES[pecaDropSel.chave];
        rarsTit = `<b>${base?.nome ?? 'Peça'}</b> · <small>${bauLinha.nomeCurto} (por baú · por abate)</small>`;
        rarsChips = (bauLinha.raridades ?? []).map((r) => {
          const noBau = r.pct / nPecas;
          const porAbate = bauLinha.pct * noBau;
          return `<span class="lcd-rar-chip" style="--rar:${r.cor}" title="${base?.nome} (${r.nome}) ao abrir ${bauLinha.nomeCurto}: ${fmtPctDrop(noBau)} · Direto por abate via este baú: ${fmtPctDrop(porAbate)}"><i></i><b>${r.nome}</b> ${fmtPctDrop(noBau)}<small> (${fmtPctDrop(porAbate)}/abate)</small></span>`;
        }).join('');
      } else if (bauLinha) {
        rarsTit = `<b style="color:${bauLinha.grau === 'comum' ? '#3b2616' : ''}">${bauLinha.nomeCurto}</b> <small>(clique nos baús ou nas peças)</small>`;
        rarsChips = (bauLinha.raridades ?? []).map((r) => {
          const porPeca = r.pct / nPecas;
          return `<span class="lcd-rar-chip" style="--rar:${r.cor}" title="${bauLinha.nomeCurto}: ${fmtPctDrop(r.pct)} de sair ${r.nome} (${fmtPctDrop(porPeca)} para uma peça específica como o capacete)"><i></i><b>${r.nome}</b> ${fmtPctDrop(r.pct)} <small>(${fmtPctDrop(porPeca)}/peça)</small></span>`;
        }).join('');
      }

      const pecasHtml = setDef.pecas.map((chave) => {
        const b = BASES[chave];
        if (!b) return '';
        const tipoNome = TIPOS_ITEM[b.tipo]?.nome ?? b.tipo;
        const sel = pecaDropSel?.origem === 'bau' && pecaDropSel?.chave === chave;
        return `<button type="button" class="lcd-peca${sel ? ' ativo' : ''}" data-drop-origem="bau" data-drop-peca="${chave}" aria-pressed="${sel}" title="${b.nome} (${tipoNome}) · Clique para ver chances por raridade"><img src="assets/equip/${b.sprite}.png" width="24" height="24" alt="${b.nome}" loading="lazy"></button>`;
      }).join('');
      const chefeHtml = setDef.chefePecas?.length ? `<div class="lcd-grupo chefe">
        <span class="lcd-rot chefe">Chefe <small>(${fmtPctDrop(CHANCE_PECA_CHEFE_ILHA)})</small></span>
        <div class="lcd-pecas">${setDef.chefePecas.map((chave) => {
          const b = BASES[chave];
          if (!b) return '';
          const sel = pecaDropSel?.origem === 'chefe' && pecaDropSel?.chave === chave;
          return `<button type="button" class="lcd-peca chefe${sel ? ' ativo' : ''}" data-drop-origem="chefe" data-drop-peca="${chave}" aria-pressed="${sel}" title="${b.nome} · Peça de ${setDef.chefeNome} · Clique para ver raridades"><img src="assets/equip/${b.sprite}.png" width="24" height="24" alt="${b.nome}" loading="lazy"></button>`;
        }).join('')}</div>
      </div>` : '';

      rodape = `<footer class="lcd-rodape">
        ${rarsChips ? `<div class="lcd-rars"><span class="lcd-rars-tit">${rarsTit}</span><div class="lcd-rars-chips">${rarsChips}</div></div>` : ''}
        <div class="lcd-pecas-linha">
          <div class="lcd-grupo">
            <span class="lcd-rot">No baú <small>(${pctPeca} cada)</small></span>
            <div class="lcd-pecas">${pecasHtml}</div>
          </div>
          ${chefeHtml}
        </div>
      </footer>`;
    }

    return `<article class="lc-drops" aria-label="Drops da ilha ${info.nome}">
      <header class="lcd-cab">
        <span class="lcd-bau"><img class="${setDef ? 'suave' : 'pixel'}" src="${bauSrc}" width="38" height="38" alt="${bauAlt}"></span>
        <div class="lcd-tit">
          <small>DROPS DA ILHA</small>
          <h4>${setDef ? `BAÚ · ${setDef.zona.toUpperCase()}` : 'ESPÓLIOS DA ILHA'}</h4>
          <em>${setDef ? `Set ${setDef.nome}` : 'Drops por abate nas fases'}</em>
        </div>
        <div class="lcd-resumo">${resumo}</div>
      </header>
      <ul class="lcd-grade">${itens.join('')}</ul>
      ${rodape}
    </article>`;
  }

  function renderizarCacadas(info) {
    const zonas = info.zonas || [];
    const ziChefe = ZONAS.findIndex((z) => z.arenaDe === info.id);
    const heroiBoss = ziChefe >= 0 ? ZONAS[ziChefe].heroiChefe : undefined;
    const card = ziChefe >= 0 && CARDS_BOSS[heroiBoss];
    const nFrag = card ? fragmentosBoss(estadoAtual, heroiBoss) : 0;
    const maior = Math.max(1, ...(estadoAtual?.party ?? []).map((id) => estadoAtual.tripulantes[id]?.nivel ?? 1));
    const linhas = zonas.map((zi, i) => {
      const { z, lib, atual, prog, retr, berries } = infoZona(zi);
      const abates = prog?.abates || 0, meta = z.meta || 0;
      const pct = meta ? Math.min(100, Math.round((abates / meta) * 100)) : 0;
      const rot = atual ? 'Caçando' : lib ? 'Caçar'
        : (chefeBloqueandoZona(estadoAtual, zi) && maior >= nivelLibera(z) ? '🔒 Chefe' : `🔒 Nv ${nivelLibera(z)}`);
      const frag = card && !cardCompleto(estadoAtual, heroiBoss)
        ? `<span class="lc-info-frag" title="Cada mob desta ilha tem ${fmtPctDrop(CHANCE_FRAGMENTO)} de chance de soltar uma peça do cartaz do chefe. Complete uma vez para liberar o chefe permanentemente.">i</span>`
        : '';
      return `<div class="lc-fase${lib ? '' : ' bloq'}${atual ? ' atual' : ''}">
        <div class="lc-sprite">${retrato(retr, 48)}</div>
        <div class="lc-info">
          <div class="lc-topo"><b>${z.nome}</b><span class="lc-nv">${rotuloNivel(z)}</span>${frag}</div>
          <div class="lc-dados"><span>฿ ${num(berries)} por abate</span><span>${num(abates)} / ${num(meta)}${meta && abates >= meta ? ' ✓' : ''}</span></div>
          <div class="lc-barra"><i style="width:${pct}%"></i></div>
        </div>
        ${xpDaParty(zi, true)}
        <button class="lc-cacar" data-zarpar="${zi}" ${!lib || atual ? 'disabled' : ''}>${rot}</button>
      </div>`;
    }).join('');
    const cardDrops = htmlCardDropsIlha(info, heroiBoss);
    let direita = '';
    if (card) {
      direita = htmlCardBoss(estadoAtual, heroiBoss, {
        nivel: ZONAS[ziChefe].chefe.nivel, fases: zonas.map((zi) => ZONAS[zi].nome), zi: ziChefe,
        lib: arenaLiberada(estadoAtual, ziChefe), atual: estadoAtual?.zonaAtual === ziChefe,
      });
    } else if (ziChefe >= 0) {
      direita = `<aside class="lc-chefe-simples">${gavetaChefe(ziChefe)}</aside>`;
    }
    return `
      <div class="fc-fundo fm">
        <div class="fc-janela fm-janela lc-janela">
          <div class="fc-cabeca">
            <div><h3>${info.nome}</h3><p>${info.sub || ''}</p></div>
            <button class="fc-voltar" data-fechar-cartas>Voltar</button>
          </div>
          ${zonas.length ? `<div class="lc-corpo${direita ? '' : ' so-lista'}">
            <div class="lc-esquerda">
              <div class="lc-lista">${linhas}</div>
              ${cardDrops}
            </div>
            ${direita ? `<div class="lc-direita">${direita}</div>` : ''}
          </div>` : '<p class="fc-vazio">Nenhuma área de caça nesta ilha ainda.</p>'}
        </div>
      </div>`;
  }

  function renderizarCartas(info) {
    return renderizarCacadas(info);
  }
  function renderizarCartasMapaAntigo(info) {
    const zonas = info.zonas || [];
    const ziChefe = ZONAS.findIndex((z) => z.arenaDe === info.id);
    const ilha = imagemIlha(info);
    const total = zonas.length + (ziChefe >= 0 ? 1 : 0);
    const auto = posicoesAuto(total);
    const pos = zonas.map((zi, i) => [...(POS_FASES[ZONAS[zi].id] ?? auto[i])]);
    if (ziChefe >= 0) {
      const p = POS_FASES[ZONAS[ziChefe].id];
      const ult = pos.at(-1);
      pos.push([...(p ?? (ult && POS_FASES[ZONAS[zonas.at(-1)].id] ? [Math.min(0.9, ult[0] + 0.05), Math.min(0.86, ult[1] + 0.22)] : auto.at(-1)))]);
    }
    if (faseSel === undefined) {
      faseSel = zonas.find((zi) => estadoAtual?.zonaAtual === zi) ?? [...zonas].reverse().find(isZonaLiberada) ?? zonas[0] ?? null;
    }
    const prop = ilha?.imagem ? (ilha.proporcao ?? 16 / 9) : 16 / 9;
    espalhar(pos.map((p) => p), prop).forEach((p, i) => { pos[i] = p; });
    const W = 1000, H = Math.round(W / prop);
    const trilha = curva(pos.map(([x, y]) => [x * W, y * H]));
    const no = (zi, i, retr, nv, nome, extra) => `<button class="fm-no${extra}${faseSel === zi ? ' sel' : ''}" data-fase-no="${zi}" style="left:${(pos[i][0] * 100).toFixed(2)}%;top:${(pos[i][1] * 100).toFixed(2)}%" aria-label="${nome}">
        <span class="fm-medalhao">${retr}</span><span class="fm-badge">${nv}</span><span class="fm-rot">${nome}</span></button>`;
    let nos = zonas.map((zi, i) => {
      const { z, lib, atual, prog, retr } = infoZona(zi);
      return no(zi, i, retrato(retr, 44), rotuloNivel(z), z.nome, `${lib ? '' : ' bloq'}${atual ? ' atual' : ''}${prog?.concluida ? ' feito' : ''}`);
    }).join('');
    if (ziChefe >= 0) {
      const zc = ZONAS[ziChefe];
      nos += no(ziChefe, zonas.length, retrato(zc.chefe.id, 52), '☠ Nv ' + zc.chefe.nivel, INIMIGOS[zc.chefe.id]?.nome ?? 'Chefe', ` chefe${arenaLiberada(estadoAtual, ziChefe) ? '' : ' bloq'}`);
    }
    const iSel = zonas.indexOf(faseSel);
    const heroiBoss = ziChefe >= 0 ? ZONAS[ziChefe].heroiChefe : undefined;
    const comCard = ziChefe >= 0 && CARDS_BOSS[heroiBoss];
    const cardBoss = comCard && faseSel === ziChefe ? htmlCardBoss(estadoAtual, heroiBoss, {
      nivel: ZONAS[ziChefe].chefe.nivel, fases: zonas.map((zi) => ZONAS[zi].nome), zi: ziChefe,
      lib: arenaLiberada(estadoAtual, ziChefe), atual: estadoAtual?.zonaAtual === ziChefe,
    }) : '';
    const gaveta = faseSel == null || cardBoss ? '' : faseSel === ziChefe ? gavetaChefe(ziChefe) : iSel >= 0 ? gavetaFase(faseSel, iSel) : '';
    const mapaW = Math.min(window.innerWidth * 0.97 - 40, (window.innerHeight * 0.92 - 150) * prop);
    const cw = (Math.min(mapaW * 0.34, 320) + 40) / mapaW, ch = 290 / (mapaW / prop);
    const cantos = [['', 1, 1], [' cima', 1, 0], [' esq', 0, 1], [' esq cima', 0, 0]];
    const cobre = ([, dir, baixo]) => pos.filter(([x, y]) => (dir ? x > 1 - cw : x < cw) && (baixo ? y > 1 - ch : y < ch)).length;
    const canto = cantos.reduce((m, c) => (cobre(c) < cobre(m) ? c : m))[0];
    return `
      <div class="fc-fundo fm">
        <div class="fc-janela fm-janela">
          <div class="fc-cabeca">
            <div><h3>${info.nome}</h3><p>${info.sub || ''}</p></div>
            <button class="fc-voltar" data-fechar-cartas>Voltar ao Mapa</button>
          </div>
          ${zonas.length ? `
          <div class="fm-palco">
            <div class="fm-mapa${ilha?.imagem ? '' : ' sem-img'}" style="aspect-ratio:${prop};--prop:${prop}">
              ${marNautico(W, H)}
              ${ilha?.imagem ? `<img class="fm-img" src="${ilha.imagem}" alt="">` : ''}
              <svg class="fm-trilha" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><path class="fm-trilha-sombra" d="${trilha}"/><path d="${trilha}"/></svg>
              <span class="fm-vinheta"></span>
              ${nos}
              <aside class="fm-gaveta${faseSel === ziChefe ? ' chefe' : ''}${canto}" ${gaveta ? '' : 'hidden'}>
                <button class="fm-fechar" data-fechar-gaveta aria-label="Fechar">×</button>
                ${gaveta}
              </aside>
              ${cardBoss}
            </div>
          </div>` : '<p class="fc-vazio">Nenhuma área de caça nesta ilha ainda.</p>'}
        </div>
      </div>`;
  }

  const MIRA_SVG = `<svg class="mp-mira" viewBox="0 0 100 100" aria-hidden="true">
    <circle cx="50" cy="50" r="44"/><circle cx="50" cy="50" r="38" class="fino"/>
    <path d="M50 2 L53 10 L50 8 L47 10 Z M50 98 L53 90 L50 92 L47 90 Z M2 50 L10 47 L8 50 L10 53 Z M98 50 L90 47 L92 50 L90 53 Z"/>
    <path class="fino" d="M50 12v6M50 82v6M12 50h6M82 50h6"/></svg>`;
  const BANDEIRA_SVG = `<svg class="mp-bandeira" viewBox="0 0 24 30" aria-hidden="true">
    <rect x="2" y="2" width="1.6" height="27" fill="#5a3a1c"/>
    <g class="pano"><path d="M3.6 3 H21 Q19 7.5 21 12 H3.6 Z" fill="#141010" stroke="#000" stroke-width=".4"/>
    <circle cx="12" cy="7" r="2.1" fill="#f3ead6"/><rect x="10.8" y="8.6" width="2.4" height="1.2" fill="#f3ead6"/>
    <path d="M8.6 9.8 L15.4 5.2 M8.6 5.2 L15.4 9.8" stroke="#f3ead6" stroke-width=".7"/></g></svg>`;

  function renderizarMapaParaiso() {
    const m = MAPAS_OPIDLE[metadeGL ? 'gl' : 'east'];
    const px = (x, y) => `left:${(100 * x / m.w).toFixed(2)}%;top:${(100 * y / m.h).toFixed(2)}%`;
    const ilhas = m.ilhas.map(([key, x, y, d = m.d]) => {
      const info = ROTA_PARAISO[key];
      if (!info) return '';
      const lib = info.zonas.some(isZonaLiberada) && revelando !== key;
      const aqui = info.zonas.includes(estadoAtual?.zonaAtual);
      const ziChefe = ZONAS.findIndex((z) => z.arenaDe === key);
      const conquistada = ziChefe >= 0 && !!estadoAtual?.zonas[ziChefe]?.concluida;
      const heroiChefe = ziChefe >= 0 ? ZONAS[ziChefe].heroiChefe : null;
      const pend = heroiChefe && !cardCompleto(estadoAtual, heroiChefe) ? fragmentosNoInventario(estadoAtual, heroiChefe) : 0;
      return `<button class="mp-ilha${lib ? '' : ' bloqueada'}${aqui ? ' aqui' : ''}" data-pin-ilha="${key}" data-grupo="${key}"
          style="${px(x, y - d * 0.3)};width:${(100 * d / m.w).toFixed(2)}%" aria-label="${info.nome}">
        <span class="mp-nuvens"><img src="assets/carta/nuvem1.png" alt=""><img src="assets/carta/nuvem3.png" alt=""><img src="assets/carta/nuvem2.png" alt=""></span><i class="mp-cadeado">🔒</i><i class="mp-raios"></i>
        ${MIRA_SVG}${conquistada ? BANDEIRA_SVG : ''}
      </button>
      ${aqui ? `<span class="mp-barco" style="${px(x + d * 0.42, y - d * 0.05)};width:${(100 * d * 0.42 / m.w).toFixed(2)}%"><img src="assets/carta/barco.png" alt="Você está aqui" draggable="false"></span>` : ''}
      <span class="mp-rotulo${lib ? '' : ' bloqueada'}" data-grupo="${key}" style="${px(x, y)}" title="${info.nome}"><b><i class="mp-ic">${aqui ? '⚓' : '⚔'}</i>${info.nome.split(/ [-–·(&]/)[0]}</b><small>${lib ? faixaIlha(info) : `🔒 ${faixaIlha(info)}`}</small>${pend > 0 ? `<span class="mp-frag-badge" title="${pend} peça(s) do cartaz prontas para encaixar"><img class="ico-peca" src="${ICONE_PECA_CARTAZ}" alt="">${pend}</span>` : ''}</span>`;
    }).join('');
    const centro = new Map(m.ilhas.map(([k, x, y, d = m.d]) => [k, [x, y - d * 0.3]]));
    const ordem = (metadeGL ? Object.keys(GRAND_LINE_PARADISE_SAGAS) : ORDEM_EAST).filter((k) => centro.has(k));
    const libRota = (k) => ROTA_PARAISO[k]?.zonas.some(isZonaLiberada) && revelando !== k;
    const trechos = ordem.slice(1).map((k, i) => {
      const [x0, y0] = centro.get(ordem[i]); const [x1, y1] = centro.get(k);
      const cx = (x0 + x1) / 2 + (y1 - y0) * 0.18, cy = (y0 + y1) / 2 - (x1 - x0) * 0.18;
      const cls = libRota(k) ? 'feito' : revelando === k ? 'novo' : 'futuro';
      return `<path class="${cls}" d="M${x0} ${y0} Q${cx.toFixed(0)} ${cy.toFixed(0)} ${x1} ${y1}"/>`;
    }).join('');
    const rota = `<svg class="mp-rota" viewBox="0 0 ${m.w} ${m.h}" preserveAspectRatio="none">${trechos}</svg>`;
    const enfeites = m.enfeites.map(([nome, x, y]) => `<span class="mp-rotulo enfeite" style="${px(x, y)}"><b>${nome}</b></span>`).join('');
    const travada = GRAND_LINE_BLOQUEADA && m.saida.para === 'gl';
    const saida = `<button class="mp-saida${travada ? ' bloqueada' : ''}" data-metade="${m.saida.para}" style="${px(m.saida.x, m.saida.y)}" ${travada ? `disabled title="Expansão Grand Line inaugura em ${DATA_GRAND_LINE}"` : ''}>${travada ? `🔒 Grand Line · ${DATA_GRAND_LINE}` : m.saida.rotulo}</button>`;
    const anuncioGl = GRAND_LINE_BLOQUEADA ? `
      <div class="mp-anuncio-gl" role="status">
        <span class="mp-anuncio-gl-tag">EM BREVE</span>
        <b>⚓ Grand Line inaugura em ${DATA_GRAND_LINE}!</b>
        <small>Conquiste o East Blue até Loguetown e prepare sua tripulação para atravessar a Reverse Mountain.</small>
      </div>` : '';
    return `
      <div class="nautica-body mapa-paraiso ${metadeGL ? 'vista-gl' : 'vista-east'}">
        <button class="mp-fechar" data-fechar aria-label="Fechar mapa">✕</button>
        ${anuncioGl}
        <div class="mp-rolagem">
          <div class="mp-carta" style="aspect-ratio:${m.w} / ${m.h}">
            <img src="${m.img}" alt="" draggable="false">${rota}${enfeites}${ilhas}${saida}
          </div>
        </div>
      </div>`;
  }

  function renderizarMapaVetorial(svgSrc, dicionarioIlhas, altTexto) {
    const pinsHtml = Object.entries(dicionarioIlhas).map(([key, info]) => {
      const isSelected = ilhaSelecionadaId === key;
      const isCurrent = info.zonas && info.zonas.includes(estadoAtual?.zonaAtual);
      const isUnlocked = Boolean(info.zonas && info.zonas.some(isZonaLiberada));
      const pinClass = `nautica-pin${isSelected ? ' selected' : ''}${isCurrent ? ' current' : ''}${!isUnlocked ? ' locked' : ''}`;

      return `
        <div class="${pinClass}" style="left: ${info.pin.x}%; top: ${info.pin.y}%;" data-pin-ilha="${key}" title="${info.nome} (${faixaIlha(info)})">
          <div class="pin-badge">
            <span class="pin-emoji">${info.emoji}</span>
            <span class="pin-text">${info.nome}</span>
            <span class="pin-faixa">${faixaIlha(info)}</span>
            ${isCurrent ? '<span class="pin-aqui-badge">⛵ Aqui</span>' : ''}
          </div>
          <div class="pin-marker"></div>
        </div>
      `;
    }).join('');

    return `
      <div class="nautica-body">
        <img src="${svgSrc}" class="nautica-map-svg" alt="${altTexto}" draggable="false">
        <div class="nautica-pins-layer">
          ${pinsHtml}
        </div>
      </div>
    `;
  }

  function renderizarDepot() {
    const noDepot = estadoAtual?.zonaAtual === -1;
    return `
      <div class="nautica-depot-view">
        <div class="depot-showcase-card">
          <div class="depot-icon-large">💰</div>
          <h3>${DEPOT.nome}</h3>
          <p class="depot-sub">${DEPOT.sub}. Lá a tripulação recupera HP de graça e passeia pelos três andares do mercado.</p>
          <div class="depot-actions">
            <button class="btn-depot-teleport" data-voltar-depot ${noDepot ? 'disabled' : ''}>
              ${noDepot ? '⚓ Você já está no Black Market' : '💰 Ir para o Black Market'}
            </button>
          </div>
        </div>
      </div>
    `;
  }

  function dictAtual() {
    return abaAtiva === 'novo_mundo' ? NOVO_MUNDO_SAGAS : ROTA_PARAISO;
  }

  function atualizarBadgesMapa() {
    corpo.querySelectorAll('.mp-rotulo[data-grupo]').forEach((rot) => {
      const key = rot.dataset.grupo;
      const ziChefe = ZONAS.findIndex((z) => z.arenaDe === key);
      const heroiChefe = ziChefe >= 0 ? ZONAS[ziChefe].heroiChefe : null;
      const pend = heroiChefe && !cardCompleto(estadoAtual, heroiChefe) ? fragmentosNoInventario(estadoAtual, heroiChefe) : 0;
      const atual = rot.querySelector('.mp-frag-badge');
      if (pend <= 0) {
        atual?.remove();
      } else if (atual) {
        atual.title = `${pend} peça(s) do cartaz prontas para encaixar`;
        atual.innerHTML = `<img class="ico-peca" src="${ICONE_PECA_CARTAZ}" alt="">${pend}`;
      } else {
        rot.insertAdjacentHTML('beforeend', `<span class="mp-frag-badge" title="${pend} peça(s) do cartaz prontas para encaixar"><img class="ico-peca" src="${ICONE_PECA_CARTAZ}" alt="">${pend}</span>`);
      }
    });
  }

  function trocarFase() {
    const mapa = corpo.querySelector('.fm-mapa');
    const info = dictAtual()[ilhaSelecionadaId];
    const lcCorpo = corpo.querySelector('.lc-corpo');
    if (lcCorpo && info) {
      const tmp = document.createElement('div');
      tmp.innerHTML = renderizarCartas(info);
      const novo = tmp.querySelector('.lc-corpo');
      if (novo) {
        const rolagem = lcCorpo.querySelector('.lc-lista')?.scrollTop ?? 0;
        lcCorpo.replaceWith(novo);
        const l = novo.querySelector('.lc-lista'); if (l) l.scrollTop = rolagem;
        ultimaAssinaturaFrags = sigFrags(estadoAtual);
        dispararDestaqueSeHouver(corpo);
        return;
      }
    }
    if (!mapa || !info) { renderizar(); return; }
    const tmp = document.createElement('div');
    tmp.innerHTML = renderizarCartas(info);
    const novo = tmp.querySelector('.fm-mapa');
    if (!novo) { renderizar(); return; }
    mapa.querySelectorAll('.fm-no, .fm-gaveta, .cb-boss').forEach((el) => el.remove());
    novo.querySelectorAll('.fm-no, .fm-gaveta, .cb-boss').forEach((el) => mapa.appendChild(el));
    ultimaAssinaturaFrags = sigFrags(estadoAtual);
    dispararDestaqueSeHouver(corpo);
  }

  function renderizar() {
    if (!estadoAtual) return;
    abaAtiva = 'paraiso';
    if (GRAND_LINE_BLOQUEADA) metadeGL = false;
    const za = estadoAtual.zonaAtual;
    const posicaoStr = za === -1
      ? '⚓ Going Merry (Porto Seguro)'
      : `🏝️ ${ZONAS[za]?.ilha || 'Mundo'} · ${ZONAS[za]?.nome || 'Mar Aberto'}`;

    let conteudoAba = '';
    if (abaAtiva === 'paraiso') {
      conteudoAba = renderizarMapaParaiso();
    } else if (abaAtiva === 'novo_mundo') {
      conteudoAba = renderizarMapaVetorial('assets/mapas/new_world_mapa.svg', NOVO_MUNDO_SAGAS, 'Carta Náutica do Novo Mundo (Shinsekai)');
    } else if (abaAtiva === 'depot') {
      conteudoAba = renderizarDepot();
    }

    corpo.innerHTML = `
      <div class="carta-nautica-moderna so-mapa">

        ${conteudoAba}
        ${cartasAbertas && dictAtual()[ilhaSelecionadaId] ? renderizarCartas(dictAtual()[ilhaSelecionadaId]) : ''}
      </div>
    `;
    modal.querySelector('.modal-carta-nautica')?.setAttribute('data-vista', metadeGL ? 'gl' : 'east');
    aplicarVista();
    const barco = corpo.querySelector('.cv-barco');
    if (barco) {
      const [x, y] = barco.dataset.para.split(',');
      requestAnimationFrame(() => requestAnimationFrame(() => { barco.style.left = `${x}%`; barco.style.top = `${y}%`; }));
    }
    ultimaAssinatura = sigEstrutura(estadoAtual);
    ultimaAssinaturaFrags = sigFrags(estadoAtual);
    dispararDestaqueSeHouver(corpo);
  }

  const sigEstrutura = (est) => `${abaAtiva}|${ilhaSelecionadaId}|${cartasAbertas}|${est?.zonaAtual}|${est?.zonas?.map((z) => (z.liberada ? 1 : 0)).join('')}`;
  const sigFrags = (est) => `${JSON.stringify(est?.fragmentosInv ?? {})}|${JSON.stringify(est?.pecasBoss ?? {})}`;
  let ultimaAssinatura = '';
  let ultimaAssinaturaFrags = '';
  function atualizar(estado) {
    estadoAtual = estado;
    if (modal.hidden) return;
    const est = sigEstrutura(estado);
    const frg = sigFrags(estado);
    if (est !== ultimaAssinatura) {
      ultimaAssinatura = est;
      ultimaAssinaturaFrags = frg;
      renderizar();
    } else if (frg !== ultimaAssinaturaFrags) {
      ultimaAssinaturaFrags = frg;
      if (cartasAbertas) trocarFase();
      else atualizarBadgesMapa();
    }
  }

  function abrirIlhaDoChefe(estado, heroi, { encaixar = false } = {}) {
    if (estado) estadoAtual = estado;
    const zi = arenaDoChefe(heroi);
    const ilhaId = zi >= 0 ? ZONAS[zi]?.arenaDe : null;
    if (!ilhaId || !ROTA_PARAISO[ilhaId] || (GRAND_LINE_BLOQUEADA && GRAND_LINE_PARADISE_SAGAS[ilhaId])) return abrir(estado);
    revelando = null;
    abaAtiva = 'paraiso';
    metadeGL = !GRAND_LINE_BLOQUEADA && Boolean(GRAND_LINE_PARADISE_SAGAS[ilhaId]);
    ilhaSelecionadaId = ilhaId;
    cartasAbertas = true;
    faseSel = undefined;
    bauGrauSel = 'comum';
    pecaDropSel = null;
    modal.hidden = false;
    vista = { z: 1, x: 0, y: 0, metade: null };
    if (encaixar) {
      const res = ativarTodosFragmentos(estadoAtual, heroi);
      if (res) {
        prepararAnimacaoCard(heroi, res.inicio);
        acoes.salvar?.();
      }
    }
    renderizar();
    requestAnimationFrame(() => requestAnimationFrame(() => focarIlha(ilhaId, 2.1)));
  }

  return { abrir, abrirIlhaDoChefe, fechar, renderizar: atualizar };
}
