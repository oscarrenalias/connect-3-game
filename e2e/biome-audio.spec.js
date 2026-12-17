import { test, expect } from "@playwright/test";
import { spells } from "../src/abilities.js";
import { generateMap } from "../src/gauntlet.js";
import { checkpoint, enter, newRun } from "../src/run.js";

const scenes = [
  ["Ashen Village", "village", 48.875011],
  ["Blackwood", "blackwood", 25.61161],
  ["Forgotten Cemetery", "cemetery", 86.393741],
  ["Sunken Abbey", "abbey", 136.974331],
  ["Frozen Pass", "pass", 142.220792],
  ["Obsidian Keep", "keep", 41.55],
];

async function probeAudio(page) {
  // Observe real buffer playback and its output bus in the browser.
  await page.addInitScript(() => {
    const Context = window.AudioContext || window.webkitAudioContext;
    const initialStart = AudioBufferSourceNode.prototype.start;
    const initialStop = AudioBufferSourceNode.prototype.stop;
    const initialConnect = AudioNode.prototype.connect;
    const active = new Set();
    let output, current;
    const probe = (window.musicProbe = { loops: [], maxVoices: 0 });
    AudioNode.prototype.connect = function (target, ...args) {
      if (
        target === this.context.destination &&
        this.context instanceof Context
      ) {
        output = this.context.createAnalyser();
        initialConnect.call(this, output);
      }
      return initialConnect.call(this, target, ...args);
    };
    AudioBufferSourceNode.prototype.start = function (
      when = 0,
      offset = 0,
      ...args
    ) {
      if (this.loop) {
        active.add(this);
        probe.maxVoices = Math.max(probe.maxVoices, active.size);
        current = this;
        probe.loops.push({
          duration: (this.loopEnd || this.buffer.duration) - this.loopStart,
          loopStart: this.loopStart,
          offset,
          start: Math.max(when, this.context.currentTime),
        });
      }
      return initialStart.call(this, when, offset, ...args);
    };
    AudioBufferSourceNode.prototype.stop = function (...args) {
      active.delete(this);
      return initialStop.apply(this, args);
    };
    probe.active = () => active.size;
    probe.time = () => current?.context.currentTime ?? 0;
    probe.peak = () => {
      if (!output) return 0;
      const samples = new Float32Array(output.fftSize);
      output.getFloatTimeDomainData(samples);
      return Math.max(...samples.map(Math.abs));
    };
  });
}

function fightIn(region) {
  const run = newRun(90);
  const rows = generateMap(run.seed);
  function pathTo(nodes) {
    for (const node of nodes) {
      if (
        node.region === region &&
        ["Combat", "Elite", "Boss"].includes(node.type)
      )
        return [node.id];
      const tail = pathTo(node.next);
      if (tail) return [node.id, ...tail];
    }
    return null;
  }
  const route = pathTo(rows[0]);
  run.path = route.slice(0, -1);
  enter(run, route.at(-1));
  return run;
}

async function openFight(page, run) {
  await page.goto("/");
  await page.evaluate(
    (snapshot) => localStorage.setItem("gauntlet.v1", JSON.stringify(snapshot)),
    run,
  );
  await page.goto("/?run&speed=0&delay=60000");
  await expect(page.locator("#cells button")).toHaveCount(64);
}

const loops = (page) => page.evaluate(() => window.musicProbe.loops);
const active = (page) => page.evaluate(() => window.musicProbe.active());
const peak = (page) => page.evaluate(() => window.musicProbe.peak());

