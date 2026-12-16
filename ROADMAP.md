# Roadmap

**M8 The Living Gauntlet is complete. Next up is [M10 Audio](#m10-audio), followed by M9 character specialisations.** See [Oath and Ash](docs/design/m2-abilities.md) and [M2 tasks](https://github.com/oscarrenalias/connect-3-game/issues?q=label%3Amilestone-2). The owner approved the neutral portraits and seven designs on 12 December. The revised HUD leaves the optional action area collapsed. See [the M1 issues](https://github.com/oscarrenalias/connect-3-game/milestone/1) for current status.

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

## M7 · Combat spectacle and balance (#103, #108)

| Target | Exit condition |
| --- | --- |
| 7.0 | Reproduce baseline and experimental results for all four champions and three modes on seeds 0–99 and 100–199. |
| 7.1 | Name the final damage source and retry HP on defeat, including reload and Eclipse. |
| 7.2 | Share a renderer between the approved gallery and combat. Open Spell Gallery from Playtest. |
| 7.3 | Integrate fire, frost and lightning. |
| 7.4 | Integrate holy, poison, darkness and life drain. |
| 7.5 | Integrate physical attacks, healing and wards, including Ice Veil and Bone Ward. |
| 7.6 | Target debuffs, mana, row clears and skull changes at the affected portrait or cells. |
| 7.7 | Synchronize impact, shield breaks and feedback with combat resolution. |
| 7.8 | Exercise phone layouts, speed controls, reduced motion, gallery playback and retry flows. |
| 7.9 | Apply the approved minimum of 30 HP on boss entry. Compare repeat losses and difficulty order in the [M7 report](docs/design/m7-balance.md). |

## M8 · The Living Gauntlet ([#110](https://github.com/oscarrenalias/connect-3-game/issues/110))

| Target | Exit condition |
| --- | --- |
| 8.1 | Six regional opponents with original portraits and distinct spell selections. |
| 8.2 | Bell Keeper, Briar Queen and Cinder Lord have visible countdowns and signature 3D effects. |
| 8.3 | Seed selects one of three final bosses. Players can clear nests or break ice. |
| 8.4 | Optional camp encounters offer a shrine, treasure vault or wager. |
| 8.5 | 35 stackable relics including complementary pairs. |
| 8.6 | Elite traits are visible, inspectable and retained on retry. |
| 8.7 | Ordinary foes acquire traits on +1. Bosses gain traits and elites gain armour from +2. |
| 8.8 | [Multi-ascent simulation](docs/design/m8-balance.md), save round trips, mobile and desktop checks. |

## M8 combat polish (#114)

Inspect both spellbooks in combat. Cast directly with a mouse or keyboard, confirm by tapping the same spell on touchscreens and select board targets without a separate confirmation.

## M10 Audio

**First deliverable — standalone audio gallery.** Follow the spell gallery approach. Let the player audition individual effects and music loops before integrating them into the game.

**Approved first game slice.** Use the physical swap, match and extra-turn cues from the sampler, including its stepped and capped cascade pitch. Play the original Hall loop in the main menu and on the Gauntlet map. Return to combat effects and the remaining music after a separate listening pass.

**Approved screen music.** The main menu, map and vendor share A Small Fire Will Do. Camp uses Sleep Talking. See the [credits and playback notes](docs/design/m10-screen-music.md).

**Approved biome music.** The six CC0 recordings and source credits are listed in the [M10 audio notes](docs/design/m10-audio.md).

| Target | Exit condition |
| --- | --- |
| 10.1 | Build the audio engine with volume controls and mute settings that persist across sessions. |
| 10.2 | Give tile swaps, matches, cascades and extra turns distinct sounds. |
| 10.3 | Synchronise spell sounds with the existing 3D casting and impact effects. |
| 10.4 | Make damage, healing, shields and status effects recognisable by sound. |
| 10.5 | Give boss mechanics signature sounds, starting with the Hollow King’s Eclipse. |
| 10.6 | Provide ambient music for menus, exploration and combat. |
| 10.7 | Add distinct cues for victory, defeat, levelling up and rewards. |
| 10.8 | Verify mobile playback, mixing and performance on desktop and mobile, including during long cascades and overlapping effects. |

## Delivery order after M8

Keep milestone numbers stable. **M10 sound effects, ambient music and combat audio** comes first. **M9 character specialisations, passive skills and build customisation** follows. Later proposals include M11 environments and M12 achievements, bestiary and collection tracking.
