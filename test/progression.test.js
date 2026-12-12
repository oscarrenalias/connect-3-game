import { test, expect } from "vitest";
import {
  encounter,
  newHero,
  encounters,
  readSave,
  rewards,
  points,
  opponent,
  hp,
} from "../src/progression.js";
import { act, decide, settle, restore, replay } from "../src/engine.js";
import { spells, roster } from "../src/abilities.js";
import { shield } from "../src/status.js";
import { relics } from "../src/relics.js";
function veteran(...items) {
  return {
    ...newHero("Aino"),
    wins: 10,
    collection: Object.keys(relics),
    relics: items,
    level: 12,
  };
}
function move(s, action) {
  const pending = act(restore(s), action).state;
  return restore(settle(restore(pending)).state);
}
test("every opponent uses its own spellbook, scales, replays and grants only eligible rewards", () => {
  for (const id of encounters) {
    const h = newHero("Aino"),
      seen = new Set();
    expect(opponent(veteran(), id).hp).toBeGreaterThan(opponent(h, id).hp);
    for (let seed = 0; seed < 30; seed++) {
      let s = encounter(h, id, seed);
      const log = { initial: s, actions: [] };
      while (s.phase === "ready") {
        const a = decide(s),
          actor = s.actor;
        if (actor && a.spell) seen.add(a.spell);
        if (s.turn > 500) throw Error("Stalled encounter");
        s = settle(act(s, a).state).state;
        log.actions.push({ ...a, actor, after: JSON.stringify(s) });
      }
      if (seed < 3) expect(replay(log)).toEqual(s);
      const r = rewards(h, s);
      if (r.won) {
        expect([id, undefined]).toContain(relics[r.drop].foe);
        expect(r.hero.collection).toEqual([r.drop]);
      } else expect(r.hero.collection).toEqual([]);
    }
    expect([...seen].sort()).toEqual([...roster[id].spells].sort());
  }
}, 15000);
test("skull line, critical survival, healing and personal extra turns", () => {
  const h = veteran("blood", "crown");
  h.stats.might = 4;
  const initial = encounter(h, "warden", 129);
  initial.fighters[0].hp = 12;
  const a = { a: 34, c: 42 };
  const s = move(initial, a);
  expect(s.fighters[1].received).toBe(8);
  expect(s.fighters[0].hp).toBe(14);
  const e = encounter(veteran("ember", "dawn"), "warden", 129);
  e.fighters[0].hp = 12;
  const f = move(e, a).fighters[0];
  expect([f.hp, f.personal, shield(f)]).toEqual([15, 2, 1]);
  const trial = encounter(veteran("saint", "seal"), "warden", 129);
  expect(shield(trial.fighters[0])).toBe(5);
  trial.actor = 1;
  Object.assign(trial.fighters[0], { hp: 1, statuses: { aegis: 1 } });
  const spared = move(trial, a);
  expect(spared.fighters[0].hp).toBe(1);
  expect(spared.fighters[0].procs.saint).toBe(1);
  spared.fighters[1].R = 6;
  expect(move(spared, { spell: "ruin", target: null }).winner).toBe(1);
});
test("all four masteries, mana relics and direct spell scaling", () => {
  const h = veteran("deep", "inferno");
  for (const [color, seed, a, c, n] of [
    ["R", 5, 43, 44, 8],
    ["B", 5, 28, 29, 8],
    ["G", 2, 27, 28, 4],
    ["Y", 2, 12, 13, 4],
  ]) {
    h.stats[color] = 4;
    expect(
      move(encounter(h, "warden", seed), { a, c }).fighters[0][color],
    ).toBe(n);
  }
  const v = veteran("time", "ash");
  v.stats.sorcery = 4;
  v.book = ["lance", "benediction", "radiance", "tempest"];
  for (const [spell, loss] of [
    ["ash", 7],
    ["lance", 10],
    ["benediction", 0],
    ["radiance", 8],
    ["tempest", 13],
  ]) {
    const s = encounter(v, "warden", 4);
    const [f] = s.fighters;
    expect(f.R + f.G + f.B + f.Y).toBe(12);
    Object.assign(f, spells[spell].cost, { hp: 10, statuses: { burn: 1 } });
    const end = move(s, { spell, target: null });
    expect(end.fighters[1].received).toBe(loss);
    if (spell === "benediction") expect(end.fighters[0].hp).toBe(16);
    if (spell === "radiance") expect(end.fighters[0].statuses).toEqual({});
  }
});
test("versioned saves reject impossible investments, duplicate slots, locked spells and corrupt history", () => {
  const h = newHero("Elena");
  const read = (edits, battle = null) =>
    readSave(JSON.stringify({ version: 1, hero: { ...h, ...edits }, battle }));
  expect(read({}).data.hero).toEqual(h);
  for (const edits of [
    { stats: { ...h.stats, vitality: 1 } },
    { book: ["ash", ...h.book.slice(1)] },
    { name: "<svg>" },
    { relics: ["ash"] },
    { collection: ["ash", "ash"], wins: 2 },
    { level: 21 },
    { xp: 30 },
  ])
    expect(() => read(edits)).toThrow();
  expect(() =>
    read({}, { seed: 1, id: "warden", actions: [{ actor: 1 }] }),
  ).toThrow();
  const s = move(move(encounter(h, "warden", 48), { a: 12, c: 20 }), {
    a: 59,
    c: 60,
  });
  const level = rewards(h, s).hero;
  expect([level.level, points(level), hp(level)]).toEqual([2, 3, 42]);
  expect(rewards({ ...veteran(), level: 19, xp: 209 }, s).hero).toMatchObject({
    level: 20,
    xp: 0,
  });
});
test("shared guard lock counts only completed Revenant actions, even with ample mana", () => {
  const s = encounter(newHero("Mara"), "revenant", 2);
  s.actor = 1;
  const foe = s.fighters[1];
  Object.assign(foe, { B: 5, G: 30, personal: 1 });
  const spikes = { spell: "iron_spikes", target: null },
    wall = { spell: "bulwark", target: null };
  expect(act(s, spikes)).toBeNull();
  expect(act(s, wall)).toBeNull();
  foe.B = 30;
  const guarding = move(s, spikes);
  expect(guarding.fighters[1].B).toBe(24);
  expect(shield(guarding.fighters[1])).toBe(2);
  let t = move(guarding, { a: 38, c: 46 });
  expect(t.fighters[1].received).toBe(1);
  for (let left = 2; left > 0; left--) {
    expect(t.actor).toBe(1);
    expect(t.fighters[1].guardWait).toBe(left);
    expect(act(t, spikes)).toBeNull();
    expect(act(t, wall)).toBeNull();
    t = move(t, decide(t));
    while (!t.actor) t = move(t, decide(t));
  }
  expect(t.fighters[1].guardWait).toBe(0);
  const after = move(t, wall);
  expect(shield(after.fighters[1])).toBe(4);
  expect(after.fighters[1].guardWait).toBe(2);
  expect(after.fighters[1].G).toBe(t.fighters[1].G - 6);
  expect(after.fighters[1].B).toBe(t.fighters[1].B - 6);
  Object.assign(t.fighters[1], { statuses: { aegis: 1 } });
  expect(act(t, spikes)).toBeNull();
  expect(act(t, wall)).toBeNull();
});
test("old Revenant history retains its board and mana, then uses the new rules on future turns", () => {
  const hero = newHero("Mara");
  const initial = encounter(hero, "revenant", 5);
  delete initial.fighters[1].guardWait;
  const first = { actor: 0, a: 43, c: 44 };
  const previous = move(initial, first);
  expect(decide(previous).spell).toBe("spikes");
  const legacy = move(previous, decide(previous));
  expect(shield(legacy.fighters[1])).toBe(4);
  const save = {
    version: 1,
    hero,
    battle: { seed: 5, id: "revenant", actions: [first, { actor: 1 }] },
  };
  const { state, data } = readSave(JSON.stringify(save));
  expect(data.battle.guardFrom).toBe(2);
  legacy.fighters[1].guardWait = 0;
  expect(state).toEqual(legacy);
  const action = { ...decide(state), actor: 0 };
  data.battle.actions.push(action);
  expect(readSave(JSON.stringify(data)).state).toEqual(move(state, action));
});
