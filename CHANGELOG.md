# Changelog

## Unreleased

- Synchronized Spell Gallery and combat sounds to motion, contact and release. First play prepares the selected sounds before the gallery advances.
- Spell Gallery now previews combat sounds offline and shows conditional outcomes. Playtest links to the music-only sampler, with launch instructions for downloaded builds.

- Added spell sounds for blade, holy, dark, fire, poison, cleanse, board and mana effects, plus quieter Raise, ignition and Iron Spikes accents (#143). Replays and combat rules are unchanged.

- Moved the bell from the Hollow King’s Eclipse to Bell Keeper’s Toll (#141).

- The board now highlights a legal swap after 10 seconds of inactivity on your turn, down from 35 seconds (#137).

- Toll, Briars, Caldera, Hatch, Rime and Eclipse now count down once when the enemy returns the board to you. Bonus moves still advance traits and status effects. Existing checkpoints keep their remaining counts. Save and replay formats are unchanged, but older boss fights with bonus moves may play out differently (#138).

- Added [five credited combat recordings](docs/design/m10-audio.md#combat-sound-credits) to battles and the Audio Sampler. Fireballs, Eclipse, surviving shields, skull hits and Ember bursts follow the Sounds switch. Combat rules, saves and replays are unchanged (#134).

- Install The Warden’s Hall on the iOS Home Screen with a ruby-and-sun icon. After the first complete download, play offline. Updates wait for the main menu and preserve saves and replays (#132).

- Duel, Gauntlet, Hall, save tools and practice now switch screens without reloading the page. Back and Forward use the same routes as bookmarked links. Saved games and replay formats are unchanged.

- Gauntlet combat music continues through results, level allocation and retry. The map prepares the next battle track and resumes its own music on return. Sounds and Music are independent main-menu switches. Previously muted channels stay off and enabled channels use the default mix.
- Hellfire now spends five red mana, up from three. Save formats are unchanged. Old replays containing Hellfire may require their original build because the recorded mana balance differs.

- Added six credited Gauntlet combat loops and a sampler with a loop-join preview. Returning to the map restores A Small Fire Will Do.

- Added the approved shared menu, map and vendor track and a separate camp track. Direct movement between screens using the shared track continues the same playback.
- Simplified the main menu to The Gauntlet and Duel. The Gauntlet opens its local run. A one-off duel starts with the selected champion. Open Playtest at `?playtest=1`.

- Added board sounds for accepted swaps, natural match waves and extra turns.

- Removed the turn counter and permanent swap instructions below the board. The active fighter, extra turns and encounter warnings remain visible.

- Combat spells now show costs, effects and availability beside the spell. Click once to cast, tap twice on touchscreens or choose a highlighted target. Enemy spells can be inspected. Saves, replays and combat rules are unchanged.

- Character tabs now flag unseen spells and relics with NEW! Open each tab to review its newest items first. Attributes keeps the level summary, passive and stat controls.
- The Living Gauntlet adds six regional foes, three minibosses, two new finales, elite traits, camp choices, and sixteen relics with new combinations. Tap counters to inspect enemy mechanics. Existing runs change over at the next ascent. Playtest seeds 90–92 cover all three bosses.

- Ashfall drops smouldering fragments onto the target. Other fire spells keep their projectile.

- Combat uses the approved spell gallery effects, including portrait wards, burning and poison pools, shield breaks and targeted board magic. Open **Manage save → Playtest → Spell Gallery** to preview them.
- New Gauntlet defeats show the finishing effect and the HP available on retry. Entering the Hollow King encounter grants a minimum of 30 HP. Existing fight checkpoints and replay rules are preserved.

- Refined the offline gallery’s Burn, Poison Tick, Ice Veil, Bone Ward and Tithe animations after visual review (#108).

- Added an offline spell gallery for design review (#108). Open Spell-Gallery.html directly to compare 25 effect presets and all 46 spell entries with Eclipse. Combat, saves and replay rules are unchanged.

- Manage save now includes separate Gauntlet checkpoints and tab-only practice. Jump to a destination on run +0, +1, +2 or later, or try the Hollow King and Eclipse with any champion.

- Gauntlet victories now highlight level gains, spell unlocks and point allocation. Review a draft before confirming, or spend points later on the map.
- The Hollow King shows his Eclipse countdown beside his portrait. A three-dimensional eclipse marks the strike. Existing saves and combat rules are unchanged.

- The first map now shows a Choose champion portrait. Compare starting costs, spell effects, HP and passives before confirming. Rhea and Orin each add eight class spells and four portrait states. Existing saves retain their champion and difficulty.

- A deadlocked board now announces the reshuffle, flips tiles in a diagonal wave and records the reason in the battle log. Reduced motion displays a static notice.

### Gauntlet classes and difficulty

- Choose a class and difficulty on the first map. Existing saves continue as Mara on Standard.
- Added Cael, four portrait states, a blue mana passive and a spellbook with four starting spells and four unlocks.
- Added Gentle and Veteran modes and full-route balance reports by class, difficulty and enemy.

### Combat feedback

- Keep the mobile board fixed when effects change. Show mana and XP together, reserve space for timed icons below them and show battle gold beside the turn.
- On portrait phones, Ashfall shares a row with Smite and Aegis. The board fits the space below active effects and spells with browser controls open.
- Start the swap animation clock on the first rendered frame so slow devices still show the selection rings.
- Lay on Hands explicitly cleanses all debuffs. Full-health cleanses now show feedback for poison and burn even without Grave Toll.
- Gauntlet outcomes now overlay the final board. Separate XP and gold gains from current totals, show level progress and identify new relics. Store the final state until the player continues. Existing results without a stored board remain usable.
- Shop purchases update stock, prices and balance immediately. Compact single-spell buttons, lift open status tips above adjacent frames and label opponent match awards consistently.
- Added a 35-second idle hint for a legal swap, prioritising immediate damage, then extra turns. Combat and replay rules are unchanged.

### Playable ascents

- Added a separately saved Gauntlet with real combat, persistent HP, camp recovery, shops, retries and successive ascents. Added six battle landscapes, nine enemies, a boss arena and nine additional relics. Existing adventure saves and duel rules remain compatible.

### The Gauntlet

- Added a standalone seeded route preview under `?map`, including illustrated encounter markers, touch controls and a full-map view. No changes to saves, replays or combat rules.

### Cathedral HUD

- Matched both portrait heights and placed two relic sockets over the paladin portrait. Added illustrated frames, a cathedral backdrop and dedicated sprites for all ten relics and five conditions.
- Victory now distinguishes collected and equipped relics. Equip a drop immediately or choose which occupied slot to replace.
- Battle log and Manage save show the short revision. The published page check verifies the full commit embedded in the HTML. Save and replay formats are unchanged.

### Encounter balance

- Iron Spikes now takes 6 blue mana and gives 2 shield. Bulwark replaces the Revenant’s Aegis. Both guards require two intervening actions and an empty shield.
- Existing saves replay past moves at their original costs and adopt the new guards on resume. Earlier duel snapshots retain the original rules.
- The stress job now measures all five opponents with and without paladin spells, including shield uptime and blocked attacks.

### Character progression

- Show a bright green droplet for poison while retaining the duration counter and inspection tooltip.
- Verify the character portrait finishes loading before navigating in the published build check. Exercise slow image delivery in the downloaded preview.
- Added local adventures, a named paladin, seven attributes, levels 1–20, victory and defeat rewards, ten relics, four spell unlocks and four new challengers.
- Resume after each settled action. Import and export a version 1 character file. Version 5 duel snapshots include stats, loadout, damage totals and relic counters. Standalone games retain their existing formats and replay checks.
- Added a menu painting, four portraits, ten SVG medallions and a mobile layout. The published build check creates a character and verifies the encounter lineup before playing a standalone turn.

### Board feedback

- Mark selected tiles and both moving tiles with a gold ring. Retain the Warden’s direction cue.
- Float a separate amount per mana colour and wave, including Ember yields and five-match bonuses. Show one shorter announcement for the longest qualifying line when another turn is awarded. Keep the existing turn banner.
- Motion Off retains static selection and counters and skips the floating effects. These changes do not affect combat or saves.

### M2.1 · Status effects

- Aegis and Grave Toll now appear on both portraits, with a separate strip on small screens. Inspect an icon to read its effect and remaining points or turns. Motion Off suppresses the pulse.
- Track status counters in version 4 snapshots, with multi-turn test scenarios in Tools. Prior snapshots and replays keep their original formats. No new spells or balance changes.

### Mobile HUD and spell feedback

- Use native images for portraits, resources and spell costs, with larger mobile icons. Test rendered pixels on narrow Chromium and WebKit screens.
- Show actual healing and shield gains on the recipient’s portrait, including capped heals and partial refreshes. Keep the amount visible with motion off. Lay on Hands, Aegis and Soul Siphon no longer fire a projectile across the board.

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
