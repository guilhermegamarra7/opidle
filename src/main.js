import { TRIPULANTES } from './dados/tripulacao.js';
import { HABILIDADES } from './dados/habilidades.js';
import { RARIDADES_ITEM } from './dados/itens.js';
import { SETS, GRAUS_BAU, rotuloBau, ordenarBaus } from './dados/sets.js';
import { USAR_CARDS_COMO_ICONE, RMT_LIBERADO, vagasParty } from './dados/config.js';
import { novoEstado } from './motor/estado.js';
import { escolherPersonagemInicial } from './ui/escolha_inicial.js';
import { passo } from './motor/combate.js';
import {
  mudarZona, desafiarChefe, definirAutoAvancar, escalar, tirarDeCampo, moverNaFila, ordenarFila, defenderEvento,
  alternarHabilidade, comprarTalento, resetarTalentos,
  definirGestaoAuto, expandirBauAcao, refinarAcao, sintetizarAcao,
  resgatarMarcoBestiarioAcao,
  iniciarExpedicaoAcao, coletarExpedicaoAcao, cancelarExpedicaoAcao,
  resgatarAfkLootAcao, concluirMissaoDiariaAcao, resgatarMarcoDiariaAcao, resgatarTodosMarcosDiariasAcao,
  resgatarLoginDiaAcao, escolherSsrSeletorAcao,
  comprarPasseMensalAcao, resgatarPasseMensalHojeAcao,
} from './motor/acoes.js';
import { invocar, evoluir } from './motor/gacha.js';
import { equipar, desequipar, vender, venderComuns, venderPorRaridade, venderQueNaoServem } from './motor/itens.js';
import { marcosPendentes } from './motor/bestiario.js';
import { expedicoesProntas } from './motor/expedicoes.js';
import { calcularOffline, aplicarOffline, MIN_OFFLINE, MAX_OFFLINE } from './motor/offline.js';
import { DT } from './motor/formulas.js';
import { carregar, salvar, apagar } from './motor/save.js';
import { criarTela } from './ui/tela.js';
import { criarMundo } from './ui/mundo.js';
import { criarMapaMundi } from './ui/mapa_mundi.js';
import { criarDiariasChefe } from './ui/diarias_chefe.js';
import { criarFicha, nomeItem, iconeItem } from './ui/ficha.js';
import { criarTaverna } from './ui/taverna.js';
import { criarForja } from './ui/forja.js';
import { criarInventario } from './ui/inventario.js';
import { criarPersonagem } from './ui/personagem.js';
import { comprarComida } from './motor/comidas.js';
import { abrirBau, totalBaus } from './motor/itens.js';
import { criarMinimapa } from './ui/minimapa.js';
import { andarNaIlha, irAoBau, entrarArena, entrarSemanal, comprarColiseu, comprarPecaColiseu } from './motor/combate.js';
import { CARDS_BOSS, ICONE_PECA_CARTAZ, fragmentosPendentesTotal } from './ui/card_boss.js';
import { criarBestiario } from './ui/bestiario.js';
import { abrirCardDrops } from './ui/card_drops.js';
import { criarExpedicoes } from './ui/expedicoes.js';
import {
  temPendenciaDiario, loginDisponivelHoje, passeResgateDisponivelHoje, registrarProgressoDiaria,
} from './motor/sistemas.js';
import { criarBountyModal, criarDiarioModal, criarBauAfkModal } from './ui/sistemas.js';
import { hora, num, berries, duracao, brl } from './ui/formato.js';
import { criarSocial, cartasNaoLidas } from './ui/social.js';
import { criarNavio } from './ui/navio.js';
import { criarBauReveal } from './ui/bau_reveal.js';
import { criarRmt } from './ui/rmt.js';
import { criarNpcs } from './ui/npcs.js';
import { comprarOfertaBerries, anunciarItemBerries, cancelarAnuncioBerries } from './motor/mercado_berries.js';
import {
  anunciarRmt, cancelarAnuncioRmt, comprarAnuncioRmt,
  comprarEquipamentoNpc, comprarFoodNpc,
  contarIlhasNpcDesbloqueadas, resumoAnuncioRmt,
} from './motor/comercio.js';
import { confirmar } from './ui/confirmar.js';
import { iniciarTreino, acelerarTreino, cancelarTreino, motivoNaoTreina, atualizarDojo } from './motor/dojo.js';
import {
  alaLiberada, podeMelhorarCabine, melhorarCabine, iniciarPesquisa, cancelarPesquisa,
  atualizarPesquisa,
} from './motor/navio.js';
import { PESQUISA_POR_ID } from './dados/navio.js';

if (USAR_CARDS_COMO_ICONE) document.documentElement.classList.add('icones-cards');

const LIMITE_LOTE = 3600;
const INTERVALO_SAVE = 10000;

const atlas = await (await fetch('assets/atlas.json')).json();
await Promise.all([
  document.fonts.load('10px Game'),
  document.fonts.load('10px GameHits'),
]).catch(() => {});

let estado = carregar();
if (estado && Object.values(estado.tripulantes || {}).some((t) => t.nivel >= 9999)) {
  apagar();
  estado = null;
}
const continuou = Boolean(estado);
estado ??= novoEstado(Date.now(), await escolherPersonagemInicial());

let pendentes = [];

const mapaMundi = criarMapaMundi({
  mudarZona(zi) {
    mudarZona(estado, zi, pendentes);
    if (estado.autoAvancar && zi !== estado.zonas.findLastIndex((z) => z.liberada)) {
      definirAutoAvancar(estado, false, pendentes);
    }
    gravar();
  },
  entrarArena(zi) {
    if (entrarArena(estado, zi, pendentes)) {
      if (estado.autoAvancar) definirAutoAvancar(estado, false, pendentes);
      gravar();
    }
  },
  salvar() {
    gravar();
  },
});

