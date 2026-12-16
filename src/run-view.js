import { audioControls, campMusic, gauntletMusic, hallMusic } from "./audio.js";
import { showMap } from "./map-view.js";
import {
  newRun,
  offer,
  bargain,
  configure,
  enter,
  buy,
  price,
  checkpoint,
  proceed,
  items,
} from "./run.js";
import { hp, points, cost, cap } from "./progression.js";
import { heroes, heroClass, modes } from "./classes.js";
import { characterSheet, celebrate } from "./development.js";
import { spells, roster } from "./abilities.js";
import "./run.css";
import { liveKey, practiceKey, startKey } from "./world.js";
function button(label, fn, disabled = false) {
  const el = document.createElement("button");
  el.textContent = label;
  el.onclick = fn;
  el.disabled = disabled;
  return el;
}
const img = (file) => new URL("./art/" + file + ".webp", location.href).href;
function item(id) {
  const box = document.createElement("div");
  box.className = "treasure";
  box.innerHTML = `<img alt="" src="${img("mark-" + id)}"><span>${items[id].name}<small>${items[id].effect}</small></span>`;
  return box;
}
export function playRun(params, icon, practiceRun = null, navigation) {
  const practice = !!practiceRun;
  const sandbox = params.get("practice") === "world",
    storage = sandbox ? sessionStorage : localStorage,
    key = sandbox ? practiceKey : liveKey;
  const saves = "?adventure=saves" + (sandbox ? "&copy" : "");
  if (sandbox && !storage.getItem(key)) {
    location.replace("?adventure=practice");
    return;
  }
  let raw,
    run = practiceRun;
  if (!practice) {
    raw = storage.getItem(key);
    try {
      run = raw
        ? JSON.parse(raw)
        : newRun(
            params.has("seed")
              ? Number(params.get("seed"))
              : crypto.getRandomValues(new Uint32Array(1))[0],
          );
      if (
        run.version !== 1 ||
        !Array.isArray(run.hero.relics) ||
        !Object.hasOwn(heroes, run.hero.classId ?? "mara") ||
        !Object.hasOwn(modes, run.difficulty ?? "standard") ||
        !["map", "fight", "Merchant", "Camp", "loss", "win"].includes(run.phase)
      )
        throw Error("Invalid run");
    } catch {
      const root = document.querySelector("#app");
      root.replaceChildren(
        "Unable to read this Gauntlet save. ",
        button("Return to hall", () => location.assign("./")),
        button("Reset Gauntlet", () => {
          if (confirm("Discard unreadable Gauntlet progress?")) {
            storage.removeItem(key);
            location.reload();
          }
        }),
      );
      return;
    }
  }
  const h = run.hero,
    mode = run.difficulty ?? "standard",
    { title } = heroClass(h),
    app = document.querySelector("#app");
  const leave = () => location.assign(sandbox ? saves : "./");
  function save() {
    if (practice) return;
    if (storage.getItem(key) !== raw) {
      alert("This run changed in another tab. Reloading.");
      location.reload();
      throw Error("Stale run");
    }
    const data = JSON.stringify(run);
    try {
      storage.setItem(key, data);
    } catch {
      alert("Could not save this run. Check available browser storage.");
      leave();
      throw Error("Save failed");
    }
    raw = data;
  }
  const hubPhases = ["map", "Merchant", "Camp"];
  const quiet =
    navigation && !practice && !sandbox && hubPhases.includes(run.phase);
  function reload() {
    save();
    if (quiet && hubPhases.includes(run.phase)) void navigation.render();
    else location.reload();
  }
  function end() {
    if (practice) return location.reload();
    if (sandbox) {
      if (confirm("Reset this practice to its starting checkpoint?")) {
        storage.setItem(key, storage.getItem(startKey));
        location.reload();
      }
      return;
    }
    if (
      confirm(
        "End this run and lose its progress? Your Hall character is unaffected.",
      )
    ) {
      if (storage.getItem(key) === raw) storage.removeItem(key);
      leave();
    }
  }
  if (!raw) save();
  document.title = sandbox ? "Gauntlet practice" : "The Gauntlet";
  document.body.classList.add("running");
  const panel = document.createElement("dialog");
  panel.className = "run-panel";
  document.body.append(panel);
  function summary() {
    const div = document.createElement("div");
    div.className = "run-line";
    div.textContent = `Lv ${h.level} · ${run.hp}/${hp(h)} HP · ${h.gold} gold · ${h.relics.length} relics`;
    return div;
  }
  function setup() {
    panel.className = "run-panel";
    panel.setAttribute("aria-label", "Choose champion");
    let pick = h.classId ?? "mara";
    const grid = document.createElement("div");
    grid.className = "hero-picks";
    const preview = document.createElement("section");
    preview.className = "starter-preview";
    preview.setAttribute("aria-live", "polite");
    const select = document.createElement("select");
    select.setAttribute("aria-label", "Difficulty");
    const detail = document.createElement("p");
    for (const [id, d] of Object.entries(modes))
      select.add(new Option(d.name, id, false, id === mode));
    select.onchange = () => (detail.textContent = modes[select.value].detail);
    select.onchange();
    function choose(id) {
      pick = id;
      for (const b of grid.children)
        b.setAttribute("aria-pressed", b.dataset.hero === pick);
      const hero = heroes[id];
      preview.innerHTML =
        `<h2>${hero.title} · ${hero.base} HP</h2><p>${hero.passive}</p>` +
        roster[id].spells
          .map((key) => {
            const { name, cost, description } = spells[key];
            const price = Object.entries(cost)
              .map(([color, n]) => icon(color, 17) + n)
              .join(" ");
            return `<div class="starter"><strong>${name}</strong><span>${price}</span><p>${description}</p></div>`;
          })
          .join("");
    }
    for (const id of Object.keys(heroes)) {
      const b = button("", () => choose(id));
      b.dataset.hero = id;
      b.innerHTML = `<img alt="" src="${img(id + "-idle")}"><strong>${roster[id].name}</strong>`;
      b.setAttribute("aria-label", roster[id].name + " · " + heroes[id].title);
      grid.append(b);
    }
    choose(pick);
    panel.innerHTML = "<h1>Choose your champion</h1>";
    const label = document.createElement("label");
    label.append("Difficulty", select);
    panel.append(
      grid,
      preview,
      label,
      detail,
      button("Confirm choices", () => {
        configure(run, pick, select.value);
        reload();
      }),
      button("Cancel", () => panel.close()),
    );
    panel.showModal();
  }
  function sheet(finish) {
    characterSheet({
      panel,
      run,
      button,
      icon,
      item,
      img,
      save,
      end,
      finish,
      sandbox,
    });
  }
  function relics() {
    panel.replaceChildren(
      button("Close", () => panel.close()),
      summary(),
    );
    const intro = document.createElement("p");
    intro.textContent =
      title + " · " + modes[mode].name + " · " + heroClass(h).passive;
    const heading = document.createElement("h2");
    heading.textContent = "Active relics";
    panel.append(intro, heading);
    if (!h.relics.length)
      panel.append("Defeat elites or visit merchants to collect relics.");
    for (const id of h.relics) panel.append(item(id));
    panel.showModal();
  }
  if (run.phase === "map") {
    const gear = button("", () => sheet()),
      line = summary();
    function refresh() {
      line.textContent = summary().textContent;
      gear.textContent = points(h)
        ? "Character · Spend " + points(h) + " pts"
        : "Character";
      gear.classList.toggle("unspent", points(h) > 0);
    }
    refresh();
    panel.onclose = refresh;
    const chooser = button("", setup);
    const current = h.classId ?? "mara";
    chooser.innerHTML = `<img alt="" src="${img(current + "-idle")}"><span><strong>Choose champion</strong><small>${title} · ${modes[mode].name}</small></span><b aria-hidden="true">›</b>`;
    showMap(params, {
      ...run,
      navigation: quiet ? navigation : undefined,
      sandbox,
      saves,
      setup: run.cycle === 1 && !run.path.length && !h.wins ? chooser : null,
      gear,
      stats: line,
      enter: (id) => {
        enter(run, id);
        reload();
      },
    });
    return;
  }
  if (run.phase === "fight" || run.finalBoard) {
    const region = run.node.region;
    if (run.phase === "fight") gauntletMusic(region);
    const i = [
      "Village",
      "Blackwood",
      "Cemetery",
      "Abbey",
      "Pass",
      "Keep",
    ].findIndex((k) => region.includes(k));
    document.body.style.setProperty(
      "--cathedral",
      'url("' + img(i < 0 ? "throne" : "land-" + i) + '")',
    );
    document.querySelector("h1").textContent = practice
      ? "King practice"
      : sandbox
        ? "Practice +" + (run.cycle - 1)
        : region;
    const relicButton = button("Relics · " + h.relics.length, relics);
    relicButton.className = "relic-list";
    if (h.relics.length) relicButton.prepend(item(h.relics.at(-1)).firstChild);
    return {
      practice,
      sandbox,
      saves,
      hero: h,
      state: run.battle ?? run.finalBoard,
      resumeResult: run.finalBoard ? result : null,
      enemy: run.enemy,
      picture: typeof run.foe === "number" ? img("host-" + run.foe) : null,
      relicButton,
      checkpoint: (s, action, cause) => {
        if (s.phase === "over") gauntletMusic();
        if (practice) {
          if (s.phase === "over") {
            const dialog = document.createElement("dialog");
            dialog.className = "run-card spoils";
            dialog.oncancel = (e) => e.preventDefault();
            dialog.innerHTML = `<h1>${s.winner ? "Defeat" : "The King has fallen"}</h1><p>Practice · Turn ${s.turn} · Your saves are unchanged.</p>`;
            if (s.winner && cause)
              dialog.querySelector("p").prepend("Defeated by " + cause + " · ");
            dialog.append(
              button("Restart practice", end),
              button("Exit practice", leave),
            );
            document.body.append(dialog);
            dialog.showModal();
          }
          return;
        }
        checkpoint(run, s, cause);
        save();
        if (run.phase !== "fight") result();
      },
      leave,
      abandon: end,
    };
  }
  function result() {
    const loss = run.phase === "loss",
      boss = run.node.type === "Boss",
      d = run.reward,
      max = h.level === cap;
    const dialog = document.createElement("dialog");
    dialog.className = "run-card spoils";
    dialog.setAttribute("aria-labelledby", "verdict");
    dialog.oncancel = (e) => e.preventDefault();
    const meter = max ? 1 : cost(h.level);
    dialog.innerHTML = `
    <img class="crest" alt="" src="${img(loss ? "node-elite" : "sun")}">
    <h1 id="verdict">${loss ? "Defeat" : boss ? (run.foe === 8 ? "The King has fallen" : "Throne conquered") : "Victory"}</h1>
    <div class="fallen-name"></div>
    ${
      loss
        ? `<p class="retry-health">Retry with ${run.hp} HP on a new board. No rewards earned.</p>`
        : `
    <div class="earnings"><span>${icon("P", 30)} +${d.xp}</span><span>${icon("C", 30)} +${d.gold}</span><span>+${d.heal} HP</span></div>`
    }
    <div class="levels"><span>Lv ${h.level}</span><progress aria-label="Experience" max="${meter}" value="${max ? 1 : h.xp}"></progress><span>${max ? "Max" : "Lv " + (h.level + 1)}</span></div>
    <div class="xp-count">${max ? "Maximum level" : icon("P", 21) + " " + h.xp + " / " + meter + " · " + (meter - h.xp) + " remaining"}</div>
    <div class="totals"><span>${run.hp} / ${hp(h)} HP</span><span>${icon("C", 22)} ${h.gold} total</span><span>Active relics · ${h.relics.length}</span></div>`;
    dialog.querySelector(".fallen-name").textContent = run.enemy;
    if (loss && run.defeat)
      dialog
        .querySelector(".retry-health")
        .prepend("Defeated by " + run.defeat + ". ");
    if (run.finalBoard) {
      const b = run.finalBoard;
      dialog
        .querySelector(".fallen-name")
        .append(" · Turn " + b.turn + " · Best chain " + b.longest);
    }
    if (!loss && d.drop) dialog.append("New relic activated", item(d.drop));
    function finish() {
      proceed(run);
      reload();
    }
    const leveled = !loss && d.previous?.level < h.level;
    const advance = button(
      loss
        ? "Retry"
        : leveled
          ? "Level up · Allocate points"
          : boss
            ? "Begin ascent " + (run.cycle + 1)
            : "Return to map",
      finish,
    );
    advance.className = "advance";
    dialog.append(advance);
    if (sandbox) dialog.prepend("Practice +" + (run.cycle - 1));
    if (loss)
      dialog.append(button(sandbox ? "Reset practice" : "End run", end));
    else if (!leveled) {
      dialog.append(button("Character · " + points(h) + " pts", () => sheet()));
      panel.onclose = () => {
        dialog.querySelector(".totals span").textContent =
          run.hp + " / " + hp(h) + " HP";
        advance.nextElementSibling.textContent =
          "Character · " + points(h) + " pts";
      };
    }
    dialog.append(button("Gauntlet saves", () => location.assign(saves)));
    document.body.append(dialog);
    dialog.showModal();
    if (!loss && d.previous && d.previous.level < cap) {
      celebrate(
        dialog,
        h,
        d.previous,
        () => sheet(finish),
        params.get("speed") === "0" ||
          document.querySelector("#speed")?.value === "0" ||
          matchMedia("(prefers-reduced-motion: reduce)").matches,
      );
    }
  }
  // Old saves may have settled rewards without a final board.
  if (["win", "loss"].includes(run.phase)) {
    app.hidden = true;
    result();
    return;
  }
  if (run.phase === "Merchant") hallMusic(true);
  else campMusic();
  const merchant = run.phase === "Merchant",
    scene = merchant ? "merchant" : "camp";
  document.body.style.setProperty("--scene", 'url("' + img(scene) + '")');
  app.className = "run-card";
  app.innerHTML = `<h1>${merchant ? "The Merchant" : "The Encampment"}</h1><img class="stop-art" alt="" src="${img(scene)}">`;
  const line = summary();
  if (sandbox) app.prepend("Practice +" + (run.cycle - 1));
  app.append(line);
  if (!merchant && run.living) {
    const encounter = offer(run),
      card = document.createElement("section");
    card.className = "crossroads";
    if (encounter) {
      card.innerHTML =
        '<img alt="" src="' +
        img("host-20") +
        '"><h2>' +
        encounter.name +
        "</h2><p>" +
        encounter.story +
        "</p>";
      if (encounter.id) card.append(item(encounter.id));
      encounter.choices.forEach(([label, enabled], i) =>
        card.append(
          button(
            label,
            () => {
              if (bargain(run, i)) reload();
            },
            !enabled,
          ),
        ),
      );
    } else card.textContent = run.deal;
    app.append(card);
  }
  if (merchant) {
    const offers = new Map();
    const receipt = document.createElement("div");
    receipt.setAttribute("role", "status");
    function refresh() {
      line.textContent = summary().textContent;
      for (const [i, el] of offers) {
        if (!run.stock[i]) {
          el.textContent = "Sold";
          el.disabled = true;
          continue;
        }
        const p = price(run, i);
        el.textContent = "Buy · " + p;
        el.disabled = p > h.gold;
      }
    }
    for (const [i, id] of run.stock.entries())
      if (id) {
        const el = item(id);
        const purchase = button("Buy", () => {
          if (!buy(run, i)) return;
          save();
          refresh();
          el.className = "sold-item";
          receipt.textContent = items[id].name + " activated";
        });
        offers.set(i, purchase);
        el.append(purchase);
        app.append(el);
      }
    if (!offers.size) receipt.textContent = "Sold out";
    app.append(receipt);
    refresh();
  }
  app.append(
    button(merchant ? "Leave shop" : "Rest · +40% HP", () => {
      proceed(run);
      reload();
    }),
  );
  app.append(
    button("Gauntlet saves", () => location.assign(saves)),
    audioControls(),
  );
}
