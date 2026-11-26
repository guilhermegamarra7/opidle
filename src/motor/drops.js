import { ZONAS } from '../dados/mundo.js';
import { CHANCE_BAU, chanceBauBase as chanceBauDaIlha, PESO_BAU_MOB, PESO_BAU_CHEFE, ITENS_DO_BAU, GRAUS_BAU, SETS, CHANCE_PECA_CHEFE_ILHA, PESO_PECA_CHEFE } from '../dados/sets.js';
import { CHANCE_MATERIAL, CHANCE_DROP, MATERIAIS, RARIDADES_ITEM, COMIDAS } from '../dados/itens.js';
import { RARIDADE_MAX } from '../dados/balanceamento.js';
import { setDaZona, materialDaZona, raridadePermitida } from './itens.js';
import { CHANCE_DROP_COMIDA, CHANCE_DROP_COMIDA_CHEFE, comidaDaIlha } from './comidas.js';
import { CHANCE_FRAGMENTO, chefeDaZona, cabeFragmento } from './fragmentos.js';
import { bonusBerriesEstado } from './habilidades.js';
import { bonusBiblioteca } from './navio.js';
import { ouroDaZona } from './combate.js';

const pctDe = (pesos) => {
  const tot = Object.values(pesos).reduce((a, b) => a + b, 0) || 1;
  return Object.entries(pesos).map(([k, p]) => [k, p / tot]);
};

function raridadesDe(pesos) {
  return pctDe(Object.fromEntries(Object.entries(pesos ?? {}).filter(([r]) => raridadePermitida(r))))
    .map(([r, p]) => ({ raridade: r, nome: RARIDADES_ITEM[r].nome, cor: RARIDADES_ITEM[r].cor, pct: p }));
}

export function tabelaDrops(estado, zi, chefe = false) {
  const z = ZONAS[zi];
  if (!z) return null;
  const linhas = [];
  const set = setDaZona(zi);
  const bonusBau = bonusBiblioteca(estado).dropPct + Math.max(0, bonusBerriesEstado(estado));
  const baseBau = set ? chanceBauDaIlha(set) : 0;
  const chanceBauBase = set ? (chefe ? 1 : baseBau) : 0;
  const chanceBau = set ? (chefe ? 1 : Math.min(1, baseBau * (1 + bonusBau))) : 0;
  if (set) {
    for (const [grau, p] of pctDe(chefe ? PESO_BAU_CHEFE : PESO_BAU_MOB)) {
      linhas.push({
        tipo: 'bau',
        set,
        grau,
        nomeCurto: GRAUS_BAU[grau].nome,
        nome: `${GRAUS_BAU[grau].nome} (${SETS[set]?.zona ?? set})`,
        cor: GRAUS_BAU[grau].cor,
        icone: `assets/equip/bau_${set}.png`,
        pct: chanceBau * p,
        raridades: raridadesDe(ITENS_DO_BAU[grau]),
      });
    }
    if (chefe) linhas.push({ tipo: 'peca', nome: 'Peça do chefe', pct: CHANCE_PECA_CHEFE_ILHA });
  } else {
    linhas.push({
      tipo: 'equip',
      nomeCurto: 'Equipamento',
      nome: 'Equipamento',
      icone: 'assets/equip/8157.png',
      pct: chefe ? 1 : CHANCE_DROP * (1 + bonusBiblioteca(estado).dropPct),
    });
  }
  const mat = materialDaZona(zi);
  if (mat) {
    const matNome = MATERIAIS[mat]?.nome ?? mat;
    linhas.push({
      tipo: 'material',
      id: mat,
      nomeCurto: matNome.replace(/^Lingote de\s+/i, ''),
      nome: matNome,
      icone: `assets/equip/${MATERIAIS[mat]?.sprite}.png`,
      pct: CHANCE_MATERIAL,
    });
  }
  const comida = comidaDaIlha(zi, chefe ? 'elite' : 'comum');
  const pctComida = chefe ? CHANCE_DROP_COMIDA_CHEFE : CHANCE_DROP_COMIDA;
  if (comida && pctComida > 0) {
    const comNome = COMIDAS[comida]?.nome ?? comida;
    linhas.push({
      tipo: 'comida',
      id: comida,
      nomeCurto: comNome,
      nome: comNome,
      icone: `assets/equip/${COMIDAS[comida]?.sprite}.png`,
      pct: chefe ? CHANCE_DROP_COMIDA_CHEFE : CHANCE_DROP_COMIDA,
    });
  }
  const chefeIlha = !chefe ? chefeDaZona(zi) : null;
  const fragmentoCompleto = Boolean(chefeIlha && !cabeFragmento(estado, chefeIlha));
  if (chefeIlha && cabeFragmento(estado, chefeIlha)) {
    linhas.push({
      tipo: 'fragmento',
      heroi: chefeIlha,
      nomeCurto: 'Peça Cartaz',
      nome: 'Peça do cartaz do chefe',
      icone: 'assets/ui/peca_cartaz.png',
      pct: CHANCE_FRAGMENTO,
    });
  }
  return {
    zona: z, chefe,
    set,
    chanceBauBase,
    chanceBau,
    raridadesPecaChefe: set && SETS[set]?.chefePecas?.length ? raridadesDe(PESO_PECA_CHEFE) : [],
    chefeIlha,
    fragmentoCompleto,
    chanceFragmento: CHANCE_FRAGMENTO,
    ouro: ouroDaZona(zi, chefe),
    bonusBau,
    linhas,
    raridadeMax: RARIDADES_ITEM[RARIDADE_MAX],
  };
}
