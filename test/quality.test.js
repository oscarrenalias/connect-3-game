import { test, expect } from "vitest";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { join } from "node:path";
test("lint rejects invalid code and formatting converges", () => {
  const dir = mkdtempSync("lint-fixture-");
  const file = join(dir, "fixture.js");
  const tool = (name, ...args) =>
    spawnSync(process.execPath, [
      "node_modules/" +
        name +
        "/bin/" +
        name +
        (name === "prettier" ? ".cjs" : ".js"),
      ...args,
      file,
    ]).status;
  try {
    writeFileSync(file, "missingFunction()");
    expect(tool("eslint")).toBe(1);
    writeFileSync(file, "export const good=  42");
    expect(tool("prettier", "--check")).toBe(1);
    expect(tool("prettier", "--write")).toBe(0);
    expect(tool("prettier", "--check")).toBe(0);
    expect(tool("eslint")).toBe(0);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}, 30000);
