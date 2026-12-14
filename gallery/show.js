import * as T from "three";
import { eclipseScene } from "../src/eclipse.js";
const { art, catalog } = window.galleryData;
const $ = (q) => document.querySelector(q);
const stage = $("#stage"),
  canvas = $("canvas"),
  clock = $("#time"),
  pause = $("#pause"),
  caster = $("#caster");
stage.style.backgroundImage = "url(" + art.sky + ")";
$("#ally img").src = art.mara;
$("#foe img").src = art.king;
for (const k of "RBSGYPCRGSRCPYGBYPRBSYRGGBYSCBRPSYGRPYCSBRPSGCSYCGYBSGRPPSRCBYGS") {
  const b = document.createElement("b");
  b.style.backgroundImage = "url(" + art.tiles + ")";
  b.style.backgroundPosition = (100 * "RBGYSPCE".indexOf(k)) / 7 + "% center";
  $("#grid").append(b);
}
const groups = [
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
        600,
        "Flames flare under the target on a damage tick.",
      ],
      [
        "tick",
        "Poison tick",
        "aee953",
        520,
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
const all = groups.flatMap((g) => g[1]);
all.push([
  "eclipse",
  "Eclipse",
  "ffba70",
  1750,
  "The original Hollow King animation for comparison.",
]);
const byId = Object.fromEntries(all.map((a) => [a[0], a]));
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
  fire: "cinder comet ash fire eruption",
  holy: "lance radiance smite",
  thorns: "spikes iron_spikes",
  crush: "crush",
  void: "ruin",
  curse: "grave_toll",
};
const spells = catalog.map(({ id, name, description }) => {
  const family = Object.keys(routes).find((k) =>
    routes[k].split(" ").includes(id),
  );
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
});
const sections = [
  ["Rhea", 0, 8],
  ["Orin", 8, 16],
  ["Cael", 16, 23],
  ["Mara", 23, 27],
  ["Relic", 27, 28],
  ["Enemies", 28, 38],
  ["Mara", 38, 42],
  ["Enemies", 42, 46],
];
const champions = ["Mara", "Cael", "Rhea", "Orin", "Relic", "Enemies"].map(
  (name) => [
    name,
    sections
      .filter((a) => a[0] === name)
      .flatMap(([, a, b]) => spells.slice(a, b)),
  ],
);
let current = all[0],
  position = 0.41,
  playing = false,
  previous = 0,
  frame,
  comparison;
function menu(mode) {
  $("#library").replaceChildren();
  for (const k of ["effects", "spells"])
    $("#" + k).setAttribute("aria-pressed", k === mode);
  for (const [title, entries] of mode === "effects" ? groups : champions) {
    const h = document.createElement("h3");
    h.textContent = title;
    const div = document.createElement("div");
    div.className = "list";
    for (const entry of entries) {
      const b = document.createElement("button");
      b.style.setProperty("--ink", "#" + entry[2]);
      b.append(document.createElement("i"), entry[1]);
      b.entry = entry;
      b.setAttribute("aria-pressed", current === entry);
      b.onclick = () => {
        if (mode === "spells")
          caster.value =
            title === "Enemies"
              ? "Hollow King"
              : title === "Relic"
                ? "Mara"
                : title;
        select(entry);
      };
      div.append(b);
    }
    $("#library").append(h, div);
  }
  $("aside").scrollTop = 0;
}
$("#effects").onclick = () => menu("effects");
$("#spells").onclick = () => menu("spells");
function select(entry, start = true) {
  current = entry;
  $("#title").textContent = entry[1];
  $("#family").textContent = entry[6] || "";
  $("#desc").textContent = entry[4];
  $("#reference").textContent =
    entry[0] === "eclipse" ? "Back to spell" : "Compare Eclipse";
  caster.disabled = entry[0] === "eclipse";
  for (const b of document.querySelectorAll(".list button"))
    b.setAttribute("aria-pressed", b.entry === entry);
  if (start) play(true);
}
$("#reference").onclick = () => {
  if (current[0] === "eclipse") {
    caster.selectedIndex = comparison[1];
    select(comparison[0]);
  } else {
    comparison = [current, caster.selectedIndex];
    caster.selectedIndex = 1;
    select(byId.eclipse);
  }
};
const ctx = canvas.getContext("webgl2", {
  alpha: true,
  antialias: true,
  preserveDrawingBuffer: true,
});
if (!ctx) {
  $("#problem").hidden = false;
  throw Error("WebGL 2 unavailable");
}
const renderer = new T.WebGLRenderer({
  canvas,
  context: ctx,
  alpha: true,
  antialias: true,
  preserveDrawingBuffer: true,
});
const world = new T.Scene(),
  camera = new T.OrthographicCamera(-8, 8, 4.4, -4.4, 0.1, 80);
