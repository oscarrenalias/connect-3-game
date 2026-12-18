import { combatSamples } from "../src/combat-samples.js";
import { defaults, masterGain } from "../src/audio-mix.js";

export function previewAudio(clips, status) {
  let context,
    samples,
    output,
    ready,
    epoch = 0;
  const active = new Set();
  function stop() {
    epoch++;
    for (const source of active) source.stop();
    active.clear();
  }
  function fail(stamp) {
    if (stamp === epoch)
      status.textContent =
        "Sound unavailable. Check browser audio permissions and replay.";
  }
  // Unlock from the selecting gesture, even for clips due after the last frame.
  function arm(ids) {
    const stamp = epoch;
    try {
      if (!context) {
        context = new (window.AudioContext || window.webkitAudioContext)();
        samples = combatSamples(context, (id) => clips[id]);
        output = context.createGain();
        output.gain.value = (masterGain * defaults.effects) / 100;
        output.connect(context.destination);
      }
      ready = context.resume().catch(() => fail(stamp));
      for (const id of ids) samples.load(id);
    } catch {
      fail(stamp);
    }
  }
  async function play(id) {
    if (!samples) return;
    const stamp = epoch;
    const [buffer] = await Promise.all([samples.load(id), ready]);
    if (stamp !== epoch) return;
    if (!buffer || context.state !== "running") return fail(stamp);
    const source = samples.play(output, id, buffer);
    active.add(source);
    source.addEventListener("ended", () => active.delete(source));
  }
  return { arm, play, stop };
}
