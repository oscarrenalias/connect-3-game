# Architecture · browser-only duel

Use plain JavaScript ES modules and Vite. Bundle Three.js, assets and fonts locally. The deployed game needs no Node process, API, database or external asset host.

## Turn flow

1. A controller maps pointer gestures or AI decisions to a shared action entry point for swaps and casts. Lock input during resolution. Recheck the actor and phase in the engine.
2. A pure engine advances one phase at a time, returning a new state plus ordered events. A swap can lead to match, reward, removal, fall, refill, cascade, reshuffle, turn or victory events. Include coordinates, tile IDs and deltas so rendering never recalculates rewards.
3. Three.js renders textured planes through an orthographic camera. Keep depth for shards, particles and later spell effects. HTML/CSS owns accessible counters, turn text, input alternatives and debug controls. The renderer may skip effects without changing results.
4. The AI sees only public state. It uses the engine's legal moves and visible match evaluation. A fast headless runner consumes the same phases without animation.

## Ability duels

The versioned roster in src/abilities.js assigns portraits, AI preferences, health and spells. The controller sends a swap or a cast through act. Casts include an explicit null target, zero-based row or cell index. A successful cast produces a paid pending command. Step consumes that command once, resolves ordered effects and passes commanded clears into the shared blast and refill logic. Only natural groups earn bonuses and break curses. Check for lethal damage before the next wave or turn transfer. The AI compares the first visible wave and legal spell targets without drawing any tiles.

## Status effects

Version 4 fighters store only active positive counters in a statuses object keyed by stable IDs. src/status.js owns counter limits, unique application, refresh and capped stacking policies, and start and end hooks. Advance effects at the owner's action boundaries. Separate cleansing of debuffs from dispelling buffs. Write a new map for each change so previous states stay replayable. Version 3 uses its original fields through the same accessors.

The AI checks remaining absorption and imminent curse damage. The UI renders original inline vector marks in src/status-view.js and keeps each button mounted across redraws. Both the HUD and Tools consume the same counters. No animation clock enters a snapshot.

## Persistence and diagnostics

Store a versioned JSON snapshot with rules version, seed, PRNG algorithm and current state, board rows, side to act, turn index, phase, both fighters' current and maximum HP, four mana totals, gold, XP, chain depth, pending extra turn, pending phase data and outcome. Index rows top to bottom and columns left to right from zero. Refill left to right, lowest vacant cell first. Isolate visual randomness.

A seed reproduces a generated opening. Explicit snapshots reproduce arbitrary layouts. Store the initial snapshot and accepted commands for a replay. Undo restores the previous decision boundary including PRNG state. Loading cancels old animations and queued AI work. Validate versions, shape, tile alphabet, counters and phase before replacing state. Use [the specification](SPEC.md) for invariants.

## Asset build

Use Node and Sharp during development. Store approved masters under assets/source, character identity references and variant metadata by ID, and a style version for each family. Track prompts or artist credit, licence, crop and anchor. Validate dimensions, alpha, duplicate IDs and required states. Pack sprites with edge padding and export aligned portraits separately. Generate a manifest with atlas rectangles, original bounds, anchors and hashes. Build the runtime from packaged assets only.

Planned npm tasks include assets:validate, assets:build and assets:preview. A preview gallery should show every tile at play size, portrait transitions and HUD crops. See [visual review criteria](ART_DIRECTION.md).

## Verification

- Vitest covers legal moves, crosses, overlapping runs, gravity, chain rewards, lethal hits, deadlocks, AI choices and snapshot round trips.
- Run 10,000 seeded bot duels as a separate stress suite. Bound turns and resolution steps. Record failing seed, snapshot and command history.
- Playwright loads fixed scenarios, exercises click, drag and touch, checks input locking, counters, side changes, replay and restart. Use stable screenshots with motion disabled plus a real-animation smoke test. Check desktop and narrow layouts and block external requests.

## Local adventures

The root opens src/hall.js. Standalone duel links keep the old initialisation. src/progression.js validates a version 1 envelope in localStorage under wardens-hall.v1. It reconstructs a version 5 duel from the hero, opponent ID, seed, accepted player inputs and AI turn markers, including the case where a reload must schedule an enemy move. Keep AI decisions and draws stable for this format, or migrate before changing the rules. A results write replaces the active log with the rewarded hero. Changed browser data is checked before writes. The save is user-owned and editable. Validation detects inconsistent data and makes no anti-cheat guarantees.

src/relics.js owns the passive rules and spell unlock table. Normal matches and spell resolution share the damage path in src/status.js. The browser only renders the resulting state. Duel snapshot export remains separate from the character save.


## Installed game and updates (#132)

The web manifest, Apple touch icon and service worker use paths relative to the project directory. Only production builds register the worker. Use HTTPS or localhost and serve the full output of `npm run build` together. Vite writes `sw.js` from the worker source and the SHA-256 integrity values of the built files. Changes to the embedded revision, worker or assets change the release ID.

The worker installs each release into a separate cache scoped to this game directory. A failed integrity check or missing file blocks activation. Only game entry navigations share the cached index across query strings. The worker leaves unrelated paths and deployment probes alone. Once the main menu is visible and no other game windows are open, a waiting worker can take over and reload the menu. Cache cleanup never touches local saves.

Run `npx playwright test pwa.spec.js` after building. The release scenario serves a second build at the same nested URL, damages a tile download, verifies offline recovery and then restores the download.
