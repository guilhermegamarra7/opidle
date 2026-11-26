const inteiro = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 });
const compacto = new Intl.NumberFormat('pt-BR', { notation: 'compact', maximumFractionDigits: 1 });
const decimal = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });
const moedaBrl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

const SUFIXOS = ['qa', 'qi', 'sx', 'sp', 'oc', 'no', 'dc'];
function sufixado(n) {
  const grupo = Math.floor(Math.log10(Math.abs(n)) / 3);
  const i = grupo - 5;
  const k = i - SUFIXOS.length;
  const nome = k < 0 ? SUFIXOS[i] : String.fromCharCode(97 + (Math.floor(k / 26) % 26), 97 + (k % 26));
  return `${decimal.format(n / 10 ** (grupo * 3))} ${nome}`;
}

export function num(n) {
  if (!Number.isFinite(n)) return '—';
  if (Math.abs(n) >= 1e15) return sufixado(n);
  return Math.abs(n) < 10000 ? inteiro.format(Math.floor(n)) : compacto.format(n);
}

export function dec(n) {
  return Math.abs(n) < 100 ? decimal.format(n) : num(n);
}

export function berries(n) {
  return `฿ ${num(n)}`;
}

export const BERRY_ICO = '<img class="berry-ico" src="assets/ui/berry.png" alt="Berries">';

export function berriesHtml(n) {
  return `<span class="berry-val">${BERRY_ICO}<span>${num(n)}</span></span>`;
}

export function brl(n) {
  return moedaBrl.format(Number(n) || 0);
}

export function hora(data = new Date()) {
  return data.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

export function duracao(seg) {
  const s = Math.max(0, Math.floor(seg));
  if (s < 60) return `${s}s`;
  if (s < 3600) return `${Math.floor(s / 60)}min ${s % 60}s`;
  return `${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}min`;
}

export function estrelasHtml(n, max = 5) {
  const qtd = Math.max(0, Math.min(max, Number(n) || 0));
  let imgs = '';
  for (let i = 0; i < max; i++) {
    const cheia = i < qtd;
    imgs += `<img class="ui-estrela ${cheia ? 'cheia' : 'vazia'}" src="assets/ui/${cheia ? 'estrela_vermelha.png' : 'estrela_vazia.png'}" alt="" draggable="false">`;
  }
  return `<span class="ui-estrelas" aria-label="${qtd} de ${max} estrelas">${imgs}</span>`;
}
