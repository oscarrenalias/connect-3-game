import { loopSource } from "./audio-loop.js";
import { boardCue } from "./audio-score.js";
import { combatSamples } from "./combat-samples.js";
import "./audio.css";

const key = "wardens-hall.audio.v1";
const defaults = { music: 52, effects: 68 };
const levels = { ...defaults };
try {
  const saved = JSON.parse(localStorage.getItem(key));
  for (const bus of ["music", "effects"])
    if (saved?.muted || saved?.[bus] === 0) levels[bus] = 0;
} catch {
  // Audio remains usable if storage is unavailable.
}
const biomeTracks = {
  "The Ashen Village": "village",
  "The Blackwood": "blackwood",
  "The Forgotten Cemetery": "cemetery",
  "The Sunken Abbey": "abbey",
  "The Frozen Pass": "pass",
  "The Obsidian Keep": "keep",
  "The Hollow Throne": "keep",
};

const trackTiming = {
  village: [2155388, 44100, 2156544],
  blackwood: [1129472, 44100, 1131264],
  cemetery: [3809964, 44100, 3811968],
  abbey: [6040568, 44100, 6042240],
  pass: [6826598, 48000, 6827904],
  keep: [1994400, 48000, 1996416],

  fire: [2822400, 44100, 2823552],
  sleep: [1354752, 44100, 1355904],
};

let audio, master, music, effects, resuming, samples;
const shots = new Set();
let wantedTrack, playing;
const musicBuffers = new Map();
let armed = false;
let epoch = 0;
let nextCue = 0;
const voices = new Map();

function applyLevels(initial = false) {
  if (!audio) return;
  for (const [node, value] of [
    [master, 0.78],
    [music, levels.music / 100],
    [effects, levels.effects / 100],
  ]) {
    if (initial) node.gain.value = value;
    else node.gain.setTargetAtTime(value, audio.currentTime, 0.012);
  }
}

async function loadTrack(id) {
  const response = await fetch(
    new URL("./music/" + id + ".mp3", location.href),
  );
  if (!response.ok) throw Error("Music file unavailable");
  return audio.decodeAudioData(await response.arrayBuffer());
}

// Retain the map and one biome. Long decoded stereo tracks can otherwise
// consume hundreds of megabytes over the course of a run.
function bufferFor(id) {
  if (!musicBuffers.has(id)) {
    if (id !== "fire")
      for (const key of musicBuffers.keys())
        if (key !== "fire") musicBuffers.delete(key);
    const pending = loadTrack(id).catch(() => {
      if (musicBuffers.get(id) === pending) musicBuffers.delete(id);
    });
    musicBuffers.set(id, pending);
  }
  return musicBuffers.get(id);
}
let upcoming;
export function prepareBiome(region) {
  upcoming = biomeTracks[region];
  if (upcoming && levels.music && audio?.state === "running")
    void bufferFor(upcoming);
}

function syncMusic() {
  const id = !levels.music ? undefined : wantedTrack;
  if (!id) {
    playing?.source.stop();
    playing = undefined;
    return;
  }
  if (audio?.state !== "running") return;
  if (id === "fire" && upcoming) void bufferFor(upcoming);
  if (playing?.id === id) return;
  void bufferFor(id).then((buffer) => {
    if (
      !buffer ||
      wantedTrack !== id ||
      !levels.music ||
      playing?.id === id ||
      audio.state !== "running"
    )
      return;
    const now = audio.currentTime;
    const start = playing ? now + 0.06 : now;
    if (playing) {
      playing.gain.gain.cancelScheduledValues(now);
      playing.gain.gain.setTargetAtTime(0, now, 0.012);
      playing.source.stop(start);
    }
    const source = loopSource(audio, buffer, trackTiming[id]);
    const gain = audio.createGain();
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(1, start + 0.08);
    source.connect(gain).connect(music);
    source.onended = () => gain.disconnect();
    source.start(start, source.loopStart);
    playing = { id, source, gain };
  });
}

function unlock(event) {
  if (!event.isTrusted || navigator.userActivation?.isActive === false) return;
  if (!levels.effects && (!wantedTrack || !levels.music)) return;
  try {
    if (!audio) {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) return;
      audio = new Context();
      // WebKit can interrupt playback during a native confirmation dialog.
      // Apply any route change made while the context was suspended.
      audio.addEventListener("statechange", syncMusic);
      master = audio.createGain();
      music = audio.createGain();
      effects = audio.createGain();
      music.connect(master);
      effects.connect(master);
      master.connect(audio.destination);
      applyLevels(true);
    }
    if (levels.effects && !samples) {
      samples = combatSamples(audio);
      samples.prepare();
    }
    if (audio.state === "running") {
      syncMusic();
      return;
    }
    const pending = audio
      .resume()
      .then(syncMusic)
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

function selectMusic(id) {
  upcoming = undefined;
  wantedTrack = id;
  if (id) armAudio();
  syncMusic();
}

export function hallMusic(wanted) {
  selectMusic(wanted ? "fire" : undefined);
}

export function campMusic() {
  selectMusic("sleep");
}

export function gauntletMusic(region) {
  selectMusic(
    Object.hasOwn(biomeTracks, region) ? biomeTracks[region] : undefined,
  );
}

export function playBoardCue(cue, depth = 1) {
  if (!levels.effects || !audio) return;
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

export async function playCombatCue(id) {
  if (!levels.effects || !samples) return;
  const stamp = epoch;
  const buffer = await samples.load(id);
  if (audio.state !== "running") await resuming;
  if (!buffer || stamp !== epoch || audio.state !== "running") return;
  const source = samples.play(effects, id, buffer);
  shots.add(source);
  source.addEventListener("ended", () => shots.delete(source));
}

export function clearBoardAudio() {
  epoch++;
  for (const source of shots) source.stop();
  shots.clear();
  for (const [voice, timer] of voices) {
    clearTimeout(timer);
    voice.disconnect();
  }
  voices.clear();
  nextCue = 0;
}

export function chime() {
  if (!levels.effects || audio?.state !== "running") return;
  [392, 493.88, 587.33, 784].forEach((hz, i) => {
    const tone = audio.createOscillator(),
      gain = audio.createGain(),
      t = audio.currentTime + i * 0.095;
    tone.frequency.value = hz;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.035, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
    tone.connect(gain).connect(effects);
    tone.start(t);
    tone.stop(t + 0.6);
  });
}

export function audioControls() {
  const root = document.createElement("div");
  root.className = "audio-controls";
  for (const [bus, name] of [
    ["effects", "Sounds"],
    ["music", "Music"],
  ]) {
    const label = document.createElement("label");
    const toggle = document.createElement("input");
    toggle.type = "checkbox";
    toggle.name = bus;
    toggle.checked = !!levels[bus];
    toggle.onchange = (event) => {
      levels[bus] = toggle.checked ? defaults[bus] : 0;
      if (!levels.effects) clearBoardAudio();
      applyLevels();
      unlock(event);
      syncMusic();
      try {
        localStorage.setItem(key, JSON.stringify(levels));
      } catch {
        /* Storage optional. */
      }
    };
    label.append(toggle, name);
    root.append(label);
  }
  return root;
}
