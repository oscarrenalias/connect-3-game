import { timing } from "./timing.js";

const column = (i) => i % 8,
  row = (i) => Math.floor(i / 8);
function center(indices, coord) {
  return indices.reduce((v, i) => v + coord(i) + 0.5, 0) / indices.length;
}
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

export function boardFeedback(board, cells, speed) {
  const layer = document.createElement("div");
  layer.className = "rewards";
  layer.setAttribute("aria-hidden", "true");
  board.append(layer);
  let best = [];
  const clear = () => {
    best = [];
    layer.replaceChildren();
    for (const cell of cells) {
      cell.classList.remove("exchanging", "pressed");
      cell.style.removeProperty("--dx");
      cell.style.removeProperty("--dy");
    }
  };
  speed.addEventListener("change", () => {
    if (!+speed.value) clear();
  });

  // Follow the same eased path as the two planes, including a rejected swap's return.
  function exchange({ a, c }, t) {
    const u = t * t * (3 - 2 * t);
    for (const [from, to] of [
      [a, c],
      [c, a],
    ]) {
      const cell = cells[from];
      cell.classList.add("exchanging");
      cell.style.setProperty(
        "--dx",
        (column(to) - column(from)) * u * 100 + "%",
      );
      cell.style.setProperty("--dy", (row(to) - row(from)) * u * 100 + "%");
    }
  }
  function release({ a, c }) {
    for (const i of [a, c]) {
      cells[i].classList.remove("exchanging");
      cells[i].style.removeProperty("--dx");
      cells[i].style.removeProperty("--dy");
    }
  }
  function float(el, x, y, duration, dy) {
    el.style.left = x * 12.5 + "%";
    el.style.top = y * 12.5 + "%";
    layer.append(el);
    const animation = el.animate(
      [
        { opacity: 0, transform: "translate(-50%,-50%) scale(.6)" },
        {
          opacity: 1,
          transform: "translate(-50%,-50%) scale(1.12)",
          offset: 0.1,
        },
        {
          opacity: 1,
          transform: "translate(-50%, " + (-50 + dy * 0.72) + "%) scale(1)",
          offset: 0.7,
        },
        {
          opacity: 0,
          transform: "translate(-50%, " + (-50 + dy) + "%) scale(.96)",
        },
      ],
      duration / +speed.value,
    );
    animation.onfinish = () => el.remove();
  }
  function wave(events, actor) {
    if (!+speed.value) return;
    const match = events.find((e) => e.type === "match");
    if (match) {
      const { gain } = events.find((e) => e.type === "reward");
      const { cells: removed, tiles } = events.find((e) => e.type === "clear");
      for (const group of match.groups)
        if (group.length >= 4 && group.length > best.length) best = group;
      const placed = [...layer.querySelectorAll(".mana-gain")].map((el) => ({
        x: parseFloat(el.style.left) / 12.5,
        y: parseFloat(el.style.top) / 12.5,
      }));
      for (const mana of "RBGY") {
        if (!gain[mana]) continue;
        const indices = removed.filter((_, k) => tiles[k] === mana);
        const x = center(indices, column),
          y = center(indices, row);
        // Offset overlapping colors from the same blast without crossing the board edges.
        const lane =
          [0, 1, -1, 2, -2, 3, -3, 4, -4]
            .map((d) => clamp(x + d, 0.55, 7.45))
            .find((cx) =>
              placed.every(
                (pos) => Math.abs(pos.x - cx) > 0.88 || Math.abs(pos.y - y) > 1,
              ),
            ) ?? clamp(x, 0.55, 7.45);
        placed.push({ x: lane, y });
        const n = document.createElement("strong");
        n.className = "mana-gain";
        n.dataset.mana = mana;
        n.textContent = "+" + gain[mana];
        float(n, lane, y, timing.mana, y < 2 ? 150 : -150);
      }
    }
    const turn = events.find((e) => e.type === "turn");
    if (turn?.extra && best.length) {
      layer.querySelector(".match-award")?.remove();
      const call = document.createElement("div");
      call.className = "match-award";
      const title = document.createElement("strong"),
        sub = document.createElement("span");
      title.textContent = best.length + " of a kind";
      sub.textContent = actor ? "Opponent’s extra turn" : "Take another turn";
      call.append(title, sub);
      const y = center(best, row);
      float(call, 4, y < 4 ? 5.8 : 2.5, timing.award, -65);
    }
    if (turn || events.some((e) => e.type === "victory")) best = [];
  }
  return { exchange, release, wave, clear };
}
