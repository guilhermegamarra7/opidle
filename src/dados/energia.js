export const ENERGIA_MAX = 100;
export const ENERGIA_INICIAL = 50;
export const GANHO = { basicoSeg: 1.5, skill: 3, danoPct: 0.3 };

export const custoUltimate = (h) => ENERGIA_MAX * (h?.recargaMult ?? 1);
