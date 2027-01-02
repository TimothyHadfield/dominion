# The Gardens hole in Hard (branch `hard-gardens`, 2027-01)

## WHERE IT STANDS (2027-01-02, stopped for a chat reset)
**The hole is real, its cause is measured, a good fix is found on development kingdoms but NOT built. `js/` is untouched; no bar has been
played; seeds 4201, 4301, 4401 and 4501 are unread.** `tests/gardens.test.js` is written but never run, and must fail until the fix is in.

**Step 1** (80 fresh kingdoms with both cards, seed 1101, 1,600 games each): found5 77.8% [74.2, 81.4], found6 79.3% [75.6, 83.0] against Hard.
In 77 of 80 Hard plays its own Workshop / Gardens rush and loses about 81%; in the other 3 it picks 2 Witches and the found plans get 3 to 5%.
Gardens without Workshop but with a helper card (40 kingdoms, seed 1102): found5 wins 0 of 800 games.
**Not played yet:** found6 on `helper`, both on `nohelper` (1103), the plan searches 1202 and 1203. Paused to free the laptop, can't change the go-ahead.

**Step 2, why** (20 development kingdoms, seed 7101, plans only, no look-ahead): the search does pick the rush; the rush's recipe is weak.
The plans beat each other in a circle: Hard's rush beats Big Money 87%, found6 beats the rush 82%, Big Money beats found6 95%. The recipe
was tuned against Big Money only, and the found plan is not on the candidate list (and could not win there: it never beats all finalists).
Changing only the order (Gardens before Workshops) already gets 88% against the rush, but 49% against Big Money.
**So don't just adopt the found plan: it would close the hole and make Hard lose to money players. The bars below don't test that; also check new Hard against Medium.**

**Step 3, best candidate so far, `z3` in `tools/gardens/try.js`** (uses only rules `js/bots.js` already has):
Province; Workshop up to 1; Gardens if the Gardens pile is at 7 or less (someone started); Gardens if the Workshop pile is at 3 or less;
Workshop up to 8; Gardens; Duchy once the Gardens are gone; Workshop up to 10; Estate; Copper.

| No look-ahead, 20 kingdoms, seed 7204 | Big Money | Medium | best non-Gardens plan | old rush | found5 | found6 | "1 first + e" |
|---|---|---|---|---|---|---|---|
| Hard's rush now | 86 | 71 | 67 | 50 | 19 | 18 | 2 |
| z3 | 93 | 84 | 78 | 91 | 61 | 60 | **44** |

**Open problem:** "1 first + e" (1 Workshop, then Gardens, Workshops to 8, Duchy, Workshops to 10, Estate, Copper) gets about 56% against z3, so bar 2
may fail. That plan is itself bad against money (58%, and 41% against Medium).

**Exact next step:** `node tools/gardens/try.js 14 7205 both 20 "^k"` (about 5 minutes; it was stopped after k0 and k1): is there a plan that keeps about 90
against money and holds "1 first + e" to 50? Then: put the winner in `gardens()` in `js/sim.js`; give the app's plan cache a new number without
turning on plan search v3 (`PLAN_V` 3 would; split the method number from the cache number, and update `tests/arena.js`); raise the `?v=` stamps of sim.js and
worker.js; remeasure `gardens:Workshop` in `js/strength-data.js`. Check before changing them too: Ironworks and Woodcutter (`why.js` and `try.js` take
those groups; same function) and 3 to 4 players (the Gardens pile is then 12, so "7 or less" comes late). Commit the fix, then play the bars:
`node tools/gardens/lanes.js step4`, bar 4 with `match.js --group elsewhere --seed 4501`, `node tests/gardens.test.js`, all test suites.
Finish step 1 with the `helper` found6, `nohelper` and search lines of `lanes.js step1`. At most 2 heavy processes; check `wt/_slots/quiet.lock` first.
The bars are in the rules below, unchanged. Nothing goes to main before the auditor has looked.

**The finding** (run 53267765218, hole check of the trained-computer pilot): in 2 of 12 kingdoms a plan search beat Hard 84.3% and 82.8%.
Both have Gardens and Workshop. The plan: Gardens first, Workshops up to 8, then 10, Duchies once the Gardens are gone, Estates at 2 Gardens left.

## Rules, written before the first counted game
Tools: `tools/gardens/` (`table.js` players and kingdoms, `match.js` matches, `search.js` the plan search). `old` = Hard of 2027-01-01, its own
copy. Base game 2nd edition, 2 players. Every shuffle is played twice with the seats swapped. Intervals are 95%, over kingdoms.
The found plans play as in the search: unchanged, with the never-end-on-a-loss rule, without the look-ahead.

**Step 1, how real and how wide** (each seed is read once)
| Match | Kingdoms | Seed | Pairs each |
|---|---|---|---|
| found5 and found6 vs old | 80 with Gardens + Workshop (`both`) | 1101 | 10 |
| found5 and found6 vs old | 40 with Gardens, no Workshop, but a gainer or +Buy card (`helper`: Artisan, Bureaucrat, Bandit, Market, Festival, Council Room) | 1102 | 10 |
| found5 and found6 vs old | 40 with Gardens and none of these (`nohelper`) | 1103 | 10 |
| plan search vs old | 6 `helper` and 6 `nohelper` | 1202, 1203 | 40 tries |

**Stop** if neither found plan has its lower bound above 55% on `both`.

**Step 2** is measuring on development seeds (7000 to 7999), never used for a bar. Same for choosing the fix.

**Step 4, the bars for the fix** (new seeds, each read once, after the fix is committed)
1. found5 and found6 vs new on 80 `both` kingdoms × 10 pairs, seed 4201: share at most 52% and upper bound under 55%, each.
2. plan search vs new, 12 `both` kingdoms, seed 4301: no kingdom above 55% (by the replay on new shuffles, lower bound above 50%, the definition that found the hole).
   Any kingdom above 55% without that lower bound is named in the report.
3. new vs old on 80 `both` kingdoms × 10 pairs, seed 4401: lower bound above 50%.
4. new vs old on 200 random kingdoms without both cards (`elsewhere`), seed 4501: the same plan everywhere (then play is identical, since
   `js/bots.js` is unchanged), or else lower bound above 49%.
5. time per decision of new at most 1.10 × old, both sides timed in the same games of bar 3. The plan search itself is timed too and reported.
6. Easy and Medium play exactly as before: replay of whole games, old code against new.

A failed bar is reported as failed. A second fix would get new seeds.

## Log
