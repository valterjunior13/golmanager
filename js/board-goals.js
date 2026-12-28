/* ==========================================================================
   METAS DA DIRETORIA E REUNIÃO DE FIM DE ANO (Sprint 14.3 — v1.12.0)
   A meta principal é a posição na liga (career.expectation). As outras duas
   saem daqui e mudam todo ano. Só lê o estado, sem DOM e sem sorteio: o modo
   Só Futebol passa por aqui na virada, e os sorteios dele não podem mudar.
   ========================================================================== */

import { CAREER_CONFIG } from './config.js';
import {
  getClubById,
  getClubSeasonGames,
  getCupEliminationStage,
  getSortedStandings,
  isMatchDate
} from './engine.js';

const FULL_CUP_STAGES = 7;
const EXTRA_GOALS = 2;

function getLongestRun(games, clubId, isKept) {
  let run = 0;
  let best = 0;
  games.forEach(({ kind, match }) => {
    if (kind !== 'league' || !match.played) return;
    const diff = match.homeId === clubId ? match.hg - match.ag : match.ag - match.hg;
    run = isKept(diff) ? run + 1 : 0;
    best = Math.max(best, run);
  });
  return best;
}

/** Fase mais alta da Copa a que o clube já chegou (0 é a primeira). */
function getCupStageReached(state, clubId) {
  const entry = state.cup.seededSerieAIds.includes(clubId) ? 2 : 0;
  return state.cup.stages.reduce((best, stage, idx) => {
    const match = stage.matches.find(m => m.homeId === clubId || m.awayId === clubId);
    if (!match) return best;
    return Math.max(best, match.winnerId === clubId ? idx + 1 : idx);
  }, entry);
}

const countGoals = n => `${n} ${n === 1 ? 'gol' : 'gols'}`;

/**
 * Metas de campanha. `getTarget` recebe a posição do clube na lista de força da
 * série, de 0 (mais forte) a 1, e fica perto do meio do que clubes assim fazem.
 * `isLimit`: cumpre quem não passa do número. `isRun`: conta a maior sequência do ano.
 */
const SEASON_GOALS = {
  goals: {
    getTarget: pct => 56 - 18 * pct,
    getLabel: n => `Marcar pelo menos ${countGoals(n)} na liga`,
    getValue: ({ row }) => row.gp
  },
  defense: {
    isLimit: true,
    getTarget: pct => 38 + 17 * pct,
    getLabel: n => `Sofrer no máximo ${countGoals(n)} na liga`,
    getValue: ({ row }) => row.gc
  },
  homeWins: {
    getTarget: pct => 11 - 4 * pct,
    getLabel: n => `Vencer ${n} jogos em casa na liga`,
    getValue: ({ games, clubId }) => games.filter(({ kind, match }) =>
      kind === 'league' && match.played && match.homeId === clubId && match.hg > match.ag).length
  },
  unbeaten: {
    isRun: true,
    getTarget: pct => 9 - 4 * pct,
    getLabel: n => `Passar ${n} jogos seguidos sem perder na liga`,
    getValue: ({ games, clubId }) => getLongestRun(games, clubId, diff => diff >= 0)
  },
  streak: {
    isRun: true,
    getTarget: pct => (pct < 0.3 ? 4 : 3),
    getLabel: n => `Vencer ${n} jogos seguidos na liga`,
    getValue: ({ games, clubId }) => getLongestRun(games, clubId, diff => diff > 0)
  }
};
const SEASON_KINDS = Object.keys(SEASON_GOALS);

/** Fase da Copa a pedir, ou null quando a Copa não rende uma meta justa para este clube. */
function getCupTarget(state, club, pct) {
  if (state.cup.stages.length !== FULL_CUP_STAGES || getCupEliminationStage(state, club.id)) return null;
  if (club.div === 0) return pct <= 0.7 ? 3 : null;
  if (club.div === 1) return pct <= 0.55 ? 2 : 1;
  return club.div === 2 && pct <= 0.4 ? 1 : null;
}

/** As duas metas extras do ano: Copa, quando dá, e campanhas que se alternam de um ano para o outro. */
export function buildSeasonGoals(state, club, shift = 0) {
  const sameDiv = state.clubs.filter(c => c.div === club.div).sort((a, b) => b.str - a.str || a.id - b.id);
  const pct = sameDiv.indexOf(club) / Math.max(1, sameDiv.length - 1);
  const seasonShare = state.leagues[club.div].rounds.length / 38;
  const goals = [];
  const cupTarget = getCupTarget(state, club, pct);
  if (cupTarget !== null) goals.push({ kind: 'cup', target: cupTarget });
  for (let i = 0; goals.length < EXTRA_GOALS; i++) {
    const kind = SEASON_KINDS[(state.year * EXTRA_GOALS + club.id + shift + i) % SEASON_KINDS.length];
    goals.push({ kind, target: Math.round(SEASON_GOALS[kind].getTarget(pct) * (SEASON_GOALS[kind].isRun ? 1 : seasonShare)) });
  }
  return goals;
}

export function isSeasonOver(state) {
  return !state.calendar.slice(state.dateIndex).some(isMatchDate);
}

