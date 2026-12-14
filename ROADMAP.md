# Roadmap

**Current phase — M6 Gauntlet progression.** See [Oath and Ash](docs/design/m2-abilities.md) and [M2 tasks](https://github.com/oscarrenalias/connect-3-game/issues?q=label%3Amilestone-2). The owner approved the neutral portraits and seven designs on 12 December. The revised HUD leaves the optional action area collapsed. See [the M1 issues](https://github.com/oscarrenalias/connect-3-game/milestone/1) for current status.

| Target | Exit condition |
| --- | --- |
| 0.1 | JavaScript scaffolding and CI run a browser smoke test and engine tests |
| 0.2 | Seeded boards, swaps, all match shapes, gravity and cascades pass fixtures |
| 0.3 | AI and combat complete reproducible headless duels |
| 0.4 | Editor, snapshots, undo and replay reproduce a mid-chain bug |
| 0.5 | A complete duel works with placeholder planes and mouse or touch |
| 0.6 | Validated asset build produces an atlas, portraits, manifest and preview gallery |
| 0.7 | Approved HUD, seven sprites and two sets of four portraits are integrated |
| 0.8 | Effects support depth, reduced motion and fast-forward |
| 0.9 | Playwright and simulation suites verify the [acceptance criteria](SPEC.md) |
| 1.0 | One playable browser duel ships with local assets and tested restart and replay |
| 2.0 | Both fighters cast four distinct abilities in the browser with AI previews, targeting, replay and automated coverage |
| 2.1 | Buffs and debuffs are visible, inspectable and replayable on desktop and mobile |
| 3.0 | Main menu, character progression, local saves, encounter selection, results, relics and spellbooks work across desktop and mobile |
| 4.0 preview | Generate a reproducible branching map and simulate a complete route without changing the saved character |
| 4.1 | Play through a saved route, retry defeats, trade and rest, defeat the Hollow King and continue with all relics |
| 4.2 | Compare full runs on three difficulties with the same seeds and report losses per foe |
| 5.0 | Choose Mara or Cael before the first combat, retain the choice across ascents and use class-specific spells and portraits |
| 5.1 | Preview starting spells under the portraits and play Rhea the Rogue or Orin the Necromancer |

## M6 · Victory and character development (#104)

| Target | Exit condition |
| --- | --- |
| 6.0 | Animate victory XP across level thresholds and open development automatically. Allow skipping and reduced motion. |
| 6.1 | Preview and confirm attribute allocation from results or the map. Show unspent points. |
| 6.2 | Review new spell costs and effects, replace a slot or retain the current book. |
| 6.3 | Inspect all active relics in the shared character sheet. |
| 6.4 | Count down Eclipse at the Hollow King’s portrait. On the actual hit, render a 3D eclipse or a static reduced-motion notice. |
| 6.5 | Export and restore Gauntlet checkpoints, practice a copy, jump to any reachable node on later runs and replay the Hollow King or Eclipse (#106). |

## M7 proposal · Gauntlet balance and defeat feedback

The [four-class review](docs/design/gauntlet-balance.md) points to the Hollow King and repeat losses as the next priorities. Keep the current rules as the baseline.

| Target | Exit condition |
| --- | --- |
| 7.0 | Compare all four champions on identical routes. Report median and P90 retries, boss entry HP, losses by encounter and spell usage. Separate seeds 0–99 from 100–199. |
| 7.1 | Show what ended a fight and the next retry’s starting HP on defeat. Use the M6 countdown to explain Eclipse losses. Verify on desktop and phone, including reload and retry. |
| 7.2 | Compare one balance change at a time against the baseline. Review difficult Rhea routes and boss losses with human playtests. Keep changes only if they reduce repeated losses without erasing class differences or reversing difficulty order. |
