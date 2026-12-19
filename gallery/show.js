import { marks, spellTimeline } from "../src/spell-timing.js";
import { previewAudio } from "./sound.js";
import { groups, all, byId, spellArt } from "../src/spell-art.js";
import { spellStage } from "../src/spell-stage.js";
const { art, catalog, previews, clips } = window.galleryData;
const $ = (q) => document.querySelector(q);
const stage = $("#stage"),
  canvas = $("canvas"),
  clock = $("#time"),
  pause = $("#pause"),
  caster = $("#caster");
const sound = $("#sound"),
  outcome = $("#outcome"),
  note = $("#audio-note");
const audio = previewAudio(clips, note);
$("#music-link").hidden = location.protocol === "file:";
try {
  const saved = JSON.parse(localStorage.getItem("wardens-hall.audio.v1"));
  sound.checked = !(saved?.muted || saved?.effects === 0);
} catch {
  /* Standalone files may not have storage access. */
}
let options, advance;
function silence() {
  audio.stop();
  advance = undefined;
}
function describe() {
  const { cast, end, note: reason } = options[outcome.selectedIndex];
  const names = [cast, ...end]
    .filter(Boolean)
    .map((id) => id.replaceAll("-", " "));
  note.textContent = !sound.checked
    ? "Preview muted"
    : reason || names.join(" + ") || "Visual only · no sound for this outcome";
}
function begin() {
  silence();
  describe();
  if (!sound.checked) return;
  const { cast, end } = options[outcome.selectedIndex];
  const ids = [cast, ...end].filter(Boolean);
  if (!ids.length) return;
  audio.arm(ids);
  advance = spellTimeline(ids, audio.play, position);
}
stage.style.backgroundImage = "url(" + art.sky + ")";
$("#ally img").src = art.mara;
$("#foe img").src = art.king;
for (const k of "RBSGYPCRGSRCPYGBYPRBSYRGGBYSCBRPSYGRPYCSBRPSGCSYCGYBSGRPPSRCBYGS") {
  const b = document.createElement("b");
  b.style.backgroundImage = "url(" + art.tiles + ")";
  b.style.backgroundPosition = (100 * "RBGYSPCE".indexOf(k)) / 7 + "% center";
  $("#grid").append(b);
}
const spells = catalog.map(spellArt);
const sections = [
  ["Rhea", 0, 8],
  ["Orin", 8, 16],
  ["Cael", 16, 23],
  ["Mara", 23, 27],
  ["Relic", 27, 28],
  ["Enemies", 28, 38],
  ["Mara", 38, 42],
  ["Enemies", 42, 46],
];
const champions = ["Mara", "Cael", "Rhea", "Orin", "Relic", "Enemies"].map(
  (name) => [
    name,
    sections
      .filter((a) => a[0] === name)
      .flatMap(([, a, b]) => spells.slice(a, b)),
  ],
);
let current = all[0],
  position = 0.41,
  playing = false,
  previous = 0,
  frame,
  comparison;
