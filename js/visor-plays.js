/* ==========================================================================
   VISOR PIXEL-ART: LANCES DA PARTIDA (separados de js/match-canvas.js na Sprint 16.1 — v1.21.0)
   Que lance vira cena, jogo corrido, gols, trave, defesas, cartões, apito e pênaltis.
   ========================================================================== */

import {
  camera, cleanAscii, DEFAULT_SPONSORS, drawBall, drawOverlay, drawPlayer, drawReferee, drawSideGoalPost,
  drawStadiumBackdrop, getLum, LOGICAL_W, pxEllipse, pxRect, pxText
} from './visor-draw.js';

/**
 * Mapeia eventos puros do motor minuto a minuto para vinhetas do visor com
 * prioridade (impede atrasos em 2x/4x — eventos críticos interrompem menores).
 */
export function mapEventToVisorScene(ev) {
  if (!ev || !ev.type) return null;

  if (ev.type === 'goal') {
    return {
      scene: 'goal',
      subtype: ev.kind || 'placed',
      side: ev.side === 'away' ? 'away' : 'home',
      actor: ev.scorer || '',
      min: ev.min || 0,
      priority: 90,
      durationMs: 2800
    };
  }

  if (ev.type === 'red_card') {
    return {
      scene: 'card',
      subtype: 'red',
      side: ev.side === 'away' ? 'away' : 'home',
      actor: ev.actor || '',
      min: ev.min || 0,
      priority: 85,
      durationMs: 2500
    };
  }

  if (ev.type === 'chance') {
    if (ev.kind === 'woodwork') {
      return {
        scene: 'post',
        subtype: 'woodwork',
        side: ev.side === 'away' ? 'away' : 'home',
        actor: ev.actor || '',
        min: ev.min || 0,
        priority: 65,
        durationMs: 2200
      };
    }
    if (ev.kind === 'save') {
      return {
        scene: 'save',
        subtype: 'save',
        side: ev.side === 'away' ? 'away' : 'home',
        actor: ev.actor || '',
        min: ev.min || 0,
        priority: 62,
        durationMs: 2100
      };
    }
    return null;
  }

  if (ev.type === 'yellow_card') {
    return {
      scene: 'card',
      subtype: 'yellow',
      side: ev.side === 'away' ? 'away' : 'home',
      actor: ev.actor || '',
      min: ev.min || 0,
      priority: 55,
      durationMs: 1900
    };
  }

  if (ev.type === 'halftime') {
    return {
      scene: 'whistle',
      subtype: 'halftime',
      side: 'home',
      actor: '',
      min: 45,
      priority: 80,
      durationMs: 2400
    };
  }

  if (ev.type === 'fulltime') {
    return {
      scene: 'whistle',
      subtype: 'fulltime',
      side: 'home',
      actor: '',
      min: 90,
      priority: 95,
      durationMs: 3200
    };
  }

  return null;
}

const PENALTY_CLIP_MS = 2200;

/**
 * Cena para rever um lance da lista: { kick } na disputa de pênaltis, ou a vinheta do lance.
 * Devolve null para o que não tem cena própria (chute para fora, dicas, apitos).
 */
export function mapPlayToClip(play) {
  if (play?.type === 'penalty_kick') return { kick: play.kick, durationMs: PENALTY_CLIP_MS };
  const vignette = mapEventToVisorScene(play);
  return vignette && vignette.scene !== 'whistle' ? vignette : null;
}

/* ==========================================================================
   CENAS INDIVIDUAIS DO VISOR DE PARTIDA
   ========================================================================== */
