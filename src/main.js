import { spellTimeline } from "./spell-timing.js";
import { castCue, waveCues, eventCue } from "./combat-cues.js";
import { applyAtMenu, watchReleases } from "./updates.js";
import { heroes } from "./classes.js";
import { encounter, newHero } from "./progression.js";
import {
  hallMusic,
  armAudio,
  clearBoardAudio,
  playBoardCue,
  playCombatCue,
} from "./audio.js";
import { combatArt, aftermath } from "./combat-art.js";
import { defeatCause } from "./defeat.js";
import { traits } from "./living.js";
import { bossWarning, countdown } from "./eclipse.js";
import { boardFeedback } from "./board-feedback.js";
import { shield, curse } from "./status.js";
import { renderStatuses } from "./status-view.js";
import { hall, showRelics } from "./hall.js";
import { spellTip, targeting } from "./spell-tip.js";
import { targets, spells, known, roster, equip, blocked } from "./abilities.js";
import { timing } from "./timing.js";
import "./style.css";
import "./cathedral.css";
import {
  tiles,
  runs,
  ENEMY_HP,
  eclipseDamage,
  start,
  resources,
  restore,
  step,
  act,
  decide,
  moves,
  hint,
  replay,
} from "./engine.js";
import { scenario } from "./fixtures.js";
import { scene, loadTiles } from "./scene.js";
const $ = (q) => document.querySelector(q);
const manifest = await fetch("./art/manifest.json").then((r) => r.json());
const revision = $('meta[name="build-revision"]').content;
const build = document.createElement("small");
build.className = "build-id";
build.textContent = "Build " + revision.slice(0, 8);
build.title = revision;
$("#history").append(build);
for (const name of ["cathedral", "frame", "sun", "mark-socket"]) {
  document.body.style.setProperty(
    "--" + name,
    'url("' + new URL("./art/" + name + ".webp", location.href).href + '")',
  );
}
const defaultNames = ["Mara", "The Warden"],
  labels = {
    R: "Fire",
    B: "Water",
    G: "Earth",
    Y: "Air",
    P: "Experience",
    C: "Gold",
    S: "Skull",
    E: "Ember Skull · +5 damage",
  };
function icon(t, size) {
  const offset = (tiles.indexOf(t) * 100) / (tiles.length - 1);
  const dimensions = size ? "width:" + size + "px;height:" + size + "px;" : "";
  return (
    '<img class="icon" alt="' +
    labels[t] +
    '" title="' +
    labels[t] +
    '" src="./art/tiles.png" draggable="false" style="' +
    dimensions +
    "object-position:" +
    offset +
    '% center">'
  );
}
function portrait(el, side, state) {
  const img = el.querySelector(".portrait");
  const path =
    "./art/" +
    (["cael", "rhea", "orin"].includes(side)
      ? manifest[side][state]
      : (manifest.enemies[side] ?? manifest.portraits[side][state]));
  if (img.getAttribute("src") !== path) img.setAttribute("src", path);
}
function gallery(signal) {
  $("#app").id = "gallery";
  $("#gallery").innerHTML =
    '<h1>Art studies</h1><p><a href="./">Return to duel</a> · <button id="gray">Grayscale</button></p><div id="samples">' +
    [32, 48, 80]
      .map(
        (n) =>
          '<div class="row">' +
          [...tiles].map((t) => icon(t, n)).join("") +
          "</div>",
      )
      .join("") +
    [...manifest.portraits, manifest.cael, manifest.rhea, manifest.orin]
      .map(
        (group, i) =>
          "<h2>" +
          [...defaultNames, "Cael", "Rhea", "Orin"][i] +
          "</h2>" +
          Object.entries(group)
            .map(
              ([state, path]) =>
                '<img alt="' + state + '" src="./art/' + path + '">',
            )
            .join(""),
      )
      .join("") +
    "</div>";

  const demo = document.createElement("section");
  demo.id = "study";
  demo.innerHTML =
    '<h2>Portrait framing</h2><select aria-label="Expression" id="expression">' +
    Object.keys(manifest.portraits[0])
      .map((k) => "<option>" + k + "</option>")
      .join("") +
    '</select><div id="examples">' +
    defaultNames
      .map(
        (n) =>
          '<article><div class="face"><img class="portrait" alt="" draggable="false"></div><div class="stats"><h3>' +
          n +
          '</h3><div class="life"><div class="bar"><i style="width:70%"></i></div><span>70 / 100</span></div></div></article>',
      )
      .join("") +
    "</div>";
  $("#samples").append(demo);
  const pose = () =>
    document.querySelectorAll("#examples .face").forEach((el, i) => {
      portrait(el, i, $("#expression").value);
    });
  $("#expression").onchange = pose;
  pose();
  $("#gray").onclick = () =>
    ($("#samples").style.filter = $("#samples").style.filter
      ? ""
      : "grayscale(1)");
  $("body").addEventListener(
    "error",
    () => ($("#gallery h1").textContent = "Missing art asset"),
    { capture: true, signal },
  );
}
// Initial URLs, navigation and browser history all mount the same views.
// Prepare lazy modules and board art before replacing the visible screen.
const title = document.title;
const cathedral = document.body.style.getPropertyValue("--cathedral");
document.body.style.setProperty(
  "--landscape",
  'url("' + new URL("./art/hall.webp", location.href).href + '")',
);
const shell = document.querySelectorAll("#app, #settings, #history, #panel");
let controller, disposeBoard;
const navigation = {
  go(path) {
    history.pushState(null, "", path);
    void render();
  },
  render,
  get signal() {
    return controller.signal;
  },
};

