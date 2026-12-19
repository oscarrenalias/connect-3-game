import { spellStage } from "./spell-stage.js";
import { spellArt, byId } from "./spell-art.js";
import { spells } from "./abilities.js";
import { shield } from "./status.js";

const cues = { poison: "tick", burn: "burn", grave_toll: "toll" };
// Only end-of-action effects deal status damage. The next actor may already
// have changed by the time the engine returns its settled state.
export function aftermath(before, after, events) {
  const effects = [];
  if (before.pending?.spell === "requiem" && events.some((e) => e.cleansed))
    effects.push(["clean", before.actor]);
  for (const e of events)
    if (["tick", "expired"].includes(e.type) && cues[e.id])
      effects.push([cues[e.id], 1 - before.actor]);
  for (let i = 0; i < 2; i++)
    if (shield(before.fighters[i]) && !shield(after.fighters[i]))
      effects.push(["break", i]);
  return effects;
}
export function combatArt(panels, cells, speed) {
  const root = document.createElement("div"),
    stage = document.createElement("div"),
    canvas = document.createElement("canvas"),
    label = document.createElement("strong");
  root.className = "combat-art";
  root.hidden = true;

  root.append(stage, label);
  document.body.append(root);
  let fx,
    serial = 0,
    disabled = false;
  const portraits = panels.map((el) => el.querySelector(".portrait"));
  function layout(entry, target, board) {
    const [left, right] = portraits.map((el) => el.getBoundingClientRect());
    const start = left.x + left.width / 2,
      end = right.x + right.width / 2;
    let cx = (start + end) / 2,
      cy = left.y + left.height / 2;
    let unit = Math.max(
      16,
      Math.min(left.width / 3.2, left.height / 4, (end - start) / 8),
    );
    if (["burn", "tick"].includes(entry[0])) cy = left.bottom - 2 * unit;
    const scene = {
      distance: (end - start) / unit,
      arc: cy < unit * 2.7 ? 1.32 : -1.42,
    };
    let width = scene.distance + 6;
    if (target !== null) {
      const row = entry[0] === "row",
        cell = cells[row ? target * 8 : target].getBoundingClientRect();
      cx = cell.left + cell.width * (row ? 4 : 0.5);
      cy = cell.top + cell.height / 2;
      unit = cell.width / 0.94;
      width = row ? 10 : 7;
      if (row) scene.row = 0;
      else
        Object.assign(scene, {
          x: 0,
          y: 0,
          tile: "RBGYSPCE".indexOf(board[target]),
        });
    }
    const w = unit * width,
      h = unit * 8.8,
      scale = Math.min(devicePixelRatio, 2, 1600 / w, 960 / h);
    Object.assign(stage.style, {
      left: cx - w / 2 + "px",
      top: cy - h / 2 + "px",
      width: w + "px",
      height: h + "px",
    });
    fx.resize(Math.round(w * scale), Math.round(h * scale), width);
    return scene;
  }
  function impact({ target, support, hit, strength }) {
    if (!target) return;
    const portrait = portraits[target < 0 ? 0 : 1];
    const flash = support ? 0.38 * strength : Math.sin(hit * Math.PI) * 0.94;
    portrait.style.filter = "brightness(" + (1 + flash) + ")";
    if (!support)
      portrait.style.translate = Math.sin(hit * 18) * (1 - hit) * 6 + "% 0";
  }
  function stop() {
    for (const portrait of portraits) {
      portrait.style.removeProperty("filter");
      portrait.style.removeProperty("translate");
    }
    serial++;
    root.hidden = true;
    delete root.dataset.effect;
  }
  function play(name, actor, target = null, board = null, onFrame) {
    if (
      !+speed.value ||
      disabled ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const entry = Object.hasOwn(spells, name)
      ? spellArt({ ...spells[name], id: name })
      : byId[name];
    const token = ++serial;
    let scene;
    try {
      if (!fx) stage.append(canvas);
      fx ??= spellStage(stage, canvas, "./art/tiles.png", impact);
      scene = layout(entry, target, board);
    } catch (error) {
      console.warn("Spell effects unavailable", error);
      disabled = true;
      stop();
      return;
    }
    root.hidden = false;
    root.dataset.effect = entry[0];
    root.dataset.side = actor;
    label.textContent = entry[1];
    label.hidden = Object.hasOwn(spells, name);
    const duration = entry[3];
    return new Promise((done) => {
      let start;
      function tick() {
        if (token !== serial) return done();
        // A queued frame timestamp can precede first draw during WebGL startup.
        const now = performance.now();
        start ??= now;
        const t = Math.min(1, ((now - start) * Number(speed.value)) / duration);
        if (t >= 1 || !+speed.value) {
          stop();
          done();
          return;
        }
        root.style.setProperty("--fade", Math.min(t * 7, (1 - t) * 5, 1));
        try {
          fx.draw(t, entry, actor, scene);
        } catch (error) {
          console.warn("Spell effect interrupted", error);
          disabled = true;
          stop();
          done();
          return;
        }
        onFrame?.(entry, t, Number(speed.value));
        requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    });
  }
  return {
    play,
    stop,
    dispose() {
      stop();
      fx?.dispose();
      root.remove();
    },
  };
}
