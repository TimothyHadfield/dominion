# The Gardens hole in Hard (branch `hard-gardens`, 2027-01)

## WHERE IT STANDS (2027-01-02, the fix is built, the counted bars are started)
**The fix:** a new recipe for the Workshop / Gardens rush in `gardens()` in `js/sim.js`, for Workshop only. `js/bots.js` is untouched. Rules in order: Province;
Duchy once the Estate pile is at 7 or less; Gardens once 4 Workshops are gone; Workshop up to 2; Duchy; Estate once 7 Workshops are gone; Silver up to 7;
Gardens; Estate once 4 Gardens are left; Copper. Also changed: the plan cache number (`PLAN_V` 4), the rush's number in `js/strength-data.js`
(95.6% against Big Money, was 88.5%), version stamps (build 34).

**How it was chosen** (development seeds, no look-ahead): `duel.js` runs dev1 53278149329 and dev2 53281709170 improved recipes against their own counter-plans;
`choose.js all 8 12` then played each lane's last recipe against the other 159 plans of `field.json`. Rule written before dev2 was read: smallest loss to the best
counter among those with money at 90 or more and the best other plan at 75 or more. Chosen: M12last, worst counter 58.1% (next: M03last 60.2%).
z3, the first candidate, lost 80 to 91% to its counters.

**Checked before the bars:** `node tests/gardens.test.js` 4 passed (new against old 99.1%, found plan against new 2.4%, no look-ahead; before the fix 50.0% and 85.9%);
all older suites pass (26 + 4 + 12 + 17 + 32 + 6 + 14 + 7).
**3 and 4 players** (`multi.js 8 7501 24`, 8 kingdoms, small): among Mediums the new rush wins 84% at 3 (old rush 95%) and 64% at 4 (old 79%); among old rushes 77% and 46%
(even share 33% and 25%). So with more than 2 players it gives up something against money players. No bar covers this: for the auditor to judge.

**THE FIRST COUNTED RUN (53285989160), read once: bars 2 and 5 FAILED, so this version is not finished.**
| Bar | Result |
|---|---|
| 1 found5, found6 | passed: 5.0% [4.0, 6.0], 4.7% [3.7, 5.7] |
| 2 plan search | **FAILED**: 9 of 12 kingdoms above 55% with a lower bound above 50% (55.3 to 64.0; mean of all 12: 54.7%) |
| 3 new vs old | passed: 97.7% [96.9, 98.6] |
| 4 elsewhere | passed: the same plan in all 200 |
| 5 time per decision | **FAILED**: 4.31 ms against 2.59, ratio 1.67 (limit 1.10); plan search 716 ms against 676 |
| 6 Easy and Medium unchanged | passed (`tests/gardens.test.js`) |
| 7 money | passed: Medium 84.0 (old 71.1, +12.9 ± 3.4), Big Money 94.6 (old 88.2, +6.4 ± 1.9) |
| 8 Ironworks, Woodcutter | passed: the same plan |
| 9 "1 Workshop, then Gardens" | passed: 25.2% [23.2, 27.1] |
| no bar: strongest known counter | 63.3% [61.6, 65.0] |

**What bar 2 shows:** in kingdom #7 the winning "attacker" is the new recipe itself, unchanged, only without Hard's endgame look-ahead: 55.5%. In `js/bots.js` the look-ahead
always imagines its rival playing Big Money (`RIVAL`), which is wrong in a Gardens race; it is also what costs the time. Under test on development seeds
(`gardens-run/look`): the recipe with and without the look-ahead. A second version gets NEW seeds for every bar.

**The cause, measured** (run 53287346503, development seeds 7811 and 7821, 24 kingdoms, 480 games a line; share of the recipe with / without the look-ahead): against itself without
it 42.0 [39.3, 44.6] / 50; "1 Workshop, then Gardens" 75.8 / 85.1; strongest known counter 34.9 / 40.3; best other plan 83.9 / 82.0; Medium 85.9 / 86.1; Big Money 96.4 / 95.8.
Plan search against the version without it: 0 holes in 4 kingdoms (43.5, 50.5, 43.0, 14.2).
**VERSION 2 = the same recipe, played without the look-ahead** (`hardFor` in `js/sim.js`). Its bars: `gardens-run/bars2`, the same bars, sizes and limits as above with
NEW seeds: bar 1 5201, bar 9 5203, strongest counter 5204, bar 2 5301, bar 3 5401, bar 4 5501, bar 7 5601 and 5602, bar 8 5701 and 5702. Started once. They are about 2 players.

