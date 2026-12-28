/* ==========================================================================
   TRANSMISSÃO DO TÉCNICO: SALÁRIO, BOLSO E EQUIPAMENTO (Sprint 14.5 — v1.14.0)
   O equipamento é do técnico, não do clube: fica em career.managerStats e vai
   com ele quando troca de emprego. Sem DOM; o desenho fica em js/match-canvas.js.
   ========================================================================== */

import { CAREER_CONFIG } from './config.js';

export const RADIO_LEVEL = 0;
export const OLD_TV_LEVEL = 1;
/** O visor de sempre: é o do modo Só Futebol e o de quem já jogava antes da v1.14.0. */
export const COLOR_TV_LEVEL = 2;
export const SUPER_LEVEL = 3;

export const BROADCAST_LEVELS = [
  { name: 'Rádio', iconKey: 'radio', desc: 'Você ouve o jogo: o visor mostra o narrador na cabine, e os lances ficam por conta da imaginação.' },
  { name: 'TV velha', iconKey: 'crt', desc: 'Dá para ver o campo, em preto e branco e com chuvisco.' },
  { name: 'TV colorida', iconKey: 'tv', desc: 'Imagem limpa e com as cores dos uniformes.' },
  { name: 'Super Transmissão', iconKey: 'live', desc: 'Cores mais vivas, placar e tempo na tela e replay dos gols.' }
];

const { prices } = CAREER_CONFIG.broadcast;

/** Maior nível que o técnico pode usar. No Modo Livre, todos estão liberados. */
export function getOwnedLevel(career) {
  return career.firingEnabled ? career.managerStats.gearLevel : SUPER_LEVEL;
}

/** Nível em uso na partida: o melhor disponível, ou um mais simples que o técnico escolheu. */
export function getBroadcastLevel(state) {
  if (state.pureMode || !state.career) return COLOR_TV_LEVEL;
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
  if (!(level >= RADIO_LEVEL && level <= getOwnedLevel(career))) return false;
  career.managerStats.gearChoice = level;
  return true;
}

/** Salário do técnico por jogo do clube. Vai para o bolso dele, não sai do caixa. */
export function payManager(career, div) {
  career.managerStats.wallet += CAREER_CONFIG.broadcast.salaryByDiv[div];
}
