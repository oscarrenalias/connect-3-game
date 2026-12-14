# Living Gauntlet balance

Run `node tools/balance.js 30 30 3` for the [recorded output](m8-results.jsonl). Seeds 0–29, 30 HP boss floor, four champions and three modes produced 360 AI campaigns. All completed three consecutive ascents including +1 and +2. Two final passes gave identical files. These figures measure seeded AI behaviour. Human players may prioritise nests, ice and relic combinations differently.

| Difficulty | Campaigns | Ascents completed | Total retries |
| --- | ---: | ---: | ---: |
| Gentle | 120 | 360 | 244 |
| Standard | 120 | 360 | 518 |
| Veteran | 120 | 360 | 626 |

An early version of the Briar Queen had two poison spells, inexpensive life drain and three shield on each trigger. She accounted for 753 retries. With Sting, Drain, Blight and one shield she accounted for 263. Cinder Lord accounted for 237, Hollow King 168, Broodmother 141, Frost Sovereign 108 and Bell Keeper 107. These are counts across unequal encounter frequencies, not per-fight rates. For a harder manual check try Mara on Veteran seed 1 (25 retries over three ascents), or Rhea on Veteran seed 26 (22).

The simulator invests in Vitality up to eight, then Might, buys affordable relics in order and takes the first affordable camp choice. It uses the same visible-board AI for both sides. The previous M7 baseline remains reproducible on commit bd05074.
