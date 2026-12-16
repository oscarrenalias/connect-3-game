// A counter is either remaining absorption or owner turns. Only active
// entries are serialized. Replace the map on write to preserve undo states.
import { has, trigger } from "./relics.js";
export const statuses = {
  poison: {
    name: "Poison",
    kind: "debuff",
    unit: "turn",
    max: 3,
    policy: "refresh",
    phase: "end",
    damage: 2,
    recurring: true,
  },
  burn: {
    name: "Burn",
    kind: "debuff",
    unit: "turn",
    max: 2,
    policy: "refresh",
    phase: "end",
    damage: 3,
    recurring: true,
  },
  thorns: {
    name: "Iron spikes",
    kind: "buff",
    unit: "turn",
    max: 2,
    policy: "refresh",
    phase: "start",
  },

  aegis: {
    name: "Aegis",
    kind: "buff",
    unit: "shield",
    max: 5,
    policy: "refresh",
  },
  grave_toll: {
    name: "Grave Toll",
    kind: "debuff",
    unit: "turn",
    max: 99,
    policy: "unique",
    phase: "end",
    damage: 8,
    breakOn: "Y",
  },
};
export function validStatuses(map) {
  return (
    map !== null &&
    typeof map === "object" &&
    !Array.isArray(map) &&
    Object.entries(map).every(
      ([id, n]) =>
        Object.hasOwn(statuses, id) &&
        Number.isInteger(n) &&
        n > 0 &&
        n <= statuses[id].max,
    )
  );
}
export function count(f, id) {
  if (f.statuses) return f.statuses[id] ?? 0;
  // Version 3 logs must retain their exact field layout and boolean curse.
  return id === "aegis"
    ? (f.shield ?? 0)
    : Number(id === "grave_toll" && f.cursed === true);
}
export const shield = (f) => count(f, "aegis");
export const curse = (f) => count(f, "grave_toll");
export const hasDebuff = (f) =>
  Object.keys(statuses).some(
    (id) => statuses[id].kind === "debuff" && count(f, id) > 0,
  );
function write(f, id, n) {
  if (f.statuses) {
    const next = { ...f.statuses };
    if (n) next[id] = n;
    else delete next[id];
    f.statuses = next;
  } else if (id === "aegis") f.shield = n;
  else f.cursed = Boolean(n);
}
export function nextCount(current, amount, { policy, max }) {
  if (policy === "unique" && current) return current;
  return Math.min(
    max,
    policy === "stack" ? current + amount : Math.max(current, amount),
  );
}
export function grant(f, id, amount = 1) {
  const old = count(f, id);
  const next = nextCount(old, amount, statuses[id]);
  if (next !== old) write(f, id, next);
  return next - old;
}
export function removeKind(f, kind) {
  for (const [id, d] of Object.entries(statuses))
    if (d.kind === kind && count(f, id)) write(f, id, 0);
}
export function onMatch(f, tile) {
  for (const [id, d] of Object.entries(statuses))
    if (d.breakOn === tile && count(f, id)) write(f, id, 0);
}
export function hurt(f, n, events) {
  const absorbed = Math.min(shield(f), n);
  if (absorbed) write(f, "aegis", shield(f) - absorbed);
  let lost = Math.min(n - absorbed, f.hp);
  if (f.hp && lost === f.hp && has(f, "saint") && !f.procs.saint) {
    lost--;
    trigger(f, "saint");
  }
  if (f.received !== undefined) f.received += lost;
  f.hp -= lost;
  // Later damage or a start-of-turn shield refresh can change this outcome.
  if (absorbed && !lost && shield(f))
    events?.push({ type: "block", absorbed, remaining: shield(f) });
  return lost;
}
// Advance once at an owner boundary, never per wave. Duration effects
// fire on expiration. A retained turn is also a new turn.
export function tick(f, phase, events, definitions = statuses) {
  for (const [id, d] of Object.entries(definitions)) {
    if (d.phase !== phase || !count(f, id)) continue;
    const left = count(f, id) - 1;
    write(f, id, left);
    if (left && !d.recurring) continue;
    const damage = d.damage ? hurt(f, d.damage, events) : 0;
    events.push({ type: left ? "tick" : "expired", id, damage });
    if (!f.hp) break;
  }
}
