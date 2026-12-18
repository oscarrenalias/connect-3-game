import { spellFamily } from "./spell-art.js";

// Only registered recordings reach the mixer. Keep the remaining routes
// testable while the approved originals are awaiting download.
export function castCue(spell) {
  return { fire: "fireball", slash: "blade-swish" }[spellFamily(spell)];
}

export function waveCues(before, { events, state }) {
  const block = events.some((e) => e.type === "block");
  const cues = [];
  if (!block && events.some((e) => e.reflected > 0)) cues.push("metal-tap");
  const effect = events.find((e) => e.type === "effect");
  if (!effect) return cues;
  const { spell, actor, cleansed } = effect;
  const family = spellFamily(spell);
  const primary = {
    holy: "holy-strike",
    dark: "dark-pull",
    void: "collapse",
    ashfall: "falling-fire",
    raise: "raise-knock",
    ignite: "fire-flick",
    row: "row-sweep",
  }[family];
  if (primary) cues.push(primary);
  if (
    family === "poison" &&
    spell !== "blight" &&
    state.fighters[1 - actor].statuses?.poison
  )
    cues.push("poison-cast");
  if (cleansed) cues.push("cleanse");
  if (family === "flux" && state.fighters[actor].R > before.fighters[actor].R)
    cues.push("mana-shimmer");
  if (
    family === "ice" &&
    [..."RBGY"].some(
      (t) => state.fighters[1 - actor][t] < before.fighters[1 - actor][t],
    )
  )
    cues.push("mana-shimmer");
  return cues.slice(0, 2);
}
