import { heroClass } from "./classes.js";
import { equip, roster } from "./abilities.js";
import { start, decide, act, settle } from "./engine.js";
import {
  emptyStats,
  validStats,
  unique,
  unlocks,
  relics,
  has,
  trigger,
} from "./relics.js";
import { grant } from "./status.js";
export const encounters = ["warden", "witch", "revenant", "demon", "frost"];
export const cap = 20;
export const cost = (level) => 30 + 10 * (level - 1);
export const hp = (h) =>
  heroClass(h).base + 2 * (h.level - 1 + h.stats.vitality);
export const points = (h) =>
  3 * (h.level - 1) - Object.values(h.stats).reduce((a, b) => a + b, 0);
export function newHero(name, classId = "mara") {
  const hero = {
    ...(classId !== "mara" ? { classId } : {}),
    name: name.trim(),
    level: 1,
    xp: 0,
    gold: 0,
    wins: 0,
    stats: emptyStats(),
    collection: [],
    relics: [],
    book: [...roster[classId].spells],
  };
  validate(hero);
  return hero;
}
export function validate(h) {
  const nat = (n) => Number.isSafeInteger(n) && n >= 0 && n <= 1e9;
  if (
    typeof h.name !== "string" ||
    !/^\p{L}[\p{L}\p{M} ’'-]{0,15}$/u.test(h.name) ||
    !nat(h.level) ||
    h.level < 1 ||
    h.level > cap ||
    !nat(h.xp) ||
    h.xp >= (h.level === cap ? 1 : cost(h.level)) ||
    !nat(h.gold) ||
    !nat(h.wins) ||
    !validStats(h.stats) ||
    points(h) < 0 ||
    !unique(h.collection, Object.keys(relics), h.wins) ||
    !unique(h.relics, h.collection, 2) ||
    !unique(
      h.book,
      Object.entries(heroClass(h).unlocks)
        .filter(([, level]) => level <= h.level)
        .map(([id]) => id),
      4,
    ) ||
    h.book.length !== 4
  )
    throw Error("Invalid character");
}
export function opponent(h, id) {
  const i = encounters.indexOf(id);
  if (i < 0) throw Error("Unknown opponent");
  const level = h.level + Math.floor(i / 2);
  return {
    level,
    hp: (id === "warden" ? 32 : roster[id].hp) + 2 * (level - 1),
    xp: 30 + i * 5 + 2 * (h.level - 1),
    gold: 10 + 5 * i,
    difficulty: ["Normal", "Normal", "Hard", "Hard", "Severe"][i],
  };
}
export function encounter(h, id, seed, active = h.relics) {
  validate(h);
  const enemy = opponent(h, id);
  const s = equip(start(seed, hp(h), undefined, enemy.hp), [
    h.classId ?? "mara",
    id,
  ]);
  s.version = 5;
  s.longest = 0;
  const [f, e] = s.fighters;
  for (const x of s.fighters)
    Object.assign(x, {
      stats: emptyStats(),
      personal: x === f ? 1 : 0,
      procs: {},
      received: 0,
      relics: [],
    });
  f.stats = { ...h.stats };
  f.relics = active.slice();
  f.loadout = h.book.slice();
  if (has(f, "ash")) f.loadout.push("ash");
  if (has(f, "seal")) {
    grant(f, "aegis", 5);
    trigger(f, "seal");
  }
  if (has(f, "time")) {
    for (const t of "RBGY") f[t] = 3;
    trigger(f, "time");
  }
  if (has(f, "prism")) for (const t of "RBGY") f[t] += 2;
  if (has(f, "lamp")) f.R += 3;
  if (has(f, "moon")) f.B += has(f, "dawn") ? 4 : 2;
  if (has(f, "dial")) f.Y += has(f, "sun") ? 4 : 2;
  if (has(f, "regalia")) f.G += Math.floor(active.length / 5);
  if (has(f, "hide") && !has(f, "seal"))
    grant(f, "aegis", has(f, "anvil") ? 5 : 3);
  e.stats.sorcery = 4 * Math.floor((enemy.level - 1) / 5);
  e.stats.might = 4 * Math.floor((enemy.level - 1) / 7);
  const color = { witch: "G", revenant: "B", demon: "R", frost: "B" }[id];
  if (color) e[color] = 3;
  if (id === "revenant") e.guardWait = 0;
  return s;
}
export function rewards(hero, s) {
  if (s.phase !== "over" || s.version !== 5)
    throw Error("Encounter unfinished");
  const h = structuredClone(hero),
    [f, e] = s.fighters,
    won = s.winner === 0,
    bonus = opponent(h, e.id);
  const xp = f.P + (won ? bonus.xp : 0),
    gold = f.C + (won ? bonus.gold : 0);
  h.xp += xp;
  h.gold += gold;
  while (h.level < cap && h.xp >= cost(h.level)) {
    h.xp -= cost(h.level);
    h.level++;
  }
  if (h.level === cap) h.xp = 0;
  let drop;
  if (won) {
    h.wins++;
    const pool = Object.keys(relics).filter(
      (k) =>
        !h.collection.includes(k) && (!relics[k].foe || relics[k].foe === e.id),
    );
    drop = pool[Math.floor((s.rng / 4294967296) * pool.length)];
    if (drop) h.collection.push(drop);
  }
  const learned = Object.keys(unlocks).filter(
    (k) => unlocks[k] > hero.level && unlocks[k] <= h.level,
  );
  return { hero: h, xp, gold, learned, drop, won };
}
// Store only player choices and the initial seed. Rebuild AI turns with the same rules.
export function readSave(raw) {
  const data = JSON.parse(raw);
  if (data.version !== 1 || "path" in data || "cycle" in data)
    throw Error("Unknown save format");
  const { hero, battle } = data;
  if (hero?.classId !== undefined)
    throw Error("Gauntlet characters cannot be imported into the Hall");
  validate(hero);
  let state = null;
  if (battle !== null) {
    state = encounter(hero, battle.id, battle.seed);
    if (!Array.isArray(battle.actions) || battle.actions.length > 4096)
      throw Error("Invalid history");
    // Reconstruct moves from older saves under their original guard rules.
    // Persist the transition index on the next save, so later loads replay identically.
    if (battle.id === "revenant") {
      if (battle.guardFrom === undefined)
        battle.guardFrom = battle.actions.length;
      if (
        !Number.isInteger(battle.guardFrom) ||
        battle.guardFrom < 0 ||
        battle.guardFrom > battle.actions.length
      )
        throw Error("Invalid guard rules");
      if (battle.guardFrom) delete state.fighters[1].guardWait;
    }
    for (const [i, action] of battle.actions.entries()) {
      if (state.phase !== "ready" || state.actor !== action.actor)
        throw Error("Invalid turn");
      const move = act(state, state.actor ? decide(state) : action);
      if (!move) throw Error("Invalid action");
      state = settle(move.state).state;
      if (battle.id === "revenant" && i + 1 === battle.guardFrom)
        state.fighters[1].guardWait = 0;
    }
    if (state.phase !== "ready") throw Error("Completed encounter");
  }
  return { data, state };
}
