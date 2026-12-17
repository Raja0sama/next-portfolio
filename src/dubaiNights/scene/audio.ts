const BPM = 88;
const STEP_SECONDS = 60 / BPM / 2;
const CHORDS = [
  [45, 52, 55, 59, 64],
  [41, 48, 52, 57, 64],
  [36, 43, 48, 52, 59],
  [43, 50, 55, 59, 62],
];
const ARP_PATTERN = [0, 2, 4, 2, 3, 4, 2, 1];
// Semitones above the chord root, keyed by step within a two-bar phrase.
const BASS_PATTERN: Record<number, number> = { 0: 0, 6: 0, 10: 7, 14: 12 };
const LEAD_PATTERN = [4, 3, 4, 2, 4, 3, 1, 2];
// Each layer fades in across its [from, to] span of the build fraction.
const LAYER_SPANS = {
  arp: [0.05, 0.2],
  kick: [0.18, 0.34],
  hat: [0.32, 0.48],
  bass: [0.46, 0.62],
  lead: [0.6, 0.78],
  arrival: [0.88, 0.98],
} as const;
type Layer = keyof typeof LAYER_SPANS;
const MASTER_GAIN = 0.55;
const SCHEDULER_INTERVAL_MS = 30;
const MIN_NOTE_VOLUME = 0.002;

const midiToFrequency = (note: number) => 440 * Math.pow(2, (note - 69) / 12);

function layerLevel(layer: Layer, built: number): number {
  const [from, to] = LAYER_SPANS[layer];
  const t = Math.min(1, Math.max(0, (built - from) / (to - from)));
  return t * t * (3 - 2 * t);
}

function releaseWhenEnded(source: AudioScheduledSourceNode, ...nodes: AudioNode[]) {
  source.onended = () => {
    source.disconnect();
    nodes.forEach((node) => node.disconnect());
  };
}

export interface AudioEnvironment {
  altitude: number;
  inside: boolean;
  street: boolean;
  scrollSpeed: number;
  built: number;
}

export interface AudioEngine {
  toggle(): Promise<boolean>;
  whoosh(pan?: number, amount?: number): void;
  chime(): void;
  boom(): void;
  update(environment: AudioEnvironment): void;
  dispose(): void;
}

interface AudioGraph {
  ctx: AudioContext;
  master: GainNode;
  reverb: ConvolverNode;
  room: BiquadFilterNode;
  delayInput: GainNode;
  padFilter: BiquadFilterNode;
  padGain: GainNode;
  padVoices: OscillatorNode[][];
  sub: OscillatorNode;
  subGain: GainNode;
  shimmerGain: GainNode;
  shimmer: OscillatorNode[];
  halo: OscillatorNode[];
  haloGain: GainNode;
  noise: AudioBuffer;
  cityGain: GainNode;
  cityFilter: BiquadFilterNode;
  windGain: GainNode;
  humGain: GainNode;
  chord: number;
  nextStepTime: number;
  step: number;
  arpLevel: number;
  built: number;
  lastCarTime: number;
}

function createPinkNoise(ctx: AudioContext, seconds: number): AudioBuffer {
  const buffer = ctx.createBuffer(2, ctx.sampleRate * seconds, ctx.sampleRate);
  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < data.length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99765 * b0 + white * 0.099;
      b1 = 0.963 * b1 + white * 0.2965;
      b2 = 0.57 * b2 + white * 1.0526;
      data[i] = (b0 + b1 + b2 + white * 0.1848) * 0.16;
    }
  }
  return buffer;
}

function createImpulseResponse(ctx: AudioContext): AudioBuffer {
  const length = ctx.sampleRate * 3.8;
  const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let channel = 0; channel < 2; channel++) {
    const data = impulse.getChannelData(channel);
    for (let i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 2.8);
    }
  }
  return impulse;
}

