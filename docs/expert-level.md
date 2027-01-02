# The Expert level (2027-01-02)

A fourth computer above Hard: Hard plus a small trained network. How it was trained and measured: `docs/neural-computer-plan.md` on branch `neural-computer` ("THE HYBRID").

## How it plays
It is Hard, move for move, except when it buys before the endgame look-ahead takes over: there the network rates every card it could buy, and takes another one than Hard's plan if that is worth at
least 2 points of winning chance more. **In kingdoms with both Gardens and Workshop it is exactly Hard**: the network was weak there.

| File | What |
|---|---|
| `js/expert-brain.js` | the thinking: the network's inputs and sums, and Hard's own code for the rest. Worker and tests only, never in the page |
| `data/expert-net.json` | the weights (round 1 of the training, unchanged). They only fit these inputs: changing either means training and measuring again |
| `js/expert-worker.js` | runs it away from the page |
| `js/expert.js` | page side: which games it plays, what it is told, checks its answer with the site's rules, failures |
| `js/app.js` | `expertTurn`: in the engine its seat has no computer, so the game waits there like for a person |

- **It is told** the supply, both played areas, its own hand and discards, which cards are left in its draw pile (sorted), and the rival's unseen cards as one sorted heap with the sizes of hand and
  draw pile. Never the order of a pile, never the rival's hand, never the seed.
- **It never turns into another level.** A first failure is tried again quietly. If it still can't run, the game waits: "Expert could not load", with Try again and Quit. From then on, and once it
  has been loading for 1.5 s, leaving is no loss, challenge games too. Only time in sight counts.
- **Only** with 1 opponent and the 2nd edition's base cards, offline games. Elsewhere the button is off and Hard takes its place. Online rooms, the Daily and the guided game stay as they were.

## Strength (read once each)
- Against live Hard: **60.6% [59.8, 61.5]**, 12,000 games on 1,200 held-out kingdoms without the pair Gardens + Workshop (run 53306937320).
- Over all random kingdoms about 59% (reasoned: about 1 in 7 has the pair, and there it is even). So its rating on the profile is 1560 (Hard 1500).
- Plans searched to beat it, 24 other kingdoms (run 53306945436): passed its bar (none above 55% with the lower bound above 50%). The worst, 55.5% [48.4, 62.6], was played
  again 2,000 times (run 53316192058): 50.1% [48.1, 52.2], no hole. The other 23 are below 50%, average of all 23.1%.
- In Gardens + Workshop kingdoms the strongest known counter-plan gets 57.3%: the same as against Hard.
- **Known weakness: engines.** A rival that builds an engine and plays it well beats the Expert 67.4% [62.4, 72.4] in kingdoms with Village, cards that draw and an extra buy (23% of all random ones),
  76.3% where Chapel or Sentry is there too (run 53326571673, 1,152 games). It calculates better than a person, so that is no forecast for people. But with Chapel or Sentry a good
  buying list alone, played without calculating, already wins 58.2% [52.3, 64.1]: a person who knows such an engine can do that. Against Hard the rival gets 73.1%.

## Bars for the page (the lead's order of 2027-01-02, written here before its timing run)
| What | Bar |
|---|---|
| slowest decision at a quarter of a processor | 1.5 s or less |
| download | 1 MB or less |
| same answers as the tested computer | all of them on the fixed set (`tests/data/expert-games.json`, 24 games) |
| hidden cards | none in the real messages; planted peeks are noticed |
| any way out while it can't load | no loss |
| without internet | a whole game |

## Time (GitHub run 53308592544, `tests/expert-time.mjs`: every question of 13 games, endgames included, 451 decisions, all answers right)
| Browser | 95% are under | slowest | loading the files |
|---|---|---|---|
| Safari's engine | 29 ms | 78 ms | 31 ms |
| Chrome | 24 ms | 60 ms | 31 ms |
| Safari's engine, held to a quarter of one processor | 199 ms | **1,196 ms** | 490 ms |
| Chrome, held to a quarter of one processor | 102 ms | **400 ms** | 197 ms |

The slowest are Hard's own endgame look-ahead, not the network. A fixed loop took about 11 times as long in the slowed Safari, so that row is stricter than a quarter.

## Tests
`node tests/expert.test.js` (files, messages, failures) · `node tools/expert-faults.js` (breaks the files in one place at a time; each must be noticed), `node tools/expert-ui-faults.js` (the same for the page) · `node tests/expert-ui.mjs` (the real page,
iPhone and laptop size) · `node tests/expert-time.mjs`. On GitHub: push to `expert-check/<name>`.
