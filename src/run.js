import { generateMap } from "./gauntlet.js";
import { newHero, encounter, hp, cost, cap, points } from "./progression.js";
import { heroes, heroClass, modes } from "./classes.js";
import { grant, shield } from "./status.js";
import { relics } from "./relics.js";
import { roster } from "./abilities.js";

export const treasures = {
  cup: ["Pilgrim’s Chalice", "Recover an extra 10% of max HP after combat."],
  scarab: ["Golden Scarab", "Earn 50% more gold."],
  tome: ["Scholar’s Tome", "Earn 25% more XP."],
  leaf: ["Verdant Seal", "Double green mana from matches."],
  sun: ["Winged Dawn", "Double yellow mana from matches."],
  scales: ["Merchant’s Scales", "Save 25% at merchants."],
  skull: ["Ruby Skull", "+1 damage per skull line."],
  prism: ["Twilight Prism", "Begin with 2 more mana of each colour."],
  lamp: ["Keeper’s Light", "Begin with 3 extra red mana."],
};
export const items = {
  ...relics,
  ...Object.fromEntries(
    Object.entries(treasures).map(([id, [name, effect]]) => [
      id,
      { name, effect },
    ]),
  ),
};
export const host = [
  ["Boneguard", "ruin"],
  ["Cultist", "blight", "ruin"],
  ["Cinder Imp", "fire"],
  ["Dire Wolf", "crush", "ruin"],
  ["Thorn Druid", "venom", "siphon", "blight"],
  ["Banshee", "freeze", "grave_toll", "ruin"],
  ["Death Knight", "crush", "kindle", "ruin", "fire"],
  ["Archlich", "grave_toll", "venom", "siphon", "ruin"],
  ["Hollow King", "grave_toll", "eruption", "kindle", "ruin"],
];
export const seedOf = (r, salt = 0) => {
  let x = (r.seed + Math.imul(r.path.length + 1, 0x9e3779b9) + salt) >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d);
  return (x ^ (x >>> 15)) >>> 0;
};
export function newRun(seed, hero = newHero("Mara"), cycle = 1) {
  return {
    version: 1,
    seed: seed >>> 0,
    hero,
    cycle,
    hp: hp(hero),
    path: [],
    phase: "map",
    attempt: 0,
  };
}
export function configure(r, id, mode) {
  if (
    r.phase !== "map" ||
    r.cycle !== 1 ||
    r.path.length ||
    r.hero.wins ||
    !Object.hasOwn(heroes, id) ||
    !Object.hasOwn(modes, mode)
  )
    throw Error("Invalid expedition setup");
  r.hero = newHero(roster[id].name, id);
  r.hp = hp(r.hero);
  r.difficulty = mode;
}
export function choices(r) {
  let options = generateMap(r.seed)[0];
  for (const id of r.path) options = options.find((n) => n.id === id).next;
  return options;
}
function pool(r) {
  const a = Object.keys(items).filter((id) => !r.hero.relics.includes(id));
  for (let i = a.length - 1; i > 0; i--) {
    const j = seedOf(r, i) % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export function price(r, i) {
  return Math.ceil(
    (20 + Math.max(0, r.path.length - 3) * 7 + i * 14) *
      (r.hero.relics.includes("scales") ? 0.75 : 1),
  );
}
function acquire(r, id) {
  r.hero.collection.push(id);
  r.hero.relics.push(id);
}
export function buy(r, i) {
  const id = r.stock?.[i],
    p = price(r, i);
  if (r.phase !== "Merchant" || !id || r.hero.gold < p) return false;
  r.hero.gold -= p;
  acquire(r, id);
  r.stock[i] = null;
  return true;
}
export function enter(r, id) {
  const n = choices(r).find((n) => n.id === id);
  if (!n || r.phase !== "map") throw Error("Unavailable destination");
  const { row, type, region } = n;
  r.node = { id, row, type, region };
  if (type === "Merchant") {
    r.phase = type;
    r.stock = pool(r).slice(0, 3 + (seedOf(r) % 3));
    return;
  }
  if (type === "Camp") {
    r.phase = type;
    return;
  }
  const enemies =
    row < 3
      ? [0, 1, 2]
      : region.includes("Blackwood")
        ? [3, 4, "witch"]
        : region.includes("Cemetery")
          ? [5, "revenant", "witch"]
          : region.includes("Pass")
            ? ["frost", 5, "revenant"]
            : region.includes("Abbey")
              ? ["warden", 4, "witch"]
              : ["demon", "revenant", "warden"];
  const foe =
    type === "Boss"
      ? 8
      : type === "Elite"
        ? row < 8
          ? 6
          : 7
        : enemies[seedOf(r, 100) % enemies.length];
  if (type === "Boss") r.hp = Math.max(r.hp, 30);
  r.foe = foe;
  startFight(r);
}
export function startFight(r) {
  delete r.defeat;
  const h = r.hero,
    foe = r.foe,
    custom = typeof foe === "number",
    id = custom ? "warden" : foe;
  const s = encounter(
    { ...h, relics: [], collection: [] },
    id,
    seedOf(r, 400 + r.attempt++),
    h.relics,
  );
  const [p, e] = s.fighters;
  p.hp = r.hp;
  if (r.difficulty === "gentle" && shield(p) < 3) grant(p, "aegis", 3);
  if (r.difficulty === "veteran") e.stats.sorcery += 4;
  const row = r.node.row,
    extra = r.cycle - 1;
  e.hp = e.max =
    (foe === 8
      ? 38
      : r.node.type === "Elite"
        ? 19 + row
        : row < 3
          ? 8 + row * 2
          : 12 + row) +
    extra * 7;
  e.stats.sorcery += extra * 4;
  if (custom) e.loadout = host[foe].slice(1);
  if (foe === 8) e.eclipse = 3;
  if (foe === 6) e.stats.might = 4;
  if (foe === 7) e.G = 6;
  r.enemy = custom ? host[foe][0] : roster[id].name;
  r.battle = s;
  r.phase = "fight";
}
function advance(r) {
  r.path.push(r.node.id);
  r.attempt = 0;
  r.phase = "map";
  delete r.stock;
}
export function proceed(r) {
  delete r.finalBoard;
  if (r.phase === "loss") return startFight(r);
  if (r.phase === "Camp")
    r.hp = Math.min(hp(r.hero), r.hp + Math.ceil(hp(r.hero) * 0.4));
  if (r.phase === "win" && r.node.type === "Boss")
    return Object.assign(r, newRun(seedOf(r, 811), r.hero, r.cycle + 1));
  if (["Merchant", "Camp", "win"].includes(r.phase)) advance(r);
}
export function checkpoint(r, s, cause = "") {
  if (r.phase !== "fight") throw Error("No battle");
  if (s.phase !== "over") {
    r.battle = s;
    return;
  }
  r.finalBoard = s;
  delete r.battle;
  if (s.winner !== 0) {
    if (cause) r.defeat = cause;
    r.phase = "loss";
    return;
  }
  const h = r.hero,
    f = s.fighters[0],
    max = hp(h),
    elite = r.node.type === "Elite";
  const xp = Math.floor(
    (f.P + 30 + r.node.row) * (h.relics.includes("tome") ? 1.25 : 1),
  );
  const gold = Math.floor(
    (f.C + 10 + r.node.row) * (h.relics.includes("scarab") ? 1.5 : 1),
  );
  const previous = { level: h.level, xp: h.xp };
  h.xp += xp;
  h.gold += gold;
  h.wins++;
  while (h.level < cap && h.xp >= cost(h.level)) {
    h.xp -= cost(h.level);
    h.level++;
  }
  if (h.level === cap) h.xp = 0;
  r.hp = Math.min(
    hp(h),
    f.hp +
      hp(h) -
      max +
      Math.ceil(
        (hp(h) *
          (modes[r.difficulty ?? "standard"].recovery +
            (h.relics.includes("cup") ? 10 : 0))) /
          100,
      ),
  );
  const drop = elite ? pool(r)[0] : null;
  if (drop) acquire(r, drop);
  r.reward = { previous, xp, gold, drop, heal: r.hp - f.hp };
  r.phase = "win";
}
export function invest(r, key) {
  if (r.phase !== "map" || !points(r.hero) || !Object.hasOwn(r.hero.stats, key))
    return;
  r.hero.stats[key]++;
  if (key === "vitality") r.hp += 2;
}
export function equipSpell(r, i, k) {
  if (
    r.phase === "map" &&
    heroClass(r.hero).unlocks[k] <= r.hero.level &&
    !r.hero.book.includes(k) &&
    r.hero.book[i]
  )
    r.hero.book[i] = k;
}
