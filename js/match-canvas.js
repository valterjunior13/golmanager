/* ==========================================================================
   VISOR RETRÔ EM CANVAS 2D PIXEL-ART (512x256 • ZERO GIFs / ZERO LIBS)
   Sprint 7 (v0.9): Pré-jogo por emissora, animação idle com Pressão/Momento
   e placas paródia, melhores momentos (gols, trave, defesas, cartões),
   disputa de pênaltis cobrança a cobrança e comemoração de títulos.
   Sprint 16.1 (v1.21.0): aqui ficam os controladores e as TVs. O desenho está em visor-draw.js,
   o jogo corrido, em visor-openplay.js (campo em visor-field.js e jogadores em visor-sprites.js), os lances,
   em visor-plays.js, visor-goals.js, visor-chances.js e visor-parties.js (comemorações),
   os letreiros, em visor-banners.js, as cabines, em visor-booths.js, o
   intervalo, em visor-halftime.js, e as pessoas de meio corpo, em visor-people.js.
   ========================================================================== */

import { BROADCAST_LEVELS, MODERN_TV_LEVEL, SUPER_LEVEL } from './broadcast.js';
import { getClubKits } from './kits.js';
import { drawPreMatchScene } from './visor-booths.js';
import {
  buildSprite, camera, cleanAscii, createCamera, DEFAULT_SPONSORS, drawCrowd, drawPlayer, getLum,
  getStaticStadium, isSquareView, LOGICAL_H, LOGICAL_W, moveCamera, PIXEL_SCALE, prepareCanvas,
  pxRect, pxText, resolveMatchKitColors, SQUARE_W, useCamera
} from './visor-draw.js';
import { drawPostScene, drawSaveScene, drawWideScene } from './visor-chances.js';
import { drawHalftimeScene } from './visor-halftime.js';
import { drawGoalScene } from './visor-goals.js';
import { createOpenPlay } from './visor-openplay.js';
import { drawPartyScene, PARTY_MS } from './visor-parties.js';
import {
  drawCardScene, drawIdleMatchScene, drawPenaltyShootoutScene, drawWhistleScene,
  mapEventToVisorScene, mapPlayToClip
} from './visor-plays.js';

// O ritmo das animações é medido em "ticks" de tempo (30 por segundo). A tela é
// desenhada em todos os quadros do monitor (60 em telas de 60 Hz) sem que a
// velocidade dependa disso; acima de 90 Hz, os quadros excedentes são pulados.
const TICK_MS = 1000 / 30;
const MIN_FRAME_MS = 1000 / 90;
const MAX_FRAME_GAP_MS = 100;

/**
 * Marca o compasso do visor: devolve quantos ticks se passaram desde o último
 * desenho, ou 0 quando ainda não é hora de desenhar (telas acima de 60 Hz).
 */
function createFrameClock() {
  let lastTs = null;
  return ts => {
    if (lastTs === null) {
      lastTs = ts;
      return 1;
    }
    const elapsed = ts - lastTs;
    if (elapsed < MIN_FRAME_MS - 0.5) return 0;
    lastTs = ts;
    return Math.min(elapsed, MAX_FRAME_GAP_MS) / TICK_MS;
  };
}

/* ==========================================================================
   NÍVEIS DE TRANSMISSÃO (js/broadcast.js)
   ========================================================================== */

const NOISE_FRAMES = 6;
let noiseFrames = null;

/** Chuvisco pronto: seis quadros de pontos claros e escuros, revezados a cada desenho. */
function getNoiseFrames() {
  noiseFrames ??= Array.from({ length: NOISE_FRAMES }, () => {
    const canvas = document.createElement('canvas');
    canvas.width = LOGICAL_W;
    canvas.height = LOGICAL_H;
    const noise = canvas.getContext('2d');
    const image = noise.createImageData(LOGICAL_W, LOGICAL_H);
    for (let i = 0; i < image.data.length; i += 4) {
      const tone = Math.random() < 0.5 ? 0 : 255;
      image.data[i] = image.data[i + 1] = image.data[i + 2] = tone;
      image.data[i + 3] = Math.random() < 0.3 ? 70 : 0;
    }
    noise.putImageData(image, 0, 0);
    return canvas;
  });
  return noiseFrames;
}

