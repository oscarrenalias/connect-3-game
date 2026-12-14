import { simulate } from "./runs.js";
import { heroes, modes } from "../src/classes.js";
const ascents = Number(process.argv[4] ?? 1);
if (!Number.isSafeInteger(ascents) || ascents < 1)
  throw Error("Invalid ascent count");
const count = Number(process.argv[2] ?? 100),
  floor = Number(process.argv[3] ?? 30);
if (
  !Number.isSafeInteger(count) ||
  count < 1 ||
  !Number.isInteger(floor) ||
  floor < 0 ||
  floor > 32
)
  throw Error("Expected positive count and optional boss HP floor 0–32");
for (let start = 0; start < count; start += 100)
  for (const hero of Object.keys(heroes))
    for (const mode of Object.keys(modes)) {
      const runs = Array.from(
        { length: Math.min(count - start, 100) },
        (_, i) => simulate(start + i, hero, mode, floor, ascents),
      );
      const totals = (field) => {
        const result = {};
        for (const r of runs)
          for (const [k, v] of Object.entries(r[field]))
            result[k] = (result[k] ?? 0) + v;
        return result;
      };
      const percentile = (field, p) => {
        const a = runs
          .map((r) => r[field])
          .filter((n) => n !== null)
          .sort((a, b) => a - b);
        return a[Math.ceil(a.length * p) - 1] ?? null;
      };
      const worst = runs.reduce((a, b) => (a.retries >= b.retries ? a : b));
      console.log(
        JSON.stringify({
          ascents,
          hero,
          mode,
          start,
          count: runs.length,
          floor,
          complete: runs.filter((r) => r.complete).length,
          clean: runs.filter((r) => r.complete && !r.retries).length,
          retries: runs.reduce((n, r) => n + r.retries, 0),
          median: percentile("retries", 0.5),
          p90: percentile("retries", 0.9),
          medianEntryHP: percentile("bossHP", 0.5),
          worst: { seed: worst.seed, retries: worst.retries },
          losses: totals("losses"),
          spells: totals("spells"),
        }),
      );
    }
