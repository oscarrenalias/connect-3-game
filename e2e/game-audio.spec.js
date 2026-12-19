import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { test, expect } from "@playwright/test";
import { equip, spells } from "../src/abilities.js";
import { encounter, newHero } from "../src/progression.js";
import { start } from "../src/engine.js";
import { buildWorld } from "../src/world.js";

async function observeAudio(page) {
  // Observe the browser's real Web Audio nodes, leaving synthesis and output intact.
  await page.addInitScript(() => {
    const Context = window.AudioContext || window.webkitAudioContext;
    const oscillator = Context.prototype.createOscillator;
    const startBuffer = AudioBufferSourceNode.prototype.start;
    const connect = AudioNode.prototype.connect;
    const probe = (window.audioProbe = {
      tones: [],
      loops: [],
      shots: [],
      phases: [],
      effects: [],
      galleryPeak: 0,
      ended: [],
    });
    let output;
    probe.peak = () => {
      if (!output) return 0;
      const samples = new Float32Array(output.fftSize);
      output.getFloatTimeDomainData(samples);
      return Math.max(...samples.map(Math.abs));
    };
    AudioNode.prototype.connect = function (target, ...args) {
      if (
        target === this.context.destination &&
        this.context instanceof Context
      ) {
        output = this.context.createAnalyser();
        connect.call(this, output);
        if (location.pathname.endsWith("/Spell-Gallery.html")) {
          // A first WebGL frame can hold up the driver longer than a whole
          // swish. Retain audio history and measure it inside the page.
          output.fftSize = 32768;
          const timer = setInterval(() => {
            probe.galleryPeak = Math.max(probe.galleryPeak, probe.peak());
            if (probe.galleryPeak > 0.001) clearInterval(timer);
          }, 30);
        }
      }
      return connect.call(this, target, ...args);
    };
    Context.prototype.createOscillator = function () {
      const node = oscillator.call(this);
      const tune = node.frequency.setValueAtTime.bind(node.frequency);
      const play = node.start.bind(node);
      let pitch;
      node.frequency.setValueAtTime = (frequency, when) => {
        pitch = Math.round(frequency);
        return tune(frequency, when);
      };
      node.start = (...args) => {
        probe.tones.push(pitch);
        return play(...args);
      };
      return node;
    };
    AudioBufferSourceNode.prototype.start = function (...args) {
      // Synthetic board noise is mono. The approved recordings are stereo.
      if (!this.loop && this.buffer.numberOfChannels === 2) {
        const duration = Math.round(this.buffer.duration * 1000);
        probe.shots.push(duration);
        probe.effects.push(
          document.querySelector(".combat-art")?.dataset.effect,
        );
        probe.phases.push(document.querySelector("#time")?.value);
        const start = this.context.currentTime;
        this.addEventListener("ended", () =>
          probe.ended.push(this.context.currentTime - start),
        );
      }
      if (this.loop) {
        const samples = this.buffer.getChannelData(0);
        probe.loops.push({
          duration: this.buffer.duration,
          fingerprint: Array.from({ length: 64 }, (_, i) =>
            Math.round(10000 * samples[Math.floor((i * samples.length) / 64)]),
          ),
        });
      }
      return startBuffer.apply(this, args);
    };
  });
}
const tile = (page, index) => page.locator("#cells button").nth(index);
const tones = (page) => page.evaluate(() => window.audioProbe.tones);

test("only an accepted swap plays the board cues and the cascade rises with motion off", async ({
  page,
}) => {
  await observeAudio(page);
  await page.goto("/?seed=0&speed=0&delay=60000");
  const board = page.locator("#board");
  await expect(board).toHaveAttribute("data-turn", "1");
  await tile(page, 0).click();
  await tile(page, 1).click();
  await expect(board).toHaveAttribute("data-turn", "1");
  expect(await tones(page)).toEqual([]);
  expect(await shots(page)).toEqual([]);
  await tile(page, 11).click();
  await tile(page, 12).click();
  await expect(board).toHaveAttribute("data-turn", "2");
  await expect(page.locator("#status")).toContainText("Extra turn");
  await expect
    .poll(() => tones(page))
    .toEqual([238, 523, 784, 587, 880, 440, 587]);
  expect(await page.evaluate(() => window.audioProbe.loops)).toEqual([]);
});

