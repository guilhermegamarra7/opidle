export function confirmar(texto, { sim = 'Sim', nao = 'Cancelar' } = {}) {
  return new Promise((ok) => {
    const fundo = document.createElement('div');
    fundo.className = 'confirma-fundo';
    fundo.innerHTML = `<section class="confirma-card" role="dialog" aria-modal="true">
      <p></p>
      <div class="confirma-botoes">
        <button type="button" class="confirma-nao">${nao}</button>
        <button type="button" class="confirma-sim">${sim}</button>
      </div></section>`;
    fundo.querySelector('p').textContent = texto;
    const fim = (v) => { fundo.remove(); document.removeEventListener('keydown', tecla, true); ok(v); };
    const tecla = (e) => {
      if (e.key === 'Escape') { e.stopPropagation(); fim(false); }
      else if (e.key === 'Enter') { e.preventDefault(); fim(true); }
    };
    fundo.addEventListener('click', (e) => {
      if (e.target === fundo || e.target.closest('.confirma-nao')) fim(false);
      else if (e.target.closest('.confirma-sim')) fim(true);
    });
    document.addEventListener('keydown', tecla, true);
    document.body.append(fundo);
    fundo.querySelector('.confirma-sim').focus();
  });
}
