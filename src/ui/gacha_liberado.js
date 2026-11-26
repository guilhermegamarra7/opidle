import { CUSTO_X10 } from '../dados/gacha.js';

let aberto = null;

export function mostrarGachaLiberado(gemas, { abrirTaverna } = {}) {
  aberto?.remove();
  const invocacoes = gemas >= CUSTO_X10 ? 10 : gemas;
  const faiscas = Array.from({ length: 18 }, (_, i) =>
    `<b style="--x:${Math.round(Math.cos(i * 0.35) * 46 + 50)}%;--y:${Math.round(Math.sin(i * 1.7) * 40 + 50)}%;--d:${(i % 6) * 0.25}s"></b>`).join('');

  const el = document.createElement('div');
  el.className = 'gl-fundo';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-labelledby', 'glTitulo');
  el.innerHTML = `
    <section class="gl-card">
      <div class="gl-arte" aria-hidden="true"></div>
      <div class="gl-faiscas" aria-hidden="true">${faiscas}</div>
      <header class="gl-faixa"><small>Missão cumprida · Alvida derrotada</small></header>
      <div class="gl-gema">
        <img src="assets/ui/gema.png" alt="">
        <span>×${gemas}</span>
      </div>
      <h2 id="glTitulo" class="gl-titulo">GACHA LIBERADO!</h2>
      <p class="gl-texto">Você ganhou <b>${gemas} gemas</b>: elas pagam as suas <b>${invocacoes} primeiras invocações</b> na Taverna.
        No Banner de Iniciantes, seu <b>1º SSR é garantido em até 20 invocações</b>!</p>
      <div class="gl-botoes">
        <button type="button" class="gl-btn principal" data-gl-taverna>Ir para a Taverna ➔</button>
        <button type="button" class="gl-btn" data-gl-fechar>Depois</button>
      </div>
    </section>`;

  const fechar = () => {
    el.classList.add('saindo');
    setTimeout(() => el.remove(), 260);
    document.removeEventListener('keydown', tecla);
    if (aberto === el) aberto = null;
  };
  const tecla = (e) => { if (e.key === 'Escape') fechar(); };
  el.addEventListener('click', (e) => {
    if (e.target.closest('[data-gl-taverna]')) { fechar(); abrirTaverna?.(); return; }
    if (e.target.closest('[data-gl-fechar]') || e.target === el) fechar();
  });
  document.addEventListener('keydown', tecla);
  document.body.append(el);
  aberto = el;
  el.querySelector('[data-gl-taverna]')?.focus();
  return el;
}
