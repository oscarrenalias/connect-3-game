export const groups = [
  [
    "Attack magic",
    [
      [
        "fire",
        "Inferno",
        "ff6829",
        740,
        "A molten core breaks into sparks at impact.",
      ],
      [
        "ashfall",
        "Ashfall",
        "ff9143",
        1050,
        "Cinders rain down through drifting ash and burst over the target.",
      ],
      [
        "ice",
        "Glacial Strike",
        "60dfff",
        790,
        "Faceted ice lances converge and shatter.",
      ],
      [
        "storm",
        "Arcane Storm",
        "9b9aff",
        680,
        "Forked lightning locks onto the target.",
      ],
      [
        "holy",
        "Divine Judgment",
        "ffce53",
        850,
        "A rotating solar seal focuses a lance of light.",
      ],
      [
        "dark",
        "Soul Harvest",
        "b575ff",
        1050,
        "A vortex pulls life back towards the caster.",
      ],
      [
        "slash",
        "Spectral Blades",
        "ff4a60",
        620,
        "Crossing blades leave crescent trails.",
      ],
      [
        "void",
        "Ruin",
        "b55bff",
        810,
        "A dark sphere collapses into an outward shockwave.",
      ],
      [
        "crush",
        "Crush",
        "ffaf64",
        690,
        "A downward blow scatters stone fragments.",
      ],
    ],
  ],
  [
    "Buffs & recovery",
    [
      [
        "shield",
        "Barrier",
        "6fcfff",
        850,
        "A faceted ward closes around the caster and absorbs an impact.",
      ],
      [
        "thorns",
        "Iron Spikes",
        "ffc588",
        920,
        "The ward grows a crown of iron points.",
      ],
      [
        "heal",
        "Renewal",
        "70ffad",
        900,
        "Spirals of light rise through the caster.",
      ],
      [
        "clean",
        "Cleanse",
        "ffe9aa",
        760,
        "A pulse of light scatters the curse.",
      ],
      [
        "break",
        "Shield break",
        "8dcfff",
        660,
        "A cracked shield breaks into falling shards.",
      ],
      [
        "flux",
        "Mana flux",
        "ff9961",
        710,
        "Green motes convert into red mana.",
      ],
    ],
  ],
  [
    "Debuffs & costs",
    [
      [
        "poison",
        "Pestilence",
        "adf640",
        850,
        "A venomous glob bursts into mist and droplets.",
      ],
      [
        "curse",
        "Grave Toll",
        "d696ff",
        960,
        "A closing violet seal binds the target.",
      ],
      [
        "burn",
        "Burn",
        "ff7628",
        880,
        "Flames flare under the target on a damage tick.",
      ],
      [
        "tick",
        "Poison tick",
        "aee953",
        900,
        "Venom bubbles up when poison deals damage.",
      ],
      [
        "freeze",
        "Mana loss",
        "7ccfff",
        730,
        "Mana crystals fracture and scatter.",
      ],
      [
        "blood",
        "Sacrifice",
        "ff3659",
        770,
        "Crimson energy streams out of the caster.",
      ],
      [
        "toll",
        "Curse trigger",
        "db79ff",
        770,
        "The seal implodes when the curse comes due.",
      ],
    ],
  ],
  [
    "Board magic",
    [
      [
        "row",
        "Row sweep",
        "80dcff",
        850,
        "A wave travels through the chosen row.",
      ],
      [
        "raise",
        "Raise",
        "b6ffda",
        820,
        "A soul rises from a gem and leaves a skull.",
      ],
      [
        "ignite",
        "Ignition",
        "ff8a2c",
        800,
        "A skull lifts and ignites into an Ember Skull.",
      ],
    ],
  ],
];
export const all = groups.flatMap((g) => g[1]);
all.push([
  "eclipse",
  "Eclipse",
  "ffba70",
  1750,
  "The original Hollow King animation for comparison.",
]);
export const byId = Object.fromEntries(all.map((a) => [a[0], a]));
const routes = {
  slash: "feint ambush dispatch flurry",
  poison: "sting venom blight",
  shield: "veil ossuary ice bulwark aegis",
  heal: "antidote benediction lay_hands",
  ice: "cripple freeze",
  raise: "raise",
  blood: "tithe pact",
  dark: "drain hunger leech siphon",
  ignite: "pyre kindle",
  row: "requiem squall blizzard judgment",
  storm: "bolt tempest",
  flux: "flux",
  fire: "cinder comet fire eruption",
  ashfall: "ash",
  holy: "lance radiance smite",
  thorns: "spikes iron_spikes",
  crush: "crush",
  void: "ruin",
  curse: "grave_toll",
};
export function spellFamily(id) {
  return Object.keys(routes).find((k) => routes[k].split(" ").includes(id));
}
export function spellArt({ id, name, description }) {
  const family = spellFamily(id);
  const [, label, color, duration] = byId[family];
  return [
    family,
    name + (id === "spikes" ? " (legacy)" : ""),
    color,
    [
      "comet",
      "tempest",
      "flurry",
      "requiem",
      "tithe",
      "benediction",
      "radiance",
    ].includes(id)
      ? 1080
      : duration,
    description,
    id,
    label,
  ];
}