export function drawIdleMatchScene(ctx, tick, kits, matchState, sponsors) {
  drawStadiumBackdrop(ctx, tick, kits, sponsors, { scrollBoards: true, cheer: false });

  // Linhas de meio-campo e áreas
  pxRect(ctx, 128, 52, 1, 73, 'rgba(255,255,255,0.6)');
  pxEllipse(ctx, 128.5, 88, 24, 17, 'rgba(255,255,255,0.6)');
  pxEllipse(ctx, 128.5, 88, 23.5, 16.5, 'rgba(255,255,255,0.6)');
  pxRect(ctx, 127.5, 87, 2, 2, 'rgba(255,255,255,0.8)');
  // Grandes áreas
  [[26, 48], [230, 208]].forEach(([goalX, edgeX]) => {
    const left = Math.min(goalX, edgeX);
    pxRect(ctx, left, 58, Math.abs(goalX - edgeX), 1, 'rgba(255,255,255,0.45)');
    pxRect(ctx, left, 112, Math.abs(goalX - edgeX), 1, 'rgba(255,255,255,0.45)');
    pxRect(ctx, edgeX, 58, 1, 55, 'rgba(255,255,255,0.45)');
  });

  drawSideGoalPost(ctx, 'left');
  drawSideGoalPost(ctx, 'right');

  // Centro de ação responde à Pressão/Momento (momentum 0..100)
  const mom = Math.max(15, Math.min(85, matchState.momentum ?? 50));
  const actionCenterX = 48 + ((mom - 15) / 70) * 160;
  const ballX = actionCenterX + Math.sin(tick * 0.14) * 34;
  const ballY = 88 + Math.cos(tick * 0.19) * 17;

  // Goleiros nas duas pontas
  drawPlayer(ctx, 26, 86 + Math.sin(tick * 0.08) * 5, kits.home, { isKeeper: true, facing: 1, look: 4 });
  drawPlayer(ctx, 230, 86 + Math.cos(tick * 0.08) * 5, kits.away, { isKeeper: true, facing: -1, look: 2 });

  // 3 jogadores de linha de cada lado acompanhando a bola
  const step = tick * 0.25;
  const homePositions = [
    { x: Math.max(46, ballX - 28), y: 74 + Math.sin(tick * 0.12) * 8 },
    { x: Math.max(54, ballX - 9), y: ballY + 2 },
    { x: Math.min(208, actionCenterX + 18), y: 106 + Math.cos(tick * 0.11) * 6 }
  ];
  const awayPositions = [
    { x: Math.min(210, ballX + 26), y: 76 + Math.cos(tick * 0.13) * 8 },
    { x: Math.min(204, ballX + 11), y: ballY - 2 },
    { x: Math.max(48, actionCenterX - 20), y: 108 + Math.sin(tick * 0.1) * 6 }
  ];

  const allPlayers = [
    ...homePositions.map((p, i) => ({ ...p, kit: kits.home, facing: 1, step: step + i, look: i })),
    ...awayPositions.map((p, i) => ({ ...p, kit: kits.away, facing: -1, step: step + i + 1, look: i + 2 }))
  ].sort((a, b) => a.y - b.y);

  for (const p of allPlayers) {
    drawPlayer(ctx, p.x, p.y, p.kit, { facing: p.facing, step: p.step, look: p.look });
  }

  drawBall(ctx, ballX, ballY - 2, tick * 0.4, 1);

  // Selo discreto de publicidade paródia no canto superior direito a cada ciclo
  const adCycle = tick % 240;
  if (adCycle >= 140 && adCycle <= 230) {
    const list = sponsors && sponsors.length > 0 ? sponsors : DEFAULT_SPONSORS;
    const sp = list[Math.floor(tick / 240) % list.length];
    drawOverlay(ctx, 108, 198, 4, () => {
      pxRect(ctx, 144, 4, 108, 12, 'rgba(5, 10, 20, 0.88)');
      pxRect(ctx, 144, 4, 108, 1, '#facc15');
      pxText(ctx, `OF.: ${cleanAscii(sp.short || sp.brand).slice(0, 14)}`, 198, 10.5, '#fef08a', 6.5, 'center', false);
    });
  }
}