let tubeMask = null;

/** Linhas de cor do tubo, desenhadas uma vez só: refazê-las a cada quadro pesa em computador lento. */
function getTubeMask() {
  if (tubeMask) return tubeMask;
  tubeMask = document.createElement('canvas');
  tubeMask.width = SQUARE_W * PIXEL_SCALE;
  tubeMask.height = LOGICAL_H * PIXEL_SCALE;
  const ctx = tubeMask.getContext('2d');
  ['rgba(255, 60, 60, 0.28)', 'rgba(60, 255, 90, 0.28)', 'rgba(70, 90, 255, 0.28)'].forEach((color, i) => {
    ctx.fillStyle = color;
    for (let x = i; x < tubeMask.width; x += 3) ctx.fillRect(x, 0, 1, tubeMask.height);
  });
  return tubeMask;
}

/** Aparelho velho: sem cor, chuvisco com faixa que sobe, ou o tubo, com linhas e máscara de cor. */
function applyOldTv(ctx, tick, { isGray, hasNoise, hasTube }) {
  ctx.save();
  ctx.setTransform(PIXEL_SCALE, 0, 0, PIXEL_SCALE, 0, 0);
  if (isGray) {
    ctx.globalCompositeOperation = 'saturation';
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, camera.width, LOGICAL_H);
    ctx.globalCompositeOperation = 'source-over';
  }
  if (hasNoise) {
    ctx.drawImage(getNoiseFrames()[(tick >> 1) % NOISE_FRAMES], 0, 0, LOGICAL_W, LOGICAL_H);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.10)';
    ctx.fillRect(0, LOGICAL_H - ((tick * 0.9) % (LOGICAL_H + 30)), camera.width, 14);
  }
  ctx.fillStyle = `rgba(0, 0, 0, ${hasTube ? 0.3 : 0.16})`;
  for (let y = 0; y < LOGICAL_H; y += 2) ctx.fillRect(0, y, camera.width, hasTube ? 1 : 0.5);
  if (hasTube) {
    ctx.globalCompositeOperation = 'soft-light';
    ctx.drawImage(getTubeMask(), 0, 0, SQUARE_W, LOGICAL_H);
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.045)';
    ctx.fillRect(0, (tick * 1.4) % (LOGICAL_H + 40) - 40, camera.width, 40);
  }
  ctx.restore();
}

/** Super Transmissão: cores mais vivas e placar com tempo. */
function applySuperBroadcast(ctx, kits, { minute, hg, ag }, hasScorebug) {
  ctx.save();
  ctx.globalCompositeOperation = 'soft-light';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
  ctx.restore();
  if (!hasScorebug) return;
  pxRect(ctx, 5, 4, 104, 13, '#0b1220');
  pxRect(ctx, 5, 4, 3, 13, kits.home.shirt);
  pxRect(ctx, 80, 4, 3, 13, kits.away.shirt);
  pxText(ctx, kits.home.abbr, 21, 10.5, '#ffffff', 8, 'center', false);
  pxRect(ctx, 34, 5, 28, 11, '#f8fafc');
  pxText(ctx, `${hg}-${ag}`, 48, 10.5, '#0b1220', 9, 'center', false);
  pxText(ctx, kits.away.abbr, 71, 10.5, '#ffffff', 8, 'center', false);
  pxText(ctx, `${minute}'`, 96, 10.5, '#facc15', 8, 'center', false);
}

/** Selo do lance revisto: no canto da tela em qualquer TV; nos pênaltis, embaixo, longe do letreiro da cobrança. */
function drawClipTag(ctx, tick, isPenalty) {
  const right = camera.x + camera.width;
  const top = isPenalty ? 112 : 4;
  pxRect(ctx, right - 52, top, 48, 11, '#090f1d');
  pxRect(ctx, right - 51, top + 1, 46, 9, (tick >> 3) % 2 === 0 ? '#dc2626' : '#991b1b');
  pxText(ctx, 'REPLAY', right - 28, top + 6, '#ffffff', 7.5, 'center', false);
}

