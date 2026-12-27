/* ==========================================================================
   ESCOLHA DE FORÇA AO TROCAR UM CLUBE NO SAVE ATUAL
   Usada pela Oficina (Enviar Clube) e pela janela de importar clube do jogo.
   ========================================================================== */

export const MIN_CLUB_STRENGTH = 44;
export const MAX_CLUB_STRENGTH = 92;

let currentStrength = null; // força, no save, do clube que vai ser trocado
let getReplacedClub = () => null;

const byId = id => document.getElementById(id);

export function renderStrengthChoiceHtml() {
  return `
    <fieldset class="strength-choice" id="strengthChoice">
      <legend>Força do clube</legend>
      <label><input type="radio" name="strengthMode" value="keep" checked /> <span>Manter a força atual do save: <strong id="strengthKeepValue"></strong></span></label>
      <label><input type="radio" name="strengthMode" value="change" id="strengthModeChange" /> <span>Mudar a força</span></label>
      <div class="strength-choice-range">
        <input type="range" id="strengthRange" min="${MIN_CLUB_STRENGTH}" max="${MAX_CLUB_STRENGTH}" step="1" aria-label="Nova força do clube" />
        <strong id="strengthPreview"></strong>
      </div>
      <p>Vale a partir do próximo jogo. Nas viradas de temporada, a força volta a evoluir normalmente.</p>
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
  byId('strengthPreview').textContent = isChanging ? `${currentStrength ?? '—'} → ${range.value}` : '';
}

/**
 * Liga os controles já presentes na página.
 * @param {() => object|null} getClub devolve o clube do save que vai ser trocado
 * @param {number} suggestedStrength valor inicial da nova força (a do clube enviado)
 */
export function initStrengthChoice(getClub, suggestedStrength) {
  const box = byId('strengthChoice');
  if (!box) return;
  getReplacedClub = getClub;
  byId('strengthRange').value = String(Math.round(suggestedStrength));
  box.addEventListener('input', refreshStrengthChoice);
  refreshStrengthChoice();
}

/** Nova força escolhida, ou null para manter a do save. */
export function readStrengthChoice() {
  return byId('strengthModeChange')?.checked ? Number(byId('strengthRange').value) : null;
}
