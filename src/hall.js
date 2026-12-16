import { audioControls, hallMusic } from "./audio.js";
import { roster, spells } from "./abilities.js";
import { relics, stats, unlocks } from "./relics.js";
import {
  newHero,
  opponent,
  encounters,
  readSave,
  rewards,
  hp,
  points,
  cost,
  cap,
} from "./progression.js";
import "./hall.css";

const key = "wardens-hall.v1";
const $ = (q) => document.querySelector(q);
function seal(id) {
  return `<span class="medal">${id ? `<img alt="" draggable="false" src="./art/mark-${id}.webp">` : ""}</span>`;
}
function describe(id) {
  const r = relics[id];
  return r
    ? r.name + " · " + r.effect + " " + r.lore
    : "Empty relic slot · Win encounters to find relics.";
}
function xp(h) {
  return `<div class="track"><i style="width:${percent(h)}%"></i></div><small>Level ${h.level} · ${h.level === cap ? "Maximum level" : h.xp + " / " + cost(h.level) + " XP"} · ${h.gold} gold</small>`;
}
const percent = (h) => (h.level === cap ? 100 : (h.xp / cost(h.level)) * 100);
function animateXP(before, h) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const frames = [{ width: percent(before) + "%" }];
  for (let i = before.level; i < h.level; i++)
    frames.push(
      { width: "100%" },
      { width: "100%", easing: "steps(1,end)" },
      { width: "0%" },
    );
  frames.push({ width: percent(h) + "%" });
  $("#hall .track i").animate(frames, {
    duration: 800 + 550 * (h.level - before.level),
    easing: "ease-out",
  });
}
export function hall(manifest, params, icon, navigation, worlds) {
  const root = document.createElement("section");
  root.id = "hall";
  document.body.append(root);
  let raw,
    hero,
    battle = null,
    state,
    bad = false;
  try {
    raw = localStorage.getItem(key);
    if (raw !== null) {
      const decoded = readSave(raw);
      ({ hero, battle } = decoded.data);
      state = decoded.state;
    }
  } catch {
    bad = true;
  }
  function persist(next, active = null) {
    const value = JSON.stringify({ version: 1, hero: next, battle: active });
    try {
      if (localStorage.getItem(key) !== raw)
        throw Error("Changed in another tab. Reload before continuing.");
      localStorage.setItem(key, value);
    } catch (e) {
      alert("Could not save. " + e.message);
      return false;
    }
    raw = value;
    hero = next;
    battle = active;
    bad = false;
    return true;
  }
  const art = (id, pose = "idle") =>
    "./art/" +
    (manifest.enemies[id] ?? manifest.portraits[roster[id].portrait][pose]);
  const actions = [];
  function button(text, run, cls = "", disabled = false) {
    const index = actions.push(run) - 1;
    return `<button data-run="${index}" class="${cls}" ${disabled ? "disabled" : ""}>${text}</button>`;
  }
  root.onclick = (e) => {
    const b = e.target.closest("[data-run]");
    if (b) actions[b.dataset.run]();
  };
  function screen(html, mode = "page") {
    hallMusic(mode === "title-screen");
    root.hidden = false;
    root.className = mode;
    root.innerHTML = html;
    document.title = "The Warden’s Hall";
    if (mode !== "outcome") $("#app").hidden = true;
  }
  function route(page) {
    const q = new URLSearchParams({ adventure: page });
    for (const k of ["speed", "seed", "delay"])
      if (params.has(k)) q.set(k, params.get(k));
    navigation.go("?" + q);
  }
  function home() {
    actions.length = 0;
    const legacy = params.has("adventure");
    const options = [];
    if (legacy) {
      if (hero) {
        options.push(
          button(
            "Continue",
            () => route(battle ? "battle" : "encounters"),
            "primary",
          ),
        );
        options.push(
          `<p>${hero.name} · Level ${hero.level}${battle ? " · In battle" : ""}</p>`,
        );
        options.push(
          button("Character", () => route("character"), "", !!battle),
        );
      }
      if (bad)
        options.push(
          '<p role="alert">Cannot read local save. Import a backup or create a new character.</p>',
        );
      options.push(button("New character", create, hero ? "" : "primary"));
    }
    options.push(button("The Gauntlet", () => route("gauntlet"), "primary"));
    options.push(
      button(legacy ? "Standalone duel" : "Duel", () =>
        navigation.go(legacy ? "?duel" : "?duel=select"),
      ),
    );
    if (legacy)
      options.push(button("Manage save", () => route("manage"), "quiet"));
    screen(
      `<div class="title-panel"><div class="sun">✦</div><h1><small>The</small>Warden’s<br>Hall</h1><div class="filigree">◆</div>${options.join("")}</div>`,
      "title-screen",
    );
    root.querySelector(".title-panel").append(audioControls());
  }
  function create() {
    actions.length = 0;
    screen(`<div class="parchment narrow"><h2>Swear the oath</h2><img class="mini" src="${art("mara")}" alt="Paladin"><p>Paladin of the Dawn · 40 HP</p>
 <form><label>Character name<br><input name="name" required maxlength="16" value="Mara" autocomplete="off"></label>
 <p role="alert"></p><button class="primary">Begin adventure</button></form>
 ${button("Back", home, "quiet")}</div>`);
    $("#hall form").onsubmit = (e) => {
      e.preventDefault();
      try {
        const h = newHero(e.target.elements.name.value);
        if (
          raw != null &&
          !confirm("Replace the current character and progress?")
        )
          return;
        if (persist(h)) route("encounters");
      } catch {
        $("#hall [role=alert]").textContent =
          "Enter 1–16 letters, spaces, apostrophes or hyphens.";
      }
    };
  }
  function manage() {
    actions.length = 0;
    screen(
      `<div class="parchment narrow"><h2>Manage save</h2><nav class="save-links"><a href="?adventure=saves">Gauntlet saves</a><a href="?adventure=practice">Playtest</a></nav><h3>Hall save</h3><p>Import and download cover your Hall character and duel only. Your Gauntlet run is saved separately in this browser.</p><label>Load a backup file<input type="file" accept=".json,application/json"></label><textarea aria-label="Save JSON" rows="7"></textarea><p role="alert"></p>${button(
        "Download",
        () => {
          const a = document.createElement("a");
          a.href = URL.createObjectURL(
            new Blob([raw], { type: "application/json" }),
          );
          a.download = "wardens-hall.json";
          a.click();
          setTimeout(() => URL.revokeObjectURL(a.href), 1000);
        },
        "",
        !raw,
      )} ${button(
        "Import",
        () => {
          try {
            const saved = readSave($("#hall textarea").value).data;
            if (raw !== null && !confirm("Replace your local save?")) return;
            if (persist(saved.hero, saved.battle)) route("home");
          } catch {
            $("#hall [role=alert]").textContent =
              "Invalid save. Your character is unchanged.";
          }
        },
        "primary",
      )} ${button("Back", () => route("home"), "quiet")}</div>`,
    );
    $("#hall .parchment").append($(".build-id").cloneNode(true));
    const practice = document.createElement("div");
    practice.className = "king-practice";
    practice.innerHTML =
      '<h3>Hollow King practice</h3><p>Try a level 8 champion without changing either save.</p><select aria-label="Practice champion"></select><div><a href="?practice=king">Full battle</a><a href="?practice=eclipse">Watch Eclipse</a></div>';
    const pick = practice.querySelector("select");
    for (const id of ["mara", "cael", "rhea", "orin"])
      pick.add(new Option(roster[id].name, id));
    pick.onchange = () => {
      for (const a of practice.querySelectorAll("a")) {
        const url = new URL(a.href);
        url.searchParams.set("hero", pick.value);
        a.href = url.href;
      }
    };
    $("#hall .parchment").append(practice);
    $("#hall textarea").value = raw ?? "";
    $("#hall input").onchange = async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const area = $("#hall textarea");
      try {
        area.value = await file.text();
      } catch {
        area.value = "";
      }
    };
  }
  function start(id) {
    const seed = params.has("seed")
      ? Number(params.get("seed"))
      : crypto.getRandomValues(new Uint32Array(1))[0];
    if (
      persist(hero, {
        seed:
          Number.isInteger(seed) && seed >= 0 && seed <= 4294967295 ? seed : 1,
        id,
        actions: [],
      })
    )
      route("battle");
  }
  function choose() {
    actions.length = 0;
    screen(`<div class="parchment"><div class="eyebrow">${hero.name} · Paladin of the Dawn</div><h2>Choose an encounter</h2>${xp(hero)}
 <div class="lineup">${encounters
   .map((id) => {
     const d = opponent(hero, id);
     return button(
       `<img alt="" src="${art(id)}"><strong>${roster[id].name}</strong><small>Lv. ${d.level} · ${d.hp} HP · ${d.difficulty}</small><span>${roster[id].role}</span><small>+${d.xp} XP · ${d.gold} gold</small>`,
       () => start(id),
       "foe " + id,
     );
   })
   .join("")}</div>
 <p>Win to claim the listed bonus and a relic while eligible discoveries remain.</p>
 ${button("Character" + (points(hero) ? " · " + points(hero) + " points" : ""), () => route("character"), "primary")} ${button("Main menu", () => route("home"))}</div>`);
  }
  function sheet(tab = "Attributes", slot = 0) {
    actions.length = 0;
    const h = hero;
    function change(fn, nextSlot = slot) {
      const next = structuredClone(h);
      fn(next);
      if (persist(next)) sheet(tab, nextSlot);
    }
    const equipped = (id, i) =>
      button(
        seal(id) + (id ? relics[id].name : "Empty slot"),
        () => sheet("Relics", i),
        tab === "Relics" && slot === i ? "picked" : "",
      );
    const spellsBar = h.book
      .map((k, i) =>
        button(
          spells[k].name,
          () => sheet("Spellbook", i),
          tab === "Spellbook" && slot === i ? "picked" : "",
        ),
      )
      .join("");
    let list;
    if (tab === "Attributes")
      list =
        `<p>${points(h)} unspent points · ${hp(h)} maximum HP</p>` +
        Object.entries(stats)
          .map(
            ([k, [name, msg]]) =>
              `<div class="trait"><div>${name}<small>${msg}</small></div><b>${h.stats[k]}</b>${button("+", () => change((n) => n.stats[k]++), "increase", !points(h))}</div>`,
          )
          .join("");
    if (tab === "Relics")
      list =
        `<p>Select a slot, then a relic · ${h.collection.length} of 10 collected</p>` +
        h.collection
          .map((k) => {
            const r = relics[k],
              on = h.relics.includes(k);
            return button(
              `${seal(k)}<span>${r.name} · ${on ? "Remove" : "Equip"}<small>${r.effect}</small><em>${r.lore}</em></span>`,
              () =>
                change(
                  (n) => {
                    if (on) n.relics.splice(n.relics.indexOf(k), 1);
                    else n.relics[Math.min(slot, n.relics.length)] = k;
                  },
                  on ? 0 : 1,
                ),
              "entry" + (on ? " picked" : ""),
            );
          })
          .join("") +
        Object.entries(relics)
          .filter(([id]) => !h.collection.includes(id))
          .map(
            ([, r]) =>
              `<small>◇ Undiscovered · ${r.foe ? roster[r.foe].name : "Any victory"}</small>`,
          )
          .join("");
    if (tab === "Spellbook")
      list =
        "<p>Select an equipped spell, then its replacement.</p>" +
        Object.keys(unlocks)
          .map((k) => {
            const d = spells[k],
              locked = unlocks[k] > h.level,
              on = h.book.includes(k);
            return button(
              `<b>${d.icon}</b><span>${d.name} ${locked ? " · Level " + unlocks[k] : on ? " · Equipped" : ""} ${Object.entries(
                d.cost,
              )
                .map(([t, n]) => icon(t, 18) + n)
                .join(" ")}<small>${d.description}</small></span>`,
              () => change((n) => (n.book[slot] = k)),
              "entry" + (on ? " owned" : ""),
              locked || on,
            );
          })
          .join("");
    screen(`<div class="parchment character"><div><img class="mini" alt="" src="${art("mara")}"><h2>${h.name}</h2>${xp(h)}<h4>Relics</h4><div class="pair">${equipped(h.relics[0], 0)}${equipped(h.relics[1], 1)}</div><h4>Equipped spells</h4><div class="pair">${spellsBar}</div>${h.relics.includes("ash") ? "<p>+ Ashfall · Grimoire of Ash</p>" : ""}</div>
 <div><nav>${["Attributes", "Relics", "Spellbook"].map((k) => button(k, () => sheet(k), tab === k ? "picked" : "")).join("")}</nav><div class="library">${list}</div></div>
 <div class="bottom">${button("Encounters", () => route("encounters"), "primary")} ${button("Main menu", () => route("home"))}</div></div>`);
  }
  function result(s, before, summary) {
    actions.length = 0;
    const [f, e] = s.fighters,
      { won, xp: earned, gold, learned, drop } = summary;
    const id = e.id;
    function equipReward() {
      if (hero.relics.length === 2) {
        route("relics");
        return;
      }
      if (persist({ ...hero, relics: [...hero.relics, drop] })) {
        $("#hall .equip-reward").previousElementSibling.textContent =
          "Equipped for your next battle";
        $("#hall .equip-reward").remove();
      }
    }
    screen(
      `<div class="parchment narrow"><h2 class="${won ? "victory" : "defeat"}">${won ? "Victory" : "Defeat"}</h2><img class="fallen" alt="" src="${art(id, won ? "defeated" : "idle")}"><h3>${roster[id].name}</h3>
 <div class="tally">${[
   ["Turns", s.turn],
   ["Longest chain", s.longest],
   ["Damage dealt", e.received],
   ["Damage taken", f.received],
   ["Experience", f.P + " matched + " + (earned - f.P) + " bonus"],
   ["Gold", f.C + " matched + " + (gold - f.C) + " bonus"],
 ]
   .map(([label, v]) => `<div>${label}<b>${v}</b></div>`)
   .join("")}</div>
 ${xp(hero)}
 ${before.level < hero.level ? `<p class="level">Level up · ${points(hero)} points available</p>` : ""}
 ${learned.map((k) => "<p>Spell unlocked · " + spells[k].name + "</p>").join("")}
 ${drop ? `<div class="loot">${seal(drop)}<div>Relic found · ${relics[drop].name}<small>${relics[drop].effect}</small><small>Collected · Not equipped</small>${button(hero.relics.length === 2 ? "Choose a slot" : "Equip now", equipReward, "equip-reward")}</div></div>` : ""}
 ${button("Continue", () => route("encounters"), "primary")} ${button("Character", () => route("character"))} ${button("Rematch", () => start(id))}</div>`,
      "outcome",
    );
    $("#app").inert = true;
    animateXP(before, hero);
    $("#hall button").focus({ preventScroll: true });
  }
  function checkpoint(s, action) {
    const before = hero;
    if (s.phase === "over") {
      const summary = rewards(hero, s);
      if (persist(summary.hero)) result(s, before, summary);
      else location.reload();
    } else if (
      !persist(hero, {
        ...battle,
        actions: [...battle.actions, action.actor ? { actor: 1 } : action],
      })
    )
      location.reload();
  }
  const page =
    params.get("playtest") === "1" ? "practice" : params.get("adventure");
  if (page === "battle" && state) {
    hallMusic(false);
    root.hidden = true;
    return {
      hero,
      state,
      checkpoint,
      leave: () => route("home"),
      abandon: () => {
        if (confirm("Abandon this encounter without rewards?") && persist(hero))
          route("encounters");
      },
    };
  }
  if (page === "saves" || page === "practice") {
    screen('<div class="parchment narrow"></div>');
    worlds($("#hall .parchment"), page === "practice", navigation);
  } else if (page === "manage") manage();
  else if (!hero || battle) home();
  else if (page === "character") sheet();
  else if (page === "relics") sheet("Relics");
  else if (page === "encounters") choose();
  else home();
}
export function showRelics(panel, f, motion) {
  let row = panel.querySelector(".trinkets");
  if (!row) {
    row = document.createElement("div");
    row.className = "trinkets";
    panel.querySelector(".face").append(row);
  }
  for (let i = 0; i < 2; i++) {
    const id = f.relics[i];
    if (i === 0 && row.dataset.list !== f.relics.join()) {
      row.replaceChildren();
      row.dataset.list = f.relics.join();
    }
    let b = row.children[i];
    if (!b) {
      b = document.createElement("button");
      b.innerHTML = seal(id) + "<b></b>";
      b.onclick = () => {
        $("#detail").textContent = describe(id);
      };
      b.title = describe(id);
      b.setAttribute("aria-label", b.title);
      row.append(b);
    }
    const n = f.procs[id] ?? 0;
    if (n > Number(b.dataset.n ?? 0) && motion)
      b.animate(
        [
          { filter: "brightness(2) drop-shadow(0 0 9px gold)" },
          { filter: "none" },
        ],
        { duration: 760, iterations: 2 },
      );
    b.dataset.n = n;
    b.querySelector("b").textContent =
      id === "dawn" ? 2 - (f.personal % 2) : id === "saint" && n ? "✓" : "";
  }
}
