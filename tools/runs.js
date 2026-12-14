import {
  newRun,
  bargain,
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
export function simulate(
  seed,
  hero = "mara",
  mode = "standard",
  bossFloor = 30,
  ascents = 1,
) {
  const r = newRun(seed);
  configure(r, hero, mode);
  const losses = {},
    spells = {};
  let bossHP = null;
  let retries = 0,
    actions = 0,
    battles = 0;
  while (r.cycle <= ascents && retries < 60 * ascents) {
    while (points(r.hero))
      invest(r, r.hero.stats.vitality < 8 ? "vitality" : "might");
    const opts = choices(r);
    const entry = r.hp;
    enter(r, opts[seed % opts.length].id);
    if (r.node.type === "Boss") {
      r.hp = Math.max(entry, bossFloor);
      r.battle.fighters[0].hp = r.hp;
      bossHP = r.hp;
    }
    if (r.phase === "Camp" && !bargain(r, 0)) bargain(r, 1);
    if (r.phase === "Merchant")
      for (let i = 0; i < r.stock.length; i++) buy(r, i);
    if (r.phase === "fight") battles++;
    while (r.phase === "fight" && retries < 60 * ascents) {
      let s = r.battle;
      while (s.phase === "ready") {
        if (++actions > 5000 * ascents) throw Error("Stalled " + seed);
        const move = decide(s);
        if (!s.actor && move.spell)
          spells[move.spell] = (spells[move.spell] ?? 0) + 1;
        s = settle(act(s, move).state).state;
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
    bossHP,
    spells,
    battles,
    retries,
    losses,
    actions,
    relics: r.hero.relics.length,
    complete: r.cycle === ascents + 1,
  };
}
