import { hallMusic, prepareBiome } from "./audio.js";
import { host, finale } from "./run.js";
import { generateMap, types } from "./gauntlet.js";
import "./map.css";

const sprite = (type) =>
  '<img draggable="false" alt="" src="./art/node-' +
  type.toLowerCase() +
  '.webp">';
function road(a, b) {
  const dy = (b.y - a.y) * 0.59;
  return `M${a.x} ${a.y} C${a.x + a.bend} ${a.y + dy} ${b.x + a.bend} ${b.y - dy} ${b.x} ${b.y}`;
}
export function showMap(params, run) {
  document.title = "The Gauntlet · Map preview";
  document.body.classList.add("mapping");
  const root = document.querySelector("#app");
  root.innerHTML = `
 <section class="atlas" aria-label="Gauntlet route"><div class="terrain">
 <img class="vista" alt="" src="./art/gauntlet.webp">
 <svg viewBox="0 0 1024 1536" preserveAspectRatio="none" aria-hidden="true"></svg>
 <div class="embers"></div><div class="stops"></div></div></section>
 <aside>
 <div class="mast"><img src="./art/sun.webp" alt=""><h1>The Gauntlet</h1><small>Map preview</small></div>
 <div class="journey" role="status"></div>
 <div class="guide">${types.map((t) => `<div>${sprite(t)}${t}<b></b></div>`).join("")}</div>
 <form><label>Seed <input type="number" min="0" max="4294967295" required aria-label="Map seed"></label><button>Load</button></form>
 <div class="actions"><button id="generate">Regenerate</button><button id="reset-map">Restart</button><button id="zoom">Overview</button></div>
 <div class="foot"><a href="./">Return to hall</a><span>Simulation · No save changes</span></div>
 </aside>`;
  const $ = (s) => root.querySelector(s),
    atlas = $(".atlas"),
    input = $("input"),
    all = $(".stops"),
    routes = $("svg");
  let rows, visited, seed;
  const random = () => crypto.getRandomValues(new Uint32Array(1))[0];
  function load(value) {
    seed = value;
    input.value = seed;
    const url = new URL(location.href);
    url.searchParams.set("seed", seed);
    history.replaceState(null, "", url.href.replace("?map=&", "?map&"));
    rows = generateMap(seed);
    routes.innerHTML = rows
      .flat()
      .map((n) =>
        n.next
          .map((m) => {
            const d = road(n, m);
            return `<g id="link-${n.id}-${m.id}"><path d="${d}"/><path d="${d}"/><path d="${d}"/></g>`;
          })
          .join(""),
      )
      .join("");
    all.replaceChildren();
    for (const n of rows.flat()) {
      const btn = document.createElement("button");
      btn.className = "stop " + n.type.toLowerCase();
      btn.style.left = (n.x / 1024) * 100 + "%";
      btn.style.top = (n.y / 1536) * 100 + "%";
      btn.innerHTML = sprite(n.type);
      btn.title = n.type + " · " + n.region + " · Step " + (n.row + 1);
      btn.setAttribute("aria-label", btn.title);
      btn.onclick = (e) => {
        if (!available().includes(n)) return;
        if (run) return run.enter(n.id);
        visited.push(n);
        refresh(true);
        if (e.detail === 0)
          (all.querySelector(".available") ?? $("#reset-map")).focus({
            preventScroll: true,
          });
      };
      all.append(btn);
    }
    restart();
  }
  function available() {
    return visited.at(-1)?.next ?? rows[0];
  }
  function follow(smooth) {
    if (!visited) return;
    const n = visited.at(-1) ?? rows[0][0];
    atlas.scrollTo({
      top:
        (n.y / 1536) * $(".terrain").clientHeight - atlas.clientHeight * 0.74,
      behavior:
        smooth && !matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "smooth"
          : "instant",
    });
  }
  function refresh(smooth) {
    const current = visited.at(-1),
      options = available(),
      nodes = rows.flat();
    const reachable = new Set(options);
    for (const n of nodes)
      if (reachable.has(n)) for (const m of n.next) reachable.add(m);
    for (const [i, n] of nodes.entries()) {
      const btn = all.children[i],
        active = options.includes(n),
        past = visited.includes(n);
      btn.disabled = !active;
      btn.classList.toggle("available", active);
      btn.classList.toggle("current", current === n);
      btn.classList.toggle("passed", past);
      btn.classList.toggle("lost", !past && !reachable.has(n));
      for (const m of n.next) {
        const link = $("#link-" + n.id + "-" + m.id);
        link.classList.toggle("walked", past && visited.includes(m));
        link.classList.toggle("lit", current === n);
        link.classList.toggle(
          "lost",
          !reachable.has(n) &&
            n !== current &&
            !link.classList.contains("walked"),
        );
      }
    }
    const done = !options.length;
    $(".journey").innerHTML =
      `<small>${run?.sandbox ? "Practice +" + (run.cycle - 1) + " · " : ""}Step ${visited.length} / ${rows.length}</small><h2>${done ? "Gauntlet complete" : (current ?? options[0]).region}</h2><p>${done ? "The Hollow Throne has fallen." : !current ? "Select the glowing swords to begin." : current.type + " cleared · " + (options.length > 1 ? "Choose a golden path." : "Follow the golden path.")}</p>`;
    if (run && options.some((n) => n.type === "Boss"))
      $(".journey p").textContent =
        host[finale(run)][0] + " · Enter with at least 30 HP.";
    else if (run?.living && run.cycle > 1 && !current)
      $(".journey p").textContent =
        run.cycle === 2
          ? "Ascent +1 · Traits now appear in ordinary battles."
          : "Ascent +" +
            (run.cycle - 1) +
            " · Armoured elites and boss traits.";
    root
      .querySelectorAll(".guide b")
      .forEach(
        (el, i) =>
          (el.textContent = visited.filter((n) => n.type === types[i]).length),
      );
    follow(smooth);
  }
  function restart() {
    visited = run
      ? run.path.map((id, i) => rows[i].find((n) => n.id === id))
      : [];
    refresh(false);
  }
  $("form").onsubmit = (e) => {
    e.preventDefault();
    load(Number(input.value));
  };
  $("#generate").onclick = () => {
    const v = random();
    load(v === seed ? (seed + 1) >>> 0 : v);
  };
  $("#reset-map").onclick = restart;
  $("#zoom").onclick = (e) => {
    const fit = atlas.classList.toggle("overview");
    e.target.textContent = fit ? "Zoom in" : "Overview";
    follow(false);
  };
  window.addEventListener("resize", () => follow(false), {
    signal: run?.navigation?.signal,
  });
  if (matchMedia("(min-width: 900px) and (min-height: 700px)").matches)
    $("#zoom").click();
  if (run) {
    hallMusic(true);
    if (run.navigation) {
      $(".foot a").onclick = (event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
          return;
        event.preventDefault();
        run.navigation.go("./");
      };
    }
    $("form").remove();
    $("#generate").remove();
    $("#reset-map").remove();
    $(".mast small").textContent = "Ascent " + run.cycle;
    $(".foot span").textContent = "Seed " + run.seed;
    if (run.sandbox) $(".mast h1").textContent = "Practice +" + (run.cycle - 1);
    const saves = document.createElement("a");
    saves.href = run.saves;
    saves.textContent = "Gauntlet saves";
    $(".foot").append(saves);
    $(".actions").prepend(run.gear);
    $(".journey").after(run.stats);
    if (run.setup) {
      run.setup.className = "select-hero";
      run.stats.before(run.setup);
    }
    load(run.seed);
    const nextFight = available().find((n) =>
      ["Combat", "Elite", "Boss"].includes(n.type),
    );
    prepareBiome(nextFight?.region);
    return;
  }
  const value = Number(params.get("seed"));
  load(
    params.get("seed") &&
      Number.isInteger(value) &&
      value >= 0 &&
      value <= 0xffffffff
      ? value
      : random(),
  );
}