export function drawGoalScene(ctx, progress, tick, kits, v, sponsors) {
  const isHome = v.side === 'home';
  const atkKit = isHome ? kits.home : kits.away;
  const defKit = isHome ? kits.away : kits.home;
  const sub = v.subtype || 'placed';

  drawStadiumBackdrop(ctx, tick, kits, sponsors, { scrollBoards: false, cheer: progress > 0.52 });

  // Área do gol na direita (câmera de ataque unificada para máxima clareza)
  pxRect(ctx, 178, 56, 56, 1, 'rgba(255,255,255,0.65)');
  pxRect(ctx, 178, 116, 56, 1, 'rgba(255,255,255,0.65)');
  pxRect(ctx, 178, 56, 1, 61, 'rgba(255,255,255,0.65)');
  drawSideGoalPost(ctx, 'right');

  const hitT = 0.56;
  const pMove = Math.min(1, progress / hitT);
  const scored = progress >= hitT;

  // Trajetória específica por tipo de gol
  let strikerX = 110 + pMove * 64;
  let strikerY = 92;
  let ballX = strikerX + 8;
  let ballY = strikerY - 2;
  let keeperDive = 0;

  if (sub === 'long_shot') {
    strikerX = 68 + Math.min(1, pMove * 2) * 18;
    strikerY = 94;
    const bT = Math.max(0, (progress - 0.16) / (hitT - 0.16));
    ballX = 88 + Math.min(1, bT) * 154;
    ballY = 92 - Math.sin(Math.min(1, bT) * Math.PI) * 26 - Math.min(1, bT) * 14;
    if (bT > 0.15 && !scored) {
      pxRect(ctx, ballX - 18, ballY - 1, 14, 2, '#f97316');
      pxRect(ctx, ballX - 10, ballY, 8, 2, '#facc15');
    }
    keeperDive = bT > 0.45 ? 1 : 0;
  } else if (sub === 'header') {
    const crossT = Math.min(1, progress / 0.34);
    const jumpOff = progress > 0.25 && progress < 0.58 ? -12 : 0;
    strikerX = 188;
    strikerY = 88 + jumpOff;
    drawPlayer(ctx, 128, 114, atkKit, { facing: 1, step: tick * 0.2, look: 3 });
    if (progress < 0.34) {
      ballX = 132 + crossT * 58;
      ballY = 110 - Math.sin(crossT * Math.PI) * 44 - crossT * 34;
    } else {
      const hT = Math.min(1, (progress - 0.34) / (hitT - 0.34));
      ballX = 190 + hT * 52;
      ballY = 74 + hT * 18;
    }
    keeperDive = progress > 0.4 ? -1 : 0;
  } else if (sub === 'counter') {
    strikerX = 42 + pMove * 140;
    strikerY = 88;
    drawPlayer(ctx, Math.max(20, strikerX - 28), 94, defKit, { facing: 1, step: tick * 0.45, look: 3 });
    const sT = Math.max(0, (progress - 0.36) / (hitT - 0.36));
    ballX = progress < 0.36 ? strikerX + 7 : 152 + Math.min(1, sT) * 90;
    ballY = 88 - Math.min(1, sT) * 12;
    keeperDive = sT > 0.35 ? 1 : 0;
  } else if (sub === 'penalty') {
    pxRect(ctx, 186, 87, 3, 2, '#ffffff');
    strikerX = 158 + Math.min(1, progress / 0.28) * 26;
    strikerY = 88;
    const pT = Math.max(0, (progress - 0.28) / (hitT - 0.28));
    ballX = progress < 0.28 ? 186 : 186 + Math.min(1, pT) * 56;
    ballY = 87 - Math.min(1, pT) * 15;
    keeperDive = pT > 0.2 ? -1 : 0;
  } else if (sub === 'keeper_error') {
    strikerX = 132 + Math.min(1, pMove * 1.4) * 24;
    strikerY = 92;
    const kT = Math.max(0, (progress - 0.2) / (hitT - 0.2));
    ballX = 156 + Math.min(1, kT) * 86;
    ballY = 93;
    keeperDive = 0;
  } else {
    strikerX = 128 + Math.min(1, pMove * 1.3) * 44;
    strikerY = 90;
    const cT = Math.max(0, (progress - 0.26) / (hitT - 0.26));
    ballX = progress < 0.26 ? strikerX + 6 : 166 + Math.min(1, cT) * 76;
    ballY = 90 - Math.min(1, cT) * 16;
    keeperDive = cT > 0.3 ? 1 : 0;
  }

  // Zagueiro + Goleiro + Atacante
  if (sub !== 'penalty') {
    drawPlayer(ctx, 166, 102, defKit, { facing: -1, step: tick * 0.2, look: 1 });
  }
  drawPlayer(ctx, 224, keeperDive !== 0 ? 92 : 86, defKit, { isKeeper: true, facing: -1, dive: keeperDive });
  drawPlayer(ctx, strikerX, strikerY, atkKit, { facing: 1, step: tick * 0.35, armsUp: scored });

  // Bola no fundo da rede após o impacto
  drawBall(ctx, scored ? 241 : ballX, scored ? 82 + Math.sin(tick * 0.5) * 3 : ballY, tick * 0.6, 1);

  if (scored) {
    // Flash na rede + confetes + banner GOOOOL!
    if (progress < 0.72) {
      pxRect(ctx, 234, 62, 18, 42, 'rgba(250, 204, 21, 0.38)');
    }
    const confettiColors = [atkKit.shirt, atkKit.trim, '#facc15', '#ffffff'];
    for (let i = 0; i < 24; i++) {
      const cx = (i * 19 + tick * 3) % LOGICAL_W;
      const cy = (i * 13 + tick * 2) % 90;
      pxRect(ctx, cx, cy, 3, 2, confettiColors[i % confettiColors.length]);
    }

    const bannerBg = atkKit.shirt;
    const bannerFg = getLum(bannerBg) > 165 ? '#0f172a' : '#ffffff';
    drawOverlay(ctx, 212, 128, 18, () => {
      pxRect(ctx, 22, 18, 212, 30, '#090f1d');
      pxRect(ctx, 24, 20, 208, 26, bannerBg);
      pxRect(ctx, 24, 20, 208, 2, '#facc15');
      pxRect(ctx, 24, 44, 208, 2, '#facc15');
      pxText(ctx, `GOOOOL DO ${atkKit.abbr}!`, 128, 30, bannerFg, 11, 'center', getLum(bannerBg) <= 165);
      const subTxt = v.actor ? `${cleanAscii(v.actor)} ${v.min}'` : `${v.min}'`;
      pxText(ctx, subTxt, 128, 40, '#fef08a', 7.5, 'center');
    });
  }
}

