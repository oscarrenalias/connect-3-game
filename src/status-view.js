import { statuses, count } from "./status.js";

// Small heraldic marks use the same silhouette on mouse and touch screens.
const marks = {
  poison:
    '<path fill="#669e17" stroke="#d4ff79" stroke-width="1.5" stroke-linejoin="round" d="M16 1.5C14 8 5.5 14 5.5 20A10.5 10.5 0 0 0 26.5 20C26.5 14 18 8 16 1.5Z"/><path fill="#a8e52c" d="M16 6Q14 12 9 17C4 27 21 33 24 21C20 24 15 19 16 6Z"/><path fill="none" stroke="#f6ffc5" stroke-width="2.4" stroke-linecap="round" d="M13 14Q9 19 10.5 22"/><circle cx="17.5" cy="24" r="2" fill="#dcff68"/>',
  burn: '<path fill="#ff8540" d="M16 30C-5 24 11 8 10 8L13 16Q20 9 15 1C34 15 27 28 16 30Z"/>',
  thorns: '<path fill="#c1d9fa" d="M4 26L2 7L10 17L16 2L22 17L30 7L28 26Z"/>',

  aegis:
    '<path fill="#376589" stroke="#f4d396" stroke-width="1.8" d="M16 2Q21 6 28 6V14Q27 24 16 30Q5 24 4 14V6Q11 6 16 2Z"/><path fill="#9adfff" d="M16 5V26Q8 21 7 14V9Z"/><path fill="#fff5c3" d="M16 6L18 12L24 14L18 16L16 23L14 16L8 14L14 12Z"/>',
  grave_toll:
    '<path fill="#b27ade" stroke="#f4cbff" stroke-width="1.4" d="M5 14C4 0 28 0 27 14L25 20L22 21L21 27L11 27L10 21L7 20Z"/><path fill="#210e29" d="M8 12L15 15Q9 21 8 12M24 12L17 15Q23 21 24 12M16 17L18 21H14Z"/><path stroke="#421848" stroke-width="1.6" d="M14 24V28M18 24V28"/><path fill="#fff1d2" d="M16 0L17 6L21 7L17 8L16 12L15 8L11 7L15 6Z"/>',
};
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
        '<svg aria-hidden="true" viewBox="0 0 32 32">' +
        marks[id] +
        '</svg><span class="badge-name">' +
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
