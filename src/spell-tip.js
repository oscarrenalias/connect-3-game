import { spells, blocked, power, potency } from "./abilities.js";
import { shield, hurt } from "./status.js";

const colours = {
  Attack: ["#cb5646", "#ffb5a0"],
  Healing: ["#59ad77", "#b9ffcb"],
  Defence: ["#619bde", "#badfff"],
  Buff: ["#dea844", "#ffdc89"],
  Debuff: ["#963eb7", "#ffb6fa"],
  Board: ["#50babb", "#a6fcff"],
};
function category(d) {
  if (d.target !== "none") return "Board";
  if (d.effects.some((e) => e.status || e.curse || e.freeze)) return "Debuff";
  if (d.effects.some((e) => e.heal)) return "Healing";
  if (d.effects.some((e) => e.thorns || (e.cleanse && e.shield))) return "Buff";
  if (d.effects.some((e) => e.shield)) return "Defence";
  return d.effects.some((e) => e.hit) ? "Attack" : "Buff";
}
export const targeting = {
  row: "Select a row.",
  gem: "Select a coloured mana gem.",
  skull: "Select an ordinary skull.",
};

// Resolve only the immediate effect on a copy. Never simulate board refills.
export function totals(s, side, id) {
  const caster = s.fighters[side],
    foe = s.fighters[1 - side],
    bonus = potency(caster);
  const parts = [];
  for (const e of spells[id].effects) {
    if (e.hit || e.heal) {
      const base = e.hit ? power(e, foe) : e.heal,
        amount = base + bonus;
      const modifier = bonus ? " (" + base + " + " + bonus + " Sorcery)" : "";
      if (e.hit) {
        const lost = hurt(structuredClone(foe), amount);
        parts.push("Total damage: " + amount + modifier);
        if (lost !== amount) parts.push("HP lost: " + lost);
        if (e.drain)
          parts.push(
            "Drain: +" + Math.min(lost, caster.max - caster.hp) + " HP",
          );
      } else
        parts.push(
          "Healing: " + amount + modifier,
          "HP restored: " + Math.min(amount, caster.max - caster.hp),
        );
    }
    if (e.shield)
      parts.push("Shield gained: +" + Math.max(0, e.shield - shield(caster)));
  }
  return parts.join(" · ");
}

export function spellTip(icon, labels, signal) {
  const tip = document.createElement("div");
  tip.id = "spell-tip";
  tip.setAttribute("role", "tooltip");
  tip.hidden = true;
  document.body.append(tip);
  signal?.addEventListener("abort", () => tip.remove(), { once: true });
  let anchor;
  function hide() {
    anchor?.removeAttribute("aria-describedby");
    anchor = null;
    tip.hidden = true;
  }
  function position() {
    if (!anchor) return;
    const rect = anchor.getBoundingClientRect(),
      gap = 7;
    if (rect.bottom <= 0 || rect.top >= innerHeight) return hide();
    const above = rect.top - 2 * gap,
      below = innerHeight - rect.bottom - 2 * gap;
    tip.style.maxHeight = "none";
    const up = above >= tip.offsetHeight || above >= below;
    tip.style.maxHeight = Math.max(0, up ? above : below) + "px";
    tip.style.left =
      Math.max(
        gap,
        Math.min(
          innerWidth - tip.offsetWidth - gap,
          rect.left + (rect.width - tip.offsetWidth) / 2,
        ),
      ) + "px";
    tip.style.top =
      (up ? rect.top - gap - tip.offsetHeight : rect.bottom + gap) + "px";
  }
  window.addEventListener("resize", position, { signal });
  window.addEventListener("scroll", position, { capture: true, signal });
  function show(button, s, side, input) {
    hide();
    anchor = button;
    const id = button.dataset.spell,
      d = spells[id],
      kind = category(d),
      reason = blocked(s, id, side);
    const [rim, ink] = colours[kind];
    tip.style.setProperty("--rim", rim);
    tip.style.setProperty("--ink", ink);
    const cost = Object.entries(d.cost)
      .map(
        ([t, n]) =>
          '<span class="' +
          (s.fighters[side][t] < n ? "short" : "") +
          '">' +
          icon(t, 16) +
          n +
          " " +
          labels[t] +
          "</span>",
      )
      .join("");
    const summary = totals(s, side, id);
    const action = side
      ? "Enemy spell" +
        (reason && reason !== "Waiting for turn" ? " · " + reason : "")
      : reason ||
        (d.target !== "none"
          ? targeting[d.target]
          : input === "touch"
            ? "Tap again to cast"
            : input === "keyboard"
              ? "Press Enter to cast"
              : "Click to cast");
    tip.innerHTML =
      "<strong>" +
      d.name +
      " · " +
      kind +
      '</strong><div class="tip-cost">' +
      cost +
      "</div><div>" +
      d.description +
      "</div>" +
      (summary ? '<div class="tip-total">' + summary + "</div>" : "") +
      "<em>" +
      action +
      "</em>";
    tip.hidden = false;
    button.setAttribute("aria-describedby", tip.id);
    position();
  }
  return { show, hide, owns: (b) => anchor === b };
}