**THE SECOND COUNTED RUN (53288244543, version 2), read once: every bar passed.**
| Bar | Result |
|---|---|
| 1 found5, found6 | 2.4% [1.8, 3.1], 2.5% [1.8, 3.3] |
| 2 plan search | no hole in 12 kingdoms: 23.0 to 50.7, mean 44.1% |
| 3 new vs old | 97.8% [97.0, 98.7] |
| 4 elsewhere, 8 Ironworks and Woodcutter | the same plan in all 200, 40 and 40 |
| 5 time per decision | 0.006 ms against 2.255; plan search 577 ms against 561 |
| 6 Easy and Medium unchanged | `tests/gardens.test.js`, run on version 2 |
| 7 money | Medium 86.2 (old 71.8, +14.4 ± 3.3), Big Money 95.3 (old 87.2, +8.1 ± 1.9) |
| 9 "1 Workshop, then Gardens" | 17.4% [15.5, 19.2] |
| no bar: strongest known counter (`field.json` M12stress4) | 57.3% [55.2, 59.5]: an 18-rule plan found by searching against this very recipe still wins a little more than half |

**BAR 10 (3 and 4 players) FAILED for version 1** (run 53287174115, read once, 200 kingdoms):
| | 3 players | 4 players |
|---|---|---|
| one Hard among Mediums: new / old | 76.4 / 93.1, -16.7 [-19.7, -13.6] | 63.7 / 77.9, -14.2 [-17.4, -11.0] |
| found5 among old Hards / new Hards | 30.3 / 4.7 | 7.4 / 8.1 |
| found6 among old / new | **45.0** [41.4, 48.5] / 4.6 | 17.6 / 8.4 |
| "1 Workshop, then Gardens" among old / new | **73.9** [70.7, 77.2] / 11.3 | **52.0** [48.8, 55.3] / 18.6 |
| even share | 33.3 | 25.0 |