const diariasChefe = criarDiariasChefe({
  entrarArena(zi) {
    if (entrarArena(estado, zi, pendentes)) {
      if (estado.autoAvancar) definirAutoAvancar(estado, false, pendentes);
      gravar();
    }
  },
  comprarPecaColiseu(base, g) {
    const ok = Boolean(comprarPecaColiseu(estado, base, g, pendentes));
    if (ok) gravar();
    return ok;
  },
  comprarColiseu(id) {
    const ok = comprarColiseu(estado, id, pendentes);
    if (ok) gravar();
    return ok;
  },
  entrarSemanal(zi, dif, heroi) {
    if (entrarSemanal(estado, zi, dif, pendentes, heroi)) {
      if (estado.autoAvancar) definirAutoAvancar(estado, false, pendentes);
      gravar();
    }
  },
}, atlas);

const mundo = criarMundo(document.getElementById('mundo'), atlas, (estacaoId) => {
  if (estacaoId.startsWith('mob:')) {
    const [, id, chefe] = estacaoId.split(':');
    abrirCardDrops(estado, id, estado.zonaAtual, chefe === '1');
  } else if (estacaoId === 'bauMapa') irAoBau(estado);
  else if (estacaoId === 'logpose') mapaMundi.abrir(estado);
  else if (estacaoId === 'forja') forja.abrir();
  else if (estacaoId === 'bau') bauAfkModal.abrir(estado);
  else if (estacaoId === 'taverna') taverna.abrir();
  else if (estacaoId === 'bestiario') bestiario.abrir();
});

const ficha = criarFicha({
  equipar(id, habId) {
    const saiu = alternarHabilidade(estado, id, habId);
    if (saiu) tela.registrar(`${TRIPULANTES[id].curto}: ${HABILIDADES[habId].nome} no lugar de ${HABILIDADES[saiu].nome}.`);
  },
  talento(id, noId) {
    comprarTalento(estado, id, noId);
  },
  resetar(id) {
    resetarTalentos(estado, id);
  },
  evoluir(id) {
    if (evoluir(estado, id)) {
      tela.registrar(`${TRIPULANTES[id].nome} evoluiu para ${estado.tripulantes[id].estrelas}★!`, 'chefe');
    }
  },
  equiparItem(id, uid) {
    equipar(estado, id, uid);
  },
  desequiparItem(id, slot) {
    desequipar(estado, id, slot);
  },
  venderItem(uid) {
    const valor = vender(estado, uid);
    if (valor) tela.registrar(`Item vendido por ${berries(valor)}.`);
  },
  venderComuns() {
    const valor = venderComuns(estado);
    if (valor) tela.registrar(`Itens comuns vendidos por ${berries(valor)}.`);
  },
  forja() {
    forja.abrir();
  },
});

const acoesForja = {
  sintetizar(uids) {
    const novo = sintetizarAcao(estado, uids);
    if (novo) tela.registrar(`Cubo de Síntese: novo item ${novo.raridade}!`, `item ${novo.raridade}`);
    return novo;
  },
  expandirBau() {
    const ok = expandirBauAcao(estado);
    if (ok) {
      tela.registrar('Baú expandido em +10 espaços!', 'bom');
      gravar();
    }
    return ok;
  },
  definirGestaoAuto(rar, modo) {
    definirGestaoAuto(estado, rar, modo);
    gravar();
  },
  venderItem(uid) {
    const valor = vender(estado, uid);
    if (valor) {
      tela.registrar(`Item vendido por ${berries(valor)}.`);
      gravar();
    }
    return valor;
  },
  venderPorRaridade(rar) {
    const valor = venderPorRaridade(estado, rar);
    if (valor) {
      tela.registrar(`Itens ${rar}s vendidos por ${berries(valor)}.`, 'bom');
      gravar();
    }
    return valor;
  },
  refinarItem(uid) {
    const r = refinarAcao(estado, uid);
    if (r) {
      if (r.sucesso) tela.registrar(`Equipamento encantado para +${r.novoNivel}!`, 'bom');
      else tela.registrar('Tentativa de encantamento falhou! O item permaneceu seguro.');
      gravar();
    }
    return r;
  },
};
const forja = criarForja(acoesForja);
const bauReveal = criarBauReveal({
  abrirBau: (chave) => {
    const r = abrirBau(estado, chave);
    if (r && !r.cheio) gravar();
    return r;
  },
  obterEstado: () => estado,
  aposAbrir: () => {
    gravar();
    personagem.atualizar(estado);
    inventario.atualizar(estado);
    navio.atualizar(estado);
  },
});

const bestiario = criarBestiario({
  resgatarMarco(inimigoId, indiceMarco) {
    const marco = resgatarMarcoBestiarioAcao(estado, inimigoId, indiceMarco);
    if (marco) {
      tela.registrar(`Marco do Bestiário resgatado: ${marco.desc} e +${marco.cristais ?? 0} cristais!`, 'chefe');
      gravar();
    }
    return marco;
  },
  obterEstado() {
    return estado;
  },
}, atlas);

const expedicoes = criarExpedicoes({
  iniciar(tipoId, heroiId) {
    const exp = iniciarExpedicaoAcao(estado, tipoId, heroiId);
    if (exp) {
      tela.registrar(`${TRIPULANTES[heroiId].nome} zarpou em expedição!`, 'bom');
      gravar();
    }
    return exp;
  },
  coletar(expUid) {
    const res = coletarExpedicaoAcao(estado, expUid);
    if (res) {
      const h = TRIPULANTES[res.exp.tripulanteId]?.curto || 'Tripulante';
      tela.registrar(`${h} retornou da expedição! +฿ ${num(res.berries)}${res.cristais ? `, +${res.cristais} gemas` : ""}${res.fragmentos ? `, +${res.fragmentos} fragmentos` : ""}`, 'chefe');
      gravar();
    }
    return res;
  },
  cancelar(expUid) {
    const ok = cancelarExpedicaoAcao(estado, expUid);
    if (ok) {
      tela.registrar('Expedição cancelada.');
      gravar();
    }
    return ok;
  },
});

