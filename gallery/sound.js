import { combatSamples } from "../src/combat-samples.js";
import { defaults, masterGain } from "../src/audio-mix.js";

export function previewAudio(clips, status) {
  let context,
    samples,
    output,
    preparing = false,
    epoch = 0;
  const loaded = new Map();
  const active = new Set();
  function stop() {
    epoch++;
    preparing = false;
    loaded.clear();
    for (const source of active) source.stop();
    active.clear();
  }
  function fail(stamp) {
    if (stamp === epoch)
      status.textContent =
        "Sound unavailable. Check browser audio permissions and replay.";
  }
  // Resume on the gesture and decode in parallel before advancing frame zero.
  async function arm(ids) {
    const stamp = epoch;
    preparing = true;
    const timeout = setTimeout(() => {
      if (stamp === epoch) {
        stop();
        fail(epoch);
      }
    }, 1500);
    try {
      if (!context) {
        context = new (window.AudioContext || window.webkitAudioContext)();
        samples = combatSamples(context, (id) => clips[id]);
        output = context.createGain();
        output.gain.value = (masterGain * defaults.effects) / 100;
        output.connect(context.destination);
      }
      const [, ...buffers] = await Promise.all([
        context.state === "running" ? undefined : context.resume(),
        ...ids.map(samples.load),
      ]);
      if (stamp !== epoch) return;
      ids.forEach((id, i) => loaded.set(id, buffers[i]));
    } catch {
      fail(stamp);
    } finally {
      clearTimeout(timeout);
      if (stamp === epoch) preparing = false;
    }
  }
  function play(id) {
    const buffer = loaded.get(id);
    if (!buffer || context.state !== "running") return fail(epoch);
    const source = samples.play(output, id, buffer);
    active.add(source);
    source.addEventListener("ended", () => active.delete(source));
  }
  return { arm, play, stop, preparing: () => preparing };
}
