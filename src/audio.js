import { boardCue, renderHall } from "./audio-score.js";
import "./audio.css";

const key = "wardens-hall.audio.v1";
const levels = { music: 52, effects: 68, muted: false };
try {
  const saved = JSON.parse(localStorage.getItem(key));
  for (const bus of ["music", "effects"])
    if (Number.isFinite(saved?.[bus]))
      levels[bus] = Math.max(0, Math.min(100, saved[bus]));
  levels.muted = saved?.muted === true;
} catch {
  // Audio remains usable if storage is unavailable.
}
let audio, master, music, effects, hallBuffer, hallSource, resuming;
let hallWanted = false;
let armed = false;
let epoch = 0;
let nextCue = 0;
const voices = new Map();

function applyLevels(initial = false) {
  if (!audio) return;
  for (const [node, value] of [
    [master, levels.muted ? 0 : 0.78],
    [music, levels.music / 100],
    [effects, levels.effects / 100],
  ]) {
    if (initial) node.gain.value = value;
    else node.gain.setTargetAtTime(value, audio.currentTime, 0.012);
  }
}

function syncHall() {
  if (hallSource && (!hallWanted || levels.muted || !levels.music)) {
    hallSource.stop();
    hallSource = undefined;
  }
  if (
    !hallWanted ||
    levels.muted ||
    !levels.music ||
    hallSource ||
    audio?.state !== "running"
  )
    return;
  hallBuffer ??= renderHall(audio).catch(() => undefined);
  void hallBuffer.then((buffer) => {
    if (
      !buffer ||
      !hallWanted ||
      levels.muted ||
      !levels.music ||
      hallSource ||
      audio.state !== "running"
    )
      return;
    const source = audio.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.connect(music);
    source.start();
    hallSource = source;
  });
}

function unlock(event) {
  if (
    !event.isTrusted ||
    levels.muted ||
    navigator.userActivation?.isActive === false
  )
    return;
  if (!levels.effects && (!hallWanted || !levels.music)) return;
  try {
    if (!audio) {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) return;
      audio = new Context();
      master = audio.createGain();
      music = audio.createGain();
      effects = audio.createGain();
      music.connect(master);
      effects.connect(master);
      master.connect(audio.destination);
      applyLevels(true);
    }
    if (audio.state === "running") {
      syncHall();
      return;
    }
    const pending = audio
      .resume()
      .then(syncHall)
      .catch(() => {})
      .finally(() => {
        if (resuming === pending) resuming = undefined;
      });
    resuming = pending;
  } catch {
    // A denied audio device must not interrupt game input.
  }
}

export function armAudio() {
  if (armed) return;
  armed = true;
  for (const event of ["pointerup", "touchend", "keydown", "click"])
    document.addEventListener(event, unlock, true);
}

export function hallMusic(wanted) {
  hallWanted = wanted;
  if (wanted) armAudio();
  syncHall();
}

export function playBoardCue(cue, depth = 1) {
  if (levels.muted || !levels.effects || !audio) return;
  if (audio.state !== "running") {
    const stamp = epoch;
    void resuming?.then(() => {
      if (stamp === epoch && audio.state === "running")
        playBoardCue(cue, depth);
    });
    return;
  }
  const now = audio.currentTime;
  // Instant-speed cascades can settle several waves in the same frame.
  // Limit queued match sounds and leave space for the extra-turn cue.
  if (cue === "match" && nextCue > now + 0.36) return;
  const when = Math.max(now + 0.01, nextCue);
  nextCue = when + 0.12;
  const voice = audio.createGain();
  voice.connect(effects);
  boardCue(audio, voice, when, cue, Math.min(4, Math.max(0, depth - 1) * 2));
  voices.set(
    voice,
    setTimeout(
      () => {
        voice.disconnect();
        voices.delete(voice);
      },
      (when - now + 0.45) * 1000,
    ),
  );
}

export function clearBoardAudio() {
  epoch++;
  for (const [voice, timer] of voices) {
    clearTimeout(timer);
    voice.disconnect();
  }
  voices.clear();
  nextCue = 0;
}

export function audioControls() {
  const root = document.createElement("details");
  root.className = "audio-controls";
  root.innerHTML = `
    <summary>Audio</summary>
    <label>Music <input type="range" min="0" max="100" name="music"></label>
    <label>Sound effects <input type="range" min="0" max="100" name="effects"></label>
    <label><input type="checkbox" name="muted"> Mute all</label>
  `;
  for (const input of root.querySelectorAll("input")) {
    const bus = input.name;
    if (bus === "muted") input.checked = levels.muted;
    else input.value = levels[bus];
    input.oninput = (event) => {
      levels[bus] = bus === "muted" ? input.checked : Number(input.value);
      applyLevels();
      if (levels.muted || !levels.effects) clearBoardAudio();
      if (root.open) unlock(event);
      syncHall();
      try {
        localStorage.setItem(key, JSON.stringify(levels));
      } catch {
        // Changes still apply for the current page.
      }
    };
  }
  return root;
}