const taverna = criarTaverna({
  invocar(banner, qtd) {
    const resultados = invocar(estado, banner, qtd);
    if (!resultados) return null;
    for (const r of resultados) {
      if (r.novo) tela.registrar(`${TRIPULANTES[r.id].nome} (${r.raridade}) entrou para a tripulação!`, 'chefe');
    }
    gravar();
    return resultados;
  },
  aposRoletaGacha(novos) {
    if (estado.gacha?.tutorialEscalarVisto) return;
    if (estado.party.length >= vagasParty(estado)) return;
    const ordemRar = { SSR: 3, SR: 2, R: 1 };
    const candidatoNovo = [...(novos ?? [])]
      .filter((r) => estado.tripulantes[r.id]?.obtido && !estado.party.includes(r.id))
      .sort((a, b) => (ordemRar[b.raridade] ?? 0) - (ordemRar[a.raridade] ?? 0))[0]?.id;
    const candidato = candidatoNovo ?? Object.keys(TRIPULANTES).find(
      (id) => estado.tripulantes[id]?.obtido && !estado.party.includes(id),
    );
    if (!candidato) return;
    estado.gacha.tutorialEscalarVisto = true;
    gravar();
    taverna.fechar();
    personagem.abrirParaEscalar(
      estado,
      candidato,
      'Novo pirata recrutado! Clique em "Botar em campo" para escalá-lo na tripulação.',
    );
    tela.registrar('Primeiro recrutamento feito! Escale seu novo pirata na janela de Personagens.', 'chefe');
  },
  abrirCalendario() {
    taverna.fechar();
    diarioModal.abrir(estado, 'calendario');
  },
  abrirPasse() {
    taverna.fechar();
    diarioModal.abrir(estado, 'passe');
  },
});

const bountyModal = criarBountyModal({});

const diarioModal = criarDiarioModal({
  desafiar() {
    desafiarChefe(estado);
  },
  mudarZona(zi) {
    mudarZona(estado, zi, pendentes);
    gravar();
  },
  entrarArena(zi) {
    if (entrarArena(estado, zi, pendentes)) {
      if (estado.autoAvancar) definirAutoAvancar(estado, false, pendentes);
      gravar();
    }
  },
  concluirMissaoDiaria(missaoId) {
    const res = concluirMissaoDiariaAcao(estado, missaoId);
    if (res) {
      tela.registrar(`Missão Diária concluída: ${res.missao.nome} (${res.concluidas}/${res.total}).`, 'bom');
      gravar();
    }
    return res;
  },
  resgatarMarcoDiaria(marcoId) {
    const res = resgatarMarcoDiariaAcao(estado, marcoId);
    if (res) {
      const premioTxt = res.berries ? berries(res.berries)
        : res.moedasColiseu ? `${res.moedasColiseu} Moedas do Coliseu`
          : `${res.cristais} ${res.cristais > 1 ? 'Gemas' : 'Gema'}`;
      tela.registrar(`Missões Diárias (${res.rotulo}): ${premioTxt} enviado ao Correio!`, 'chefe');
      gravar();
    }
    return res;
  },
  resgatarTodosMarcosDiarias() {
    const lista = resgatarTodosMarcosDiariasAcao(estado);
    if (lista.length) {
      for (const r of lista) {
        const premioTxt = r.berries ? berries(r.berries)
          : r.moedasColiseu ? `${r.moedasColiseu} Moedas do Coliseu`
            : `${r.cristais} ${r.cristais > 1 ? 'Gemas' : 'Gema'}`;
        tela.registrar(`Missões Diárias (${r.rotulo}): ${premioTxt} enviado ao Correio!`, 'chefe');
      }
      gravar();
    }
    return lista;
  },
  abrirCorreio() {
    diarioModal.fechar();
    social.abrir('correio', estado);
  },
  abrirBaus() {
    personagem.abrir(estado, 'equipamentos', 'baus');
  },
  abrirColiseu() {
    diariasChefe.abrir();
  },
  resgatarLogin() {
    const r = resgatarLoginDiaAcao(estado);
    if (r) {
      tela.registrar(`Recompensa do dia resgatada: ${r.nome}!`, 'chefe');
      gravar();
    }
    return r;
  },
  escolherSsr(heroId) {
    if (escolherSsrSeletorAcao(estado, heroId)) {
      tela.registrar(`Herói SSR ${TRIPULANTES[heroId].nome} recrutado com sucesso!`, 'chefe');
      gravar();
      return true;
    }
    return false;
  },
  comprarPasse(metodo) {
    const res = comprarPasseMensalAcao(estado, { metodo });
    if (res?.ok) {
      tela.registrar(`Passe Mensal ativado por ${res.diasRestantes} dias (+1 Gema/dia)!`, 'chefe');
      gravar();
    }
    return res;
  },
  resgatarPasse() {
    const res = resgatarPasseMensalHojeAcao(estado);
    if (res) {
      tela.registrar(`Passe Mensal: +${res.gemas} Gema coletada!`, 'chefe');
      gravar();
    }
    return res;
  },
  abrirTaverna() {
    diarioModal.fechar();
    taverna.abrir();
  },
});

const bauAfkModal = criarBauAfkModal({
  coletar() {
    const r = resgatarAfkLootAcao(estado);
    if (r) {
      tela.registrar(`Baú do Going Merry coletado: +${berries(r.berries)}, materiais de forja!`, 'bom');
      gravar();
    }
  },
});

