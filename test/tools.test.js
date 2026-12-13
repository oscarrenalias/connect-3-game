import { test, expect } from "vitest";
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import sharp from "sharp";
test("asset CLI builds deterministic padded textures and rejects invalid definitions", async () => {
  const dir = mkdtempSync(join(tmpdir(), "art-")),
    file = join(dir, "spec.json");
  try {
    const spec = JSON.parse(readFileSync("tools/art.json"));
    const run = (data) => {
      writeFileSync(file, JSON.stringify(data));
      return spawnSync(process.execPath, ["tools/assets.js"], {
        env: { ...process.env, ART_OUT: dir, ART_SPEC: file },
      }).status;
    };
    expect(run(spec)).toBe(0);
    const first = readFileSync(join(dir, "manifest.json"), "utf8");
    expect(run(spec)).toBe(0);
    expect(readFileSync(join(dir, "manifest.json"), "utf8")).toBe(first);
    const { insignia, hashes } = JSON.parse(first);
    for (const name of ["combat", "elite", "merchant", "camp", "boss"]) {
      const file = "node-" + name + ".webp";
      expect(hashes[file]).toBeTruthy();
      expect(await sharp(join(dir, file)).metadata()).toMatchObject({
        width: 70,
        height: 70,
      });
    }
    expect(await sharp(join(dir, "gauntlet.webp")).metadata()).toMatchObject({
      width: 1024,
      height: 1536,
    });
    expect(Object.keys(insignia)).toEqual(spec.insignia);
    for (const file of Object.values(insignia)) {
      expect(await sharp(join(dir, file)).metadata()).toMatchObject({
        width: 144,
        height: 144,
        hasAlpha: true,
      });
      expect(hashes[file]).toBeTruthy();
    }
    expect(await sharp(join(dir, "frame.webp")).metadata()).toMatchObject({
      width: 720,
      height: 720,
      hasAlpha: true,
    });
    expect(hashes["cathedral.webp"]).toBeTruthy();
    expect(
      run({ ...spec, insignia: spec.insignia.map(() => "seal") }),
    ).not.toBe(0);
    const atlas = await sharp(join(dir, "tiles.png")).raw().toBuffer();
    for (let i = 0; i < 8; i++)
      expect(atlas[(88 * 1408 + i * 176) * 4 + 3]).toBe(0);
    expect(run({ ...spec, states: ["idle"] })).not.toBe(0);
    expect(
      run({ ...spec, tiles: spec.tiles.map(() => spec.tiles[0]) }),
    ).not.toBe(0);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}, 30000);
test("simulation CLI reports failures and replays a sample", () => {
  const dir = mkdtempSync(join(tmpdir(), "sim-"));
  try {
    const run = (n) =>
      spawnSync(
        process.execPath,
        [process.cwd() + "/tools/simulate.js", "3", String(n)],
        { cwd: dir },
      ).status;
    expect(run(1)).not.toBe(0);
    expect(
      JSON.parse(readFileSync(join(dir, "reports/failure.json"))).seed,
    ).toBe(0);
    expect(run(2000)).toBe(0);
    const report = JSON.parse(
      readFileSync(join(dir, "reports/simulation.json")),
    );
    expect(Object.keys(report.casts)).toHaveLength(8);
    expect(report.meanCasts).toBeGreaterThan(0);
    expect(report.wins[0] + report.wins[1]).toBe(3);
    expect(report.firstWins[0]).toBeLessThanOrEqual(2);
    expect(report.firstWins[1]).toBeLessThanOrEqual(1);
    const results = JSON.parse(
      readFileSync(join(dir, "reports/encounters.json")),
    );
    expect(results).toHaveLength(25);
    for (const id of ["warden", "witch", "revenant", "demon", "frost"]) {
      const rows = results.filter((row) => row.id === id);
      expect(rows.map((r) => r.level)).toEqual([1, 1, 5, 10, 20]);
      expect(rows.filter((r) => r.swapsOnly)).toHaveLength(1);
      for (const r of rows) {
        expect(r.count).toBe(1);
        expect(r.p95).toEqual(r.max);
        expect(r.meanTurns).toBeGreaterThan(0);
        expect(r.blockedPerFight).toBeGreaterThanOrEqual(0);
        expect(r.shieldUptimePct).toBeLessThanOrEqual(100);
        if (id === "revenant") expect(r.consecutive).toBe(0);
      }
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
