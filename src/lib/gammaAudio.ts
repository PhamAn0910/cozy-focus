// 40Hz focus sound: a low tone over soft cabin hum, both pulsing 40 times a second.

export interface GammaSound {
  setVolume: (percent: number) => void;
  stop: () => void;
}

const FADE_SECONDS = 0.4;
// Hearing is roughly logarithmic, so square the slider. 100% stays below clipping.
const toGain = (percent: number) => (percent / 100) ** 2;

function createHum(ctx: BaseAudioContext): AudioBufferSourceNode {
  const seconds = 8;
  const overlap = ctx.sampleRate; // crossfade the last second into the first, so the loop has no click
  const length = seconds * ctx.sampleRate;
  const raw = new Float32Array(length + overlap);
  let level = 0;
  for (let i = 0; i < raw.length; i++) {
    level = (level + 0.02 * (Math.random() * 2 - 1)) / 1.02;
    raw[i] = level * 3.5;
  }
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    const mix = Math.min(1, i / overlap);
    data[i] = i < overlap ? raw[i] * Math.sqrt(mix) + raw[length + i] * Math.sqrt(1 - mix) : raw[i];
  }
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  return source;
}

/** Builds the sound on any context, which also lets it be rendered offline and measured. */
export function buildGamma(ctx: BaseAudioContext, volume: number) {
  const tone = ctx.createOscillator();
  tone.frequency.value = 220;
  const toneLevel = ctx.createGain();
  toneLevel.gain.value = 0.36;

  const hum = createHum(ctx);
  const humLevel = ctx.createGain();
  humLevel.gain.value = 0.6;

  // The pulse swings between 0.3 and 1.0. It sits before the volume, so 0% is silent.
  const pulsed = ctx.createGain();
  pulsed.gain.value = 0.65;
  const pulse = ctx.createOscillator();
  pulse.frequency.value = 40;
  const pulseDepth = ctx.createGain();
  pulseDepth.gain.value = 0.35;
  pulse.connect(pulseDepth).connect(pulsed.gain);

  const master = ctx.createGain();
  master.gain.setValueAtTime(0, ctx.currentTime);
  master.gain.linearRampToValueAtTime(toGain(volume), ctx.currentTime + FADE_SECONDS);

  tone.connect(toneLevel).connect(pulsed);
  hum.connect(humLevel).connect(pulsed);
  pulsed.connect(master).connect(ctx.destination);
  [tone, hum, pulse].forEach((node) => node.start());
  return master;
}

export function startGamma(volume: number): GammaSound {
  const ctx = new AudioContext();
  const master = buildGamma(ctx, volume);
  const glideTo = (gain: number, seconds: number) => {
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setTargetAtTime(gain, ctx.currentTime, seconds / 4);
  };
  return {
    setVolume: (percent) => glideTo(toGain(percent), 0.1),
    stop: () => {
      glideTo(0, FADE_SECONDS);
      setTimeout(() => void ctx.close(), FADE_SECONDS * 1500);
    },
  };
}
