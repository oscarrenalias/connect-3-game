# Changelog

## Unreleased

### Oath and Ash · M2

- Give Mara and the Warden four distinct mana abilities each, with shields, curses, row targeting and AI cast previews.
- Start at 40 HP each or 30 in Quick. Keep the previous duel under `?classic`.
- Save version 3 records the ability catalog, fighter IDs, paid casts, shields and curses. Keep version 1 and 2 replays compatible.
- Extend combat tools, end-to-end coverage and simulation reports for spell duels.

### Combat feedback

- Keep turn ownership visible through chains. Announce extra turns and preview both cells of the Warden’s move. Normal durations live in src/timing.js.
- Set enemy HP to 20 for both standard and quick duels. Explicit HP test overrides remain symmetric.
- Add an Ember Skull with bonus damage, chained 3×3 blasts, matching AI estimates and editor support. New games use snapshot version 2. Version 1 imports keep their original refill sequence. Applying board edits starts a new version 2 timeline.

### Prototype · 2026-12-12

- Implemented deterministic browser duels, seeded fixtures, editable snapshots, action recording, replay and fixed AI scoring.
- Added WebGL animation, mouse, touch and keyboard controls, responsive HUD, original tile and portrait masters, packaging and gallery.
- Added Vitest, Playwright, visual checks, CI artifacts and bot simulations. Snapshot schema 1 stores a flat 64-element board and LCG state.


### Planning · 2026-12-12

- Established the browser-only JavaScript and Three.js direction for a single match-3 duel.
- Documented proposed combat rules, deterministic snapshots, AI, testing and asset packaging.
- Proposed Mara and the Warden for the first visual review. Removed the tile comparison strip from the planned HUD and reserved optional space for future actions.

No playable build has been released.
