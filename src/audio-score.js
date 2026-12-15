// Original Hall arrangement and the physical board takes approved in the M10 sampler.
const noiseBuffers = new WeakMap();

const hall = {
  label: "The Hall",
  description: "Plucked strings and a warm bowed bass",
  bpm: 72,
  harmony: [
    [50, 57, 65],
    [46, 53, 62],
    [48, 55, 64],
    [50, 57, 65],
    [43, 55, 62],
    [46, 53, 65],
    [45, 57, 64],
    [50, 57, 62],
  ],
  melody: [
    [0, 62],
    [1.5, 65],
    [2.5, 64],
    [4, 57],
    [7, 62],
    [9, 64],
    [11, 67],
    [12.5, 65],
    [15, 62],
    [16, 62],
    [17.5, 65],
    [18.5, 64],
    [20, 57],
    [23, 65],
    [25, 64],
    [27, 60],
    [28.5, 62],
  ],
};

function tone(
  ctx,
  out,
  when,
  {
    hz,
    end = hz,
    length,
    volume,
    type = "sine",
    attack = 0.008,
    swell = false,
    vibrato = 0,
  },
) {
  const source = ctx.createOscillator();
  const envelope = ctx.createGain();
  const phase = when + (swell ? length * 0.68 : attack);
  source.type = type;
  source.frequency.setValueAtTime(hz, when);
  source.frequency.exponentialRampToValueAtTime(end, when + length);
  if (vibrato) {
    const lfo = ctx.createOscillator();
    const depth = ctx.createGain();
    lfo.frequency.value = 4.3;
    depth.gain.value = vibrato;
    lfo.connect(depth).connect(source.detune);
    lfo.start(when);
    lfo.stop(when + length);
  }
  envelope.gain.setValueAtTime(0, when);
  envelope.gain.linearRampToValueAtTime(volume, when + attack);
  if (swell) envelope.gain.linearRampToValueAtTime(volume * 0.77, phase);
  envelope.gain.exponentialRampToValueAtTime(0.00005, when + length - 0.006);
  envelope.gain.linearRampToValueAtTime(0, when + length);
  source.connect(envelope).connect(out);
  source.start(when);
  source.stop(when + length);
}

function noise(ctx, out, when, { hz, length, volume, q = 1, attack = 0.006 }) {
  if (!noiseBuffers.has(ctx)) {
    const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    let seed = 41;
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      data[i] = seed / 2147483648 - 1;
    }
    noiseBuffers.set(ctx, buffer);
  }
  const node = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const env = ctx.createGain();
  node.buffer = noiseBuffers.get(ctx);
  filter.type = "bandpass";
  filter.frequency.value = hz;
  filter.Q.value = q;
  env.gain.setValueAtTime(0, when);
  env.gain.linearRampToValueAtTime(volume, when + attack);
  env.gain.exponentialRampToValueAtTime(0.00005, when + length - 0.006);
  env.gain.linearRampToValueAtTime(0, when + length);
  node.connect(filter).connect(env).connect(out);
  node.start(when, (hz % 379) / 1000, length);
}

const pitch = (note) => 440 * 2 ** ((note - 69) / 12);

function pluck(ctx, out, when, hz, volume, length) {
  tone(ctx, out, when, { hz, length, volume, type: "triangle" });
  tone(ctx, out, when, {
    hz: hz * 2.003,
    length: length * 0.48,
    volume: volume * 0.18,
  });
  tone(ctx, out, when, {
    hz: hz * 3.018,
    length: length * 0.24,
    volume: volume * 0.095,
  });
  noise(ctx, out, when, {
    hz: 1350,
    length: 0.038,
    volume: volume * 0.19,
  });
}

function bow(ctx, out, when, hz, volume, length) {
  tone(ctx, out, when, {
    hz,
    length,
    volume,
    type: "triangle",
    attack: 0.24,
    swell: true,
    vibrato: 7,
  });
  tone(ctx, out, when + 0.03, {
    hz: hz * 2.002,
    length: length - 0.06,
    volume: volume * 0.16,
    attack: 0.28,
    swell: true,
    vibrato: 5,
  });
}

function arrangeHall(ctx, out, beat, { harmony, melody }) {
  for (const [bar, notes] of harmony.entries()) {
    const when = 4 * bar * beat;
    bow(ctx, out, when, pitch(notes[0] - 12), 0.15, 4.7 * beat);
    bow(ctx, out, when + 0.34 * beat, pitch(notes[1]), 0.056, 3.8 * beat);
    pluck(ctx, out, when + 0.5 * beat, pitch(notes[1]), 0.098, 1.5);
    pluck(ctx, out, when + 2.75 * beat, pitch(notes[2]), 0.067, 1.53);
  }
  for (const [offset, note] of melody) {
    pluck(ctx, out, beat * offset, pitch(note), 0.19, 1.73);
  }
}

export async function renderHall(audio) {
  const beat = 60 / hall.bpm;
  const rate = 24000;
  const frames = Math.round(32 * beat * rate);
  const Offline =
    window.OfflineAudioContext || window.webkitOfflineAudioContext;
  const ctx = new Offline(1, frames + 3 * rate, rate);
  const out = ctx.createGain();
  out.gain.value = 0.8;
  out.connect(ctx.destination);
  const reflection = ctx.createDelay();
  const wet = ctx.createGain();
  reflection.delayTime.value = 0.19;
  wet.gain.value = 0.16;
  out.connect(reflection).connect(wet).connect(ctx.destination);
  arrangeHall(ctx, out, beat, hall);
  const rendered = (await ctx.startRendering()).getChannelData(0);
  const loop = audio.createBuffer(1, frames, rate);
  const samples = loop.getChannelData(0);
  // Wrap the room and note tails around the loop point.
  for (let i = 0; i < frames; i++)
    samples[i] = rendered[i] + (rendered[i + frames] ?? 0);
  return loop;
}

export function boardCue(audio, out, when, id, lift = 0) {
  const strike = (hz, length, volume, options) =>
    tone(audio, out, when, { hz, length, volume, ...options });
  const texture = (hz, length, volume, q = 1, attack) =>
    noise(audio, out, when, { hz, length, volume, q, attack });
  const rise = (notes, length, volume, gap, type) =>
    notes.forEach((note, i) =>
      tone(audio, out, when + gap * i, {
        hz: pitch(note + lift),
        length,
        volume,
        type,
      }),
    );

  switch (id) {
    case "swap":
      texture(890, 0.105, 0.34);
      strike(238, 0.056, 0.18, { end: 132, type: "triangle" });
      break;
    case "match":
      texture(2200, 0.065, 0.27, 2);
      rise([72, 79], 0.16, 0.18, 0.023, "triangle");
      break;
    case "extra":
      rise([69, 74], 0.3, 0.26, 0.105, "triangle");
      break;
  }
}
