/* ==========================================================================
   VISOR RETRÔ EM CANVAS 2D PIXEL-ART (512x256 • ZERO GIFs / ZERO LIBS)
   Sprint 7 (v0.9): Pré-jogo por emissora, animação idle com Pressão/Momento
   e placas paródia, melhores momentos (gols, trave, defesas, cartões),
   disputa de pênaltis cobrança a cobrança e comemoração de títulos.
   Sprint 16.1 (v1.21.0): aqui ficam os controladores e as TVs. O desenho está em visor-draw.js,
   a partida, em visor-match.js (campo em visor-field.js e jogadores em visor-sprites.js), a disputa de pênaltis,
   em visor-shootout.js, os letreiros, em visor-banners.js, as cabines, em visor-booths.js, o
   intervalo, em visor-halftime.js, e as pessoas de meio corpo, em visor-people.js.
   A abertura do estádio está em visor-opening.js, e a festa do título, em visor-title.js.
   Sprint 21: a Super Transmissão desenha em 1024 x 512, com placar, replay e números próprios (visor-super.js).
   ========================================================================== */

import { BROADCAST_LEVELS, MODERN_TV_LEVEL, SUPER_LEVEL } from './broadcast.js';
import { getClubKits, getKeeperKit, pickKeeperColor } from './kits.js';
import { TICKS_PER_SECOND } from './match-sim.js';
import { drawPreMatchScene } from './visor-booths.js';
import {
  buildSprite, camera, createCamera, DEFAULT_SPONSORS, FIELD_ZOOM, fitCanvas, getViewSize, isFineView, isSquareView, LOGICAL_H, LOGICAL_W, moveCamera, PIXEL_SCALE, prepareCanvas,
  pxRect, pxText, resolveMatchKitColors, SQUARE_W, SUPER_DENSITY, useCamera
} from './visor-draw.js';
import { drawHalftimeScene, HALFTIME_MS } from './visor-halftime.js';
import { createMatchPreparer, createReel, drawMatch, getLiveReel } from './visor-match.js';
import { drawOpening, OPENING_MS, prepareOpening } from './visor-opening.js';
import { drawPenaltyShootoutScene, PENALTY_CLIP_MS } from './visor-shootout.js';
import { drawReplayFrame, drawReplayWipe, drawStatsCard, drawSuperScore, prepareSuper } from './visor-super.js';
import { createTitleStage, drawTitleStage } from './visor-title.js';

// O ritmo das animações é medido em "ticks" de tempo (30 por segundo). A tela é
// desenhada em todos os quadros do monitor (60 em telas de 60 Hz) sem que a
// velocidade dependa disso; acima de 90 Hz, os quadros excedentes são pulados.
const TICK_MS = 1000 / TICKS_PER_SECOND;
const toTicks = ms => ms / TICK_MS;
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

const tubeMasks = new Map();

/** Linhas de cor do tubo, desenhadas uma vez só por tamanho de tela: refazê-las a cada quadro pesa em computador lento. */
function getTubeMask({ width, height }) {
  if (tubeMasks.has(width)) return tubeMasks.get(width);
  const tubeMask = document.createElement('canvas');
  tubeMasks.set(width, tubeMask);
  Object.assign(tubeMask, { width, height });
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
  const unit = PIXEL_SCALE * camera.zoom;
  const size = getViewSize();
  ctx.setTransform(unit, 0, 0, unit, 0, 0);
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
  // Linhas e máscara caem nos pixels do canvas, qualquer que seja o tamanho dele
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  for (let y = 0; y < size.height; y += 4) ctx.fillRect(0, y, size.width, hasTube ? 2 : 1);
  if (hasTube) {
    ctx.globalCompositeOperation = 'soft-light';
    ctx.drawImage(getTubeMask(size), 0, 0);
    ctx.setTransform(unit, 0, 0, unit, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.045)';
    ctx.fillRect(0, (tick * 1.4) % (LOGICAL_H + 40) - 40, camera.width, 40);
  }
  ctx.restore();
}

