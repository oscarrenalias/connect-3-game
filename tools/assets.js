import { heirlooms } from "../src/living.js";
import { treasures } from "../src/run.js";
import { statuses } from "../src/status.js";
import { relics } from "../src/relics.js";
import sharp from "sharp";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { tiles } from "../src/engine.js";
const out = process.env.ART_OUT || "public/art";
const source = "assets/tiles.png";
const bytes = await readFile(source);
const hash = (b) => createHash("sha256").update(b).digest("hex");
const data = JSON.parse(
  await readFile(process.env.ART_SPEC || "tools/art.json", "utf8"),
);
const { width, height } = await sharp(bytes).metadata();
const manifest = {
  source,
  sourceHash: hash(bytes),
  tiles: {},
  portraits: [],
  hashes: {},
  credit: data.credit,
};
const files = {};
for (const size of [32, 180, 192, 512]) {
  files[`icon-${size}.png`] = await sharp("assets/app-icon.webp")
    .resize(size, size)
    .removeAlpha()
    .png()
    .toBuffer();
}
const entries = [];
const crop = async (file, key, left, top, width, height, size) => {
  files[key + ".webp"] = await sharp("assets/" + file + ".png")
    .extract({ left, top, width, height })
    .resize(size)
    .webp({ quality: 91 })
    .toBuffer();
};
for (const [name, count, cols] of [
  ["living", 12, 3],
  ["heirlooms", 16, 4],
]) {
  const portraits = name === "living",
    w = portraits ? 362 : 313,
    ys = portraits ? [0, 362, 724, 1086, 1448] : [0, 292, 598, 900, 1254];
  for (let i = 0; i < count; i++) {
    const y = Math.floor(i / cols),
      key = portraits ? "host-" + (9 + i) : "mark-" + Object.keys(heirlooms)[i];
    files[key + ".webp"] = await sharp("assets/" + name + ".webp")
      .extract({
        left: (i % cols) * w + 3,
        top: ys[y] + 3,
        width: w - 6,
        height: ys[y + 1] - ys[y] - 6,
      })
      .resize(portraits ? 356 : 144)
      .webp({ quality: 91 })
      .toBuffer();
  }
}
for (let i = 0; i < 9; i++) {
  await crop(
    "host",
    "host-" + i,
    (i % 3) * 418 + 4,
    Math.floor(i / 3) * 418 + 4,
    410,
    410,
    410,
  );
  const y = Math.floor(i / 3);
  await crop(
    "treasures",
    "mark-" + Object.keys(treasures)[i],
    (i % 3) * 418,
    [0, 389, 786][y],
    418,
    [389, 397, 468][y],
    144,
  );
}
for (let i = 0; i < 6; i++)
  await crop(
    "lands",
    "land-" + i,
    (i % 2) * 792 + 9,
    Math.floor(i / 2) * 324 + 10,
    774,
    267,
    1024,
  );
await crop("stops", "camp", 445, 591, 570, 303, 820);
await crop("stops", "merchant", 12, 87, 998, 209, 1024);
await crop("stops", "throne", 8, 1045, 1008, 481, 1200);
const ember = await readFile("assets/ember.png");
manifest.emberHash = hash(ember);
if (data.tiles.length !== 7 || new Set(data.tiles.map((x) => x[0])).size !== 7)
  throw Error("Missing or duplicate tile ID");
for (const [i, [id, x, y]] of [...data.tiles, ["E", 0, 0]].entries()) {
  if (
    !tiles.includes(id) ||
    id.length !== 1 ||
    x < 0 ||
    x > 3 ||
    y < 0 ||
    y > 1
  )
    throw Error("Invalid tile");
  const w = Math.floor(width / 4),
    h = Math.floor(height / 2);
  const input = await (
    id === "E"
      ? sharp(ember)
      : sharp(bytes).extract({ left: x * w, top: y * h, width: w, height: h })
  )
    .resize(160, 160, { fit: "contain", background: "#00000000" })
    .png()
    .toBuffer();
  const { channels } = await sharp(input).stats();
  if (channels[3].min !== 0 || channels[3].max !== 255)
    throw Error("Invalid transparency");
  const left = i * 176 + 8;
  entries.push({ input, left, top: 8 });
  manifest.tiles[id] = { x: left, y: 8, w: 160, h: 160, anchor: [0.5, 0.5] };
}
files["tiles.png"] = await sharp({
  create: {
    width: tiles.length * 176,
    height: 176,
    channels: 4,
    background: "#00000000",
  },
})
  .composite(entries)
  .png()
  .toBuffer();
