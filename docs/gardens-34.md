# A Gardens + Workshop recipe for 3 and 4 players (branch `hard-gardens-34`, 2027-01)

## WHERE IT STANDS
**Version 1 passed every bar, read once (run 53298570787, 2027-01-02).** It is in `js/sim.js` on this branch, merged with main d1ccaea, build 38. Next: an auditor looks, then the lead merges.

| Share of one person among Hards, % [95%] | 3 players: new | today's | 4 players: new | today's |
|---|---|---|---|---|
| found5 | 2.1 [1.0, 3.1] | 31.1 | 1.3 [0.3, 2.2] | 5.7 |
| found6 | 2.1 [1.1, 3.1] | 45.9 | 2.4 [1.3, 3.6] | 19.6 |
| "1 Workshop, then Gardens" | 10.7 [7.5, 13.9] | 74.8 | 20.0 [17.7, 22.4] | 51.6 |
| Big Money | 9.2 [7.3, 11.0] | 4.9 | 0.2 [0.0, 0.5] | 2.0 |
| Medium's plan | 19.5 [16.4, 22.6] | 12.8 | 2.8 [1.8, 3.9] | 6.6 |
| best plan that isn't a Gardens rush | 25.8 [21.8, 29.7] | 12.6 | 1.5 [0.4, 2.6] | 5.9 |
| strongest known counter-plan (no bar) | 31.2 [27.8, 34.7] | 73.8 | 22.3 [20.0, 24.6] | 54.2 |
| even share | 33.3 | | 25.0 | |

Time per decision 0.10 (3) and 0.05 (4) times the old Hard's. With 3 players money players do get more than against the old Hard (still under an even share): that is the price of closing the big hole.
The counter-plans were found by our own search against earlier versions; no fresh search was run against the final version, so say "much harder to beat", not "closed". Not timed on a phone.

Started 2027-01-02 from `hard-gardens` b0db3d1. Lower priority than the trained computer's self-play.
Development search: `tools/gardens/manyduel.js`. Why this exists: `docs/gardens-hole.md`, bars 10 and 11.

**Until the lead says otherwise (2027-01-02): at most 7 GitHub jobs at once over all Dominion lines, self-play first.** So this line plays 1 job at a time (`max-parallel: 1` in `gardens.yml`).

**The problem:** with 3 or 4 players Hard still plays the old rush. One person with "1 Workshop, then Gardens" wins 72% among two Hards (even share 33.3%) and 54% among three (25%).
The 2-player recipe stops that (7% and 17%) but loses to money: Big Money wins 88% and 62% among new Hards, because the Hards race each other.

## Rules, written before the first counted game
Limits: 8 job-hours in all; stop after two versions that miss a bar. Development seeds 7000 to 7999. Nothing goes to main before an auditor has looked.
A "person" below is one seat; all other seats are Hard, whole, as on the site. Kingdoms with Gardens and Workshop, 3 shuffles each played once from every seat. 95% intervals over kingdoms.

| Bar | Size | Seeds, version 1 | Seeds, version 2 |
|---|---|---|---|
| A. For each of 6 people (found5, found6, "1 Workshop, then Gardens", Big Money, Medium's plan, the best plan that isn't a Gardens rush), at 3 and at 4 players: the lower bound of their share is at or below the even share (33.3% / 25%) | 80 kingdoms each | 6803, 6804 | 6813, 6814 |
| B. Kingdoms without both cards, and every 2-player game: exactly the same computer as b0db3d1 | test, whole games replayed | | |
| C. Time per decision at most 1.10 times b0db3d1's, both timed in the same tables (one new Hard and one old among Mediums) | 20 kingdoms | 6823, 6824 | 6833, 6834 |

Reported without a bar: the same six people among today's Hards, and the best counter-plan the search knows.
Each seed is read once. A failed bar is reported as failed.

## Log
Development seeds, no look-ahead; numbers are a person's share divided by the even share, everybody else plays the recipe.
- `gardens-run/many1`, run 53290612634 (7 minutes): 4 searches, 30 new recipes and 25 counter-plans, kept in `tools/gardens/manyfield.json`.
- `gardens-run/many2`, run 53291617946 (1 minute), `manychoose.js`: every recipe against all of them, 16 kingdoms. Worst person: **4 players** A2champ7 and A2champ8 1.00 (money players 0.08
  and 0.13), today's recipe 2.29, the 2-player recipe 3.53. **3 players** A1champ8 1.14 (money players 0.61), next A2champ4 1.30, today's 2.37, the 2-player recipe 2.83.
- `gardens-run/many3`, run 53291971215 (46 minutes): a second search for 3 players from those, with the 14 hardest known plans at the table from the start. 44 more recipes, 33 more
  counter-plans. New counters push A1champ8 to about 1.5; the best now settle near 1.2 (8 kingdoms, a quick look).
- `gardens-run/many4`: all 3-player recipes, and the 4-player recipes A2champ5, A2champ7, A2champ8, A3champ2, against the whole enlarged field, 16 kingdoms.
  **Rule for the choice, written before reading it:** the smallest worst person among the recipes whose money players stay at 0.90 or less; 3 and 4 players separately.
  Run 53297187141: **3 players B2champ12** (worst 1.04, money players 0.88; next B0champ5 1.09 and 0.50), **4 players A2champ8** (1.02 and 0.13).
- **Version 1 in `js/sim.js`:** `gardens('Workshop', 3)` and `(…, 4)`, those two without the rules that never act (300 whole games identical to the searched ones). Hard still
  decides with its old search whether to rush at all (15 of 16 kingdoms); only the recipe is swapped, in `forTable`. Bars A and B speak of Hard whole, so the other plans count too.
- `gardens-run/many5`: version 1 with and without the endgame look-ahead against the six people, 24 kingdoms, seeds 7963 and 7964.
  **Rule, written before reading it:** for each number of players keep the look-ahead, unless the worst person's share / even share is more than 0.05 lower without it.
  Added before reading it, after a first look at the time (3 kingdoms, 1.71 times today's with the look-ahead): also drop it where the time on development seeds 7973/7974 (20 kingdoms) is over 1.10.
  Run 53297701185: worst person 33.8% with and 29.4% without it (3 players), 17.2% and 16.3% (4 players). Time with it 1.53 and 1.32 times today's. **So no look-ahead for either recipe.**
- Two new tests in `tests/gardens.test.js` cover bar B and the old hole; both fail on main's `js/sim.js` ("1 Workshop, then Gardens" 73% with 3 players) and pass here.
- `gardens-run/bars34-v1`: bars A and C for version 1, `{"step": "bars34", "version": 1}`, 3 jobs one after another. The best known counter-plans (reported, no bar) are B0c8 (3) and B3champ8 (4).
- Seen on the way, not changed: **Hard in online rooms plays its plan without the endgame sense and the look-ahead** (`js/online-game.js` uses the bare plan). The bars measure Hard on this device.