/* ==========================================================================
   CONTROLADOR PRINCIPAL DO VISOR DE PARTIDA
   ========================================================================== */
export function createMatchVisorController(canvasEl) {
  let canvas = canvasEl || null;
  let ctx = null;

  let rafId = null;
  let nextTicks = createFrameClock();
  let tick = 0;
  let destroyed = false;

  let kits = resolveMatchKitColors(null, null);
  let sponsors = DEFAULT_SPONSORS;
  let level = MODERN_TV_LEVEL;
  let channel = 'classico'; // emissora: define os letreiros dos lances
  const ownCamera = createCamera();
  const openPlay = createOpenPlay();
  let matchState = {
    minute: 0,
    hg: 0,
    ag: 0,
    momentum: 50,
    speed: 1,
    paused: false,
    isHalftime: false,
    completed: false
  };

  let activeVignette = null; // { scene, subtype, side, actor, min, priority, startedAt, durationMs, caption }
  let heldScenes = null; // cenas que faltam enquanto gol ou cartão param o relógio; null com ele andando
  let halftime = null; // { talk, side, startedAt }: ocupa o lugar do jogo corrido até o segundo tempo
  let clip = null; // lance revisto a pedido: { kick } ou vinheta, com startedAt, durationMs e onEnd
  let penaltyMode = false;
  let penaltyState = {
    activeKick: null,
    lastKick: null,
    phase: 'intro',
    startedAt: 0,
    durationMs: 2000,
    progress: 0,
    bannerTitle: 'DISPUTA DE PENALTIS!'
  };

  function setupCanvas(el) {
    canvas = el || null;
    if (!canvas) {
      ctx = null;
      return;
    }
    ctx = prepareCanvas(canvas, getViewWidth());
    ownCamera.x = (LOGICAL_W - getViewWidth()) / 2;
  }

  function getViewWidth() {
    return BROADCAST_LEVELS[level].isSquare ? SQUARE_W : LOGICAL_W;
  }

  function renderFrame(now, ticks) {
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    useCamera(ownCamera);
    camera.width = getViewWidth();
    if (isSquareView()) {
      const shot = clip || (penaltyMode ? 'penalties' : activeVignette || halftime);
      moveCamera(ctx, ticks);
      drawScene(now);
      // Cena nova é corte seco: a câmera já nasce no lugar certo
      if (shot !== camera.shot) {
        camera.shot = shot;
        moveCamera(ctx, Infinity);
        drawScene(now);
      }
      applyOldTv(ctx, tick, BROADCAST_LEVELS[level]);
      return;
    }
    if (activeVignette?.scene === 'prematch') {
      drawScene(now);
      return;
    }
    const isOpenPlay = !clip && !penaltyMode && !activeVignette && !halftime;
    drawScene(now);
    if (level === SUPER_LEVEL) applySuperBroadcast(ctx, kits, matchState, isOpenPlay);
  }

  /** Desenha a vinheta no ponto pedido, de 0 a 1. */
  function drawVignette(vignette, progress) {
    if (vignette.scene === 'prematch') {
      drawPreMatchScene(ctx, tick, kits, vignette.caption, sponsors);
    } else if (vignette.scene === 'goal') {
      drawGoalScene(ctx, progress, tick, kits, vignette, sponsors);
    } else if (vignette.scene === 'party') {
      drawPartyScene(ctx, progress, tick, kits, vignette, sponsors);
    } else if (vignette.scene === 'post') {
      drawPostScene(ctx, progress, tick, kits, vignette, sponsors);
    } else if (vignette.scene === 'save') {
      drawSaveScene(ctx, progress, tick, kits, vignette, sponsors);
    } else if (vignette.scene === 'wide') {
      drawWideScene(ctx, progress, tick, kits, vignette, sponsors);
    } else if (vignette.scene === 'card') {
      drawCardScene(ctx, progress, tick, kits, vignette, sponsors);
    } else if (vignette.scene === 'whistle') {
      drawWhistleScene(ctx, progress, tick, kits, matchState, sponsors);
    }
  }

  /** Comemoração depois do gol: só em 1x. Fora da partida (Painel Dev), cede a qualquer lance. */
  function getParty({ scene, party, side }, now) {
    if (scene !== 'goal' || !party || matchState.speed !== 1 || matchState.completed || (matchState.paused && !heldScenes)) return null;
    return { scene: 'party', take: party, side, priority: 20, startedAt: now, durationMs: PARTY_MS[party] };
  }

  function startScene(scene, now) {
    if (scene.scene === 'goal') canvas?.parentElement?.style.setProperty('--tv-glow', kits[scene.side].shirt);
    activeVignette = { ...scene, channel, startedAt: now };
    ensureRunning();
  }

  /** Fim de uma vinheta: comemoração, próxima cena da fila ou jogo corrido, com o relógio liberado. */
  function endScene(now) {
    activeVignette = getParty(activeVignette, now);
    if (activeVignette) return;
    if (heldScenes?.length) startScene(heldScenes.shift(), now);
    else heldScenes = null;
  }

  function triggerEvent(ev) {
    if (penaltyMode) return;
    const mapped = mapEventToVisorScene(ev);
    // Em 4x, o chute para fora fica só no lance a lance: o visor já mal dá conta do resto
    if (!mapped || (mapped.scene === 'wide' && matchState.speed >= 4)) return;

    const now = performance.now();
    const isBusy = activeVignette && now - activeVignette.startedAt < activeVignette.durationMs;
    if (isBusy && mapped.priority < activeVignette.priority) return;

    const speedFactor = matchState.speed >= 4 ? 0.55 : matchState.speed >= 2 ? 0.78 : 1;
    heldScenes = null;
    startScene({ ...mapped, durationMs: Math.max(950, Math.round(mapped.durationMs * speedFactor)) }, now);
  }

  function drawClip(now) {
    const progress = Math.max(0, Math.min(1, (now - clip.startedAt) / clip.durationMs));
    const { kick } = clip;
    if (kick) {
      const phase = progress >= 0.62 ? 'result' : 'kick';
      drawPenaltyShootoutScene(ctx, tick, kits, { activeKick: kick, lastKick: kick, phase, progress }, sponsors);
    } else {
      drawVignette(clip, progress);
    }
    drawClipTag(ctx, tick, Boolean(kick));
    if (progress >= 1) endClip(now);
  }

  /** Volta ao que estava na tela; a vinheta interrompida segue do ponto em que parou. */
  function endClip(now) {
    if (!clip) return;
    const { startedAt, onEnd } = clip;
    clip = null;
    const elapsed = Math.max(0, now - startedAt);
    if (activeVignette) activeVignette.startedAt += elapsed;
    if (halftime?.startedAt) halftime.startedAt += elapsed;
    penaltyState.startedAt += elapsed;
    onEnd?.();
  }

  function drawScene(now) {
    if (clip) {
      drawClip(now);
      return;
    }

    if (penaltyMode) {
      if (penaltyState.activeKick) {
        const elapsed = now - penaltyState.startedAt;
        penaltyState.progress = Math.max(0, Math.min(1, elapsed / Math.max(400, penaltyState.durationMs)));
        if (penaltyState.progress >= 0.62) {
          penaltyState.phase = 'result';
          penaltyState.lastKick = penaltyState.activeKick;
        }
      }
      drawPenaltyShootoutScene(ctx, tick, kits, penaltyState, sponsors);
      return;
    }

    if (activeVignette) {
      const elapsed = now - activeVignette.startedAt;
      const progress = Math.max(0, Math.min(1, elapsed / Math.max(400, activeVignette.durationMs)));

      drawVignette(activeVignette, progress);

      if (elapsed >= activeVignette.durationMs && activeVignette.scene !== 'whistle') {
        endScene(now);
      }
      return;
    }

    if (halftime) {
      halftime.startedAt ??= now;
      drawHalftimeScene(ctx, tick, kits, halftime, now - halftime.startedAt, matchState, sponsors);
      return;
    }

    drawIdleMatchScene(ctx, tick, kits, matchState, sponsors, openPlay);
  }

  function loop(ts) {
    if (destroyed) return;
    rafId = window.requestAnimationFrame(loop);
    const ticks = nextTicks(ts);
    if (ticks === 0) return;
    if (!matchState.paused || clip || penaltyMode || heldScenes || halftime || activeVignette?.scene === 'prematch' || activeVignette?.scene === 'whistle') {
      tick += ticks;
    }
    renderFrame(ts, ticks);
    if (activeVignette?.scene === 'prematch') openPlay.prepare(kits, sponsors);
  }

  function ensureRunning() {
    if (destroyed || rafId !== null || !canvas) return;
    nextTicks = createFrameClock();
    rafId = window.requestAnimationFrame(loop);
  }

  setupCanvas(canvasEl);

  return {
    attachCanvas(el) {
      setupCanvas(el);
      if (el) ensureRunning();
    },

    configure(cfg = {}) {
      // Em campo neutro, cada torcida fica com metade do estádio
      kits = { ...resolveMatchKitColors(cfg.homeClub, cfg.awayClub, cfg.kitChoice, cfg.keeperDraw), isNeutral: Boolean(cfg.isNeutral) };
      if (Array.isArray(cfg.sponsorBoards) && cfg.sponsorBoards.length > 0) {
        sponsors = cfg.sponsorBoards;
      }
      level = cfg.broadcastLevel ?? MODERN_TV_LEVEL;
      channel = cfg.channel ?? 'classico';
      setupCanvas(canvas);
      ensureRunning();
    },

    setMatchState(next = {}) {
      matchState = { ...matchState, ...next };
      if (next.isHalftime === false) halftime = null;
      // Acelerar ou encerrar a partida libera o relógio na hora
      if (matchState.speed !== 1 || matchState.completed) heldScenes = null;
    },

    /** Cena do intervalo. Um gol aos 45 ainda termina antes; ela sai com isHalftime false em setMatchState. */
    showHalftime(talk, side) {
      halftime = { talk, side, startedAt: null };
      ensureRunning();
    },

    playPreMatch(caption, durationMs = 2600) {
      penaltyMode = false;
      openPlay.restart();
      activeVignette = {
        scene: 'prematch',
        subtype: caption?.style || 'classico',
        priority: 45,
        startedAt: performance.now(),
        durationMs,
        caption
      };
      ensureRunning();
    },

    skipPreMatch() {
      if (activeVignette && activeVignette.scene === 'prematch') {
        activeVignette = null;
      }
    },

    triggerEvent,

    /** Lances de um mesmo minuto. Em 1x, se houver gol ou cartão, passam um depois do outro, sem corte. */
    playMinute(events) {
      const scenes = events.map(mapEventToVisorScene).filter(Boolean);
      if (penaltyMode || matchState.speed !== 1 || !scenes.some(({ stopsClock }) => stopsClock)) {
        events.forEach(triggerEvent);
        return;
      }
      heldScenes = scenes;
      startScene(heldScenes.shift(), performance.now());
    },

    /** O relógio da partida espera enquanto for verdade. */
    isHoldingClock() {
      const now = performance.now();
      // Com a página em segundo plano nada é desenhado: a cena vence pelo tempo
      if (heldScenes && !clip && now - activeVignette.startedAt > activeVignette.durationMs + 250) endScene(now);
      return Boolean(heldScenes);
    },

    skipHeldScenes() {
      if (!heldScenes) return;
      heldScenes = null;
      activeVignette = null;
    },

    /** Revê um lance por cima do que estiver na tela. `onEnd` avisa quando acaba ou é interrompido. */
    playClip(play, onEnd) {
      const scene = mapPlayToClip(play);
      if (!scene) return false;
      const now = performance.now();
      endClip(now);
      clip = { ...scene, channel, startedAt: now, onEnd };
      ensureRunning();
      return true;
    },

    stopClip() {
      endClip(performance.now());
    },

    startPenaltyShootout(bannerTitle = 'DISPUTA DE PENALTIS!') {
      penaltyMode = true;
      heldScenes = null;
      activeVignette = null;
      penaltyState = {
        activeKick: null,
        lastKick: null,
        phase: 'intro',
        startedAt: performance.now(),
        durationMs: 1200,
        progress: 0,
        bannerTitle
      };
      ensureRunning();
    },

    playPenaltyKick(kick, durationMs = 2100) {
      penaltyMode = true;
      heldScenes = null;
      activeVignette = null;
      penaltyState = {
        activeKick: kick,
        lastKick: penaltyState.lastKick,
        phase: 'kick',
        startedAt: performance.now(),
        durationMs,
        progress: 0,
        bannerTitle: ''
      };
      ensureRunning();
    },

    finishPenaltyShootout(winnerAbbr, ph, pa) {
      penaltyMode = true;
      penaltyState = {
        activeKick: null,
        lastKick: { scored: true },
        phase: 'result',
        startedAt: performance.now(),
        durationMs: 3000,
        progress: 1,
        winner: winnerAbbr?.toUpperCase() === kits.away.abbr ? 'away' : 'home',
        bannerTitle: `${winnerAbbr} VENCE (${ph}x${pa})!`
      };
      ensureRunning();
    },

    getKitSummary() {
      return kits;
    },

    destroy() {
      destroyed = true;
      openPlay.park();
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      canvas = null;
      ctx = null;
    }
  };
}

