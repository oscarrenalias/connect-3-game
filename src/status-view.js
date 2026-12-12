import { statuses, count } from "./status.js";

function explain(id, n) {
  if (id === "thorns")
    return "Reflect 2 damage per skull attack until your next turn.";
  if (statuses[id].recurring)
    return (
      n +
      " turn(s) remaining · Take " +
      statuses[id].damage +
      " damage after each action. Cleanse to remove."
    );
  if (id === "aegis")
    return (
      n +
      " shield remaining · Absorbs damage before HP. Lasts until depleted. Recasting restores the shield to 5."
    );
  return (
    n +
    " turn" +
    (n === 1 ? "" : "s") +
    " remaining · Take 8 damage " +
    (n === 1 ? "after your next action." : "when the counter expires.") +
    " Match yellow or use Lay on Hands to cleanse. Extra turns count."
  );
}
let pinned;
function dismiss() {
  pinned?.classList.remove("hovered");
  pinned?.setAttribute("aria-expanded", "false");
  pinned = null;
}
document.addEventListener("pointerdown", (e) => {
  if (!pinned?.contains(e.target)) dismiss();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    document
      .querySelectorAll(".badge.hovered")
      .forEach((el) => el.classList.remove("hovered"));
    dismiss();
  }
});
export function renderStatuses(panel, f, side, motion, over) {
  const strip = panel.querySelector(".conditions");
  for (const [id, d] of Object.entries(statuses)) {
    const n = over ? 0 : count(f, id);
    let button = strip.querySelector('[data-status="' + id + '"]');
    if (!n) {
      if (button && button === pinned) dismiss();
      button?.remove();
      continue;
    }
    const fresh = !button;
    if (fresh) {
      button = document.createElement("button");
      button.className = "badge " + d.kind;
      button.dataset.status = id;
      const key = "tip-" + side + "-" + id;
      button.setAttribute("aria-describedby", key);
      button.setAttribute("aria-expanded", "false");
      button.innerHTML =
        `<img alt="" draggable="false" src="./art/mark-${id}.webp"><span class="badge-name">` +
        d.name +
        '</span><b></b><span role="tooltip" id="' +
        key +
        '"><strong>' +
        d.name +
        " · " +
        d.kind +
        "</strong><span></span></span>";
      // A touch-capable laptop can still have a mouse. Use the actual pointer.
      button.onpointerenter = (e) => {
        if (e.pointerType === "mouse") button.classList.add("hovered");
      };
      button.onpointerleave = () => button.classList.remove("hovered");
      button.onclick = () => {
        const toggle = pinned !== button;
        dismiss();
        if (toggle) {
          pinned = button;
          button.setAttribute("aria-expanded", "true");
        }
      };
      button.onblur = () => {
        if (pinned === button) dismiss();
      };
      strip.append(button);
    }
    const old = Number(button.querySelector("b").textContent);
    if (old === n) continue;
    button.querySelector("b").textContent = n;
    button.setAttribute(
      "aria-label",
      d.name +
        ", " +
        n +
        " " +
        d.unit +
        (d.unit === "turn" && n !== 1 ? "s" : "") +
        " remaining",
    );
    button.querySelector('[role="tooltip"] span').textContent = explain(id, n);
    if (motion && n > old)
      button.animate(
        [
          { filter: "brightness(1)" },
          { filter: "brightness(1.95)" },
          { filter: "brightness(1)" },
        ],
        { duration: 480, iterations: 2 },
      );
  }
}
