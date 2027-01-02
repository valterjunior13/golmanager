/* ==========================================================================
   A PARTIDA DO JOGADOR EM CAMPO (Sprint 19.2)
   Liga a simulação (js/match-sim.js) à sessão do motor (js/engine.js). O motor diz o ritmo: força, postura,
   cansaço e expulsões. O campo decide o resto: cada gol, defesa e cartão sai de uma jogada.
   Módulo puro, sem DOM e sem Math.random depois de sorteada a semente.
   ========================================================================== */

import { ENGINE_CONFIG, SCORER_NAMES } from './config.js';
import { advanceSessionMinute, computeMinuteLambdas, maybeEmitTacticalHint } from './engine.js';
import { getMatchFlow } from './match-flow.js';
import { createDraw } from './match-sim-core.js';
import { createMatchSim, getFrame, getHold } from './match-sim.js';
import { FIELD } from './visor-ground.js';

const MAX_REDS = 2;
/** Trecho guardado para o replay, em passos antes e depois do lance. */
const CLIPS = {
  goal: { before: 165, after: 85 }, chance: { before: 100, after: 50 },
  yellow_card: { before: 130, after: 50 }, red_card: { before: 130, after: 75 }
};
/** Letreiros do campo: quanto duram, em passos, e quem não cede o lugar a um menos importante. */
const NOTES = {
  goal: { length: 90, rank: 3 }, red_card: { length: 75, rank: 3 }, yellow_card: { length: 57, rank: 2 },
  save: { length: 48, rank: 1 }, woodwork: { length: 48, rank: 1 }, line: { length: 52, rank: 1 },
  wide: { length: 45, rank: 1 },
  corner: { length: 50, rank: 0 }, throwIn: { length: 45, rank: 0 }, goalKick: { length: 45, rank: 0 },
  freeKick: { length: 50, rank: 0 }, penalty: { length: 70, rank: 2 }, advantage: { length: 50, rank: 1 },
  stall: { length: 70, rank: 1 }, keeper_up: { length: 80, rank: 1 }, care: { length: 80, rank: 1 },
  fire: { length: 80, rank: 2 }, bust: { length: 80, rank: 2 },
  fulltime: { length: Infinity, rank: 9 }
};
const MAX_BEFORE = Math.max(...Object.values(CLIPS).map(({ before }) => before));
/** Trecho do replay automático do gol, em passos antes e depois de a bola entrar. */
const REPLAY = { before: 95, after: 38 };
/** Memória da leitura de Pressão, em passos. */
const PRESSURE_TICKS = 360;

/** O que o banco do jogador muda na partida. */
const readBench = ({ tactic, orders = [], teamTalk = null }) => ({ tactic, orders, teamTalk });

/** Doze nomes diferentes: cada jogador tem o seu do começo ao fim. */
function drawNames(seed) {
  const draw = createDraw(seed ^ 0x5bd1e995);
  const pool = [...new Set(SCORER_NAMES)];
  const take = () => pool.splice(Math.floor(draw() * pool.length), 1)[0];
  return { home: Array.from({ length: 6 }, take), away: Array.from({ length: 6 }, take) };
}

/** Jeitos que valem mais que o lugar do chute, e o tipo de gol que cada um narra. */
const STYLE_KINDS = { chip: 'chip', tunnel: 'keeper_error', slip: 'keeper_error' };
const FINISH_KINDS = { volley: 'volley', dive: 'diving_header', bike: 'bicycle' };
const BUILD_KINDS = { cutback: 'cutback', oneTwo: 'one_two', scramble: 'scramble' };

/** Cenas que não são chance, mas que a emissora comenta e o letreiro anuncia. */
const SCENES = { advantage: 'advantage', stall: 'stall', keeperUp: 'keeper_up' };

function getGoalKind({ shot, origin, isCounter, isOwn }) {
  if (isOwn) return { kind: 'own_goal' };
  if (shot.isPenalty) return { kind: 'penalty' };
  if (STYLE_KINDS[shot.style]) return { kind: STYLE_KINDS[shot.style], take: shot.style };
  if (FINISH_KINDS[shot.finish]) return { kind: FINISH_KINDS[shot.finish] };
  if (shot.isHeader) return { kind: 'header', take: origin === 'corner' ? 'corner' : 'cross' };
  if (BUILD_KINDS[shot.how]) return { kind: BUILD_KINDS[shot.how] };
  if (isCounter) return { kind: 'counter' };
  return { kind: shot.gap > FIELD.box ? 'long_shot' : 'placed' };
}

