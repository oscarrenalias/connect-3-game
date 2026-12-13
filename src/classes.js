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
