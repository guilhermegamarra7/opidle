import { normalizar } from './estado.js';
import { ZONAS } from '../dados/mundo.js';

const CHAVE = 'opidle.save';

export function carregar() {
  try {
    const texto = localStorage.getItem(CHAVE);
    return texto ? normalizar(JSON.parse(texto)) : null;
  } catch {
    return null;
  }
}

export function salvar(estado) {
  try {
    estado.salvoEm = Date.now();
    estado.zonaIds = ZONAS.map((z) => z.id);
    localStorage.setItem(CHAVE, JSON.stringify(estado));
    return true;
  } catch {
    return false;
  }
}

export function apagar() {
  try {
    localStorage.removeItem(CHAVE);
  } catch {
  }
}