const tela = criarTela({
  abrirTaverna: () => taverna.abrir(),
  abrirBaus: () => personagem.abrir(estado, 'equipamentos', 'baus'),
  mudarZona(zi) {
    mudarZona(estado, zi, pendentes);
    if (estado.autoAvancar && zi !== estado.zonas.findLastIndex((z) => z.liberada)) {
      definirAutoAvancar(estado, false, pendentes);
    }
  },
  mapaMundi() {
    mapaMundi.abrir(estado);
  },
  resgatarMarco(inimigoId, indiceMarco) {
    const marco = resgatarMarcoBestiarioAcao(estado, inimigoId, indiceMarco);
    if (marco) {
      tela.registrar(`Marco do Bestiário resgatado: ${marco.desc} e +${marco.cristais ?? 0} cristais!`, 'chefe');
      gravar();
    }
  },
  desafiar() {
    desafiarChefe(estado);
  },
  encaixarFragmentos(heroi) {
    mapaMundi.abrirIlhaDoChefe(estado, heroi, { encaixar: true });
  },
  usar(id) {
    if (escalar(estado, id)) tela.registrar(`${TRIPULANTES[id].nome} entrou em campo!`, 'bom');
  },
  tirar(id) {
    if (tirarDeCampo(estado, id)) tela.registrar(`${TRIPULANTES[id].curto} voltou para o navio.`);
  },
  kit(id) {
    personagem.abrirHeroi(estado, id);
  },
  defender() {
    defenderEvento(estado, pendentes);
  },
  fila(id, delta) {
    moverNaFila(estado, id, delta);
  },
  posicionar(id, alvo) {
    const i = estado.party.indexOf(id);
    if (i >= 0) moverNaFila(estado, id, alvo - i);
  },
  ordenarFila() {
    ordenarFila(estado);
    tela.registrar('Fila reorganizada: tanques na frente, suporte atrás.');
  },
  taverna() {
    taverna.abrir();
  },
  forja() {
    forja.abrir();
  },
  bestiario() {
    bestiario.abrir();
  },
  expedicoes() {
    expedicoes.abrir();
  },
  diario() {
    diarioModal.abrir(estado, 'missoes');
  },
  auto(ligado) {
    definirAutoAvancar(estado, ligado, pendentes);
  },
  salvar() {
    gravar();
  },
  async reiniciar() {
    if (!confirm('Apagar todo o progresso e começar do zero?')) return;
    apagar();
    estado = novoEstado(Date.now(), await escolherPersonagemInicial());
    pendentes = [];
    mundo.limpar();
    tela.montar(estado);
    tela.registrar('Uma nova aventura começa na Vila Foosha!', 'bom');
    gravar();
  },
});

document.getElementById('btnMapaMundi')?.addEventListener('click', () => mapaMundi.abrir(estado));
const inventario = criarInventario({
  abrirForja: (uid) => forja.abrir('refino', uid),
  abrirCubo: (uid) => forja.abrir('cubo', uid),
  comprarComida: (id, qtd) => comprarComida(estado, id, qtd),
  limiteComida: (v) => { estado.comidaAuto = v; },
  preferirComida: (id) => { estado.comidaPreferida = estado.comidaPreferida === id ? null : id; },
  abrirBau: (chave) => {
    const r = abrirBau(estado, chave);
    if (r && !r.cheio) gravar();
    return r;
  },
  mostrarRevealBau: (chave, qtd) => bauReveal.abrirLote(chave, qtd),
  definirAbrirBausAuto: (v) => { estado.abrirBausAuto = Boolean(v); estado.abrirBausAutoManual = true; gravar(); },
  definirAutoCompra: (v) => { estado.comidaAutoCompra = Boolean(v); gravar(); },
  definirGestaoAuto: (rar, modo) => { definirGestaoAuto(estado, rar, modo); gravar(); },
});
const personagem = criarPersonagem({
  equipar: (id, uid, slot) => equipar(estado, id, uid, slot),
  desequipar: (id, slot) => desequipar(estado, id, slot),
  escalar: (id) => {
    if (!escalar(estado, id)) return false;
    tela.registrar(`${TRIPULANTES[id].nome} entrou em campo!`, 'bom');
    gravar();
    return true;
  },
  tirar: (id) => { if (tirarDeCampo(estado, id)) tela.registrar(`${TRIPULANTES[id].curto} voltou para o navio.`); },
  evoluir: (id) => {
    if (!evoluir(estado, id)) return false;
    tela.registrar(`${TRIPULANTES[id].nome} evoluiu para ${estado.tripulantes[id].estrelas}★!`, 'chefe');
    gravar();
    return true;
  },
  ficha: (id) => personagem.abrirHeroi(estado, id),
  forja: () => forja.abrir(),
  abrirBau: (chave) => {
    const r = abrirBau(estado, chave);
    if (r && !r.cheio) gravar();
    return r;
  },
  mostrarRevealBau: (chave, qtd) => bauReveal.abrirLote(chave, qtd),
  abrirPorao: () => {
    if (!alaLiberada(estado, 'porao')) return false;
    navio.abrir(estado, 'porao');
    return true;
  },
  comprarComida: (id, qtd) => comprarComida(estado, id, qtd),
  limiteComida: (v) => { estado.comidaAuto = v; },
  preferirComida: (id) => { estado.comidaPreferida = estado.comidaPreferida === id ? null : id; },
});
document.getElementById('btnInventario')?.addEventListener('click', () => personagem.abrir(estado, 'equipamentos'));
document.getElementById('btnGerenciar')?.addEventListener('click', (e) => {
  e.stopImmediatePropagation();
  document.getElementById('modalTripulacao').hidden = true;
  personagem.abrir(estado, 'personagens');
}, true);
document.getElementById('btnBestiario')?.addEventListener('click', () => bestiario.abrir());
document.getElementById('btnIlha')?.addEventListener('click', async () => {
  if (estado.zonaAtual === -1) return;
  if (!(await confirmar('Deseja mesmo ir ao Black Market?', { sim: 'Ir' }))) return;
  if (estado.zonaAtual === -1) return;
  mudarZona(estado, -1, pendentes);
  gravar();
});
document.getElementById('btnBounty')?.addEventListener('click', () => bountyModal.abrir(estado));
document.getElementById('btnDiario')?.addEventListener('click', () => diarioModal.alternar(estado, 'missoes'));
document.getElementById('btnCalendario')?.addEventListener('click', () => diarioModal.alternar(estado, 'calendario'));
document.getElementById('btnBauAfk')?.addEventListener('click', () => bauAfkModal.abrir(estado));
document.getElementById('btnInvocarBanner')?.addEventListener('click', () => taverna.abrir());

