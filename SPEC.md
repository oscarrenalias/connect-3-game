# Main menu

**The Gauntlet** opens the current Gauntlet run, or starts at the route map when the slot is empty. Choose a champion on the first map before departing. **Duel** opens a champion picker for one fight against the Warden. The selected champion uses their starting health, passive and spells. Duel results carry no progression into the next fight and leave both saves intact. Practice tools open at `?playtest=1`. The legacy Hall adventure and its backups use their existing routes.

# Third milestone · The Warden’s Hall

Play repeated independent encounters with a named paladin. Start at level 1 with 40 HP. Each level gives +2 maximum HP and 3 points. Spend one for +2 HP via Vitality. Each complete group of four in Might adds one damage per natural skull line, Sorcery adds one direct spell damage or healing, and each elemental mastery adds one mana per matching natural line of its colour. Blast collateral and row clears do not count as lines. Unlock Sun Lance at 2, Benediction at 4, Radiance at 7 and Tempest at 10. Equip four distinct unlocked spells between encounters.

To advance, earn 30 XP plus 10 per level above one. Carry surplus through level 20, then stop accumulating XP. Keep matched XP and gold even on defeat. Each enemy lists victory bonuses. In roster order, each step adds 5 XP and 5 gold to the base of 30 XP and 10 gold, with 2 extra XP per player level above one. Enemies scale HP by 2 per enemy level above one, Sorcery damage every five levels and Might damage every seven. The last three start one, one and two levels ahead. Poison and burn tick after each affected action. Iron Spikes costs 6 blue, grants 2 shield and reflects two damage per nonlethal skull wave until the Revenant's next turn. Bulwark costs 6 blue and 6 green for 4 shield. Neither can be cast while shield remains. After casting either, the Revenant must complete two more actions before it may use either again. Retained turns count and cascade waves do not. The paladin's Aegis is unchanged. Frostbite removes up to two mana of each colour.

Award one uniformly selected eligible unowned relic per win until that pool is empty. The Warden, Witch, Revenant, Demon and Sorcerer respectively guard the Crown, Grimoire, Bastion, Heart and Tear. The remaining five can drop anywhere. Two unique relics may be worn. Drops enter the collection immediately. The victory screen offers explicit equipping into a free slot or opens the slot picker for a full pair. Rematch uses the saved loadout. See [the catalog](src/relics.js) for exact triggers. Bastion adds one shield at the start of every even personal turn, capped at five. Extra turns count and cascade waves do not. Mana multipliers apply after mastery and match bonuses. No other equipment or purchases in M3.

Results show both sides' HP losses after absorption, player chain record, turns, rewards, unlocks and points. Clearing an encounter and saving the new character is one storage write. Only a settled, unfinished encounter can be resumed. Standalone duels and Tools never award progress.

## Second milestone · Oath and Ash

Default to [the eight abilities and turn contract](docs/design/m2-abilities.md) with 40 HP per fighter or 30 in Quick. All classic match, skull, refill and deadlock rules below remain in force. Spend mana for an equipped ability instead of swapping. Both fighters use the same action validation and shield rules. Preserve legacy saves and replays. Test every spell from selection to settlement, including cancelled targeting, payment, AI previews, replay and terminal effects. Keep the offline build and seeded stress checks mandatory.

## M2.1 · Visible status effects

Each fighter can have multiple effects. Show the remaining absorption of Aegis and the remaining owner turns for Grave Toll. Expose explanations through pointer, touch and keyboard. Suppress animation with motion off. Counters update on application, refresh, absorption, cleanse, expiration, undo and replay.

Aegis refreshes to five shield points and has no turn limit. Grave Toll cannot stack. Its usual one-turn countdown advances once per accepted action of the marked fighter, including retained turns. Never decrement on inspection, rejection, the other fighter’s action or each wave. A natural yellow match in any wave or Lay on Hands clears the curse before expiry. Damage first consumes shield. Tools can set longer durations for testing.

## First milestone · Classic duel

Play one complete, untimed encounter against a computer opponent on a shared 8 × 8 board. Support mouse and touch, restart, and replay from a saved state. No backend, spells, equipment, campaign, multiplayer or account system.

## Proposed rules for playtesting

