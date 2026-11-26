export const SETS_EQUIPAMENTO = {
  reiDosMares: {
    id: 'reiDosMares',
    nome: 'Rei dos Mares',
    desc2: '+15% de HP Máximo.',
    desc4: 'Ao receber cura, concede um escudo de 20% do dano absorvido para toda a tripulação.',
    bonus2: { hpPct: 0.15 },
    bonus4: { escudoCura: 0.2 },
    itens: [22493, 22461, 22574, 22485],
  },
  laminaNegra: {
    id: 'laminaNegra',
    nome: 'Kokuto · Lâmina Negra',
    desc2: '+18% de ATK.',
    desc4: '+40% de dano crítico contra alvos com menos de 50% de HP.',
    bonus2: { atkPct: 0.18 },
    bonus4: { critDanoBaixoHp: 0.4 },
    itens: [9945, 22620, 60142, 22573],
  },
  armadaDeAco: {
    id: 'armadaDeAco',
    nome: 'Armada de Aço',
    desc2: '+12% de Redução de dano.',
    desc4: '+20% de HP e atrai a atenção dos inimigos (aggro aumentado).',
    bonus2: { reducaoDano: 0.12 },
    bonus4: { hpPct: 0.2, aggroBonus: 3 },
    itens: [22505, 38364, 62266, 1740],
  },
  supernova: {
    id: 'supernova',
    nome: 'Pior Geração',
    desc2: '+10% de Velocidade de ataque.',
    desc4: '+15% de ATK e +10% de Chance de Crítico.',
    bonus2: { velPct: 0.1 },
    bonus4: { atkPct: 0.15, critPct: 0.1 },
    itens: [22493, 9945, 22505, 38364],
  },
};

export const CALENDARIO_LOGIN = [
  { dia: 1, tipo: 'cristais', qtd: 1, icone: '<img class="gema" src="assets/ui/gema.png" alt="">', nome: '1 Gema' },
  { dia: 2, tipo: 'berries', qtd: 5000, icone: '฿', nome: '5.000 Berries' },
  { dia: 3, tipo: 'materiais', item: 'ferro', qtd: 15, icone: '<img src="assets/equip/28026.png" alt="" style="width:24px;height:24px">', nome: '15 Lingotes de Ferro' },
  { dia: 4, tipo: 'cristais', qtd: 1, icone: '<img class="gema" src="assets/ui/gema.png" alt="">', nome: '1 Gema' },
  { dia: 5, tipo: 'berries', qtd: 15000, icone: '฿', nome: '15.000 Berries' },
  { dia: 6, tipo: 'materiais', item: 'ouro', qtd: 8, icone: '<img src="assets/equip/ouro_lingote.png" alt="" style="width:24px;height:24px">', nome: '8 Lingotes de Ouro' },
  { dia: 7, tipo: 'cristais', qtd: 2, icone: '<img class="gema" src="assets/ui/gema.png" alt="">', nome: '2 Gemas' },
  { dia: 8, tipo: 'cristais', qtd: 1, icone: '<img class="gema" src="assets/ui/gema.png" alt="">', nome: '1 Gema' },
  { dia: 9, tipo: 'berries', qtd: 35000, icone: '฿', nome: '35.000 Berries' },
  { dia: 10, tipo: 'materiais', item: 'titanio', qtd: 5, icone: '<img src="assets/equip/28030.png" alt="" style="width:24px;height:24px">', nome: '5 Lingotes de Titânio' },
  { dia: 11, tipo: 'cristais', qtd: 1, icone: '<img class="gema" src="assets/ui/gema.png" alt="">', nome: '1 Gema' },
  { dia: 12, tipo: 'berries', qtd: 60000, icone: '฿', nome: '60.000 Berries' },
  { dia: 13, tipo: 'materiais', item: 'ouro', qtd: 12, icone: '<img src="assets/equip/ouro_lingote.png" alt="" style="width:24px;height:24px">', nome: '12 Lingotes de Ouro' },
  { dia: 14, tipo: 'cristais', qtd: 2, icone: '<img class="gema" src="assets/ui/gema.png" alt="">', nome: '2 Gemas' },
  { dia: 15, tipo: 'cristais', qtd: 1, icone: '<img class="gema" src="assets/ui/gema.png" alt="">', nome: '1 Gema' },
  { dia: 16, tipo: 'berries', qtd: 100000, icone: '฿', nome: '100.000 Berries' },
  { dia: 17, tipo: 'materiais', item: 'titanio', qtd: 8, icone: '<img src="assets/equip/28030.png" alt="" style="width:24px;height:24px">', nome: '8 Lingotes de Titânio' },
  { dia: 18, tipo: 'cristais', qtd: 1, icone: '<img class="gema" src="assets/ui/gema.png" alt="">', nome: '1 Gema' },
  { dia: 19, tipo: 'berries', qtd: 150000, icone: '฿', nome: '150.000 Berries' },
  { dia: 20, tipo: 'materiais', item: 'ouro', qtd: 16, icone: '<img src="assets/equip/ouro_lingote.png" alt="" style="width:24px;height:24px">', nome: '16 Lingotes de Ouro' },
  { dia: 21, tipo: 'cristais', qtd: 3, icone: '<img class="gema" src="assets/ui/gema.png" alt="">', nome: '3 Gemas' },
  { dia: 22, tipo: 'cristais', qtd: 1, icone: '<img class="gema" src="assets/ui/gema.png" alt="">', nome: '1 Gema' },
  { dia: 23, tipo: 'berries', qtd: 250000, icone: '฿', nome: '250.000 Berries' },
  { dia: 24, tipo: 'materiais', item: 'titanio', qtd: 12, icone: '<img src="assets/equip/28030.png" alt="" style="width:24px;height:24px">', nome: '12 Lingotes de Titânio' },
  { dia: 25, tipo: 'cristais', qtd: 1, icone: '<img class="gema" src="assets/ui/gema.png" alt="">', nome: '1 Gema' },
  { dia: 26, tipo: 'berries', qtd: 400000, icone: '฿', nome: '400.000 Berries' },
  { dia: 27, tipo: 'materiais', item: 'titanio', qtd: 15, icone: '<img src="assets/equip/28030.png" alt="" style="width:24px;height:24px">', nome: '15 Lingotes de Titânio' },
  { dia: 28, tipo: 'cristais', qtd: 9, especial: true, icone: '<img class="gema" src="assets/ui/gema.png" alt="">', nome: 'Pacote 10× Invocações (9 Gemas)' },
];

