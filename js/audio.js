/* ==========================================================================
   MOTOR DE ÁUDIO 16-BIT CHIPTUNE (WEB AUDIO API NATIVA)
   Sintetizador retrô leve, zero arquivos externos e seguro contra autoplay.
   Sprint 7: Efeitos de trave metálica, defesaça, cartões e cobrança de pênalti.
   Sprint 8 (v1.0): Efeitos de caixa/moeda, alerta de evento e audiência.
   ========================================================================== */

import { createCrowdSound } from './crowd-sound.js';
import { getPrefs } from './prefs.js';

let audioCtx = null;

function getAudioContext(createIfMissing = true) {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx && createIfMissing) {
    try {
      audioCtx = new Ctx();
    } catch (e) {
      return null;
    }
  }
  return audioCtx;
}

/**
 * Deve ser chamado no primeiro gesto do usuário (clique/tecla) para
 * liberar o AudioContext silenciosamente sem avisos no Console.
 */
export function unlockAudio() {
  const prefs = getPrefs();
  if (!prefs.soundEnabled) return;
  const ctx = getAudioContext(true);
  if (ctx && ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
}

/**
 * Toca uma nota sintetizada com envelope limpo (estilo SNES/16-bit).
 */
export function playTone(freq = 440, duration = 0.09, type = 'square', vol = 0.06, delaySec = 0) {
  const prefs = getPrefs();
  if (!prefs.soundEnabled) return;

  const ctx = getAudioContext(true);
  if (!ctx) return;

  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }

  try {
    const start = ctx.currentTime + Math.max(0, delaySec);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(vol, start + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0008, start + Math.max(0.025, duration));

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(start);
    osc.stop(start + Math.max(0.03, duration) + 0.01);
  } catch (e) {
    // Ignora bloqueios de áudio do navegador
  }
}

function playSequence(notes) {
  for (const n of notes) {
    playTone(n.f, n.d, n.t || 'square', n.v ?? 0.055, n.at || 0);
  }
}

/**
 * Clique curto de cursor/menu estilo 16-bit (respeita uiClicksEnabled).
 */
export function playClickSound() {
  const prefs = getPrefs();
  if (!prefs.soundEnabled || !prefs.uiClicksEnabled) return;
  playTone(660, 0.045, 'square', 0.032, 0);
  playTone(880, 0.04, 'triangle', 0.025, 0.03);
}

/**
 * Confirmação positiva retrô (ex.: iniciar carreira, confirmar ação).
 */
export function playConfirmSound() {
  const prefs = getPrefs();
  if (!prefs.soundEnabled || !prefs.uiClicksEnabled) return;
  playSequence([
    { f: 523.25, d: 0.06, t: 'square', v: 0.045, at: 0 },
    { f: 659.25, d: 0.06, t: 'square', v: 0.045, at: 0.055 },
    { f: 1046.5, d: 0.11, t: 'triangle', v: 0.06, at: 0.11 }
  ]);
}

/**
 * Som suave de voltar/cancelar (ex.: fechar modal).
 */
export function playCancelSound() {
  const prefs = getPrefs();
  if (!prefs.soundEnabled || !prefs.uiClicksEnabled) return;
  playSequence([
    { f: 440, d: 0.05, t: 'square', v: 0.035, at: 0 },
    { f: 329.63, d: 0.07, t: 'triangle', v: 0.04, at: 0.045 }
  ]);
}

/**
 * Beep tático de prancheta ao mudar postura no Ao Vivo.
 */
export function playTacticSound() {
  const prefs = getPrefs();
  if (!prefs.soundEnabled) return;
  playSequence([
    { f: 587.33, d: 0.05, t: 'square', v: 0.045, at: 0 },
    { f: 783.99, d: 0.08, t: 'square', v: 0.045, at: 0.05 }
  ]);
}

/**
 * Apito clássico de árbitro (início, intervalo ou fim de jogo).
 */
export function playWhistleSound() {
  const prefs = getPrefs();
  if (!prefs.soundEnabled) return;
  playSequence([
    { f: 1420, d: 0.11, t: 'triangle', v: 0.065, at: 0 },
    { f: 1520, d: 0.08, t: 'sine', v: 0.055, at: 0.09 },
    { f: 1480, d: 0.21, t: 'triangle', v: 0.07, at: 0.17 }
  ]);
}

/**
 * Gol: fanfarra 16-bit vibrante (próprio/neutro) ou acorde tenso grave (sofrido).
 */
export function playGoalSound(isUserGoal = true) {
  const prefs = getPrefs();
  if (!prefs.soundEnabled) return;

  if (isUserGoal) {
    playSequence([
      { f: 523.25, d: 0.09, t: 'square', v: 0.055, at: 0 },
      { f: 659.25, d: 0.09, t: 'square', v: 0.055, at: 0.08 },
      { f: 783.99, d: 0.11, t: 'square', v: 0.06, at: 0.16 },
      { f: 1046.5, d: 0.26, t: 'sawtooth', v: 0.065, at: 0.26 }
    ]);
  } else {
    playSequence([
      { f: 392.0, d: 0.11, t: 'sawtooth', v: 0.05, at: 0 },
      { f: 349.23, d: 0.11, t: 'sawtooth', v: 0.05, at: 0.11 },
      { f: 293.66, d: 0.24, t: 'triangle', v: 0.065, at: 0.22 }
    ]);
  }
}

/**
 * Bola na trave: impacto metálico vibrante estilo 16-bit.
 */
export function playPostSound() {
  const prefs = getPrefs();
  if (!prefs.soundEnabled) return;
  playSequence([
    { f: 1080, d: 0.07, t: 'square', v: 0.055, at: 0 },
    { f: 860, d: 0.12, t: 'triangle', v: 0.05, at: 0.04 },
    { f: 620, d: 0.15, t: 'sine', v: 0.035, at: 0.10 }
  ]);
}

