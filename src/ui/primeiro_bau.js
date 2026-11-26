import { SETS, GRAUS_BAU, nomeIlhaBau, rotuloBau } from '../dados/sets.js';

let dialogAberto = null;

export function mostrarPrimeiroBau(bau, { abrirBaus } = {}) {
  if (!bau) return null;
  if (dialogAberto?.open) dialogAberto.close();
  dialogAberto?.remove();

  const setInfo = SETS[bau.set];
  const grauInfo = GRAUS_BAU[bau.grau];
  const nomeIlha = nomeIlhaBau(bau.set) || 'Ilha Dawn';
  const nomeSet = setInfo?.nome ?? bau.set;
  const nomeGrau = grauInfo?.nome ?? 'Baú';
  const corGrau = grauInfo?.cor ?? '#ffd877';

  const dialog = document.createElement('dialog');
  dialog.className = 'pb-dialog';
  dialog.setAttribute('closedby', 'any');
  dialog.setAttribute('aria-labelledby', 'pbTitulo');

  const faiscas = Array.from({ length: 14 }, (_, i) =>
    `<b style="--x:${Math.round(Math.cos(i * 0.45) * 44 + 50)}%;--y:${Math.round(Math.sin(i * 1.9) * 38 + 50)}%;--d:${(i % 5) * 0.28}s"></b>`).join('');

  dialog.innerHTML = `
    <div class="gl-card pb-card">
      <div class="gl-arte pb-arte" aria-hidden="true"></div>
      <div class="gl-faiscas" aria-hidden="true">${faiscas}</div>
      <header class="gl-faixa"><small>Primeiro tesouro · ${nomeIlha}</small></header>
      <div class="pb-bau-palco">
        <img src="assets/equip/bau_${bau.set}.png" alt="${rotuloBau(bau.set, bau.grau)}">
        <span class="pb-grau-tag" style="--cor:${corGrau}">${nomeGrau}</span>
      </div>
      <h1 id="pbTitulo" class="gl-titulo pb-titulo">VOCÊ DROPOU UM BAÚ!</h1>
      <p class="gl-texto">Armaduras, armas e equipamentos vêm dos <b>Baús de Ilha</b> dropados por monstros e chefes — cada ilha possui <b>1 baú único</b> (<b>${nomeIlha}</b>), separado apenas por raridade (Comum, Incomum e Raro).</p>
      <p class="pb-dica">Seu baú foi guardado fechado no inventário. Abra-o pelo card <b>Baús</b> na tela ou em <b>Inventário ➔ Baús</b> para equipar sua tripulação!</p>
      <form method="dialog" class="gl-botoes">
        <button type="submit" value="abrir" class="gl-btn principal" autofocus>Abrir meus Baús ➔</button>
        <button type="submit" value="fechar" class="gl-btn">Entendi</button>
      </form>
    </div>`;

  if (!('closedBy' in HTMLDialogElement.prototype)) {
    const fora = (e) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    let apertouFora = false;
    dialog.addEventListener('pointerdown', (e) => { apertouFora = fora(e); });
    dialog.addEventListener('pointerup', (e) => {
      if (apertouFora && fora(e)) dialog.close();
    });
  }

  dialog.addEventListener('close', () => {
    const acao = dialog.returnValue;
    dialog.returnValue = '';
    if (dialogAberto === dialog) dialogAberto = null;
    dialog.remove();
    if (acao === 'abrir') abrirBaus?.();
  });

  document.body.append(dialog);
  dialogAberto = dialog;
  dialog.showModal();
  return dialog;
}
