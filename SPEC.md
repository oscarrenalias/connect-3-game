# Second milestone · Oath and Ash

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
