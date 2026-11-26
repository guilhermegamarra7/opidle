import { TRIPULANTES } from '../dados/tripulacao.js';
import { HABILIDADES } from '../dados/habilidades.js';
import { iconeDe } from './ficha.js';

const DURACAO = 3200;
let atual = null;
const fila = [];

function montar(id, nivel) {
  const d = TRIPULANTES[id];
  const el = document.createElement('div');
  el.className = 'lvup';
  el.innerHTML = `
    ${[-128, -118, -108, 108, 118, 128].map((x, i) => `<i class="lvup-faisca" style="--x:${x}px;--d:${(i % 3) * 0.35}s"></i>`).join('')}
    <section class="lvup-card">
      <header>Level Up!</header>
      <img class="lvup-retrato" src="${d.retrato}" alt="">
      <b class="lvup-nome">${d.curto ?? d.nome}</b>
      <div class="lvup-nivel">Nv <span>${nivel}</span></div>
      <div class="lvup-skills"></div>
    </section>`;
  document.body.append(el);
  return el;
}

function fechar() {
  if (!atual) return;
  const el = atual.el;
  el.classList.add('saindo');
  setTimeout(() => el.remove(), 350);
  atual = null;
  const prox = fila.shift();
  if (prox) setTimeout(() => mostrarNivel(prox.id, prox.nivel, prox.skills), 380);
}

function agendar() {
  clearTimeout(atual.timer);
  atual.timer = setTimeout(fechar, DURACAO);
}

export function mostrarNivel(id, nivel, skills = []) {
  if (!TRIPULANTES[id]) return;
  if (atual && atual.id === id) {
    atual.el.querySelector('.lvup-nivel span').textContent = nivel;
    atual.el.classList.remove('pulsa'); void atual.el.offsetWidth; atual.el.classList.add('pulsa');
    agendar();
  } else if (atual) {
    const naFila = fila.find((f) => f.id === id);
    if (naFila) naFila.nivel = nivel; else fila.push({ id, nivel, skills: [] });
    return;
  } else {
    atual = { id, el: montar(id, nivel) };
    atual.el.addEventListener('click', fechar);
    agendar();
  }
  for (const s of skills) mostrarSkill(id, s);
}

export function mostrarSkill(id, habId) {
  const hab = HABILIDADES[habId];
  if (!hab) return;
  if (!atual || atual.id !== id) {
    const naFila = fila.find((f) => f.id === id);
    if (naFila) naFila.skills.push(habId);
    return;
  }
  const lista = atual.el.querySelector('.lvup-skills');
  lista.insertAdjacentHTML('beforeend', `<div class="lvup-skill"><img src="${iconeDe(hab)}" alt=""><span>Nova skill: <b>${hab.nome}</b></span></div>`);
  agendar();
}
