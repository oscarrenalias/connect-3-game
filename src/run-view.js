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
  invest,
  equipSpell,
} from "./run.js";
import { hp, points, cost, cap } from "./progression.js";
import { heroes, heroClass, modes } from "./classes.js";
import { stats } from "./relics.js";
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
    { unlocks, title, passive } = heroClass(h),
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
  function sheet() {
    panel.replaceChildren(
      button("Close", () => panel.close()),
      summary(),
    );
    const intro = document.createElement("p");
    intro.textContent = title + " · " + modes[mode].name + " · " + passive;
    panel.append(intro);
    if (run.phase === "map") {
      panel.insertAdjacentHTML(
        "beforeend",
        `<h2>Attributes · ${points(h)} left</h2><p>${h.level === cap ? "Maximum level" : h.xp + " / " + cost(h.level) + " XP"}</p>`,
      );
      for (const [k, [name, effect]] of Object.entries(stats)) {
        panel.append(
          button(
            name +
              " " +
              h.stats[k] +
              " · " +
              (k === "sorcery" && h.classId === "cael"
                ? "+1 spell damage or healing every 3 points"
                : effect),
            () => {
              invest(run, k);
              save();
              sheet();
            },
            !points(h),
          ),
        );
      }
      panel.insertAdjacentHTML("beforeend", "<h2>Spellbook</h2>");
      const next = Object.entries(unlocks).find(([, level]) => level > h.level);
      if (next)
        panel.insertAdjacentHTML(
          "beforeend",
          `<p>Level ${next[1]} · ${spells[next[0]].name} · ${spells[next[0]].description}</p>`,
        );
      for (const [i, id] of h.book.entries()) {
        const select = document.createElement("select");
        select.setAttribute("aria-label", "Spell " + (i + 1));
        for (const k of Object.keys(unlocks))
          if (unlocks[k] <= h.level && (k === id || !h.book.includes(k)))
            select.add(
              new Option(
                spells[k].name + " · " + spells[k].description,
                k,
                false,
                k === id,
              ),
            );
        select.onchange = () => {
          equipSpell(run, i, select.value);
          save();
          sheet();
        };
        panel.append(select);
      }
    }
    panel.insertAdjacentHTML("beforeend", "<h2>Active relics</h2>");
    if (!h.relics.length)
      panel.append("Defeat elites or visit merchants to collect relics.");
    for (const id of h.relics) panel.append(item(id));
    if (run.phase === "map") panel.append(button("End run", end));
    if (!panel.open) panel.showModal();
  }
  if (run.phase === "map") {
    const gear = button("Character · " + points(h) + " pts", sheet),
      line = summary();
    panel.onclose = () => {
      line.textContent = summary().textContent;
      gear.textContent = "Character · " + points(h) + " pts";
    };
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
    const relicButton = button("Relics · " + h.relics.length, sheet);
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
    dialog.append(
      button(
        loss
          ? "Retry"
          : boss
            ? "Begin ascent " + (run.cycle + 1)
            : "Return to map",
        () => {
          proceed(run);
          reload();
        },
      ),
    );
    if (loss) dialog.append(button("End run", end));
    document.body.append(dialog);
    dialog.showModal();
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