export const PASSE_MENSAL = {
  id: 'bencao_mares',
  nome: 'Passe Mensal · Bênção dos Mares',
  precoBrl: 19.90,
  duracaoDias: 30,
  gemasPorDia: 1,
  maxDiasAcumulados: 180,
  desc: 'Ganhe 1 Gema por dia ao fazer login durante 30 dias (até 30 Gemas = 33 invocações).',
};

export const CONQUISTAS_CONTA = [
  { id: 'cabine_1', tipo: 'cabine', nome: 'Primeiro Convés', desc: 'Evolua a Cabine do Capitão para o Nv 1.', meta: 1 },
  { id: 'cabine_3', tipo: 'cabine', nome: 'Navio em Expansão', desc: 'Evolua a Cabine do Capitão para o Nv 3.', meta: 3 },
  { id: 'cabine_6', tipo: 'cabine', nome: 'Nau Capitânia Completa', desc: 'Desbloqueie todas as alas (Cabine Nv 6).', meta: 6 },
  { id: 'encantar_3', tipo: 'refino', nome: 'Ferro Temperado', desc: 'Encante qualquer equipamento para +3.', meta: 3 },
  { id: 'encantar_6', tipo: 'refino', nome: 'Artesão da Grand Line', desc: 'Encante qualquer equipamento para +6.', meta: 6 },
  { id: 'tripulacao_5', tipo: 'tripulacao', nome: 'Bando Crescente', desc: 'Recrute 5 tripulantes diferentes.', meta: 5 },
  { id: 'tripulacao_10', tipo: 'tripulacao', nome: 'Grande Tripulação', desc: 'Recrute 10 tripulantes diferentes.', meta: 10 },
  { id: 'nivel_50', tipo: 'nivel_heroi', nome: 'Veterano dos Mares', desc: 'Alcance o Nv 50 com qualquer tripulante.', meta: 50 },
  { id: 'nivel_150', tipo: 'nivel_heroi', nome: 'Lenda do East Blue', desc: 'Alcance o Nv 150 com qualquer tripulante.', meta: 150 },
  { id: 'porao_60', tipo: 'porao', nome: 'Porão Reforçado', desc: 'Expanda a capacidade do Porão para 60+ espaços.', meta: 60 },
];

export const MISSOES_DIARIAS = [
  { id: 'login', tipo: 'login', icone: '⛵', nome: 'Entrar no Jogo', desc: 'Faça log-in hoje para iniciar sua jornada.', meta: 1 },
  { id: 'abates', tipo: 'abates', icone: '⚔️', nome: 'Caçador dos Mares', desc: 'Derrote 150 inimigos em combate hoje.', meta: 150 },
  { id: 'tempo', tipo: 'tempo', icone: '⏳', nome: 'Navegação Constante', desc: 'Jogue por 1 hora hoje.', meta: 3600, formato: 'tempo' },
  { id: 'baus', tipo: 'baus', icone: '📦', nome: 'Caçador de Tesouros', desc: 'Abra 20 baús de equipamentos hoje.', meta: 20, acao: 'baus' },
  { id: 'coliseu', tipo: 'coliseu', icone: '🏟️', nome: 'Desafio do Coliseu', desc: 'Enfrente um chefe no Coliseu hoje.', meta: 1, acao: 'coliseu' },
];

export const MARCOS_DIARIAS = [
  { id: 'marco_3', req: 3, tipo: 'berries10h', rotulo: '3 Missões', desc: '10h de farm do herói mais forte na fase mais alta' },
  { id: 'marco_4', req: 4, tipo: 'moedasColiseu', qtd: 5, rotulo: '4 Missões', desc: '5 Moedas do Coliseu' },
  { id: 'marco_5', req: 5, tipo: 'cristais', qtd: 1, rotulo: '5 Missões', desc: '1 Gema' },
];
