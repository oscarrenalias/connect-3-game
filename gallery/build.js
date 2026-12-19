import { examples } from "./outcomes.js";
import { all, spellFamily } from "../src/spell-art.js";
import { rolldown } from "rolldown";
import { readFile, writeFile } from "node:fs/promises";
import sharp from "sharp";
import { spells } from "../src/abilities.js";
const bundle = await rolldown({ input: "gallery/show.js" });
const { output } = await bundle.generate({ format: "iife", minify: true });
await bundle.close();
const art = {};
for (const [key, file, w] of [
  ...["mara", "cael", "rhea", "orin"].map((id) => [id, id + "-idle.webp", 320]),
  ["king", "host-8.webp", 320],
  ["sky", "cathedral.webp", 1280],
  ["tiles", "tiles.png", 704],
]) {
  const data = await sharp("public/art/" + file)
    .resize({ width: w, withoutEnlargement: true })
    .webp({ quality: 86 })
    .toBuffer();
  art[key] = "data:image/webp;base64," + data.toString("base64");
}
const html = await readFile("gallery/layout.html", "utf8");
const license = await readFile("node_modules/three/LICENSE", "utf8");
const catalog = Object.entries(spells).map(([id, { name, description }]) => ({
  id,
  name,
  description,
}));
const previews = {};
for (const [kind] of all) previews["study-" + kind] = examples(kind);
for (const { id } of catalog) previews[id] = examples(spellFamily(id), id);
const clips = {};
for (const { cast, end } of Object.values(previews).flat()) {
  for (const id of [cast, ...end]) {
    if (!id || clips[id]) continue;
    const wav = await readFile("public/sfx/" + id + ".wav");
    clips[id] = "data:audio/wav;base64," + wav.toString("base64");
  }
}
// Keep attribution in the standalone download even when the docs are offline.
const doc = await readFile("docs/design/m10-audio.md", "utf8");
const credits = doc
  .split("\n")
  .filter((line) => line.startsWith("| `") && line.includes(".wav`"))
  .map(
    (line) =>
      "<li>" +
      line
        .split("|")
        .slice(1, 5)
        .join(" · ")
        .replaceAll("`", "")
        .replace(/\[([^\]]+)\]\((https:[^)]+)\)/g, '<a href="$2">$1</a>') +
      "</li>",
  )
  .join("");
for (const id of Object.keys(clips))
  if (!credits.includes(id + ".wav")) throw Error("Missing credit for " + id);
await writeFile(
  "Spell-Gallery.html",
  html
    .replace("<!-- credits -->", () => credits)
    .replace(
      "<!-- bundle -->",
      () =>
        `<!-- ${license} --><script>window.galleryData=${JSON.stringify({ art, catalog, previews, clips })};${output[0].code.replaceAll("</script", "<\\/script")}</script>`,
    ),
);
