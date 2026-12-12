export const catalog = 1;
export const roster = {
  mara: {
    name: "Mara",
    role: "Paladin of the Dawn",
    portrait: 0,
    hp: 40,
    guard: 0.92,
    spells: ["smite", "aegis", "lay_hands", "judgment"],
  },
  warden: {
    name: "The Warden",
    role: "Fallen sovereign",
    portrait: 1,
    hp: 40,
    guard: 0.75,
    spells: ["ruin", "siphon", "kindle", "grave_toll"],
  },
  // A debug opponent sharing the Warden's portrait.
  sentinel: {
    name: "Sentinel",
    role: "Trial guardian",
    portrait: 1,
    hp: 40,
    guard: 1,
    spells: ["smite", "aegis"],
  },
};
function ability(
  name,
  icon,
  cost,
  description,
  effects,
  target = "none",
  retain = false,
) {
  return { name, icon, cost, description, effects, target, retain };
}
export const spells = {
  smite: ability("Smite", "☀", { Y: 6 }, "Deal 5 damage.", [{ hit: 5 }]),
  aegis: ability("Aegis", "◇", { B: 3, G: 3 }, "Refresh your shield to 5.", [
    { shield: 5 },
  ]),
  lay_hands: ability(
    "Lay on Hands",
    "✚",
    { G: 6, Y: 3 },
    "Heal 6 HP and cleanse Grave Toll.",
    [{ heal: 6 }, { cleanse: true }],
  ),
  judgment: ability(
    "Judgment",
    "✦",
    { R: 6, Y: 3 },
    "Clear a row for resources and skull damage.",
    [{ row: true }],
    "row",
  ),
  ruin: ability(
    "Ruin",
    "☄",
    { R: 6 },
    "Deal 4 damage, or 7 at half HP or below.",
    [{ hit: 4, execute: 7 }],
  ),
  siphon: ability(
    "Soul Siphon",
    "◑",
    { B: 3, G: 3 },
    "Deal 3 damage and heal by HP drained.",
    [{ hit: 3, drain: true }],
  ),
  kindle: ability(
    "Kindle the Dead",
    "♨",
    { G: 6, R: 3 },
    "Ignite one ordinary skull and keep the turn.",
    [{ ignite: true }],
    "skull",
    true,
  ),
  grave_toll: ability(
    "Grave Toll",
    "☾",
    { Y: 6, B: 3 },
    "Curse for 8 damage after the next action unless cleansed or yellow is matched.",
    [{ curse: true }],
  ),
};
export const toll = 8;
export function equip(state, ids = ["mara", "warden"]) {
  return {
    ...state,
    version: 3,
    rules: { ...state.rules, catalog },
    pending: null,
    fighters: state.fighters.map((f, i) => ({
      ...f,
      id: ids[i],
      shield: 0,
      cursed: false,
    })),
  };
}
export function targets(board, id) {
  switch (spells[id].target) {
    case "row":
      return [0, 1, 2, 3, 4, 5, 6, 7];
    case "skull":
      return board.flatMap((t, i) => (t === "S" ? [i] : []));
    default:
      return [null];
  }
}
export function blocked(s, id, side = s.actor) {
  const f = s.fighters[side],
    foe = s.fighters[1 - side];
  if (s.version !== 3 || !roster[f.id].spells.includes(id))
    return "Not equipped";
  const { cost, effects } = spells[id];
  if (s.phase !== "ready") return "Duel not ready";
  if (Object.entries(cost).some(([t, n]) => f[t] < n)) return "Need more mana";
  if (effects.some((e) => e.shield === f.shield)) return "Shield full";
  if (effects.some((e) => e.heal) && f.hp === f.max && !f.cursed)
    return "Health full";
  if (effects.some((e) => e.curse) && foe.cursed) return "Already cursed";
  if (!targets(s.board, id).length) return "No ordinary skull";
  return side !== s.actor ? "Waiting for turn" : "";
}
export function hurt(f, n) {
  const blocked = Math.min(f.shield ?? 0, n),
    lost = Math.min(n - blocked, f.hp);
  if (blocked) f.shield -= blocked;
  f.hp -= lost;
  return lost;
}
export function power(effect, foe) {
  return effect.execute && foe.hp * 2 <= foe.max ? effect.execute : effect.hit;
}
export function applyEffects(s, { spell, target }) {
  const caster = s.fighters[s.actor],
    foe = s.fighters[1 - s.actor];
  s.extra = spells[spell].retain;
  for (const e of spells[spell].effects) {
    if (e.hit) {
      const lost = hurt(foe, power(e, foe));
      if (e.drain) caster.hp = Math.min(caster.max, caster.hp + lost);
      if (!foe.hp) break;
    }
    if (e.heal) caster.hp = Math.min(caster.max, caster.hp + e.heal);
    if (e.cleanse) caster.cursed = false;
    if (e.shield) caster.shield = e.shield;
    if (e.curse) foe.cursed = true;
    if (e.ignite) s.board[target] = "E";
    if (e.row) return Array.from({ length: 8 }, (_, i) => target * 8 + i);
  }
  return null;
}
