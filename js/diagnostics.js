/* ==========================================================================
   SUÍTE DE VALIDAÇÃO AUTOMÁTICA DO MOTOR, COPA 7 FASES, SVG PRÓPRIO & STORAGE
   Executa em universo isolado sem alterar o save ativo do jogador.
   ========================================================================== */

import {
  CUP_STAGE_NAMES,
  LEGACY_CUP_STAGE_NAMES,
  CURRENT_SAVE_VERSION
} from './config.js';
import {
  CREST_SHAPES,
  CREST_PATTERNS,
  CREST_SYMBOLS,
  CREST_TEXT_MODES,
  isValidHexColor,
  getAccessibleClubColor,
  getContrastRatio,
  renderCrest
} from './crests.js';
import { sanitizeCustomSvg } from './svg-utils.js';
import {
  createNewUniverse,
  createUniverseWithCustomClub,
  migrateState,
  validateLeaguePack80
} from './state.js';
import {
  getDivisionsConfig,
  getCupFormat,
  getClubById,
  compareClubRanking,
  simulateMatchResult,
  executeCurrentDate,
  advanceToNextSeason,
  getSortedStandings
} from './engine.js';

function validateCrestsAndCatalogIntegrity(state, errors) {
  const validShapes = new Set(CREST_SHAPES.map(s => s.id));
  const validPatterns = new Set(CREST_PATTERNS.map(p => p.id));
  const validSymbols = new Set(CREST_SYMBOLS.map(s => s.id));
  const validTextModes = new Set(CREST_TEXT_MODES.map(t => t.id));

  const seenAbbrs = new Set();
  const seenNames = new Set();
  let checkedCount = 0;

  if (state.clubs.length !== 80) {
    errors.push(`[Catálogo] Esperado 80 clubes no universo padrão, encontrado ${state.clubs.length}.`);
  }

  for (const club of state.clubs) {
    checkedCount += 1;

    const abbrKey = (club.abbr || '').trim().toUpperCase();
    const nameKey = (club.name || '').trim().toLowerCase();
    if (!abbrKey || seenAbbrs.has(abbrKey)) {
      errors.push(`[Catálogo] Sigla inválida ou duplicada: "${club.abbr}" (${club.name}).`);
    }
    seenAbbrs.add(abbrKey);

    if (!nameKey || seenNames.has(nameKey)) {
      errors.push(`[Catálogo] Nome inválido ou duplicado: "${club.name}".`);
    }
    seenNames.add(nameKey);

    const cr = club.crest;
    if (!cr || typeof cr !== 'object') {
      errors.push(`[Escudos] Clube id=${club.id} sem objeto crest.`);
      continue;
    }

    if (!validShapes.has(cr.shape)) {
      errors.push(`[Escudos] Clube ${club.name}: shape inválido (${cr.shape}).`);
    }
    if (!validPatterns.has(cr.pat)) {
      errors.push(`[Escudos] Clube ${club.name}: padrão inválido (${cr.pat}).`);
    }
    if (!validSymbols.has(cr.symbol)) {
      errors.push(`[Escudos] Clube ${club.name}: símbolo inválido (${cr.symbol}).`);
    }
    if (!validTextModes.has(cr.textMode)) {
      errors.push(`[Escudos] Clube ${club.name}: textMode inválido (${cr.textMode}).`);
    }

    ['c1', 'c2', 'c3', 'symbolColor', 'borderColor'].forEach(field => {
      if (!isValidHexColor(cr[field])) {
        errors.push(`[Escudos] Clube ${club.name}: cor ${field} inválida (${cr[field]}).`);
      }
    });

    [24, 18].forEach(sz => {
      const svg = renderCrest(club, sz);
      if (!svg || !svg.includes('<svg') || !svg.includes('</svg>') || svg.includes('undefined') || svg.includes('NaN')) {
        errors.push(`[Escudos] Renderização SVG corrompida para ${club.name} em ${sz}px.`);
      }
    });

    const darkColor = getAccessibleClubColor(club, 'dark');
    const lightColor = getAccessibleClubColor(club, 'light');
    if (getContrastRatio(darkColor, '#111923') < 3.0) {
      errors.push(`[Escudos] Contraste insuficiente no tema escuro para ${club.name} (${darkColor}).`);
    }
    if (getContrastRatio(lightColor, '#ffffff') < 3.0) {
      errors.push(`[Escudos] Contraste insuficiente no tema claro para ${club.name} (${lightColor}).`);
    }
  }

  return checkedCount;
}

