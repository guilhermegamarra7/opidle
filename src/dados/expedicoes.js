export const MAX_EXPEDICOES = 3;
export const CRISTAIS_EXPEDICAO_SEMANA = 5;

export const TIPOS_EXPEDICAO = [
  {
    id: 'pesca',
    nome: 'Pesca no East Blue',
    desc: 'Pescaria costeira para abastecer a despensa do navio.',
    resumo: '8-12 comidas da ilha',
    duracao: 1800,
    berriesBase: 300,
    materiais: { cobre: [2, 4] },
    comidas: { fonte: 'comum', qtd: [8, 12] },
    icone: 'assets/icones/1880.png',
  },
  {
    id: 'patrulha',
    nome: 'Patrulha Costeira',
    desc: 'Vigilância ao redor da ilha em busca de contrabandistas e cargas trazidas pela maré.',
    resumo: '3 comidas elite + 1 peça do set',
    duracao: 7200,
    berriesBase: 1000,
    materiais: { cobre: [3, 6], ferro: [1, 3] },
    comidas: { fonte: 'elite', qtd: [3, 3] },
    chanceItem: 1,
    pesosItem: { comum: 60, incomum: 40 },
    icone: 'assets/icones/1009.png',
  },
  {
    id: 'tesouro',
    nome: 'Caça ao Tesouro Pirata',
    desc: 'Seguir mapas e coordenadas secretas rumo a enseadas e cavernas com baús enterrados.',
    resumo: '1 baú do set da ilha',
    duracao: 28800,
    berriesBase: 3000,
    materiais: { ferro: [3, 6], aco: [1, 3] },
    bau: true,
    icone: 'assets/ui/fragmento.png',
  },
  {
    id: 'ruinas',
    nome: 'Exploração de Ruínas Antigas',
    desc: 'Um dia inteiro em florestas proibidas e catacumbas com relíquias milenares.',
    resumo: '+1 gema + 2 fragmentos do herói enviado',
    duracao: 86400,
    berriesBase: 8000,
    cristais: 1,
    fragmentos: 2,
    materiais: { ouro: [2, 5], titanio: [1, 3] },
    icone: 'assets/ui/gema.png',
  },
];

export function multBerriesExpedicao(nivelZona) {
  return 1 + (nivelZona ?? 1) / 10;
}