/** Letreiro do lance: o do evento ou o da reposição. */
function getNoteName({ type }, event) {
  if (!event) return type;
  return ['chance', 'scene'].includes(event.type) ? event.kind : event.type;
}

const pickStart = ({ minute, hg, ag, redHome, redAway }) => ({
  minute, score: { home: hg, away: ag }, reds: { home: redHome, away: redAway }
});

/**
 * Partida em campo de uma sessão. Começa do minuto e do placar em que a sessão estiver.
 * `changes` é o que o banco já mudou, [passo, { tactic, orders, teamTalk }], ou [passo, postura] até a v1.53.0: só restoreMatchField as usa. `wish`: lance raro que o Painel
 * Dev quer ver.
 */
export function createMatchField(session, { seed = Math.floor(Math.random() * 2 ** 31), changes = [], wish = null } = {}) {
  const origin = structuredClone(session);
  const names = drawNames(seed);
  const history = [];
  const pending = [...changes];
  const clips = new Map();
  const recording = [];
  const frames = []; // os últimos instantes, para começar o replay antes do lance
  let ticks = 0;
  let rest = 0;
  let seen = null;
  let note = null; // o letreiro no ar
  let bench = readBench(session);
  let read = 0; // lances da simulação já contados
  const redChance = { home: 1, away: 1 };
  if (session.userSide) redChance[session.userSide] = session.redCardMult ?? 1;

  const sim = createMatchSim(seed, {
    maxGoals: ENGINE_CONFIG.maxGoalsPerTeam, maxReds: MAX_REDS, redChance, wish,
    start: session.minute > 0 ? pickStart(session) : null,
    getFlow: () => getMatchFlow(session),
    getPace: () => {
      const { lH, lA } = computeMinuteLambdas(session);
      return { home: lH, away: lA };
    }
  });
  const { state } = sim;
  frames.push(getFrame(state));

  const getName = player => names[player.side][player.n];

  /** Anota a chance na sessão, com os nomes que a tela da partida já usa. */
  function countChance(side, kind) {
    const suffix = side === 'home' ? 'Home' : 'Away';
    session[`chances${suffix}`] += 1;
    if (kind === 'woodwork') session[`woodwork${suffix}`] += 1;
    if (kind === 'save') session[`saves${suffix}`] += 1;
  }

  /** Traduz um lance do campo em evento da partida. A maioria (lateral, passe, corte) só se vê. */
  function toEvent(entry) {
    const { type, side, by } = entry;
    const min = session.minute;
    const suffix = side === 'home' ? 'Home' : 'Away';
    if (type === 'goal') {
      const actor = getName(by);
      const scorer = entry.isOwn ? `${actor} (contra)` : actor;
      session[side === 'home' ? 'hg' : 'ag'] += 1;
      session.events.push({ side, min, scorer });
      const tally = session.events.filter(event => event.side === side && event.scorer === scorer).length;
      return { type: 'goal', side, min, scorer, actor, tally, hg: session.hg, ag: session.ag, ...getGoalKind(entry) };
    }
    const chance = { save: 'save', post: 'woodwork', wide: 'wide', lineClearance: 'line' }[type];
    if (chance) {
      countChance(by.side, chance);
      return {
        type: 'chance', side: by.side, min, actor: getName(by), kind: chance, take: entry.take, isOver: entry.isOver
      };
    }
    if (type === 'yellow') {
      session[`yellow${suffix}`] += 1;
      (session.cards ??= []).push({ min, side, isRed: false, actor: getName(by) });
      return { type: 'yellow_card', side, min, actor: getName(by) };
    }
    if (type === 'red' || type === 'second') {
      session[`red${suffix}`] += 1;
      (session.cards ??= []).push({ min, side, isRed: true, actor: getName(by) });
      return { type: 'red_card', side, min, actor: getName(by), isSecondYellow: type === 'second' };
    }
    if (type === 'care') return { type: 'scene', kind: 'care', side, min, actor: getName(by), take: entry.take };
    if (SCENES[type]) return { type: 'scene', kind: SCENES[type], side, min, actor: by && getName(by) };
    return type === 'halftime' ? { type: 'halftime', min: 45 } : null;
  }

  /** Guarda o trecho do campo em volta do lance. O corte antes dele fica de fora. */
  function record(event) {
    const span = CLIPS[event.type];
    if (!span) return;
    const { cutAt } = frames.at(-1);
    const list = frames.slice(-span.before).filter(frame => frame.cutAt === cutAt);
    clips.set(ticks, { list, hitAt: list.length, end: ticks + span.after, cutAt });
    recording.push(clips.get(ticks));
    event.clip = ticks;
  }

  function showNote(name, details) {
    const { length, rank } = NOTES[name];
    if (note && note.until > state.time && note.rank > rank) return;
    note = { name, rank, at: state.time, until: state.time + length, ...details };
  }

  function keepFrame() {
    const frame = getFrame(state);
    frame.note = note && note.until >= state.time ? note : null;
    frames.push(frame);
    if (frames.length > MAX_BEFORE + 1) frames.shift();
    for (const clip of [...recording]) {
      const isOver = ticks > clip.end || frame.cutAt !== clip.cutAt;
      if (isOver) recording.splice(recording.indexOf(clip), 1);
      else clip.list.push(frame);
    }
  }

  /** Quem tem a bola e onde ela está, alisados: é a Pressão que se vê em campo. */
  function readPressure() {
    const { side, advance } = getHold(state);
    const now = (side === 'home' ? 50 : 0) + advance * 50;
    seen ??= getMatchFlow(session).home.possession * 100;
    seen += (now - seen) * (1 - Math.exp(-1 / PRESSURE_TICKS));
  }

  /** Repete o que o banco mudou neste passo, na partida refeita, e anota o que ele mudou agora. */
  function followBench() {
    while (pending[0]?.[0] === ticks) {
      const [, change] = pending.shift();
      Object.assign(session, typeof change === 'string' ? { tactic: change } : structuredClone(change));
    }
    const now = readBench(session);
    if (JSON.stringify(now) === JSON.stringify(bench)) return;
    bench = now;
    history.push([ticks, structuredClone(now)]);
  }

  /** Um passo do campo, com os eventos que ele trouxe. */
  function step() {
    const events = [];
    followBench();
    const lastMinute = state.isSecondHalf ? 90 : 45;
    const minute = Math.min(lastMinute, Math.floor(state.minute) + 1);
    if (session.minute < minute) {
      for (const event of advanceSessionMinute(session)) {
        events.push(event);
        if (event.type === 'all_in' && event.kind !== 'over') showNote(event.kind, { side: event.side, min: event.min });
      }
      const hint = maybeEmitTacticalHint(session);
      if (hint) events.push(hint);
    }
    sim.step();
    ticks += 1;
    if (!state.halftime && !state.fulltime) readPressure();
    for (; read < state.log.length; read++) {
      const entry = state.log[read];
      const event = toEvent(entry);
      if (event) {
        record(event);
        events.push(event);
      }
      const name = getNoteName(entry, event);
      if (!NOTES[name]) continue;
      showNote(name, {
        side: event?.side ?? entry.side, actor: event?.scorer ?? event?.actor, min: session.minute, take: entry.take, kind: event?.kind
      });
    }
    if (state.fulltime && note?.name !== 'fulltime') showNote('fulltime', { hg: session.hg, ag: session.ag });
    keepFrame();
    return events;
  }

  const isStopped = () => sim.isWaitingSecondHalf();

  const field = {
    /** Anda o tempo pedido, em passos de 1/30 de segundo, e devolve os eventos. Para no intervalo. */
    advance(amount) {
      const events = [];
      rest += amount;
      while (rest >= 1 && !isStopped()) {
        rest -= 1;
        const wasOver = Boolean(state.fulltime);
        events.push(...step());
        if (state.fulltime && !wasOver) break; // quem chamou encerra a partida antes de o campo seguir
      }
      if (isStopped()) rest = 0;
      return events;
    },
    /** Joga o que falta de uma vez, sem intervalo. */
    finish() {
      const events = [];
      while (!state.fulltime) {
        if (isStopped()) sim.startSecondHalf();
        events.push(...step());
      }
      rest = 0;
      return events;
    },
    startSecondHalf() {
      if (isStopped()) sim.startSecondHalf();
    },
    isHalftime: isStopped,
    isOver: () => Boolean(state.fulltime),
    getWinner: () => state.fulltime?.winner ?? null,
    /** Os dois instantes entre os quais o visor desenha, e quanto já passou do primeiro para o segundo. */
    getMoment: () => ({ from: frames.at(-2) ?? frames.at(-1), to: frames.at(-1), blend: Math.min(1, rest) }),
    getClip: id => clips.get(id)?.list ?? null,
    /** O gol, da jogada até a rede, para o replay automático. */
    getReplay(id) {
      const clip = clips.get(id);
      return clip ? clip.list.slice(Math.max(0, clip.hitAt - REPLAY.before), clip.hitAt + REPLAY.after) : null;
    },
    /** A festa do gol está no fim, e o corte para o meio-campo vem a seguir? */
    isPartyEnding: () => Boolean(state.party) && state.time >= state.party.until - 2,
    /** Números da partida, por lado. O motor não conta o gol como chance: aqui, toda finalização conta. */
    getStats() {
      const { events, chancesHome, chancesAway, savesHome, savesAway, yellowHome, yellowAway, redHome, redAway } = session;
      const { held } = state.stats;
      const home = Math.round((100 * (held.home || 1)) / ((held.home || 1) + (held.away || 1)));
      const countGoals = side => events.filter(event => event.side === side && !event.scorer.endsWith('(contra)')).length;
      return {
        possession: { home, away: 100 - home },
        shots: { home: chancesHome + countGoals('home'), away: chancesAway + countGoals('away') },
        // A sessão guarda a defesa do lado de quem chutou
        saves: { home: savesAway, away: savesHome },
        cards: { home: yellowHome + redHome, away: yellowAway + redAway }
      };
    },
    /** Pressão da casa, de 0 a 100: metade é o que se viu, e metade, o que as posturas pedem agora. */
    getPressure() {
      const asked = getMatchFlow(session).home.possession * 100;
      return Math.round(Math.max(0, Math.min(100, ((seen ?? asked) + asked) / 2)));
    },
    /** O que basta para refazer a partida igual, no mesmo navegador. */
    save() {
      followBench(); // com o jogo parado, a mudança ainda não entrou num passo
      return { seed, ticks, origin, changes: [...history, ...pending], isSecondHalf: state.isSecondHalf };
    }
  };
  /** Passa a escrever noutra sessão com os mesmos números: a que veio do F5, com frases e textos já mostrados. */
  const adopt = other => {
    session = other;
  };
  return { ...field, adopt, followBench };
}

const isSameMoment = (a, b) => ['minute', 'hg', 'ag', 'redHome', 'redAway', 'tactic'].every(key => a[key] === b[key])
  && a.rival?.tactic === b.rival?.tactic && JSON.stringify(readBench(a)) === JSON.stringify(readBench(b));

/**
 * Refaz a partida depois do F5, repetindo as mesmas trocas de postura e ordens nos mesmos passos. Devolve null se o
 * resultado não bater (navegador atualizado no meio do jogo, ou partida de uma versão anterior).
 */
export function restoreMatchField(session, saved) {
  if (!saved?.origin || !(saved.ticks >= 0)) return null;
  const replayed = structuredClone(saved.origin);
  const field = createMatchField(replayed, saved);
  for (let left = saved.ticks; left > 0; left--) {
    if (field.isHalftime()) field.startSecondHalf();
    field.advance(1);
  }
  if (saved.isSecondHalf) field.startSecondHalf();
  field.followBench();
  if (!isSameMoment(replayed, session)) return null;
  // Partida interrompida antes da v1.57.0 não trazia os nomes dos cartões
  session.cards ??= replayed.cards;
  field.adopt(session);
  return field;
}
