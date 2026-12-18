import { masterGain, defaults } from "./audio-mix.js";
import { loopSource, trackTiming } from "./audio-loop.js";
import { renderHall } from "./audio-score.js";

const $ = (id) => document.getElementById(id);
const status = $("playback");
const join = $("review-join");
const volume = $("music-level");
let audio, gain, selected, active, controller;

function mix() {
  $("music-value").textContent = volume.value + "%";
  if (gain)
    gain.gain.setTargetAtTime(
      (masterGain * volume.value) / 100,
      audio.currentTime,
      0.01,
    );
  if (active)
    status.textContent =
      selected.ariaLabel + (+volume.value ? " · looping" : " · muted");
}

function stop() {
  controller?.abort();
  active?.stop();
  active?.disconnect();
  selected?.setAttribute("aria-pressed", "false");
  selected = active = undefined;
  join.disabled = $("stop").disabled = true;
  status.textContent = "Stopped";
}

async function play(button, review = false) {
  const previous = review ? active?.buffer : null;
  stop();
  selected = button;
  selected.setAttribute("aria-pressed", "true");
  $("stop").disabled = false;
  status.textContent = "Loading " + button.ariaLabel + "…";
  controller = new AbortController();
  const { signal } = controller;
  const id = button.dataset.track;
  try {
    if (!audio) {
      audio = new (window.AudioContext || window.webkitAudioContext)();
      gain = audio.createGain();
      gain.connect(audio.destination);
      gain.gain.value = (masterGain * volume.value) / 100;
    }
    await audio.resume();
    if (signal.aborted) return;
    let buffer = previous;
    if (!buffer) {
      if (id === "hall") buffer = await renderHall(audio);
      else {
        const response = await fetch("./music/" + id + ".mp3", { signal });
        if (!response.ok) throw Error("Track unavailable");
        buffer = await audio.decodeAudioData(await response.arrayBuffer());
      }
    }
    if (signal.aborted) return;
    if (audio.state !== "running") throw Error("Audio paused");
    active = loopSource(audio, buffer, trackTiming[id]);
    active.connect(gain);
    active.start(
      0,
      review
        ? Math.max(active.loopStart, (active.loopEnd || buffer.duration) - 2)
        : active.loopStart,
    );
    join.disabled = false;
    mix();
  } catch {
    if (signal.aborted) return;
    stop();
    status.textContent =
      "Could not play " +
      button.ariaLabel +
      ". Check audio permissions and the served music files, then select the track to retry.";
  }
}

if (location.protocol !== "file:") {
  for (const button of document.querySelectorAll("[data-track]"))
    button.onclick = () => (button === selected ? stop() : play(button));
  volume.value = defaults.music;
  volume.oninput = mix;
  join.onclick = () => play(selected, true);
  $("stop").onclick = stop;
  window.addEventListener("pagehide", stop);
  mix();
  $("launch").hidden = true;
  $("player").hidden = false;
  $("tracks").disabled = false;
  status.textContent = "Choose a track to start.";
}
