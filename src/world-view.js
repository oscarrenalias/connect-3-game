import { heroes, modes } from "./classes.js";
import { items, host, finale } from "./run.js";
import { roster } from "./abilities.js";
import {
  buildWorld,
  destinations,
  readWorld,
  liveKey,
  practiceKey,
  startKey,
} from "./world.js";

export function worlds(root, builder, navigation) {
  root.innerHTML = `<h2>${builder ? "Playtest" : "Gauntlet saves"}</h2>
 <nav class="save-links"><a href="?adventure=manage">Hall save</a><a href="?adventure=${builder ? "saves" : "practice"}">${builder ? "Gauntlet saves" : "Playtest"}</a><a href="./Spell-Gallery.html">Spell Gallery</a><a href="./Audio-Sampler.html">Music sampler</a><a href="./">Main menu</a></nav>
 <p>Practice stays in this tab. Download a checkpoint to keep it after closing the tab.</p>
 <div class="tools"></div><p role="alert"></p>`;
  const $ = (q) => root.querySelector(q),
    tools = $(".tools"),
    error = $("[role=alert]");
  function play(r) {
    const raw = JSON.stringify(r);
    sessionStorage.setItem(startKey, raw);
    sessionStorage.setItem(practiceKey, raw);
    navigation.go("?practice=world");
  }
  if (builder) {
    tools.innerHTML = `<form>
 <div class="world-grid">
 <label>Champion<select name="hero"></select></label>
 <label>Difficulty<select name="mode"></select></label>
 <label>Run + (0 = first)<input name="plus" type="number" min="0" max="14279" required value="0"></label>
 <label>Level<input name="level" type="number" min="1" max="20" required value="8"></label>
 <label>Gold<input name="gold" type="number" min="0" max="1000000" required value="150"></label>
 <label>Seed<input name="seed" type="number" min="0" max="4294967295" required value="90"></label>
 </div><label>Destination<select name="destination"></select></label>
 <details><summary>Starting relics</summary><div class="world-grid">${Object.entries(
   items,
 )
   .map(
     ([id, item]) =>
       `<label><input type="checkbox" name="relic" value="${id}">${item.name}</label>`,
   )
   .join("")}</div></details>
 <p>Finales by seed · 90 Hollow King · 91 Broodmother · 92 Frost Sovereign</p><p>Full health. The first eight points go to Vitality, then Might. Skipped encounters grant no rewards.</p>
 <label><input name="manual" type="checkbox">Start on the map with unspent points</label>
 <button class="primary">Start practice</button></form>`;
    const form = $("form"),
      f = form.elements;
    for (const id of Object.keys(heroes))
      f.hero.add(new Option(roster[id].name, id));
    for (const [id, m] of Object.entries(modes))
      f.mode.add(new Option(m.name, id));
    f.mode.value = "standard";
    function update() {
      const selected = f.destination.value || "16-0";
      f.destination.replaceChildren();
      if (!f.seed.validity.valid) return;
      for (const n of destinations(f.seed.valueAsNumber))
        f.destination.add(
          new Option(
            `${n.row + 1} · ${n.type === "Boss" ? host[finale({ living: true, seed: f.seed.valueAsNumber })][0] : n.type} · ${n.region} (${n.id})`,
            n.id,
            false,
            n.id === selected,
          ),
        );
    }
    f.seed.oninput = update;
    update();
    form.onsubmit = (e) => {
      e.preventDefault();
      try {
        play(
          buildWorld({
            seed: f.seed.valueAsNumber,
            id: f.destination.value,
            hero: f.hero.value,
            mode: f.mode.value,
            plus: f.plus.valueAsNumber,
            level: f.level.valueAsNumber,
            gold: f.gold.valueAsNumber,
            manual: f.manual.checked,
            relics: new FormData(form).getAll("relic"),
          }),
        );
      } catch {
        error.textContent =
          "Could not start practice. Check the settings and tab storage.";
      }
    };
    return;
  }
  tools.innerHTML = `<button id="live">Current run</button><button id="copy">Practice state</button><button id="initial">Practice start</button>
 <label>Open checkpoint<input type="file" accept=".json,application/json"></label>
 <textarea rows="5" aria-label="Gauntlet JSON" placeholder="Paste Gauntlet JSON"></textarea>
 <p role="status"></p><button id="play" class="primary">Practice a copy</button><button id="download">Download checkpoint</button><button id="replace" class="quiet">Replace active run</button>`;
  const area = $("textarea"),
    status = $("[role=status]");
  const live = localStorage.getItem(liveKey),
    current = sessionStorage.getItem(practiceKey),
    initial = sessionStorage.getItem(startKey);
  function preview() {
    error.textContent = "";
    try {
      const r = readWorld(area.value);
      status.textContent = `${r.hero.name} · Lv ${r.hero.level} · Run +${r.cycle - 1} · Step ${r.path.length + 1} · ${r.phase === "fight" ? r.enemy + " · Turn " + r.battle.turn : r.phase}`;
    } catch {
      status.textContent = area.value
        ? "Invalid Gauntlet checkpoint. Saves unchanged."
        : "No checkpoint selected.";
    }
  }
  function load(raw) {
    area.value = raw ?? "";
    preview();
  }
  for (const [id, raw] of [
    ["live", live],
    ["copy", current],
    ["initial", initial],
  ]) {
    $("#" + id).disabled = !raw;
    $("#" + id).onclick = () => load(raw);
  }
  load(new URLSearchParams(location.search).has("copy") ? current : live);
  area.oninput = preview;
  $("input").onchange = async (e) => {
    const file = e.target.files[0];
    if (file)
      try {
        load(await file.text());
      } catch {
        load("");
        error.textContent = "Unable to open file.";
      }
  };
  for (const action of ["play", "download", "replace"])
    $("#" + action).onclick = () => {
      let r;
      try {
        r = readWorld(area.value);
      } catch {
        error.textContent = "Choose a valid Gauntlet checkpoint first.";
        return;
      }
      try {
        if (action === "play") return play(r);
        if (action === "download") {
          const a = document.createElement("a");
          a.href = URL.createObjectURL(
            new Blob([JSON.stringify(r)], { type: "application/json" }),
          );
          a.download = `gauntlet-${r.seed}-plus${r.cycle - 1}-step${r.path.length + 1}.json`;
          a.click();
          setTimeout(() => URL.revokeObjectURL(a.href), 1000);
          return;
        }
        if (
          !confirm(
            "Replace your active Gauntlet run with " +
              status.textContent +
              "? Download your current run first to keep it.",
          )
        )
          return;
        if (localStorage.getItem(liveKey) !== live) {
          error.textContent =
            "Your run changed in another tab. Reload before replacing.";
          return;
        }
        localStorage.setItem(liveKey, JSON.stringify(r));
        navigation.go("?run");
      } catch {
        error.textContent = "Could not save. Check browser storage.";
      }
    };
}
