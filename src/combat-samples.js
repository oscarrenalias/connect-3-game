// One set of decoded clips and playback levels per AudioContext, shared by
// the game and sampler. Each trigger gets its own finite, non-looping source.
const gains = {
  "blade-swish": 0.54,
  "holy-strike": 0.33,
  "mana-shimmer": 0.17,
  "dark-pull": 0.4,
  collapse: 0.51,
  "falling-fire": 0.49,
  "poison-cast": 0.32,
  "wet-hit": 0.42,
  cleanse: 0.21,
  "row-sweep": 0.39,
  "metal-tap": 0.32,
  "raise-knock": 0.35,
  "fire-flick": 0.3,
  fireball: 0.65,
  "toll-bell": 0.68,
  "shield-block": 0.9,
  "skull-hit": 0.8,
  "ember-skull-burst": 0.72,
};

export function combatSamples(audio, url = (id) => "./sfx/" + id + ".wav") {
  const buffers = new Map();
  function load(id) {
    if (!Object.hasOwn(gains, id)) return;
    if (!buffers.has(id)) {
      const pending = fetch(url(id))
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