test("a row clear plays its Ember burst without a swap or false match", async ({
  page,
}) => {
  await observeAudio(page);
  await page.goto("/?seed=1&debug&speed=0&delay=60000");
  const duel = equip(start(1, 40));
  Object.assign(duel.fighters[0], spells.judgment.cost);
  await page.fill("#json", JSON.stringify(duel));
  await page.click("#load");
  await page.keyboard.press("Escape");
  await page.click("[data-spell=judgment]");
  await tile(page, 24).click();
  await expect(page.locator("#board")).toHaveAttribute("data-turn", "2");
  expect(await tones(page)).toEqual([]);
  await expect
    .poll(async () => (await shots(page)).sort((a, b) => a - b))
    .toEqual([460, 1240]);
});

test.describe("phone audio", () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 660 } });

  test("only the main menu has two independent persistent audio switches", async ({
    page,
  }) => {
    await observeAudio(page);
    const loops = () => page.evaluate(() => window.audioProbe.loops);
    const peak = () => page.evaluate(() => window.audioProbe.peak());
    await page.goto("/");
    const controls = page.locator(".audio-controls");
    const effects = controls.getByRole("checkbox", { name: "Sounds" });
    const music = controls.getByRole("checkbox", { name: "Music" });
    await expect(controls.locator("input")).toHaveCount(2);
    await expect(effects).toBeChecked();
    await expect(music).toBeChecked();
    await effects.tap();
    await expect.poll(loops).toHaveLength(1);
    await expect.poll(peak).toBeGreaterThan(0.002);
    const [hall] = await loops();
    await page.getByRole("button", { name: "The Gauntlet", exact: true }).tap();
    await expect(page.locator(".atlas")).toBeVisible();
    await expect(controls).toHaveCount(0);
    await page.getByRole("link", { name: "Return to hall" }).tap();
    await expect(effects).not.toBeChecked();
    await expect.poll(loops).toEqual([hall]);
    await music.tap();
    await expect.poll(peak).toBeLessThan(0.0001);
    await page.reload();
    await expect(music).not.toBeChecked();
    await expect(effects).not.toBeChecked();
    await effects.tap();
    await expect(effects).toBeChecked();
    expect(await loops()).toEqual([]);
    await music.tap();
    await expect.poll(peak).toBeGreaterThan(0.002);
  });
});

test("a previous master mute disables both switches, including board cues", async ({
  page,
}) => {
  await observeAudio(page);
  await page.goto("/");
  await page.evaluate(() =>
    localStorage.setItem(
      "wardens-hall.audio.v1",
      JSON.stringify({ music: 52, effects: 68, muted: true }),
    ),
  );
  await page.reload();
  await expect(
    page.getByRole("checkbox", { name: "Sounds" }),
  ).not.toBeChecked();
  await expect(page.getByRole("checkbox", { name: "Music" })).not.toBeChecked();
  await page.goto("/?seed=0&speed=0&delay=60000");
  await tile(page, 11).click();
  await tile(page, 12).click();
  await expect(page.locator("#board")).toHaveAttribute("data-turn", "2");
  expect(await tones(page)).toEqual([]);
  await page.locator("#restart").click();
  await expect(page.locator(".audio-controls")).toHaveCount(0);
});

const shots = (page) => page.evaluate(() => window.audioProbe.shots);

async function loadDuel(page, state, query = "speed=0") {
  await page.goto("/?seed=0&debug&delay=60000&" + query);
  await page.fill("#json", JSON.stringify(state));
  await page.click("#load");
  await expect(page.locator("#notice")).toHaveText("Done");
  await page.keyboard.press("Escape");
}

async function swap(page, a, b) {
  await tile(page, a).click();
  await tile(page, b).click();
  await expect(page.locator("#board")).toHaveAttribute("data-turn", "2");
}

