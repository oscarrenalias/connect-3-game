import { thaw } from "./engine.js";
import { awaken, spread, heirlooms } from "./living.js";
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
    Object.entries(heirlooms).map(([id, [name, effect]]) => [
      id,
      { name, effect },
    ]),
  ),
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
  ["Plague Doctor", "venom", "drain", "cripple"],
  ["Ice Widow", "freeze", "blizzard", "sting"],
  ["Ember Golem", "fire", "crush", "eruption"],
  ["Wildwood", "venom", "ossuary", "ruin"],
  ["Blind Oracle", "blight", "lance", "siphon"],
  ["Dusk Guard", "kindle", "drain", "crush"],
  ["Bell Keeper", "grave_toll", "crush", "ruin"],
  ["Briar Queen", "sting", "drain", "blight"],
  ["Cinder Lord", "fire", "eruption", "kindle", "crush"],
  ["Broodmother", "venom", "ambush", "siphon", "ruin"],
  ["Frost Sovereign", "freeze", "blizzard", "crush", "ruin"],
];
export const finale = (r) => (r.living ? [8, 18, 19][r.seed % 3] : 8);
export const seedOf = (r, salt = 0) => {
  let x = (r.seed + Math.imul(r.path.length + 1, 0x9e3779b9) + salt) >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d);
  return (x ^ (x >>> 15)) >>> 0;
};
export function newRun(seed, hero = newHero("Mara"), cycle = 1) {
  return {
    version: 1,
    living: true,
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
  const a = Object.keys(items)
    .filter((id) => r.living || !Object.hasOwn(heirlooms, id))
    .filter((id) => !r.hero.relics.includes(id));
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
// Keep notifications separate from the editable character and its draft.
export function discoveries(r) {
  if (r.unseen) return r.unseen;
  const reward = r.phase === "win" ? r.reward : null;
  const found = { spells: [], relics: [] };
  if (reward?.previous) recordSpells(found, r.hero, reward.previous.level);
  if (reward?.drop) recordRelic(found, reward.drop);
  return found;
}
function recordSpells(found, h, previous) {
  for (const [id, level] of Object.entries(heroClass(h).unlocks))
    if (level > previous && level <= h.level && !found.spells.includes(id))
      found.spells.push(id);
}
function recordRelic(found, id) {
  if (!found.relics.includes(id)) found.relics.push(id);
  if (id === "ash" && !found.spells.includes(id)) found.spells.push(id);
}
function acquire(r, id) {
  recordRelic((r.unseen ??= discoveries(r)), id);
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
  if (r.living && row >= 3)
    enemies.push(
      ...(region.includes("Blackwood")
        ? [12, 9]
        : region.includes("Cemetery")
          ? [9, 14]
          : region.includes("Pass")
            ? [10, 14]
            : region.includes("Abbey")
              ? [13, 12]
              : [11, 13]),
    );
  const foe =
    type === "Boss"
      ? finale(r)
      : type === "Elite"
        ? r.living
          ? [6, 7, 15, 16, 17][
              (r.seed + row + r.cycle + Number(id.split("-")[1])) % 5
            ]
          : row < 8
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
    (r.node.type === "Boss"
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
  awaken(r, e);
  spread(s);
  thaw(s);
  r.enemy = custom ? host[foe][0] : roster[id].name;
  r.battle = s;
  r.phase = "fight";
}
function advance(r) {
  r.path.push(r.node.id);
  r.attempt = 0;
  r.phase = "map";
  delete r.stock;
  delete r.deal;
}
export function proceed(r) {
  delete r.finalBoard;
  if (r.phase === "loss") return startFight(r);
  if (r.phase === "Camp")
    r.hp = Math.min(hp(r.hero), r.hp + Math.ceil(hp(r.hero) * 0.4));
  if (r.phase === "win") r.unseen ??= discoveries(r);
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
  const owns = (id) => h.relics.includes(id);
  const xp =
    (owns("quill") ? (owns("tome") ? 10 : 5) : 0) +
    Math.floor(
      (f.P + 30 + r.node.row) * (h.relics.includes("tome") ? 1.25 : 1),
    );
  const gold =
    (owns("die") ? (elite ? 18 : 6) : 0) +
    Math.floor(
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
      (owns("horn") ? (owns("cup") ? 8 : 4) : 0) +
      hp(h) -
      max +
      Math.ceil(
        (hp(h) *
          (modes[r.difficulty ?? "standard"].recovery +
            (h.relics.includes("cup") ? 10 : 0))) /
          100,
      ),
  );
  recordSpells((r.unseen ??= discoveries(r)), h, previous.level);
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

export function offer(r) {
  if (!r.living || r.phase !== "Camp" || r.deal) return null;
  const roll = seedOf(r, 631);
  const id = pool(r)[0];
  if (roll % 3 === 0 && id)
    return {
      name: "Blood Shrine",
      story: "The altar asks for a living offering.",
      choices: [
        ["Trade 8 HP for " + items[id].name, r.hp > 8],
        ["Take 15 gold", true],
      ],
      id,
    };
  if (roll % 3 === 1 && id)
    return {
      name: "Sealed Vault",
      story: "Only one lock will open.",
      choices: [
        ["Spend 35 gold for " + items[id].name, r.hero.gold >= 35],
        ["Take 22 gold", true],
      ],
      id,
    };
  return {
    name: "The Veiled Seer",
    story: "One hand holds a coin. The other hides your fate.",
    choices: [
      ["Wager 10 gold · 50% chance of receiving 50", r.hero.gold >= 10],
      ["Take 8 gold", true],
    ],
  };
}
export function bargain(r, i) {
  const o = offer(r);
  if (!o || ![0, 1].includes(i) || !o.choices[i][1]) return false;
  if (!i && o.id) {
    if (o.name === "Blood Shrine") r.hp -= 8;
    else r.hero.gold -= 35;
    acquire(r, o.id);
    r.deal = items[o.id].name + " activated";
  } else {
    const n = i
      ? o.id
        ? o.name === "Blood Shrine"
          ? 15
          : 22
        : 8
      : seedOf(r, 901) % 2
        ? 40
        : -10;
    r.hero.gold += n;
    r.deal = (n > 0 ? "+" : "") + n + " gold";
  }
  return true;
}
