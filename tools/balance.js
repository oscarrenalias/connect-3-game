import { simulate } from "./runs.js";
import { heroes, modes } from "../src/classes.js";
const count = Number(process.argv[2] ?? 100);
if (!Number.isSafeInteger(count) || count < 1)
  throw Error("Expected a positive seed count");
for (const hero of Object.keys(heroes))
  for (const mode of Object.keys(modes)) {
    const runs = Array.from({ length: count }, (_, i) =>
      simulate(i, hero, mode),
    );
    const losses = {};
    for (const r of runs)
      for (const [enemy, n] of Object.entries(r.losses))
        losses[enemy] = (losses[enemy] ?? 0) + n;
    console.log(
      JSON.stringify({
        hero,
        mode,
        count,
        complete: runs.filter((r) => r.complete).length,
        clean: runs.filter((r) => r.complete && !r.retries).length,
        retries: runs.reduce((n, r) => n + r.retries, 0),
        losses,
      }),
    );
  }