/* ==========================================================================
   SUPER TRANSMISSÃO
   ========================================================================== */
/** Computador lento: a Super volta à imagem de 512 x 256 até a página ser recarregada. */
let isSuperTooHeavy = false;
/** Quadros medidos e o intervalo, em ms, que mais da metade deles precisa passar para isso acontecer. */
const PACE_SAMPLE = 240;
const SLOW_GAP_MS = 40;
const PAUSE_GAP_MS = 400;

const getDensity = level => (level === SUPER_LEVEL && !isSuperTooHeavy ? SUPER_DENSITY : 1);

/** Vigia o ritmo da imagem. Devolve true quando ela está pesada demais. */
function createPaceWatch() {
  let last = null;
  let gaps = [];
  return ts => {
    const gap = last === null ? 0 : ts - last;
    last = ts;
    // Página que esteve em segundo plano não conta
    if (!gap || gap > PAUSE_GAP_MS) return false;
    gaps.push(gap);
    if (gaps.length < PACE_SAMPLE) return false;
    const slow = gaps.filter(value => value > SLOW_GAP_MS).length;
    gaps = [];
    return slow > PACE_SAMPLE / 2;
  };
}

/** Na imagem de 512 x 256, as cores mais vivas vêm de somar a imagem a ela mesma. Na de 1024, já estão nos desenhos. */
function boostColors(ctx) {
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'soft-light';
  ctx.globalAlpha = 0.6;
  ctx.drawImage(ctx.canvas, 0, 0);
  ctx.restore();
}

