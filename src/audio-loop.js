export const trackTiming = {
  village: [2155388, 44100, 2156544],
  blackwood: [1129472, 44100, 1131264],
  cemetery: [3809964, 44100, 3811968],
  abbey: [6040568, 44100, 6042240],
  pass: [6826598, 48000, 6827904],
  keep: [1994400, 48000, 1996416],

  fire: [2822400, 44100, 2823552],
  sleep: [1354752, 44100, 1355904],
};

export function loopSource(audio, buffer, timing) {
  const source = audio.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  if (timing) {
    const [frames, rate, encodedFrames] = timing;
    // Some Web Audio decoders retain both the LAME delay and the end padding.
    const decodedFullFile =
      buffer.duration >= encodedFrames / rate - 2 / buffer.sampleRate;
    source.loopStart = decodedFullFile ? 1105 / rate : 0;
    source.loopEnd = Math.min(
      buffer.duration,
      source.loopStart + frames / rate,
    );
  }
  return source;
}
