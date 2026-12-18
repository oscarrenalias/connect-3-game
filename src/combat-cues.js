import { spellFamily } from "./spell-art.js";

// Cast sounds precede the animation. Impacts and accents belong to a single resolved wave.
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
  if (spell === "blight") cues.push("wet-hit");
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

export function eventCue(event) {
  if (event.type === "block") return "shield-block";
  if (event.type === "rite" && event.id === 15) return "toll-bell";
}
