import { showMap } from "./map-view.js";
import {
  newRun,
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
import { stats, unlocks } from "./relics.js";
import { spells } from "./abilities.js";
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
export function playRun(params) {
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
  function sheet() {
    panel.replaceChildren(
      button("Close", () => panel.close()),
      summary(),
    );
    if (run.phase === "map") {
      panel.insertAdjacentHTML(
        "beforeend",
        `<h2>Attributes · ${points(h)} left</h2><p>${h.level === cap ? "Maximum level" : h.xp + " / " + cost(h.level) + " XP"}</p>`,
      );
      for (const [k, [name, effect]] of Object.entries(stats)) {
        panel.append(
          button(
            name + " " + h.stats[k] + " · " + effect,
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
    showMap(params, {
      ...run,
      gear,
      stats: line,
      enter: (id) => {
        enter(run, id);
        reload();
      },
    });
    return;
  }
  if (run.phase === "fight") {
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
      state: run.battle,
      enemy: run.enemy,
      picture: typeof run.foe === "number" ? img("host-" + run.foe) : null,
      relicButton,
      checkpoint: (s) => {
        checkpoint(run, s);
        save();
        if (run.phase !== "fight") location.reload();
      },
      leave,
      abandon: end,
    };
  }
  const merchant = run.phase === "Merchant",
    camp = run.phase === "Camp",
    loss = run.phase === "loss",
    boss = run.node.type === "Boss";
  document.body.style.setProperty(
    "--scene",
    'url("' +
      img(
        merchant ? "merchant" : camp ? "camp" : boss ? "throne" : "gauntlet",
      ) +
      '")',
  );
  app.className = "run-card";
  app.innerHTML = `<h1>${merchant ? "The Merchant" : camp ? "The Encampment" : loss ? "Defeat" : boss ? "The King has fallen" : "Victory"}</h1>`;
  if (merchant || camp)
    app.insertAdjacentHTML(
      "beforeend",
      `<img class="stop-art" alt="" src="${img(merchant ? "merchant" : "camp")}">`,
    );
  app.append(summary());
  if (merchant) {
    for (const [i, id] of run.stock.entries())
      if (id) {
        const el = item(id),
          p = price(run, i);
        el.append(
          button(
            "Buy · " + p,
            () => {
              if (buy(run, i)) reload();
            },
            p > h.gold,
          ),
        );
        app.append(el);
      }
    if (!run.stock.some(Boolean)) app.append("Sold out");
  } else if (!camp) {
    const d = run.reward;
    app.insertAdjacentHTML(
      "beforeend",
      `<p>${run.enemy}</p><p>${loss ? "Retry with your original health and a new board. No rewards earned." : `+${d.xp} XP · +${d.gold} gold · +${d.heal} HP`}</p>`,
    );
    if (!loss && d.drop) {
      app.append("Relic activated", item(d.drop));
    }
  }
  app.append(
    button(
      merchant
        ? "Leave shop"
        : camp
          ? "Rest · +40% HP"
          : loss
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
  if (loss) app.append(button("End run", end));
}
