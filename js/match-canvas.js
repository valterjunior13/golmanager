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
   A abertura do estádio está em visor-opening.js, e a festa do título, em visor-title.js.
   ========================================================================== */

import { BROADCAST_LEVELS, MODERN_TV_LEVEL, SUPER_LEVEL } from './broadcast.js';
import { getClubKits, getKeeperKit, pickKeeperColor } from './kits.js';
import { EVEN_FLOW } from './match-flow.js';
import { drawPreMatchScene } from './visor-booths.js';
import {
  buildSprite, camera, createCamera, DEFAULT_SPONSORS, isSquareView, LOGICAL_H, LOGICAL_W, moveCamera, PIXEL_SCALE, prepareCanvas,
  pxRect, pxText, resolveMatchKitColors, SQUARE_W, useCamera
} from './visor-draw.js';
import { drawPostScene, drawSaveScene, drawWideScene } from './visor-chances.js';
import { drawHalftimeScene } from './visor-halftime.js';
import { drawGoalScene } from './visor-goals.js';
import { drawOpening, OPENING_MS, prepareOpening } from './visor-opening.js';
import { createOpenPlay } from './visor-openplay.js';
import { drawPartyScene, PARTY_MS } from './visor-parties.js';
import {
  drawCardScene, drawIdleMatchScene, drawPenaltyShootoutScene, drawWhistleScene,
  mapEventToVisorScene, mapPlayToClip
} from './visor-plays.js';
import { createTitleStage, drawTitleStage } from './visor-title.js';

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
  // A imagem somada a ela mesma reforça a cor e deixa o branco branco
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'soft-light';
  ctx.globalAlpha = 0.6;
  ctx.drawImage(ctx.canvas, 0, 0);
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
    flow: EVEN_FLOW,
    pressure: 50,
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
      drawPreMatchScene(ctx, tick, kits, vignette.caption);
    } else if (vignette.scene === 'opening') {
      drawOpening(ctx, progress, tick, camera.width * PIXEL_SCALE, kits);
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
    if (activeVignette.scene === 'opening') {
      endOpening();
      return;
    }
    activeVignette = getParty(activeVignette, now);
    if (activeVignette) return;
    if (heldScenes?.length) startScene(heldScenes.shift(), now);
    else heldScenes = null;
  }

  /** A abertura acabou ou foi pulada: o relógio anda, e a partida é avisada uma vez só. */
  function endOpening() {
    if (activeVignette?.scene !== 'opening') return false;
    const { onEnd } = activeVignette;
    activeVignette = null;
    onEnd?.();
    return true;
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
    if (!matchState.paused || clip || penaltyMode || heldScenes || halftime || ['prematch', 'opening', 'whistle'].includes(activeVignette?.scene)) {
      tick += ticks;
    }
    renderFrame(ts, ticks);
    // Durante a cabine e a abertura, o que vem depois é pintado aos poucos
    if (activeVignette?.scene === 'prematch' && prepareOpening(kits)) return;
    if (['prematch', 'opening'].includes(activeVignette?.scene)) openPlay.prepare(kits, sponsors);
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
      if (matchState.speed !== 1 || matchState.completed) {
        heldScenes = null;
        endOpening();
      }
    },

    /** Pressão da casa lida do jogo corrido, ou undefined enquanto ele não começou. */
    getPressure: () => openPlay.getPlay()?.getPressure(matchState.flow),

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

    /** Abertura do estádio, só em 1x. `onEnd` avisa quando ela acaba ou é pulada. */
    playOpening(onEnd) {
      activeVignette = { scene: 'opening', priority: 60, startedAt: performance.now(), durationMs: OPENING_MS, onEnd };
      ensureRunning();
    },

    /** Pula a abertura. Devolve false se ela não estava no ar. */
    skipOpening: endOpening,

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
      const isOpening = activeVignette?.scene === 'opening';
      if ((heldScenes || isOpening) && !clip && now - activeVignette.startedAt > activeVignette.durationMs + 250) endScene(now);
      return Boolean(heldScenes) || activeVignette?.scene === 'opening';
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
   FESTA DO TÍTULO (TODAS AS COMPETIÇÕES): desenho em js/visor-title.js
   ========================================================================== */
export function createTitleCelebrationController(canvasEl, config = {}) {
  const canvas = canvasEl;
  const ctx = canvas ? prepareCanvas(canvas) : null;
  const club = config.club || { name: 'Campeão', abbr: 'CMP', crest: { c1: '#10b981', c2: '#facc15', c3: '#ffffff' } };
  const sprite = buildSprite(getClubKits(club).k1);
  const team = {
    ...sprite, keeper: buildSprite(getKeeperKit(pickKeeperColor(sprite.shirt))), abbr: (club.abbr || 'CMP').toUpperCase(), name: club.name || 'Campeão'
  };
  const stage = ctx && createTitleStage(team, { competition: config.competitionName || 'Campeonato Nacional', year: config.year || 2026 });

  let rafId = null;
  let nextTicks = createFrameClock();
  let tick = 0;
  let destroyed = false;

  function loop(ts) {
    if (destroyed) return;
    rafId = window.requestAnimationFrame(loop);
    const ticks = nextTicks(ts);
    if (ticks === 0) return;
    tick += ticks;
    ctx.imageSmoothingEnabled = false;
    drawTitleStage(ctx, stage, tick, config.titleKey || 'serieA');
  }

  return {
    start() {
      if (destroyed || !ctx || rafId !== null) return;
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