function validateCustomSvgAndLeagueUpload(errors) {
  // 1. Sanitização XSS, remoção de raster e escopo de estilos/IDs
  const hostileSvg = `
    <?xml version="1.0" encoding="UTF-8"?>
    <svg width="100" height="100" onload="alert('xss')" xmlns="http://www.w3.org/2000/svg">
      <script>window.hacked = true;</script>
      <foreignObject width="50" height="50"><div>bad</div></foreignObject>
      <image href="data:image/png;base64,iVBORw0KGgo=" width="50" height="50" />
      <style>@import url("https://evil.example/a.css"); .st0 { fill: #d90429; }</style>
      <defs>
        <linearGradient id="g1"><stop offset="0%" stop-color="#d90429"/><stop offset="100%" stop-color="#111827"/></linearGradient>
      </defs>
      <a href="javascript:alert(1)"><circle cx="50" cy="50" r="10"/></a>
      <path class="st0" d="M10.123456 10.654321 L90 10 L50 90 Z" fill="url(#g1)" onclick="evil()" />
    </svg>
  `;

  const sanitized = sanitizeCustomSvg(hostileSvg);
  if (!sanitized.ok || !sanitized.svg) {
    errors.push(`[SVG Próprio] Sanitização falhou em SVG de teste: ${sanitized.error || 'saída vazia'}.`);
    return false;
  }

  const forbiddenTokens = ['<script', 'onload', 'onclick', 'foreignobject', '<image', 'javascript:', '@import', 'https://'];
  const lowerOut = sanitized.svg.toLowerCase();
  for (const tok of forbiddenTokens) {
    if (lowerOut.includes(tok)) {
      errors.push(`[SVG Próprio] Token inseguro "${tok}" sobreviveu à sanitização.`);
    }
  }
  if (!sanitized.hadRasterImage) {
    errors.push('[SVG Próprio] Detector de imagem raster (<image>) não sinalizou alerta.');
  }
  if (!sanitized.svg.includes('viewBox="0 0 100 100"')) {
    errors.push('[SVG Próprio] Inferência automática de viewBox falhou.');
  }

  // 2. Renderização híbrida + isolamento de IDs e <style> entre duas instâncias
  const customClub = {
    id: 777,
    name: 'Clube Teste SVG',
    abbr: 'TSV',
    city: 'Curitiba/PR',
    div: 2,
    str: 66,
    titles: { serieA: 2 },
    crest: {
      shape: 'shield',
      c1: '#d90429',
      c2: '#111827',
      c3: '#facc15',
      pat: 'solid',
      symbol: 'none',
      symbolColor: '#ffffff',
      textMode: 'band',
      borderColor: '#f8fafc',
      customSvg: sanitized.svg
    }
  };

  const r1 = renderCrest(customClub, 24);
  const r2 = renderCrest(customClub, 24);
  if (!r1.includes('<svg') || !r2.includes('<svg') || r1.includes('undefined') || r1.includes('NaN')) {
    errors.push('[SVG Próprio] Renderização híbrida corrompida.');
    return false;
  }

  const id1 = (r1.match(/id="([^"]+_g1)"/) || [])[1];
  const id2 = (r2.match(/id="([^"]+_g1)"/) || [])[1];
  if (!id1 || !id2 || id1 === id2) {
    errors.push(`[SVG Próprio] Colisão de IDs entre instâncias (${id1} vs ${id2}).`);
  }
  if (!r1.includes('url(#' + id1 + ')') || !r2.includes('url(#' + id2 + ')')) {
    errors.push('[SVG Próprio] Reescrita de referência url(#id) falhou.');
  }
  if (!r1.includes('.st0') || !r1.match(/\.cr_[^\s]+\s+\.st0/)) {
    errors.push('[SVG Próprio] Escopo automático de <style> falhou.');
  }

  // 3. Fallback procedural quando customSvg está vazio ou inválido
  const fallbackClub = {
    ...customClub,
    crest: { ...customClub.crest, customSvg: 'texto-invalido' }
  };
  const fbSvg = renderCrest(fallbackClub, 24);
  if (!fbSvg || !fbSvg.includes('<clipPath') || fbSvg.includes('undefined')) {
    errors.push('[SVG Próprio] Fallback automático para escudo procedural falhou.');
  }

  // 4. Fluxo de criação de universo com clube customizado + simulação de 1 temporada completa
  const created = createUniverseWithCustomClub(customClub, 45);
  const customState = created.state;
  const injected = customState.clubs.find(c => c.id === created.injectedClubId);
  if (!injected || injected.name !== 'Clube Teste SVG' || !injected.crest.customSvg) {
    errors.push('[Upload Clube] Injeção do clube customizado no novo universo falhou.');
    return false;
  }
  if (customState.needsClubSelection !== true) {
    errors.push('[Upload Clube] Novo universo não marcou needsClubSelection = true.');
  }

  const packCheck = validateLeaguePack80(customState.clubs);
  if (!packCheck.ok) {
    errors.push(`[Pack Liga] Validação de pack de 80 clubes falhou: ${packCheck.errors.join(' | ')}`);
  }

  while (customState.dateIndex < customState.calendar.length) {
    executeCurrentDate(customState);
  }
  validateDivisionsIntegrity(customState, errors, 'CustomClub-1');
  validateLeagueTables(customState, errors, 'CustomClub-1');
  validateKnockouts(customState, errors, 'CustomClub-1');

  return true;
}