export function drawPostScene(ctx, progress, tick, kits, v, sponsors) {
  const isHome = v.side === 'home';
  const atkKit = isHome ? kits.home : kits.away;
  const defKit = isHome ? kits.away : kits.home;
  const hitT = 0.48;
  const shakeX = progress >= hitT && progress < 0.78 ? ((Math.floor(tick) % 2 === 0) ? 2 : -2) : 0;

  drawStadiumBackdrop(ctx, tick, kits, sponsors, { scrollBoards: false });
  drawSideGoalPost(ctx, 'right', shakeX);

  drawPlayer(ctx, 134, 92, atkKit, { facing: 1, step: tick * 0.3 });
  drawPlayer(ctx, 224, 88, defKit, { isKeeper: true, facing: -1, dive: progress > 0.35 ? 1 : 0 });

  let bx;
  let by;
  if (progress < hitT) {
    const t = progress / hitT;
    bx = 142 + t * 90;
    by = 90 - t * 28;
  } else {
    const t = (progress - hitT) / (1 - hitT);
    bx = 232 - t * 44;
    by = 62 + t * 38;
  }
  drawBall(ctx, bx, by, tick * 0.7, 1);

  if (progress >= hitT && progress < 0.74) {
    // Faíscas do impacto metálico na trave
    pxRect(ctx, 228, 56, 4, 4, '#facc15');
    pxRect(ctx, 236, 58, 3, 3, '#ffffff');
    pxRect(ctx, 226, 65, 3, 3, '#f97316');
  }

  if (progress >= hitT) {
    drawOverlay(ctx, 144, 128, 20, () => {
      pxRect(ctx, 56, 20, 144, 24, '#090f1d');
      pxRect(ctx, 58, 22, 140, 20, '#b45309');
      pxText(ctx, 'NA TRAVE!!', 128, 32, '#fef08a', 10.5, 'center');
    });
  }
}

