# The Gardens hole in Hard (branch `hard-gardens`, 2027-01)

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
