/* ==========================================================================
   TRANSMISSÃO DO TÉCNICO: SALÁRIO, BOLSO E EQUIPAMENTO (Sprint 14.5 — v1.14.0; cinco TVs na v1.15.1)
   O equipamento é do técnico, não do clube: fica em career.managerStats e vai
   com ele quando troca de emprego. Sem DOM; o desenho fica em js/match-canvas.js.
   ========================================================================== */

import { CAREER_CONFIG } from './config.js';

export const FIRST_TV_LEVEL = 0;
/** O visor de sempre, em tela larga: é o do modo Só Futebol e o de quem já jogava antes da v1.14.0. */
export const MODERN_TV_LEVEL = 3;
export const SUPER_LEVEL = 4;

export const BROADCAST_LEVELS = [
  { name: 'TV preto e branco', iconKey: 'crt', isSquare: true, isGray: true, hasNoise: true, desc: 'Tela quadrada, sem cor e com muito chuvisco.' },
  { name: 'TV em cores com chuvisco', iconKey: 'crt', isSquare: true, hasNoise: true, desc: 'As cores chegaram. A antena continua ruim.' },
  { name: 'TV de tubo', iconKey: 'crt', isSquare: true, hasTube: true, desc: 'Imagem firme na tela quadrada, com as linhas e a curva do tubo.' },
  { name: 'TV widescreen', iconKey: 'tv', desc: 'Tela larga: mostra mais do campo, em imagem limpa.' },
  { name: 'Super Transmissão', iconKey: 'live', desc: 'Imagem em alta, replay automático dos gols, placar e números na tela e luz do time que marca em volta da TV.' }
];

const { prices } = CAREER_CONFIG.broadcast;

/** Até a v1.15.0 eram quatro: Rádio, TV velha, TV colorida e Super Transmissão. Ninguém perde a imagem que tinha. */
const OLD_LEVEL_TO_NEW = [FIRST_TV_LEVEL, 1, MODERN_TV_LEVEL, SUPER_LEVEL];

export function convertOldGear(managerStats) {
  if (!managerStats) return;
  managerStats.gearLevel = OLD_LEVEL_TO_NEW[managerStats.gearLevel] ?? FIRST_TV_LEVEL;
  managerStats.gearChoice = OLD_LEVEL_TO_NEW[managerStats.gearChoice] ?? null;
}

/** Maior nível que o técnico pode usar. No Modo Livre, todos estão liberados. */
export function getOwnedLevel(career) {
  return career.firingEnabled ? career.managerStats.gearLevel : SUPER_LEVEL;
}

/** Nível em uso na partida: o melhor disponível, ou um mais simples que o técnico escolheu. */
export function getBroadcastLevel(state) {
  if (state.pureMode || !state.career) return MODERN_TV_LEVEL;
  const { gearChoice } = state.career.managerStats;
  const owned = getOwnedLevel(state.career);
  return gearChoice === null ? owned : Math.min(gearChoice, owned);
}

/** Próximo equipamento à venda: { level, price, missing }, ou null quando não falta nenhum. */
export function getNextGear(career) {
  const level = getOwnedLevel(career) + 1;
  if (level > SUPER_LEVEL) return null;
  return { level, price: prices[level], missing: Math.max(0, prices[level] - career.managerStats.wallet) };
}

export function buyNextGear(career) {
  const next = getNextGear(career);
  if (!next || next.missing > 0) return { ok: false };
  career.managerStats.wallet -= next.price;
  career.managerStats.gearLevel = next.level;
  career.managerStats.gearChoice = null;
  return { ok: true, name: BROADCAST_LEVELS[next.level].name };
}

export function chooseGear(career, level) {
  if (!(level >= FIRST_TV_LEVEL && level <= getOwnedLevel(career))) return false;
  career.managerStats.gearChoice = level;
  return true;
}

/** Salário do técnico por jogo do clube. Vai para o bolso dele, não sai do caixa. */
export function payManager(career, div) {
  career.managerStats.wallet += CAREER_CONFIG.broadcast.salaryByDiv[div];
}