camera.position.z = 30;
const base = new T.Group();
world.add(base);
base.position.set(-4, -4, 0);
const eclipse = eclipseScene(base);
const light = new T.DirectionalLight(0xfffaff, 3);
light.position.set(-4, 7, 5);
world.add(light, new T.HemisphereLight(0xcceeff, 0x522645, 1.3));
const overlay = document.createElement("canvas");
stage.append(overlay);
const c = overlay.getContext("2d");
const tau = Math.PI * 2,
  { sin, cos, abs, pow } = Math;
const clamp = (t) => Math.max(0, Math.min(1, t)),
  ease = (t) => 1 - (1 - clamp(t)) ** 3;
const rand = (i) => {
  const x = sin(i * 352.17 + 2.7) * 43758.54;
  return x - Math.floor(x);
};
const pool = [],
  crystal = new T.OctahedronGeometry(1),
  shell = new T.IcosahedronGeometry(1, 1),
  ring = new T.TorusGeometry(1, 0.018, 8, 96);
let used = 0;
function mesh(shape, x, y, z, r, color, opacity = 1, wire = false) {
  let m = pool[used++];
  if (!m) {
    m = new T.Mesh(
      shape,
      new T.MeshPhongMaterial({
        transparent: true,
        side: T.DoubleSide,
        flatShading: true,
        shininess: 80,
        depthWrite: false,
      }),
    );
    pool.push(m);
    world.add(m);
  }
  m.visible = true;
  m.geometry = shape;
  m.position.set(x, -y, z);
  m.scale.setScalar(r);
  m.rotation.set(0, 0, 0);
  m.material.color.set(color);
  m.material.emissive.set(color).multiplyScalar(wire ? 0.7 : 0.16);
  m.material.opacity = clamp(opacity);
  m.material.wireframe = wire;
  return m;
}
const orb = new T.Mesh(
  new T.SphereGeometry(1, 56, 40),
  new T.ShaderMaterial({
    uniforms: {
      time: { value: 0 },
      ink: { value: new T.Color() },
      mode: { value: 0 },
    },
    vertexShader: `varying vec3 v;varying vec3 norm;void main(){v=position;norm=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 v;varying vec3 norm;uniform float time;uniform vec3 ink;uniform float mode;
float hash(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float noise(vec3 p){vec3 a=floor(p),b=fract(p);b=b*b*(3.-2.*b);
return mix(mix(mix(hash(a),hash(a+vec3(1,0,0)),b.x),mix(hash(a+vec3(0,1,0)),hash(a+vec3(1,1,0)),b.x),b.y),
mix(mix(hash(a+vec3(0,0,1)),hash(a+vec3(1,0,1)),b.x),mix(hash(a+vec3(0,1,1)),hash(a+vec3(1)),b.x),b.y),b.z);}
void main(){vec3 p=v*3.+vec3(time*4.,-time*2.,0);float f=0.,amp=.54;
for(int i=0;i<5;i++){f+=amp*noise(p);p=p*2.08+f*1.6;amp*=.51;}
vec3 n=normalize(norm);float rim=pow(1.-max(0.,n.z),2.3);
float vein=pow(1.-abs(f-.51),17.);
vec3 lava=ink*(.19+f*f*2.+vein)+vec3(1.,.73,.27)*vein*vein+rim*ink*2.;
if(mode>0.5)lava=ink*(.13+f*f+.6*rim)+vec3(1.)*pow(max(0.,dot(n,normalize(vec3(-.4,.55,.78)))),35.);
if(mode>1.5)lava=vec3(.018,.008,.035)+ink*(rim*2.1+vein*.1);
gl_FragColor=vec4(lava,1.);}`,
  }),
);
world.add(orb);
function sphere(x, y, r, ink, t, mode) {
  orb.visible = true;
  orb.position.set(x, -y, 2);
  orb.scale.setScalar(r);
  const u = orb.material.uniforms;
  u.time.value = t;
  u.ink.value.set(ink);
  u.mode.value = mode;
}
function glow(x, y, r, color, a = 1) {
  if (r < 0.001 || a <= 0) return;
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(0.24, color + "88");
  g.addColorStop(1, color + "00");
  c.globalAlpha = clamp(a);
  c.fillStyle = g;
  c.fillRect(x - r, y - r, 2 * r, 2 * r);
}
function line(points, color, width, a = 1) {
  if (width <= 0 || a <= 0) return;
  c.beginPath();
  for (const [x, y] of points) c.lineTo(x, y);
  c.strokeStyle = color;
  c.lineWidth = width;
  c.globalAlpha = clamp(a);
  c.stroke();
}
function ray(points, col, w, a = 1) {
  line(points, col, w * 5, a * 0.12);
  line(points, col, w * 2.3, a * 0.35);
  line(points, col, w, a);
  line(points, "#fff9e6", w * 0.38, a);
}
function circle(x, y, r, col, a, w = 0.026) {
  c.beginPath();
  c.arc(x, y, r, 0, tau);
  c.globalAlpha = clamp(a);
  c.strokeStyle = col;
  c.lineWidth = w;
  c.stroke();
}
function seal(x, y, r, col, a, angle, curse = false) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  for (const f of [0.68, 0.76, 1, 1.04]) circle(0, 0, r * f, col, a);
  for (let i = 0; i < 32; i++) {
    c.rotate(tau / 32);
    line(
      [
        [-0.05 * r, 0.8 * r],
        [0.05 * r, 0.88 * r],
        [-0.045 * r, 0.94 * r],
        [0, 0.8 * r],
      ],
      col,
      0.018,
      a,
    );
    if (i % 4 === 0) glow(0, r, 0.26, col, a);
  }
  const n = curse ? 5 : 8;
  line(
    Array.from({ length: n + 1 }, (_, i) => [
      cos((i * tau * (curse ? 2 : 3)) / n) * r * 0.68,
      sin((i * tau * (curse ? 2 : 3)) / n) * r * 0.68,
    ]),
    col,
    0.025,
    a,
  );
  c.restore();
}
const path = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n, i));
function burst(x, y, q, col, size = 1, shards = false) {
  if (q <= 0 || q >= 1) return;
  const a = 1 - q;
  glow(x, y, 2.4 * size, col, a * a);
  glow(x, y, 0.95 * size, "#fff5cd", a * a);
  circle(x, y, (0.2 + ease(q) * 1.8) * size, col, a * a, 0.06 * a);
  for (let i = 0; i < 62; i++) {
    const angle = i * 2.4,
      d = (0.5 + rand(i) * 2.8) * size * ease(q),
      dx = cos(angle) * d,
      dy = sin(angle) * d;
    const xx = x + dx,
      yy = y + dy + q * q * 0.6;
    if (shards && i % 3 === 0) {
      const m = mesh(crystal, xx, yy, 1 + sin(angle), 0.12 * a, col, a);
      m.scale.y *= 3;
      m.rotation.set(i, q * 8, i + q * 5);
    } else {
      line(
        [
          [xx, yy],
          [xx - dx * 0.175 * a, yy - dy * 0.175 * a],
        ],
        i % 4 ? col : "#fffacd",
        0.015 + rand(i + 9) * 0.026,
        a,
      );
      glow(xx, yy, 0.115, col, a);
    }
  }
}
function ward(x, t, col, spikes = false, broken = false) {
  const a = broken
      ? 1 - clamp((t - 0.3) * 7)
      : clamp(t * 5) * clamp((1 - t) * 4),
    r = broken ? 1.77 : 1.9 * ease(t * 2.5);
  for (const wire of [false, true]) {
    const m = mesh(shell, x, 0, 0, r, col, a * (wire ? 0.62 : 0.26), wire);
    m.rotation.set(0.25 + t * 0.45, t * 1.7, 0.3);
  }
  circle(x, 0, r, col, a, 0.04);
  if (spikes)
    for (let i = 0; i < 14; i++) {
      const u = (i * tau) / 14 + t * 0.45,
        m = mesh(crystal, x + cos(u) * r, sin(u) * r, 1, 0.14 * a, col);
      m.scale.y *= 3.4;
      m.rotation.z = Math.PI / 2 - u;
    }
  if (broken) burst(x, 0, clamp((t - 0.28) / 0.72), col, 1, true);
  else if (t > 0.48) {
    const q = (t - 0.48) * 2;
    glow(x - Math.sign(x) * 1.55, 0, 0.8, col, 1 - q);
    circle(x, 0, r * (1 + q * 0.5), col, 1 - q);
  }
}
const skull = new Image();
skull.src = art.tiles;
function draw(t) {
  used = 0;
  orb.visible = false;
  for (const m of pool) m.visible = false;
  const [kind, , hex, , , id] = current,
    dir = caster.selectedIndex === 1 ? -1 : 1,
    src = -6 * dir,
    dst = -src;
  const ink =
    {
      judgment: "#ffca57",
      requiem: "#cc88ff",
      ossuary: "#dfdbb8",
      veil: "#be87ff",
      blight: "#aaca49",
      benediction: "#ffcd74",
    }[id] || "#" + hex;
  const strength = clamp(t * 7) * clamp((1 - t) * 5),
    travel = clamp((t - 0.13) / 0.54),
    hit = clamp((t - 0.67) / 0.33);
  const x = src + (dst - src) * travel ** 1.5,
    y = -1.42 * sin(travel * Math.PI);
  const support = [
    "shield",
    "heal",
    "thorns",
    "clean",
    "break",
    "flux",
    "blood",
  ].includes(kind);
  const target = ["row", "raise", "ignite"].includes(kind)
    ? 0
    : support
      ? src
      : dst;
  const cells = $("#grid").children;
  cells[26].style.backgroundPosition =
    (100 * (kind === "raise" && t > 0.5 ? 4 : 3)) / 7 + "% center";
  cells[27].style.backgroundPosition =
    (100 * (kind === "ignite" && t > 0.5 ? 7 : 4)) / 7 + "% center";
  for (let i = 0; i < 8; i++) {
    const q = dir === 1 ? i : 7 - i,
      arrival = 0.17 + (1 - pow(1 - (q + 0.5) / 8, 1 / 3)) * 0.7;
    cells[32 + i].style.opacity =
      kind === "row" ? 1 - ease((t - arrival) * 9) : 1;
  }
  const dim = $("#dim");
  dim.style.opacity = kind === "eclipse" ? 0 : strength * 0.54;
  for (const el of [$("#ally"), $("#foe")]) {
    const onTarget = target !== 0 && (el.id === "ally") === target < 0;
    el.style.zIndex = onTarget && support ? "1" : "0";
    el.style.filter = onTarget
      ? "brightness(" +
        (1 + (support ? 0.28 * strength : sin(hit * Math.PI) * 0.9)) +
        ")"
      : "";
    el.style.marginLeft =
      onTarget && !support && kind !== "eclipse" && kind !== "row"
        ? sin(hit * 18) * (1 - hit) * 0.56 + "%"
        : "0";
  }
  canvas.style.zIndex = overlay.style.zIndex = "2";
  const caption = $("#caption");
  caption.style.zIndex = "3";
  caption.hidden = t === 0 || t === 1 || kind === "eclipse";
  caption.textContent = current[1];
  c.clearRect(-8, -4.4, 16, 8.8);
  c.globalCompositeOperation = "lighter";
  eclipse(kind === "eclipse" ? t : 0);
  if (t <= 0 || t >= 1 || kind === "eclipse") {
    renderer.render(world, camera);
    return;
  }
  if (!support && t < 0.34)
    glow(src, 0, 1.8, ink, sin((t / 0.34) * Math.PI) * 0.83);
  if (["fire", "poison", "void"].includes(kind)) {
    const toxic = kind === "poison",
      r = (id === "comet" ? 1.1 : 0.8) * ease(t * 5) * (1 - ease(hit));
    if (r > 0.01) {
      sphere(x, y, r, ink, t, toxic ? 1 : kind === "void" ? 2 : 0);
      glow(x, y, r * 2.7, ink, 0.31);
      for (let i = 0; i < 100; i++) {
        const f = rand(i),
          q = Math.max(0, travel - f * 0.31),
          a = i * 2.4 + t * 7;
        const xx = src + (dst - src) * q ** 1.5 + r * cos(a) * (1 - f * 0.7),
          yy =
            -1.42 * sin(q * Math.PI) +
            sin(a) * r * (0.8 + rand(45 + i) * 0.54) -
            f * f * 0.9;
        glow(xx, yy, r * (0.1 + rand(9 + i) * 0.48), ink, (1 - f) * 0.68);
        if (toxic && i % 5 === 0) circle(xx, yy, r * 0.1, ink, 0.8);
      }
      if (kind === "void") seal(x, y, r * 1.45, ink, strength, t * 4, true);
    }
    burst(dst, 0, hit, ink, id === "comet" ? 1.6 : 1);
    if (toxic && hit)
      for (let i = 0; i < 24; i++)
        glow(
          dst + sin(i * 4) * 1.5 * hit,
          cos(i) * 1.6 * hit,
          0.64,
          ink,
          0.24 * (1 - hit),
        );
  }
  if (kind === "ice") {
    for (let i = -2; i <= 2; i++) {
      const q = clamp((t - 0.08 - abs(i) * 0.047) / 0.51),
        xx = src + (dst - src) * q ** 1.4,
        yy = i * (0.47 + sin(q * Math.PI) * 0.54);
      const a = clamp(t * 6) * clamp((1 - q) * 10);
      const m = mesh(crystal, xx, yy, 1, 0.29 * a, ink);
      m.scale.y *= 4.5;
      m.rotation.set(0, i + t * 9, Math.PI / 2 - dir * i * 0.18);
      glow(xx, yy, 1, ink, 0.4 * a);
      ray(
        [
          [xx - dir * 0.85, yy],
          [xx - dir * (1 + 3 * q), yy - i * 0.23],
        ],
        ink,
        0.05 * a,
        a,
      );
      burst(
        dst,
        i * 0.31,
        clamp((t - 0.59 - abs(i) * 0.047) / 0.31),
        ink,
        0.66,
        true,
      );
    }
  }
  if (kind === "storm") {
    const seed = Math.floor(t * 22);
    for (let j = 0; j < (id === "tempest" ? 5 : 3); j++) {
      const p = path(42, (f, i) => [
        src + dir * 12 * f,
        (rand(i + seed * 76 + j * 51) - 0.5) * 0.8 * sin(f * Math.PI) +
          (j - 1) * sin(f * Math.PI) * 0.88 +
          sin(f * 13 + j + t * 9) * 0.26,
      ]);
      const a = strength * (0.55 + 0.45 * sin(t * 34 + j));
      ray(
        p.slice(0, 2 + Math.floor(41 * ease(t * 3))),
        ink,
        j === 1 ? 0.12 : 0.057,
        a,
      );
      for (let i = 6; i < 40 * ease(t * 3); i += 7) {
        const [u, v] = p[i];
        ray(
          path(7, (f, k) => [
            u + dir * f * 1.4,
            v +
              f * (rand(i + j) > 0.5 ? 1 : -1) * 1.3 +
              rand(k + i + seed) * 0.33,
          ]),
          ink,
          0.024,
          a,
        );
      }
    }
    glow(dst, 0, 1.35, ink, strength);
    burst(dst, 0, hit, ink);
  }
  if (kind === "holy") {
    const u = src + dir * 2.9;
    seal(u, 0, 1.95 * ease(t * 3), ink, strength, t * 2);
    const m = mesh(ring, u, 0, 1, 2.1 * ease(t * 3), ink, strength);
    m.rotation.set(0.34, t * 2, 0.4);
    const beam = clamp((t - 0.3) * 4);
    if (beam > 0) {
      const a = strength * clamp((0.88 - t) * 5);
      ray(
        [
          [u, 0],
          [u + (dst - u) * beam, 0],
        ],
        ink,
        (id === "lance" ? 0.36 : 0.2) * a,
      );
      for (let i = -4; i <= 4; i++)
        line(
          [
            [u, i * 0.36],
            [u + (dst - u) * beam, i * 0.08],
          ],
          ink,
          0.022,
          a,
        );
      glow(u, 0, 2.2, ink, a);
      glow(dst, 0, 1.6, ink, a * beam);
      burst(dst, 0, clamp((t - 0.55) / 0.45), ink);
    }
  }
  if (kind === "dark") {
    const r = ease(t * 4) * clamp((0.78 - t) * 4);
    sphere(dst, 0, r * 0.98, ink, t, 2);
    for (let i = 0; i < 9; i++) {
      const angle = t * 7 + (i * tau) / 9;
      ray(
        path(34, (f) => [
          dst + r * (0.65 + f * 2.25) * cos(angle + f * 2),
          r * (0.65 + f * 2.25) * sin(angle + f * 2) * 0.79,
        ]),
        ink,
        0.04 * r,
        r * 0.83,
      );
    }
    for (let j = 0; j < 5; j++) {
      const progress = clamp((t - 0.16 - j * 0.027) / 0.57);
      const curve = (f) => [
        dst - dir * 12 * f,
        sin(f * tau + t * 5 + j * 1.25) * sin(f * Math.PI) * 1.45,
      ];
      const col = j % 2 ? ink : "#67f7dd";
      ray(
        path(44, (f) => curve(Math.max(0, progress - f * 0.56))),
        col,
        0.055,
        strength,
      );
      glow(...curve(progress), 0.48, col, strength);
    }
    glow(src, 0, 2.3, "#69ffd8", hit ? sin(hit * Math.PI) : 0);
  }
  if (kind === "slash" || kind === "crush") {
    for (let j = 0; j < (kind === "crush" ? 1 : id === "flurry" ? 5 : 2); j++) {
      const q = clamp((t - 0.08 - j * 0.1) / 0.51),
        a = sin(q * Math.PI);
      c.save();
      c.translate(dst, 0);
      c.rotate(
        kind === "crush" ? Math.PI * 0.5 : (j % 2 ? -0.83 : 0.84) + j * 0.17,
      );
      for (let i = 0; i < 11; i++)
        line(
          path(54, (f) => {
            const k = clamp(q * 1.9 - f * 0.97);
            return [
              (k - 0.5) * 6.8,
              (1.2 - i * 0.095) * sin(k * Math.PI) - 0.55,
            ];
          }),
          i > 7 ? "#fff4cf" : ink,
          0.052,
          a,
        );
      c.restore();
    }
    burst(dst, 0, clamp((t - 0.46) * 1.86), ink, 1.07, true);
  }
  if (["shield", "thorns", "break"].includes(kind) || id === "benediction")
    ward(src, t, ink, kind === "thorns", kind === "break");
  if (
    kind === "heal" ||
    kind === "clean" ||
    ["antidote", "lay_hands", "veil", "ice", "radiance", "requiem"].includes(id)
  ) {
    const green = kind === "heal" ? "#77ffb4" : "#ffe9ae";
    if (kind === "clean" || (id && id !== "benediction")) {
      seal(src, 0, 1.4 + t, "#b24be8", clamp(1 - t * 2.7), t, true);
      burst(src, 0, clamp((t - 0.26) * 1.55), green, 0.89, true);
    }
    for (let i = 0; i < 48; i++) {
      const h = (rand(i) + t * 0.83) % 1,
        u = i * 2.4 + t * 5;
      const xx = src + cos(u) * (1.36 + 0.32 * sin(h * Math.PI)),
        yy = 2.24 - h * 4.48;
      glow(xx, yy, 0.12 + rand(i + 3) * 0.17, green, strength);
      line(
        [
          [xx, yy],
          [xx, yy + 0.26],
        ],
        "#edffcf",
        0.024,
        strength,
      );
    }
    for (let j = 0; j < 3; j++) {
      const h = (t + j / 3) % 1;
      const m = mesh(
        ring,
        src,
        1.8 - h * 3.6,
        1,
        1.57,
        green,
        strength * sin(h * Math.PI),
      );
      m.rotation.x = 1.27;
    }
    glow(src, 0, 2.6, green, 0.48 * strength);
  }
  if (kind === "curse" || kind === "toll") {
    const r =
      kind === "toll"
        ? 1.72 * (1 - ease(t * 1.65))
        : 1.46 + 2.2 * (1 - ease(t * 1.4));
    seal(dst, 0, r, ink, strength, t * 2, true);
    for (let i = 0; i < 5; i++) {
      const a = (i * tau) / 5 + t * 2;
      const m = mesh(
        crystal,
        dst + r * cos(a),
        r * sin(a),
        1,
        0.19 * strength,
        ink,
      );
      m.scale.y *= 2.6;
      m.rotation.z = Math.PI / 2 - a;
    }
    if (kind === "toll")
      burst(dst, 0, clamp((t - 0.47) / 0.53), ink, 1.3, true);
  }
  if (kind === "tick" || kind === "burn") {
    for (let i = 0; i < 42; i++) {
      const h = (rand(i) + t) % 1,
        xx = dst + sin(i * 4) * 1.47 + 0.13 * cos(h * 12),
        yy = 1.94 - h * 3.48,
        r = 0.14 + rand(i + 2) * 0.28;
      glow(xx, yy, r * 1.9, ink, strength * (1 - h));
      if (kind === "tick") circle(xx, yy, r * 0.61, ink, (1 - h) * strength);
      else
        line(
          [
            [xx, yy],
            [xx + 0.1, yy - 0.47],
          ],
          "#ffb141",
          0.05,
          strength * (1 - h),
        );
    }
  }
  if (
    kind === "freeze" ||
    kind === "flux" ||
    kind === "blood" ||
    ["cripple", "freeze"].includes(id)
  ) {
    const a = kind === "ice" ? hit : t,
      who = kind === "ice" ? dst : target;
    for (let i = 0; i < 28; i++) {
      const u = i * 2.4 + a * 1.9,
        rad =
          kind === "flux"
            ? sin(a * Math.PI) * 1.87
            : ease(a) * (2 + rand(i) * 1.3);
      const xx = who + cos(u) * rad,
        yy = sin(u) * rad + (kind === "blood" ? -a : 0);
      const co =
        kind === "blood"
          ? ink
          : kind === "flux"
            ? a < 0.5
              ? "#78ff9a"
              : "#ff5036"
            : ["#ff4c53", "#4ebaff", "#6bff85", "#ffd976"][i % 4];
      mesh(crystal, xx, yy, 1, 0.16 * sin(a * Math.PI), co).rotation.set(
        u,
        u,
        a * 6,
      );
      glow(xx, yy, 0.44, co, strength * 0.76);
    }
    if (id === "tithe")
      ray(
        [
          [src, 0],
          [src + dir * 12 * ease((t - 0.34) * 3), 0],
        ],
        ink,
        0.17 * strength,
      );
    if (id === "pact") glow(src, 0, 2, "#7abaff", strength * t);
  }
  if (kind === "row") {
    const yy = 0.47,
      xx = dir * (ease((t - 0.17) * 1.43) * 7.52 - 3.76);
    line(
      [
        [-3.76, yy],
        [3.76, yy],
      ],
      ink,
      0.94,
      strength * 0.29,
    );
    ray(
      [
        [-dir * 3.76, yy],
        [xx, yy],
      ],
      ink,
      0.18,
      strength,
    );
    glow(xx, yy, 1.45, ink, strength);
    for (let i = 0; i < 8; i++) {
      const at = dir * (i - 3.5) * 0.94;
      if (dir * (xx - at) > 0) {
        const q = clamp(
          (t - 0.17 - (1 - pow(1 - (i + 0.5) / 8, 1 / 3)) * 0.7) / 0.39,
        );
        burst(at, yy, q, ink, 0.5, true);
      }
    }
  }
  if (kind === "ignite" || kind === "raise") {
    const raising = kind === "raise",
      u = raising ? -1.41 : -0.47,
      v = -0.47;
    const r = 0.46 + sin(t * Math.PI) * 0.78;
    seal(u, v, r * 1.35, ink, strength, t * 3);
    glow(u, v, r * 2, ink, 0.67 * strength);
    c.globalCompositeOperation = "source-over";
    c.globalAlpha = 1;
    const s = skull.width / 8;
    c.drawImage(
      skull,
      s * (raising ? (t < 0.38 ? 3 : 4) : t < 0.38 ? 4 : 7),
      0,
      s,
      s,
      u - r,
      v - r,
      r * 2,
      r * 2,
    );
    c.globalCompositeOperation = "lighter";
    burst(u, v, hit, ink, 0.78);
  }
  renderer.render(world, camera);
}
function update() {
  const t = clamp(position);
  clock.value = Math.round(t * 1000);
  $("output").textContent =
    Math.round(t * current[3]) + " / " + current[3] + " ms";
  pause.textContent = playing ? "Pause" : t === 1 ? "Play" : "Resume";
  draw(t);
}
function step(now) {
  if (!playing) return;
  if (previous)
    position += ((now - previous) * Number($("#speed").value)) / current[3];
  previous = now;
  if (position >= 1) {
    if (!$("#loop").checked) {
      position = 1;
      playing = false;
    } else if (position > 1 + 350 / current[3]) position = 0;
  }
  update();
  if (playing) frame = requestAnimationFrame(step);
}
function play(reset) {
  if (caster.selectedIndex !== 1) {
    const img = $("#ally img");
    img.src = art[caster.value.toLowerCase()];
    img.alt = caster.value;
    $("#ally span").textContent = caster.value;
  }
  cancelAnimationFrame(frame);
  previous = 0;
  if (reset || position >= 1) position = 0;
  playing = true;
  update();
  frame = requestAnimationFrame(step);
}
$("#replay").onclick = () => play(true);
caster.onchange = () => play(true);
pause.onclick = () => {
  if (playing) {
    playing = false;
    cancelAnimationFrame(frame);
    update();
  } else play(false);
};
clock.oninput = () => {
  playing = false;
  cancelAnimationFrame(frame);
  position = Number(clock.value) / 1000;
  update();
};
$("#loop").onchange = () => {
  if ($("#loop").checked && !playing) play(false);
};
function resize() {
  const w = Math.round(Math.min(1800, stage.clientWidth * devicePixelRatio)),
    h = Math.round(w * 0.55);
  renderer.setSize(w, h, false);
  overlay.width = w;
  overlay.height = h;
  c.setTransform(w / 16, 0, 0, h / 8.8, w / 2, h / 2);
  c.lineCap = "round";
  c.lineJoin = "round";
  update();
}
menu("effects");
select(current, false);
resize();
new ResizeObserver(resize).observe(stage);
skull.onload = update;
