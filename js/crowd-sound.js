/* ==========================================================================
   SOM DA TORCIDA (Sprint 23.3)
   Murmúrio contínuo e reações aos lances, sintetizados na hora, sem arquivo de áudio. Cada torcida soa conforme a sua
   lotação (js/attendance.js). Só produz som: não conhece a tela, não usa Math.random e não mexe no resultado.
   ========================================================================== */

/** Volume de cada nível de lotação, do Quase vazio ao Lotado. */
const LEVEL_GAIN = [0.1, 0.27, 0.5, 0.75, 1];
/** Quantas pessoas se distinguem no murmúrio: poucas soam como conversa solta; muitas, como massa. */
const LEVEL_TALKERS = [3, 9, 26, 70, 160];
/** Vozes que puxam cada reação, e quanto do tempo dela a torcida sustenta. */
const LEVEL_VOICES = [3, 5, 8, 11, 14];
const LEVEL_HOLD = [0.5, 0.65, 0.8, 0.9, 1];

const MURMUR_GAIN = 0.05;
const REACTION_GAIN = 0.16;
/** Volume do murmúrio em cada momento da partida. */
export const CROWD_MOODS = { play: 1, halftime: 0.55, over: 0, silent: 0 };

/** Jeito de cada reação: vozes em Hz (do começo ao fim), formantes da vogal, chiado da massa, volume de cada um e tempos em segundos. */
const REACTIONS = {
  roar: { pitch: [230, 410], glide: 1.12, formants: [700, 1150], hiss: [650, 1000], voiceGain: 1.5, hissGain: 1.1, attack: 0.14, seconds: 4.6 },
  groan: { pitch: [210, 330], glide: 0.68, formants: [330, 820], hiss: [480, 340], voiceGain: 2.6, hissGain: 0.3, attack: 0.09, seconds: 2 },
  boo: { pitch: [125, 200], glide: 0.94, formants: [300, 720], hiss: [360, 320], voiceGain: 2.8, hissGain: 0.28, attack: 0.3, seconds: 2.4 }
};

const MURMUR_SECONDS = 7;
/** Passo da conta de quem está falando, em segundos. */
const TALK_STEP = 0.01;