function buildGraph(): AudioGraph {
  const ctx = new AudioContext();
  const now = ctx.currentTime;

  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.value = -20;
  compressor.ratio.value = 3;
  compressor.connect(ctx.destination);

  const master = ctx.createGain();
  master.gain.value = 0;
  master.connect(compressor);

  const reverb = ctx.createConvolver();
  reverb.buffer = createImpulseResponse(ctx);
  const reverbGain = ctx.createGain();
  reverbGain.gain.value = 0.5;
  reverb.connect(reverbGain).connect(master);

  // Everything "in the world" goes through this filter so it can be muffled indoors.
  const room = ctx.createBiquadFilter();
  room.type = "lowpass";
  room.frequency.value = 18000;
  room.connect(master);
  const reverbSend = ctx.createGain();
  reverbSend.gain.value = 0.6;
  room.connect(reverbSend).connect(reverb);

  const delay = ctx.createDelay(1.5);
  delay.delayTime.value = (60 / BPM) * 0.75;
  const feedback = ctx.createGain();
  feedback.gain.value = 0.36;
  const delayFilter = ctx.createBiquadFilter();
  delayFilter.type = "lowpass";
  delayFilter.frequency.value = 2400;
  const delayInput = ctx.createGain();
  delayInput.connect(delay);
  delay.connect(delayFilter).connect(feedback).connect(delay);
  delayFilter.connect(room);

  const padFilter = ctx.createBiquadFilter();
  padFilter.type = "lowpass";
  padFilter.frequency.value = 650;
  padFilter.Q.value = 0.8;
  const padGain = ctx.createGain();
  padGain.gain.value = 0;
  padFilter.connect(padGain).connect(room);

  const padLfo = ctx.createOscillator();
  padLfo.frequency.value = 0.06;
  const padLfoDepth = ctx.createGain();
  padLfoDepth.gain.value = 260;
  padLfo.connect(padLfoDepth).connect(padFilter.frequency);
  padLfo.start();

  const padVoices = CHORDS[0].map((note, voice) => {
    const voiceGain = ctx.createGain();
    voiceGain.gain.value = 0.045;
    voiceGain.connect(padFilter);
    const panner = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    return [-8, 8].map((detune, k) => {
      const osc = ctx.createOscillator();
      osc.type = "sawtooth";
      osc.frequency.value = midiToFrequency(note);
      osc.detune.value = detune + (voice - 2) * 1.5;
      if (panner && k === 0) {
        osc.connect(panner);
        panner.pan.value = (voice - 2) * 0.3;
        panner.connect(voiceGain);
      } else {
        osc.connect(voiceGain);
      }
      osc.start();
      return osc;
    });
  });

  const sub = ctx.createOscillator();
  sub.type = "sine";
  sub.frequency.value = midiToFrequency(33);
  const subGain = ctx.createGain();
  subGain.gain.value = 0;
  sub.connect(subGain).connect(room);
  sub.start();

  const shimmerGain = ctx.createGain();
  shimmerGain.gain.value = 0;
  shimmerGain.connect(reverb);
  const shimmer = [0, 1, 2].map((k) => {
    const osc = ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.value = midiToFrequency(CHORDS[0][k + 2] + 24);
    osc.detune.value = (k - 1) * 6;
    const gain = ctx.createGain();
    gain.gain.value = 0.03;
    osc.connect(gain).connect(shimmerGain);
    osc.start();
    return osc;
  });

  const haloGain = ctx.createGain();
  haloGain.gain.value = 0;
  haloGain.connect(room);
  haloGain.connect(reverb);
  const halo = [-5, 5].map((detune) => {
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.value = midiToFrequency(CHORDS[0][4] + 12);
    osc.detune.value = detune;
    osc.connect(haloGain);
    osc.start();
    return osc;
  });

  const noise = createPinkNoise(ctx, 5);

  const city = ctx.createBufferSource();
  city.buffer = noise;
  city.loop = true;
  const cityFilter = ctx.createBiquadFilter();
  cityFilter.type = "lowpass";
  cityFilter.frequency.value = 420;
  const cityGain = ctx.createGain();
  cityGain.gain.value = 0;
  city.connect(cityFilter).connect(cityGain).connect(room);
  city.start();

  const wind = ctx.createBufferSource();
  wind.buffer = noise;
  wind.loop = true;
  wind.playbackRate.value = 0.7;
  const windFilter = ctx.createBiquadFilter();
  windFilter.type = "bandpass";
  windFilter.frequency.value = 900;
  windFilter.Q.value = 0.6;
  const windGain = ctx.createGain();
  windGain.gain.value = 0;
  wind.connect(windFilter).connect(windGain).connect(master);
  wind.start();

  const windLfo = ctx.createOscillator();
  windLfo.frequency.value = 0.11;
  const windLfoDepth = ctx.createGain();
  windLfoDepth.gain.value = 500;
  windLfo.connect(windLfoDepth).connect(windFilter.frequency);
  windLfo.start();

  const hum = ctx.createOscillator();
  hum.type = "sine";
  hum.frequency.value = 110;
  const humGain = ctx.createGain();
  humGain.gain.value = 0;
  hum.connect(humGain).connect(master);
  hum.start();

  return {
    ctx,
    master,
    reverb,
    room,
    delayInput,
    padFilter,
    padGain,
    padVoices,
    sub,
    subGain,
    shimmerGain,
    shimmer,
    halo,
    haloGain,
    noise,
    cityGain,
    cityFilter,
    windGain,
    humGain,
    chord: 0,
    nextStepTime: now + 0.1,
    step: 0,
    arpLevel: 0.2,
    built: 0,
    lastCarTime: 0,
  };
}

