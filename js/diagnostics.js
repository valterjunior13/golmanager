/* ==========================================================================
   SUÍTE DE VALIDAÇÃO AUTOMÁTICA DO MOTOR (runDiagnostics)
   Executa em universo isolado sem alterar o save ativo do jogador.
   ========================================================================== */

import { CUP_STAGE_NAMES } from './config.js';
import { createNewUniverse } from './state.js';
import {
  getDivisionsConfig,
  getClubById,
  compareClubRanking,
  simulateMatchResult,
  executeCurrentDate,
  advanceToNextSeason,
  getSortedStandings
} from './engine.js';

function validateDivisionsIntegrity(state, errors, seasonNum) {
  const divisions = getDivisionsConfig(state);
  const seen = new Set();

  for (const divCfg of divisions) {
    const clubsInDiv = state.clubs.filter(c => c.div === divCfg.id);
    if (clubsInDiv.length !== divCfg.clubCount) {
      errors.push(`[Temp ${seasonNum}] ${divCfg.name} tem ${clubsInDiv.length} clubes (esperado ${divCfg.clubCount}).`);
    }
    for (const c of clubsInDiv) {
      if (seen.has(c.id)) {
        errors.push(`[Temp ${seasonNum}] Clube duplicado id=${c.id}.`);
      }
      seen.add(c.id);
    }
  }

  const expectedTotal = divisions.reduce((acc, d) => acc + d.clubCount, 0);
  if (seen.size !== expectedTotal) {
    errors.push(`[Temp ${seasonNum}] Total de clubes únicos = ${seen.size} (esperado ${expectedTotal}).`);
  }
}

function validateLeagueTables(state, errors, seasonNum) {
  const divisions = getDivisionsConfig(state);

  for (const league of state.leagues) {
    const divCfg = divisions[league.div];
    const expectedGames = (divCfg.clubCount - 1) * 2;
    const expectedHomeAway = divCfg.clubCount - 1;
    const homeCount = {};
    const awayCount = {};

    league.clubIds.forEach(id => {
      homeCount[id] = 0;
      awayCount[id] = 0;
    });

    for (const round of league.rounds) {
      for (const m of round) {
        if (!m.played || Number.isNaN(m.hg) || Number.isNaN(m.ag)) {
          errors.push(`[Temp ${seasonNum}] Jogo não finalizado ou NaN na ${league.name}.`);
          continue;
        }
        if (m.homeId === m.awayId) {
          errors.push(`[Temp ${seasonNum}] Clube ${m.homeId} jogou contra si mesmo na ${league.name}.`);
        }
        homeCount[m.homeId] = (homeCount[m.homeId] || 0) + 1;
        awayCount[m.awayId] = (awayCount[m.awayId] || 0) + 1;
      }
    }

    let sumGP = 0;
    let sumGC = 0;
    let sumV = 0;
    let sumD = 0;

    const sorted = getSortedStandings(league, state.clubs);
    for (const row of sorted) {
      if (row.j !== expectedGames) {
        errors.push(`[Temp ${seasonNum}] Clube ${row.clubId} jogou ${row.j} vezes na ${league.name} (esperado ${expectedGames}).`);
      }
      if (homeCount[row.clubId] !== expectedHomeAway || awayCount[row.clubId] !== expectedHomeAway) {
        errors.push(`[Temp ${seasonNum}] Desequilíbrio mando/visitante para clube ${row.clubId} na ${league.name} (${homeCount[row.clubId]}C/${awayCount[row.clubId]}F).`);
      }
      if (row.pts !== row.v * 3 + row.e) {
        errors.push(`[Temp ${seasonNum}] Pontuação inconsistente para clube ${row.clubId} na ${league.name}.`);
      }
      if (row.j !== row.v + row.e + row.d) {
        errors.push(`[Temp ${seasonNum}] Soma V+E+D inconsistente para clube ${row.clubId} na ${league.name}.`);
      }
      sumGP += row.gp;
      sumGC += row.gc;
      sumV += row.v;
      sumD += row.d;
    }

    if (sumGP !== sumGC) {
      errors.push(`[Temp ${seasonNum}] Soma GP (${sumGP}) != Soma GC (${sumGC}) na ${league.name}.`);
    }
    if (sumV !== sumD) {
      errors.push(`[Temp ${seasonNum}] Soma V (${sumV}) != Soma D (${sumD}) na ${league.name}.`);
    }
  }
}