function validateSaveMigration(errors) {
  const base80 = createNewUniverse(null, { needsClubSelection: false });

  // 1. Testa migração de save v4 (80 clubes) -> v5 incluindo re-sanitização de customSvg inseguro
  const mockV4 = structuredClone(base80);
  mockV4.saveVersion = 4;
  delete mockV4.needsClubSelection;
  mockV4.clubs[0].crest.customSvg = '<svg viewBox="0 0 40 40"><script>evil()</script><circle cx="20" cy="20" r="15" fill="#d90429"/></svg>';

  const migratedV4 = migrateState(mockV4);
  if (!migratedV4 || migratedV4.saveVersion !== CURRENT_SAVE_VERSION) {
    errors.push(`[Migração] v4 -> v${CURRENT_SAVE_VERSION} falhou na versão (${migratedV4?.saveVersion}).`);
    return false;
  }
  if (migratedV4.needsClubSelection !== false) {
    errors.push('[Migração] Save migrado v4 -> v5 não deve forçar seleção inicial.');
  }
  if (!migratedV4.clubs[0].crest.customSvg || migratedV4.clubs[0].crest.customSvg.toLowerCase().includes('<script')) {
    errors.push('[Migração] Re-sanitização de customSvg na migração v4 -> v5 falhou.');
  }

  // 2. Testa migração de save legado v3 (32 clubes) -> v5 (preservando 32 clubes jogáveis)
  const legacyClubs = [0, 1, 2, 3].flatMap(div =>
    base80.clubs.filter(c => c.div === div).slice(0, 8)
  );
  const mockV3Legacy = {
    saveVersion: 3,
    year: 2029,
    dateIndex: 0,
    followedClubId: legacyClubs[0].id,
    config: {
      divisions: [
        { id: 0, key: 'serieA', name: 'Série A', shortName: 'A', clubCount: 8, promoteCount: 0, relegateCount: 2, targetStr: 80, rankDivBonus: 400 },
        { id: 1, key: 'serieB', name: 'Série B', shortName: 'B', clubCount: 8, promoteCount: 2, relegateCount: 2, targetStr: 71, rankDivBonus: 220 },
        { id: 2, key: 'serieC', name: 'Série C', shortName: 'C', clubCount: 8, promoteCount: 2, relegateCount: 2, targetStr: 62, rankDivBonus: 110 },
        { id: 3, key: 'serieD', name: 'Série D', shortName: 'D', clubCount: 8, promoteCount: 2, relegateCount: 0, targetStr: 53, rankDivBonus: 50 }
      ],
      hasCup: true,
      hasSupercup: true
    },
    calendar: [],
    clubs: structuredClone(legacyClubs),
    leagues: [{ div: 0, name: 'Série A', clubIds: legacyClubs.slice(0, 8).map(c => c.id), rounds: [], table: {} }],
    cup: { stages: LEGACY_CUP_STAGE_NAMES.map(name => ({ name, matches: [] })), championId: null, runnerUpId: null, clubProgress: {} },
    supercup: { homeId: null, awayId: null, isNeutral: true, played: false, events: [] },
    headlines: [],
    history: [],
    records: { maxPoints: null, biggestWin: null }
  };

  const migratedLegacy = migrateState(mockV3Legacy);
  if (!migratedLegacy || migratedLegacy.saveVersion !== CURRENT_SAVE_VERSION) {
    errors.push(`[Migração] v3 legado -> v${CURRENT_SAVE_VERSION} falhou na versão (${migratedLegacy?.saveVersion}).`);
    return false;
  }
  if (migratedLegacy.clubs.length !== 32 || migratedLegacy.cup.format !== '32-5') {
    errors.push(`[Migração] Save legado de 32 clubes foi corrompido (clubes=${migratedLegacy.clubs.length}, format=${migratedLegacy.cup?.format}).`);
    return false;
  }

  // 3. Testa migração de save v2 (escudo básico) -> v5
  const mockV2 = structuredClone(mockV3Legacy);
  mockV2.saveVersion = 2;
  mockV2.clubs = mockV2.clubs.map(c => ({
    ...c,
    crest: { shape: 'shield', c1: c.crest.c1, c2: c.crest.c2, pat: 'stripes' }
  }));

  const migratedV2 = migrateState(mockV2);
  if (!migratedV2 || migratedV2.saveVersion !== CURRENT_SAVE_VERSION) {
    errors.push(`[Migração] v2 -> v${CURRENT_SAVE_VERSION} falhou na versão.`);
    return false;
  }
  for (const club of migratedV2.clubs) {
    if (!club.crest || !club.crest.c3 || !club.crest.symbol || !club.crest.textMode || !club.crest.borderColor) {
      errors.push(`[Migração] Clube ${club.name} não foi normalizado na migração v2 -> v${CURRENT_SAVE_VERSION}.`);
      return false;
    }
  }

  return true;
}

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
  const cupFormat = getCupFormat(state);

  if (!validIds.has(state.cup.championId)) {
    errors.push(`[Temp ${seasonNum}] Campeão da Copa inválido: ${state.cup.championId}.`);
  }

  if (state.cup.stages.length !== cupFormat.stageCount) {
    errors.push(`[Temp ${seasonNum}] Número de fases da Copa = ${state.cup.stages.length} (esperado ${cupFormat.stageCount}).`);
  }

  if (cupFormat.mode === '80-7') {
    const expectedMatchCounts = [32, 16, 16, 8, 4, 2, 1];
    const seededSet = new Set(state.cup.seededSerieAIds || []);
    const promotedSet = new Set(state.cup.promotedSerieAIds || []);

    if (seededSet.size !== 16 || promotedSet.size !== 4) {
      errors.push(`[Temp ${seasonNum}] Grupos de entrada da Copa inválidos (seeded=${seededSet.size}, promoted=${promotedSet.size}).`);
    }

    const stage0Participants = new Set();
    state.cup.stages[0].matches.forEach(m => {
      stage0Participants.add(m.homeId);
      stage0Participants.add(m.awayId);
    });
    if (stage0Participants.size !== 64) {
      errors.push(`[Temp ${seasonNum}] 1ª Fase da Copa teve ${stage0Participants.size} clubes (esperado 64).`);
    }
    for (const id of seededSet) {
      if (stage0Participants.has(id)) {
        errors.push(`[Temp ${seasonNum}] Clube remanescente da Série A (id=${id}) entrou indevidamente na 1ª Fase.`);
      }
    }
    for (const id of promotedSet) {
      if (!stage0Participants.has(id)) {
        errors.push(`[Temp ${seasonNum}] Clube recém-promovido à Série A (id=${id}) ausente da 1ª Fase.`);
      }
    }

    state.cup.stages.forEach((stage, sIdx) => {
      if (stage.matches.length !== expectedMatchCounts[sIdx]) {
        errors.push(`[Temp ${seasonNum}] ${stage.name} teve ${stage.matches.length} confrontos (esperado ${expectedMatchCounts[sIdx]}).`);
      }

      const isFinal = sIdx === CUP_STAGE_NAMES.length - 1;
      const isStage3 = sIdx === 2;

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
        } else if (isStage3) {
          if (m.isNeutral) {
            errors.push(`[Temp ${seasonNum}] Fase 3 da Copa marcada indevidamente como campo neutro.`);
          }
          if (!seededSet.has(m.homeId)) {
            errors.push(`[Temp ${seasonNum}] Regra da Fase 3 violada: mandante id=${m.homeId} não é remanescente da Série A.`);
          }
          if (seededSet.has(m.awayId)) {
            errors.push(`[Temp ${seasonNum}] Regra da Fase 3 violada: dois remanescentes da Série A se enfrentaram na Fase 3.`);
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
  }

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
  const simState = createNewUniverse(null, { needsClubSelection: false });
  const errors = [];
  const initialAvgStr = getAverageStrengthsByDiv(simState);

  const crestsChecked = validateCrestsAndCatalogIntegrity(simState, errors);
  const customSvgOk = validateCustomSvgAndLeagueUpload(errors);
  const migrationOk = validateSaveMigration(errors);

  if (simState.calendar.length !== 46) {
    errors.push(`[Calendário] Esperadas 46 datas para universo de 80 clubes, encontradas ${simState.calendar.length}.`);
  }

  let peakJsonKB = 0;

  for (let s = 1; s <= seasons; s++) {
    validateDivisionsIntegrity(simState, errors, s);

    while (simState.dateIndex < simState.calendar.length) {
      executeCurrentDate(simState);
    }

    validateLeagueTables(simState, errors, s);
    validateKnockouts(simState, errors, s);

    if (s === seasons) {
      peakJsonKB = Number((JSON.stringify(simState).length / 1024).toFixed(1));
    }

    advanceToNextSeason(simState);
    validateDivisionsIntegrity(simState, errors, `${s}->${s + 1}`);
  }

  const finalAvgStr = getAverageStrengthsByDiv(simState);

  if (peakJsonKB > 2500) {
    errors.push(`[Storage] Tamanho serializado após ${seasons} temporadas excedeu limite seguro (${peakJsonKB} KB > 2500 KB).`);
  }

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

  console.group(`⚽ GolManager Diagnostics (80 Clubes • v5) — ${seasons} temporadas (${elapsedMs} ms) — ${passed ? '✅ APROVADO' : '❌ FALHOU'}`);
  console.table([
    {
      Teste: 'Catálogo, Escudos & Contraste (Dark/Light)',
      Resultado: `${crestsChecked} clubes únicos (SVG 24px/18px + WCAG >= 3.0)`,
      Meta: '80 clubes 100% válidos'
    },
    {
      Teste: 'SVG Próprio (XSS, IDs, <style>, Fallback & Upload)',
      Resultado: customSvgOk ? 'OK (sanitização, isolamento e temporada customizada)' : 'FALHOU',
      Meta: 'Zero XSS / zero colisão'
    },
    {
      Teste: 'Copa 7 Fases (64→32→16+16A→Oit→Qua→Semi→Final)',
      Resultado: `${seasons} edições validadas (Fase 3: 100% remanescentes Série A em casa)`,
      Meta: 'Zero violações de regra'
    },
    {
      Teste: `Tamanho no localStorage (Pico pós-${seasons} temps)`,
      Resultado: `${peakJsonKB} KB (~${(peakJsonKB * 2 / 1024).toFixed(2)} MB em UTF-16)`,
      Meta: '< 2500 KB'
    },
    {
      Teste: `Migração de Save (v2/v3/v4 → v${CURRENT_SAVE_VERSION})`,
      Resultado: migrationOk ? `OK (legado 32 preservado, saveVersion = ${CURRENT_SAVE_VERSION})` : 'FALHOU',
      Meta: `saveVersion = ${CURRENT_SAVE_VERSION}`
    },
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
    console.log('✅ Todos os critérios de integridade (80 clubes, 38 rodadas, Copa 7 fases, SVG próprio, upload de clube, storage, migração v5 e calibração) passaram sem erros.');
  } else {
    console.error(`❌ ${errors.length} erro(s) encontrado(s):`);
    errors.slice(0, 20).forEach(err => console.error('  •', err));
  }
  console.groupEnd();

  return {
    passed,
    seasons,
    elapsedMs,
    crestsChecked,
    customSvgOk,
    peakJsonKB,
    migrationOk,
    initialAvgStr,
    finalAvgStr,
    stats,
    errors
  };
}