export function drawSaveScene(ctx, progress, tick, kits, v, sponsors) {
  const isHome = v.side === 'home';
  const atkKit = isHome ? kits.home : kits.away;
  const defKit = isHome ? kits.away : kits.home;
  const saveT = 0.46;

  drawStadiumBackdrop(ctx, tick, kits, sponsors, { scrollBoards: false });
  drawSideGoalPost(ctx, 'right');

  drawPlayer(ctx, 142, 92, atkKit, { facing: 1, step: tick * 0.25 });

  const keeperY = progress > 0.25 ? 78 : 88;
  drawPlayer(ctx, 222, keeperY, defKit, { isKeeper: true, facing: -1, dive: progress > 0.25 ? 1 : 0 });

  let bx;
  let by;
  if (progress < saveT) {
    const t = progress / saveT;
    bx = 148 + t * 78;
    by = 90 - t * 14;
  } else {
    const t = (progress - saveT) / (1 - saveT);
    bx = 226 - t * 28;
    by = 76 - t * 36;
  }
  drawBall(ctx, bx, by, tick * 0.7, 1);

  if (progress >= saveT) {
    if (progress < 0.68) {
      pxRect(ctx, 224, 71, 8, 8, 'rgba(255,255,255,0.75)');
    }
    drawOverlay(ctx, 160, 128, 20, () => {
      pxRect(ctx, 48, 20, 160, 24, '#090f1d');
      pxRect(ctx, 50, 22, 156, 20, '#0284c7');
      pxText(ctx, `DEFESACA ${defKit.abbr}!`, 128, 32, '#ffffff', 9.5, 'center');
    });
  }
}

export function drawCardScene(ctx, progress, tick, kits, v, sponsors) {
  const isHome = v.side === 'home';
  const targetKit = isHome ? kits.home : kits.away;
  const isRed = v.subtype === 'red';

  drawStadiumBackdrop(ctx, tick, kits, sponsors, { scrollBoards: false });

  // Câmera fechada no gramado: árbitro avança e ergue o cartão
  const refX = 86 + Math.min(1, progress * 2.1) * 32;
  const raised = progress >= 0.36;
  drawReferee(ctx, refX, 94, kits.referee, raised ? (isRed ? '#ef4444' : '#facc15') : null);
  drawPlayer(ctx, 154, 94, targetKit, { facing: -1, step: 0 });

  if (raised) {
    camera.focusX = 144;
    // Cartão ampliado em destaque à direita
    pxRect(ctx, 196, 56, 24, 34, '#090f1d');
    pxRect(ctx, 198, 58, 20, 30, isRed ? '#ef4444' : '#facc15');
    pxRect(ctx, 200, 60, 5, 10, 'rgba(255,255,255,0.35)');

    drawOverlay(ctx, 184, 128, 18, () => {
      pxRect(ctx, 36, 18, 184, 26, '#090f1d');
      pxRect(ctx, 38, 20, 180, 22, isRed ? '#b91c1c' : '#a16207');
      pxText(ctx, isRed ? `EXPULSO! (${targetKit.abbr})` : `AMARELO (${targetKit.abbr})`, 128, 28, '#ffffff', 8.5, 'center');
      if (v.actor) {
        pxText(ctx, cleanAscii(v.actor), 128, 38, '#fef08a', 7, 'center');
      }
    });
  }
}