function menu(mode) {
  $("#library").replaceChildren();
  for (const k of ["effects", "spells"])
    $("#" + k).setAttribute("aria-pressed", k === mode);
  for (const [title, entries] of mode === "effects" ? groups : champions) {
    const h = document.createElement("h3");
    h.textContent = title;
    const div = document.createElement("div");
    div.className = "list";
    for (const entry of entries) {
      const b = document.createElement("button");
      b.style.setProperty("--ink", "#" + entry[2]);
      b.append(document.createElement("i"), entry[1]);
      b.entry = entry;
      b.setAttribute("aria-pressed", current === entry);
      b.onclick = () => {
        if (mode === "spells")
          caster.value =
            title === "Enemies"
              ? "Hollow King"
              : title === "Relic"
                ? "Mara"
                : title;
        select(entry);
      };
      div.append(b);
    }
    $("#library").append(h, div);
  }
  $("aside").scrollTop = 0;
}
$("#effects").onclick = () => {
  halt();
  menu("effects");
};
$("#spells").onclick = () => {
  halt();
  menu("spells");
};
function select(entry, start = true) {
  silence();
  current = entry;
  options = previews[entry[5] ?? "study-" + entry[0]];
  outcome.replaceChildren(
    ...options.map(({ label }) => new Option(label || "Normal cast")),
  );
  outcome.selectedIndex = 0;
  outcome.hidden = options.length === 1;
  describe();
  $("#title").textContent = entry[1];
  $("#family").textContent = entry[6] || "";
  $("#desc").textContent = entry[4];
  $("#reference").textContent =
    entry[0] === "eclipse" ? "Back to spell" : "Compare Eclipse";
  caster.disabled = entry[0] === "eclipse";
  for (const b of document.querySelectorAll(".list button"))
    b.setAttribute("aria-pressed", b.entry === entry);
  if (start) play(true);
}
$("#reference").onclick = () => {
  if (current[0] === "eclipse") {
    caster.selectedIndex = comparison[1];
    select(comparison[0]);
  } else {
    comparison = [current, caster.selectedIndex];
    caster.selectedIndex = 1;
    select(byId.eclipse);
  }
};
const fx = spellStage(stage, canvas, art.tiles, decorate, () => {
  $("#loading").remove();
  $("main").inert = false;
  $("#problem").hidden = false;
});
function decorate({
  kind,
  dir,
  t,
  target,
  support,
  strength,
  hit,
  pow,
  ease,
  current,
  overlay,
}) {
  const { sin } = Math;
  const cells = $("#grid").children;
  cells[26].style.backgroundPosition =
    (100 * (kind === "raise" && t >= marks.tile ? 4 : 3)) / 7 + "% center";
  cells[27].style.backgroundPosition =
    (100 * (kind === "ignite" && t >= marks.tile ? 7 : 4)) / 7 + "% center";
  for (let i = 0; i < 8; i++) {
    const q = dir === 1 ? i : 7 - i,
      arrival = marks.sweep + (1 - pow(1 - (q + 0.5) / 8, 1 / 3)) * 0.7;
    cells[32 + i].style.opacity =
      kind === "row" ? 1 - ease((t - arrival) * 9) : 1;
  }
  const dim = $("#dim");
  dim.style.opacity = kind === "eclipse" ? 0 : strength * 0.54;
  for (const el of [$("#ally"), $("#foe")]) {
    el.querySelector("span").style.top =
      kind === "tick" || kind === "burn" ? "116%" : "";
    const onTarget = target !== 0 && (el.id === "ally") === target < 0;
    el.style.zIndex = onTarget && support ? "1" : "0";
    el.style.filter = onTarget
      ? "brightness(" +
        (1 + (support ? 0.28 * strength : sin(hit * Math.PI) * 0.9)) +
        ")"
      : "";
    el.style.marginLeft =
      onTarget && !support && kind !== "eclipse" && kind !== "row"
        ? sin(hit * 18) * (1 - hit) * 0.56 + "%"
        : "0";
  }
  canvas.style.zIndex = overlay.style.zIndex = "2";
  const caption = $("#caption");
  caption.style.zIndex = "3";
  caption.hidden = t === 0 || t === 1 || kind === "eclipse";
  caption.textContent = current[1];
}
function update() {
  const t = Math.max(0, Math.min(position, 1));
  clock.value = Math.round(t * 1000);
  $("output").textContent =
    Math.round(t * current[3]) + " / " + current[3] + " ms";
  pause.textContent = playing ? "Pause" : t === 1 ? "Play" : "Resume";
  fx.draw(t, current, caster.selectedIndex === 1);
}
function step() {
  if (!playing) return;
  if (audio.preparing()) {
    frame = requestAnimationFrame(step);
    return;
  }
  // A queued frame timestamp can predate audio readiness by an entire
  // spell on a busy renderer. Start the clock when we actually draw.
  const now = performance.now();
  if (previous)
    position += ((now - previous) * Number($("#speed").value)) / current[3];
  previous = now;
  if (position >= 1) {
    if (!$("#loop").checked) {
      position = 1;
      playing = false;
    } else if (position > 1 + 350 / current[3]) {
      position = 0;
      previous = 0;
      begin();
    }
  }
  update();
  if (!audio.preparing())
    advance?.(current, position, Number($("#speed").value));
  if (playing) frame = requestAnimationFrame(step);
}
function play(reset) {
  if (caster.selectedIndex !== 1) {
    const img = $("#ally img");
    img.src = art[caster.value.toLowerCase()];
    img.alt = caster.value;
    $("#ally span").textContent = caster.value;
  }
  cancelAnimationFrame(frame);
  previous = 0;
  if (reset || position >= 1) position = 0;
  begin();
  playing = true;
  update();
  frame = requestAnimationFrame(step);
}
$("#replay").onclick = () => play(true);
caster.onchange = () => play(true);
outcome.onchange = () => play(true);
sound.onchange = () => {
  silence();
  describe();
  if (sound.checked) play(true);
};
function halt() {
  silence();
  playing = false;
  cancelAnimationFrame(frame);
  pause.textContent = position >= 1 ? "Play" : "Resume";
}
window.addEventListener("pagehide", halt);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) halt();
});
pause.onclick = () => {
  if (playing) {
    halt();
    update();
  } else play(false);
};
clock.oninput = () => {
  halt();
  position = Number(clock.value) / 1000;
  update();
};
$("#loop").onchange = () => {
  if ($("#loop").checked && !playing) play(false);
};
function resize() {
  const w = Math.round(Math.min(1800, stage.clientWidth * devicePixelRatio)),
    h = Math.round(w * 0.55);
  fx.resize(w, h);
  update();
}
menu("effects");
select(current, false);
resize();
new ResizeObserver(resize).observe(stage);
fx.skull.onload = update;

// The HTML controls arrive ahead of the embedded art and audio bundle.
// Don't accept a click until the handlers and first frame are ready.
$("#loading").remove();
$("main").inert = false;