Mara starts at 100 HP (30 in Quick). The Warden starts at 20 HP in both modes. An explicit hp test parameter sets both sides equally. The human starts. Generate a settled board with at least one move. Tile codes follow [the art guide](ART_DIRECTION.md).

1. Tap two orthogonal neighbours or drag one cell. Accept a swap only if it creates a horizontal or vertical run of at least three through a swapped cell. Revert illegal moves without advancing the turn or random stream.
2. Find all maximal runs simultaneously. Count each matched cell once, including intersections. A straight run of four or more earns another turn. A straight run of five or more adds 50% to that run's resource yield, rounded down. Count overlapping qualifying cells once for the bonus. A skull deals one damage, or six for an Ember Skull. The length bonus only affects resources.
3. Credit the active side for all waves. R, B, G and Y each give one corresponding mana per tile. P gives one XP and C gives one gold. S and E match as one skull family. E replaces 10% of skull draws and clears the adjacent eight cells, clipped at edges. Blasts trigger other Ember Skulls. Each removed tile pays once per wave. Only actual runs can grant additional turns or length bonuses. Counters accumulate without spending.
4. Remove the matched cells. At zero HP, clamp to zero and end immediately before refill. Otherwise compact each column downwards, refill and repeat until settled. Cascades can earn an extra turn. Cap the award at one per action.
5. Reshuffle deadlocks deterministically without charging a turn. Retain the active side if an extra turn was earned, otherwise switch sides. Apply identical rules to both sides.

## Opponent

Enumerate legal right and down swaps in row-major order. Prefer immediate lethal moves, then extra turns and damage. Use resource gain to break ties and stable ordering for equal scores. Evaluate visible tiles only. Test a board where the opponent must pick a lethal skull match over a longer mana match.

## Reproduction and acceptance

- A seed recreates the initial board under a fixed rules version. An explicit eight-row fixture supports arbitrary tile layouts, either side to move, HP and resource overrides.
- Provide import, export, board editing, AI pause, single-wave stepping, undo, speed control, legal moves, scores and an event log. Allow loading fixtures by name and seeds by URL.
- Reject malformed imports without changing the current game. Allow unresolved test boards in a dedicated resolution phase.
- A saved mid-cascade state resumes to identical events and final state. A replay from the same initial snapshot and accepted actions produces the same result with animations on or off.
- Show victory or defeat, lock further moves and offer a rematch. No network request is required during play.

## M4 map prototype

The isolated `?map` route simulates movement only. Each unsigned 32-bit seed produces 17 steps, starting in the village and ending at the Hollow Throne. All routes have 10–11 ordinary combats, 2–3 elites, 1 boss, 1–3 merchants and 1–2 camps. A branch can trade a combat for an elite or merchant. The valley's two bridges provide shared junctions. Only immediate successors can be selected. The URL reproduces the layout, while refresh resets the walk. No combat, purchases, healing, rewards or save writes occur in this preview.

## The Gauntlet · playable runs

The Hall and `?run` open the same independent Gauntlet slot. A new paladin starts at level 1 with 40 HP. The seed fixes map geometry, encounters, inventory and board sequence. Save each settled action, purchase, point, spell change and transition. A failed battle awards nothing. Retry restores the same opening build and HP with a different board. End run clears only this slot after confirmation.

Ordinary victories and elites award matched XP and gold plus 30 XP and 10 gold, each increased by the zero-based route step. Level gains increase both current and maximum HP. Recover 15% of maximum HP after victories, 25% with Pilgrim’s Chalice, and 40% at camps, rounded up and capped. Spend points and exchange spells on the map. All 19 unique relics activate immediately. Elites award one unowned relic while supplies last. Shops stock 3–5 unowned relics or the remainder, with no restocking after a purchase. See [the run rules](src/run.js) for costs and effects.

The Death Knight has bonus skull damage. The Archlich opens with six green mana. Every third Hollow King turn triggers Eclipse for 7 damage, increasing to 10 at half health. Victory opens a new ascent at full health with a new seed, retaining the entire build and gold. Enemies gain 7 HP and 4 Sorcery per ascent.

## Gauntlet 4.2 and 5.0

