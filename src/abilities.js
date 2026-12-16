import {
  hasDebuff,
  count,
  shield,
  curse,
  grant,
  removeKind,
  hurt,
} from "./status.js";
export const catalog = 1;
export function known(f) {
  // Older version 5 snapshots paid three blue for Spikes and used ordinary Aegis.
  if (f.id === "revenant" && f.guardWait === undefined)
    return ["spikes", "crush", "aegis", "ruin"];
  return f.loadout ?? roster[f.id].spells;
}
function enemy(name, role, portrait, hp, guard, spells) {
  return { name, role, portrait, hp, guard, spells };
}
export const roster = {
  rhea: {
    name: "Rhea",
    role: "Rogue of the Briar",
    portrait: "rhea",
    hp: 34,
    guard: 0.85,
    spells: ["sting", "feint", "ambush", "veil"],
  },
  orin: {
    name: "Orin",
    role: "Keeper of the Dead",
    portrait: "orin",
    hp: 36,
    guard: 0.8,
    spells: ["raise", "tithe", "drain", "ossuary"],
  },
  cael: {
    name: "Cael",
    role: "Sorcerer of the Meridian",
    portrait: "cael",
    hp: 32,
    guard: 0.6,
    spells: ["bolt", "flux", "squall", "cinder"],
  },
  witch: enemy("Plague Witch", "Poison and life drain", "witch", 38, 0.85, [
    "venom",
    "siphon",
    "ruin",
    "blight",
  ]),
  revenant: enemy(
    "Iron Revenant",
    "Armour and retaliation",
    "revenant",
    44,
    1.1,
    ["iron_spikes", "crush", "bulwark", "ruin"],
  ),
  demon: enemy("Ember Demon", "Burns and explosive skulls", "demon", 46, 0.5, [
    "fire",
    "kindle",
    "eruption",
    "ruin",
  ]),
  frost: enemy(
    "Frost Sorcerer",
    "Mana denial and row clears",
    "frost",
    48,
    0.75,
    ["freeze", "blizzard", "siphon", "ruin"],
  ),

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
  sting: ability(
    "Sting",
    "✧",
    { G: 5 },
    "Poison the foe for 2 damage after each of their next 3 actions.",
    [{ status: "poison", duration: 3 }],
  ),
  feint: ability(
    "Feint",
    "✦",
    { B: 6 },
    "Deal 2 damage and keep your turn.",
    [{ hit: 2 }],
    "none",
    true,
  ),
  ambush: ability(
    "Ambush",
    "✥",
    { R: 6 },
    "Deal 4 damage. A critical hit deals 9 if the foe is poisoned.",
    [{ hit: 4, poisoned: 9 }],
  ),
  veil: ability(
    "Veil",
    "◇",
    { Y: 5 },
    "Gain 3 shield and cleanse all debuffs.",
    [{ cleanse: true }, { shield: 3 }],
  ),
  antidote: ability(
    "Remedy",
    "✚",
    { G: 4, Y: 3 },
    "Heal 5 HP and cleanse all debuffs.",
    [{ heal: 5 }, { cleanse: true }],
  ),
  cripple: ability(
    "Sap",
    "❆",
    { B: 5, G: 3 },
    "Deal 5 damage and drain up to 2 mana of each colour.",
    [{ hit: 5 }, { freeze: true }],
  ),
  dispatch: ability(
    "Expose",
    "✥",
    { Y: 6, R: 3 },
    "Deal 7 damage, or 12 if the foe has half HP or less.",
    [{ hit: 7, execute: 12 }],
  ),
  flurry: ability(
    "Flurry",
    "✦",
    { R: 7, B: 6 },
    "Deal 7 damage, or 11 against poison. Keep your turn.",
    [{ hit: 7, poisoned: 11 }],
    "none",
    true,
  ),
  raise: ability(
    "Raise",
    "✧",
    { G: 6, Y: 3 },
    "Turn one coloured mana gem into a skull. Any matches resolve immediately.",
    [{ raise: true }],
    "gem",
  ),
  tithe: ability(
    "Tithe",
    "✥",
    { R: 6 },
    "Spend 3 HP to deal 8 damage. Requires at least 4 HP.",
    [{ sacrifice: 3 }, { hit: 8 }],
  ),
  drain: ability(
    "Drain",
    "◑",
    { B: 6, G: 3 },
    "Deal 4 damage and heal by HP drained.",
    [{ hit: 4, drain: true }],
  ),
  ossuary: ability("Bone Ward", "◇", { Y: 6 }, "Gain 4 shield.", [
    { shield: 4 },
  ]),
  pyre: ability(
    "Pyre",
    "♨",
    { G: 6, R: 3 },
    "Turn a skull into an Ember Skull and keep your turn.",
    [{ ignite: true }],
    "skull",
    true,
  ),
  pact: ability(
    "Pact",
    "☾",
    { Y: 6 },
    "Spend 2 HP for 4 red and 4 blue mana. Keep your turn.",
    [{ sacrifice: 2 }, { mana: { R: 4, B: 4 } }],
    "none",
    true,
  ),
  hunger: ability(
    "Hunger",
    "◑",
    { B: 7, G: 4 },
    "Deal 7 damage and heal by HP drained.",
    [{ hit: 7, drain: true }],
  ),
  requiem: ability(
    "Requiem",
    "☄",
    { Y: 6, R: 6 },
    "Cleanse all debuffs and clear a row for resources and skull damage.",
    [{ cleanse: true }, { row: true }],
    "row",
  ),
  bolt: ability(
    "Bolt",
    "ϟ",
    { B: 5 },
    "Deal 4 damage, or 7 if the enemy is burning.",
    [{ hit: 4, burning: 7 }],
  ),
  flux: ability(
    "Flux",
    "✧",
    { G: 3 },
    "Convert 3 green mana to 3 red and keep your turn.",
    [{ mana: { R: 3 } }],
    "none",
    true,
  ),
  squall: ability(
    "Squall",
    "❆",
    { Y: 6, B: 3 },
    "Clear a row for resources and skull damage.",
    [{ row: true }],
    "row",
  ),
  cinder: ability(
    "Cinder",
    "♨",
    { R: 6 },
    "Burn for 3 damage per turn for 2 turns.",
    [{ status: "burn", duration: 2 }],
  ),
  leech: ability(
    "Siphon",
    "◑",
    { G: 6 },
    "Deal 4 damage and heal by HP drained.",
    [{ hit: 4, drain: true }],
  ),
  comet: ability(
    "Comet",
    "☄",
    { R: 6, B: 4 },
    "Deal 10 damage, or 14 against a burning foe.",
    [{ hit: 10, burning: 14 }],
  ),
  ice: ability(
    "Ice Veil",
    "◇",
    { B: 4, Y: 3 },
    "Cleanse all debuffs and restore 5 shield.",
    [{ cleanse: true }, { shield: 5 }],
  ),
  lance: ability("Sun Lance", "☼", { Y: 6, R: 3 }, "Deal 9 damage.", [
    { hit: 9 },
  ]),
  benediction: ability(
    "Benediction",
    "✧",
    { G: 6, B: 3 },
    "Heal 5 HP and restore 5 shield.",
    [{ heal: 5 }, { shield: 5 }],
  ),
  radiance: ability(
    "Radiance",
    "✴",
    { Y: 6, G: 3 },
    "Cleanse all debuffs and deal 7 damage.",
    [{ cleanse: true }, { hit: 7 }],
  ),
  tempest: ability(
    "Tempest",
    "ϟ",
    { B: 9, R: 6 },
    "Deal 12 damage and keep your turn.",
    [{ hit: 12 }],
    "none",
    true,
  ),
  ash: ability("Ashfall", "♨", { R: 6 }, "Deal 6 damage.", [{ hit: 6 }]),
  venom: ability(
    "Venom",
    "♧",
    { G: 3 },
    "Poison for 2 damage per turn for 3 turns.",
    [{ status: "poison", duration: 3 }],
  ),
  blight: ability("Blight", "♠", { Y: 6 }, "Deal 5 damage.", [{ hit: 5 }]),
  iron_spikes: ability(
    "Iron Spikes",
    "♜",
    { B: 6 },
    "Gain 2 shield and reflect 2 damage per skull attack until your next turn. Both guards lock for two actions.",
    [{ shield: 2 }, { thorns: true }],
  ),
  bulwark: ability(
    "Bulwark",
    "◇",
    { B: 6, G: 6 },
    "Gain 4 shield. Both guards lock for two actions.",
    [{ shield: 4 }],
  ),
  spikes: ability(
    "Iron Spikes",
    "♜",
    { B: 3 },
    "Restore 4 shield and reflect 2 damage per skull attack until your next turn.",
    [{ shield: 4 }, { thorns: true }],
  ),
  crush: ability("Crush", "✥", { Y: 6 }, "Deal 6 damage.", [{ hit: 6 }]),
  fire: ability(
    "Hellfire",
    "♨",
    { R: 5 },
    "Burn for 3 damage per turn for 2 turns.",
    [{ status: "burn", duration: 2 }],
  ),
  eruption: ability("Eruption", "☄", { Y: 6, B: 3 }, "Deal 9 damage.", [
    { hit: 9 },
  ]),
  freeze: ability(
    "Frostbite",
    "❄",
    { B: 3 },
    "Deal 3 damage and drain up to 2 mana of each colour.",
    [{ hit: 3 }, { freeze: true }],
  ),
  blizzard: ability(
    "Blizzard",
    "❆",
    { Y: 6 },
    "Clear a row for resources and skull damage.",
    [{ row: true }],
    "row",
  ),

  smite: ability("Smite", "☀", { Y: 6 }, "Deal 5 damage.", [{ hit: 5 }]),
  aegis: ability("Aegis", "◇", { B: 3, G: 3 }, "Refresh your shield to 5.", [
    { shield: 5 },
  ]),
  lay_hands: ability(
    "Lay on Hands",
    "✚",
    { G: 6, Y: 3 },
    "Heal 6 HP and cleanse all debuffs.",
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

export function equip(state, ids = ["mara", "warden"]) {
  return {
    ...state,
    version: 4,
    rules: { ...state.rules, catalog },
    pending: null,
    fighters: state.fighters.map((f, i) => ({
      ...f,
      id: ids[i],
      statuses: {},
    })),
  };
}
export function targets(board, id) {
  switch (spells[id].target) {
    case "row":
      return [0, 1, 2, 3, 4, 5, 6, 7];
    case "gem":
      return board.flatMap((t, i) => ("RBGY".includes(t) ? [i] : []));
    case "skull":
      return board.flatMap((t, i) => (t === "S" ? [i] : []));
    default:
      return [null];
  }
}
export function blocked(s, id, side = s.actor) {
  const f = s.fighters[side],
    foe = s.fighters[1 - side];
  if (s.version < 3 || !known(f).includes(id)) return "Not equipped";
  const { cost, effects } = spells[id];
  if (s.phase !== "ready") return "Duel not ready";
  if (f.guardWait !== undefined && effects.some((e) => e.shield)) {
    if (f.guardWait)
      return (
        "Guard cooldown · " +
        f.guardWait +
        " action" +
        (f.guardWait === 1 ? "" : "s") +
        " left"
      );
    if (shield(f)) return "Armour still active";
  }
  if (Object.entries(cost).some(([t, n]) => f[t] < n)) return "Need more mana";
  if (effects.some((e) => e.sacrifice >= f.hp)) return "Not enough HP";
  if (effects.some((e) => e.status && count(foe, e.status)))
    return "Already afflicted";
  const healing = effects.some((e) => e.heal),
    full = f.hp === f.max && !hasDebuff(f);
  if (
    effects.some((e) => e.shield <= shield(f)) &&
    !(effects.some((e) => e.cleanse) && hasDebuff(f)) &&
    (!healing || f.hp === f.max)
  )
    return "Shield full";
  if (healing && full && !effects.some((e) => e.shield)) return "Health full";
  if (effects.some((e) => e.curse) && curse(foe)) return "Already cursed";
  if (!targets(s.board, id).length)
    return spells[id].target === "gem" ? "No mana gem" : "No ordinary skull";
  return side !== s.actor ? "Waiting for turn" : "";
}
export function power(effect, foe) {
  if (effect.poisoned && count(foe, "poison")) return effect.poisoned;
  if (effect.burning && count(foe, "burn")) return effect.burning;
  return effect.execute && foe.hp * 2 <= foe.max ? effect.execute : effect.hit;
}
export const potency = (f) =>
  Math.floor((f.stats?.sorcery ?? 0) / (f.id === "cael" ? 3 : 4));
export function applyEffects(s, { spell, target }, events) {
  const caster = s.fighters[s.actor],
    foe = s.fighters[1 - s.actor];
  s.extra = spells[spell].retain;
  for (const e of spells[spell].effects) {
    if (e.raise) s.board[target] = "S";
    if (e.sacrifice) caster.hp -= e.sacrifice;
    if (e.hit) {
      const lost = hurt(foe, power(e, foe) + potency(caster), events);
      if (e.drain) caster.hp = Math.min(caster.max, caster.hp + lost);
      if (!foe.hp) break;
    }
    if (e.mana)
      for (const [color, n] of Object.entries(e.mana)) caster[color] += n;
    if (e.heal)
      caster.hp = Math.min(caster.max, caster.hp + e.heal + potency(caster));
    if (e.cleanse) removeKind(caster, "debuff");
    if (e.shield) {
      grant(caster, "aegis", e.shield);
      // The casting action itself also reaches the end-of-action boundary.
      if (caster.guardWait !== undefined) caster.guardWait = 3;
    }
    if (e.thorns) grant(caster, "thorns", 1);
    if (e.status) grant(foe, e.status, e.duration);
    if (e.freeze) for (const t of "RBGY") foe[t] = Math.max(0, foe[t] - 2);
    if (e.curse) grant(foe, "grave_toll");
    if (e.ignite) s.board[target] = "E";
    if (e.row) return Array.from({ length: 8 }, (_, i) => target * 8 + i);
  }
  return null;
}
