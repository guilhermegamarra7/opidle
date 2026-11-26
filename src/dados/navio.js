export const NAVIO_MAX_NIVEL = 6;

export const CUSTOS_CABINE = [150, 600, 2500, 8000, 25000, 75000];

export const ALAS_NAVIO = [
  {
    id: 'cabine',
    nome: 'Cabine do Capitão',
    curto: 'Cabine',
    artigo: 'a',
    nivelReq: 0,
    arte: 'assets/ui/navio_cabine.webp',
    desc: 'Centro de comando do navio. Melhore a cabine para desbloquear novas alas.',
    domId: 'btnCabine',
    pos: { x: '67.4%', y: '17.5%', w: '14.8%', h: '17.5%' },
  },
  {
    id: 'cozinha',
    nome: 'Cozinha',
    curto: 'Cozinha',
    artigo: 'a',
    nivelReq: 1,
    arte: 'assets/ui/navio_cozinha.webp',
    desc: 'Compre comidas para a tripulação e ajuste a cura automática.',
    domId: 'btnCozinha',
    pos: { x: '22.5%', y: '57.5%', w: '17.2%', h: '25.1%' },
  },
  {
    id: 'forja',
    nome: 'Forja',
    curto: 'Forja',
    artigo: 'a',
    nivelReq: 2,
    arte: 'assets/ui/navio_forja.webp',
    desc: 'Encantamento de equipamentos e Cubo de Síntese.',
    domId: 'btnForja',
    modalExterno: 'forja',
    pos: { x: '22.8%', y: '29.0%', w: '16.8%', h: '23.8%' },
  },
  {
    id: 'expedicoes',
    nome: 'Expedições',
    curto: 'Expedições',
    artigo: 'as',
    nivelReq: 3,
    arte: 'assets/ui/navio_expedicoes.webp',
    desc: 'Envie tripulantes reservas em missões pelo mar.',
    domId: 'btnExpedicoes',
    modalExterno: 'expedicoes',
    pos: { x: '44.6%', y: '30.6%', w: '15.2%', h: '22.2%' },
  },
  {
    id: 'treinamento',
    nome: 'Treinamento',
    curto: 'Treinamento',
    artigo: 'o',
    nivelReq: 4,
    arte: 'assets/ui/navio_treinamento.webp',
    desc: 'Dojo: um herói atrasado alcança o nível do mais forte pagando Berries e tempo (até 24 h; o 1º treino é grátis).',
    domId: 'btnTreino',
    pos: { x: '41.2%', y: '57.5%', w: '21.0%', h: '25.1%' },
  },
  {
    id: 'biblioteca',
    nome: 'Sala dos Poneglyphs',
    curto: 'Poneglyphs',
    artigo: 'a',
    nivelReq: 5,
    arte: 'assets/ui/navio_poneglyphs.webp',
    desc: 'Decifre inscrições antigas para bônus passivos permanentes em toda a conta.',
    domId: 'btnBiblioteca',
    pos: { x: '63.6%', y: '40.2%', w: '22.0%', h: '21.0%' },
  },
  {
    id: 'porao',
    nome: 'Porão de Carga',
    curto: 'Porão',
    artigo: 'o',
    nivelReq: 6,
    arte: 'assets/ui/navio_armazem.webp',
    desc: 'Expanda o inventário, gerencie seus itens em grade e abra baús.',
    domId: 'btnPorao',
    pos: { x: '63.6%', y: '65.4%', w: '17.4%', h: '28.1%' },
  },
];

export const ALA_POR_ID = Object.fromEntries(ALAS_NAVIO.map((a) => [a.id, a]));

export const PESQUISAS_PONEGLYPH = [
  { id: 'atk', nome: 'Arte da Guerra', desc: 'ATK de toda a tripulação', porNivel: 0.02, max: 10, horasBase: 1, fatorTempo: 1.6 },
  { id: 'hp', nome: 'Vigor dos Mares', desc: 'HP máximo de toda a tripulação', porNivel: 0.02, max: 10, horasBase: 1, fatorTempo: 1.6 },
  { id: 'xp', nome: 'Diário de Bordo', desc: 'XP ganho em combate', porNivel: 0.03, max: 10, horasBase: 1.2, fatorTempo: 1.6 },
  { id: 'berries', nome: 'Rotas Comerciais', desc: 'Chance de baú nos abates', porNivel: 0.04, max: 10, horasBase: 1.2, fatorTempo: 1.6 },
  { id: 'drop', nome: 'Olho de Arqueóloga', desc: 'Chance de drop de baús e itens', porNivel: 0.03, max: 10, horasBase: 1.5, fatorTempo: 1.6 },
];

export const PESQUISA_POR_ID = Object.fromEntries(PESQUISAS_PONEGLYPH.map((p) => [p.id, p]));