/* ==========================================================================
   PALCO PIXEL-ART DE COMEMORAÇÃO DE TÍTULO (TODAS AS COMPETIÇÕES)
   ========================================================================== */
function drawPixelTrophy(ctx, cx, bottomY, titleKey) {
  const paletteMap = {
    serieA:   { main: '#facc15', hi: '#fef08a', dark: '#ca8a04', base: '#78350f', crown: false },
    serieB:   { main: '#cbd5e1', hi: '#f8fafc', dark: '#64748b', base: '#334155', crown: false },
    serieC:   { main: '#d97706', hi: '#fdba74', dark: '#92400e', base: '#451a03', crown: false },
    serieD:   { main: '#94a3b8', hi: '#cbd5e1', dark: '#475569', base: '#1e293b', crown: false },
    cup:      { main: '#f59e0b', hi: '#fef08a', dark: '#b45309', base: '#1e293b', crown: false, cupStyle: true },
    supercup: { main: '#facc15', hi: '#ffffff', dark: '#b45309', base: '#451a03', crown: true }
  };
  const pal = paletteMap[titleKey] || paletteMap.serieA;

  // Pedestal
  pxRect(ctx, cx - 12, bottomY - 5, 24, 5, '#0f172a');
  pxRect(ctx, cx - 11, bottomY - 4, 22, 3, pal.base);
  pxRect(ctx, cx - 5, bottomY - 3, 10, 1, pal.main);

  // Haste
  pxRect(ctx, cx - 3, bottomY - 13, 6, 8, pal.dark);
  pxRect(ctx, cx - 2, bottomY - 13, 3, 8, pal.main);

  if (pal.crown) {
    // Supercopa imponente com coroa no topo
    pxRect(ctx, cx - 13, bottomY - 30, 26, 17, '#0f172a');
    pxRect(ctx, cx - 12, bottomY - 29, 24, 15, pal.main);
    pxRect(ctx, cx - 9, bottomY - 28, 5, 13, pal.hi);
    pxRect(ctx, cx - 16, bottomY - 27, 4, 10, pal.dark);
    pxRect(ctx, cx + 12, bottomY - 27, 4, 10, pal.dark);
    // Coroa
    pxRect(ctx, cx - 9, bottomY - 35, 18, 5, pal.main);
    pxRect(ctx, cx - 9, bottomY - 38, 3, 3, pal.hi);
    pxRect(ctx, cx - 1, bottomY - 39, 3, 4, pal.hi);
    pxRect(ctx, cx + 6, bottomY - 38, 3, 3, pal.hi);
  } else if (pal.cupStyle) {
    // Copa Nacional (cálice dourado esguio com alças altas)
    pxRect(ctx, cx - 10, bottomY - 31, 20, 18, '#0f172a');
    pxRect(ctx, cx - 9, bottomY - 30, 18, 16, pal.main);
    pxRect(ctx, cx - 6, bottomY - 29, 4, 14, pal.hi);
    pxRect(ctx, cx - 14, bottomY - 29, 4, 11, pal.main);
    pxRect(ctx, cx + 10, bottomY - 29, 4, 11, pal.main);
    pxRect(ctx, cx - 12, bottomY - 32, 24, 3, pal.hi);
  } else {
    // Taças das Séries A, B, C e D (mesma silhueta mudando metal)
    pxRect(ctx, cx - 11, bottomY - 29, 22, 16, '#0f172a');
    pxRect(ctx, cx - 10, bottomY - 28, 20, 14, pal.main);
    pxRect(ctx, cx - 7, bottomY - 27, 4, 12, pal.hi);
    pxRect(ctx, cx - 15, bottomY - 26, 4, 8, pal.dark);
    pxRect(ctx, cx + 11, bottomY - 26, 4, 8, pal.dark);
    pxRect(ctx, cx - 11, bottomY - 30, 22, 2, pal.hi);
  }
}