const rmt = criarRmt({
  comprarRmt(anuncioId, metodo) {
    const res = comprarAnuncioRmt(estado, anuncioId, { metodo });
    if (res?.ok) {
      tela.registrar(`RMT: comprou ${resumenLogRmt(res.anuncio)} por ${brl(res.anuncio.precoBrl)}.`, 'chefe');
      gravar();
    }
    return res;
  },
  anunciarRmt(dados) {
    const res = anunciarRmt(estado, dados);
    if (res?.ok) {
      tela.registrar(`RMT: anunciou ${resumenLogRmt(res.anuncio)} por ${brl(res.anuncio.precoBrl)}.`, 'bom');
      gravar();
    }
    return res;
  },
  cancelarAnuncioRmt(anuncioId) {
    const res = cancelarAnuncioRmt(estado, anuncioId);
    if (res?.ok) {
      tela.registrar(`RMT: anúncio cancelado (${resumenLogRmt(res.anuncio)}).`);
      gravar();
    }
    return res;
  },
  comprarBerries(id) {
    const res = comprarOfertaBerries(estado, id);
    if (res?.ok) { tela.registrar(`Mercado: comprou ${nomeItem(res.item)} (${res.item.raridade}) por ${berries(res.preco)}.`, 'bom'); gravar(); }
    return res;
  },
  anunciarBerries(uid, preco) {
    const res = anunciarItemBerries(estado, uid, preco);
    if (res?.ok) { tela.registrar(`Mercado: anunciou ${nomeItem(res.anuncio.item)} por ${berries(res.anuncio.preco)}.`, 'bom'); gravar(); }
    return res;
  },
  cancelarBerries(id) { const res = cancelarAnuncioBerries(estado, id); if (res?.ok) gravar(); return res; },
});

function resumenLogRmt(anuncio) {
  return resumoAnuncioRmt(anuncio);
}

const npcs = criarNpcs({
  comprarEquipamentoNpc(setId, baseKey) {
    const res = comprarEquipamentoNpc(estado, setId, baseKey);
    if (res?.ok) {
      tela.registrar(`NPC: comprou ${nomeItem(res.item)} (Common) por ${berries(res.preco)}.`, 'bom');
      gravar();
    }
    return res;
  },
  comprarFoodNpc(setId, foodId, qtd) {
    const res = comprarFoodNpc(estado, setId, foodId, qtd);
    if (res?.ok) {
      tela.registrar(`NPC: comprou ${res.qtd}x ${res.food.nome} por ${berries(res.preco)}.`, 'bom');
      gravar();
    }
    return res;
  },
  venderItem(uid) {
    const valor = vender(estado, uid);
    if (valor) {
      tela.registrar(`NPC: item vendido por ${berries(valor)}.`, 'bom');
      gravar();
    }
    return valor;
  },
  venderQueNaoServem() {
    const r = venderQueNaoServem(estado);
    if (r.qtd) { tela.registrar(`NPC: ${r.qtd} peças que não serviam vendidas por ${berries(r.total)}.`, 'bom'); gravar(); }
    return r;
  },
  venderPorRaridade(rar) {
    const valor = venderPorRaridade(estado, rar);
    if (valor) {
      tela.registrar(`NPC: peças ${rar} vendidas por ${berries(valor)}.`, 'bom');
      gravar();
    }
    return valor;
  },
});

const btnRmtCard = document.getElementById('btnRmtCard');
if (btnRmtCard) {
  const tituloRmtCard = btnRmtCard.querySelector('strong');
  const subRmtCard = btnRmtCard.querySelector('small');
  if (RMT_LIBERADO) {
    btnRmtCard.title = 'RMT: comprar e vender equipamentos, armas, gemas, berries e personagens em R$';
    if (tituloRmtCard) tituloRmtCard.textContent = 'RMT';
    if (subRmtCard) subRmtCard.textContent = 'Mercado R$';
  }
  btnRmtCard.addEventListener('click', () => rmt.abrir(estado));
}
document.getElementById('btnNpcsCard')?.addEventListener('click', () => npcs.abrir(estado));
document.getElementById('btnBausCard')?.addEventListener('click', () => personagem.abrir(estado, 'equipamentos', 'baus'));

const bannerInvocarEl = document.getElementById('btnInvocarBanner');
if (bannerInvocarEl) {
  bannerInvocarEl.addEventListener('mousemove', (e) => {
    const rect = bannerInvocarEl.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const xPct = (x / rect.width) - 0.5;
    const yPct = (y / rect.height) - 0.5;
    const rotX = -yPct * 16;
    const rotY = xPct * 20;
    bannerInvocarEl.style.transform = `perspective(600px) rotateX(${rotX.toFixed(1)}deg) rotateY(${rotY.toFixed(1)}deg) scale(1.03)`;
  });
  bannerInvocarEl.addEventListener('mouseleave', () => {
    bannerInvocarEl.style.transform = 'perspective(600px) rotateX(0deg) rotateY(0deg) scale(1)';
  });
}