/** Números que parecem sorteados e são sempre os mesmos: o sorteio do jogo não pode ser gasto aqui. */
function createNoise(seed) {
  let value = seed;
  return () => {
    value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

/** Quanto se fala em cada instante, em torno de 1. O fim emenda no começo. */
function createTalk(talkers, noise) {
  const steps = Math.round(MURMUR_SECONDS / TALK_STEP);
  const talk = new Float32Array(steps);
  for (let i = 0; i < talkers; i++) {
    let at = noise() * steps;
    const end = at + steps;
    while (at < end) {
      const length = 10 + noise() * 22;
      const strength = 0.4 + noise() * 0.6;
      for (let step = 0; step < length; step++) talk[Math.floor(at + step) % steps] += strength * Math.sin((Math.PI * step) / length);
      // De vez em quando, a pessoa se cala por mais tempo
      at += length + noise() * (noise() < 0.25 ? 130 : 12);
    }
  }
  const average = talk.reduce((sum, value) => sum + value, 0) / steps;
  return talk.map(value => value / average);
}

/** Chiado macio (mais grave que agudo), modulado pelas conversas. */
function createMurmurBuffer(ctx, talkers, seed) {
  const noise = createNoise(seed);
  const talk = createTalk(talkers, noise);
  const { sampleRate } = ctx;
  const length = Math.round(MURMUR_SECONDS * sampleRate);
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);
  let soft = 0;
  for (let i = 0; i < length; i++) {
    soft = soft * 0.94 + (noise() * 2 - 1) * 0.34;
    const at = i / sampleRate / TALK_STEP;
    const step = Math.floor(at);
    const now = talk[step % talk.length];
    data[i] = soft * (now + (talk[(step + 1) % talk.length] - now) * (at - step));
  }
  return buffer;
}

function createFilter(ctx, type, frequency, q = 0.7) {
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = frequency;
  filter.Q.value = q;
  return filter;
}

/** Saída de uma torcida: a visitante soa mais baixa e à esquerda, onde ela fica no estádio. */
function createSide(ctx, output, side, isNeutral) {
  const gain = ctx.createGain();
  gain.gain.value = isNeutral ? 0.75 : side === 'home' ? 1 : 0.5;
  if (ctx.createStereoPanner) {
    const panner = ctx.createStereoPanner();
    panner.pan.value = side === 'away' ? -0.55 : isNeutral ? 0.55 : 0.1;
    gain.connect(panner).connect(output);
  } else {
    gain.connect(output);
  }
  return gain;
}

/** Que torcida reage a um lance, e como: { kind, side } ou null. `ev` é o evento da partida, com `side` de quem o fez. */
export function getCrowdReaction({ type, kind, side }) {
  if (type === 'goal') return { kind: 'roar', side };
  if (type === 'chance') return ['save', 'woodwork', 'line', 'wide'].includes(kind) ? { kind: 'groan', side } : null;
  if (type === 'yellow_card' || type === 'red_card') return { kind: 'boo', side };
  return null;
}

/** Reação à cobrança da disputa de pênaltis. */
export const getKickReaction = ({ outcome, side }) => ({ kind: outcome === 'goal' ? 'roar' : 'groan', side });

/**
 * O som das duas torcidas de uma partida. `crowd`: { home, away }, de 0 a 4.
 * Começa em silêncio: setMood(momento) abre o murmúrio, react(reação) toca por cima, e stop() apaga tudo.
 */
export function createCrowdSound(ctx, { crowd, isNeutral = false }, output = ctx.destination) {
  const noise = createNoise(77);
  const master = ctx.createGain();
  const murmur = ctx.createGain();
  master.gain.value = 0;
  murmur.gain.value = 0;
  master.connect(output);
  const sides = {};
  const sources = [];
  const reacting = {};
  let mood = 'silent';

  for (const side of ['home', 'away']) {
    sides[side] = createSide(ctx, master, side, isNeutral);
    const level = crowd[side];
    const source = ctx.createBufferSource();
    source.buffer = createMurmurBuffer(ctx, LEVEL_TALKERS[level], side === 'home' ? 11 : 29);
    source.loop = true;
    const volume = ctx.createGain();
    volume.gain.value = LEVEL_GAIN[level] * MURMUR_GAIN * (isNeutral || side === 'home' ? 1 : 0.6);
    const low = createFilter(ctx, 'bandpass', 430);
    const high = createFilter(ctx, 'bandpass', 1050);
    const gate = ctx.createGain();
    source.connect(low).connect(volume);
    source.connect(high).connect(volume);
    volume.connect(gate).connect(sides[side]);
    murmur.connect(gate.gain);
    gate.gain.value = 0;
    source.start();
    sources.push(source);
  }
  // Um sinal constante passa pelo volume do murmúrio e abre as duas torcidas juntas
  const switchOn = ctx.createConstantSource();
  switchOn.connect(murmur);
  switchOn.start();
  sources.push(switchOn);

  const fade = (param, value, seconds) => param.setTargetAtTime(value, ctx.currentTime, seconds / 3);

  return {
    setMood(next) {
      if (next === mood) return;
      // Pausa e janela calam tudo na hora; no apito final, o murmúrio some aos poucos, e a última festa termina
      fade(master.gain, next === 'silent' ? 0 : 1, 0.25);
      fade(murmur.gain, CROWD_MOODS[next], next === 'over' ? 4 : mood === 'silent' ? 0.5 : 1.2);
      mood = next;
    },

    react({ kind, side }) {
      const look = REACTIONS[kind];
      const level = crowd[side];
      const start = ctx.currentTime;
      const seconds = look.seconds * LEVEL_HOLD[level];
      const end = start + seconds;
      const volume = ctx.createGain();
      volume.gain.setValueAtTime(0, start);
      volume.gain.linearRampToValueAtTime(LEVEL_GAIN[level] * REACTION_GAIN, start + look.attack);
      volume.gain.setTargetAtTime(0, start + look.attack + seconds * 0.3, seconds * 0.17);
      // Quem já estava reagindo emenda na reação nova
      const exit = ctx.createGain();
      volume.connect(exit).connect(sides[side]);
      if (reacting[side]) fade(reacting[side].gain, 0, 0.2);
      reacting[side] = exit;

      const voices = LEVEL_VOICES[level];
      const chorus = ctx.createGain();
      chorus.gain.value = (look.voiceGain * 0.5) / Math.sqrt(voices);
      look.formants.forEach((frequency, i) => chorus.connect(createFilter(ctx, 'bandpass', frequency, i ? 2.4 : 1.6)).connect(volume));
      for (let i = 0; i < voices; i++) {
        const voice = ctx.createOscillator();
        const from = look.pitch[0] + (look.pitch[1] - look.pitch[0]) * noise();
        const late = noise() * 0.16;
        voice.type = 'sawtooth';
        voice.frequency.setValueAtTime(from, start);
        voice.frequency.linearRampToValueAtTime(from * (1 + (look.glide - 1) * (0.7 + noise() * 0.6)), start + late + seconds * 0.6);
        voice.connect(chorus);
        voice.start(start + late);
        voice.stop(end + 0.1);
      }

      const hiss = ctx.createBufferSource();
      hiss.buffer = sources[side === 'home' ? 0 : 1].buffer;
      hiss.loop = true;
      const band = createFilter(ctx, 'bandpass', look.hiss[0], 0.6);
      band.frequency.linearRampToValueAtTime(look.hiss[1], start + seconds * 0.5);
      const hissVolume = ctx.createGain();
      hissVolume.gain.value = look.hissGain;
      hiss.connect(band).connect(hissVolume).connect(volume);
      hiss.start(start, noise() * MURMUR_SECONDS);
      hiss.stop(end + 0.1);
      hiss.onended = () => exit.disconnect();
    },

    stop() {
      fade(master.gain, 0, 0.3);
      sources.forEach(source => source.stop(ctx.currentTime + 0.6));
      sources[0].onended = () => master.disconnect();
    }
  };
}