function validateKnockouts(state, errors, seasonNum) {
  const validIds = new Set(state.clubs.map(c => c.id));

  // Copa Nacional
  if (!validIds.has(state.cup.championId)) {
    errors.push(`[Temp ${seasonNum}] Campeão da Copa inválido: ${state.cup.championId}.`);
  }

  state.cup.stages.forEach((stage, sIdx) => {
    const isFinal = sIdx === CUP_STAGE_NAMES.length - 1;
    for (const m of stage.matches) {
      if (!m.played || m.hg === null || m.ag === null || Number.isNaN(m.hg) || Number.isNaN(m.ag)) {
        errors.push(`[Temp ${seasonNum}] Partida incompleta ou NaN na Copa (${stage.name}).`);
      }
      if (!validIds.has(m.winnerId)) {
        errors.push(`[Temp ${seasonNum}] Vencedor inválido na Copa (${stage.name}).`);
      }
      if (isFinal) {
        if (!m.isNeutral) {
          errors.push(`[Temp ${seasonNum}] Final da Copa não está marcada como campo neutro.`);
        }
      } else {
        const clubH = getClubById(state, m.homeId);
        const clubA = getClubById(state, m.awayId);
        if (clubH.div < clubA.div) {
          errors.push(`[Temp ${seasonNum}] Regra de mando da Copa violada (${stage.name}): divisão superior (${clubH.div}) jogou em casa contra divisão inferior (${clubA.div}).`);
        } else if (clubH.div === clubA.div && compareClubRanking(clubH, clubA) > 0) {
          errors.push(`[Temp ${seasonNum}] Regra de mando da Copa violada (${stage.name}): pior ranqueado jogou em casa na mesma divisão.`);
        }
      }
    }
  });

  // Supercopa
  const sc = state.supercup;
  if (!sc.played || !validIds.has(sc.winnerId) || sc.homeId === sc.awayId || !sc.isNeutral) {
    errors.push(`[Temp ${seasonNum}] Supercopa inválida (played=${sc.played}, winner=${sc.winnerId}, neutral=${sc.isNeutral}).`);
  }
}

function runStatisticalBenchmark(sampleSize = 10000) {
  const dummyA = { id: 1001, str: 75 };
  const dummyB = { id: 1002, str: 75 };

  let homeWins = 0;
  let homeDraws = 0;
  let awayWins = 0;

  for (let i = 0; i < sampleSize; i++) {
    const res = simulateMatchResult(dummyA, dummyB, false, false, null, null);
    if (res.hg > res.ag) homeWins++;
    else if (res.hg === res.ag) homeDraws++;
    else awayWins++;
  }

  let neutralLeftWins = 0;
  let neutralDraws = 0;
  let neutralRightWins = 0;

  for (let i = 0; i < sampleSize; i++) {
    const res = simulateMatchResult(dummyA, dummyB, true, false, null, null);
    if (res.hg > res.ag) neutralLeftWins++;
    else if (res.hg === res.ag) neutralDraws++;
    else neutralRightWins++;
  }

  const homeWinPct = (homeWins / sampleSize) * 100;
  const drawPct = (homeDraws / sampleSize) * 100;
  const awayWinPct = (awayWins / sampleSize) * 100;

  const neutralLeftPct = (neutralLeftWins / sampleSize) * 100;
  const neutralDrawPct = (neutralDraws / sampleSize) * 100;
  const neutralRightPct = (neutralRightWins / sampleSize) * 100;
  const neutralDiffPct = Math.abs(neutralLeftPct - neutralRightPct);

  return {
    sampleSize,
    homeWinPct,
    drawPct,
    awayWinPct,
    neutralLeftPct,
    neutralDrawPct,
    neutralRightPct,
    neutralDiffPct
  };
}

function getAverageStrengthsByDiv(state) {
  const divisions = getDivisionsConfig(state);
  return divisions.map(d => {
    const list = state.clubs.filter(c => c.div === d.id);
    const avg = list.reduce((sum, c) => sum + c.str, 0) / list.length;
    return Number(avg.toFixed(2));
  });
}

