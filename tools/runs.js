import {
  newRun,
  configure,
  choices,
  enter,
  buy,
  checkpoint,
  proceed,
  invest,
} from "../src/run.js";
import { decide, act, settle } from "../src/engine.js";
import { points } from "../src/progression.js";
export function simulate(seed, hero = "mara", mode = "standard") {
  const r = newRun(seed);
  configure(r, hero, mode);
  const losses = {};
  let retries = 0,
    actions = 0,
    battles = 0;
  while (r.cycle === 1 && retries < 60) {
    while (points(r.hero))
      invest(r, r.hero.stats.vitality < 8 ? "vitality" : "might");
    const opts = choices(r);
    enter(r, opts[seed % opts.length].id);
    if (r.phase === "Merchant")
      for (let i = 0; i < r.stock.length; i++) buy(r, i);
    if (r.phase === "fight") battles++;
    while (r.phase === "fight" && retries < 60) {
      let s = r.battle;
      while (s.phase === "ready") {
        if (++actions > 5000) throw Error("Stalled " + seed);
        s = settle(act(s, decide(s)).state).state;
      }
      checkpoint(r, s);
      if (r.phase === "loss") {
        losses[r.enemy] = (losses[r.enemy] ?? 0) + 1;
        retries++;
        proceed(r);
      }
    }
    proceed(r);
  }
  return {
    seed,
    battles,
    retries,
    losses,
    actions,
    relics: r.hero.relics.length,
    complete: r.cycle === 2,
  };
}
