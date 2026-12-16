import { createHash } from "node:crypto";
import { readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join, sep } from "node:path";

const digest = (data) => createHash("sha256").update(data).digest("base64");

// Include lazy chunks and public files, even when their URLs never change.
export function writeWorker(dir) {
  const files = {};
  for (const file of readdirSync(dir, { recursive: true }).sort()) {
    const path = join(dir, file);
    if (file === "sw.js" || !statSync(path).isFile()) continue;
    files[file.split(sep).join("/")] = "sha256-" + digest(readFileSync(path));
  }
  const worker = readFileSync("src/sw.js", "utf8");
  const index = JSON.stringify(files);
  writeFileSync(
    join(dir, "sw.js"),
    `const release = "${digest(index + worker)}";\nconst files = ${index};\n${worker}`,
  );
}
