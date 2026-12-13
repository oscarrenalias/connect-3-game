import { showMap } from "./map-view.js";
import {
  newRun,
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
const key = "gauntlet.v1";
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
export function playRun(params, icon) {
  let raw = localStorage.getItem(key);
  let run;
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
          localStorage.removeItem(key);
          location.reload();
        }
      }),
    );
    return;
  }
  const h = run.hero,
    mode = run.difficulty ?? "standard",
    { title } = heroClass(h),
    app = document.querySelector("#app");
  const leave = () => location.assign("./");
  function save() {
    if (localStorage.getItem(key) !== raw) {
      alert("This run changed in another tab. Reloading.");
      location.reload();
      throw Error("Stale run");
    }
    const data = JSON.stringify(run);
    try {
      localStorage.setItem(key, data);
    } catch {
      alert("Could not save this run. Check available browser storage.");
      leave();
      throw Error("Save failed");
    }
    raw = data;
  }
  function reload() {
    save();
    location.reload();
  }
  function end() {
    if (
      confirm(
        "End this run and lose its progress? Your Hall character is unaffected.",
      )
    ) {
      if (localStorage.getItem(key) === raw) localStorage.removeItem(key);
      leave();
    }
  }
  if (!raw) save();
  document.title = "The Gauntlet";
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
    characterSheet({ panel, run, button, icon, item, img, save, end, finish });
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
    document.querySelector("h1").textContent = region;
    const relicButton = button("Relics · " + h.relics.length, relics);
    relicButton.className = "relic-list";
    if (h.relics.length) relicButton.prepend(item(h.relics.at(-1)).firstChild);
    return {
      hero: h,
      state: run.battle ?? run.finalBoard,
      resumeResult: run.finalBoard ? result : null,
      enemy: run.enemy,
      picture: typeof run.foe === "number" ? img("host-" + run.foe) : null,
      relicButton,
      checkpoint: (s) => {
        checkpoint(run, s);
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
    <h1 id="verdict">${loss ? "Defeat" : boss ? "The King has fallen" : "Victory"}</h1>
    <div class="fallen-name"></div>
    ${
      loss
        ? "<p>Retry with your starting health and a new board. No rewards earned.</p>"
        : `
    <div class="earnings"><span>${icon("P", 30)} +${d.xp}</span><span>${icon("C", 30)} +${d.gold}</span><span>+${d.heal} HP</span></div>`
    }
    <div class="levels"><span>Lv ${h.level}</span><progress aria-label="Experience" max="${meter}" value="${max ? 1 : h.xp}"></progress><span>${max ? "Max" : "Lv " + (h.level + 1)}</span></div>
    <div class="xp-count">${max ? "Maximum level" : icon("P", 21) + " " + h.xp + " / " + meter + " · " + (meter - h.xp) + " remaining"}</div>
    <div class="totals"><span>${run.hp} / ${hp(h)} HP</span><span>${icon("C", 22)} ${h.gold} total</span><span>Active relics · ${h.relics.length}</span></div>`;
    dialog.querySelector(".fallen-name").textContent = run.enemy;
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
    if (loss) dialog.append(button("End run", end));
    else if (!leveled) {
      dialog.append(button("Character · " + points(h) + " pts", () => sheet()));
      panel.onclose = () => {
        dialog.querySelector(".totals span").textContent =
          run.hp + " / " + hp(h) + " HP";
        dialog.lastElementChild.textContent =
          "Character · " + points(h) + " pts";
      };
    }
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
  const merchant = run.phase === "Merchant",
    scene = merchant ? "merchant" : "camp";
  document.body.style.setProperty("--scene", 'url("' + img(scene) + '")');
  app.className = "run-card";
  app.innerHTML = `<h1>${merchant ? "The Merchant" : "The Encampment"}</h1><img class="stop-art" alt="" src="${img(scene)}">`;
  const line = summary();
  app.append(line);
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
}
