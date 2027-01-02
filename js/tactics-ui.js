/* ==========================================================================
   JANELA PAINEL TÁTICO (Sprint 25.3)
   A leitura do time, as cinco posturas, a postura de saída, o próximo adversário e quando mandar cada ordem do banco.
   Só monta o conteúdo; as regras ficam em js/attributes.js, js/match-traits.js e js/bench.js.
   ========================================================================== */

import { getClubNature, getStartTactic, getTrainingTactic, ATTRIBUTES, START_TACTICS } from './attributes.js';
import { ORDER_IDS, ORDER_MINUTES, ORDERS } from './bench.js';
import { ALL_IN, ALL_IN_RULES } from './all-in.js';
import { TACTICS_CONFIG, TACTICS_ORDER } from './config.js';
import { getClubById } from './engine.js';
import { escapeHtml, renderIcon } from './icons.js';
import { getTacticFatigue, getTeamReading, getTraits } from './match-traits.js';
import { describeHabit, getNextGame, getRival, renderDuel } from './panel-ui.js';
import { RIVAL_STYLES } from './rival-brain.js';
import { getTacticIconKey } from './ui-state.js';

const MATCH_MINUTES = 90;

const renderTacticName = (id, size = 16) => `<span class="tactic-tag">${renderIcon(getTacticIconKey(id), { size })} ${TACTICS_CONFIG[id].name}</span>`;

/** Cinco leituras, com a posição do time em cada uma dentro da série. */
function renderReading(state, club) {
  const league = state.leagues[club.div];
  const readings = league.clubIds.map(id => getTeamReading(getClubById(state, id)));
  const rows = getTeamReading(club).map(({ name, value, summary }, i) => {
    const rank = 1 + readings.filter(reading => reading[i].value > value + 1e-9).length;
    return `
      <tr title="${summary}">
        <th scope="row">${name}<small>${summary}</small></th>
        <td class="num attribute-value">${Math.round(value)}</td>
        <td class="attribute-meter"><div><i style="width:${Math.max(0, Math.min(100, Math.round(value)))}%"></i></div></td>
        <td class="num">${rank}º</td>
      </tr>`;
  }).join('');
  return `
    <section class="panel-card">
      <h3>Leitura do time</h3>
      <table class="tactics-table">
        <thead><tr><th class="left">Momento</th><th>Nível</th><th class="col-meter"></th><th>Na ${escapeHtml(league.name)}</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <p>Sai da força e dos cinco atributos, na mesma medida em que eles pesam na partida.</p>
    </section>`;
}

/** Cansaço do time no fim de um jogo inteiro na postura. A aposta do Tudo ou Nada só dura 20 minutos. */
function getFinalFatigue(club, id) {
  const perMinute = getTacticFatigue(getTraits(club), id, TACTICS_CONFIG[id].fatiguePerMin);
  return Math.round(perMinute * (id === ALL_IN ? ALL_IN_RULES.minutes : MATCH_MINUTES));
}

function renderPostures(club) {
  const start = getStartTactic(club);
  const use = club.tacticUse ?? [];
  const total = use.reduce((sum, minutes) => sum + minutes, 0);
  const rows = TACTICS_ORDER.map((id, i) => {
    const trained = ATTRIBUTES.find((_, index) => getTrainingTactic(index) === id);
    const button = START_TACTICS.includes(id)
      ? `<button type="button" class="btn btn-sm ${id === start ? 'btn-primary' : ''}" data-action="set-start-tactic" data-tactic="${id}" aria-pressed="${id === start}"
          aria-label="Começar os jogos em ${TACTICS_CONFIG[id].name}">${id === start ? `${renderIcon('check', { size: 14 })} De saída` : 'Usar de saída'}</button>`
      : '<small>Só durante o jogo</small>';
    return `
      <tr class="${id === start ? 'is-selected' : ''}">
        <th scope="row">${renderTacticName(id, 18)}<small>${TACTICS_CONFIG[id].badge}</small></th>
        <td class="num col-use">${total ? `${Math.round((100 * use[i]) / total)}%` : '-'}</td>
        <td class="num">${getFinalFatigue(club, id)}%</td>
        <td class="col-trains">${trained?.name ?? '-'}</td>
        <td>${button}</td>
      </tr>`;
  }).join('');
  return `
    <section class="panel-card">
      <h3>Posturas</h3>
      <table class="tactics-table">
        <thead><tr>
          <th class="left">Postura</th><th class="col-use" title="Parte dos seus minutos ao vivo, com mais peso para os jogos recentes">Seu uso</th>
          <th title="Cansaço deste time no fim de um jogo inteiro assim. Acima de 45%, o rendimento cai. Tudo ou Nada: só os 20 minutos dele">Cansaço</th>
          <th class="col-trains">Aprimora</th><th>Começar o jogo</th>
        </tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <p>A postura de saída já vem marcada no pré-jogo, ao vivo, e dá para trocar lá. Simular não usa posturas.</p>
    </section>`;
}

function renderNextRival(state, club) {
  const next = getNextGame(state);
  if (!next) return '<section class="panel-card"><h3>Próximo adversário</h3><p>Sem jogo marcado até o fim do ano.</p></section>';
  const rival = getRival(state, next.info);
  return `
    <section class="panel-card">
      <h3>Próximo adversário <span>${escapeHtml(next.info.compLabel)}</span></h3>
      ${renderDuel(state, club, rival)}
      <p>${describeHabit(rival)} Costuma começar em ${renderTacticName(RIVAL_STYLES[getClubNature(rival).style].start)}, e muda conforme o jogo.</p>
    </section>`;
}

function renderOrdersGuide() {
  const list = ids => ids.map(id => TACTICS_CONFIG[id].shortName).join(', ');
  const rows = ORDER_IDS.map(id => {
    const { name, icon, hotkey, summary, good, risky } = ORDERS[id];
    return `
      <li>
        <strong>${renderIcon(icon, { size: 18 })} ${name} <small>tecla ${hotkey}</small></strong>
        <p>${summary}</p>
        <p class="order-fit"><span class="is-good">Rival em ${list(good)}</span> <span class="is-risky">Cuidado com ${list(risky)}</span></p>
      </li>`;
  }).join('');
  return `
    <section class="panel-card">
      <h3>Ordens do banco</h3>
      <ul class="orders-guide">${rows}</ul>
      <p>Uma em cada tempo, por ${ORDER_MINUTES} minutos, por cima da postura. A etiqueta ao lado do nome do rival mostra a postura dele.</p>
    </section>`;
}

export function renderTacticsHtml(state) {
  const club = getClubById(state, state.followedClubId);
  if (!club) return '<p>Escolha um clube para ver o painel tático.</p>';
  return `<div class="tactics-board">${renderPostures(club)}${renderReading(state, club)}${renderNextRival(state, club)}${renderOrdersGuide()}</div>`;
}
