import { writeWorker } from "./tools/worker.js";
import { readFileSync } from "node:fs";
import { defineConfig } from "vite";
// Embed the checked-out revision in the document served with this bundle.
const revision = process.env.GITHUB_SHA ?? "local";
if (!/^(local|[0-9a-f]{40})$/.test(revision))
  throw Error("Invalid build revision");
export default defineConfig({
  build: { rolldownOptions: { input: ["index.html", "Audio-Sampler.html"] } },
  plugins: [
    {
      name: "build-revision",
      writeBundle({ dir }) {
        writeWorker(dir);
      },
      generateBundle() {
        this.emitFile({
          type: "asset",
          fileName: "Spell-Gallery.html",
          source: readFileSync("Spell-Gallery.html"),
        });
      },
      transformIndexHtml() {
        return [
          {
            tag: "meta",
            attrs: { name: "build-revision", content: revision },
            injectTo: "head-prepend",
          },
        ];
      },
    },
  ],
});