document.getElementById('dockNami')?.addEventListener('click', () => mapaMundi.abrir(estado));
document.getElementById('dockSanji')?.addEventListener('click', () => forja.abrir());
document.getElementById('dockRobin')?.addEventListener('click', () => expedicoes.abrir());
const badgeBestiario = document.getElementById('badgeBestiario');
const badgeExpedicoes = document.getElementById('badgeExpedicoes');
const badgeDiario = document.getElementById('badgeDiario');

const social = criarSocial({
  registrar: (t) => tela.registrar(t),
  mudou: () => gravar(),
  premio: (p) => {
    if (p.cristais) estado.gacha.cristais += p.cristais;
    if (p.berries) { estado.berries += p.berries; estado.berriesTotal += p.berries; }
    if (p.moedasColiseu) estado.moedasChefe = (estado.moedasChefe ?? 0) + p.moedasColiseu;
    const partes = [
      p.cristais ? `+${p.cristais} ${p.cristais > 1 ? 'gemas' : 'gema'}` : '',
      p.berries ? `+฿ ${num(p.berries)}` : '',
      p.moedasColiseu ? `+${p.moedasColiseu} moedas do Coliseu` : '',
    ].filter(Boolean);
    tela.registrar(`📬 Correio: ${partes.join(' · ')}`, 'cristal');
  },
});
document.getElementById('btnGuilda')?.addEventListener('click', () => social.alternar('guilda', estado));
document.getElementById('btnAmigos')?.addEventListener('click', () => social.alternar('amigos', estado));
document.getElementById('btnMail')?.addEventListener('click', () => social.alternar('correio', estado));

const navio = criarNavio({
  ...acoesForja,
  melhorarCabine: () => {
    const res = melhorarCabine(estado);
    if (res) {
      tela.registrar(
        res.desbloqueada
          ? `Cabine do Capitão Nv ${res.nivel}! Nova ala desbloqueada: ${res.desbloqueada.nome}.`
          : `Cabine do Capitão melhorada para Nv ${res.nivel}!`,
        'bom',
      );
      gravar();
    }
    return res;
  },
  comprarComida: (id, qtd) => {
    const ok = comprarComida(estado, id, qtd);
    if (ok) gravar();
    return ok;
  },
  limiteComida: (v) => { estado.comidaAuto = v; gravar(); },
  preferirComida: (id) => { estado.comidaPreferida = estado.comidaPreferida === id ? null : id; gravar(); },
  comidaDoHeroi: (heroi, comida) => { estado.comidaHeroi ??= {}; if (comida) estado.comidaHeroi[heroi] = comida; else delete estado.comidaHeroi[heroi]; gravar(); },
  abrirForja: (aba, uid, sala = 'mapa') => forja.abrir(aba, uid, () => navio.abrir(estado, sala)),
  abrirExpedicoes: () => expedicoes.abrir(() => navio.abrir(estado, 'mapa')),
  treinarDojo: (id) => {
    const a = iniciarTreino(estado, id);
    if (a?.ate) {
      tela.registrar(`${TRIPULANTES[id].curto} começou a treinar no dojo: Nv ${a.de} ➔ ${a.ate}${a.custo ? ` por ${berries(a.custo)}` : ' (1º treino, grátis)'}.`, 'bom');
      gravar();
      return a;
    }
    return a ?? motivoNaoTreina(estado, id);
  },
  acelerarDojo: (id) => {
    const r = acelerarTreino(estado, id);
    if (r) {
      tela.registrar(`${TRIPULANTES[id].curto} terminou o treino na hora (Nv ${r.nivel}) por ${r.custo} ${r.custo > 1 ? 'gemas' : 'gema'}.`, 'bom');
      gravar();
    }
    return r;
  },
  cancelarDojo: (id) => { const ok = cancelarTreino(estado, id); if (ok) gravar(); return ok; },
  iniciarPesquisa: (id) => {
    const a = iniciarPesquisa(estado, id);
    if (a) gravar();
    return a;
  },
  cancelarPesquisa: () => {
    const ok = cancelarPesquisa(estado);
    if (ok) gravar();
    return ok;
  },
  expandirBau: () => {
    const ok = expandirBauAcao(estado);
    if (ok) gravar();
    return ok;
  },
  abrirBau: (chave) => {
    const r = abrirBau(estado, chave);
    if (r && !r.cheio) gravar();
    return r;
  },
  mostrarRevealBau: (chave, qtd) => bauReveal.abrirLote(chave, qtd),
});
document.getElementById('btnNavio')?.addEventListener('click', () => navio.abrir(estado));
const badgeCalendario = document.getElementById('badgeCalendario');

window.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
  if (e.target?.closest?.('input, textarea, select, [contenteditable]')) return;
  if (e.key === 'm' || e.key === 'M') {
    const modal = document.getElementById('mapaMundi');
    if (modal && modal.hidden) mapaMundi.abrir(estado);
    else if (modal) mapaMundi.fechar();
  }
  if (e.key === 'i' || e.key === 'I') personagem.alternar(estado, 'equipamentos');
  if (e.key === 'g' || e.key === 'G') document.getElementById('btnGuilda')?.click();
  if (e.key === 'n' || e.key === 'N') document.getElementById('btnAmigos')?.click();
  if (e.key === 'l' || e.key === 'L') document.getElementById('btnMail')?.click();
  if (e.key === 'b' || e.key === 'B') {
    if (bestiario.aberta()) bestiario.fechar();
    else bestiario.abrir();
  }
  if (e.key === 'h' || e.key === 'H') navio.alternar(estado);
  if (e.key === 'v' || e.key === 'V') document.getElementById('btnIlha')?.click();
  if (e.key === 'q' || e.key === 'Q') {
    diarioModal.alternar(estado, 'missoes');
  }
  if (e.key === 'c' || e.key === 'C') {
    diarioModal.alternar(estado, 'calendario');
  }
  if (e.key === 'k' || e.key === 'K') diariasChefe.alternar();
});