async function prepare(params) {
  const practice = params.get("practice");
  const king = ["king", "eclipse"].includes(practice);
  const adventure = params.get("adventure");
  const choice = params.get("duel");
  if (
    king ||
    practice === "world" ||
    params.has("run") ||
    adventure === "gauntlet"
  ) {
    const [{ playRun, hasPractice }, shortcut, tiles] = await Promise.all([
      import("./run-view.js"),
      king && import("./king-practice.js"),
      loadTiles(),
    ]);
    if (practice === "world" && !hasPractice())
      return { redirect: "?adventure=practice" };
    return () => {
      const campaign = playRun(
        params,
        icon,
        navigation,
        king ? shortcut.practiceFight(params) : null,
      );
      if (campaign) duel(params, tiles, campaign);
    };
  }
  if (params.has("map")) {
    const { showMap } = await import("./map-view.js");
    return () => {
      hallMusic(false);
      showMap(params, navigation.signal);
    };
  }
  if (params.has("gallery"))
    return () => {
      hallMusic(false);
      gallery(navigation.signal);
    };
  if (choice === "select")
    return () => {
      hallMusic(false);
      showDuelPicker(params);
    };
  const hero = Object.hasOwn(heroes, choice) ? choice : null;
  const playtest = params.get("playtest") === "1";
  if (!hero && (adventure !== null || playtest || !params.size)) {
    const tools = playtest || ["saves", "practice"].includes(adventure);
    const { worlds } = tools ? await import("./world-view.js") : {};
    const tiles = adventure === "battle" && (await loadTiles());
    return () => {
      const campaign = hall(manifest, params, icon, navigation, worlds);
      if (campaign) duel(params, tiles, campaign);
    };
  }
  const tiles = await loadTiles();
  return () => {
    hallMusic(false);
    duel(params, tiles, null, hero);
  };
}

async function render() {
  // Stop pending turns and handlers immediately. Keep the last WebGL frame
  // in place until the replacement can paint in the same browser task.
  controller?.abort();
  controller = new AbortController();
  const { signal } = controller;
  // A modal escapes inherited inertness, so lock it explicitly as well.
  document.body.inert = true;
  for (const dialog of document.querySelectorAll("dialog[open]"))
    dialog.inert = true;
  let mount;
  try {
    mount = await prepare(new URLSearchParams(location.search));
  } catch {
    mount = () => {
      hallMusic(false);
      $("#app").innerHTML =
        '<p role="alert">Could not load this screen.</p><button>Try again</button> <a href="./">Main menu</a>';
      $("#app button").onclick = render;
    };
  }
  if (signal.aborted) return;
  if (mount.redirect) {
    history.replaceState(null, "", mount.redirect);
    return render();
  }
  disposeBoard?.();
  disposeBoard = undefined;
  document.title = title;
  document.body.classList.remove("running", "mapping", "combat", "one-off");
  document.body.style.setProperty("--cathedral", cathedral);
  document.body.style.removeProperty("--scene");
  document.body.replaceChildren(
    ...Array.from(shell, (el) => el.cloneNode(true)),
  );
  document.body.inert = false;
  mount();
  applyAtMenu();
  window.scrollTo(0, 0);
}

window.addEventListener("popstate", render);
document.addEventListener("click", (event) => {
  const link = event.target.closest("a[href]");
  if (
    !link ||
    event.defaultPrevented ||
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey ||
    link.target ||
    link.hasAttribute("download")
  )
    return;
  // Leave downloads and standalone tools such as Spell-Gallery.html native.
  const url = new URL(link.href);
  if (
    url.origin !== location.origin ||
    url.hash ||
    ![location.pathname, new URL("./", location.href).pathname].includes(
      url.pathname,
    )
  )
    return;
  event.preventDefault();
  navigation.go(url.href);
});
await render();
if (import.meta.env.PROD)
  watchReleases().catch(() => {
    // Private browsing or a failed registration must not prevent online play.
  });

