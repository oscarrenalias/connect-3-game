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
function relic(name, effect, lore, color, path, foe) {
  return { name, effect, lore, color, path, foe };
}
export const relics = {
  seal: relic(
    "Seal of the Sentinel",
    "Start with 5 shield.",
    "Once set into the gate of the Hall.",
    "#86dfff",
    "M5 6L16 2L27 6V16Q27 23 16 30Q5 23 5 16ZM16 6V25L23 16V9Z",
  ),
  dawn: relic(
    "Bastion of Dawn",
    "+1 shield every second personal turn, up to 5.",
    "Its bells sound at first light.",
    "#ffce65",
    "M4 28V5H9V10H14V5H18V10H23V5H28V28H20V22A4 4 0 0 0 12 22V28Z",
    "revenant",
  ),
  inferno: relic(
    "Heart of the Inferno",
    "Double red mana gained from the board.",
    "A spark that survived the pyre.",
    "#ff6348",
    "M16 30C-5 24 11 8 10 8L13 16Q20 9 15 1C34 15 27 28 16 30ZM16 27Q22 26 18 17L12 24Z",
    "demon",
  ),
  deep: relic(
    "Tear of the Deep",
    "Double blue mana gained from the board.",
    "The sea remembers its first winter.",
    "#50bbff",
    "M16 1Q36 27 16 30Q-4 27 16 1ZM11 16Q6 26 16 26Z",
    "frost",
  ),
  blood: relic(
    "Bloodstone",
    "Heal 2 HP per skull line.",
    "Warm as a living heart.",
    "#ff5977",
    "M2 12L9 4H23L30 12L16 30ZM7 12H25L16 7ZM11 15L16 24L21 15Z",
  ),
  crown: relic(
    "Crown of the Fallen",
    "+3 damage per line of 4 or more skulls.",
    "The last king left no heir.",
    "#ffd48c",
    "M2 7L10 15L16 3L22 15L30 7L26 23H6ZM6 25H26V28H6Z",
    "warden",
  ),
  ember: relic(
    "Ember of Renewal",
    "Heal 3 HP on earning an extra turn.",
    "The dawn returns even here.",
    "#ffab56",
    "M16 1L19 12L30 6L22 17L30 25L19 21L16 31L13 21L2 25L10 17L2 6L13 12Z",
  ),
  time: relic(
    "Shattered Hourglass",
    "Start with 3 mana of each colour.",
    "A single moment, stolen twice.",
    "#d3a9ff",
    "M6 3H26V8L19 16L26 24V29H6V24L13 16L6 8ZM10 7L16 14L22 7ZM16 20L11 26H21Z",
  ),
  saint: relic(
    "Saint’s Remains",
    "Survive lethal damage once per duel at 1 HP.",
    "Even death could not break her oath.",
    "#b4ffce",
    "M13 3H19V10H27V16H19V29H13V16H5V10H13Z",
  ),
  ash: relic(
    "Grimoire of Ash",
    "Grants Ashfall as a fifth spell.",
    "Written in soot on vellum.",
    "#cd8dff",
    "M2 5L15 9V29L2 25ZM30 5L17 9V29L30 25ZM20 13L27 10V13L20 16ZM20 19L27 16V19L20 22Z",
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
  const id = t === "R" ? "inferno" : t === "B" ? "deep" : null;
  const total = amount + lines * Math.floor((f.stats?.[t] ?? 0) / 4);
  if (id && has(f, id)) {
    trigger(f, id);
    return total * 2;
  }
  return total;
}
export function strike(f, groups, board) {
  let extra = 0;
  for (const g of groups) {
    if (!"SE".includes(board[g[0]])) continue;
    extra += Math.floor(f.stats.might / 4);
    heal(f, "blood", 2);
    if (g.length >= 4 && has(f, "crown")) {
      trigger(f, "crown");
      extra += 3;
    }
  }
  return extra;
}
