# The Warden’s Hall

## Install on iPhone or iPad

Open [The Warden’s Hall](https://renalias.net/connect-3-game/) in Safari. Choose **Share → Add to Home Screen**, leave **Open as Web App** enabled if shown, then tap **Add**. Launch the ruby icon while online and let the game download its artwork and music before playing offline.

The game checks for new releases on launch, when you return to the app or reconnect, and every 30 minutes while open. A complete update takes effect at the main menu. If you have other game tabs open, close them before returning to the menu. Saved games stay local. To move a run from Safari to a separate installation, use [Gauntlet saves](https://renalias.net/connect-3-game/?adventure=saves) to export and import a backup.

## Play the Gauntlet

Use [`?playtest=1`](https://renalias.net/connect-3-game/?playtest=1) with the last destination selected. Seeds **90**, **91** and **92** take you to the Hollow King, Broodmother and Frost Sovereign. Tap the counter or trait on the enemy portrait for details. Clear nests before Hatch, and match on or next to ice to unlock swaps. New runs and subsequent ascents include optional deals at camps. Your existing run keeps its current encounters until the next ascent.

Choose **The Gauntlet** from the Hall or open [the run](https://renalias.net/connect-3-game/?run). Before your first fight, press **Choose champion** to preview each champion’s HP, passive and starting spells. Pick Mara, Cael, Rhea or Orin and a difficulty. Confirm, then select the glowing swords. You can also start directly as Mara on Standard. Between fights use **Character** to spend points, change spells and inspect relics. All relics are active. Camps heal 40% and elites grant relics. Boss countdowns drop by one when the enemy hands the board back to you. Bonus moves and cascades don’t advance them. The Hollow King’s Eclipse deals 7 damage before shields every third enemy turn, rising to 10 at half health or below.

Look for **NEW!** on Spellbook and Relics. Each badge clears when you open its tab. New items are listed first.

Each level raises maximum health by 2 and earns 3 points. After victory, tap **Level up** to skip the XP animation or wait for the character screen. Use **+** and **−** to preview changes, open **Spellbook** to replace a spell, then **Confirm** to save. **Decide later** keeps the points available on the map. **Discard edits** drops only the current draft. All unlocked spells stay available.

Every final encounter raises entry health to at least 30 HP. Defeat shows the finishing effect and retry health. Progress saves locally after each action. Retry restores the pre-fight character on a fresh board. **End run** erases this Gauntlet only. Your original Hall character and the map preview remain independent. To reproduce a route on an empty slot, use `?run&seed=90`. A saved run takes priority.

When no adjacent swap can create a match after a cascade, the board announces the reshuffle before flipping to a playable arrangement. The battle log records it even with motion disabled. The shuffle spends no additional turn.

After 10 seconds of inactivity on your turn, the board highlights two adjacent tiles. Swap them for the suggested move or choose your own. The hint looks for immediate skull damage first, then an extra turn, then another match. Any tap or key clears it.

Victory shows the rewards above your level progress and current totals. **Active relics** counts everything equipped this run. Newly won relics appear separately. Shop purchases save immediately and update the remaining prices in place.

## Gauntlet classes and difficulty

Cael converts green mana into red with Flux and keeps the turn. Use Cinder to burn an enemy, then cast Bolt or Comet before the fire fades. His Conduit grants one more blue mana per blue line. Mara starts with eight more HP and can heal and cleanse immediately once she has enough mana.

Rhea the Rogue can follow Sting with Ambush for 9 damage. While poison lasts, each skull line deals 2 extra damage. Orin the Necromancer can use Raise to complete a skull line and regain 1 HP. Tithe spends 3 HP even through shield, so keep Drain ready.

Gentle adds opening protection and faster recovery. Veteran makes enemy direct spells stronger. Class and difficulty stay with your run through retries and subsequent ascents. Existing saves use Mara on Standard.

Run `npm run balance -- 30 30 3` for the [M8 multi-ascent check](docs/design/m8-balance.md) or `npm run balance -- 200` for two 100-seed samples per class and mode. See the [M7 comparison](docs/design/m7-balance.md) for results.

## Map preview

Open [The Gauntlet](https://renalias.net/connect-3-game/?map&seed=42) or append `?map` to the local game URL. Select the glowing swords, then choose illuminated destinations. Use Overview to inspect the whole route and Zoom in to follow your position. Restart keeps the map. Regenerate rolls a new seed. Copy the URL to share the layout or enter a seed from 0 to 4294967295 and choose Load. This simulated walk resets on refresh and leaves your saved game untouched.

A single-player, browser-only match-3 duel. Start or resume a Gauntlet run, or choose a champion for a one-off duel. There is no backend, account, remote font or runtime CDN. See [the rules](SPEC.md), [implementation notes](ARCHITECTURE.md) and [artwork](assets/README.md).

## Play

The main menu has independent **Sounds** and **Music** checkboxes. This browser remembers each choice. A tap or keypress enables audio on a fresh page. The Gauntlet prepares the next combat loop on the map, keeps it playing through the result and level-up screens, and restores map music automatically.

Use a current WebGL 2 browser. [Play online](https://renalias.net/connect-3-game/) or download a build. In GitHub Actions open a successful **Duel checks** run, download **playable-preview**, extract it and serve that folder as static files. For example, run `python3 -m http.server 8080 --bind 127.0.0.1` inside the extracted folder and open http://127.0.0.1:8080. Direct file URLs cannot load the manifest. No application server or Node runtime is needed to play.

- Find the short build ID under [Hall saves](https://renalias.net/connect-3-game/?adventure=manage) or **Battle log**. The HTML head contains the full commit in `meta[name="build-revision"]`. Local builds show `local` unless you supply `GITHUB_SHA`.
- The [legacy Hall adventure](https://renalias.net/connect-3-game/?adventure=home) offers **New character** and **Continue** for the separate Hall save. Open **Character** between battles to spend permanent points, select a relic slot or replace one of four spells. A victory adds a relic to your collection when an eligible one remains. Choose **Equip now** for a free slot or **Choose a slot** to replace one. Tap relic medallions in combat for details. Finish a battle for the results, or use Menu to exit and resume. Abandon forfeits the fight.
- [Hall saves](https://renalias.net/connect-3-game/?adventure=manage) can download a JSON backup. To restore, select the file or paste the text, then choose Import. There is one save per browser profile and site. Back up before clearing browser data or switching devices. Gold is banked for a future use.
- **Duel** opens the champion picker for one match. The legacy `?duel` URL opens the original standalone match with Tools. For an adventure test, use `?adventure&seed=48&speed=0`, fight the Warden with a new paladin, then swap cells 12 and 20 followed by 59 and 60 (zero-based). Menu → Duel snapshot gives a copy for Tools in standalone mode.
- Tap two neighbouring pieces, drag one square, or use Tab and Enter. Match three or more horizontally or vertically. Each ivory skull deals one damage. The flaming Ember Skull matches ivory skulls, adds five damage and clears its 3×3 neighbourhood. Four or more in line grants a single extra turn. Spend mana on [eight distinct abilities](docs/design/m2-abilities.md). In adventures, matched gold and XP survive defeat.
- Gold rings trace a swap. Floating numbers show actual mana gained per colour on each wave. A natural match of four or more that earns an extra turn displays a shorter announcement. Both effects run without blocking the next move. Adjust the mana, award and swap durations in src/timing.js.
- In standalone mode choose **New duel → Quick** for 30 HP each or **Standard** for 40 each. Append `?classic` for the spell-free M1 rules and 20 HP Warden. The highlighted portrait and banner identify the mover. An extra-turn message stays up until the next accepted move. The Warden previews the moving tile with an arrow and outlines its destination. At the end, repeat the seed or start fresh. Open Battle log for rewards.
- Hover or focus a spell to inspect its cost, effect and current strength. Click or press Enter to cast. On touchscreens, tap once to inspect and tap the same spell again to cast. For a targeted spell, select it once and choose a highlighted row or tile. Tap elsewhere or press Escape to cancel. Enemy spells are inspection only. Casting replaces your swap. Match yellow or use Lay on Hands to escape Grave Toll. Shield absorbs damage first.
- Hover, tap or press Enter on a status icon for details. The blue shield counts damage Aegis can absorb. The violet skull counts your remaining turns before Grave Toll deals 8 damage. Match yellow in any wave or use Lay on Hands to escape. Extra turns count. Press Escape or tap again to dismiss.
- For a reproducible start append `?seed=1&hp=30`. Try `?scenario=chain&seed=1&paused&debug`. The hp override sets both sides equally. Try `?scenario=ember&seed=1` and move the flaming skull down one square for eight damage. Other scenarios include win, loss, extra, low-hp, five-skulls and deadlock. A scenario uses the seed as its search start. An invalid setup falls back to seed 1. Set speed=0 to skip motion. The delay parameter controls AI thinking time in milliseconds. Edit [src/timing.js](src/timing.js) for the normal preview and animation durations. Motion Off skips the preview.

## Build and test

Use the Node version in .nvmrc. From a clean checkout run the following. On macOS use `npx playwright install chromium` for the browser step.

```sh
npm ci
npx playwright install --with-deps chromium
npm run test:ci
node tools/preview-check.js
npm run simulate -- 10000
```

- `npm run dev` starts Vite. `npm run build` creates dist. `npm run preview` serves it. Use `npm run assets:validate`, `npm run assets:build` and `npm run assets:preview` for original sprite masters. Open `?gallery` to compare sizes, expressions and grayscale.
- `npm run test:ci` runs lint, formatting checks, engine and CLI tests, build and Playwright including software WebGL. Use `CHROMIUM_PATH` only when intentionally testing another compatible Chromium. Run `npm run test:e2e -- -g "replay"` after building to target a flow.
- CI also runs the mobile HUD suite on WebKit against the same production build. With WebKit installed, run `npx playwright test -c playwright.webkit.config.js --headed` after building. Linux runners use Xvfb with software rendering.
- PRs and main pushes run .github/workflows/duel.yml. Once present on the default branch, select **Actions → Duel checks → Run workflow** to rerun manually. The stress job can be disabled for a manual run. CI downloads the preview and verifies nested hosting. No secrets or self-hosted runner required.
- See reports for JUnit and simulation JSON. Use `npx playwright show-report` for rendered captures and `npx playwright show-trace path/to/trace.zip` for failures. The visual suite compares downsampled RGB frames against e2e/reference.json. Inspect full captures before updating with `UPDATE_VISUALS=1 npx playwright test e2e/visual.spec.js` locally. Never update during CI.
- Simulations cover seeds 0 through count minus one, including periodic full replay. A second argument bounds turns. A failure saves seed, state and log to reports/failure.json. Import its log or s property separately.

## Reproduce a turn

Open **Tools** to pause, step one wave, inspect legal moves and scores, undo the previous player turn, paint cells and edit health and resources. Cell indices are zero-based, left to right. Applying edits replaces the current timeline. Export state to the text box, copy the JSON and paste it into another session with **Import JSON**. Import validates before replacement. Export replay after a settled turn. Check replay verifies the recorded state after each action. Imported replays open at their final position. Reloading the page discards unsaved play.

To test Smite open `?seed=2&debug`, set Mara’s Y to 6 and apply. The editor accepts shield from 0 to 5 and Grave Toll turns from 0 to 99. Zero clears an effect. Normal casts still apply a single turn. Select Sentinel to test an opponent with two reused spells. Version 4 saves store active effect counters. Version 3 saves preserve their original shield value and curse flag. Versions 1 and 2 keep their original swap-only rules.

The AI compares visible attacks, bonus turns, protection, curse risk and skull setups without sampling the refill stream. Standalone simulation alternates starting sides and reports casts, wins and opening advantage. Adventure simulations start with the paladin, like interactive play.

### Encounter simulations

Run `npm run simulate -- 10000` to reproduce the GitHub stress job. Alongside 10,000 standalone duels the job runs 12,500 adventure fights on seeds 0–499. For a smaller sample, replace 10000 with 100 for five seeds per scenario. The per-scenario count is the standalone count divided by 20, rounded up.

- Each of the five opponents fights a paladin at levels 1, 5, 10 and 20, plus a level-one paladin restricted to swaps. This last case isolates dependence on spells. Both sides use the game's AI, so these results describe the bot's performance.
- Higher levels use Seal and Hourglass, Sun Lance in place of Smite and Tempest from level ten in place of Judgment. Allocate one third of points each to Might and Sorcery rounded down to multiples of four, with the rest in Vitality.
- In the simulation artifact, `encounters.json` reports paladin win percentage, mean and 95th percentile turns, longest fight and seed, opponent spell counts, shields cast per fight and consecutive shield casts. Shield uptime is the percentage of paladin actions starting against a shield. Blocked damage is absorbed points per fight. Fully blocked percentage counts damaging actions in which the shield absorbed all damage, combining waves within one action.
- Recheck a replay every 100 seeds. Invalid states, failed replay, consecutive Revenant shields or exceeding the turn limit fail the run. Inspect `reports/failure.json` for the failing seed, state and action log.

## GitHub Pages

[Play The Warden’s Hall](https://renalias.net/connect-3-game/) on the public project site. Under **Settings → Pages → Build and deployment**, select **GitHub Actions** as the source. Keep private data out of the static build. Only the files from the tested preview are published, including the commit ID in `revision.txt`.

Every push to main, including merged PRs, runs Duel checks. After both verification and stress succeed, the deployment job checks that the commit is still the tip of main and publishes the downloaded preview through the github-pages environment. PRs and manual checks never deploy. Only the deployment job receives Pages and identity token write permissions.

The read-only smoke job checks the published revision and plays seed 1 in Chromium. To repeat it from a checkout of the deployed commit with dependencies and Chromium installed, run the following.

```sh
node tools/preview-check.js https://renalias.net/connect-3-game/ "$(git rev-parse HEAD)"
```

A failed live check flags the run after publication. Inspect the smoke logs and the downloadable playable-preview artifact. For a transient failure, rerun the failed job. To roll back a bad release, revert the offending change in a PR and merge the tested revert into main. Confirm the new revision and smoke result in Actions.

## Practice and Gauntlet backups

- Choose [Gauntlet saves](https://renalias.net/connect-3-game/?adventure=saves) or open **Gauntlet saves** from the map or battle menu. Download the last settled checkpoint, open a file or paste JSON. **Practice a copy** leaves both persistent saves alone. **Replace active run** asks for confirmation. Download your current run first if you want to keep it.
- In [Playtest](https://renalias.net/connect-3-game/?adventure=practice), choose your champion, difficulty, run number (+0 is the first), seed, destination, level, gold and relics. To choose your own spells and attributes, start on the map. Practice survives reloads in the same tab. Download it before closing the tab or starting another session.
- For a quick test choose [Full battle](https://renalias.net/connect-3-game/?practice=king) or [Watch Eclipse](https://renalias.net/connect-3-game/?practice=eclipse). Select a champion under [Hall saves](https://renalias.net/connect-3-game/?adventure=manage). Reload these shortcuts to restart.


## Spell and music previews

Open [Playtest](https://renalias.net/connect-3-game/?playtest=1) and choose **Spell Gallery** or **Music sampler**. The [gallery](gallery/README.md) pairs each spell animation with its game sounds. Choose **All spells**, select a spell, then use **Replay** or change the preview outcome. The standalone `Spell-Gallery.html` includes the audio and works offline.

For a downloaded **playable-preview** artifact, extract the entire ZIP. From the directory containing `index.html`, run `python3 -m http.server 8000 --bind 127.0.0.1`. Open [Playtest](http://127.0.0.1:8000/?playtest=1), [Spell Gallery](http://127.0.0.1:8000/Spell-Gallery.html) or [Music sampler](http://127.0.0.1:8000/Audio-Sampler.html). The music page needs HTTP and the accompanying assets and music directories. Opening it from disk can block the module imports.

From a checkout use `npm ci` and `npm run dev`. The gallery shares the renderer, catalogue, game outcomes and audio routing. Regenerate the standalone file after changing them or the audio assets and credits with `npm run assets:build && node gallery/build.js`.
