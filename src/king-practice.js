import saves from "./king-saves.json" with { type: "json" };
import { startFight } from "./run.js";
import { act, decide, settle } from "./engine.js";

// The four bundled checkpoints are from Standard seed 90, before step 17.
// Use the real boss setup and replay the opening for the Eclipse shortcut.
export function practiceFight(params) {
  const hero = params.get("hero");
  const run = structuredClone(
    saves[Object.hasOwn(saves, hero) ? hero : "mara"],
  );
  startFight(run);
  if (params.get("practice") === "eclipse") {
    let s = run.battle;
    for (let i = 0; i < 100 && s.phase === "ready"; i++) {
      if (s.actor === 1 && s.fighters[1].eclipse === 1) {
        run.battle = s;
        break;
      }
      s = settle(act(s, decide(s)).state).state;
    }
  }
  return run;
}