test.describe("Gauntlet music", () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 660 } });

  for (const [region, file, duration] of [
    ...scenes,
    ["Hollow Throne", "keep", 41.55],
  ]) {
    test(
      region + " plays its bundled track with no encounter mixer",
      async ({ page }) => {
        await probeAudio(page);
        await openFight(page, fightIn("The " + region));
        const localTrack = page.waitForResponse((response) =>
          new URL(response.url()).pathname.endsWith("/music/" + file + ".mp3"),
        );
        const menu = page.getByRole("button", { name: "Menu", exact: true });
        await menu.tap();
        expect((await localTrack).ok()).toBe(true);
        await expect.poll(() => loops(page)).toHaveLength(1);
        expect((await loops(page))[0].duration).toBeCloseTo(duration, 2);
        await expect.poll(() => peak(page)).toBeGreaterThan(0.001);
        await expect(page.locator(".audio-controls")).toHaveCount(0);
        await expect.poll(() => active(page)).toBe(1);
      },
    );
  }

  test("entering from the map starts music without a board tap", async ({
    page,
  }) => {
    await probeAudio(page);
    await page.goto("/?run&seed=90&speed=0&delay=60000");
    await page.locator(".stop.available").first().tap();
    await expect(page.locator("#cells button")).toHaveCount(64);
    await expect
      .poll(async () => (await loops(page)).at(-1)?.duration)
      .toBeCloseTo(scenes[0][2], 2);
    await expect.poll(() => peak(page)).toBeGreaterThan(0.001);
    expect(await page.evaluate(() => window.musicProbe.maxVoices)).toBe(1);
  });

  test("a saved defeat and retry share one biome loop", async ({ page }) => {
    await probeAudio(page);
    const run = fightIn("The Ashen Village");
    const board = run.battle;
    board.phase = "over";
    board.actor = board.winner = 1;
    board.fighters[0].hp = 0;
    checkpoint(run, board);
    await openFight(page, run);
    await page.locator("#verdict").tap();
    await expect.poll(() => peak(page)).toBeGreaterThan(0.001);
    await page.getByRole("button", { name: "Retry", exact: true }).tap();
    await expect(page.locator("#board")).toHaveAttribute("data-phase", "ready");
    expect(await loops(page)).toHaveLength(1);
    expect(await active(page)).toBe(1);
  });

  test("the same loop survives the level-up sheet until return to map", async ({
    page,
  }) => {
    await probeAudio(page);
    const run = fightIn("The Ashen Village");
    run.battle.fighters[1].hp = 1;
    Object.assign(run.battle.fighters[0], spells.smite.cost, { P: 100 });
    await openFight(page, run);
    await page.locator("#cells button").nth(2).tap();
    await expect.poll(() => loops(page)).toHaveLength(1);
    const smite = page.locator("article").first().locator("[data-spell=smite]");
    await smite.tap();
    await smite.tap();
    const later = page.getByText("Decide later");
    await expect(later).toBeVisible();
    expect(await active(page)).toBe(1);
    expect(await loops(page)).toHaveLength(1);
    await later.tap();
    await expect(page.locator(".atlas")).toBeVisible();
    await expect
      .poll(async () => (await loops(page)).at(-1)?.duration)
      .toBeCloseTo(64, 2);
    await page.locator(".stop.available.combat").first().tap();
    await expect(page.locator("#cells button")).toHaveCount(64);
    await expect.poll(() => loops(page)).toHaveLength(3);
    await expect(page.locator("#spell-tip")).toHaveCount(1);
  });

  test("a board turn keeps the Village loop and victory restores A Small Fire Will Do on the map", async ({
    page,
  }) => {
    await probeAudio(page);
    const run = fightIn("The Ashen Village");
    run.hero.level = 20;
    run.hp = run.battle.fighters[0].hp = run.battle.fighters[0].max = 78;
    run.battle.fighters[1].hp = 1;
    Object.assign(run.battle.fighters[0], spells.smite.cost);
    await openFight(page, run);
    const cell = (i) => page.locator("#cells button").nth(i);
    await cell(2).tap();
    await expect.poll(() => loops(page)).toHaveLength(1);
    await cell(3).tap();
    await expect(page.locator("#board")).toHaveAttribute("data-turn", "2");
    expect(await loops(page)).toHaveLength(1);

    // Reopen the settled fixture with enough mana for a finishing spell.
    await page.evaluate(
      (snapshot) =>
        localStorage.setItem("gauntlet.v1", JSON.stringify(snapshot)),
      run,
    );
    await page.reload();
    await cell(2).tap();
    await expect.poll(() => loops(page)).toHaveLength(1);
    const smite = page.locator("article").first().locator("[data-spell=smite]");
    await smite.tap();
    await smite.tap();
    await expect(page.locator("#verdict")).toHaveText("Victory");
    await expect.poll(() => active(page)).toBe(1);
    expect(await loops(page)).toHaveLength(1);
    await page.getByRole("button", { name: "Return to map" }).tap();
    await expect(
      page.getByRole("region", { name: "Gauntlet route" }),
    ).toBeVisible();
    await expect.poll(() => loops(page)).toHaveLength(2);
    expect((await loops(page))[1].duration).toBeCloseTo(64, 2);
    await expect.poll(() => peak(page)).toBeGreaterThan(0.002);
  });
});

test("sampler crosses all six loop joins and plays Eclipse over the selected Keep track", async ({
  page,
}) => {
  test.setTimeout(60000);
  await probeAudio(page);
  await page.goto("/Audio-Sampler.html");
  const status = page.locator("#playback");
  const join = page.getByRole("button", { name: "Preview loop join" });
  for (const [name, , duration] of scenes) {
    await page.getByRole("button", { name, exact: true }).click();
    await expect(status).toHaveText(name + " · looping");
    await join.click();
    await expect(status).toHaveText(name + " · looping");
    const [{ loopStart, offset, start }] = (await loops(page)).slice(-1);
    expect(offset - loopStart).toBeCloseTo(duration - 2, 2);
    await expect
      .poll(() => page.evaluate(() => window.musicProbe.time()))
      .toBeGreaterThan(start + 2.06);
    await expect.poll(() => peak(page)).toBeGreaterThan(0.001);
    if (name === "Ashen Village") {
      const current = (await loops(page)).length;
      await page.getByRole("button", { name: "Cascade", exact: true }).click();
      await expect(status).toHaveText("Ashen Village · looping / Cascade");
      await expect.poll(() => peak(page)).toBeGreaterThan(0.002);
      await expect(status).toHaveText("Ashen Village · looping");
      expect(await loops(page)).toHaveLength(current);
    }
  }
  const before = (await loops(page)).length;
  await page.getByRole("button", { name: "Eclipse over music" }).click();
  await expect(status).toHaveText(
    "Obsidian Keep · looping / Eclipse over music",
  );
  await expect(status).toHaveText("Obsidian Keep · looping", {
    timeout: 10000,
  });
  expect(await loops(page)).toHaveLength(before);
  expect(await page.evaluate(() => window.musicProbe.maxVoices)).toBe(1);
});
