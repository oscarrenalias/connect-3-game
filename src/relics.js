export const stats = {
  vitality: ["Vitality", "+2 maximum HP per point"],
  might: ["Might", "+1 damage per skull line every 4 points"],
  sorcery: ["Sorcery", "+1 direct spell damage or healing every 4 points"],
  ...Object.fromEntries(
    ["Fire", "Water", "Earth", "Air"].map((name, i) => [
      "RBGY"[i],
      [
        name + " mastery",
        "+1 " +
          ["red", "blue", "green", "yellow"][i] +
          " mana per line every 4 points",
      ],
    ]),
  ),
};
export const emptyStats = () =>
  Object.fromEntries(Object.keys(stats).map((k) => [k, 0]));
export const validStats = (a) =>
  a &&
  Object.keys(a).length === 7 &&
  Object.keys(stats).every(
    (k) => Number.isInteger(a[k]) && a[k] >= 0 && a[k] <= 57,
  );
export const unique = (list, options, max) =>
  Array.isArray(list) &&
  list.length <= max &&
  new Set(list).size === list.length &&
  list.every((k) => typeof k === "string" && options.includes(k));
export const unlocks = {
  smite: 1,
  aegis: 1,
  lay_hands: 1,
  judgment: 1,
  lance: 2,
  benediction: 4,
  radiance: 7,
  tempest: 10,
};
function relic(name, effect, lore, foe) {
  return { name, effect, lore, foe };
}
export const relics = {
  seal: relic(
    "Seal of the Sentinel",
    "Start with 5 shield.",
    "Once set into the gate of the Hall.",
  ),
  dawn: relic(
    "Bastion of Dawn",
    "+1 shield every second personal turn, up to 5.",
    "Its bells sound at first light.",
    "revenant",
  ),
  inferno: relic(
    "Heart of the Inferno",
    "Double red mana gained from the board.",
    "A spark that survived the pyre.",
    "demon",
  ),
  deep: relic(
    "Tear of the Deep",
    "Double blue mana gained from the board.",
    "The sea remembers its first winter.",
    "frost",
  ),
  blood: relic(
    "Bloodstone",
    "Heal 2 HP per skull line.",
    "Warm as a living heart.",
  ),
  crown: relic(
    "Crown of the Fallen",
    "+3 damage per line of 4 or more skulls.",
    "The last king left no heir.",
    "warden",
  ),
  ember: relic(
    "Ember of Renewal",
    "Heal 3 HP on earning an extra turn.",
    "The dawn returns even here.",
  ),
  time: relic(
    "Shattered Hourglass",
    "Start with 3 mana of each colour.",
    "A single moment, stolen twice.",
  ),
  saint: relic(
    "Saint’s Remains",
    "Survive lethal damage once per duel at 1 HP.",
    "Even death could not break her oath.",
  ),
  ash: relic(
    "Grimoire of Ash",
    "Grants Ashfall as a fifth spell.",
    "Written in soot on vellum.",
    "witch",
  ),
};
export function trigger(f, id) {
  f.procs = { ...f.procs, [id]: (f.procs[id] ?? 0) + 1 };
}
export const has = (f, id) => f.relics?.includes(id);
export function heal(f, id, n) {
  if (has(f, id) && f.hp < f.max) {
    f.hp = Math.min(f.max, f.hp + n);
    trigger(f, id);
  }
}
export function mana(f, t, amount, lines) {
  const id =
    t === "R"
      ? "inferno"
      : t === "B"
        ? "deep"
        : t === "G"
          ? "leaf"
          : t === "Y"
            ? "sun"
            : null;
  const ring = {
    R: ["ruby", "azure"],
    B: ["azure", "ruby"],
    G: ["ivy", "halo"],
    Y: ["halo", "ivy"],
  }[t];
  if (ring && lines && has(f, ring[0])) {
    trigger(f, ring[0]);
    amount += lines * (has(f, ring[1]) ? 2 : 1);
  }
  const total =
    amount +
    lines *
      (Math.floor((f.stats?.[t] ?? 0) / 4) +
        (f.id === "cael" && t === "B" ? 1 : 0));
  if (id && has(f, id)) {
    trigger(f, id);
    return total * 2;
  }
  return total;
}
export function strike(f, groups, board, foe) {
  let extra = 0;
  for (const g of groups) {
    if (!"SE".includes(board[g[0]])) continue;
    extra += Math.floor(f.stats.might / 4);
    if (f.id === "rhea" && foe.statuses.poison) extra += 2;
    if (f.id === "orin") f.hp = Math.min(f.max, f.hp + 1);
    heal(f, "blood", 2);
    heal(f, "rose", has(f, "blood") ? 2 : 1);
    if (has(f, "anvil") && f.statuses.aegis) extra++;
    if (has(f, "vial") && foe.statuses.poison) extra += 2;
    if (has(f, "beacon") && foe.statuses.burn) extra += 2;
    if (has(f, "skull")) extra++;
    if (g.length >= 4 && has(f, "crown")) {
      trigger(f, "crown");
      extra += 3;
    }
  }
  return extra;
}
