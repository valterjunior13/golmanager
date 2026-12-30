/* ==========================================================================
   VISOR PIXEL-ART: PESSOAS DE MEIO CORPO (refeito na Sprint 18.6)
   Narradores, repórter, jogador e torcedores. Corpo, cabeça e braço da frente são desenhos separados da folha
   img/visor/pessoas.*, todos com a mesma origem: a base do pescoço.
   ========================================================================== */

import { getColorRamp, peopleBook, ramp, SKINS } from './visor-sprites.js';

/** Expressões da folha, na ordem de pessoas.mjs. */
const FACE = { shut: 0, half: 1, open: 2, loud: 3, smile: 4, asleep: 5 };
/** Boca de quem fala: abre e fecha sem ritmo fixo. */
const TALK = ['half', 'open', 'half', 'shut', 'open', 'open', 'half', 'shut', 'half', 'open', 'shut', 'half', 'open', 'half', 'shut', 'shut'];
const SHOUT = ['loud', 'loud', 'open', 'loud', 'half', 'loud', 'loud', 'open', 'shut'];

const WHITE = ramp('#7d88a8', '#aab4cc', '#d5dcea', '#f1f5fb', '#ffffff');
const DARK = ramp('#05060e', '#0d0f1c', '#181b2e', '#2c3150', '#4a5178');
const METAL = ramp('#2b3350', '#4d587c', '#7f8bb0', '#b3bdd8', '#e6ecfa');
const MOUTH = ramp('#4a1018', '#7a1f28', '#a8393f', '#cc5a5a', '#e88a84');
const WOOD = ramp('#5c3a14', '#8a5c24', '#b98742', '#dcb26a', '#f6dba0');
const HAIR = {
  gray: ramp('#4a556e', '#6d7a96', '#94a1bc', '#bcc7dc', '#e8eef8'),
  black: ramp('#0c090e', '#19131a', '#2a2129', '#42363f', '#625560'),
  brown: ramp('#241008', '#40200f', '#633418', '#8a4c25', '#b57340'),
  white: ramp('#6b7488', '#949db2', '#bfc7d8', '#e2e7f1', '#ffffff')
};
const TAN = ramp('#5e2f22', '#9a573b', '#cf885c', '#edb184', '#ffdcb4');

const dress = (skin, hair, colors) => ({
  skin, hair, dark: DARK, white: WHITE, mouth: MOUTH, metal: METAL, wood: WOOD,
  ...Object.fromEntries(Object.entries(colors).map(([part, hex]) => [part, getColorRamp(hex)]))
});
/** Cores de cada pessoa. Quem veste a camisa do clube recebe o uniforme na hora. */
const CAST = {
  narrator: dress(TAN, HAIR.gray, { main: '#2b3a5c', second: '#eef2f9', third: '#dc2626', gear: '#1d4ed8' }),
  pundit: dress(SKINS[0], HAIR.black, { main: '#56627a', second: '#dbeafe', third: '#1d4ed8', gear: '#1d4ed8' }),
  jose: dress(SKINS[0], HAIR.black, { main: '#7c3aed', second: '#5b21b6', gear: '#dc2626' }),
  announcer: dress(SKINS[2], HAIR.black, { main: '#f0ac1c', second: '#f8fafc', gear: '#92400e' }),
  reporter: dress(TAN, HAIR.brown, { main: '#1e40af', second: '#f1f5fb', third: '#facc15', gear: '#1d4ed8' }),
  player: dress(SKINS[1], HAIR.black, {}),
  fan: dress(SKINS[0], HAIR.black, {}),
  veteran: dress(TAN, HAIR.white, { gear: '#b91c1c' }),
  neighbor: dress(SKINS[2], HAIR.brown, {})
};

const outfits = new Map();
/** Roupa pronta para o pintor: as cores da pessoa e, se houver, a camisa do clube. */
function getOutfit(id, team, cap) {
  const key = `${id}|${team ? JSON.stringify(team.kit) : ''}|${cap ?? ''}`;
  if (!outfits.has(key)) {
    if (outfits.size > 20) outfits.clear();
    const parts = cap ? { ...CAST[id], gear: getColorRamp(cap) } : CAST[id];
    outfits.set(key, { sprite: { ...team, key, parts }, look: 0, isKeeper: false });
  }
  return outfits.get(key);
}

function drawPart(ctx, name, frame, x, y, outfit) {
  const sheet = peopleBook.getSheet();
  if (!sheet) return;
  const { len } = sheet.anims[name];
  const index = peopleBook.getFrameIndex(name, (Math.max(0, Math.min(len - 1, frame)) + 0.5) / len, 0);
  peopleBook.drawBody(ctx, index, Math.round(x), Math.round(y), outfit);
}

/** Expressão do momento. `mood`: 'calm', 'happy' ou 'loud'. */
function getFace(tick, seed, { mood = 'calm', isTalking = false, isAsleep = false }) {
  if (isAsleep) return FACE.asleep;
  if (isTalking) {
    const list = mood === 'loud' ? SHOUT : TALK;
    return FACE[list[Math.floor(tick / 2.7 + seed) % list.length]];
  }
  if ((tick + seed * 37) % 104 < 4) return FACE.asleep;
  return mood === 'calm' ? FACE.shut : FACE.smile;
}

/** Corpo e cabeça. `turn` escolhe a direção (a ordem é a da folha); `team` veste a camisa do clube; `cap` muda o boné. */
export function drawPerson(ctx, id, x, y, tick, { turn = 0, team = null, cap, ...mood }) {
  const outfit = getOutfit(id, team, cap);
  const seed = id.length;
  drawPart(ctx, `${id}Body${turn}`, 0, x, y, outfit);
  // Quem fala mexe a cabeça; quem ouve só respira
  const nod = mood.isTalking ? Math.round(Math.sin(tick * 0.3 + seed) * 1.3) : Math.round(Math.sin(tick * 0.06 + seed) * 0.6);
  const sway = mood.isTalking ? Math.round(Math.sin(tick * 0.11 + seed) * 1.4) : 0;
  drawPart(ctx, `${id}Face${turn}`, getFace(tick, seed, mood), x + sway, y + nod, outfit);
}

/** Braço da frente. `progress` vai de 0 a 1 no movimento gravado. `person` é o dono, para as cores. */
export function drawArm(ctx, id, name, progress, x, y, team = null) {
  const sheet = peopleBook.getSheet();
  if (sheet) drawPart(ctx, name, Math.round(progress * (sheet.anims[name].len - 1)), x, y, getOutfit(id, team));
}
