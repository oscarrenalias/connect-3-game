# M2 · Oath and Ash

The owner selected distinct abilities for the current fighters and a paladin role for Mara. Keep both names and the approved portrait identities. The first playable balance pass uses 40 HP per fighter, or 30 in Quick. Classic mode retains M1.

## Mara · Paladin of the Dawn

A sworn guardian who can spend yellow mana on immediate damage or save it for healing and board control. Use her existing ochre mantle and steel gorget. Use ivory light, a brass sunburst and a shield motif for her abilities.

| ID | Name | Mana | Resolution |
| --- | --- | --- | --- |
| smite | Smite | 6 yellow | Deal 5 damage to the opponent. |
| aegis | Aegis | 3 blue + 3 green | Set shield to 5. Absorb incoming damage until depleted. Recasting refreshes the pool to 5. Disable at full shield. |
| lay_hands | Lay on Hands | 6 green + 3 yellow | Restore up to 6 HP and cleanse Grave Toll. Legal at full HP if cursed. |
| judgment | Judgment | 6 red + 3 yellow | Choose a row. Clear all eight tiles, collect resources and trigger skull damage and Ember blasts. |

## The Warden · Fallen sovereign

An undead ruler who uses his opponent’s injuries, drains health and changes the value of the shared board. Use tarnished iron, cold violet smoke and ember-red cracks.

| ID | Name | Mana | Resolution |
| --- | --- | --- | --- |
| ruin | Ruin | 6 red | Deal 4 damage, or 7 if the target starts the cast at or below half HP. |
| siphon | Soul Siphon | 3 blue + 3 green | Deal 3 damage. Restore HP equal to actual HP lost by the target, capped at the caster’s maximum. Shield absorption gives no healing. |
| kindle | Kindle the Dead | 6 green + 3 red | Upgrade one ordinary skull to an Ember Skull and retain the turn. No immediate blast. Require an ordinary skull. |
| grave_toll | Grave Toll | 6 yellow + 3 blue | Mark the opponent. At the end of their next accepted action, deal 8 damage unless they cleanse it or match yellow. Show the escape condition before they move. Cannot stack. |

## Turn contract

- Only the active fighter at a settled decision boundary may cast. Require an equipped ability, enough mana and a legal target. Show the prospective cost and effect before committing. Cancelling targeting or choosing an illegal target spends nothing and leaves the turn and PRNG intact.
- A cast replaces a swap. Deduct mana once. Resolve primary effects, then any resulting waves using the existing engine. A commanded clear pays normal tile yields and triggers Ember blasts. It is not a natural match. Only natural lines of four or more grant bonus turns, capped at one per action including retained-turn spells.
- Grave Toll checks natural yellow matches from any wave of the marked fighter’s next action. Blast-only yellow removals do not count. A qualifying match or cleanse removes the curse before damage. Otherwise the shield absorbs damage first. Resolve the curse before handing over control, including on an extra turn. A terminal result stops all remaining effects.
- Aegis and Soul Siphon compete for the same two colours. A player facing Grave Toll can match yellow, charge Smite and remove the curse in one action. If no yellow move exists, healing, a shield or a lethal counterattack can still help.

## Future enemies

Separate fighter definitions from ability definitions. A fighter references a stable ID, display name, portrait family, base stats, ordered ability IDs and an AI preference profile. Support one to four abilities without reserving empty slots. Keep colours, costs, targeting, ordered effects, icons and turn policy on the ability definition. Resolve reusable effects by ID in the engine. Avoid rules keyed to names, portrait positions or which side is human.

Both sides use the same legal-action and resolution functions. AI evaluates visible swaps and legal casts, including shields, capped healing, lethal moves, retaliation risk and possible follow-up skull matches. Never sample future draws to rank moves. A new enemy built from existing effects should require only data and art.

## Interface and verification

Keep the board visible. Show equipped abilities under each portrait on wide screens and a compact accessible tray on phones. Show costs, disabled reasons, shield points, curse warning and cast previews. Highlight the Warden’s chosen spell and target before resolving. Support touch, keyboard and reduced motion. Keep the existing turn banner.

Record cast ID, actor and target in the action log. Version ability definitions, pending effects, mana and statuses in snapshots. Preserve M1 replay behaviour. Include an editor for preparing exact cast scenarios. Follow AGENTS.md for every change. Each ability requires an automated browser test from selection through resource payment, effect and turn resolution. Cover cancellation, blocked damage, lethal effects, chain reactions, AI targeting and replay from a fresh context. Add a test enemy using a different subset of existing abilities to verify data-driven reuse.

## Baseline for first playtest

A diagnostic over 2,000 seeded duels (0–1999, 40 HP each, current swap-only AI, no spells spent) found that 1,047 first-side fighters and 1,007 second-side fighters reached at least one proposed cost by their own fifth action. The check included missing HP for healing and ordinary skull availability for Kindle. This does not predict caster win rates. Reassess battle length, first-mover advantage, casts per duel and unused abilities with both AIs casting before changing production HP.

## First casting simulation

Run `npm run simulate -- 10000` with catalog 1. Seeds 0–9999 alternate the opening side. Both bots use the same visible information as a human. All 10,000 duels settled, averaging 55.97 actions and 13.69 casts. The longest took 146 actions. Mara won 5,403 and the Warden 4,597. The opening fighter won 5,821, including 3,112 Mara openings. This suggests an opening advantage. Human play may differ.

| Mara | Casts | Warden | Casts |
| --- | ---: | --- | ---: |
| Smite | 12,768 | Ruin | 17,341 |
| Aegis | 31,791 | Soul Siphon | 24,313 |
| Lay on Hands | 6,935 | Kindle the Dead | 8,895 |
| Judgment | 18,974 | Grave Toll | 15,889 |
