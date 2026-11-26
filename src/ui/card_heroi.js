import { TRIPULANTES } from '../dados/tripulacao.js';
import { KITS, HABILIDADES, BASICOS } from '../dados/habilidades.js';
import { iconeDe } from './ficha.js';

const PAPEL = { dano: 'Dano', tanque: 'Tanque', suporte: 'Suporte', atirador: 'Atirador', espadachim: 'Espadachim', lutador: 'Lutador', usuario: 'Usuário de Akuma' };
const TIPO = { golpe: 'Golpe', area: 'Área', cura: 'Cura', buff: 'Buff', defesa: 'Defesa', passiva: 'Passiva' };

const CLASSE_EXTRA = {
  luffy: 'usuario', zoro: 'espadachim', nami: 'atirador', usopp: 'atirador', sanji: 'lutador',
  chopper: 'usuario', robin: 'usuario', franky: 'tanque', brook: 'espadachim', jinbe: 'lutador',
  ace: 'usuario', shanks: 'espadachim', vivi: 'suporte', bonney: 'usuario', law: 'usuario',
  kid: 'usuario', mihawk: 'espadachim', enel: 'usuario', reiju: 'suporte', krieg: 'tanque',
};
export const classeDe = (d) => d.estilo ?? CLASSE_EXTRA[d.id] ?? d.papel;

export function ligarCardHeroi(area) {
  const card = document.createElement('div');
  card.className = 'card-heroi';
  card.hidden = true;
  document.body.append(card);
  let atual = null, fixo = false, sair = 0, frame = null;

  function skills(id) {
    const b = BASICOS[id];
    const lista = [{ id: 'basico', nome: b?.nome ?? 'Ataque básico', tipo: 'básico', icone: iconeDe({ icone: b?.icone, efeito: TRIPULANTES[id].golpe?.efeito }) }];
    for (const hid of KITS[id] ?? []) {
      const h = HABILIDADES[hid];
      if (h) lista.push({ id: hid, nome: h.nome, tipo: TIPO[h.tipo] ?? h.tipo, icone: iconeDe(h), passiva: h.tipo === 'passiva' });
    }
    return lista;
  }

  function mostrar(id, alvo) {
    const d = TRIPULANTES[id];
    if (!d) return;
    atual = id;
    frame = null;
    const sk = skills(id).map((s) => `<button class="ch-skill${s.passiva ? ' passiva' : ''}" ${s.passiva ? 'disabled' : `data-demo="${s.id}"`}
        title="${s.nome} · ${s.tipo}${s.passiva ? '' : ' — clique para ver'}"><img src="${s.icone}" alt=""></button>`).join('');
    card.className = `card-heroi ${d.raridade}`;
    card.innerHTML = `
      <div class="ch-holo"></div>
      <div class="ch-topo">
        <img class="ch-retrato" src="${d.retrato}" alt="">
        <div class="ch-info">
          <span class="raridade ${d.raridade}">${d.raridade}</span>
          <b>${d.nome}</b>
          <small>${PAPEL[classeDe(d)] ?? classeDe(d) ?? ''}${d.traco ? ` · ${d.traco}` : ''}${d.habilidade?.nome ? ` · ${d.habilidade.nome}` : ''}</small>
        </div>
      </div>
      ${d.habilidade?.desc ? `<p class="ch-desc">${d.habilidade.desc}</p>` : ''}
      <div class="ch-skills">${sk}</div>
      <div class="ch-demo" hidden><span class="ch-demo-nome"></span></div>
      <small class="ch-dica">Clique numa skill para ver o golpe</small>`;
    card.hidden = false;
    posicionar(alvo);
  }

  function posicionar(alvo) {
    const r = alvo.getBoundingClientRect();
    const w = card.offsetWidth, h = card.offsetHeight;
    let x = r.right + 10, y = r.top + r.height / 2 - h / 2;
    if (x + w > innerWidth - 8) x = r.left - w - 10;
    y = Math.max(8, Math.min(innerHeight - h - 8, y));
    card.style.left = `${Math.max(8, x)}px`;
    card.style.top = `${y}px`;
  }

  function esconder() {
    card.hidden = true; card.innerHTML = ''; atual = null; fixo = false; frame = null;
  }

  function demo(skill, botao) {
    const box = card.querySelector('.ch-demo');
    box.hidden = false;
    card.querySelector('.ch-dica').hidden = true;
    card.querySelectorAll('.ch-skill.ativa').forEach((b) => b.classList.remove('ativa'));
    botao.classList.add('ativa');
    box.querySelector('.ch-demo-nome').textContent = botao.title.split(' — ')[0];
    if (!frame) {
      frame = document.createElement('iframe');
      frame.src = `arena.html?embed=1&heroi=${encodeURIComponent(atual)}&skill=${encodeURIComponent(skill)}`;
      box.prepend(frame);
    } else {
      frame.contentWindow?.postMessage({ heroi: atual, skill }, location.origin);
    }
    fixo = true;
    posicionar(document.querySelector(`[data-heroi="${atual}"]`) ?? card);
  }

  area.addEventListener('mouseover', (e) => {
    const el = e.target.closest('[data-heroi]');
    if (!el || fixo) return;
    clearTimeout(sair);
    if (el.dataset.heroi !== atual) mostrar(el.dataset.heroi, el);
  });
  area.addEventListener('mouseout', (e) => {
    const el = e.target.closest('[data-heroi]');
    if (!el || el.contains(e.relatedTarget) || card.contains(e.relatedTarget)) return;
    if (!fixo) sair = setTimeout(esconder, 120);
  });
  card.addEventListener('mouseenter', () => clearTimeout(sair));
  card.addEventListener('mouseleave', () => { sair = setTimeout(esconder, fixo ? 400 : 120); });
  card.addEventListener('click', (e) => {
    const b = e.target.closest('[data-demo]');
    if (b) demo(b.dataset.demo, b);
  });
  card.addEventListener('mousemove', (e) => {
    const r = card.getBoundingClientRect();
    card.style.setProperty('--mx', `${((e.clientX - r.left) / r.width) * 100}%`);
    card.style.setProperty('--my', `${((e.clientY - r.top) / r.height) * 100}%`);
  });
  return { esconder };
}