/**
 * Executa a suíte completa de diagnóstico e imprime relatório no Console (F12).
 */
export function runDiagnostics(seasons = 50) {
  const t0 = performance.now();
  const simState = createNewUniverse();
  const errors = [];
  const initialAvgStr = getAverageStrengthsByDiv(simState);

  for (let s = 1; s <= seasons; s++) {
    validateDivisionsIntegrity(simState, errors, s);

    while (simState.dateIndex < simState.calendar.length) {
      executeCurrentDate(simState);
    }

    validateLeagueTables(simState, errors, s);
    validateKnockouts(simState, errors, s);
    advanceToNextSeason(simState);
    validateDivisionsIntegrity(simState, errors, `${s}->${s + 1}`);
  }

  const finalAvgStr = getAverageStrengthsByDiv(simState);

  // Verifica estabilidade das forças médias (sem colapso ou explosão)
  finalAvgStr.forEach((avg, idx) => {
    if (avg < 45 || avg > 90) {
      errors.push(`Força média fora da faixa segura na Divisão ${idx}: ${avg}.`);
    }
  });
  for (let i = 0; i < finalAvgStr.length - 1; i++) {
    if (finalAvgStr[i] <= finalAvgStr[i + 1]) {
      errors.push(`Hierarquia de força invertida após ${seasons} temporadas: Div ${i} (${finalAvgStr[i]}) <= Div ${i + 1} (${finalAvgStr[i + 1]}).`);
    }
  }

  // Benchmark estatístico (10.000 partidas casa/fora + 10.000 campo neutro)
  const stats = runStatisticalBenchmark(10000);
  if (stats.homeWinPct < 45 || stats.homeWinPct > 49) {
    errors.push(`Calibração casa fora do alvo (45–49%): ${stats.homeWinPct.toFixed(2)}%.`);
  }
  if (stats.drawPct < 24 || stats.drawPct > 28) {
    errors.push(`Calibração empate fora do alvo (24–28%): ${stats.drawPct.toFixed(2)}%.`);
  }
  if (stats.awayWinPct < 25 || stats.awayWinPct > 29) {
    errors.push(`Calibração fora fora do alvo (25–29%): ${stats.awayWinPct.toFixed(2)}%.`);
  }
  if (stats.neutralDiffPct >= 1.5) {
    errors.push(`Assimetria em campo neutro >= 1,5%: ${stats.neutralDiffPct.toFixed(2)}%.`);
  }

  const elapsedMs = Math.round(performance.now() - t0);
  const passed = errors.length === 0;

  console.group(`⚽ GolManager Diagnostics — ${seasons} temporadas (${elapsedMs} ms) — ${passed ? '✅ APROVADO' : '❌ FALHOU'}`);
  console.table([
    {
      Teste: 'Casa vs. Fora (10.000 jogos, força igual)',
      Resultado: `Casa ${stats.homeWinPct.toFixed(2)}% | Empate ${stats.drawPct.toFixed(2)}% | Fora ${stats.awayWinPct.toFixed(2)}%`,
      Meta: '45–49% / 24–28% / 25–29%'
    },
    {
      Teste: 'Campo Neutro (10.000 jogos, força igual)',
      Resultado: `Esq ${stats.neutralLeftPct.toFixed(2)}% | Empate ${stats.neutralDrawPct.toFixed(2)}% | Dir ${stats.neutralRightPct.toFixed(2)}% (Δ ${stats.neutralDiffPct.toFixed(2)}%)`,
      Meta: 'Diferença < 1,50%'
    },
    {
      Teste: `Força Média Inicial vs. Pós-${seasons} Temps (A / B / C / D)`,
      Resultado: `[${initialAvgStr.join(' / ')}] → [${finalAvgStr.join(' / ')}]`,
      Meta: 'Estável e decrescente'
    }
  ]);

  if (passed) {
    console.log('✅ Todos os critérios de integridade e calibração passaram sem erros.');
  } else {
    console.error(`❌ ${errors.length} erro(s) encontrado(s):`);
    errors.slice(0, 20).forEach(err => console.error('  •', err));
  }
  console.groupEnd();

  return {
    passed,
    seasons,
    elapsedMs,
    initialAvgStr,
    finalAvgStr,
    stats,
    errors
  };
}