import { heroes, modes, heroClass } from "./classes.js";
import { restore } from "./engine.js";
import { hp, points, validate } from "./progression.js";
import { unique } from "./relics.js";
import { choices, configure, enter, invest, items, newRun } from "./run.js";
import { generateMap } from "./gauntlet.js";

export const liveKey = "gauntlet.v1",
  practiceKey = "practice.gauntlet.v1",
  startKey = practiceKey + ".start";
const ids = Object.keys(items);
function check(ok) {
  if (!ok) throw Error("Invalid Gauntlet checkpoint");
}
const nat = (x, max = 1e9) => Number.isSafeInteger(x) && x >= 0 && x <= max;
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

function checkBattle(r, expected) {
  const fighting = r.phase === "fight";
  const s = structuredClone(fighting ? r.battle : r.finalBoard);
  if (!fighting && !s) return;
  check(
    s.version === 5 &&
      s.phase === (fighting ? "ready" : "over") &&
      (fighting || s.winner === (r.phase === "win" ? 0 : 1)),
  );
  const [p, e] = s.fighters;
  const [player, foe] = expected.battle.fighters;
  check(
    p.id === player.id &&
      e.id === foe.id &&
      same(e.loadout, foe.loadout) &&
      p.eclipse === undefined,
  );
  check(
    r.foe === 8 ? nat(e.eclipse, 3) && e.eclipse > 0 : e.eclipse === undefined,
  );
  for (const field of ["rite", "trait", "clock", "marks", "spent"])
    check(p[field] === undefined);
  check(e.rite === foe.rite && e.trait === foe.trait);
  check(foe.clock ? nat(e.clock, 3) && e.clock > 0 : e.clock === undefined);
  check(
    e.spent === undefined || (foe.trait === "Explosive" && e.spent === true),
  );
  check(
    foe.marks
      ? Array.isArray(e.marks) &&
          e.marks.length <= (e.rite === 18 ? 4 : 12) &&
          new Set(e.marks).size === e.marks.length &&
          e.marks.every((i) => nat(i, 63))
      : e.marks === undefined,
  );
  check(p.procs && typeof p.procs === "object" && !Array.isArray(p.procs));
  check(
    unique(p.relics, r.hero.relics, ids.length) &&
      Object.entries(p.procs).every(([k, n]) => p.relics.includes(k) && nat(n)),
  );
  if (fighting)
    check(
      same(p.relics, player.relics) &&
        same(p.loadout, player.loadout) &&
        p.max === player.max &&
        e.max === foe.max,
    );
  // Validate Gauntlet-only fields above, then apply the duel validator to a copy.
  check(nat(e.stats.sorcery, 60000) && Object.hasOwn(e.stats, "sorcery"));
  e.stats.sorcery = 0;
  delete e.loadout;
  p.relics = p.relics.filter((k) => k === "ash");
  p.procs = {};
  restore(s);
}
export function readWorld(raw) {
  const r = JSON.parse(raw),
    h = r.hero;
  check(
    r.version === 1 &&
      nat(r.seed, 0xffffffff) &&
      nat(r.cycle, 14280) &&
      r.cycle > 0 &&
      nat(r.attempt),
  );
  check(
    Object.keys(heroes).includes(h.classId ?? "mara") &&
      Object.keys(modes).includes(r.difficulty ?? "standard"),
  );
  validate({ ...h, relics: [], collection: [] });
  check(
    unique(h.collection, ids, ids.length) &&
      unique(h.relics, h.collection, h.collection.length) &&
      h.relics.length === h.collection.length,
  );
  check(
    nat(r.hp, hp(h)) && r.hp > 0 && Array.isArray(r.path) && r.path.length < 17,
  );
  if (r.unseen !== undefined) {
    const allowed = Object.entries(heroClass(h).unlocks)
      .filter(([, n]) => n > 1 && n <= h.level)
      .map(([k]) => k);
    if (h.relics.includes("ash")) allowed.push("ash");
    check(
      r.unseen &&
        unique(r.unseen.spells, allowed, allowed.length) &&
        unique(r.unseen.relics, h.relics, h.relics.length),
    );
  }
  check(r.living === undefined || r.living === true);
  check(
    r.deal === undefined ||
      (r.living &&
        r.phase === "Camp" &&
        typeof r.deal === "string" &&
        r.deal.length < 100),
  );
  const options = choices(r);
  check(options.length && !Array.isArray(r));
  if (r.defeat !== undefined)
    check(
      r.phase === "loss" &&
        typeof r.defeat === "string" &&
        r.defeat.length <= 120,
    );
  if (r.phase !== "fight") check(r.battle === undefined);
  if (!["win", "loss"].includes(r.phase)) check(r.finalBoard === undefined);
  if (r.phase === "map") return r;
  const expected = { ...r, phase: "map" };
  enter(expected, r.node.id);
  check(
    ["id", "row", "type", "region"].every(
      (k) => expected.node[k] === r.node[k],
    ),
  );
  if (expected.phase !== "fight") {
    check(expected.phase === r.phase);
    if (r.phase === "Merchant")
      check(
        Array.isArray(r.stock) &&
          r.stock.length <= 5 &&
          unique(
            r.stock.filter((k) => k !== null),
            ids.filter((k) => !h.relics.includes(k)),
            5,
          ),
      );
    return r;
  }
  check(
    ["fight", "win", "loss"].includes(r.phase) &&
      r.foe === expected.foe &&
      r.enemy === expected.enemy,
  );
  if (r.phase === "win") {
    const d = r.reward;
    check(
      [d.xp, d.gold, d.heal].every((v) => nat(v)) &&
        (!d.drop || h.relics.includes(d.drop)),
    );
    if (d.previous)
      check(
        nat(d.previous.level, h.level) &&
          d.previous.level > 0 &&
          nat(d.previous.xp),
      );
  }
  checkBattle(r, expected);
  return r;
}
export function destinations(seed) {
  const paths = new Map(),
    rows = generateMap(seed);
  for (const node of rows[0]) paths.set(node.id, []);
  for (const node of rows.flat()) {
    const path = paths.get(node.id);
    if (path)
      for (const next of node.next)
        if (!paths.has(next.id)) paths.set(next.id, [...path, node.id]);
  }
  return rows
    .flat()
    .filter((n) => paths.has(n.id))
    .map(({ id, type, region, row }) => ({
      id,
      type,
      region,
      row,
      path: paths.get(id),
    }));
}
export function buildWorld({
  seed,
  id,
  hero,
  mode,
  plus,
  level,
  gold,
  relics,
  manual,
}) {
  const r = newRun(seed);
  configure(r, hero, mode);
  r.path = destinations(seed).find((n) => n.id === id).path;
  r.cycle = 1 + plus;
  Object.assign(r.hero, { level, gold, relics, collection: [...relics] });
  r.hp = hp(r.hero);
  validate({ ...r.hero, relics: [], collection: [] });
  if (!manual) {
    while (points(r.hero) > 0)
      invest(r, r.hero.stats.vitality < 8 ? "vitality" : "might");
    enter(r, id);
  }
  return readWorld(JSON.stringify(r));
}