/** met: cumprida; missed: não dá mais; open: ainda em jogo. */
function getStatus({ isMet, isLimit, isOver }) {
  if (isLimit) {
    if (!isMet) return 'missed';
    return isOver ? 'met' : 'open';
  }
  if (isMet) return 'met';
  return isOver ? 'missed' : 'open';
}

function describeExtraGoal(state, club, goal, context) {
  if (goal.kind === 'cup') {
    const { name } = state.cup.stages[goal.target];
    const reached = getCupStageReached(state, club.id);
    const lostIn = getCupEliminationStage(state, club.id);
    return {
      label: `Chegar ${name.startsWith('Oitavas') ? 'às' : 'à'} ${name} da Copa`,
      progress: lostIn ? `Eliminado: ${lostIn}` : `Fase atual: ${state.cup.stages[Math.min(reached, FULL_CUP_STAGES - 1)].name}`,
      status: getStatus({ isMet: reached >= goal.target, isOver: Boolean(lostIn) || context.isOver })
    };
  }
  const { getLabel, getValue, isLimit, isRun } = SEASON_GOALS[goal.kind];
  const value = getValue(context);
  return {
    label: getLabel(goal.target),
    progress: isRun ? `Maior sequência: ${value}` : `${value} de ${goal.target}`,
    status: getStatus({ isMet: isLimit ? value <= goal.target : value >= goal.target, isLimit, isOver: context.isOver })
  };
}

/** As metas do ano com o andamento; a primeira é a posição na liga. */
export function getGoalsProgress(state) {
  const { clubId, expectation, goals } = state.career;
  const club = getClubById(state, clubId);
  const standings = getSortedStandings(state.leagues[club.div], state.clubs);
  const pos = standings.findIndex(r => r.clubId === clubId) + 1;
  const row = standings[pos - 1];
  const context = { row, games: getClubSeasonGames(state, clubId), clubId, isOver: isSeasonOver(state) };
  const isMet = pos <= expectation.targetPos;
  return [
    {
      isMain: true,
      label: `${expectation.label}: até o ${expectation.targetPos}º lugar`,
      progress: row.j === 0 ? 'A liga não começou' : context.isOver ? `Terminou em ${pos}º` : `${pos}º agora`,
      status: context.isOver ? (isMet ? 'met' : 'missed') : 'open'
    },
    ...goals.map(goal => describeExtraGoal(state, club, goal, context))
  ];
}

/** O que a Diretoria achou do ano, pelas metas cumpridas. */
export function getBoardVerdict(goals) {
  const met = goals.filter(goal => goal.status === 'met').length;
  if (met === goals.length) return { met, title: 'Ano excelente', text: 'O presidente mandou emoldurar a ata da reunião.' };
  if (goals[0].status === 'met') return { met, title: 'Ano bom', text: 'O principal foi feito. O resto ficou anotado para o ano que vem.' };
  if (met > 0) return { met, title: 'Ano irregular', text: 'Faltou o principal, mas o conselho reconhece que houve avanço.' };
  return { met, title: 'Ano ruim', text: 'A reunião começou sem cafezinho.' };
}

/** Pedidos da reunião de fim de ano: o técnico pode fazer um, que vale para o ano seguinte. */
export function getYearRequests(state) {
  const { cashShare, trustBonus, moraleBonus, boldPrizeShare } = CAREER_CONFIG.yearRequest;
  const eco = CAREER_CONFIG.divEconomy[getClubById(state, state.career.clubId).div];
  const { met } = getBoardVerdict(getGoalsProgress(state));
  return [
    {
      id: 'verba',
      label: 'Mais verba',
      hint: 'O caixa do clube começa o ano com um reforço.',
      cash: Math.round((eco.startingCash * cashShare) / 10) * 10,
      blocked: met >= 2 ? '' : 'Só com duas metas cumpridas'
    },
    state.career.firingEnabled
      ? { id: 'paciencia', label: 'Paciência', hint: `A Confiança começa o ano ${trustBonus} pontos acima.`, blocked: '' }
      : { id: 'grupo', label: 'Festa para o grupo', hint: `A Moral começa o ano ${moraleBonus} pontos acima.`, blocked: '' },
    {
      id: 'ousada',
      label: 'Meta ousada',
      hint: 'A posição pedida na liga fica mais alta, com um prêmio extra para quem chegar lá. O patrocinador segue a meta normal.',
      cash: eco.prizeTarget * boldPrizeShare,
      blocked: ''
    }
  ];
}

/** Meta principal mais difícil, pedida pelo próprio técnico. */
export function makeBoldExpectation(expectation) {
  const targetPos = Math.max(1, Math.floor(expectation.targetPos * CAREER_CONFIG.yearRequest.boldTargetShare));
  return { ...expectation, targetPos, label: 'Meta ousada', isBold: true, sponsorPos: expectation.targetPos };
}

/** Posição que vale para o contrato: a meta ousada é um acerto do técnico com a Diretoria, não com o patrocinador. */
export const getSponsorTargetPos = expectation => expectation.sponsorPos ?? expectation.targetPos;