export function createAudioEngine(): AudioEngine {
  let graph: AudioGraph | null = null;
  let on = false;
  let disposed = false;
  let schedulerId: number | undefined;

  function setChord(g: AudioGraph, index: number, time: number) {
    const chord = CHORDS[index];
    g.padVoices.forEach((oscillators, voice) =>
      oscillators.forEach((osc) =>
        osc.frequency.setTargetAtTime(midiToFrequency(chord[voice]), time, 0.9)
      )
    );
    g.sub.frequency.setTargetAtTime(midiToFrequency(chord[0] - 12), time, 0.6);
    g.shimmer.forEach((osc, k) =>
      osc.frequency.setTargetAtTime(midiToFrequency(chord[k + 2] + 24), time, 1.2)
    );
    g.halo.forEach((osc) =>
      osc.frequency.setTargetAtTime(midiToFrequency(chord[4] + 12), time, 1.2)
    );
  }

  function pluck(g: AudioGraph, frequency: number, time: number, volume: number) {
    const { ctx } = g;
    const body = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const envelope = ctx.createGain();
    const lowpass = ctx.createBiquadFilter();
    body.type = "triangle";
    overtone.type = "sine";
    body.frequency.value = frequency;
    overtone.frequency.value = frequency * 2;
    lowpass.type = "lowpass";
    lowpass.frequency.setValueAtTime(3800, time);
    lowpass.frequency.exponentialRampToValueAtTime(700, time + 0.3);
    envelope.gain.setValueAtTime(0, time);
    envelope.gain.linearRampToValueAtTime(volume, time + 0.006);
    envelope.gain.exponentialRampToValueAtTime(0.0001, time + 0.55);
    const overtoneGain = ctx.createGain();
    overtoneGain.gain.value = 0.25;
    body.connect(lowpass);
    overtone.connect(overtoneGain).connect(lowpass);
    lowpass.connect(envelope);
    envelope.connect(g.room);
    envelope.connect(g.delayInput);
    body.start(time);
    overtone.start(time);
    body.stop(time + 0.6);
    overtone.stop(time + 0.6);
    releaseWhenEnded(body, overtone, overtoneGain, lowpass, envelope);
  }

  function kick(g: AudioGraph, time: number, volume: number) {
    const osc = g.ctx.createOscillator();
    const gain = g.ctx.createGain();
    osc.frequency.setValueAtTime(120, time);
    osc.frequency.exponentialRampToValueAtTime(40, time + 0.25);
    gain.gain.setValueAtTime(volume, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.35);
    osc.connect(gain).connect(g.room);
    osc.start(time);
    osc.stop(time + 0.4);
    releaseWhenEnded(osc, gain);
  }

  function hat(g: AudioGraph, time: number, volume: number, length: number) {
    const { ctx } = g;
    const source = ctx.createBufferSource();
    source.buffer = g.noise;
    const highpass = ctx.createBiquadFilter();
    highpass.type = "highpass";
    highpass.frequency.value = 7000;
    const envelope = ctx.createGain();
    envelope.gain.setValueAtTime(0, time);
    envelope.gain.linearRampToValueAtTime(volume, time + 0.002);
    envelope.gain.exponentialRampToValueAtTime(0.0001, time + length);
    source.connect(highpass).connect(envelope).connect(g.room);
    source.start(time, Math.random() * 4);
    source.stop(time + length + 0.02);
    releaseWhenEnded(source, highpass, envelope);
  }

  function bass(g: AudioGraph, frequency: number, time: number, volume: number, length: number) {
    const { ctx } = g;
    const osc = ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.value = frequency;
    const lowpass = ctx.createBiquadFilter();
    lowpass.type = "lowpass";
    lowpass.frequency.setValueAtTime(520, time);
    lowpass.frequency.exponentialRampToValueAtTime(180, time + length);
    const envelope = ctx.createGain();
    envelope.gain.setValueAtTime(0, time);
    envelope.gain.linearRampToValueAtTime(volume, time + 0.012);
    envelope.gain.exponentialRampToValueAtTime(0.0001, time + length);
    osc.connect(lowpass).connect(envelope).connect(g.room);
    osc.start(time);
    osc.stop(time + length + 0.05);
    releaseWhenEnded(osc, lowpass, envelope);
  }

  function lead(g: AudioGraph, frequency: number, time: number, volume: number) {
    const { ctx } = g;
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.value = frequency;
    const envelope = ctx.createGain();
    envelope.gain.setValueAtTime(0, time);
    envelope.gain.linearRampToValueAtTime(volume, time + 0.06);
    envelope.gain.exponentialRampToValueAtTime(0.0001, time + 1.9);
    osc.connect(envelope);
    envelope.connect(g.room);
    envelope.connect(g.reverb);
    osc.start(time);
    osc.stop(time + 2);
    releaseWhenEnded(osc, envelope);
  }

  function schedule() {
    const g = graph;
    if (!g || !on) return;
    while (g.nextStepTime < g.ctx.currentTime + 0.12) {
      const time = g.nextStepTime;
      const { step } = g;
      if (step % 64 === 0) {
        g.chord = (step / 64) % 4;
        setChord(g, g.chord, time);
      }
      const chord = CHORDS[g.chord];
      const octaveLift = step % 16 >= 8 && step % 32 >= 16 ? 12 : 0;
      const note = chord[ARP_PATTERN[step % 8]] + 12 + octaveLift;
      const skipped = step % 8 === 7 && Math.random() < 0.5;
      const level = (layer: Layer) => layerLevel(layer, g.built);
      // Rhythm and melody layers stay audible at rest; scrolling still lifts them.
      const drive = 0.6 + 0.4 * Math.min(1, g.arpLevel);

      const arpVolume = level("arp") * g.arpLevel * (step % 4 === 0 ? 0.11 : 0.07);
      if (arpVolume > MIN_NOTE_VOLUME && !skipped) {
        pluck(g, midiToFrequency(note), time, arpVolume);
      }

      const kickVolume = level("kick") * 0.22 * Math.max(0.35, Math.min(1, g.arpLevel));
      if (step % 16 === 0 && kickVolume > MIN_NOTE_VOLUME) kick(g, time, kickVolume);

      const accent = step % 4 === 2;
      const hatVolume = level("hat") * drive * (accent ? 0.2 : 0.11);
      if (step % 2 === 1 || accent) {
        if (hatVolume > MIN_NOTE_VOLUME) hat(g, time, hatVolume, accent ? 0.09 : 0.045);
      }

      const bassOffset = BASS_PATTERN[step % 16];
      const bassVolume = level("bass") * drive * (step % 16 === 0 ? 0.085 : 0.06);
      if (bassOffset !== undefined && bassVolume > MIN_NOTE_VOLUME) {
        const length = step % 16 === 0 ? 0.8 : 0.4;
        bass(g, midiToFrequency(chord[0] + bassOffset), time, bassVolume, length);
      }

      const leadVolume = level("lead") * drive * 0.03;
      if (step % 8 === 4 && leadVolume > MIN_NOTE_VOLUME) {
        const leadNote = chord[LEAD_PATTERN[Math.floor(step / 8) % 8]] + 24;
        lead(g, midiToFrequency(leadNote), time, leadVolume);
      }
      g.nextStepTime += STEP_SECONDS;
      g.step++;
    }
  }

  function whoosh(pan = 0, amount = 0.14) {
    const g = graph;
    if (!g || !on) return;
    const { ctx } = g;
    const time = ctx.currentTime;
    const source = ctx.createBufferSource();
    source.buffer = g.noise;
    const bandpass = ctx.createBiquadFilter();
    bandpass.type = "bandpass";
    bandpass.Q.value = 1.4;
    bandpass.frequency.setValueAtTime(250, time);
    bandpass.frequency.exponentialRampToValueAtTime(2200, time + 0.55);
    bandpass.frequency.exponentialRampToValueAtTime(300, time + 1.3);
    const envelope = ctx.createGain();
    envelope.gain.setValueAtTime(0, time);
    envelope.gain.linearRampToValueAtTime(amount, time + 0.5);
    envelope.gain.exponentialRampToValueAtTime(0.0001, time + 1.4);
    let output: AudioNode = envelope;
    if (ctx.createStereoPanner) {
      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(-pan, time);
      panner.pan.linearRampToValueAtTime(pan, time + 1.3);
      envelope.connect(panner);
      output = panner;
    }
    source.connect(bandpass).connect(envelope);
    output.connect(g.room);
    source.start(time, Math.random() * 3);
    source.stop(time + 1.5);
  }

  function chime() {
    const g = graph;
    if (!g || !on) return;
    const { ctx } = g;
    const time = ctx.currentTime;
    const chord = CHORDS[g.chord];
    const partials = [
      [1, 0.07],
      [2.76, 0.025],
      [5.4, 0.012],
    ];
    [chord[4] + 12, chord[2] + 24].forEach((note, j) => {
      const frequency = midiToFrequency(note);
      const start = time + j * 0.14;
      partials.forEach(([ratio, level]) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.value = frequency * ratio;
        gain.gain.setValueAtTime(0, start);
        gain.gain.linearRampToValueAtTime(level, start + 0.004);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 2.8 / ratio);
        osc.connect(gain);
        gain.connect(g.reverb);
        gain.connect(g.room);
        osc.start(start);
        osc.stop(start + 3);
      });
    });
  }

  function boom() {
    const g = graph;
    if (!g || !on) return;
    const { ctx } = g;
    const time = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(70, time);
    osc.frequency.exponentialRampToValueAtTime(30, time + 2.5);
    gain.gain.setValueAtTime(0.7, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 3.2);
    osc.connect(gain).connect(g.room);
    osc.start(time);
    osc.stop(time + 3.3);

    const source = ctx.createBufferSource();
    source.buffer = g.noise;
    const lowpass = ctx.createBiquadFilter();
    lowpass.type = "lowpass";
    lowpass.frequency.setValueAtTime(3000, time);
    lowpass.frequency.exponentialRampToValueAtTime(200, time + 2);
    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.35, time);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, time + 2.5);
    source.connect(lowpass).connect(noiseGain);
    noiseGain.connect(g.reverb);
    noiseGain.connect(g.room);
    source.start(time);
    source.stop(time + 2.6);

    g.padGain.gain.setTargetAtTime(0.5, time + 0.3, 1.8);
    g.subGain.gain.setTargetAtTime(0.12, time + 0.3, 2);
  }

  function update({ altitude, inside, street, scrollSpeed, built }: AudioEnvironment) {
    const g = graph;
    if (!g || !on) return;
    const time = g.ctx.currentTime;
    const builtTarget = Number.isFinite(built) ? Math.min(1, Math.max(0, built)) : 0;
    // Eased so a jump between sections fades layers instead of switching them.
    g.built += (builtTarget - g.built) * 0.04;
    const arrival = layerLevel("arrival", g.built);
    g.room.frequency.setTargetAtTime(inside ? 1400 : 18000, time, 0.4);
    g.humGain.gain.setTargetAtTime(inside ? 0.025 : 0, time, 0.5);
    g.cityGain.gain.setTargetAtTime(
      (street ? 0.45 : 0.18) * (1 - altitude) * (inside ? 0.25 : 1),
      time,
      0.6
    );
    g.cityFilter.frequency.setTargetAtTime(street ? 520 : 300, time, 0.6);
    g.windGain.gain.setTargetAtTime(altitude * 0.16, time, 0.8);
    g.shimmerGain.gain.setTargetAtTime(
      0.08 + g.built * 0.07 + arrival * 0.3 + altitude * 0.7,
      time,
      1.2
    );
    g.padFilter.frequency.setTargetAtTime(
      600 + altitude * 1600 + arrival * 900 + (inside ? -250 : 0),
      time,
      0.8
    );
    g.haloGain.gain.setTargetAtTime(arrival * 0.03, time, 1.5);
    const arpTarget = 0.22 + Math.min(0.8, scrollSpeed * 35);
    g.arpLevel += (arpTarget - g.arpLevel) * 0.05;
    const carDue = time - g.lastCarTime > 2.2 && Math.random() < 0.012;
    if (street && !inside && carDue) {
      g.lastCarTime = time;
      whoosh(Math.random() < 0.5 ? -1 : 1, 0.09 + Math.random() * 0.08);
    }
  }

  async function toggle(): Promise<boolean> {
    if (disposed) throw new Error("Audio engine was disposed");
    if (!graph) {
      graph = buildGraph();
      schedulerId = window.setInterval(schedule, SCHEDULER_INTERVAL_MS);
    }
    const g = graph;
    await g.ctx.resume();
    if (disposed) throw new Error("Audio engine was disposed");
    on = !on;
    const time = g.ctx.currentTime;
    if (on) {
      g.nextStepTime = Math.max(g.nextStepTime, time + 0.05);
      g.padGain.gain.setTargetAtTime(0.5, time, 1.5);
      g.subGain.gain.setTargetAtTime(0.12, time, 2);
    }
    g.master.gain.setTargetAtTime(on ? MASTER_GAIN : 0, time, 0.4);
    return on;
  }

  function dispose() {
    disposed = true;
    on = false;
    window.clearInterval(schedulerId);
    if (graph) graph.ctx.close().catch(() => undefined);
    graph = null;
  }

  return { toggle, whoosh, chime, boom, update, dispose };
}
