import { expect, test } from "vitest";
import {
  start,
  restore,
  step,
  settle,
  moves,
  choose,
  submit,
  runs,
  draw,
  shuffle,
  replay,
} from "../src/engine.js";
import { scenario } from "../src/fixtures.js";
test("seeds and fixtures", () => {
  for (let i = 0; i < 100; i++) {
    const a = start(i),
      b = start(i);
    expect(a).toEqual(b);
    expect(moves(a).length).toBeGreaterThan(0);
    expect(runs(a.board)).toEqual([]);
    draw(a);
    const r = restore(a);
    draw(b);
    expect(draw(r)).toEqual(draw(b));
  }
  for (const bad of [
    { seed: -1 },
    { actor: 2 },
    { version: 7 },
    { board: ["Z"] },
    { phase: "ready", fighters: [] },
  ])
    expect(() => restore({ ...start(), ...bad })).toThrow();
  expect(() => start(1, 0)).toThrow();
  expect(() => start(1, 1, ["x"])).toThrow();
});
test("swap rejection and enumeration", () => {
  const s = start(),
    copy = structuredClone(s);
  for (const [a, b] of [
    [0, 9],
    [7, 8],
    [0, 2],
    [0, 64],
    [-1, 0],
    [0, 0],
  ])
    expect(submit(s, a, b)).toBeNull();
  const expected = [];
  for (let i = 0; i < 64; i++)
    for (const j of [i + 1, i + 8]) {
      if (j >= 64 || (j === i + 1 && j % 8 === 0)) continue;
      const b = s.board.slice();
      [b[i], b[j]] = [b[j], b[i]];
      if (runs(b).length) expected.push([i, j]);
      else expect(submit(s, i, j)).toBeNull();
    }
  expect(moves(s).map((m) => [m.a, m.c])).toEqual(expected);
  expect(s).toEqual(copy);
});
test("intersections and maximal lines", () => {
  for (const [xs, ys] of [
    [
      [0, 1, 2],
      [0, 8, 16],
    ],
    [
      [0, 1, 2],
      [1, 9, 17],
    ],
    [
      [8, 9, 10],
      [1, 9, 17],
    ],
    [
      [0, 1, 2, 3, 4, 5],
      [15, 23, 31, 39],
    ],
  ]) {
    const b = Array.from({ length: 64 }, (_, i) => i);
    for (const i of [...xs, ...ys]) b[i] = "P";
    expect(runs(b)).toEqual([xs, ys]);
  }
  const s = scenario("deadlock", 0, 30);
  for (const i of [0, 1, 2, 3, 4, 10, 18]) s.board[i] = "P";
  const r = step(s);
  expect(r.state.fighters[0].P).toBe(9);
  expect(r.events.filter((e) => e.type === "spawn")).toHaveLength(7);
  expect(r.state.board[58]).toBe(s.board[58]);
  expect(r.state.board[10]).toBe(
    r.events.find((e) => e.type === "spawn" && e.to === 10).tile,
  );
});
test("recovery, seeded cascade and equivalent fast resolution", () => {
  const d = scenario("deadlock", 42, 30),
    r = settle(d);
  expect(r.state).toEqual(settle(d).state);
  expect(moves(r.state).length).toBeGreaterThan(0);
  shuffle(d, 0);
  expect(runs(d.board)).toEqual([]);
  for (const name of ["extra", "chain"]) {
    const s = scenario(name, 0, 30),
      { a, c } = choose(s),
      u = submit(s, a, c).state;
    expect(submit(u, a, c)).toBeNull();
    const w = step(u),
      rest = settle(restore(JSON.stringify(w.state))),
      end = settle(u);
    expect([...w.events, ...rest.events]).toEqual(end.events);
    expect(rest.state).toEqual(end.state);
    if (name === "extra") expect(end.state.actor).toBe(0);
    else expect(end.state.depth).toBeGreaterThan(1);
  }
});
test("lethal hits, no refill, no hidden information and replay divergence", () => {
  for (const name of ["win", "loss"]) {
    const s = scenario(name, 12, 30),
      m = choose(s);
    expect(choose({ ...s, rng: 777 })).toEqual(m);
    const end = settle(submit(s, m.a, m.c).state).state;
    expect(end.rng).toEqual(s.rng);
    expect(end.winner).toBe(s.actor);
    expect(submit(end, m.a, m.c)).toBeNull();
    const log = {
      initial: s,
      actions: [{ ...m, actor: s.actor, after: JSON.stringify(end) }],
    };
    expect(replay(log)).toEqual(end);
    log.actions[0].after = "";
    expect(() => replay(log)).toThrow(/0/);
  }
});
test("reference gravity coordinates, ordered draws and complete resulting board", () => {
  const s = scenario("deadlock", 0, 30);
  for (const i of [0, 1, 2, 3, 4, 10, 18]) s.board[i] = "P";
  const r = step(s);
  expect(r.state.board.join("")).toEqual(
    "BBGSGBGYBGSRBGYRGYPBGYRBYRBGYRBGRBGYRBGYBGYRBGYRGYRBGYRBYRBGYRBG",
  );
  expect(r.state.rng).toBe(1476291629);
  expect(
    r.events
      .filter((e) => e.type === "spawn")
      .map((e) => [e.from, e.to, e.tile]),
  ).toEqual([
    [-8, 0, "B"],
    [-7, 1, "B"],
    [-6, 18, "P"],
    [-14, 10, "S"],
    [-22, 2, "G"],
    [-5, 3, "S"],
    [-4, 4, "G"],
  ]);
});
test("lethal cascade suppresses bonus and draws, lethal skulls outrank a nonlethal extra turn", () => {
  const s = start(38, 4);
  const first = step(submit(s, 2, 10).state).state;
  expect(first.extra).toBe(true);
  const last = step(first);
  expect(last.state.winner).toBe(0);
  expect(last.state.rng).toBe(first.rng);
  expect(last.state.extra).toBe(false);
  expect(last.events.map((e) => e.type)).toEqual([
    "match",
    "reward",
    "clear",
    "victory",
  ]);
  expect(choose(start(4, 100)).damage).toBe(0);
  expect(choose(start(4, 3)).damage).toBe(9);
  expect(() => start(1, 30, Array(8).fill("ZZZZZZZZ"))).toThrow();
});
test("corner blasts stay on the board, propagate and pay once even on intersections", () => {
  const s = scenario("deadlock", 0, 30);
  for (const i of [0, 1, 2, 8, 16]) s.board[i] = "S";
  s.board[0] = "E";
  s.board[9] = "E";
  const wave = step(s);
  const clear = wave.events.find((e) => e.type === "clear");
  expect([...clear.cells].sort((a, b) => a - b)).toEqual([
    0, 1, 2, 8, 9, 10, 16, 17, 18,
  ]);
  expect(wave.state.fighters[1].hp).toBe(14);
  expect(wave.events.find((e) => e.type === "reward").embers).toEqual([0, 9]);
  expect(wave.state.extra).toBe(false);
});
test("ember damage is visible to the AI, lethal and deterministic", () => {
  const s = scenario("ember", 1, 8);
  expect(choose(s)).toMatchObject({ a: 1, c: 9, damage: 8 });
  const after = settle(submit(s, 1, 9).state).state;
  expect(after.winner).toBe(0);
  expect(after.rng).toBe(s.rng);
  expect(
    replay({
      initial: s,
      actions: [{ a: 1, c: 9, actor: 0, after: JSON.stringify(after) }],
    }),
  ).toEqual(after);
});
test("legacy saved games keep the seven-tile refill stream", () => {
  let s = start(1, 100);
  s.version = 1;
  s.board = s.board.map((x) => (x === "E" ? "S" : x));
  s = restore(s);
  for (let i = 0; i < 80 && s.phase === "ready"; i++) {
    const m = choose(s);
    s = settle(submit(s, m.a, m.c).state).state;
    expect(s.board).not.toContain("E");
  }
  expect(() => restore({ ...scenario("ember", 1), version: 1 })).toThrow();
});
