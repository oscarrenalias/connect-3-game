import { spells } from "./abilities.js";
import { statuses } from "./status.js";

// Use the final resolution wave. A lethal spell ends before skull rewards,
// and lethal matches end before Eclipse and recurring damage.
export function defeatCause(before, events) {
  const tick = events.findLast(
    (e) => ["tick", "expired"].includes(e.type) && e.damage,
  );
  if (tick) return statuses[tick.id].name;
  const eclipse = events.find((e) => e.type === "eclipse");
  if (eclipse) return "Eclipse · " + eclipse.damage + " damage before shields";
  const strike = events.findLast(
    (e) => e.type === "rite" || e.type === "burst",
  );
  if (strike)
    return (
      (strike.name ?? "Explosive") +
      " · " +
      strike.damage +
      " damage before shields"
    );
  const reward = events.find((e) => e.type === "reward");
  if (reward) {
    if (before.actor === 0) return "Iron Spikes · reflected skull damage";
    const source = reward.embers.length ? "Ember Skull" : "Skull damage";
    return before.pending
      ? spells[before.pending.spell].name + " · " + source
      : source;
  }
  return before.pending ? spells[before.pending.spell].name : "";
}
