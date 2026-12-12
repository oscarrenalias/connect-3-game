# Roadmap

**Current phase — playable prototype validation.** The owner approved the neutral portraits and seven designs on 12 December. The revised HUD leaves the optional action area collapsed. See [the M1 issues](https://github.com/oscarrenalias/connect-3-game/milestone/1) for current status.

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

Add tests with each feature. Review game length and skull damage before freezing balance. Defer spells, equipment and campaign progression until after the first milestone.

## Next combat review

Prioritize a small set of mana-powered spells and special attacks in the next playtest discussion. Compare pacing with the 20 HP Warden and Ember Skull before setting permanent HP or damage values.