/** Replay automático do gol: um pouco mais lento que o jogo, com a vinheta na entrada e na saída. */
const REPLAY_SPEED = 0.7;
const WIPE_MS = 1100;
/** Números da partida: tempo de tela no intervalo e, no fim, a partir de quando e até quando, em ms. */
const STATS_MS = 6000;
const FINAL_STATS_MS = { from: 3600, to: 15600 };
const NO_STATS = Object.fromEntries(['possession', 'shots', 'saves', 'cards'].map(name => [name, { home: 0, away: 0 }]));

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
  const isTooSlow = createPaceWatch();
  const prepareMatch = createMatchPreparer();
  let field = null; // partida em campo (js/match-field.js)
  let onTicks = null; // quem faz o campo andar: recebe os ticks que se passaram
  let matchState = { minute: 0, hg: 0, ag: 0, speed: 1, paused: false, isHalftime: false, completed: false };

  let activeVignette = null; // cabine ou abertura: { scene, startedAt, durationMs, caption, onEnd }
  let halftime = null; // { talk, side, startedAt }: ocupa o lugar do campo até o segundo tempo
  // Lance revisto: { kick } ou { play, frames, reel }, com startedAt, durationMs e onEnd. `isAuto`: replay do gol da Super
  let clip = null;
  let finalAt = null; // apito final na tela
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
    ownCamera.density = getDensity(level);
    useCamera(ownCamera);
    ctx = prepareCanvas(canvas, getViewWidth(), ownCamera.density);
    ownCamera.x = (LOGICAL_W - getViewWidth()) / 2;
  }

  function getViewWidth() {
    return BROADCAST_LEVELS[level].isSquare ? SQUARE_W : LOGICAL_W;
  }

  /** O campo está na tela, ao vivo, no replay ou por trás dos números? Ele é visto de um pouco mais longe. */
  function isShowingField(now) {
    if (clip && !clip.isAuto) return Boolean(clip.frames);
    if (penaltyMode || activeVignette) return false;
    return !halftime || (Boolean(field) && isHalftimeStats(now - (halftime.startedAt ?? now)));
  }

  function renderFrame(now, ticks) {
    if (!ctx) return;
    useCamera(ownCamera);
    camera.width = getViewWidth();
    fitCanvas(ctx, isShowingField(now) ? FIELD_ZOOM : 1);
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
    drawScene(now);
    if (level !== SUPER_LEVEL || (!clip && activeVignette?.scene === 'prematch')) return;
    if (!isFineView()) boostColors(ctx);
    drawSuperScreen(now);
  }

  /** O que só a Super Transmissão mostra: placar, replay e números. */
  function drawSuperScreen(now) {
    if (clip) {
      drawReplayScreen(now);
      return;
    }
    if (!isFieldOnAir() || !field) return;
    if (isShowingFinalStats(now)) drawStatsCard(ctx, kits, 'FIM DE JOGO', matchState, field.getStats(), toTicks(now - finalAt - FINAL_STATS_MS.from));
    // O placar cede a vez ao letreiro do lance
    else if (!field.getMoment().to.note?.rank) drawSuperScore(ctx, kits, matchState);
  }

  /** Depois do apito final, os números entram no lugar do letreiro e saem sozinhos. */
  function isShowingFinalStats(now) {
    if (level !== SUPER_LEVEL || field?.getMoment().to.note?.name !== 'fulltime') return false;
    // Pelo relógio: em 4x o campo anda mais depressa, e a leitura não
    finalAt ??= now;
    return now - finalAt >= FINAL_STATS_MS.from && now - finalAt < FINAL_STATS_MS.to;
  }

  function drawReplayScreen(now) {
    const { kick, play, isAuto, startedAt, durationMs } = clip;
    const elapsed = now - startedAt;
    if (kick) {
      drawReplayFrame(ctx, tick, null, kits);
      return;
    }
    if (!isAuto || isClipOnAir(elapsed)) {
      drawSuperScore(ctx, kits, matchState, true);
      drawReplayFrame(ctx, tick, play, kits);
    }
    if (!isAuto) return;
    // A segunda vinheta leva de volta ao campo
    const progress = elapsed < WIPE_MS ? elapsed / WIPE_MS : (elapsed - durationMs + WIPE_MS) / WIPE_MS;
    if (progress > 0 && progress < 1) drawReplayWipe(ctx, progress, kits[play.side]);
  }

  /** No replay automático, o lance aparece entre as metades das duas vinhetas; fora delas, o campo parado. */
  const isClipOnAir = elapsed => elapsed >= WIPE_MS / 2 && elapsed < clip.durationMs - WIPE_MS / 2;

  const isFieldOnAir = () => !clip && !penaltyMode && !activeVignette && !halftime;

  function drawVignette(progress) {
    if (activeVignette.scene === 'prematch') drawPreMatchScene(ctx, tick, kits, activeVignette.caption);
    else drawOpening(ctx, progress, tick, camera.width * PIXEL_SCALE, kits);
  }

  /** A abertura acabou ou foi pulada: o relógio anda, e a partida é avisada uma vez só. */
  function endOpening() {
    if (activeVignette?.scene !== 'opening') return false;
    const { onEnd } = activeVignette;
    activeVignette = null;
    onEnd?.();
    return true;
  }

  function drawField(reel, moment, isLive, hasNotes) {
    drawMatch(ctx, reel, moment, { tick, kits, sponsors, channel, hasSponsorTag: isLive && !clip && !field.isOver(), hasNotes });
  }

  /** Trecho guardado do campo, no ponto pedido, de 0 a 1. */
  function drawFieldClip({ frames, reel }, progress) {
    const at = progress * (frames.length - 1);
    const n = Math.min(frames.length - 2, Math.floor(at));
    // Na Super, o replay tem cartela própria no lugar dos letreiros
    drawField(reel, { from: frames[n], to: frames[n + 1], blend: at - n }, false, level !== SUPER_LEVEL);
  }

  function drawClip(now) {
    const { kick, isAuto, startedAt, durationMs } = clip;
    const elapsed = now - startedAt;
    if (isAuto) {
      if (isClipOnAir(elapsed)) drawFieldClip(clip, (elapsed - WIPE_MS / 2) / (durationMs - WIPE_MS));
      else drawLiveScene(now);
      if (elapsed >= durationMs) endClip(now);
      return;
    }
    const progress = Math.max(0, Math.min(1, elapsed / durationMs));
    if (kick) {
      const phase = progress >= 0.62 ? 'result' : 'kick';
      drawPenaltyShootoutScene(ctx, tick, kits, { activeKick: kick, lastKick: kick, phase, progress }, sponsors);
    } else {
      drawFieldClip(clip, progress);
    }
    if (level !== SUPER_LEVEL) drawClipTag(ctx, tick, Boolean(kick));
    if (progress >= 1) endClip(now);
  }

  /** Volta ao que estava na tela; a cena interrompida segue do ponto em que parou. */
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
    drawLiveScene(now);
  }

  function drawLiveScene(now) {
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

      drawVignette(progress);
      if (progress >= 1 && activeVignette) endVignette();
      return;
    }

    if (halftime) {
      halftime.startedAt ??= now;
      drawHalftime(now - halftime.startedAt);
      return;
    }

    if (!field) return;
    const moment = field.getMoment();
    drawField(getLiveReel(field), moment, true, !isShowingFinalStats(now));
    lightUpTv(moment.to.note);
  }

  /** Na Super, os números abrem cada volta da conversa do intervalo. */
  const getStatsMs = () => (level === SUPER_LEVEL ? STATS_MS : 0);
  const isHalftimeStats = elapsed => elapsed % (getStatsMs() + HALFTIME_MS) < getStatsMs();

  /** Intervalo. Na Super, os números da partida se revezam com a conversa da emissora. */
  function drawHalftime(elapsed) {
    const statsMs = getStatsMs();
    const at = statsMs ? elapsed % (statsMs + HALFTIME_MS) : elapsed;
    if (!isHalftimeStats(elapsed)) {
      drawHalftimeScene(ctx, tick, kits, halftime, at - statsMs, matchState, sponsors);
      return;
    }
    if (field) drawMatch(ctx, getLiveReel(field), field.getMoment(), { tick, kits, sponsors, channel, hasNotes: false });
    else pxRect(ctx, 0, 0, LOGICAL_W, LOGICAL_H, '#050a14');
    drawStatsCard(ctx, kits, 'INTERVALO', matchState, field?.getStats() ?? NO_STATS, toTicks(at));
  }

  /** No gol, a moldura da TV brilha na cor de quem marcou. */
  function lightUpTv(note) {
    if (note?.name === 'goal') canvas?.parentElement?.style.setProperty('--tv-glow', kits[note.side].shirt);
  }

  function endVignette() {
    if (!endOpening()) activeVignette = null;
  }

  function loop(ts) {
    if (destroyed) return;
    rafId = window.requestAnimationFrame(loop);
    const ticks = nextTicks(ts);
    if (ticks === 0) return;
    if (!matchState.paused || clip || penaltyMode || halftime || activeVignette) tick += ticks;
    if (field && !matchState.paused && isFieldOnAir()) {
      onTicks?.(ticks);
      if (destroyed) return; // o fim da partida refaz a tela, com um visor novo
    }
    renderFrame(ts, ticks);
    if (isFineView() && isFieldOnAir() && isTooSlow(ts)) {
      isSuperTooHeavy = true;
      setupCanvas(canvas);
    }
    // Durante a cabine e a abertura, o que vem depois é pintado aos poucos
    if (!activeVignette || (activeVignette.scene === 'prematch' && prepareOpening(kits))) return;
    prepareMatch(kits, sponsors);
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
      // Em campo neutro, cada torcida fica com metade do estádio. `crowd` é o nível de lotação de cada uma,
      // e `works`, as obras do estádio, de 0 a 3
      kits = { ...resolveMatchKitColors(cfg.homeClub, cfg.awayClub, cfg.kitChoice, cfg.keeperDraw), isNeutral: Boolean(cfg.isNeutral), crowd: cfg.crowd ?? null, works: cfg.works ?? null };
      if (Array.isArray(cfg.sponsorBoards) && cfg.sponsorBoards.length > 0) {
        sponsors = cfg.sponsorBoards;
      }
      level = cfg.broadcastLevel ?? MODERN_TV_LEVEL;
      channel = cfg.channel ?? 'classico';
      setupCanvas(canvas);
      if (level === SUPER_LEVEL) prepareSuper();
      ensureRunning();
    },

    setMatchState(next = {}) {
      matchState = { ...matchState, ...next };
      if (next.isHalftime === false) halftime = null;
      // Acelerar ou encerrar a partida libera o relógio na hora
      if (matchState.speed !== 1 || matchState.completed) {
        endOpening();
        if (clip?.isAuto) endClip(performance.now());
      }
    },

    /** Partida a mostrar. `advance` recebe os ticks de cada quadro e faz o campo andar. */
    setField(nextField, advance) {
      field = nextField;
      onTicks = advance;
      ensureRunning();
    },

    /** Cena do intervalo. Ela sai com isHalftime false em setMatchState. */
    showHalftime(talk, side) {
      halftime = { talk, side, startedAt: null };
      ensureRunning();
    },

    playPreMatch(caption, durationMs = 2600) {
      penaltyMode = false;
      activeVignette = {
        scene: 'prematch',
        startedAt: performance.now(),
        durationMs,
        caption
      };
      ensureRunning();
    },

    /** Abertura do estádio, só em 1x. `onEnd` avisa quando ela acaba ou é pulada. */
    playOpening(onEnd) {
      activeVignette = { scene: 'opening', startedAt: performance.now(), durationMs: OPENING_MS, onEnd };
      ensureRunning();
    },

    /** Pula a abertura. Devolve false se ela não estava no ar. */
    skipOpening: endOpening,

    skipPreMatch() {
      if (activeVignette && activeVignette.scene === 'prematch') {
        activeVignette = null;
      }
    },

    /** O campo espera enquanto a abertura estiver no ar. Com a página em segundo plano, ela vence pelo tempo. */
    isInOpening() {
      if (activeVignette?.scene !== 'opening') return false;
      const { startedAt, durationMs } = activeVignette;
      return performance.now() - startedAt <= durationMs + 250 || !endOpening();
    },

    /** Revê um lance por cima do que estiver na tela. `onEnd` avisa quando acaba ou é interrompido. */
    playClip(play, onEnd) {
      const { kick } = play;
      const frames = kick ? null : field?.getClip(play.clip);
      if (!kick && !(frames?.length > 1)) return false;
      const now = performance.now();
      endClip(now);
      const source = kick ? { kick, durationMs: PENALTY_CLIP_MS } : { play, frames, reel: createReel(), durationMs: frames.length * TICK_MS };
      clip = { ...source, startedAt: now, onEnd };
      ensureRunning();
      return true;
    },

    /** Replay automático do gol, só na Super. Devolve false, sem fazer nada, nas outras TVs. */
    playReplay(play, onEnd) {
      const frames = level === SUPER_LEVEL ? field?.getReplay(play.clip) : null;
      if (!(frames?.length > 1)) return false;
      const now = performance.now();
      endClip(now);
      clip = { play, frames, reel: createReel(), durationMs: (frames.length * TICK_MS) / REPLAY_SPEED + WIPE_MS, startedAt: now, onEnd, isAuto: true };
      ensureRunning();
      return true;
    },

    /** Com a página em segundo plano nada é desenhado: o replay não pode segurar a partida. */
    skipReplay() {
      if (clip?.isAuto) endClip(performance.now());
    },

    stopClip() {
      endClip(performance.now());
    },

    startPenaltyShootout(bannerTitle = 'DISPUTA DE PENALTIS!') {
      penaltyMode = true;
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
  const ownCamera = createCamera(getDensity(config.broadcastLevel));
  useCamera(ownCamera);
  const ctx = canvas ? prepareCanvas(canvas, LOGICAL_W, ownCamera.density) : null;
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
    useCamera(ownCamera);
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
