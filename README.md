# The Warden’s Hall

A single-player, browser-only match-3 duel. Mara faces the Warden on one shared board. There is no backend, account, remote font or runtime CDN. See [the rules](SPEC.md), [implementation notes](ARCHITECTURE.md) and [artwork](assets/README.md).

## Play

Use a current WebGL 2 browser. In GitHub Actions open a successful **Duel checks** run, download **playable-preview**, extract it and serve that folder as static files. For example, run `python3 -m http.server 8080 --bind 127.0.0.1` inside the extracted folder and open http://127.0.0.1:8080. Direct file URLs cannot load the manifest. No application server or Node runtime is needed to play.

- Tap two neighbouring pieces, drag one square, or use Tab and Enter. Match three or more horizontally or vertically. Each ivory skull deals one damage. The flaming Ember Skull matches ivory skulls, adds five damage and clears its 3×3 neighbourhood. Four or more in line grants a single extra turn. Mana, experience and gold are collected for later milestones.
- Choose **New duel → Quick** for 30 HP or **Standard** for 100. The Warden has 20 HP in both. The highlighted portrait and banner identify the mover. An extra-turn message stays up until the next accepted move. The Warden previews the moving tile with an arrow and outlines its destination. At the end, repeat the seed or start fresh. Open Battle log for rewards.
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
- PRs and main pushes run .github/workflows/duel.yml. Once present on the default branch, select **Actions → Duel checks → Run workflow** to rerun manually. The stress job can be disabled for a manual run. CI downloads the preview and verifies nested hosting. No secrets or self-hosted runner required.
- See reports for JUnit and simulation JSON. Use `npx playwright show-report` for rendered captures and `npx playwright show-trace path/to/trace.zip` for failures. The visual suite compares downsampled RGB frames against e2e/reference.json. Inspect full captures before updating with `UPDATE_VISUALS=1 npx playwright test e2e/visual.spec.js` locally. Never update during CI.
- Simulations cover seeds 0 through count minus one, including periodic full replay. A second argument bounds turns. A failure saves seed, state and log to reports/failure.json. Import its log or s property separately.

## Reproduce a turn

Open **Tools** to pause, step one wave, inspect legal moves and scores, undo the previous player turn, paint cells and edit health and resources. Cell indices are zero-based, left to right. Applying edits replaces the current timeline. Export state to the text box, copy the JSON and paste it into another session with **Import JSON**. Import validates before replacement. Export replay after a settled turn. Check replay verifies the recorded state after each action. Imported replays open at their final position. Reloading the page discards unsaved play.

The AI ranks visible lethal moves first, then extra turns, skull damage and total non-skull yield. It breaks ties by board order. Its evaluation consumes no random draws.