export function createTitleCelebrationController(canvasEl, config = {}) {
  const canvas = canvasEl;
  const ctx = canvas ? prepareCanvas(canvas) : null;

  const club = config.club || { name: 'Campeão', abbr: 'CMP', crest: { c1: '#10b981', c2: '#facc15', c3: '#ffffff' } };
  const kit = buildSprite(getClubKits(club).k1);
  const c1 = kit.shirt;
  const c2 = kit.trim;
  const c3 = kit.kit.c[2] || '#f8fafc';
  const titleKey = config.titleKey || 'serieA';
  const compLabel = cleanAscii(config.competitionName || 'CAMPEAO NACIONAL');
  const clubLabel = cleanAscii(club.name || 'CAMPEAO').slice(0, 22);
  const yearLabel = String(config.year || 2026);

  const confetti = Array.from({ length: 48 }, (_, i) => ({
    x: (i * 23) % LOGICAL_W,
    y: (i * 17) % LOGICAL_H,
    vy: 0.7 + (i % 4) * 0.35,
    vx: ((i % 3) - 1) * 0.3,
    col: [c1, c2, c3, '#facc15', '#ffffff'][i % 5]
  }));

  const fireworks = [
    { x: 46, y: 26, phase: 0, col: '#facc15' },
    { x: 210, y: 24, phase: 16, col: c1 },
    { x: 128, y: 18, phase: 32, col: '#38bdf8' },
    { x: 82, y: 30, phase: 48, col: c2 },
    { x: 176, y: 30, phase: 60, col: '#4ade80' }
  ];

  let rafId = null;
  let nextTicks = createFrameClock();
  let tick = 0;
  let destroyed = false;

  function draw(ticks) {
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;

    // Céu festivo de estádio
    pxRect(ctx, 0, 0, LOGICAL_W, 56, '#070d1f');
    pxRect(ctx, 0, 40, LOGICAL_W, 16, '#0f1c3d');

    // Fogos de artifício pixel-art
    for (const fw of fireworks) {
      const fTick = (tick + fw.phase) % 70;
      if (fTick < 30) {
        const radius = fTick * 0.85;
        for (let a = 0; a < 8; a++) {
          const ang = (a * Math.PI) / 4;
          const fx = fw.x + Math.cos(ang) * radius;
          const fy = fw.y + Math.sin(ang) * radius;
          pxRect(ctx, fx, fy, 2, 2, fTick % 4 < 2 ? fw.col : '#ffffff');
        }
      }
    }

    // Arquibancada vibrando
    pxRect(ctx, 0, 56, LOGICAL_W, 18, '#1e293b');
    drawCrowd(ctx, tick, kit, kit, true, 57.5);

    // Gramado
    const grassTop = 74;
    ctx.drawImage(getStaticStadium(), 0, grassTop * PIXEL_SCALE, LOGICAL_W * PIXEL_SCALE, (LOGICAL_H - grassTop) * PIXEL_SCALE, 0, grassTop, LOGICAL_W, LOGICAL_H - grassTop);

    // Palco / Pódio retrô central
    pxRect(ctx, 52, 82, 152, 20, '#090f1d');
    pxRect(ctx, 54, 84, 148, 16, c1);
    pxRect(ctx, 54, 84, 148, 3, '#facc15');
    pxRect(ctx, 54, 97, 148, 3, c2);
    pxText(ctx, `${cleanAscii(club.abbr)} • ${yearLabel}`, 128, 92, getLum(c1) > 165 ? '#0f172a' : '#ffffff', 8, 'center', getLum(c1) <= 165);

    // Jogadores comemorando em cima do palco
    const jumpA = (tick >> 2) % 2 === 0 ? -3 : 0;
    const jumpB = ((tick >> 2) + 1) % 2 === 0 ? -3 : 0;
    drawPlayer(ctx, 76, 84 + jumpA, kit, { armsUp: true, look: 0, facing: 1 });
    drawPlayer(ctx, 98, 84 + jumpB, kit, { armsUp: true, look: 1, facing: 1 });
    drawPlayer(ctx, 158, 84 + jumpB, kit, { armsUp: true, look: 2, facing: -1 });
    drawPlayer(ctx, 180, 84 + jumpA, kit, { armsUp: true, look: 3, facing: -1 });

    // Taça pixel-art oficial no centro do palco com brilho pulsando
    const trophyLift = (tick >> 3) % 2 === 0 ? -1 : 0;
    drawPixelTrophy(ctx, 128, 84 + trophyLift, titleKey);
    if ((tick >> 2) % 3 === 0) {
      pxRect(ctx, 114, 50, 2, 2, '#ffffff');
      pxRect(ctx, 142, 54, 2, 2, '#fef08a');
    }

    // Chuva contínua de confetes
    for (const cf of confetti) {
      cf.y += cf.vy * ticks;
      cf.x += (cf.vx + Math.sin(tick * 0.08 + cf.y * 0.1) * 0.25) * ticks;
      if (cf.y > LOGICAL_H) {
        cf.y = -2;
        cf.x = Math.random() * LOGICAL_W;
      }
      if (cf.x < 0) cf.x = LOGICAL_W - 1;
      if (cf.x >= LOGICAL_W) cf.x = 0;
      pxRect(ctx, cf.x, cf.y, 2, 2, cf.col);
    }

    // Faixa inferior CAMPEÃO
    pxRect(ctx, 0, 104, LOGICAL_W, 24, '#050a14');
    pxRect(ctx, 0, 104, LOGICAL_W, 2, '#facc15');
    pxText(ctx, `${compLabel} ${yearLabel}`, 128, 112, '#facc15', 7.5, 'center');
    pxText(ctx, clubLabel, 128, 121, '#ffffff', 8.5, 'center');
  }

  function loop(ts) {
    if (destroyed) return;
    rafId = window.requestAnimationFrame(loop);
    const ticks = nextTicks(ts);
    if (ticks === 0) return;
    tick += ticks;
    draw(ticks);
  }

  return {
    start() {
      if (destroyed || !canvas || rafId !== null) return;
      nextTicks = createFrameClock();
      rafId = window.requestAnimationFrame(loop);
    },
    destroy() {
      destroyed = true;
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    }
  };
}
