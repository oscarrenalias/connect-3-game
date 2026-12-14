# Spell Gallery · #108

Download **Spell-Gallery.html** from the repository root with GitHub’s **Download raw file** button. Open the saved file in a current desktop browser with WebGL 2 enabled. No server, npm installation or internet connection is needed to play it. The initial fireball is paused for inspection.

Choose **Effects** for 24 reusable studies or **All spells** for 46 catalogue entries, including the legacy Iron Spikes. Selecting a button plays the preview. Switch the caster, loop, replay, pause, adjust speed or drag the timeline. **Compare Eclipse** loads the existing boss animation and **Back to spell** returns to the previous selection.

The board is a fixed visual sample. Spell costs, combat outcomes, real-time status durations and save data are outside this review. A cleared row stays empty until the next preview. The Hollow King stands in for all enemies. The effects combine Three.js objects with a transparent 2D layer for trails, rings and lighting.

## Development

From the repository root run `npm ci`, `npm run assets:build` and `node gallery/build.js` to regenerate the single-file preview. The build bundles the existing champion portraits, boss, cathedral, tile art, ability descriptions, Eclipse scene and Three.js license. The preview has no dependency on the game at runtime.

Run `npx playwright test e2e/gallery.spec.js` with Chromium installed. Both tests load the actual HTML from disk with networking disabled. No runtime game files, production entry points or deployment settings change.
