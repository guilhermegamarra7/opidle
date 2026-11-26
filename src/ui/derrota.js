let el = null;
let timer = null;

export function atualizarDerrota(segundos, lugar = '') {
  if (!el) {
    el = document.createElement('div');
    el.className = 'derrota';
    el.innerHTML = `
      <div class="derrota-vinheta"></div>
      <section class="derrota-card">
        <header>Derrota</header>
        <div class="derrota-caveira">☠</div>
        <b>Tripulação derrotada!</b>
        <small class="derrota-lugar"></small>
        <div class="derrota-xp" hidden></div>
        <div class="derrota-conta">Reagrupando em <span></span>s…</div>
      </section>`;
    document.body.append(el);
  }
  if (lugar) el.querySelector('.derrota-lugar').textContent = lugar;
  const span = el.querySelector('.derrota-conta span');
  if (span && span.textContent !== String(segundos)) span.textContent = segundos;
  clearTimeout(timer);
  timer = setTimeout(fecharDerrota, 400);
}

export function mostrarDerrota(lugar = '', xpPct = 20, duracaoMs = 3200) {
  clearTimeout(timer);
  if (el) {
    el.remove();
    el = null;
  }
  el = document.createElement('div');
  el.className = 'derrota';
  el.innerHTML = `
    <div class="derrota-vinheta"></div>
    <section class="derrota-card">
      <header>Derrota</header>
      <div class="derrota-caveira">☠</div>
      <b>Tripulação abatida!</b>
      <small class="derrota-lugar"></small>
      <div class="derrota-xp">−${xpPct}% da barra de XP atual</div>
      <div class="derrota-conta">Retornando ao Black Market</div>
    </section>`;
  if (lugar) el.querySelector('.derrota-lugar').textContent = lugar;
  document.body.append(el);
  timer = setTimeout(fecharDerrota, duracaoMs);
}

export function fecharDerrota() {
  if (!el) return;
  const e = el;
  el = null;
  e.classList.add('saindo');
  setTimeout(() => e.remove(), 400);
}