for (const [guard, hp, expected] of [
  [5, 40, [560]],
  [3, 40, []],
  [2, 39, [580]],
  [0, 37, [580]],
]) {
  test("three skulls against " + guard + " guard", async ({ page }) => {
    await observeAudio(page);
    const s = equip(start(0, 40));
    if (guard) s.fighters[1].statuses.aegis = guard;
    await loadDuel(page, s);
    await swap(page, 3, 11);
    await expect(page.locator(".life span").last()).toHaveText(hp + " / 40");
    const shield = page.locator("[data-status=aegis]");
    if (guard === 5)
      await expect(shield).toHaveAccessibleName("Aegis, 2 shield remaining");
    else await expect(shield).toHaveCount(0);
    await expect.poll(() => shots(page)).toEqual(expected);
  });
}

test("two Ember Skulls in one wave play one burst, two skull waves play two hits", async ({
  page,
}) => {
  await observeAudio(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await loadDuel(page, equip(start(20, 40)), "");
  await swap(page, 5, 6);
  await expect(page.locator("#entries")).toContainText("Ember Skull ×2");
  await expect.poll(() => shots(page)).toEqual([1240]);
  await loadDuel(page, equip(start(160, 40)), "");
  await swap(page, 51, 59);
  await expect(page.locator(".life span").last()).toHaveText("34 / 40");
  await expect.poll(() => shots(page)).toEqual([580, 580]);
});

test.describe("touch combat", () => {
  test.use({ hasTouch: true });
  test("Cinder stays silent on cancellation and rejection, then sounds on confirmation", async ({
    page,
  }) => {
    await observeAudio(page);
    const s = encounter(newHero("Cael", "cael"), "warden", 2);
    const cinder = page.locator("[data-spell=cinder]");
    await loadDuel(page, s);
    await cinder.tap();
    await expect(page.locator("#board")).toHaveAttribute("data-turn", "1");
    expect(await shots(page)).toEqual([]);
    s.fighters[0].R = 6;
    await loadDuel(page, s, "");
    await cinder.tap();
    await expect(cinder).toHaveAttribute("aria-pressed", "true");
    await page.keyboard.press("Escape");
    await cinder.tap();
    await expect(cinder).toHaveAttribute("aria-pressed", "true");
    expect(await shots(page)).toEqual([]);
    await cinder.tap();
    await expect(page.locator("[data-status=burn]")).toBeVisible();
    await expect.poll(() => shots(page)).toEqual([1420]);
  });
});

test("Sounds off silences combat even with Music enabled", async ({ page }) => {
  await observeAudio(page);
  await page.goto("/");
  await page.getByRole("checkbox", { name: "Sounds" }).uncheck();
  await expect(page.getByRole("checkbox", { name: "Music" })).toBeChecked();
  await loadDuel(page, equip(start(20, 40)));
  await swap(page, 5, 6);
  await expect(page.locator("#entries")).toContainText("Ember Skull ×2");
  expect(await shots(page)).toEqual([]);
  expect(await tones(page)).toEqual([]);
});

async function prepareRite(
  page,
  seed,
  id,
  remaining,
  guard = 0,
  muted = false,
) {
  await observeAudio(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const run = buildWorld({
    seed,
    id,
    plus: 0,
    hero: "mara",
    mode: "standard",
    level: 8,
    gold: 100,
    relics: [],
  });
  run.battle.actor = 1;
  run.battle.fighters[1].clock = remaining;
  if (guard) run.battle.fighters[0].statuses.aegis = guard;
  await page.goto("/");
  if (muted) await page.getByRole("checkbox", { name: "Sounds" }).uncheck();
  await page.evaluate(
    (r) => localStorage.setItem("gauntlet.v1", JSON.stringify(r)),
    run,
  );
  await page.clock.install();
  await page.goto("/?run&speed=0&delay=60000");

  await page.locator(".eclipse-clock").hover();
  await page.keyboard.press("a");
  await expect
    .poll(() => page.evaluate(() => window.audioProbe.loops.length))
    .toBeGreaterThan(0);
  expect(await shots(page)).not.toContain(4350);
}

test("Toll stays silent on an extra move and countdown", async ({ page }) => {
  await prepareRite(page, 101, "4-1", 2);
  for (const [status, count] of [
    ["Extra turn", "2"],
    ["Your turn", "1"],
  ]) {
    await page.clock.fastForward(60000);
    await expect(page.locator("#status")).toContainText(status);
    await expect(page.locator(".eclipse-clock")).toHaveAttribute(
      "data-remaining",
      count,
    );
    expect(await shots(page)).not.toContain(4350);
  }
});

for (const [seed, id, name, guard = 0, muted = false] of [
  [91, "4-1", "Toll"],
  [146, "4-1", "Toll", 5],
  [91, "4-1", "Toll", 0, true],
  [92, "5-0", "Briars"],
  [90, "12-1", "Caldera"],
  [97, "16-0", "Hatch"],
  [98, "16-0", "Rime"],
]) {
  test(`bell routing for ${name}, guard ${guard}, muted ${muted}`, async ({
    page,
  }) => {
    await prepareRite(page, seed, id, 1, guard, muted);
    await page.clock.fastForward(60000);
    await expect(page.locator("#entries")).toContainText(
      guard ? "Toll · 3 damage · 0 HP lost" : name,
    );
    await expect(page.locator(".eclipse-clock")).toHaveAttribute(
      "data-remaining",
      "3",
    );
    const bells = async () => (await shots(page)).filter((ms) => ms === 4350);
    if (name === "Toll" && !muted) {
      await expect.poll(bells).toEqual([4350]);
      await expect
        .poll(
          () => page.evaluate(() => Math.max(0, ...window.audioProbe.ended)),
          { timeout: 10000 },
        )
        .toBeGreaterThan(4.3);
      expect(await bells()).toEqual([4350]);
    } else expect(await bells()).toEqual([]);
  });
}

test("Eclipse resolves without a bell with reduced motion", async ({
  page,
}) => {
  await observeAudio(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/?practice=eclipse&delay=1500");
  await expect(page.locator(".eclipse-clock")).toHaveAttribute(
    "data-remaining",
    "1",
  );
  await page.keyboard.press("a");
  await expect(page.locator("#entries")).toContainText("Eclipse");
  await expect(page.locator(".eclipse-clock")).toHaveAttribute(
    "data-remaining",
    "3",
  );
  // In this practice seed Ruin triggers Eclipse on the same turn.
  await expect(page.locator("#entries")).toContainText("Ruin");
  await expect.poll(() => shots(page)).toEqual([720]);
});

test("Spell Gallery plays casts and conditional resolutions through Playtest", async ({
  page,
}) => {
  test.setTimeout(60000);
  await observeAudio(page);
  await page.goto("/?adventure=practice");
  await page.getByRole("link", { name: "Spell Gallery" }).click();
  const choose = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  await expect(page.locator("#library button")).toHaveCount(25);
  await expect(page.locator("#problem")).toBeHidden();
  await page.locator("#speed").selectOption("2");
  await page.click("#spells");
  await expect(page.locator("#library button")).toHaveCount(46);
  await choose("Feint");
  await expect.poll(() => shots(page)).toEqual([420]);
  await page.evaluate(() => {
    const clock = document.querySelector("#time");
    const value = Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      "value",
    );
    window.audioProbe.frames = [];
    Object.defineProperty(clock, "value", {
      ...value,
      set(t) {
        if (t === 0) window.audioProbe.frames.length = 0;
        window.audioProbe.frames.push(t);
        value.set.call(this, t);
      },
    });
  });
  await page.selectOption("#outcome", { label: "Target at full shield" });
  await expect.poll(() => shots(page)).toEqual([420, 420, 560]);
  const [, blade, guard] = await page.evaluate(() =>
    window.audioProbe.phases.map(Number),
  );
  expect(blade).toBe(0);
  expect(guard).toBeGreaterThanOrEqual(315);
  // The first frame after the wind-up can be the last on a busy GPU.
  // Check the first drawn crossing. Allow rounding to the nearest 0.1%.
  const frames = await page.evaluate(() => window.audioProbe.frames);
  expect(guard).toBeLessThanOrEqual(frames.find((t) => t >= 316) ?? 315);
  await choose("Radiance");
  await expect.poll(() => shots(page)).toEqual([420, 420, 560, 880]);
  await expect
    .poll(() => page.evaluate(() => window.audioProbe.galleryPeak))
    .toBeGreaterThan(0.001);
  await page.selectOption("#outcome", { label: "Remove poison" });
  await expect
    .poll(async () => (await shots(page)).slice(4).sort())
    .toEqual([480, 880]);
  await choose("Ruin");
  await expect(page.locator("#caster")).toHaveValue("Hollow King");
  await expect.poll(() => shots(page)).toHaveLength(7);
  expect((await shots(page)).at(-1)).toBe(720);
  await choose("Grave Toll");
  await expect(page.locator("#audio-note")).toContainText("Visual only");
  await page.click("#reference");
  await expect(page.locator("#title")).toHaveText("Eclipse");
  await expect(page.locator("#pause")).toHaveText("Play");
  expect(await shots(page)).toHaveLength(7);
});

test("Gallery Replay survives a stale first frame timestamp", async ({
  page,
}) => {
  await observeAudio(page);
  const time = new Date("2026-01-01T00:00:00Z");
  await page.clock.install({ time });
  await page.goto("/Spell-Gallery.html");
  await page.click("#spells");
  await page.selectOption("#speed", "2");
  await page.getByRole("button", { name: "Feint", exact: true }).click();
  await page.selectOption("#outcome", { label: "Target at full shield" });
  await expect(page.locator("#pause")).toHaveText("Play");
  const count = (await shots(page)).length;
  await page.clock.pauseAt(new Date(+time + 60000));
  // Reproduce a delayed compositor timestamp. Keep the real frame callback,
  // animation, sample decoding and Web Audio graph.
  await page.evaluate(() => {
    const raf = requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (draw) =>
      raf((timestamp) => {
        const count = window.audioProbe.shots.length;
        draw(timestamp - 2000);
        if (window.audioProbe.shots.length > count)
          window.requestAnimationFrame = raf;
      });
  });
  await page.click("#replay");
  await expect
    .poll(async () => {
      await page.clock.fastForward(16);
      return (await shots(page)).slice(count);
    })
    .toEqual([420]);
  // At 2× the 620 ms slash hits at 143 ms. The clang leads by 45 ms.
  await page.clock.fastForward(80);
  expect((await shots(page)).slice(count)).toEqual([420]);
  await page.clock.fastForward(40);
  expect((await shots(page)).slice(count)).toEqual([420, 560]);
  await page.clock.fastForward(200);
  await expect(page.locator("#pause")).toHaveText("Play");
  expect((await shots(page)).slice(count)).toEqual([420, 560]);
  const [blade, block] = await page.evaluate(() =>
    window.audioProbe.phases.slice(-2).map(Number),
  );
  expect(blade).toBe(0);
  expect(block).toBeGreaterThanOrEqual(315);
  expect(block).toBeLessThan(460);
});

test("Spell Gallery cancels pending impacts and honors Sounds off", async ({
  page,
}) => {
  await observeAudio(page);
  await page.goto("/");
  await page.getByRole("checkbox", { name: "Sounds" }).uncheck();
  await page.goto("/Spell-Gallery.html");
  await expect(page.locator("#sound")).not.toBeChecked();
  await page.click("#replay");
  await expect(page.locator("#pause")).toHaveText("Play");
  expect(await shots(page)).toEqual([]);
  await page.check("#sound");
  await expect.poll(() => shots(page)).toEqual([1420]);
  await page.click("#spells");
  await page.selectOption("#speed", ".25");
  await page.getByRole("button", { name: "Ruin", exact: true }).click();
  await page.getByRole("button", { name: "Crush", exact: true }).click();
  await expect(page.locator("#audio-note")).toContainText("Visual only");
  await expect(page.locator("#pause")).toHaveText("Play", { timeout: 10000 });
  expect(await shots(page)).toEqual([1420]);
});

test("Spell Gallery offline download plays Replay and omits a no-op cleanse", async ({
  page,
  context,
}) => {
  await observeAudio(page);
  await context.setOffline(true);
  await page.goto(pathToFileURL(resolve("dist/Spell-Gallery.html")).href);
  await page.check("#sound");
  await page.click("#replay");
  await expect.poll(() => shots(page)).toEqual([1420]);
  await page.click("#spells");
  await page.getByRole("button", { name: "Ice Veil", exact: true }).click();
  await expect(page.locator("#pause")).toHaveText("Play");
  await page.selectOption("#outcome", { label: "Caster at full shield" });
  await expect(page.locator("#audio-note")).toContainText("Shield full");
  await expect(page.locator("#pause")).toHaveText("Play");
  expect(await shots(page)).toEqual([1420]);
  await page.selectOption("#outcome", { label: "Remove poison" });
  await expect.poll(() => shots(page)).toEqual([1420, 480]);
});

test("Raise sounds only after confirmation and once alongside its skull wave", async ({
  page,
}) => {
  await observeAudio(page);
  const s = encounter(newHero("Orin", "orin"), "warden", 0);
  Object.assign(s.fighters[0], spells.raise.cost);
  await loadDuel(page, s);
  const raise = page.locator("[data-spell=raise]");
  await raise.click();
  await page.keyboard.press("Escape");
  expect(await shots(page)).toEqual([]);
  await raise.click();
  await tile(page, 4).click();
  await expect(page.locator("#board")).toHaveAttribute("data-turn", "2");
  await expect.poll(async () => (await shots(page)).sort()).toEqual([160, 580]);
});

test("Pyre plays one flick on ignition", async ({ page }) => {
  await observeAudio(page);
  const hero = newHero("Orin", "orin");
  hero.level = 2;
  hero.book[0] = "pyre";
  const s = encounter(hero, "warden", 0);
  Object.assign(s.fighters[0], spells.pyre.cost);
  await loadDuel(page, s);
  await page.click("[data-spell=pyre]");
  await tile(page, s.board.indexOf("S")).click();
  await expect(page.locator("#board")).toHaveAttribute("data-turn", "2");
  await expect.poll(() => shots(page)).toEqual([210]);
});

for (const [guard, expected] of [
  [0, [140, 580]],
  [2, [580]],
  [4, [560, 580]],
]) {
  test("Iron Spikes reflecting into " + guard + " guard", async ({ page }) => {
    await observeAudio(page);
    const s = encounter(newHero("Mara"), "revenant", 0);
    s.fighters[1].statuses.thorns = 1;
    if (guard) s.fighters[0].statuses.aegis = guard;
    await loadDuel(page, s);
    await swap(page, 3, 11);
    await expect.poll(async () => (await shots(page)).sort()).toEqual(expected);
  });
}

test("Veil can add guard without a cleanse sound", async ({ page }) => {
  await observeAudio(page);
  const s = encounter(newHero("Rhea", "rhea"), "warden", 0);
  Object.assign(s.fighters[0], spells.veil.cost);
  await loadDuel(page, s);
  await page.click("[data-spell=veil]");
  await expect(page.locator("[data-status=aegis]")).toBeVisible();
  expect(await shots(page)).toEqual([]);
});

test("leaving the encounter discards a late Toll download", async ({
  page,
}) => {
  let release;
  const gate = new Promise((resolve) => {
    release = resolve;
  });
  await page.route("**/sfx/toll-bell.wav", async (route) => {
    await gate;
    await route.continue();
  });
  await prepareRite(page, 91, "4-1", 1);
  await page.clock.fastForward(60000);
  await expect(page.locator("#entries")).toContainText("Toll");
  await page.click("#restart");
  await page.click("#leave");
  await expect(page.locator("#board")).not.toBeVisible();
  const loaded = page.waitForResponse("**/sfx/toll-bell.wav");
  release();
  await (await loaded).finished();
  await page.clock.fastForward(5000);
  expect(await shots(page)).not.toContain(4350);
});

for (const [heroClass, spell, expected, condition] of [
  ["rhea", "dispatch", [420]],
  ["rhea", "sting", [590]],
  ["orin", "drain", [610]],
  ["cael", "flux", [240]],
  ["rhea", "cripple", []],
  ["rhea", "cripple", [240], "mana"],
  ["mara", "radiance", [880]],
  ["mara", "radiance", [480, 880], "poison"],
  ["mara", "ash", [960]],
]) {
  test(
    spell + " resolves once with " + (condition ?? "no conditions"),
    async ({ page }) => {
      await observeAudio(page);
      await page.emulateMedia({ reducedMotion: "reduce" });
      const hero = newHero("Test", heroClass);
      hero.level = 10;
      if (spell === "ash") {
        hero.wins = 1;
        hero.collection = hero.relics = ["ash"];
      } else if (!hero.book.includes(spell)) hero.book[0] = spell;
      const s = encounter(hero, "warden", 0);
      Object.assign(s.fighters[0], spells[spell].cost);
      if (condition === "poison") s.fighters[0].statuses.poison = 2;
      if (condition === "mana") s.fighters[1].B = 2;
      await loadDuel(page, s);
      await page.click("[data-spell=" + spell + "]");
      await expect(page.locator("#board")).toHaveAttribute("data-turn", "2");
      await expect
        .poll(async () => (await shots(page)).sort((a, b) => a - b))
        .toEqual(expected);
    },
  );
}

test("Judgment sweeps only once as an Ember row cascades into a skull match", async ({
  page,
}) => {
  await observeAudio(page);
  const s = encounter(newHero("Mara"), "warden", 0);
  Object.assign(s.fighters[0], spells.judgment.cost);
  await loadDuel(page, s);
  await page.click("[data-spell=judgment]");
  await tile(page, 8).click();
  await expect(page.locator("#board")).toHaveAttribute("data-turn", "2");
  await expect
    .poll(async () => (await shots(page)).sort((a, b) => a - b))
    .toEqual([460, 580, 1240]);
});

for (const [spell, ms] of [
  ["blight", 250],
  ["ruin", 720],
]) {
  test(
    "resuming the Witch's " + spell + " resolves one hit",
    async ({ page }) => {
      await observeAudio(page);
      const s = encounter(newHero("Mara"), "witch", 0);
      s.actor = 1;
      s.phase = "resolve";
      s.pending = { spell, target: null };
      await loadDuel(page, s);
      await expect(page.locator("#board")).toHaveAttribute("data-turn", "2");
      await expect.poll(() => shots(page)).toEqual([ms]);
      await expect(page.locator("[data-status=poison]")).toHaveCount(0);
    },
  );
}

test("Animated blade and full block both play during the strike", async ({
  page,
}) => {
  await observeAudio(page);
  const hero = newHero("Test", "rhea");
  const s = encounter(hero, "warden", 0);
  Object.assign(s.fighters[0], spells.feint.cost);
  s.fighters[1].statuses.aegis = 5;
  const time = new Date("2026-01-01T00:00:00Z");
  await page.clock.install({ time });
  await loadDuel(page, s, "speed=1");
  // Draw both sides of the contact frame even on a software renderer
  // that might otherwise drop the entire 620 ms slash between frames.
  await page.clock.pauseAt(new Date(+time + 60000));
  await page.click("[data-spell=feint]");
  await page.clock.fastForward(90);
  await page.clock.fastForward(20);
  await expect(page.locator(".combat-art")).toHaveAttribute(
    "data-effect",
    "slash",
  );
  await page.clock.fastForward(100);
  await expect.poll(() => shots(page)).toEqual([420]);
  await page.clock.fastForward(170);
  await expect.poll(() => shots(page)).toEqual([420, 560]);
  await page.clock.fastForward(400);
  await expect(page.locator("#board")).toHaveAttribute("data-turn", "2");
  expect(await shots(page)).toEqual([420, 560]);
  expect(await page.evaluate(() => window.audioProbe.effects)).toEqual([
    "slash",
    "slash",
  ]);
});