if (data.people.length !== 2) throw Error("Missing portrait");
for (const [id, rect] of data.people) {
  const map = {};
  for (const state of ["idle", "hit", "wounded", "defeated"]) {
    const filename = id + "-" + state + ".webp";
    if (!data.states.includes(state)) throw Error("Missing state " + state);
    const art = sharp("assets/portraits.png").extract({
      left: data.states.indexOf(state) * 384 + 3,
      top: rect * 512 + 3,
      width: 378,
      height: 506,
    });
    files[filename] = await art
      .resize(378, 506)
      .webp({ quality: 92 })
      .toBuffer();
    map[state] = filename;
  }
  manifest.portraits.push(map);
}
manifest.cael = {};
for (const [i, state] of ["idle", "hit", "wounded", "defeated"].entries()) {
  const name = "cael-" + state + ".webp";
  files[name] = await sharp("assets/cael.webp")
    .extract({
      left: (i % 2) * 768 + 195,
      top: Math.floor(i / 2) * 512 + 3,
      width: 378,
      height: 506,
    })
    .webp({ quality: 92 })
    .toBuffer();
  manifest.cael[state] = name;
}
for (const [row, id] of ["rhea", "orin"].entries()) {
  manifest[id] = {};
  for (const [col, state] of ["idle", "hit", "wounded", "defeated"].entries()) {
    const name = id + "-" + state + ".webp";
    files[name] = await sharp("assets/champions.webp")
      .extract({
        left: col * 384 + 3,
        top: row * 512 + 3,
        width: 378,
        height: 506,
      })
      .webp({ quality: 92 })
      .toBuffer();
    manifest[id][state] = name;
  }
}
files["hall.webp"] = await sharp("assets/hall.png")
  .resize(1600)
  .webp({ quality: 88 })
  .toBuffer();
manifest.enemies = {};
for (const [i, id] of ["witch", "revenant", "demon", "frost"].entries()) {
  const filename = id + ".webp";
  files[filename] = await sharp("assets/foes.png")
    .extract({
      left: (i % 2) * 627 + 5,
      top: Math.floor(i / 2) * 627 + 5,
      width: 617,
      height: 617,
    })
    .resize(500)
    .webp({ quality: 92 })
    .toBuffer();
  manifest.enemies[id] = filename;
}
const required = [...Object.keys(relics), ...Object.keys(statuses), "socket"];
if (
  data.insignia?.length !== required.length ||
  !required.every((id) => data.insignia.includes(id))
)
  throw Error("Missing or duplicate insignia");
const sheet = "assets/insignia.png";
const info = await sharp(sheet).metadata();
if (info.width !== 1254 || info.height !== 1254 || !info.hasAlpha)
  throw Error("Invalid insignia master");
manifest.insignia = {};
for (const [i, id] of data.insignia.entries()) {
  const x = i % 4,
    y = Math.floor(i / 4);
  const left = Math.round((x * info.width) / 4),
    top = Math.round((y * info.height) / 4);
  const filename = "mark-" + id + ".webp";
  const sprite = sharp(sheet).extract({
    left,
    top,
    width: Math.floor(info.width / 4),
    height: Math.floor(info.height / 4),
  });
  files[filename] = await sprite
    .resize(144)
    .webp({ quality: 94, alphaQuality: 100 })
    .toBuffer();
  const alpha = (await sharp(files[filename]).stats()).channels[3];
  if (!alpha || alpha.min !== 0 || alpha.max < 250)
    throw Error("Invalid sprite " + id);
  manifest.insignia[id] = filename;
}
files["cathedral.webp"] = await sharp("assets/cathedral.png")
  .webp({ quality: 88 })
  .toBuffer();
files["frame.webp"] = await sharp("assets/frame.png")
  .extract({ left: 75, top: 10, width: 1104, height: 1234 })
  .resize(720, 720, { fit: "fill" })
  .webp({ quality: 95 })
  .toBuffer();
files["sun.webp"] = await sharp(sheet)
  .extract({ left: 50, top: 29, width: 226, height: 221 })
  .resize(144, 144, { fit: "fill" })
  .webp({ quality: 94 })
  .toBuffer();
files["gauntlet.webp"] = await sharp("assets/gauntlet.png")
  .resize(1024, 1536)
  .webp({ quality: 91 })
  .toBuffer();
for (const [key, x] of Object.entries({
  combat: 106,
  elite: 299,
  merchant: 459,
  camp: 674,
  boss: 850,
})) {
  files["node-" + key + ".webp"] = await sharp("docs/concept/gauntlet.png")
    .extract({ left: x - 35, top: 1398, width: 70, height: 70 })
    .webp({ quality: 97 })
    .toBuffer();
}
for (const [name, b] of Object.entries(files)) manifest.hashes[name] = hash(b);
if (!process.argv.includes("--validate")) {
  await mkdir(out, { recursive: true });
  for (const [name, b] of Object.entries(files))
    await writeFile(out + "/" + name, b);
  await writeFile(out + "/manifest.json", JSON.stringify(manifest, null, 2));
}