function gravar() {
  tela.statusSave(salvar(estado)
    ? `Progresso salvo às ${hora()}.`
    : 'Não foi possível salvar (armazenamento do navegador indisponível).');
}

function mostrarOffline(r) {
  const modal = document.getElementById('offline');
  const corpo = document.getElementById('offlineCorpo');
  const limite = r.fora > MAX_OFFLINE ? ` <small>(máximo de ${duracao(MAX_OFFLINE)} contado)</small>` : '';
  const itens = r.novosItens.map((item) => `
    <div><span><img src="${iconeItem(item)}" alt="" style="width:20px;height:20px;vertical-align:middle;margin-right:6px">${nomeItem(item)}</span>
    <b>${RARIDADES_ITEM[item.raridade].nome}</b></div>`).join('');
  const baus = ordenarBaus(Object.entries(r.bausGanhos ?? {})).map(([k, q]) => {
    const [set, grau] = k.split('|');
    return `<div><span><img src="assets/equip/bau_${set}.png" alt="" style="width:20px;height:20px;vertical-align:middle;margin-right:6px">${rotuloBau(set, grau)}</span><b>x${q}</b></div>`;
  }).join('');
  const cFrag = r.fragmentos && CARDS_BOSS[r.fragmentos.heroi];
  const frag = r.fragmentos
    ? `<div><span><img src="${ICONE_PECA_CARTAZ}" alt="" style="width:20px;height:20px;vertical-align:middle;margin-right:6px;object-fit:contain">Peças do cartaz ${cFrag?.art ?? 'do'} ${cFrag?.nome ?? r.fragmentos.heroi}</span><b>+${r.fragmentos.qtd}</b></div>`
    : '';
  corpo.innerHTML = `
    <p>A tripulação seguiu caçando por <b>${duracao(r.tempo)}</b>${limite}.</p>
    <div class="offline-lista">
      <div><span>Berries</span><b>+${num(r.berries + r.vendidos)}</b></div>
      <div><span>Abates</span><b>${num(r.abates)}</b></div>
      <div><span>Cristais</span><b>+${num(r.cristais)}</b></div>
      ${frag}
      ${baus}
      ${itens}
    </div>
    <div class="ficha-rodape"><button class="btn" data-fechar>Continuar</button></div>`;
  modal.hidden = false;
  modal.querySelector('.ficha-rodape [data-fechar]').focus();
  modal.onclick = (e) => {
    if (e.target === modal || e.target.closest('[data-fechar]')) modal.hidden = true;
  };
}

tela.montar(estado);
if (continuou) {
  const fora = (Date.now() - (estado.salvoEm ?? Date.now())) / 1000;
  if (fora >= MIN_OFFLINE) {
    const r = aplicarOffline(estado, calcularOffline(estado, fora));
    tela.registrar(`Bem-vindo de volta! Fora por ${duracao(fora)}: +${berries(r.berries)}, ${num(r.abates)} abates.`, 'bom');
    if (r.abates > 0) mostrarOffline(r);
    gravar();
  } else {
    tela.registrar('Bem-vindo de volta, capitão!', 'bom');
  }
} else {
  tela.registrar('Uma nova aventura começa na Vila Foosha!', 'bom');
}

let ultimaSim = performance.now();
let acumulador = 0;
let ultimoQuadro = performance.now();
let simuladoDesdeQuadro = 0;
const SO_ANIMACAO = new Set(['ataque', 'golpe', 'cura', 'surgiu', 'sumiu', 'ko', 'revive', 'reagrupou', 'habilidade', 'esquiva']);

function simular() {
  const agora = performance.now();
  const dt = Math.min((agora - ultimaSim) / 1000, LIMITE_LOTE);
  ultimaSim = agora;
  registrarProgressoDiaria(estado, 'tempo', Math.min(dt, 60));
  acumulador += dt;
  simuladoDesdeQuadro += dt;
  while (acumulador >= DT) {
    passo(estado, DT, pendentes);
    acumulador -= DT;
  }
  for (const a of atualizarDojo(estado)) {
    tela.registrar(`${TRIPULANTES[a.id].curto} terminou o treino no dojo: Nv ${a.ate}!`, 'bom');
  }
  const pesq = atualizarPesquisa(estado);
  if (pesq) {
    tela.registrar(`Sala dos Poneglyphs: ${PESQUISA_POR_ID[pesq.id]?.nome ?? pesq.id} chegou ao Nv ${pesq.nivel}!`, 'bom');
    gravar();
  }
  if (pendentes.length > 2000) pendentes = pendentes.filter((e) => !SO_ANIMACAO.has(e.tipo));
}

const minimapa = criarMinimapa(document.getElementById('minimapa'));

