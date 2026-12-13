import { unlocks } from "./relics.js";

export const heroes = {
  mara: {
    title: "Paladin",
    passive: "Fortitude · 8 more starting HP than the Sorcerer.",
    base: 40,
    unlocks,
  },
  cael: {
    title: "Sorcerer",
    passive: "Conduit · +1 blue mana per blue line before relic bonuses.",
    base: 32,
    unlocks: {
      bolt: 1,
      flux: 1,
      squall: 1,
      cinder: 1,
      leech: 2,
      comet: 4,
      ice: 7,
      tempest: 10,
    },
  },
  rhea: {
    title: "Rogue",
    passive: "Opportunist · Skull lines deal 2 more damage to poisoned foes.",
    base: 34,
    unlocks: {
      sting: 1,
      feint: 1,
      ambush: 1,
      veil: 1,
      antidote: 2,
      cripple: 4,
      dispatch: 7,
      flurry: 10,
    },
  },
  orin: {
    title: "Necromancer",
    passive: "Soul harvest · Heal 1 HP per skull line.",
    base: 36,
    unlocks: {
      raise: 1,
      tithe: 1,
      drain: 1,
      ossuary: 1,
      pyre: 2,
      pact: 4,
      hunger: 7,
      requiem: 10,
    },
  },
};
export const heroClass = (h) => heroes[h.classId ?? "mara"];
export const modes = {
  gentle: {
    name: "Gentle",
    detail:
      "Start each battle with at least 3 shield. Recover 25% HP after wins.",
    recovery: 25,
  },
  standard: {
    name: "Standard",
    detail: "Original rules. Recover 15% HP after wins.",
    recovery: 15,
  },
  veteran: {
    name: "Veteran",
    detail:
      "Enemy direct spells deal 1 more damage. Recover 15% HP after wins.",
    recovery: 15,
  },
};
