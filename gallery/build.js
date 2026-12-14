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
await writeFile(
  "Spell-Gallery.html",
  html.replace(
    "<!-- bundle -->",
    () =>
      `<!-- ${license} --><script>window.galleryData=${JSON.stringify({ art, catalog })};${output[0].code.replaceAll("</script", "<\\/script")}</script>`,
  ),
);