function showDuelPicker(params) {
  $("#app").hidden = true;
  const root = document.createElement("section");
  root.id = "hall";
  root.innerHTML =
    '<div class="parchment duel-picker"><h1>Choose your champion</h1><div class="duel-champions"></div><a href="./">Main menu</a></div>';
  for (const [id, hero] of Object.entries(heroes)) {
    const button = document.createElement("button");
    const name = roster[id].name;
    const art = id === "mara" ? manifest.portraits[0] : manifest[id];
    button.innerHTML = `<img alt="" src="./art/${art.idle}"><strong>${name}</strong><small>${hero.title}</small>`;
    button.onclick = () => {
      params.set("duel", id);
      navigation.go("?" + params);
    };
    root.querySelector(".duel-champions").append(button);
  }
  document.body.append(root);
}
function duel(params, tilesTexture, campaign, oneOffHero) {
  armAudio();
  let boardExtra = false;
  document.body.classList.add("combat");
  document.body.classList.toggle("one-off", !!oneOffHero);
  const classic = params.has("classic");
  if (classic) {
    $("#quick").textContent = "Quick · 30 vs 20";
    $("#full").textContent = "Standard · 100 vs 20";
  }
  $("#enemy").innerHTML = Object.entries(roster)
    .filter(([, r]) => typeof r.portrait === "number")
    .map(([id, f]) => '<option value="' + id + '">' + f.name + "</option>")
    .join("");
  const signal = navigation.signal;
  const frame = scene($("canvas"), manifest, tilesTexture);
  disposeBoard = frame.dispose;
  const names = [...defaultNames];
  const battleGold = document.createElement("span");
  battleGold.className = "battle-gold";
  battleGold.innerHTML = icon("C") + "<span></span>";
  $("#status").after(battleGold);
  const panels = [...document.querySelectorAll("article")];
  const cells = Array.from({ length: 64 }, (_, i) => {
    const btn = document.createElement("button");
    btn.dataset.index = i;
    $("#cells").append(btn);
    return btn;
  });
  for (const el of panels)
    el.innerHTML =
      '<div class="face"><img class="portrait" alt="" draggable="false"></div><div class="stats"><h3></h3><div class="life"><div class="bar"><i></i></div><span></span></div><div class="combat-resources"><div class="resources"></div><div class="counters"></div></div></div><div class="conditions"></div><div class="book"></div>';
  let s,
    initial,
    actions,
    history,
    events,
    selected = -1,
    epoch = 0,
    busy = false,
    timer,
    drag = -1,
    paint = "R",
    draft,
    opening,
    recordStart;
  const speed = $("#speed"),
    pause = $("#pause");
  speed.value =
    matchMedia("(prefers-reduced-motion: reduce)").matches ||
    params.get("speed") === "0"
      ? "0"
      : "1";
  pause.checked = !campaign && params.has("paused");
  const randomSeed = () => crypto.getRandomValues(new Uint32Array(1))[0];
  const delay = () =>
    Number(speed.value)
      ? Number(params.get("delay") ?? timing.think) / Number(speed.value)
      : Number(params.get("delay") ?? timing.instantAI);
  const art = combatArt(panels, cells, speed);
  const feedback = boardFeedback($("#board"), cells, speed);
  let bonusTurn = false;
  function clearCue() {
    for (const b of cells) {
      b.classList.remove("ai-source", "ai-target", "pressed");
      delete b.dataset.arrow;
    }
  }
  const timers = new Set();
  function later(fn, ms) {
    const handle = setTimeout(() => {
      timers.delete(handle);
      fn();
    }, ms);
    timers.add(handle);
  }
  async function previewMove(a, c, next, stamp) {
    const from = runs(next.board).some((group) => group.includes(c)) ? a : c;
    const to = from === a ? c : a;
    cells[from].classList.add("ai-source");
    cells[from].dataset.arrow = { 1: "→", "-1": "←", 8: "↓", "-8": "↑" }[
      to - from
    ];
    cells[to].classList.add("ai-target");
    await new Promise((done) =>
      later(done, timing.preview / Number(speed.value)),
    );
    if (stamp === epoch) clearCue();
  }
  let focus = null,
    casting = null;
  const tip = spellTip(icon, labels, signal);
  const motion = () =>
    +speed.value && !matchMedia("(prefers-reduced-motion: reduce)").matches;
  function dismiss() {
    tip.hide();
    focus = null;
    cells.forEach((b) => b.classList.remove("aim", "eligible"));
  }
  function cancelSelection() {
    tip.hide();
    if (focus) {
      dismiss();
      view();
      resetHint();
    }
  }
  function bindSpell(b, side, id) {
    let input;
    const preview = (mode) => {
      if (!busy && !casting && s.phase === "ready") tip.show(b, s, side, mode);
    };
    b.onpointerenter = (e) => {
      if (e.pointerType === "mouse") preview("mouse");
    };
    b.onpointerleave = (e) => {
      if (e.pointerType === "mouse" && tip.owns(b)) tip.hide();
    };
    b.onpointerdown = (e) => {
      input = e.pointerType === "mouse" ? "mouse" : "touch";
    };
    b.onpointercancel = () => {
      input = null;
    };
    b.onfocus = () => {
      if (!input && b.matches(":focus-visible")) preview("keyboard");
    };
    b.onblur = () => {
      if (tip.owns(b)) tip.hide();
    };
    b.onkeydown = (e) => {
      if (e.key === "Enter" || e.key === " ") {
        input = "keyboard";
        if (e.repeat) e.preventDefault();
      }
    };
    b.onclick = (e) => {
      const mode = input ?? (e.detail ? "mouse" : "keyboard");
      input = null;
      if (busy || s.phase !== "ready") return;
      const same = focus?.spell === id && focus.side === side;
      const ready = !side && !blocked(s, id, side);
      const targeted = spells[id].target !== "none";
      if (ready && !targeted && (mode !== "touch" || same)) {
        play({ spell: id, target: null });
        return;
      }
      dismiss();
      selected = -1;
      resetHint();
      if (!same && (ready || mode === "touch")) {
        focus = { side, spell: id };
        if (ready && targeted) {
          const legal = targets(s.board, id);
          cells.forEach((cell, j) =>
            cell.classList.toggle(
              "eligible",
              legal.includes(spells[id].target === "row" ? j >> 3 : j),
            ),
          );
        }
      }
      view();
      if (same) return;
      if (ready && targeted && mode === "keyboard")
        cells.find((c) => c.classList.contains("eligible"))?.focus();
      else preview(mode);
    };
  }
  document.addEventListener(
    "pointerdown",
    (e) => {
      if (e.target.closest(".book button")) return;
      if (aiming() && e.target.closest("#cells")) tip.hide();
      else cancelSelection();
    },
    { signal },
  );
  document.addEventListener(
    "focusin",
    (e) => {
      if (
        !e.target.closest(".book button") &&
        !(aiming() && e.target.closest("#cells"))
      )
        cancelSelection();
    },
    { signal },
  );
  window.addEventListener("blur", cancelSelection, { signal });
  function drawMagic() {
    $("#magic").hidden = s.version < 3;
    if (s.version < 3) return;
    const spell = spells[casting?.spell ?? focus?.spell];
    $("#warning").textContent =
      curse(s.fighters[0]) && s.phase !== "over"
        ? curse(s.fighters[0]) === 1
          ? "Grave Toll · Match yellow or cleanse this action to avoid 8 damage. "
          : "Grave Toll · Match yellow or cleanse within " +
            curse(s.fighters[0]) +
            " turns to avoid 8 damage. "
        : "";
    const boss = s.fighters[1];
    if (boss.trait)
      $("#warning").textContent +=
        boss.trait + " · " + (boss.spent ? "Spent." : traits[boss.trait]) + " ";
    if (boss.clock || boss.eclipse)
      $("#warning").textContent += bossWarning(boss, eclipseDamage(boss));
    $("#detail").textContent = casting
      ? names[casting.side] +
        " casts " +
        spell.name +
        (["skull", "gem"].includes(spell.target)
          ? " · tile " + (casting.target + 1)
          : spell.target === "row"
            ? " · row " + (casting.target + 1)
            : "")
      : aiming()
        ? targeting[spell.target]
        : "";
  }
  function book(p, f, i) {
    const tray = p.querySelector(".book");
    tray.hidden = s.version < 3;
    renderStatuses(p, f, i, +speed.value > 0, s.phase === "over");
    if (tray.hidden) {
      tray.replaceChildren();
      delete tray.dataset.id;
      return;
    }
    const list = known(f);
    if (tray.dataset.id !== list.join()) {
      tray.dataset.id = list.join();
      tray.replaceChildren(
        ...list.map((id) => {
          const b = document.createElement("button"),
            d = spells[id];
          b.dataset.spell = id;
          b.innerHTML =
            '<span class="rune" aria-hidden="true">' +
            d.icon +
            "</span><span>" +
            d.name +
            '</span><span class="price">' +
            Object.entries(d.cost)
              .map(
                ([t, n]) =>
                  '<span data-mana="' + t + '">' + icon(t) + n + "</span>",
              )
              .join("") +
            "</span>";
          b.querySelectorAll("img").forEach((img) =>
            img.removeAttribute("title"),
          );
          bindSpell(b, i, id);
          return b;
        }),
      );
    }
    for (const b of tray.children) {
      const id = b.dataset.spell,
        d = spells[id],
        reason = blocked(s, id, i);
      const label = [
        d.name,
        Object.entries(d.cost)
          .map(([t, n]) => n + " " + labels[t])
          .join(" + "),
        d.description,
        reason,
      ]
        .filter(Boolean)
        .join(" · ");
      b.setAttribute("aria-label", label);
      for (const cost of b.querySelectorAll("[data-mana]")) {
        const t = cost.dataset.mana;
        cost.classList.toggle("short", f[t] < d.cost[t]);
      }
      const charged = !reason || reason === "Waiting for turn";
      if (
        s.phase === "ready" &&
        !i &&
        charged &&
        b.dataset.ready === "false" &&
        motion()
      ) {
        b.animate(
          [
            { filter: "brightness(1)" },
            { filter: "brightness(1.95) drop-shadow(0 0 5px #ffe48c)" },
            { filter: "brightness(1)" },
          ],
          { duration: 540 },
        );
      }
      if (s.phase === "ready") b.dataset.ready = charged;
      b.classList.toggle("charged", charged);
      b.classList.toggle(
        "casting",
        casting?.side === i && casting.spell === id,
      );
      b.setAttribute("aria-pressed", focus?.side === i && focus.spell === id);
    }
  }
  window.addEventListener(
    "keydown",
    (e) => {
      if (e.key === "Escape" && !$("dialog[open]")) cancelSelection();
    },
    { signal },
  );
  function aiming() {
    return (
      focus &&
      !focus.side &&
      !blocked(s, focus.spell) &&
      spells[focus.spell].target !== "none"
    );
  }
  cells.forEach((b, i) => {
    b.onpointerenter = b.onfocus = () => {
      if (!aiming()) return;
      tip.hide();
      cells.forEach((x, j) =>
        x.classList.toggle(
          "aim",
          x.classList.contains("eligible") &&
            (spells[focus.spell].target === "row"
              ? i >> 3 === j >> 3
              : i === j),
        ),
      );
    };
  });
  function view(hit = -1) {
    $("#board").classList.toggle("still", !+speed.value);
    frame(s.board);
    cells.forEach((b, i) => {
      const enemy = s.fighters[1],
        mark = enemy.marks?.includes(i)
          ? enemy.rite === 19
            ? "Frozen"
            : "Nest"
          : "";
      if (mark) b.dataset.hazard = mark;
      else delete b.dataset.hazard;
      b.dataset.tile = s.board[i];
      b.classList.toggle("selected", selected === i);
      b.setAttribute(
        "aria-label",
        labels[s.board[i]] + " " + (i + 1) + (mark ? " · " + mark : ""),
      );
    });
    panels.forEach((p, i) => {
      const f = s.fighters[i],
        state = !f.hp
          ? "defeated"
          : hit === i
            ? "hit"
            : f.hp <= f.max * 0.25
              ? "wounded"
              : "idle";
      p.classList.toggle("active", s.phase !== "over" && s.actor === i);
      if (i && campaign?.picture)
        p.querySelector(".portrait").src = campaign.picture;
      else portrait(p, s.version >= 3 ? roster[f.id].portrait : i, state);
      if (i) countdown(p.querySelector(".face"), f, eclipseDamage(f));
      p.dataset.state = state;
      names[i] = s.version >= 3 ? roster[f.id].name : defaultNames[i];
      if (i && campaign?.enemy) names[i] = campaign.enemy;
      if (s.version === 5 && !i) {
        if (campaign) names[i] = campaign.hero.name;
        if (campaign?.relicButton)
          p.querySelector(".face").append(campaign.relicButton);
        else if (!oneOffHero) showRelics(p, f, +speed.value > 0);
      } else p.querySelector(".trinkets")?.remove();
      p.classList.toggle(
        "new-face",
        !!manifest.enemies[f.id] || !!(i && campaign?.picture),
      );
      book(p, f, i);
      p.querySelector("h3").title = s.version >= 3 ? roster[f.id].role : "";
      p.querySelector("h3").textContent = names[i];
      p.querySelector(".bar i").style.width = (f.hp / f.max) * 100 + "%";
      p.querySelector(".life span").textContent = f.hp + " / " + f.max;
      for (const [selector, ids] of [
        [".resources", "RBGY"],
        [".counters", "PC"],
      ]) {
        const group = p.querySelector(selector);
        if (!group.childElementCount)
          group.innerHTML = [...ids]
            .map(
              (t) => '<span class="stat">' + icon(t) + "<span></span></span>",
            )
            .join("");
        [...group.children].forEach(
          (el, k) => (el.lastElementChild.textContent = f[ids[k]]),
        );
      }
    });
    battleGold.lastElementChild.textContent = s.fighters[0].C;
    drawMagic();
    const status = $("#status"),
      over = s.phase === "over";
    const active = s.actor
      ? names[1].replace(/^The /, "") + "’s turn"
      : "Your turn";
    const chain =
      s.phase === "resolve" && s.depth > 0 ? " · Chain " + (s.depth + 1) : "";
    const label = over
      ? s.winner
        ? "Defeat"
        : "Victory"
      : active + (bonusTurn ? " · Extra turn" : chain);
    if (status.textContent !== label) status.textContent = label;
    status.classList.toggle("bonus", bonusTurn && !over);
    $("#arena").dataset.side = over ? "over" : s.actor ? "enemy" : "player";
    $("#result").hidden = !!campaign || s.phase !== "over";
    $("#board").dataset.phase = busy ? "busy" : s.phase;
    $("#board").dataset.actor = s.actor;
    $("#board").dataset.turn = s.turn;
  }
  let hintTimer;
  function resetHint() {
    clearTimeout(hintTimer);
    for (const cell of cells) cell.classList.remove("suggested");
    if (
      !s ||
      busy ||
      s.actor ||
      s.phase !== "ready" ||
      pause.checked ||
      document.hidden ||
      $("dialog[open]")
    )
      return;
    hintTimer = setTimeout(() => {
      if (
        busy ||
        pause.checked ||
        $("dialog[open]") ||
        focus ||
        document.hidden
      )
        return;
      const move = hint(s);
      if (move)
        for (const i of [move.a, move.c]) cells[i].classList.add("suggested");
    }, timing.hint);
  }
  for (const name of ["pointerdown", "keydown", "visibilitychange"])
    document.addEventListener(name, resetHint, { capture: true, signal });
  function schedule() {
    if (signal.aborted) return;
    resetHint();
    clearTimeout(timer);
    if (busy || pause.checked || $("dialog[open]")) return;
    const stamp = epoch;
    if (s.phase === "resolve")
      timer = setTimeout(() => {
        if (stamp === epoch) resolve(false);
      }, 0);
    else if (s.phase === "ready" && s.actor)
      timer = setTimeout(() => {
        if (stamp !== epoch) return;
        play(decide(s));
      }, delay());
  }
  function reset(state, newOpening = true) {
    epoch++;
    clearBoardAudio();
    boardExtra = false;
    art.stop();
    dismiss();
    casting = null;
    clearCue();
    bonusTurn = false;
    clearFeedback();
    clearTimeout(timer);
    busy = false;
    selected = drag = -1;
    s = state;
    initial = s;
    actions = [];
    history = [];
    events = [];
    recordStart = null;
    if (newOpening) opening = s;
    $("#entries").replaceChildren();
    view();
    schedule();
  }
  function animate(board, list, duration, stamp, reverse = false) {
    if (!+speed.value) return Promise.resolve();
    const swap = list.find((e) => e.type === "swap");
    // Start swaps and reshuffles on the first frame, even on a slow renderer.
    let begin =
      swap ||
      list.some(
        (e) =>
          e.type === "shuffle" ||
          e.type === "eclipse" ||
          e.type === "rite" ||
          e.type === "burst",
      )
        ? undefined
        : performance.now();
    return new Promise((done) => {
      function tick(now) {
        begin ??= now;
        if (stamp !== epoch) return done();
        const t = Math.min(
          1,
          Math.max(0, ((now - begin) * Number(speed.value || 1)) / duration),
        );
        const progress = reverse ? 1 - t : t;
        if (swap) feedback.exchange(swap, progress);
        frame(board, list, progress);
        if (t < 1 && +speed.value) requestAnimationFrame(tick);
        else {
          if (swap) feedback.release(swap);
          done();
        }
      }
      requestAnimationFrame(tick);
    });
  }
  function clearFeedback() {
    feedback.clear();
    document
      .querySelectorAll(".damage,.restoration,.shuffle-notice")
      .forEach((el) => el.remove());
  }
  function showRestoration(effect) {
    const face = panels[effect.actor].querySelector(".face");
    const label = document.createElement("strong");
    label.className = "restoration " + (effect.shield ? "ward" : "heal");
    label.setAttribute("role", "status");
    label.textContent = effect.shield
      ? "+" + effect.shield + " shield"
      : effect.healed
        ? "+" + effect.healed + " HP"
        : "Cleansed";
    face.querySelector(".restoration")?.remove();
    face.append(label);
    if (+speed.value)
      label.animate(
        [
          { opacity: 0.6, transform: "translateY(12%)" },
          { opacity: 1, transform: "none", offset: 0.18 },
          { opacity: 1, transform: "none", offset: 0.8 },
          { opacity: 0, transform: "translateY(-15%)" },
        ],
        timing.restoration,
      );
    later(() => label.remove(), timing.restoration);
  }
  async function announceShuffle(event, stamp) {
    const line = document.createElement("li");
    line.textContent = "No legal swaps · Board reshuffled";
    $("#entries").prepend(line);
    const notice = document.createElement("div");
    notice.className = "shuffle-notice";
    notice.setAttribute("role", "status");
    notice.innerHTML =
      "<strong>No matches available</strong><span>Reshuffling…</span>";
    $("#board").append(notice);
    if (!+speed.value) {
      notice.lastElementChild.textContent = "Board reshuffled";
      later(() => notice.remove(), timing.shuffle);
      return;
    }
    await animate(event.board, [event], timing.shuffle, stamp);
    notice.remove();
  }
  // Look ahead one pure engine step for conditional sounds. Commit it at
  // the usual resolution point, even if the debugger pauses between them.
  const staged = new WeakMap();
  async function resolve(single) {
    const stamp = epoch;
    busy = true;
    resetHint();
    view();
    let cause = "";
    while (s.phase === "resolve") {
      const before = s,
        preview = staged.get(s),
        r = preview?.result ?? step(s),
        reward = r.events.find((e) => e.type === "reward"),
        gain = reward?.gain;
      const match = r.events.find((event) => event.type === "match");
      if (match?.groups.length) {
        playBoardCue("match", match.depth);
        boardExtra ||= match.groups.some((group) => group.length >= 4);
      }
      if (
        boardExtra &&
        r.events.some((event) => event.type === "turn" && event.extra)
      )
        playBoardCue("extra");
      feedback.wave(r.events, before.actor);
      bonusTurn = r.events.some((e) => e.type === "turn" && e.extra);
      if (gain) {
        await animate(
          before.board,
          r.events.filter((e) => e.type === "clear"),
          timing.clear,
          stamp,
        );
        if (epoch !== stamp) return;
        if (reward.embers.length) void playCombatCue("ember-skull-burst");
        else if (gain.S) void playCombatCue("skull-hit");
        const li = document.createElement("li");
        li.textContent =
          names[before.actor] +
          " · " +
          (reward.embers.length
            ? "Ember Skull ×" + reward.embers.length + " · "
            : "") +
          Object.entries(gain)
            .map(([t, n]) => n + " " + (t === "S" ? "damage" : labels[t]))
            .join(", ") +
          (r.events.some((e) => e.extra) ? " · Extra turn" : "");
        $("#entries").prepend(li);
      }
      staged.delete(before);
      for (const cue of waveCues(before, r)) {
        if (before.pending?.spell === "requiem" && cue === "cleanse") continue;
        if (!preview?.played.has(cue)) void playCombatCue(cue);
      }
      for (const event of r.events) {
        if (event === preview?.block && preview.played.has("shield-block"))
          continue;
        const cue = eventCue(event);
        if (cue) void playCombatCue(cue);
        if (!["eclipse", "rite", "burst"].includes(event.type)) continue;
        const label =
          event.name ?? (event.type === "burst" ? "Explosive" : "Eclipse");
        const line = document.createElement("li"),
          notice = document.createElement("div");
        line.textContent =
          label + " · " + event.damage + " damage · " + event.lost + " HP lost";
        $("#entries").prepend(line);
        notice.className = "eclipse-strike";
        notice.setAttribute("role", "alert");
        notice.textContent = label + " · " + event.damage + " damage";
        $("#board").append(notice);
        if (
          +speed.value &&
          !matchMedia("(prefers-reduced-motion: reduce)").matches
        ) {
          notice.classList.add("totality");
          await animate(before.board, [event], timing.eclipse, stamp);
          notice.remove();
          if (epoch !== stamp) return;
        } else later(() => notice.remove(), 1400);
      }
      if (r.state.phase === "over" && r.state.winner === 1)
        cause = defeatCause(before, r.events);
      for (const [name, actor] of aftermath(before, r.state, r.events)) {
        let released = false;
        const release =
          name === "clean"
            ? spellTimeline(["cleanse"], (id) => {
                released = true;
                void playCombatCue(id);
              })
            : null;
        await art.play(name, actor, null, null, release);
        if (stamp === epoch && release && !released)
          void playCombatCue("cleanse");
        if (epoch !== stamp) return;
      }
      const lost = before.fighters.map((f, i) => f.hp - r.state.fighters[i].hp);
      if (
        (campaign && lost.some(Boolean)) ||
        before.pending ||
        r.events.some((e) => e.type === "expired" && e.id === "grave_toll") ||
        before.fighters.some(
          (f, i) =>
            shield(f) !== shield(r.state.fighters[i]) ||
            curse(f) !== curse(r.state.fighters[i]),
        )
      ) {
        const line = document.createElement("li");
        line.textContent = [
          before.pending
            ? names[before.actor] + " · " + spells[before.pending.spell].name
            : "",
          r.events.some((e) => e.type === "expired" && e.id === "grave_toll")
            ? "Grave Toll"
            : "",
          ...lost.map((n, i) => {
            const f = r.state.fighters[i],
              old = before.fighters[i];
            return [
              n ? names[i] + " " + (n < 0 ? "+" : "") + -n + " HP" : "",
              shield(old) !== shield(f)
                ? names[i] + " shield " + shield(f)
                : "",
              Boolean(curse(old)) !== Boolean(curse(f))
                ? names[i] + (curse(f) ? " cursed" : " curse ended")
                : "",
            ]
              .filter(Boolean)
              .join(", ");
          }),
          bonusTurn ? "Extra turn" : "",
        ]
          .filter(Boolean)
          .join(" · ");
        $("#entries").prepend(line);
      }
      const shuffle = r.events.find((e) => e.type === "shuffle");
      const falling = r.events.filter(
        (e) => e.type === "fall" || e.type === "spawn",
      );
      if (shuffle) {
        if (gain) await animate(shuffle.before, falling, timing.fall, stamp);
        if (epoch !== stamp) return;
        await announceShuffle(shuffle, stamp);
        if (epoch !== stamp) return;
      }
      casting = null;
      s = r.state;
      events.push(...r.events);
      const victim = lost.findIndex((n) => n > 0);
      view(+speed.value ? victim : -1);
      const effect = r.events.find((e) => e.type === "effect");
      if (effect && (effect.healed || effect.shield || effect.cleansed))
        showRestoration(effect);
      for (const [side, amount] of lost.entries())
        if (amount > 0 && +speed.value) {
          const el = document.createElement("strong");
          el.className = "damage";
          el.textContent = "−" + amount;
          panels[side].append(el);
          el.animate(
            [{ opacity: 1 }, { transform: "translateY(-42px)", opacity: 0 }],
            timing.damage,
          ).finished.then(() => el.remove());
        }
      if (gain && !shuffle && s.phase !== "over")
        await animate(s.board, falling, timing.fall, stamp);
      if (epoch !== stamp) return;
      if (single || pause.checked) break;
    }
    if (s.phase !== "resolve" && recordStart) {
      actions.push({ ...recordStart, after: JSON.stringify(s) });
      if (campaign) {
        if (s.phase === "over")
          document.querySelectorAll("dialog[open]").forEach((d) => d.close());
        campaign.checkpoint(s, recordStart, cause);
      }
      recordStart = null;
    }
    busy = false;
    view();
    if ($("#panel").open) refresh();
    schedule();
  }
  async function play(action, single = false) {
    if (busy || s.phase !== "ready") return;
    const { a, c, spell, target } = action;
    const r = act(s, action),
      stamp = epoch;
    if (spell && !r) return;
    dismiss();
    selected = -1;
    busy = true;
    resetHint();
    view();
    if (!r) {
      if (
        Math.abs(a - c) === 8 ||
        (Math.abs(a - c) === 1 && a >> 3 === c >> 3)
      ) {
        const e = [{ type: "swap", a, c }];
        await animate(s.board, e, timing.bounce, stamp);
        await animate(s.board, e, timing.bounce, stamp, true);
      }
      if (stamp === epoch) {
        busy = false;
        view();
        schedule();
      }
      return;
    }
    if (spell) {
      casting = { side: s.actor, spell, target };
      view();
      if (motion()) {
        panels[s.actor]
          .querySelector('[data-spell="' + spell + '"]')
          ?.animate(
            [{ filter: "brightness(2.6)" }, { filter: "brightness(1)" }],
            { duration: 210 },
          );
        if (!s.actor)
          await new Promise((done) => later(done, 85 / +speed.value));
        if (stamp !== epoch) return;
      }
      const aim = spells[spell].target;
      cells.forEach((b, i) =>
        b.classList.toggle(
          "ai-target",
          aim === "row"
            ? i >> 3 === target
            : ["skull", "gem"].includes(aim) && i === target,
        ),
      );
      if (s.actor && !single)
        await new Promise((done) =>
          later(
            done,
            +speed.value ? timing.preview / +speed.value : timing.instantAI,
          ),
        );
      if (stamp !== epoch) return;
      clearCue();
    } else if (s.actor && +speed.value && !single) {
      await previewMove(a, c, r.state, stamp);
      if (stamp !== epoch) return;
    }
    bonusTurn = false;
    view();
    history.push({
      s,
      count: actions.length,
      eventCount: events.length,
      lines: $("#entries").childElementCount,
    });
    recordStart = { ...action, actor: s.actor };
    boardExtra = false;
    if (spell) {
      const cue = castCue(spell);
      if (motion() && !pause.checked) {
        const result = step(r.state);
        const effectIndex = result.events.findIndex((e) => e.type === "effect");
        const block = result.events.find(
          (e, i) => i < effectIndex && e.type === "block",
        );
        const ids = waveCues(r.state, result).filter(
          (id) =>
            id !== "metal-tap" && !(id === "cleanse" && spell === "requiem"),
        );
        if (cue) ids.unshift(cue);
        if (block) ids.push("shield-block");
        const played = new Set();
        staged.set(r.state, { result, played, block });
        const advance = spellTimeline(ids, (id) => {
          played.add(id);
          void playCombatCue(id);
        });
        await art.play(spell, s.actor, target, s.board, advance);
        if (stamp === epoch && cue && !played.has(cue)) void playCombatCue(cue);
      } else {
        if (cue) void playCombatCue(cue);
        await art.play(spell, s.actor, target, s.board);
      }
    } else {
      playBoardCue("swap");
      await animate(s.board, r.events, timing.swap, stamp);
    }
    if (stamp !== epoch) return;
    s = r.state;
    events.push(...r.events);
    if (pause.checked && !single) {
      busy = false;
      view();
      return;
    }
    await resolve(single);
  }
  function select(i) {
    if (busy || s.actor || s.phase !== "ready") return;
    if (aiming()) {
      if (!cells[i].classList.contains("eligible")) return cancelSelection();
      play({
        spell: focus.spell,
        target: spells[focus.spell].target === "row" ? i >> 3 : i,
      });
      return;
    }
    dismiss();
    if (selected < 0 || selected === i) {
      selected = selected === i ? -1 : i;
      view();
    } else play({ a: selected, c: i });
  }
  const idx = (event) =>
    Number(
      document.elementFromPoint(event.clientX, event.clientY)?.dataset.index ??
        -1,
    );
  $("#cells").onpointerdown = (e) => {
    if (!busy && !s.actor && s.phase === "ready") {
      drag = idx(e);
      if (!aiming()) cells[drag]?.classList.add("pressed");
    }
  };
  $("#cells").onpointercancel = () => {
    cells[drag]?.classList.remove("pressed");
    drag = -1;
  };
  window.addEventListener(
    "pointerup",
    (e) => {
      const i = idx(e),
        a = drag;
      cells[a]?.classList.remove("pressed");
      drag = -1;
      if (i < 0 || a < 0 || busy || s.actor) return;
      if (i === a || aiming()) select(i);
      else play({ a, c: i });
    },
    { signal },
  );
  cells.forEach((b, i) => {
    b.onkeydown = (e) => {
      const offset = {
        ArrowUp: -8,
        ArrowDown: 8,
        ArrowLeft: -1,
        ArrowRight: 1,
      }[e.key];
      if (offset) {
        e.preventDefault();
        cells[i + offset]?.focus();
      }
    };
    b.onclick = (e) => {
      if (!e.detail) select(i);
    };
  });
  function fresh(hp) {
    reset(
      classic
        ? start(randomSeed(), hp, undefined, ENEMY_HP)
        : equip(start(randomSeed(), hp)),
    );
    $("#settings").close();
  }
  $("#restart").onclick = $("#again").onclick = () =>
    $("#settings").showModal();
  $("#full").onclick = () => fresh(classic ? 100 : roster.mara.hp);
  $("#quick").onclick = () => fresh(30);
  $("#retry").onclick = () => reset(opening);
  const rules = document.createElement("dialog");
  rules.className = "enemy-info";
  rules.setAttribute("aria-label", "Enemy mechanics");
  rules.innerHTML =
    '<h2></h2><p></p><form method="dialog"><button>Return to battle</button></form>';
  document.body.append(rules);
  signal.addEventListener(
    "abort",
    () => {
      epoch++;
      clearTimeout(timer);
      clearTimeout(hintTimer);
      for (const handle of timers) clearTimeout(handle);
      clearBoardAudio();
      rules.remove();
      art.dispose();
    },
    { once: true },
  );
  panels[1].addEventListener("click", (event) => {
    if (
      busy ||
      s.phase !== "ready" ||
      !event.target.closest(".elite-trait,.eclipse-clock")
    )
      return;
    rules.querySelector("h2").textContent = names[1];
    rules.querySelector("p").textContent = $("#warning").textContent;
    rules.showModal();
    clearTimeout(timer);
  });
  $("#journal").onclick = () => $("#history").showModal();
  document.querySelectorAll("dialog").forEach((el) => {
    el.onclose = schedule;
    el.addEventListener("beforetoggle", () => clearTimeout(timer));
  });
  function refresh() {
    draft = s.board.slice();
    $("#info").textContent =
      "Seed " + s.seed + " · " + s.phase + " · " + s.turn;
    $("#inspect").textContent =
      (s.phase === "ready"
        ? moves(s)
            .map((m) => m.a + " ↔ " + m.c + " score " + m.score)
            .join("\n")
        : "") +
      "\n" +
      events
        .slice(-100)
        .map((e) => JSON.stringify(e))
        .join("\n");
    $("#edit").replaceChildren(
      ...draft.map((t, i) => {
        const b = document.createElement("button");
        b.innerHTML = icon(t);
        b.onclick = () => {
          draft[i] = paint;
          b.innerHTML = icon(paint);
        };
        return b;
      }),
    );
    $("#stats").innerHTML = s.fighters
      .map(
        (f, i) =>
          "<div>" +
          names[i] +
          "<br>" +
          [
            "hp",
            "max",
            ...resources,
            ...(s.version >= 3 ? ["shield", "cursed"] : []),
          ]
            .map(
              (k) =>
                "<label>" +
                (k === "cursed" && s.version >= 4 ? "Grave Toll turns" : k) +
                '<input id="f' +
                i +
                k +
                '" type="number" value="' +
                (k === "shield"
                  ? shield(f)
                  : k === "cursed"
                    ? curse(f)
                    : Number(f[k])) +
                '"></label>',
            )
            .join("") +
          "</div>",
      )
      .join("");
    $("#opponent").hidden = s.version < 3 || s.version === 5;
    $("#enemy").value = s.fighters[1].id ?? "warden";
    $("#actor").options[1].text = names[1];
    $("#actor").selectedIndex = s.actor;
  }
  for (const t of tiles) {
    const b = document.createElement("button");
    b.innerHTML = icon(t);
    b.onclick = () => {
      paint = t;
      for (const x of $("#palette").children)
        x.setAttribute("aria-pressed", x === b);
    };
    $("#palette").append(b);
  }
  $("#palette button").click();
  $("#debug").onclick = () => {
    clearTimeout(timer);
    refresh();
    $("#panel").showModal();
  };
  $("#apply").onclick = () =>
    attempt(() => {
      const next = structuredClone(s);
      if (next.version >= 3) {
        next.pending = null;
        if (next.version !== 5) next.fighters[1].id = $("#enemy").value;
      } else next.version = 2;
      next.board = draft;
      next.actor = $("#actor").selectedIndex;
      next.phase = "resolve";
      next.depth = 0;
      next.extra = false;
      next.winner = null;
      next.fighters.forEach((f, i) => {
        for (const k of Object.keys(f)) {
          if (k === "statuses") {
            const a = Number($("#f" + i + "shield").value),
              c = Number($("#f" + i + "cursed").value);
            f.statuses = {
              ...Object.fromEntries(
                Object.entries(f.statuses).filter(
                  ([id]) => !["aegis", "grave_toll"].includes(id),
                ),
              ),
              ...(a !== 0 ? { aegis: a } : {}),
              ...(c !== 0 ? { grave_toll: c } : {}),
            };
            continue;
          }
          if (!["hp", "max", ...resources, "shield", "cursed"].includes(k))
            continue;
          const n = Number($("#f" + i + k).value);
          f[k] = k === "cursed" && [0, 1].includes(n) ? Boolean(n) : n;
        }
      });
      reset(restore(next));
      refresh();
    });
  function attempt(fn) {
    try {
      fn();
      $("#notice").textContent = "Done";
    } catch (e) {
      $("#notice").textContent = e.message;
    }
  }
  $("#export").onclick = () => ($("#json").value = JSON.stringify(s));
  $("#record").onclick = () =>
    ($("#json").value = JSON.stringify({ initial, actions }));
  $("#load").onclick = () =>
    attempt(() => {
      const obj = JSON.parse($("#json").value);
      const state = obj.actions ? replay(obj) : restore(obj);
      reset(state);
      if (obj.actions) {
        initial = opening = restore(obj.initial);
        actions = obj.actions;
      }
      refresh();
    });
  $("#replay").onclick = () =>
    attempt(() => {
      if (
        recordStart ||
        JSON.stringify(replay({ initial, actions })) !== JSON.stringify(s)
      )
        throw Error("Finish the pending turn first");
    });
  $("#undo").onclick = () => {
    if (!history.length) return;
    clearFeedback();
    let h = history.pop();
    while (h.s.actor && history.length) h = history.pop();
    epoch++;
    clearBoardAudio();
    boardExtra = false;
    art.stop();
    dismiss();
    casting = null;
    clearCue();
    bonusTurn = false;
    busy = false;
    recordStart = null;
    s = h.s;
    selected = -1;
    actions.length = h.count;
    events.length = h.eventCount;
    while ($("#entries").childElementCount > h.lines)
      $("#entries").firstChild.remove();
    view();
    refresh();
  };
  $("#step").onclick = () => {
    pause.checked = true;
    if (busy) return;
    if (s.phase === "resolve") resolve(true);
    else if (s.phase === "ready") {
      play(decide(s), true);
    }
  };
  if (campaign) {
    $("#debug").hidden = true;
    $("#restart").textContent = "Menu";
    $("#settings").innerHTML =
      '<form method="dialog"><button class="close">×</button></form><h2>Encounter</h2><p>Progress saves after each action.</p><button id="leave">Save and exit</button> <button id="abandon">Abandon</button><p></p>';
    $("#settings p:last-child").append(speed.parentElement);

    const snapshot = document.createElement("details");
    snapshot.innerHTML =
      '<summary>Duel snapshot</summary><textarea readonly aria-label="Duel snapshot"></textarea>';
    snapshot.ontoggle = () => {
      snapshot.querySelector("textarea").value = JSON.stringify(s);
    };
    $("#settings").append(snapshot);
    $("#leave").onclick = campaign.leave;
    $("#abandon").onclick = campaign.abandon;
    if (campaign.enemy) $("#abandon").textContent = "End run";
    if (campaign.enemy && !campaign.practice) {
      const link = document.createElement("a");
      link.href = campaign.saves;
      link.textContent = "Gauntlet saves";
      $("#settings").append(link);
      if (campaign.sandbox) {
        $("#settings h2").textContent = "Gauntlet practice";
        $("#settings p").textContent = "Practice progress stays in this tab.";
        $("#leave").textContent = "Exit practice";
        $("#abandon").textContent = "Reset practice";
      }
    }
    if (campaign.practice) {
      $("#settings h2").textContent = "Hollow King practice";
      $("#settings p").textContent =
        "Level 8 · Standard · Progress is not saved.";
      $("#leave").textContent = "Exit practice";
      $("#abandon").textContent = "Restart practice";
      const other = document.createElement("button");
      const preview = params.get("practice") === "eclipse";
      other.textContent = preview ? "Full battle" : "Watch Eclipse";
      other.onclick = () => {
        params.set("practice", preview ? "king" : "eclipse");
        navigation.go("?" + params);
      };
      $("#abandon").after(other);
    }
    reset(campaign.state);
    campaign.resumeResult?.();
    return;
  }
  if (oneOffHero) {
    $("#debug").hidden = true;
    $("#quick").remove();
    $("#full").remove();
    $("#again").onclick = () => navigation.go("?duel=select");
    $("#settings h2").textContent = "Duel";
    $("#settings").insertAdjacentHTML(
      "beforeend",
      ' <a href="?duel=select">Choose champion</a>',
    );
  }

  $("#settings").insertAdjacentHTML("beforeend", ' <a href="./">Main menu</a>');
  if (oneOffHero) {
    const hero = newHero(roster[oneOffHero].name, oneOffHero);
    reset(
      encounter(hero, "warden", Number(params.get("seed") ?? randomSeed())),
    );
    return;
  }
  try {
    const game = scenario(
      params.get("scenario"),
      Number(params.get("seed") ?? randomSeed()),
      params.has("hp")
        ? Number(params.get("hp"))
        : classic
          ? undefined
          : roster.mara.hp,
    );
    if (!classic && !params.has("hp")) {
      game.fighters[1].max = roster.warden.hp;
      if (game.fighters[1].hp !== 1) game.fighters[1].hp = roster.warden.hp;
    }
    reset(classic ? game : equip(game));
  } catch {
    reset(classic ? start(1) : equip(start(1, roster.mara.hp)));
    $("#hint").textContent = "Invalid setup · loaded seed 1";
  }
  if (params.has("debug")) $("#debug").click();
}