/**
 * Defesaça do goleiro: estalo de luva + subida rápida.
 */
export function playSaveSound() {
  const prefs = getPrefs();
  if (!prefs.soundEnabled) return;
  playSequence([
    { f: 240, d: 0.045, t: 'triangle', v: 0.05, at: 0 },
    { f: 540, d: 0.06, t: 'square', v: 0.04, at: 0.04 },
    { f: 720, d: 0.08, t: 'triangle', v: 0.045, at: 0.09 }
  ]);
}

/**
 * Cartão amarelo (alerta curto) ou vermelho (sequência grave dramática).
 */
export function playCardSound(isRed = false) {
  const prefs = getPrefs();
  if (!prefs.soundEnabled) return;
  if (isRed) {
    playSequence([
      { f: 1460, d: 0.09, t: 'triangle', v: 0.055, at: 0 },
      { f: 330, d: 0.12, t: 'sawtooth', v: 0.055, at: 0.11 },
      { f: 246.94, d: 0.24, t: 'sawtooth', v: 0.06, at: 0.23 }
    ]);
  } else {
    playSequence([
      { f: 1400, d: 0.08, t: 'triangle', v: 0.05, at: 0 },
      { f: 493.88, d: 0.09, t: 'square', v: 0.045, at: 0.10 }
    ]);
  }
}

/**
 * Cobrança de pênalti: toque seco do chute ou desfecho de trave/defesa/fora.
 */
export function playPenaltyKickSound(phase = 'kick') {
  const prefs = getPrefs();
  if (!prefs.soundEnabled) return;
  if (phase === 'post') {
    playPostSound();
    return;
  }
  if (phase === 'save') {
    playSaveSound();
    return;
  }
  if (phase === 'miss') {
    playSequence([
      { f: 340, d: 0.09, t: 'triangle', v: 0.05, at: 0 },
      { f: 220, d: 0.18, t: 'triangle', v: 0.05, at: 0.09 }
    ]);
    return;
  }
  playSequence([
    { f: 190, d: 0.05, t: 'triangle', v: 0.06, at: 0 },
    { f: 320, d: 0.04, t: 'square', v: 0.035, at: 0.02 }
  ]);
}

/**
 * Vinheta 16-bit de abertura (só toca se o áudio já estiver liberado pelo navegador).
 */
export function playIntroJingle() {
  const prefs = getPrefs();
  if (!prefs.soundEnabled) return;
  const ctx = getAudioContext(false);
  if (!ctx || ctx.state !== 'running') return;

  playSequence([
    { f: 523.25, d: 0.08, t: 'square', v: 0.045, at: 0 },
    { f: 659.25, d: 0.08, t: 'square', v: 0.045, at: 0.09 },
    { f: 783.99, d: 0.08, t: 'square', v: 0.045, at: 0.18 },
    { f: 1046.5, d: 0.24, t: 'triangle', v: 0.06, at: 0.27 }
  ]);
}

/**
 * Fanfarra 16-bit de encerramento de temporada / campeão.
 */
export function playTitleFanfare() {
  const prefs = getPrefs();
  if (!prefs.soundEnabled) return;
  playSequence([
    { f: 523.25, d: 0.1, t: 'square', v: 0.055, at: 0 },
    { f: 523.25, d: 0.08, t: 'square', v: 0.055, at: 0.11 },
    { f: 523.25, d: 0.08, t: 'square', v: 0.055, at: 0.2 },
    { f: 659.25, d: 0.15, t: 'square', v: 0.06, at: 0.29 },
    { f: 783.99, d: 0.15, t: 'square', v: 0.06, at: 0.45 },
    { f: 1046.5, d: 0.34, t: 'triangle', v: 0.075, at: 0.61 }
  ]);
}

/* ==========================================================================
   SOM DA TORCIDA
   Uma partida por vez. `getMood` diz o momento dela (CROWD_MOODS, em js/crowd-sound.js) ou null, quando ela acabou ou
   saiu da tela. É conferido várias vezes por segundo: pausa, janela aberta e troca de tela calam a torcida sozinhas.
   ========================================================================== */
const CROWD_CHECK_MS = 150;
let crowdPlayer = null;

const isCrowdSoundOn = () => {
  const { soundEnabled, crowdSound } = getPrefs();
  return soundEnabled && crowdSound;
};

function checkCrowd() {
  const { sound, getMood } = crowdPlayer;
  const mood = isCrowdSoundOn() ? getMood() : 'silent';
  if (mood) sound.setMood(mood);
  else stopCrowdSound();
}

/** Liga a torcida da partida. Chamar de novo com a mesma sessão não muda nada. */
export function startCrowdSound(session, getMood) {
  if (crowdPlayer?.session === session) return;
  stopCrowdSound();
  if (!isCrowdSoundOn()) return;
  const ctx = getAudioContext(true);
  if (!ctx) return;
  crowdPlayer = { session, getMood, sound: createCrowdSound(ctx, session) };
  crowdPlayer.timerId = setInterval(checkCrowd, CROWD_CHECK_MS);
  checkCrowd();
}

export function stopCrowdSound() {
  if (!crowdPlayer) return;
  clearInterval(crowdPlayer.timerId);
  crowdPlayer.sound.stop();
  crowdPlayer = null;
}

/** Reação de uma torcida, como { kind, side }. Sem partida ligada ou com o som desligado, não toca. */
export function playCrowdReaction(reaction) {
  if (crowdPlayer && reaction && isCrowdSoundOn()) crowdPlayer.sound.react(reaction);
}