A fresh first map accepts class and difficulty changes until departure. Missing fields mean Paladin and Standard. Save class on the hero and difficulty on the run. Both persist through retry, reload and ascent. The independent Hall character remains a Paladin.

Mara retains 40 base HP and four-point Sorcery thresholds. Cael starts with 32 HP, gains one direct spell damage or healing per three Sorcery, and earns one additional blue mana per blue line before relic multiplication. Flux converts three green to three red and retains the turn. Bolt and Comet reward burning targets. Squall clears a row. Siphon, Comet, Ice Veil and Tempest unlock at levels 2, 4, 7 and 10. Only eligible, distinct class spells may replace the four main slots. Ashfall remains a relic spell.

Gentle ensures at least three shield at battle start and restores 25% of maximum health after victory. Standard and Veteran restore 15%. Veteran adds one enemy direct spell damage. The Chalice adds ten percentage points on all modes. Recovery rounds up and caps at maximum HP. Retry starts with the same pre-fight health and a fresh board.

The map offers a portrait chooser with the passive, HP and four starting spell descriptions and costs. Selecting a portrait only previews it until confirmation. Both new champions use four-point Sorcery thresholds and unlock spells at levels 2, 4, 7 and 10.

- Rhea starts with 34 HP and Sting, Feint, Ambush and Veil. Poison adds two damage per matched skull line and enables conditional critical hits. Remedy, Sap, Expose and Flurry unlock in order.
- Orin starts with 36 HP and Raise, Tithe, Drain and Bone Ward. Each matched skull line restores one HP up to maximum. Raise replaces one red, blue, green or yellow tile with an ordinary skull and resolves matches normally. HP costs bypass shields and cannot be lethal. Pyre, Pact, Hunger and Requiem unlock in order.

Older saves need no migration. New replays using these champions require a build with their spell definitions.

## M6 · Gauntlet progression and Eclipse

Persist the previous XP and level with victory rewards. Show level gains, automatic HP and three points per level before leaving the result. Skipping presentation opens development immediately. Unallocated points carry over. Changes to attributes and equipped spells remain provisional until confirmation. Discarding a draft leaves earned rewards intact. Show active relics and future unlocks. Combat inspection stays read-only.

Display Eclipse on the King's portrait. Count one turn when the King hands the board back to the player. Every third turn deals 7 damage before shielding, or 10 when the King is at or below half health. The existing hit drives the 3D presentation and combat log. Reduced motion and instant play skip animation. No changes to damage, progression thresholds or saved battle state.

## M6.5 · Gauntlet checkpoints and practice (#106)

Manage save keeps Hall and Gauntlet imports separate. A Gauntlet checkpoint is the version 1 run at its last committed action, including the route, champion, difficulty, cycle, inventory, pending rewards or shop stock, and any settled version 5 combat state with RNG and effects. Validate before use. Reject invalid files and stale replacements. Only explicit confirmation replaces the persistent run. Combat animation frames and unconfirmed character edits are transient.

Practice uses a tab-local starting checkpoint and current state. Refresh resumes the current state. Reset restores the starting checkpoint. Practice follows the same map, shop, camp, progression, defeat and ascent rules. Run +0 means ascent 1. Generated worlds use the first connected path to the selected node, full health and the requested build. Skipped nodes grant nothing. The optional map start leaves points unallocated. The isolated King shortcuts use four seed 90 Standard checkpoints from simulated runs and replay normal actions up to the first Eclipse warning when requested. Neither shortcut writes a save.

## M7 · Combat spectacle and balance

Spells use shared visual presets with class-specific variants. Aim attacks between the actual portraits and align targeted casts to the chosen row or tile. Preserve the board during the cast. Use resolved events for status ticks, Eclipse, shield breaks, health and restoration. Playback uses the combat speed control. Off and reduced motion skip the animated spell layer. Cancelling an action invalidates its visual callbacks. Animation timing and cosmetic variations never consume simulation randomness.

Before a new Hollow King battle, set current HP to at least 30. This applies to every difficulty and ascent. The retry baseline is the resulting HP. Loading an active or completed encounter never reapplies the floor. A new loss checkpoint may include a short defeat explanation. Legacy results still offer retry HP without inventing a finishing effect. Duel snapshot and replay formats are unchanged.

## M8 · The Living Gauntlet

