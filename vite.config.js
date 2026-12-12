import { defineConfig } from "vite";
// Embed the checked-out revision in the document served with this bundle.
const revision = process.env.GITHUB_SHA ?? "local";
if (!/^(local|[0-9a-f]{40})$/.test(revision))
  throw Error("Invalid build revision");
export default defineConfig({
  plugins: [
    {
      name: "build-revision",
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
