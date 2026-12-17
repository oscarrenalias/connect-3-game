import { grant, hurt, shield } from "./status.js";

export const heirlooms = {
  ruby: ["Pyre Ring", "+1 red mana per red line, doubled with Tide Ring."],
  azure: ["Tide Ring", "+1 blue mana per blue line, doubled with Pyre Ring."],
  ivy: ["Ivy Ring", "+1 green mana per green line, doubled with Halo Ring."],
  halo: ["Halo Ring", "+1 yellow mana per yellow line, doubled with Ivy Ring."],
  moon: ["Moon Pendant", "Begin with 2 blue mana, or 4 with Bastion of Dawn."],
  plume: [
    "Phoenix Plume",
    "Heal 2 HP on an extra turn, or 4 with Ember of Renewal.",
  ],
  vial: [
    "Distilled Venom",
    "+2 damage per skull line against poisoned enemies.",
  ],
  horn: [
    "Harvest Horn",
    "Recover 4 extra HP after victory, or 8 with Pilgrim’s Chalice.",
  ],
  anvil: ["Ashen Anvil", "+1 damage per skull line while shielded."],
  beacon: ["Soul Lantern", "+2 damage per skull line against burning enemies."],
  quill: ["Gilded Quill", "Gain 5 XP per victory, or 10 with Scholar’s Tome."],
  hide: ["Wyrmscale", "Begin with at least 3 shield, or 5 with Ashen Anvil."],
  rose: ["Briar Rose", "Heal 1 HP per skull line, or 2 with Bloodstone."],
  dial: ["Solar Dial", "Begin with 2 yellow mana, or 4 with Winged Dawn."],
  die: ["Knucklebone", "Gain 6 gold per victory plus 12 more for elites."],
  regalia: [
    "High Crown",
    "Begin with 1 green mana for every five relics owned.",
  ],
};

export const signatures = {
  15: ["Toll", 3, "Lose 2 of each mana and take 3 damage."],
  16: ["Briars", 3, "Take 3 damage. The Queen gains 1 shield."],
  17: ["Caldera", 3, "Take 6 damage and burn for one action."],
  18: [
    "Hatch",
    3,
    "Clear green nests. Each bursts for 2 damage. Three or more also poison you for one action.",
  ],
  19: [
    "Rime",
    3,
    "Take 4 damage. Ice locks swaps. Clear ice in matches or beside them.",
  ],
};
export const traits = {
  Vampiric: "Skull damage heals up to 2 HP per wave.",
  Regenerating: "Heals 1 HP after each action.",
  Explosive: "Deals 3 damage on its first action at half health or below.",
};
export function awaken(r, e) {
  const sig = signatures[r.foe];
  if (sig) {
    e.rite = r.foe;
    e.clock = sig[1];
    if (r.foe >= 18) e.marks = [];
  }
  if (!r.living) return;
  const elite = r.node.type === "Elite";
  const extra = r.cycle - 1;
  if (
    elite ||
    (extra >= 1 &&
      r.node.type === "Combat" &&
      (r.node.row + extra) % 4 === 0) ||
    (extra >= 2 && r.node.type === "Boss")
  ) {
    e.trait = Object.keys(traits)[(r.seed + r.node.row + extra) % 3];
  }
  if (extra >= 2 && elite) grant(e, "aegis", Math.min(5, extra));
}
export function spread(s) {
  const e = s.fighters[1];
  if (!e.marks) return;
  const next = new Set(e.marks),
    limit = Math.min(12, next.size + (e.rite === 18 ? 4 : 5));
  for (let k = 0; k < 64 && next.size < limit; k++)
    next.add(((s.seed + s.turn * 11 + k * 23) >>> 0) % 64);
  e.marks = [...next];
}
export function clearHazards(e, removed) {
  if (!e.marks) return;
  e.marks = e.marks.filter(
    (i) =>
      !removed.has(i) &&
      (e.rite === 18 ||
        ![i - 8, i + 8, i % 8 ? i - 1 : i, i % 8 < 7 ? i + 1 : i].some((j) =>
          removed.has(j),
        )),
  );
}
export function enemyAction(s, events) {
  const [p, e] = s.fighters;
  if (e.trait === "Regenerating") e.hp = Math.min(e.max, e.hp + 1);
  if (e.trait === "Explosive" && !e.spent && e.hp * 2 <= e.max) {
    e.spent = true;
    events.push({ type: "burst", damage: 3, lost: hurt(p, 3, events) });
    if (!p.hp) return;
  }
  // Traits resolve on every move. Only a handoff advances the signature.
  if (s.extra || !e.clock || --e.clock) return;
  const [name, period] = signatures[e.rite];
  e.clock = period;
  const damage = { 15: 3, 16: 3, 17: 6, 18: (e.marks?.length ?? 0) * 2, 19: 4 }[
    e.rite
  ];
  if (e.rite === 15) for (const t of "RBGY") p[t] = Math.max(0, p[t] - 2);
  if (e.rite === 16) grant(e, "aegis", Math.max(1, shield(e)));
  if (e.rite === 17) grant(p, "burn", Math.max(1, p.statuses.burn ?? 0));
  if (e.rite === 18) {
    if (e.marks.length >= 3) grant(p, "poison", 1);
    e.marks = [];
  }
  spread(s);
  events.push({
    type: "rite",
    id: e.rite,
    name,
    damage,
    lost: hurt(p, damage, events),
    marks: e.marks,
  });
}