New Gauntlet runs and new ascents set `living: true`. Missing flags keep the prior roster, shop pool, King and camps through the current ascent. The Hall stays independent. Established map geometry, retry, progression and reward rules still apply. The expanded run pool contains 35 unique relics. The four rings grant line bonuses before doubling. Named pairs and conditional bonuses appear in the shop, camp and character descriptions.

The final destination uses seed modulo three in King, Broodmother, Frost Sovereign order. Each starts at 38 HP before ascent scaling. All retain the 30 HP player entry floor. For all five signatures and Eclipse, advance the countdown once when the enemy hands the board back to the player. Player moves, retained moves and individual cascade waves never advance it. Every third handoff triggers the special after direct damage and before status ticks. Tap a portrait counter or trait to inspect it. Reduced motion keeps the notice and skips the 3D scene.

| Foe | Signature |
| --- | --- |
| Bell Keeper | Toll drains up to two mana of each colour and deals three damage. |
| Briar Queen | Briars deals three damage and grants a minimum of one shield. |
| Cinder Lord | Caldera deals six damage and applies one action of burn. |
| Broodmother | Four nests mark cells. Clearing one by either side destroys it. Hatch deals two damage per survivor, poisons for one action if at least three remain, then seeds four fresh nests. |
| Frost Sovereign | Starts with five ice cells. Rime deals four damage and adds five more, capped at twelve. Neither side can swap locked cells. Clear on or orthogonally beside ice to thaw it. If no swap remains, thaw the board before checking for reshuffle. |

Elites have one seeded trait. Vampiric heals up to two HP per damaging skull wave. Regenerating heals one per completed action. Explosive strikes for three once at the end of an action at half health or below. At +1 and beyond, every fourth regular combat row in a rotating schedule also gains a trait. At +2 and beyond, bosses have a trait and elites begin with shield equal to the ascent bonus, capped at five.

Camps retain the 40% rest. Before resting, take at most one optional deal. The Blood Shrine exchanges eight nonlethal HP for a relic or pays 15 gold. The Sealed Vault exchanges 35 gold for a relic or pays 22 gold. The Veiled Seer offers eight gold or a ten-gold wager paying 50 on a seeded win. Empty relic pools fall back to the Seer. The choice saves immediately. Reopening the stop cannot reroll or reclaim it.

### M8 character notifications (#112)

The Attributes tab omits spell and relic previews. NEW! appears on each character tab with unread rewards, and on the corresponding cards at the top of the list during review. Opening a tab acknowledges only that category. Changes to stats and equipped spells still require confirmation. Notifications persist across reload, skipped development, and ascent. Class unlocks, elite drops, purchases, camp rewards and the automatic Ashfall spell are included. Starting kits and playtest equipment begin as seen. Checkpoints without notification data infer new items from an outstanding victory when possible.

## Combat spell controls

Hover, focus or tap either spellbook to see the status-style tooltip with type, mana cost, effect, immediate totals and any reason casting is unavailable. Mark missing mana in red. A ready spell shimmers when it becomes available and flashes on cast unless motion is disabled.

Click or use Enter or Space to cast an available untargeted spell. Touch selects it in gold and requires a second tap on the same spell. Targeted spells highlight legal cells on first activation and commit only on a legal target. Escape or tapping away cancels. Inspection never spends mana or advances combat. Keep encounter warnings visible and show aiming instructions while targeting.

## Audio and Hellfire

The main menu remembers independent Sounds and Music switches. The first user interaction unlocks browser audio. Gauntlet combat keeps one biome loop through results, retry and level allocation. Returning to the map automatically restores its shared menu and vendor music.

Sounds includes [five local combat cues](docs/design/m10-audio.md#combat-sound-credits), also available in the Audio Sampler. Confirmed Cinder, Comet, Hellfire and Eruption casts sound at launch. Bell Keeper’s Toll rings once when it resolves, even if a shield absorbs all damage. Eclipse has no bell. A fully absorbed hit sounds a block only if shield points remain at impact. A skull wave that damages HP sounds one hit, replaced by one burst if any Ember Skulls detonate. Reduced motion keeps the same cues.

Hellfire costs five red mana for every caster. Its burn still deals three damage per turn for two turns.