export function drawWhistleScene(ctx, tick, kits, v, matchState, sponsors) {
  const isFull = v.subtype === 'fulltime';
  drawStadiumBackdrop(ctx, tick, kits, sponsors, { scrollBoards: false, cheer: isFull });
  drawReferee(ctx, 128, 104, kits.referee);

  drawOverlay(ctx, 192, 128, 22, () => {
    pxRect(ctx, 32, 22, 192, 42, '#090f1d');
    pxRect(ctx, 34, 24, 188, 38, isFull ? '#065f46' : '#1e3a8a');
    pxRect(ctx, 34, 24, 188, 2, '#facc15');
    pxRect(ctx, 34, 60, 188, 2, '#facc15');
    pxText(ctx, isFull ? 'FIM DE JOGO!' : 'INTERVALO (45\')', 128, 36, '#facc15', 10, 'center');
    pxText(ctx, `${kits.home.abbr} ${matchState.hg} x ${matchState.ag} ${kits.away.abbr}`, 128, 51, '#ffffff', 9.5, 'center');
  });
}

/* ==========================================================================
   DISPUTA DE PÊNALTIS COBRANÇA A COBRANÇA (CÂMERA CLÁSSICA ATRÁS DO BATEDOR)
   ========================================================================== */
export function drawPenaltyShootoutScene(ctx, tick, kits, penState, sponsors) {
  drawStadiumBackdrop(ctx, tick, kits, sponsors, { scrollBoards: false, cheer: penState.phase === 'result' && penState.lastKick?.scored });

  // Trave frontal centralizada (câmera atrás do batedor)
  const gx = 74;
  const gy = 38;
  const gw = 108;
  const gh = 40;

  // Rede frontal
  pxRect(ctx, gx + 2, gy + 2, gw - 4, gh - 2, 'rgba(15, 23, 42, 0.38)');
  for (let x = gx + 6; x < gx + gw - 4; x += 4) pxRect(ctx, x, gy + 2, 0.5, gh - 2, 'rgba(255,255,255,0.34)');
  for (let y = gy + 6; y < gy + gh; y += 3) pxRect(ctx, gx + 2, y, gw - 4, 0.5, 'rgba(255,255,255,0.34)');

  // Postes e travessão
  const postShake = penState.phase === 'result' && penState.lastKick?.outcome === 'post' && penState.progress < 0.7
    ? ((Math.floor(tick) % 2 === 0) ? 2 : -2)
    : 0;
  pxRect(ctx, gx + postShake, gy, 4, gh, '#f8fafc');
  pxRect(ctx, gx + gw - 4 + postShake, gy, 4, gh, '#f8fafc');
  pxRect(ctx, gx + postShake, gy, gw, 4, '#f8fafc');
  pxRect(ctx, gx + 4 + postShake, gy + 3.5, gw - 8, 0.5, '#94a3b8');
  pxRect(ctx, gx + 3.5 + postShake, gy + 4, 0.5, gh - 4, '#94a3b8');
  pxRect(ctx, gx + gw - 0.5 + postShake, gy, 0.5, gh, '#94a3b8');

  // Linha de gol e marca da cal
  pxRect(ctx, 20, 78, 216, 1, 'rgba(255,255,255,0.75)');
  pxRect(ctx, 125, 108, 6, 3, '#ffffff');

  const kick = penState.activeKick;
  if (!kick) {
    // Tela de abertura ou encerramento dos pênaltis
    drawOverlay(ctx, 188, 128, 10, () => {
      pxRect(ctx, 34, 10, 188, 24, '#090f1d');
      pxRect(ctx, 36, 12, 184, 20, '#0f172a');
      pxRect(ctx, 36, 12, 184, 2, '#facc15');
      pxText(ctx, cleanAscii(penState.bannerTitle || 'DISPUTA DE PENALTIS!'), 128, 22, '#facc15', 8.5, 'center');
    });
    return;
  }

  const isHomeKick = kick.side === 'home';
  const kickerKit = isHomeKick ? kits.home : kits.away;
  const keeperKit = isHomeKick ? kits.away : kits.home;

  const p = penState.progress; // 0..1 durante o chute
  const kickT = 0.34;
  const impactT = 0.62;

  const cornerX = { left: 90, center: 128, right: 166 };
  const targetX = cornerX[kick.targetCorner] || 128;
  const diveX = cornerX[kick.keeperDive] || 128;

  // Goleiro se movendo na linha antes do chute e saltando depois
  let keeperX = 128 + Math.sin(tick * 0.25) * 8;
  let keeperY = 77;
  let keeperDive = 0;

  if (p >= kickT) {
    const t = Math.min(1, (p - kickT) / (impactT - kickT));
    keeperX = 128 + (diveX - 128) * t;
    if (kick.keeperDive === 'left') keeperDive = -1;
    else if (kick.keeperDive === 'right') keeperDive = 1;
    keeperY = 74;
  }
  drawPlayer(ctx, keeperX, keeperY, keeperKit, { isKeeper: true, dive: keeperDive, look: isHomeKick ? 2 : 4 });

  // Batedor correndo até a marca da cal
  const runT = Math.min(1, p / kickT);
  const kickerX = 124 + runT * 2;
  const kickerY = 126 - runT * 14;
  drawPlayer(ctx, kickerX, kickerY, kickerKit, {
    facing: 1,
    look: kick.round + (isHomeKick ? 0 : 2),
    step: p < kickT ? tick * 0.45 : 0,
    armsUp: p >= impactT && kick.scored
  });

  // Bola
  let bx = 128;
  let by = 108;
  let bScale = 1;
  if (p >= kickT) {
    const flightT = Math.min(1, (p - kickT) / (impactT - kickT));
    bx = 128 + (targetX - 128) * flightT;
    let endY = 56;
    if (kick.outcome === 'miss') endY = 22;
    else if (kick.outcome === 'post') {
      bx = 128 + ((kick.targetCorner === 'left' ? gx + 2 : gx + gw - 2) - 128) * flightT;
      endY = 46;
    } else if (kick.outcome === 'save') {
      endY = 66;
    }
    by = 108 + (endY - 108) * flightT;
    bScale = flightT < 0.5 ? 1 : 1;

    if (p >= impactT) {
      const postT = (p - impactT) / (1 - impactT);
      if (kick.outcome === 'save') {
        bx += (kick.keeperDive === 'left' ? -22 : 22) * postT;
        by += 10 * postT;
      } else if (kick.outcome === 'post') {
        bx += (kick.targetCorner === 'left' ? -18 : 18) * postT;
        by += 22 * postT;
      } else if (kick.outcome === 'miss') {
        by -= 16 * postT;
      } else {
        by += 12 * postT;
      }
    }
  }
  drawBall(ctx, bx, by, tick * 0.7, bScale);
  camera.focusX = LOGICAL_W / 2;

  // Banner superior com cobrador e resultado
  drawOverlay(ctx, 220, 128, 5, () => {
    pxRect(ctx, 18, 5, 220, 18, 'rgba(5, 10, 20, 0.92)');
    pxRect(ctx, 18, 5, 220, 1, kickerKit.shirt);
    const kickLabel = kick.isSuddenDeath ? `ALT #${kick.round - 5}` : `${kick.round}a COBR.`;
    if (p < impactT) {
      pxText(ctx, `${kickLabel} • ${kickerKit.abbr}: ${cleanAscii(kick.scorer)}`, 128, 14, '#f8fafc', 7.5, 'center', false);
    } else {
      const resMap = {
        goal: { txt: `GOL! ${kickerKit.abbr} (${kick.phAfter}x${kick.paAfter})`, col: '#4ade80' },
        save: { txt: `DEFENDEU ${keeperKit.abbr}! (${kick.phAfter}x${kick.paAfter})`, col: '#38bdf8' },
        post: { txt: `NA TRAVE! (${kick.phAfter}x${kick.paAfter})`, col: '#facc15' },
        miss: { txt: `PARA FORA! (${kick.phAfter}x${kick.paAfter})`, col: '#f43f5e' }
      };
      const r = resMap[kick.outcome] || resMap.goal;
      pxText(ctx, r.txt, 128, 14, r.col, 8, 'center', false);
    }
  });
}
