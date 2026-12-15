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
