// One set of decoded clips and playback levels per AudioContext, shared by
// the game and sampler. Each trigger gets its own finite, non-looping source.
const gains = {
  fireball: 0.65,
  "eclipse-bell": 0.68,
  "shield-block": 0.9,
  "skull-hit": 0.8,
  "ember-skull-burst": 0.72,
};

export function combatSamples(audio) {
  const buffers = new Map();
  function load(id) {
    if (!buffers.has(id)) {
      const pending = fetch("./sfx/" + id + ".wav")
        .then(async (response) => {
          if (!response.ok) throw Error("Combat sound unavailable");
          return audio.decodeAudioData(await response.arrayBuffer());
        })
        .catch(() => {
          buffers.delete(id);
        });
      buffers.set(id, pending);
    }
    return buffers.get(id);
  }
  function play(out, id, buffer, when = audio.currentTime) {
    const source = audio.createBufferSource();
    source.buffer = buffer;
    const gain = audio.createGain();
    gain.gain.value = gains[id];
    source.connect(gain).connect(out);
    source.onended = () => gain.disconnect();
    source.start(when);
    return source;
  }
  return {
    prepare() {
      for (const id of Object.keys(gains)) load(id);
    },
    load,
    play,
  };
}
