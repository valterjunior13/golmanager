/* ==========================================================================
   TROCA DE CLUBE NO SAVE ATUAL: QUAL CLUBE MUDA E COM QUE FORÇA
   Usada pela Oficina (Enviar Clube) e pela janela de importar clube do jogo.
   ========================================================================== */

import { escapeHtml } from './icons.js';

export const MIN_CLUB_STRENGTH = 44;
export const MAX_CLUB_STRENGTH = 92;

let currentStrength = null; // força, no save, do clube que vai ser trocado
let getReplacedClub = () => null;
let sentClub = null; // clube que vem da Oficina ou do arquivo
let currentSave = null;

const byId = id => document.getElementById(id);

const normalizeText = text => String(text || '').trim().toLocaleLowerCase('pt-BR');

/** Clube do save que corresponde ao enviado: mesmo nome ou, sem ele, mesma sigla. O do jogador tem prioridade. */
export function findMatchingClub(save, club) {
  const pick = key => {
    const same = save.clubs.filter(c => normalizeText(c[key]) === normalizeText(club[key]));
    return same.find(c => c.id === save.followedClubId) || same[0];
  };
  return pick('name') || pick('abbr') || null;
}

/** Opções de clubes de uma divisão. Sem selectedId, começa em "escolha o clube" se houver placeholder. */
function renderClubOptionsHtml(clubs, divIdx, { selectedId = null, followedClubId = null, hasPlaceholder = false } = {}) {
  const list = clubs
    .filter(c => c.div === Number(divIdx))
    .sort((a, b) => b.str - a.str || a.name.localeCompare(b.name, 'pt-BR'));
  const placeholder = hasPlaceholder && !list.some(c => c.id === selectedId) ? '<option value="">Escolha o clube</option>' : '';
  return placeholder + list.map(c =>
    `<option value="${c.id}" ${c.id === selectedId ? 'selected' : ''}>${escapeHtml(c.name)} (${escapeHtml(c.abbr)} • Força ${Math.round(c.str)})${c.id === followedClubId ? ' — seu clube' : ''}</option>`
  ).join('');
}

/** Lista de clubes do save, já no clube correspondente ao enviado quando ele está na divisão. */
export function renderSaveClubOptionsHtml(save, club, divIdx) {
  return renderClubOptionsHtml(save.clubs, divIdx, {
    selectedId: findMatchingClub(save, club)?.id ?? null,
    followedClubId: save.followedClubId,
    hasPlaceholder: true
  });
}

/** Lista dos 80 clubes padrão para um novo universo, já no correspondente ao enviado. */
export function renderNewUniverseOptionsHtml(initialClubs, club, divIdx) {
  return renderClubOptionsHtml(initialClubs, divIdx, { selectedId: findMatchingClub({ clubs: initialClubs }, club)?.id ?? null });
}

/** Clube do save marcado em uma lista, ou null se ainda não houve escolha. */
export function readSelectedClub(save, selectId) {
  const value = byId(selectId)?.value;
  return value ? save?.clubs.find(c => c.id === Number(value)) || null : null;
}

function renderReplaceNotice(target) {
  if (!target) return { text: 'Escolha acima o clube do save que vai mudar.', isWarning: false };
  if (normalizeText(target.name) === normalizeText(sentClub.name)) {
    const isFollowed = target.id === currentSave.followedClubId;
    return { text: `Vai mudar: ${target.name} (${target.abbr})${isFollowed ? ', o seu clube' : ''}.`, isWarning: false };
  }
  const twin = currentSave.clubs.find(c => normalizeText(c.name) === normalizeText(sentClub.name));
  const hint = twin ? ` ${twin.name} já está neste save: para mudar a força dele, escolha-o na lista.` : '';
  return { text: `Atenção: ${target.name} deixa de existir neste save e vira ${sentClub.name}.${hint}`, isWarning: true };
}

export function renderStrengthChoiceHtml() {
  return `
    <p class="replace-notice" id="replaceNotice" role="status"></p>
    <fieldset class="strength-choice" id="strengthChoice">
      <legend>Força do clube</legend>
      <label><input type="radio" name="strengthMode" value="keep" checked /> <span>Manter a força atual do save: <strong id="strengthKeepValue"></strong></span></label>
      <label><input type="radio" name="strengthMode" value="change" id="strengthModeChange" /> <span>Mudar a força</span></label>
      <div class="strength-choice-range">
        <input type="range" id="strengthRange" min="${MIN_CLUB_STRENGTH}" max="${MAX_CLUB_STRENGTH}" step="1" aria-label="Nova força do clube" />
        <strong id="strengthPreview"></strong>
      </div>
      <p>O estilo de jogo vai junto: se for diferente do atual, os atributos recomeçam na característica nova. Vale a partir do próximo jogo. Nas viradas de temporada, a força volta a evoluir normalmente.</p>
    </fieldset>`;
}

/** Atualiza os números; chamar sempre que o clube a ser trocado mudar. */
export function refreshStrengthChoice() {
  const range = byId('strengthRange');
  if (!range) return;
  const club = getReplacedClub();
  currentStrength = club ? Math.round(club.str) : null;
  const isChanging = byId('strengthModeChange').checked;
  range.disabled = !isChanging;
  byId('strengthKeepValue').textContent = currentStrength ?? '—';
  const notice = renderReplaceNotice(club);
  byId('replaceNotice').textContent = notice.text;
  byId('replaceNotice').classList.toggle('is-warning', notice.isWarning);
  byId('strengthPreview').textContent = isChanging ? `${currentStrength ?? '—'} → ${range.value}` : '';
}

/**
 * Liga os controles já presentes na página.
 * @param {() => object|null} getClub devolve o clube do save que vai ser trocado
 * @param {object} club clube enviado; a força dele é o valor inicial da nova força
 * @param {object} save save que vai receber o clube
 */
export function initStrengthChoice(getClub, club, save) {
  const box = byId('strengthChoice');
  if (!box) return;
  getReplacedClub = getClub;
  sentClub = club;
  currentSave = save;
  byId('strengthRange').value = String(Math.round(club.str));
  box.addEventListener('input', refreshStrengthChoice);
  refreshStrengthChoice();
}

/** Nova força escolhida, ou null para manter a do save. */
export function readStrengthChoice() {
  return byId('strengthModeChange')?.checked ? Number(byId('strengthRange').value) : null;
}
