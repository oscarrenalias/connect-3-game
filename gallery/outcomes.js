import { equip, spells, blocked, targets } from "../src/abilities.js";
import { act, start, step } from "../src/engine.js";
import { castCue, waveCues, eventCue } from "../src/combat-cues.js";
import { spellFamily } from "../src/spell-art.js";

// Resolve small examples during the standalone build. Only the cue IDs travel
// with the gallery. There is no live duel, save or second spell-to-sound map.
function example(spell, label, setup = () => {}) {
  const duel = equip(start(0, 40));
  const [caster, foe] = duel.fighters;
  caster.loadout = [spell];
  caster.hp = 30;
  Object.assign(caster, spells[spell].cost);
  setup(caster, foe);
  const reason = blocked(duel, spell);
  if (reason) return { label, note: reason + " · cast unavailable", end: [] };
  const target =
    spells[spell].target === "row" ? 4 : targets(duel.board, spell)[0];
  const before = act(duel, { spell, target }).state;
  const result = step(before);
  const end = [
    ...waveCues(before, result),
    ...result.events.map(eventCue).filter(Boolean),
  ];
  return { label, cast: castCue(spell), end };
}

export function examples(kind, id) {
  // These two status studies show a successful removal or resource loss.
  if (!id && kind === "clean")
    return [
      example("antidote", "Debuff removed", (c) => (c.statuses.poison = 1)),
    ];
  if (!id && kind === "freeze")
    return [example("freeze", "Mana lost", (_, f) => (f.B = 2))];
  const spell =
    id ?? Object.keys(spells).find((key) => spellFamily(key) === kind);
  if (!spell) return [{ note: "Visual only · no combat sound", end: [] }];
  const effects = spells[spell].effects;
  const has = (key) => effects.some((effect) => effect[key]);
  const options = [example(spell, "Normal cast")];
  if (has("cleanse")) {
    options[0].label = "No debuff";
    options.push(
      example(spell, "Remove poison", (c) => (c.statuses.poison = 1)),
    );
  }
  if (has("freeze")) {
    options[0].label = "No mana to drain";
    options.push(example(spell, "Drain mana", (_, f) => (f.B = 2)));
  }
  if (has("shield"))
    options.push(
      example(spell, "Caster at full shield", (c) => (c.statuses.aegis = 5)),
    );
  if (has("hit"))
    options.push(
      example(spell, "Target at full shield", (_, f) => (f.statuses.aegis = 5)),
    );
  if (has("status"))
    options.push(
      example(
        spell,
        "Already afflicted",
        (_, f) => (f.statuses[effects.find((e) => e.status).status] = 1),
      ),
    );
  if (has("thorns"))
    options[0].note = "Silent cast · tap only on reflected HP loss";
  return options;
}
