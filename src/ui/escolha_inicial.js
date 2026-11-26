import { TRIPULANTES } from '../dados/tripulacao.js';
import { ELENCO } from '../dados/balanceamento.js';
import { INICIAIS, TOPIDLE_URL, VOTO_CHAVE } from '../dados/config.js';

const votou = () => { try { return localStorage.getItem(VOTO_CHAVE) === '1'; } catch { return false; } };

function idsDoGrupo(g) {
  const lista = INICIAIS[g];
  if (lista !== 'elenco') return lista ?? [];
  const palha = new Set(INICIAIS.palha);
  return Object.keys(ELENCO).filter((id) => !id.endsWith('_ts') && !palha.has(id) && TRIPULANTES[id]);
}

export function escolherPersonagemInicial() {
  const GRUPOS = [
    { id: 'palha', nome: 'Chapéus de Palha', aberto: true },
    { id: 'voto', nome: 'Voto no TopIdle', aberto: votou() },
  ];
  const herois = GRUPOS.flatMap((g) => idsDoGrupo(g.id)
    .map((id) => TRIPULANTES[id])
    .filter(Boolean)
    .map((d) => ({ d, g })));
  return new Promise((resolver) => {
    const tela = document.createElement('div');
    tela.className = 'escolha-inicial';
    tela.innerHTML = `
      <section class="ei-janela">
        <header class="ei-titulo">Escolha seu pirata</header>
        <p class="ei-sub">Ele começa a aventura sozinho; o resto da tripulação você recruta na Taverna.</p>
        ${GRUPOS[1].aberto ? '' : `<div class="ei-voto">
          <span>Vote no jogo no <b>TopIdle</b> para liberar <b>todo o elenco</b> como pirata inicial.</span>
          <button class="ei-votar">Votar no TopIdle</button>
        </div>`}
        <div class="ei-filtros">
          ${[{ id: 'todos', nome: 'Todos' }, ...GRUPOS].map((g, i) => `<button data-grupo="${g.id}" class="${i ? '' : 'on'}">${g.nome}</button>`).join('')}
        </div>
        <div class="ei-grade">
          ${herois.map(({ d, g }) => `
            <button class="ei-heroi" data-id="${d.id}" data-grupo="${g.id}" title="${d.nome}${g.aberto ? '' : ' (vote no TopIdle para liberar)'}" ${g.aberto ? '' : 'disabled'}>
              <img src="${d.retrato}" alt="">
              <b>${d.curto ?? d.nome}</b>
              <small class="ei-rar ${d.raridade}">${d.raridade} · ${d.papel ?? ''}</small>
            </button>`).join('')}
        </div>
        <footer class="ei-rodape">
          <span class="ei-escolhido">Nenhum pirata escolhido</span>
          <button class="ei-confirmar" disabled>Zarpar!</button>
        </footer>
      </section>`;
    document.body.append(tela);
    let escolhido = null;
    tela.addEventListener('click', (e) => {
      const filtro = e.target.closest('.ei-filtros [data-grupo]');
      if (filtro) {
        tela.querySelectorAll('.ei-filtros button').forEach((b) => b.classList.toggle('on', b === filtro));
        const g = filtro.dataset.grupo;
        tela.querySelectorAll('.ei-heroi').forEach((h) => { h.hidden = g !== 'todos' && h.dataset.grupo !== g; });
        return;
      }
      if (e.target.closest('.ei-votar')) {
        if (TOPIDLE_URL) window.open(TOPIDLE_URL, '_blank', 'noopener');
        try { localStorage.setItem(VOTO_CHAVE, '1'); } catch {  }
        tela.querySelector('.ei-voto')?.remove();
        tela.querySelectorAll('.ei-heroi[data-grupo="voto"]').forEach((h) => { h.disabled = false; h.title = h.title.replace(' (vote no TopIdle para liberar)', ''); });
        return;
      }
      const heroi = e.target.closest('.ei-heroi');
      if (heroi && !heroi.disabled) {
        escolhido = heroi.dataset.id;
        tela.querySelectorAll('.ei-heroi').forEach((h) => h.classList.toggle('on', h === heroi));
        tela.querySelector('.ei-escolhido').textContent = TRIPULANTES[escolhido].nome;
        tela.querySelector('.ei-confirmar').disabled = false;
        return;
      }
      if (e.target.closest('.ei-confirmar') && escolhido) {
        tela.remove();
        resolver(escolhido);
      }
    });
  });
}