So going back to the old behaviour there would reopen the hole (the condition for it isn't met). By the rule of bar 10 this is **the lead's decision**.
For that decision: `js/app.js` gives every computer at a table the same level, so one Hard among Mediums never happens on the site; a person sits among 2 or 3 Hards.
**The lead's decision, 2027-01-02: keep the new recipe with 3 and 4 players too.** Known cost, accepted: one Hard among Mediums wins 16.7 points less at 3 players and 14.2 less at 4.
**BAR 11 FAILED, all six lines** (run 53288256620, read once; `node tools/gardens/people.js <folder>`). Win share of one money player among Hards, in %:
| | 3 players: among new / old (even 33.3) | 4 players: among new / old (even 25) |
|---|---|---|
| Big Money | **87.6** [84.0, 91.2] / 7.5 | **61.6** [56.3, 67.0] / 2.7 |
| Medium's plan | **94.6** [92.0, 97.1] / 18.0 | **84.9** [81.3, 88.4] / 4.8 |
| best plan that isn't a Gardens rush | **95.8** [93.6, 98.0] / 15.7 | **89.7** [86.3, 93.1] / 5.8 |
| "1 Workshop, then Gardens" (no bar) | 7.2 / 71.6 | 16.7 / 53.6 |

Several computers with the new recipe race each other for the same cards, and whoever plays money wins. The decision to keep it with 3 and 4 players depended on this bar, so it lapses.
**Built instead (version 3): with 3 and 4 players Hard is exactly today's Hard, with 2 players it is version 2.** `findBest` and `quickPlan` in `js/sim.js` attach the older search's plan
as `many`; `hardFor(plan, seats)` and `forTable(plan, seats)` pick one; `js/app.js` `startGame` and `js/online-game.js` `setup` pass the number of players. Proof instead of new games:
`tests/gardens.test.js` replays whole 3 and 4 player games move for move against the old code, and checks the 2-player recipe (12 whole games when built, 6 since, to keep the test near a minute; a planted fault makes it fail). The 2-player Hard was also compared with version 2's
directly: identical in 36 kingdoms, so the counted bars of run 53288244543 hold for it. All suites pass; a 4-seat game starts in WebKit at iPhone size without errors.
**The auditor read b0db3d1 on 2027-01-02: GO WITH CHANGES, all numbers recomputed and equal.** Merged with origin/main (d10a82c); build 35, app.js 31.
**Say "much harder to beat" with 2 players, not "closed":** the counted plan search found no winning plan, but it missed one that exists (M12stress4, 57.3%).
3 and 4 players are unchanged; their own recipe is branch `hard-gardens-34`.
**So the hole stays open with 3 and 4 players** ("1 Workshop, then Gardens" 72% and 54%), as on the site today. Closing it needs its own recipe, searched with several copies of it at
the table against both racers and money players. Not started: for the lead to decide.

**Do all computers at a table share one level? (read in the code 2027-01-02)** Yes at the start of every game: one `level` is used for every computer seat, in local games by
`startGame()` in `js/app.js` (`mk`, lines 464 to 471; the Daily and the guided game go through it too), in online rooms by `setup()` in `js/online-game.js` (`comp`).
Saved games and rooms keep the computers made then (`state.setup.players[].bot`), so they don't change level, and old saved games keep the old recipe.
**One exception, online only:** when a person leaves mid-game, `bot()` in `js/online-game.js` gives the seat `setup.advisor`, which is Hard's plan whatever the room's level. So in an
Easy or Medium room with 3 or 4 seats, a seat somebody left can play Hard's plan (without the endgame sense and look-ahead) beside Easy or Medium computers. It was so before this fix.

**Bar 11, committed before run 53288256620 (`gardens-run/people`) was read** (version 2, 40 `both` kingdoms, seeds 7833 and 7834, 3 shuffles from every seat): a money player
(Big Money, Medium's plan, or the best plan that isn't a Gardens rush) among new Hards must not win clearly more than its even share (33.3% / 25%): for each of the three,
at 3 and at 4 players, the lower bound is at or below the even share. Winning more than among old Hards counts against it only where it is also above the even share
(my reading of the lead's second half). The shares among old Hards are reported beside it.
Nothing goes to main before the auditor has looked.

**Step 1 is complete** (run 53279264813): without Workshop there is no hole. found6 on `helper`, found5 and found6 on `nohelper`: 0 of 800 games each; plan searches
1202 and 1203: 0 holes in 12 kingdoms, means 43.3% and 44.1%.
**Left open:** the same weakness with Ironworks (z3 wins 85% against that rush; live Hard plays it). Not changed: outside this fix.
`out/` (untracked) holds the raw files of step 1's counted matches on `both` and `helper`; keep it.

### Where it stood before (first chat)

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

**Next step as written then (replaced by the list above):** `node tools/gardens/try.js 14 7205 both 20 "^k"` (about 5 minutes; it was stopped after k0 and k1): is there a plan that keeps about 90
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

Added 2027-01-02, before any bar was played (bars 1 to 6 are unchanged):

7. Not worse against money: new and old each play Medium (seed 4601) and plain Big Money (seed 4602) on the same 80 `both` kingdoms × 10 pairs.
   The difference new minus old, per kingdom, has its lower bound above -1 point, for each.
8. Gardens + Ironworks (Base + Intrigue, seed 4701) and Gardens + Woodcutter (1st edition, seed 4702), 40 kingdoms × 10 pairs each: the same plan
   everywhere, or else lower bound of new vs old above 49%.

9. "1 Workshop, then Gardens" vs new on 80 `both` kingdoms × 10 pairs, seed 4203: same bar as bar 1 (the auditor's probe found this plan beats the trained net).

**Bar 10, asked for by the lead on 2027-01-02, written and committed before the counted run 53285989160 was read:** Hard must not get clearly worse with 3 or 4 players.
Whole Hard with its look-ahead, `both` kingdoms, 3 shuffles each played once from every seat (`tools/gardens/many.js`, step `{"step":"many"}`).
- Bar: one Hard among Mediums, new and old in the same seats and shuffles, 200 kingdoms, seeds 4803 (3 players) and 4804 (4 players). New minus old, per kingdom:
  lower bound above -2 points, for each number of players.
- Reported with it: found5, found6 and "1 Workshop, then Gardens", each alone among old Hards and among new Hards, 80 kingdoms, seeds 4813 and 4814.
- **What follows, per number of players:** bar passed: the new recipe stays. Bar failed, and none of the three plans beats old Hards there (lower bound above the even
  share, 33.3% or 25%): old behaviour there, the new recipe stays with fewer players. Bar failed, and one of them does: report to the lead with the numbers.

Reported without a bar: the strongest counter-plan known from the recipe search (`field.json` M12stress4) vs new, seed 4204. It was searched for against this
very recipe and wins about 58% without look-ahead, so it is expected to stay above 50%.

Sizes and seeds as run: `tools/gardens/job.js`; pass or fail is worked out by `tools/gardens/verdict.js`. Started once; a crashed job may be rerun with the same seeds.

A failed bar is reported as failed. A second fix would get new seeds.

## Log

### The second chat's notes while searching (kept unchanged)
**The hole is real and its cause is measured. Everything around the fix is built; the recipe itself is NOT chosen yet (`gardens()` in `js/sim.js`
is still the old one). No bar has been played: seeds 4201, 4301, 4401, 4501, 4601, 4602, 4701 and 4702 are unread.**
`node tests/gardens.test.js` was run on the unfixed recipe and fails where it must: new against old 50.0%, found plan against new 85.9%.

**Read from GitHub**
- Step 1 is complete (run 53279264813): without Workshop there is no hole. found6 on `helper`, found5 and found6 on `nohelper`: 0 of 800 games each.
  Plan searches 1202 and 1203: 0 holes in 12 kingdoms, means 43.3% and 44.1%.
- dev1 (run 53278149329, development seeds, no look-ahead): **z3 is NOT good enough: searched counter-plans beat it with 80 to 91%.** Lane 1 found a much
  sturdier recipe, `L1champ6` in `tools/gardens/field.json` (2 Workshops, Duchy whenever $5, Gardens once someone took one, or more than
  3 Workshops are gone, up to 7 Silvers): money 96, Medium 88, best other plan 84, old rush 95, found plans 98, its own best counter 43 (of 100 each).
- The same weakness exists with Ironworks (in live Hard: z3 wins 85 against the rush there). Not changed here: the fix is for Gardens + Workshop only.
- dev2 (`gardens-run/dev2`, run 53281709170): that recipe and its relatives against the 10 hardest of all 50 plans, more rounds, more counter searches.

**Started on GitHub earlier** (workflow `gardens.yml`, a push of `gardens-run/<name>` holding `.github/gardens-run.json` starts it):
- `gardens-run/dev1`, run 53278149329, development seeds: `duel.js` looks for a recipe and for the best counter-plan to it, in turns (up to 150 minutes);
  also `try.js` on Ironworks and Woodcutter.
- `gardens-run/step1`: the rest of step 1 (found6 on `helper`, both on `nohelper`, searches 1202 and 1203).

**Next, in this order**
1. Read dev2. Choose the recipe with the smallest loss to its best counter-plan among those with money at 90 or more and the best other plan at 75 or more.
2. Put it in `gardens()` in `js/sim.js`, for Workshop only unless `try.js` / `duel.js` show the same gain for Ironworks or Woodcutter. Check 3 and 4 players: `node tools/gardens/multi.js 12 7501 24`.
3. `gardens:Workshop` in `js/strength-data.js` (same method as `tools/build-strength.js`: 2,000 games, seed 4242); raise the `?v=` stamps
   (sim.js and strength-data.js in `index.html` and `js/worker.js`, worker.js in `js/app.js`, app.js in `index.html`).
   The plan cache number is done (`PLAN_V` 4, `SEARCH_V` 2).
4. All test suites, `node tests/gardens.test.js`; commit; then push `gardens-run/bars` with `{"step":"bars"}` ONCE (6 jobs); the `verdict` job says pass or fail per bar.

Local sweep (14 kingdoms, seed 7205, no look-ahead; against money / Medium / old rush / found6 / "1 first + e"): z3 93 / 85 / 91 / 61 / 45;
k1 58 / 41 / 98 / 62 / 50; k2 69 / 52 / 97 / 59 / 47; k3 answer 78 / 61 / 92 / 61 / 46; k4 83 / 71 / 86 / 42 / 28. Holding the rush costs wins against money.
`out/` (untracked) holds the raw files of step 1's counted matches on `both` and `helper`; keep it.

