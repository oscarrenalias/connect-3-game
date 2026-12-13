# Gauntlet balance review

Run `npm run balance -- 100` to replay seeds 0–99 for each combination. Both sides use the deterministic combat AI. Each seed selects a route by its remainder modulo the number of paths. The hero buys affordable relics in display order, keeps the starting spellbook and invests in Vitality up to eight, then Might. A run stops at ascent two or 60 retries. These are AI benchmarks. Human players and spell-focused builds may have different results.

| Champion | Difficulty | Reached ascent two | No retries | Total retries | Hollow King losses |
| --- | --- | ---: | ---: | ---: | ---: |
| Mara | Gentle | 100 | 51 | 98 | 51 |
| Mara | Standard | 100 | 24 | 310 | 214 |
| Mara | Veteran | 100 | 18 | 416 | 233 |
| Cael | Gentle | 100 | 68 | 52 | 35 |
| Cael | Standard | 100 | 41 | 294 | 204 |
| Cael | Veteran | 100 | 33 | 372 | 221 |
| Rhea | Gentle | 100 | 55 | 95 | 72 |
| Rhea | Standard | 100 | 22 | 359 | 234 |
| Rhea | Veteran | 100 | 19 | 367 | 199 |
| Orin | Gentle | 100 | 63 | 58 | 40 |
| Orin | Standard | 100 | 34 | 175 | 117 |
| Orin | Veteran | 100 | 32 | 220 | 127 |

Cael initially cleared 73 Standard routes without retries. Raising Bolt, Squall and Cinder costs and reducing Flux output brought this to 41. The first Veteran trial cut recovery to 10% and left one run per class unfinished. Returning to 15% with the enemy spell bonus retained let both finish all 100. The Hollow King still accounts for roughly two thirds of Standard retries. Keep the original Standard rules and check late-run HP and boss attempts during human playtesting.

Orin initially cleared 67 Standard routes without retries. Increasing all four opening costs brought him to 34. Rhea is close to Mara on Standard but needs more retries. Check how often human players can exploit poison before changing those costs.

## M5.1 cross-check

Using the same strategy, run `simulate(seed, hero, "standard")` from `tools/runs.js` for each champion on seeds 100–199. All 400 reached ascent two. P90 is the 90th smallest retry count per 100 routes.

| Champion | No retries | Total retries | Hollow King losses | Median retries | P90 retries |
| --- | ---: | ---: | ---: | ---: | ---: |
| Mara | 28 | 334 | 235 | 1 | 9 |
| Cael | 44 | 287 | 193 | 1 | 6 |
| Rhea | 35 | 368 | 214 | 1.5 | 12 |
| Orin | 40 | 216 | 156 | 1 | 5 |

Across both Standard samples, Cael leads on clean clears (85/200). Orin needs the fewest retries (391/200 runs), and Rhea the most (727/200). Rhea's clean clears rise from 22 to 35 in the second sample, so a single clean-clear ranking hides how punishing her hardest routes are. The Hollow King accounts for 1,567 of 2,343 retries (67%). Review boss entry HP, poison uptime and how players spend skill points before changing costs. The AI uses only starting spells.