function quadro(agora) {
  simular();
  const lote = agora - ultimoQuadro > 2000 ? simuladoDesdeQuadro : 0;
  ultimoQuadro = agora;
  simuladoDesdeQuadro = 0;
  const ev = pendentes;
  pendentes = [];
  if (!lote) mundo.processar(estado, ev);
  tela.atualizar(estado, ev, lote);
  ficha.atualizar(estado);
  taverna.atualizar(estado);
  forja.atualizar(estado);
  inventario.atualizar(estado);
  personagem.atualizar(estado);
  minimapa.atualizar(estado);
  bestiario.atualizar(estado);
  expedicoes.atualizar(estado);
  mapaMundi.renderizar(estado);
  diariasChefe.atualizar(estado);
  navio.atualizar(estado);
  rmt.atualizar(estado);
  npcs.atualizar(estado);

  const badgeRmtCard = document.getElementById('badgeRmtCard');
  if (badgeRmtCard) {
    if (!RMT_LIBERADO) {
      badgeRmtCard.hidden = true;
    } else {
      const qtdAnuncios = estado.rmt?.anuncios?.length ?? 0;
      badgeRmtCard.hidden = qtdAnuncios <= 0;
      badgeRmtCard.textContent = qtdAnuncios;
    }
  }
  const badgeNpcsCard = document.getElementById('badgeNpcsCard');
  if (badgeNpcsCard) {
    const { abertas, total } = contarIlhasNpcDesbloqueadas(estado);
    const cheia = estado.inventario.length >= (estado.bauCapacidade ?? 60) && Object.values(estado.baus ?? {}).some((q) => q > 0);
    badgeNpcsCard.textContent = cheia ? 'Mochila cheia!' : `${abertas}/${total}`;
    badgeNpcsCard.classList.toggle('alerta', cheia);
    badgeNpcsCard.title = cheia ? 'Mochila cheia e baús fechados: venda o que não serve no NPC' : '';
  }
  const qtdBaus = totalBaus(estado);
  const btnBausCard = document.getElementById('btnBausCard');
  const badgeBausCard = document.getElementById('badgeBausCard');
  const subBausCard = document.getElementById('subBausCard');
  if (btnBausCard) btnBausCard.classList.toggle('tem-bau', qtdBaus > 0);
  if (badgeBausCard) {
    badgeBausCard.hidden = qtdBaus <= 0;
    const txtBadge = num(qtdBaus);
    if (badgeBausCard.textContent !== txtBadge) badgeBausCard.textContent = txtBadge;
  }
  if (subBausCard) {
    const txtSub = qtdBaus > 0
      ? `${num(qtdBaus)} ${qtdBaus === 1 ? 'baú pronto p/ abrir' : 'baús prontos p/ abrir'}`
      : 'Ver baús de equipamentos';
    if (subBausCard.textContent !== txtSub) subBausCard.textContent = txtSub;
  }
  const topoNv = Math.max(1, ...estado.party.map((id) => estado.tripulantes[id]?.nivel ?? 1));
  const atrasados = estado.partyAntesColiseu ? [] : estado.party.filter((id) => (estado.tripulantes[id]?.nivel ?? 1) <= topoNv - 50);
  estado.avisoDojo ??= {};
  if (!estado.partyAntesColiseu) for (const id of Object.keys(estado.avisoDojo)) if (!atrasados.includes(id)) delete estado.avisoDojo[id];
  for (const id of atrasados) {
    if (estado.avisoDojo[id]) continue;
    estado.avisoDojo[id] = true;
    tela.registrar(`${TRIPULANTES[id].curto} está ${topoNv - estado.tripulantes[id].nivel} níveis atrás do time: treine no Dojo do navio para alcançar (o 1º treino não cobra Berries).`, 'chefe');
  }

  const badgeMapa = document.getElementById('badgeMapa');
  if (badgeMapa) {
    const pendFrags = fragmentosPendentesTotal(estado);
    badgeMapa.hidden = pendFrags <= 0;
    badgeMapa.textContent = pendFrags;
  }
  if (badgeBestiario) {
    const pendBest = marcosPendentes(estado);
    badgeBestiario.hidden = pendBest <= 0;
    badgeBestiario.textContent = pendBest;
  }
  if (badgeExpedicoes) {
    const expLib = alaLiberada(estado, 'expedicoes');
    const prontasExp = expLib ? expedicoesProntas(estado) : 0;
    badgeExpedicoes.hidden = prontasExp <= 0;
    badgeExpedicoes.textContent = prontasExp;
    const bn = document.getElementById('badgeNavio');
    if (bn) {
      bn.hidden = !(prontasExp > 0 || podeMelhorarCabine(estado) || atrasados.length > 0);
      bn.title = atrasados.length ? 'Herói muito atrás do time: treine no Dojo' : '';
    }
  }
  const badgeCorreio = document.getElementById('badgeCorreio');
  if (badgeCorreio) {
    const n = cartasNaoLidas(estado);
    badgeCorreio.hidden = n <= 0;
    badgeCorreio.textContent = n;
  }
  if (badgeCalendario) {
    const cal = estado.sistemas?.calendario;
    badgeCalendario.hidden = !(cal && (loginDisponivelHoje(estado) || cal.seletorSsrDisponivel || passeResgateDisponivelHoje(estado)));
  }
  if (badgeDiario) {
    badgeDiario.hidden = !temPendenciaDiario(estado);
  }
  diarioModal.atualizar(estado);

  mundo.desenhar(estado, acumulador);
  requestAnimationFrame(quadro);
}
setInterval(simular, 250);
document.getElementById('carregando').remove();
requestAnimationFrame(quadro);

setInterval(gravar, INTERVALO_SAVE);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') gravar();
});
addEventListener('pagehide', gravar);

const TECLAS = {
  w: [0, -1], arrowup: [0, -1], s: [0, 1], arrowdown: [0, 1],
  a: [-1, 0], arrowleft: [-1, 0], d: [1, 0], arrowright: [1, 0],
};
const teclasPresas = new Set();
addEventListener('keydown', (e) => {
  if (estado.zonaAtual !== -1 || e.target.closest?.('input, textarea, select')) return;
  if (document.querySelector('.modal:not([hidden]), dialog[open]')) return;
  const k = e.key.toLowerCase();
  if (!TECLAS[k]) return;
  e.preventDefault();
  teclasPresas.add(k);
});
addEventListener('keyup', (e) => teclasPresas.delete(e.key.toLowerCase()));
addEventListener('blur', () => teclasPresas.clear());
setInterval(() => {
  const k = [...teclasPresas].pop();
  if (k) andarNaIlha(estado, ...TECLAS[k]);
}, 50);
