# Plan: a near-unbeatable Dominion computer (2026-12-15)

## Tim's words
- 2026-12-14: "I don't necessarily mean perfect, I mean virtually as good as you can reasonably get them, and being nearly impossible to have a winning record against in the long run, no matter the human."
- 2026-12-11: "I origonally reffered to the Dominion AI on the IOS app and whatnot becuase it seems actually perfect and is incredibly hard to beat in any way. We read the article written about how it was made and tried to recreate it but didn't get great results."
- 2026-12-15: "I want to start woking on one that would be the most interesting and impressive. Dominion for example was very impressive and also interesting. Also I just talked to another chat and we decided that using other github code is a useful process for going very far without much more."

**Status:** NOTHING IS BUILT. Part of `manager-data/board-games-ai-plan.md` (game #10); its shared rule applies.

---
## WHERE THE PILOT STANDS (2027-01-02)
Opponent: the frozen Hard WITH the Gardens hole (the fix is branch `hard-gardens`; don't mix it in). Job-hours used before `dev`: 4.5 of 40.

| Step | Run | Result |
|---|---|---|
| bench | 53267765218 | done; found the Gardens hole |
| data | 53269905152 | done; 1,046,650 training and 62,551 held-out positions |
| train | 53275241951 | done, read once (held-out kingdoms): `pickR2` net 0.226, no-derived net 0.226, shuffled control -0.001; `gain` at margin 0.01: net +1.40 points a position (se 0.14), no-derived +1.41, shuffled -6.1. Nothing here stops the pilot; the derived inputs add nothing |
| dev | 53278730804 | read once, 120 val kingdoms, 2,400 games each, against frozen Hard: margin 0 62.9% [60.0, 65.9]; 0.01 66.0% [63.4, 68.7]; **0.02 66.1% [63.5, 68.8]**; no-derived net (0.01) 64.6%; shuffled control (0.01) 6.4%. 0 illegal answers. **Margin chosen by the rule: 0.02.** No stop rule hit. The teacher job (explanation only, not used for the choice) was still playing when this was read |
| final | 53283085706 | **PASSED, read once: 63.5% [62.5, 64.5]**, 12,000 games on 1,200 held-out kingdoms against frozen Hard, margin 0.02; 818,098 answers checked, 0 illegal; 18.2% of buys changed |

**The split:** 168 kingdoms with Gardens + Workshop 88.8% [87.3, 90.4]; the other 1,032 kingdoms 59.4% [58.5, 60.2]. So the hole explains part of the
size, not the pass. Job-hours used: 6.3 of 40, everything included.
**The teacher** (64 rollouts on the spot, explanation only, val kingdoms): 54.4% [50.9, 57.9], below the net's 66.1% on the same games. Likely reason
(reasoned, not measured): 64 rollouts are noisy, and the net averages over a million positions.
**Next: the auditor reads the pilot. No self-play before that.** Not measured: the net against plans searched to beat it (the hole check with the net as
target), against the partners, against the fixed Hard, its speed on a phone, and 3 to 4 players.

Written before `final` was read, for explanation only (it can't change pass or fail): also split the final kingdoms into those with both Gardens and
Workshop and the rest, because frozen Hard has a known hole in the first group and the net may be earning part of its share there.

## THE HYBRID (ordered 2027-01-02 after the auditor read round 1). Bars, seeds and sizes written and committed before its first game
**No round 2 as designed, and no more training on Gardens + Workshop.** The hybrid (`tools/net/live.js`) is the round-1 net everywhere except in kingdoms with both Gardens and
Workshop, where it is Hard as on the site (commit a207356, 2 players): that recipe got 93% against the net in the auditor's probe. Elsewhere live Hard is the same computer as the frozen one.

**Exception, not a pass:** in Gardens + Workshop kingdoms the strongest known counter-plan gets 57.3% against live Hard (`docs/gardens-hole.md` on main), so the hybrid breaks the rule
"no plan above 55%" there. The auditor accepted that as an exception. Never report it as passed.

**Why the first bar:** the net may only have learned to beat Hard. In small probes standard strategies averaged about 30% against the net and 32% against Hard.

| Step (`.github/net-run.json`) | What | Passes when |
|---|---|---|
| 1. `{"step":"hy-six"}`, seed 1410, 1 job, under 1 job-hour | Big Money, Double Witch, Big Smithy, Village/Smithy, Chapel + Laboratory, Militia: each against live Hard and against the hybrid, 400 games a pairing (100 val kingdoms × 2 pairs), the same kingdoms and shuffles for both | averaged over the six with equal weight, hybrid minus Hard is below 0 with its whole 95% interval (paired by kingdom) |
| 2. only if 1 passes: `{"step":"hy-final"}`, seed 1404, 3 jobs | the hybrid against live Hard, 1,200 final kingdoms × 5 pairs, one read | lower bound above 50% |

Both steps play only kingdoms **without** the pair Gardens + Workshop: with it the hybrid is live Hard, so it would be even by construction.
The six out of `bench`'s nine: left out are the Gardens rush (needs that pair), pile-out and duchy-dance (0% and 3% against Hard, nothing to measure) and curse-war (a second Double Witch).
**The auditor recomputed step 1: GO (2027-01-02).** Ordered next, side by side: step 2 as written (run from `net-run/hyfinal`), and, written before its first game:
**3. Harder plan search** `{"step":"hy-holes"}`, seed 1851, 3 jobs: 24 new val kingdoms without the pair, 160 changes each (40 before), starting from Hard's finalists, all partners, the six standard
strategies and every saved plan that fits; the best find replayed on 100 new pairs. **Passes when no find is above 55% with its lower bound above 50%.** Read once.

**STATE (2027-01-02): Expert is live (main c88f608, build 39). Nothing is running. Job-hours used: 20.1 of 40.** Step A of the proposal is done and found a real weakness: a rival that plays
engines well beats the Expert 67.4% ("THE ENGINE RIVAL: RESULT" below). Next: the auditor reads it. No training before that.
**The recipe mix is dropped, not unfinished.** Known: mixing the Gardens + Workshop recipes got 89.8 / 80.0 / 77.3% against Big Money / Medium / the best other plan, where the live recipe gets
97.7 / 83.8 / 81.0%. So it costs points against simple plans; its run against the searched counter (53306612413) was cancelled unread. Details: branch `hard-gardens-mix`.

**STEP 4, RESULT: NO HOLE, read once** (run 53316192058, 0.10 job-hours): the open plan gets **50.1% [48.1, 52.2]** against the hybrid in 2,000 games; the bar was a lower bound above 52%. The 55.5% of step 3 was
mostly luck. Explanation only: on the same shuffles it gets 54.9% [52.7, 57.0] against live Hard, so the network is the better one there. So step 3 stands without an open kingdom.
(The saved file of step 3 keeps only buy rules. The plan also has the flag `ppr`; without it the 200 old games give 55.0, with it exactly 55.5. Checked before the run; `tools/net/holes.js` should save whole plans.)

**STEP 4, IS THAT ONE A REAL HOLE? Written before its first game (2027-01-02, the lead's order).** `{"step":"hy-replay"}`, seed 1861, 1 job, under 1 job-hour: the open plan of step 3 in its own kingdom against the
hybrid, 1,000 pairs (2,000 games), fresh shuffles (`tools/net/replay.js`). **A real hole = the lower 95% bound above 52%.** Read once. For explanation only, never for the verdict: the same plan and shuffles
against live Hard, to see whether the network or Hard itself is the weak part.

**STEP 3, THE HARDER PLAN SEARCH: PASSED by its bar, read once, with one kingdom open** (run 53306945436, 2027-01-02, 2.27 job-hours; 15.8 of 40 used). 24 kingdoms: no find is above 55% with its
lower bound above 50%. **The worst is 55.5% [48.4, 62.6]** (kingdom 9: Throne Room, Smithy, Artisan, Bureaucrat, Militia, Gardens, Harbinger, Chapel, Library, Vassal; a Library + Vassal plan that also
buys Gardens late). 200 games can't say whether that one is a real hole: it is not shown to be one, and not ruled out. It is the only one above 50%; next 47.0% [39.9, 54.1], then 35.8% and lower, average 23.1%.

**STEP 2, THE COUNTED FINAL: PASSED, read once** (run 53306937320, 2027-01-02, 0.48 job-hours; 13.5 of 40 used). **The hybrid beats live Hard 60.6% [59.8, 61.5]**, 12,000 games on
1,200 held-out kingdoms without the pair Gardens + Workshop, seed 1404, draws count half; 828,394 answers checked, 0 illegal. With the pair it is Hard itself (even by construction); about 1 random
kingdom in 7 has it, so over all kingdoms about 59% (reasoned, not measured). The page for it: branch `expert-level`, `docs/expert-level.md` there.

**STEP 1 PASSED, read once** (run 53305753362, 2027-01-02, 0.12 job-hours; 13.0 of 40 used). Share of each strategy, %:

| Strategy | against live Hard | against the hybrid | difference [95%] |
|---|---|---|---|
| Big Money | 13.8 | 10.3 | -3.5 [-6.7, -0.3] |
| Double Witch | 45.5 | 36.4 | -9.1 [-14.4, -3.8] |
| Big Smithy | 35.3 | 28.0 | -7.2 [-11.6, -2.9] |
| Village/Smithy | 21.0 | 19.1 | -1.9 [-5.4, 1.7] |
| Chapel + Laboratory | 27.8 | 22.1 | -5.6 [-10.6, -0.6] |
| Militia | 27.4 | 25.0 | -2.4 [-7.5, 2.8] |
| **average** | **28.4** | **23.5** | **-5.0 [-6.8, -3.1]** |

So the net's gain is not only about beating Hard. Limits: these are fixed simple plans, not people; every kingdom holds the strategy's own cards; nothing is timed on a phone; 2 players only.

**If 1 fails:** one training round, about 6 job-hours, without those kingdoms and with the standard strategies as half of the rivals; then 1 again on a new seed.
**Stop and report after step 1: the auditor reads it.** At most 7 jobs at once over all Dominion lines. Verdict: `node tools/net/hybrid-verdict.js six <folder>`.

## THE ENGINE RIVAL: RESULT (run 53326571673, read once, 2027-01-02). THE EXPERT HAS A REAL WEAKNESS. Stopped here: no training, the auditor looks first
| Read | Result |
|---|---|
| 1. the rival against live Hard | **73.1% [68.4, 77.9]**: a real engine player |
| 2. the rival against the Expert | **67.4% [62.4, 72.4]: clearly above 50%** (1,152 games, 72 held-out kingdoms) |

**Job-hours: 4.17 for this step, 0.17 OVER the limit of 4** (tryouts 0.60, counted games 3.57; the estimate before the launch was about 2). In all 20.1 of 40.

**Where (explanation only, looked at afterwards):** worst with cards that trim the deck: Chapel or Sentry 76.3% [70.4, 82.2], Chapel 78.0%; without them 58.4% [51.5, 65.4]. Witch or not makes no difference.
**How common:** 23% of all random kingdoms are of this kind, 13% with Chapel or Sentry and 10% without (counted over 20,000 random kingdoms). Other kinds were not tested.

**What the rival does that the Expert doesn't (measured, a game):**
- It builds an engine: 3.1 Villages against 0.3, 1.2 Laboratories against 0.2, 1.0 Festivals against 0.2, and much less money (1.6 Silver against 4.9, 1.6 Gold against 3.5). About 5 Actions a turn from turn 8 on.
- It then buys two Provinces in one turn in a third of its games; the Expert in 1 of 100. Provinces 4.2 against 3.4.
- **Its list alone isn't enough:** following it by habit it gets 47.1% [42.5, 51.7]. What wins is the list AND choosing every buy and Action by playing the game out.

**Likely reason (reasoned):** the Expert's network only chooses between buys on top of Hard's money plan, and learned from games in which nobody played an engine well. It also plays its Actions in Hard's fixed order.

**How far this goes for people:** the rival calculates better than a person and prepared every kingdom with about 90,000 practice games, a third of them against the quick Expert. So 67% is no forecast for a good person; it shows the way to
beat the Expert is there, and that it is the way good people play. All earlier hole searches missed it, because their plans couldn't play like this.

## THE ENGINE RIVAL (step A of the proposal below; the lead's GO of 2027-01-02, at most 4 job-hours). Written and committed before its first counted game
**The question:** does a rival that builds and plays engines like a good person beat the Expert?

**The rival** (`tools/net/builder.js`, frozen with this commit; `tests/builder.test.js`): for each kingdom it searches its own buying list with Villages kept in step with the cards that need them, and only lists that play at
least 2.5 Actions a turn from turn 8 on. In the game it picks every buy, and every Action with a real choice, by playing the rest of the game out up to 240 times. Fair: it sees only what a person sees.
**In two ways it has it easier than a person:** it prepares each kingdom with about 90,000 quick practice games, a third of them against the Expert (without its endgame look-ahead), and it calculates better.

**Tried out on training kingdoms only, not counted** (0.60 job-hours): version 1 got 33% against Hard (runs 53319856572), so its search and its playing-out were made steadier; version 2 73% against Hard and 66% against the
Expert, 192 games each (run 53323178474). Nothing was changed after that.

**The counted games:** `{"step":"hy-engine"}`, seed 1871, 6 jobs, 72 kingdoms from the held-out split (`tools/net/engine-kingdoms.json`), never trained on. Each has Village, a card that draws (Smithy, Council Room, Laboratory or
Witch) and an extra buy (Market, Festival or Council Room), never Gardens + Workshop; 36 with Chapel or Sentry, 36 without. 8 pairs each = 1,152 games against live Hard and 1,152 against the Expert, same shuffles for both.
Intervals are 95%, by kingdom. Read once: `node tools/net/builder-read.js <folder>`.

| Read | Bar | Then |
|---|---|---|
| 1. Is it a real engine player? Against live Hard | the whole interval above 50%, or at least above 28.4% (the six standard strategies' average) | not reached: the test says nothing, stop |
| 2. Against the Expert | the whole interval above 50% = clearly above | report the kind of kingdom and what the rival does that the Expert doesn't. No training; the auditor looks first |
| | 50% or below | log it; this line is finished |
| | above 50%, but the interval reaches 50% | said exactly so, stop; the lead decides |

For explanation only, never for the verdict: the split by kind of kingdom, what both sides buy, and the rival following its list by habit, without playing anything out.

## PROPOSAL: THE REMAINING 24 JOB-HOURS (2027-01-02). NOT STARTED, waits for the lead
**Goal:** harder for people to beat. More points against Hard don't count.

**The gap.** Everything so far was measured against plans that buy by a fixed list and play their Actions by Hard's fixed order. Every hole search does that too. A good person does two things none of them can:
1. **Builds an engine and plays it well:** trims the deck, lines up Villages and card drawers, draws the whole deck, buys two Provinces in a turn.
2. **Changes the plan during the game:** goes for the piles, or for Duchies, when the computer's deck shows it.

The Expert also plays its own Actions by Hard's fixed order, so it can't run such a deck well either. How much this costs is **not known**; it is the largest untested risk (reasoned).

| Step | What | Job-hours (estimates) | Goes on when |
|---|---|---|---|
| A. A rival that plays like a good person | Buys from an engine list (trim, Villages, drawers, extra buys), chooses each Action and buy by playing the turn out many times, sees only what a person sees. First it must beat Hard's own way of playing the same list, or it proves nothing. Then 1,000 games against the Expert, on kingdoms that allow an engine and on ordinary ones | 4 | it gets above 50% (whole interval) in either group. **If not: stop here. People are then unlikely to do much better, and the hours are saved** |
| B. Cure, cheapest first | 1. The Expert plays its Actions by the same playing-out, only in its worker and within 1.5 s on a slowed phone. 2. Only if that isn't enough: one training round with the rival of A as a third of the opponents | 1: 3; 2: 9 | 1: the rival's share falls by 3 points or more, whole interval below 0 |
| C. Check | New seeds: the rival below 50%, the six standard strategies no better than now, no new hole in 24 kingdoms, not below today's Expert | 4 | all four |
| Left over | | 4 | |

**Free and more telling than any of this:** how Tim and friends really do against the Expert. Their profiles already count it per level on each device. About 30 games by good players would say more about people than
another 10,000 computer games. Sending those records anywhere would be a privacy decision, so it isn't part of this.

**Not worth the hours now:** another plain self-play round (round 1 gave no visible gain against Hard), searching more simple plans (0 holes in 24 + 8 kingdoms without the pair), training on Gardens + Workshop (the recipe is
already the better computer there; what is left is the known 57.3% counter, which few people would find).

**How this could be wrong:** the rival of A may be a weak engine player, and then its losing says little. That is why it must first beat Hard's way of playing the same list. And the base set has few cards that make engines
strong, so step A may well end it.

## SELF-PLAY ROUND 1: RESULT (2027-01-02, run 53300420570, each number read once). STOPPED HERE: the auditor reads this before round 2
| Test (val kingdoms, whole games, look-ahead on, margin 0.02) | Result |
|---|---|
| Round 1 against round 0, 4,000 games | **55.9% [54.3, 57.4]**: no stop rule hit |
| of that (split looked at afterwards, explanation only) | 75.1% [71.2, 79.0] with Gardens + Workshop (60 kingdoms), 52.5% [51.0, 53.9] in the other 340 |
| Round 1 against frozen Hard, 2,000 games | 63.4% [60.9, 65.9]; with both cards 86.9%, the rest 59.1% [56.7, 61.5]. The pilot had 63.5 / 88.8 / 59.4 on other kingdoms, so **no visible gain against Hard** |
| The 12 saved plans, 200 games each | **5 still beat the net**: r0-both-2 74.0%, one-workshop and r0-both-6 73.3%, r0-both-9 67.3%, r0-both-11 64.3%. r0-both-4 56.0% [47.6, 64.4] is open; the other 6 get 9 to 40% |
| Fresh hole search, 8 kingdoms with both cards | **a hole in 8 of 8** (62.7 to 88.0%); round 0 had 12 of 12 (65.8 to 98.8%), other kingdoms |
| Fresh hole search, 8 other kingdoms | 0 of 8 (best 43.0%) |

Every winning plan is the same idea: 1 to 4 Workshops first, then Gardens, then Workshops, and Estates at once. The plans that buy Gardens first, or all Workshops first, no longer beat the net.
The four new ones are in `tools/net/saved.json` (r1-both-*). 0 illegal answers. Job-hours: round 1 5.8 (price 0.1, data 4.9, training 0.2, tests 0.6), 12.9 of 40 in all.
**Reading (reasoned):** round 1 learned against the plans it was shown, but the hole is smaller, not gone. In the other kingdoms it gained about 2 points against itself and nothing visible against Hard.
By the rule written beforehand, round 2 must hold every plan at 55% or less, which looks unlikely with the same recipe. Questions for the auditor: (a) more saved-plan games in these kingdoms in round 2
(in round 1, 5.3% of all 46,560 games met a saved plan), or (b) let the computer play the fixed Hard's recipe in Gardens + Workshop kingdoms and the net everywhere else, which needs no more training.

## SELF-PLAY (ordered 2027-01-02 after the auditor read the pilot: GO WITH CHANGES). Written before its first game
**Why:** the auditor's small uncounted probe (4 Gardens + Workshop val kingdoms, 80 games a pairing) found fixed plans that beat the net: "1 Workshop, then
Gardens" 93%, the bench's found plan 76%. Big Money got 30% against the net (7.5% against Hard). The opponent "Hard" stays the frozen one; the Gardens fix isn't mixed in.

**Order:** (1) hole check on the pilot's net; every plan that beats it is saved in `tools/net/saved.json`. (2) Price ONE data job; report before going on if a round
would cost over 15 job-hours. (3) Round 1: data, training, tests, hole search. **(4) Stop and report: the auditor reads round 1 before round 2.** At most two rounds,
inside the 33.7 job-hours left of 40.

**How a round learns** (`tools/net/selfplay.js`): the current net plays. Rival: the same net 60%, frozen Hard's plan 20%, a saved plan or Big Money 20% (a saved plan in 3 of 4 of
those games when one fits the kingdom). At half of the net's buys before the endgame, 7 cards are tried (the plan's, the net's 3 best, 3 at random), 10 futures each with the same
shuffles for every card; in the futures the net plays on as the net and the rival as itself. No endgame look-ahead inside data games or futures (too slow; the tests do have it).
10% random buys, 50% in a tenth of the games. Training goes on from the current net (`--init`), 10 passes, learning rate 0.0005, only on the new round's positions.
Inputs, size and margin (0.02) as in the pilot. Dropped: the shuffled, no-derived, teacher and margin runs.

| Step (`.github/net-run.json`) | Sizes | Seeds (+ round number where marked) |
|---|---|---|
| `{"step":"sp-holes","round":0}` | 12 val kingdoms with Gardens + Workshop, 24 others; 40 tries × 10 pairs, best find replayed on 100 new pairs | 1701, 1801 |
| `{"step":"sp-price","round":1}` | 1 job: 32 train kingdoms × 16 games; its positions are used for training too | 1000+ |
| `{"step":"sp-data","round":1,"games":G}` | 8 jobs: 1,920 train kingdoms × G games; 1 job: 60 val kingdoms × 8 games | 1100+, 1200+ |
| `{"step":"sp-train","round":1,"dataRun":"<price id> <data id>"}` | 1 job | 11, 12 (weights order) |
| `{"step":"sp-test","round":1,"trainRun":"<id>"}` | 2 jobs, val kingdoms: 4,000 games against the previous net (400 kingdoms × 5 pairs), 2,000 against Hard (200 × 5), every saved plan (20 × 5 each); fresh hole search on 8 + 8 kingdoms | 1310+, 1320+, 1330+, 1340+, 1350+ |
| the next counted final, only after the last round and the auditor's go | `final` kingdoms | 1404 |

**G** = the largest whole number up to 24 that keeps the eight data jobs at 11 job-hours or less by the price job's measured time.
**Priced** (run 53286967217, 3.8 minutes for the job): 108 ms of processor time a position, 13.2 positions and 1.44 s a game in each of 4 processes. So G = 24, and the eight data jobs
take about 5 job-hours (reasoned from that), about 600,000 positions.
**Hole check on round 0** (run 53286950163, 0.8 job-hours, read once): with Gardens and Workshop a fixed plan beats the net in **12 of 12** kingdoms (65.8 to 98.8%); in the other 24
kingdoms in **0 of 24** (best 47.5%, most 15 to 40%). Every winning plan is in `tools/net/saved.json`.
**Round 1 data** started from `net-run/data1` with `{"step":"sp-data","round":1,"games":24}`. Then `{"step":"sp-train","round":1,"dataRun":"53286967217 <data run id>"}`; put
`round1.json` from its `nets` artifact in `tools/net/nets/`; then `{"step":"sp-test","round":1,"trainRun":"<id>"}`.
**Changed before the data step:** in the price job only 11 of 512 games met a saved plan, because few kingdoms have Gardens and Workshop. So every 4th training kingdom has both
(`--both 4`). Kingdoms for validation, tests and the final stay as drawn.
**Round 1 data** is done: run 53291113760, 4.9 job-hours, all 36 parts finished their kingdoms, 559,601 training and 6,251 validation positions. **Training:** run 53299210960 (`net-run/train1`, 0.17 job-hours), read once on 6,251 held-out positions: `pickR2` 0.228, the start net on the same positions 0.197; `gain` at margin 0.02
+0.83 points a position (se 0.17), start net +0.48 (se 0.12). The net is `tools/net/nets/round1.json`. **Tests and hole search:** `net-run/test1`, `{"step":"sp-test","round":1,"trainRun":"53299210960"}`.
**Stop** if a round's lower bound against the previous net is 50% or less; if after round 2 any plan still beats the net above 55% with a lower bound above 50%; or at 40 job-hours in all.
"Beats the net" = above 55% on the replay with its lower bound above 50%.

## AUDITOR'S CHANGE, 2027-01-01 (overrides the old text below wherever they differ; the old text is kept unchanged)
Status now: phase 0 tools and the network pilot are built on branch `neural-computer` (`tools/net/`, `tests/net.test.js`,
`.github/workflows/net.yml`). No counted game played, no GitHub run started, nothing on the site.

1. **Phase 1 (search without a network) is no longer the test for going on.** Search alone has been weak here (42.7% against
   Medium; later look-ahead variants flat), while in the plan's own source the network alone gave most of the strength.
   New order: phase 0 → small value + buy network pilot → the auditor reads the result → only then self-play (phase 3).
2. **Computing happens on GitHub Actions** (public repo, free), not on the laptop. Phase 0 + pilot: at most 40 job-hours,
   at most 6 jobs at a time.
3. **No self-play before the auditor has seen the pilot.**

### The old claims against today's code (read 2027-01-01)
| Claim below | Today |
|---|---|
| Arena `tests/arena.js` compares with today's Hard | **No:** its frozen side is the Hard of 2026-12-01 (look 1). Today's Hard has look 2. A new frozen copy of everything Hard uses is in `tools/net/frozen/` (a test guards its contents) |
| Arena interval | `tests/arena.js` counts seed pairs as independent. Games on one kingdom are alike, so the new arena counts **kingdoms** (wider, honest) |
| "Base (26 kingdom cards, 1st + 2nd ed.)" | 26 is the 2nd edition alone; both editions together are 32. The pilot is 2nd edition, 2 players |
| "3,440 games/s" per process | Not reproduced: 0.7–1.3 ms a game without look-ahead (about 750–1,400/s), measured 2027-01-01 on a busy laptop, 2 kingdoms |
| Hard picks a plan per kingdom, look-ahead once 3 Provinces are left or 2 piles are at 2 or less | True (`js/sim.js` findBest, `js/bots.js` rollTime) |
| The engine can copy a game and re-deal hidden cards | True (`js/bots.js` rollout), but its futures have the rival play Big Money. The pilot's rollouts give the rival Hard's plan, because that is the opponent |
| 42.7% vs Medium for rollout buys | True as recorded (`progress.md` Decisions); the code was not kept, so how many rollouts and which rival is unknown |
| Partners "from MIT sources" | Written by us in our own buy-rule format from well-known strategies; no outside code, so no license lines needed |

### Phase 0 (built)
- `tools/net/arena.js`: every seed twice with seats swapped, fixed seeds, 95% interval over kingdoms, every answer of every
  computer checked by the rules (one illegal answer stops the run).
- `tools/net/kingdoms.js`: a kingdom's hash puts it in exactly one group: 80% training, 10% for choosing settings ("val"), 10% held out ("final").
- `tools/net/partners.js`: 4 sparring partners (Double Witch, Big Smithy, Village/Smithy engine, Gardens rush) and 5 hole-check
  opponents (pile-out, Curse war, Duchy dance, Chapel deck, Militia). `tools/net/holes.js`: a plan search against a given
  computer; its best find is replayed on new seeds, and only that number counts.

### The pilot, fixed BEFORE any counted game
**Question:** can a small network, taught by games of today's best computers, pick better buys than Hard on kingdoms it never saw?

**The player ("net"):** Hard, except that before the endgame the network may replace the plan's buy when it expects to gain more
than a margin. Action play, gained cards and the endgame look-ahead stay Hard's. So 50% means "the network adds nothing", and
all of any gain comes from the network. It has no search.

**Why not plain imitation:** a network that copies Hard's buys can at best equal Hard. It has to learn which *other* buy is better.

**Teacher:** games between Hard's plans for the kingdom (its first choice 60%, any of its 4 finalists 40%), with random buys mixed
in (10%; 50% in a fifth of the games) so that unusual decks are seen. At half of the buys before the endgame, every sensible card
is tried: bought, then both sides follow Hard's plan to the end, 10 times with the same shuffles for every card.
The network learns (a) *value*: how often the player to move wins on the plan, (b) *buys*: how much more each card wins than the
plan's buy. Labels may use hidden cards (that is what makes them right on average); **inputs never do.**

**Inputs, 287 whole numbers** (`tools/net/encode.js`, one file for training and play): Supply, kingdom, my cards, my draw pile as
counts, the rival's cards as counts, which cards I can choose, the plan's buy, the plan's limits per card, and 29 numbers (money to spend,
buys, round, scores, pile and deck sizes; *derived:* money in the deck, next-hand odds from the site's own odds code, terminals
and spare actions). A rival's discard pile counts as unknown, as in look 2. No learned card embedding yet: with 26 cards, each simply has its own inputs.

**Size:** 287 → 256 → 128 → 35 = 111,139 numbers, 0.44 MB (0.11 MB at one byte each, not built).

**Data:** 2,000 training kingdoms × 30 games, 120 "val" kingdoms × 30 games, about 17 labelled positions a game (measured over 24 games) = about 1 million positions.
**Training:** our own trainer in plain JS, 12 passes, no packages. Side by side: the net, the net without the derived inputs, and a
control taught on shuffled labels.

**Choosing the margin (not counted):** on "val" kingdoms, 120 kingdoms × 10 pairs each for margins 0, 0.01 and 0.02; the highest win share is taken, and on
a tie within 0.3 points the larger margin. Also played there, for explanation only: the no-derived net, the shuffled control, and
the *teacher* (the same player choosing by 64 rollouts on the spot). The teacher separates "the net didn't learn it" from "there
was nothing to learn".

**The bar, one read:** net vs frozen Hard on 1,200 held-out kingdoms × 5 pairs = 12,000 games, seed 404. **Pass = the lower 95% bound
is above 50%.** The run is started once; a crashed job may be rerun with the same seeds, nothing else.

**Stop means:**
- Lower bound at or below 50%: the pilot failed. No second margin, net or seed is tried on the final kingdoms. Report and stop.
- Before that: if the shuffled control's win share on "val" kingdoms is at or above the net's at the chosen margin, or any hidden-card or illegal-move check fails, stop: the setup is broken.
- If none of the three margins is above 50% on "val" kingdoms, don't spend the final run: report and stop. (A net that never changes a buy scores exactly 50%.)
- A pass is only a pass of this bar. The auditor decides about self-play from its *size* (Hard's whole look-ahead is worth about 2 points).

**Seeds:** training 101, val positions 202, margin 303, final 404, partners 505, hole check 606. The rehearsal uses 9101–9606.

**Reading the training report:** `buyR2` alone misleads. A net taught with every label on the wrong card still got 0.17 against 0.22 for the
right one, because most of it is "leaving the plan costs something". `pickR2` counts only knowing *which* card is better
(small test data, 4 training seeds: right labels 0.055 to 0.065, shuffled about 0, wrong card about -0.09). Look at `pickR2` and at `gain`.

**Job-hours** (reasoned from CPU times measured on the laptop 2027-01-02, 6 kingdoms; a job is 4 processes; GitHub's speed is NOT measured).
Measured: plan search 2.0 s a kingdom, rollout 1.0 ms, a data game 2.2 s, a Hard pair 0.8 s, training 0.47 ms a position and pass, the net 0.18 ms a move.

| Step | Jobs | Job-hours |
|---|---|---|
| bench | 2 | about 1 |
| data | 6 | about 10 |
| train | 1 | about 1.7 |
| dev | 6 | about 3 |
| final | 3 | about 0.5 |
| tests first in each job (2–3 min) | | about 1 |
| **Total** | at most 6 at a time | **about 17; about 26 if GitHub is 1.5 times slower** (limit 40) |

If the data step uses more than 20 job-hours, stop and report before going on. A data process stops by itself after 5 hours and says how many kingdoms it finished.

**Launch (only after the lead's go).** From this branch, per step: make branch `net-run/<step>` holding `.github/net-run.json`, push it, wait, read.
`{"step":"bench"}` → `{"step":"data"}` → `{"step":"train","dataRun":"<run id>"}` → `{"step":"dev","trainRun":"<run id>"}` →
`{"step":"final","trainRun":"<run id>","margin":<chosen>}`. bench and data may not run together (8 jobs). Never push to main.

**Could mislead us:** the cards are all seen in training, only the mixes are new; a gain against Hard may be a gain against Hard's
habits only (the hole check and partners are there for that); labels assume both sides go back to Hard's plan after the buy, so the
network can find one better buy at a time, not a whole new engine plan. That last step is what self-play would be for.

---

## Answer
Build the Temple Gates recipe in a light form inside our own JavaScript engine: a search over buys that re-deals hidden cards, guided by a small trained network (about 150,000 weights, 0.15–0.6 MB), trained by self-play on the laptop in Node. Take the design from the best open projects, but not their code (the strongest one has no license). Expect a clear but modest gain over Hard (about 60–70%), not the 97% from the article, because Dominion has a lot of luck.

## Evidence (graded)
| Fact | Grade | Source |
|---|---|---|
| Our engine plays **3,440 bot-vs-bot games/s** in one Node process with Hard's plan rules and no look-ahead; **2.7 games/s** with today's endgame look-ahead | measured 2026-12-15, throwaway script (not kept) timing `DomSim.versus` with Medium-style plans + Hard flags, 20 s + 40 s, 1 process, base kingdoms | this repo, `js/sim.js` `versus` |
| A 300→256→256→35 network in plain JS takes **~170 µs per evaluation** (Float32Array, no library). 151k weights = 0.6 MB float32 or 0.15 MB as int8 | measured 2026-12-15, Node 50,000 passes, laptop | throwaway script (not kept) |
| Hard today makes a decision in 23 ms on average (593 ms max) | measured 12-02 | `docs/ai-strength.md` |
| The engine can already copy a game, re-deal what a seat can't see, and play it out (look 2) | documented (code) | `js/bots.js` rollBuy / rollout |
| Temple Gates: network value outputs (one win chance per player), a card embedding of about 10 numbers, knowledge-free self-play with TD learning, AlphaZero-style search "1000 steps" ahead on phones, separate nets for 2p and 3+p. No sizes or training budget published; "win rate over eighty percent" with no opponent named | documented | [templegatesgames.com/dominion-ai](https://www.templegatesgames.com/dominion-ai/), [gametek interview](https://gametek.substack.com/p/big-brain-small-phone-ai-for-dominion), [Irpan 2021](https://www.alexirpan.com/2021/05/23/dominion-temple.html) (transformer net, policy + value, search "a few turns ahead" in training) |
| JCA374/dominion-az-v1 (Nov 2026): search over buys with re-dealt hidden cards, 175→128→128 MLP (policy + value), 400 searches per buy, leaf = ½ net + ½ playout. **69–70% vs its teacher** (1,000 fresh games ±3%); the net alone 66.7%; plateau around 100 iterations × 1,000 games | documented | [github.com/JCA374/dominion-az-v1](https://github.com/JCA374/dominion-az-v1) |
| JCA374/rl-v3: a perfect "which action card first" planner **won no extra games** (48–50%, 800–2,000 games) | documented | [dominion-rl-v3](https://github.com/JCA374/dominion-rl-v3) |
| Halawi et al. 2024: a DQN buy-bot (256×2 MLP, ~7,000 games, 45 min on one GPU) matches Provincial, but loses 42% to a Village/Smithy engine it never trained against | documented | [arXiv 2405.06846](https://arxiv.org/html/2405.06846v1) |
| Our own flat Monte Carlo buys (10-27) lost: 42.7% vs Medium | measured 10-27 | `progress.md` Decisions |
| Kaggle's GPU barely helps here: the cost is playing games (CPU), and the net is tiny | reasoned | |

## Outside code (all checked on GitHub 2026-12-15)
| Repo | License | Language, last push | Cards | What we'd take |
|---|---|---|---|---|
| JCA374 family (az-v1, rl-v1/2/3, dominion-engine) | **none** (all rights reserved) | Python + C, 2026-11/12 | 26 base 2nd ed. (Steam rules) | **Design and numbers only:** search over buys, leaf mix, warm start, card school, test list. No code |
| fionaxc/alphaDOM | none | Python (PPO, 256 hidden), 2024-09 | one 7-card board | Nothing (weights fit one board) |
| sdthompson1/dominion-rl | BSD-3 | Python DQN, 2025-03 | ~20 cards, one player | Nothing (single-player variant) |
| techmatt/Provincial | MIT | C++, 2014 | base + several | Its benchmark bots (Double Witch, Village/Smithy engine) as sparring partners |
| Geronimoo/DominionSim | MIT | Java, 2026-07 | most sets | Hand-written strategy bots as sparring partners |
| rspeer/dominiate | MIT | JS, 2021 | base + several | Same: strategies as sparring partners |
| chelsea0x3b (coreylowman)/dominion, octachrome/dominion, iwd32900/dominion-ai (Ian Davis) | none | Python, 2015–2020 | base / treasure-only | Nothing; Davis's write-up: tabular Monte Carlo beat his GA 53% after 5M games |
| bohessburg/Mastermind | **not found** (404; no Dominion repo under that user) | | | |

Searches tried: GitHub "dominion reinforcement learning", "dominion mcts", "dominion alphazero", "dominion ai" (JS); web "Dominion AlphaZero", Temple Gates follow-ups, Gerigk & Engels (SAC, learns engines poorly). No open trained net covers our card set.

## What exists today
Easy / Medium / Hard (Hard = per-kingdom simulated buy plan + fair endgame look-ahead). Arena `tests/arena.js` vs Hard frozen 2026-12-01; the 12-02 ideas all landed within ±2 points. Base (26 kingdom cards, 1st + 2nd ed.) and Intrigue (26 more), 2–4 players.

## Options
| | Option | Cost | How it fails |
|---|---|---|---|
| A | Reuse an outside engine + net design, train in Python (laptop or Kaggle), port the weights to JS | Kaggle account (Tim's), torch install, a second engine to keep identical to ours | The best engine (JCA374) has no license. Every input must be computed the same way in JS, or the net plays blind. Their rules differ (Steam, 2nd ed. only, no Intrigue). The GPU doesn't speed up the game playing, which is most of the cost |
| **B** | **Train in our own JS engine in Node on the laptop** (search + small net, design from az-v1) | Laptop background hours (≤ 4 processes); my sessions | JS is slower than their C, so training takes days, not hours. The net may level off at "Hard plus a few points" (luck) |
| C | Stronger search only, no net (search over buys from turn 1, playouts by Hard's plan) | One or two sessions | Playouts inherit Hard's blind spots. Our flat Monte Carlo already lost once (42.7% vs Medium). Probably +2–5 points at most |

## Recommendation (ranked)
1. **B, with C as its first phase.** The search frame is needed anyway, C ships on its own if it wins, and the network then replaces the weak part (judging a position). One engine and one rule set: what's trained is what's played, including 1st edition and later Intrigue. No license questions.
2. C alone, if the net never beats the search.
3. A, only if B's game generation turns out to be hopeless (< 500 search games an hour on 4 processes).

## Phases (each ships on its own, or ships nothing)
**0. Bench.** Sparring partners from MIT sources (Double Witch, Big Smithy, Village/Smithy engine, Gardens rush) plus the frozen Hard; a "hole check" exploiter set (rushes, pile-outs, Curse wars, Duchy dancing) and a plan search run *against* the new computer that hunts for any plan scoring > 55%. *Done when:* `node tests/arena.js` reports every partner vs frozen Hard, repeatably.

**1. Search over buys (option C).** Determinized search (re-deal hidden cards per search, like look 2), playouts by the kingdom's plan, in the Web Worker. *Done when:* ≥ 4,000 arena games vs frozen Hard with the 95% interval clear of 50%; ≤ 1.5 s per move in WebKit at 393 px (Worker, measured); hole check passes. If not clear, report the numbers and ship nothing.

**2. Value + policy net, warm start.** Inputs: card counts per zone for both players, Supply, scores, turn, plus fixed card facts (cost, +cards, +actions, +buys, coins, VP, attack) through a learned embedding of about 10 numbers. **Derived inputs too** (added 2026-12-15 after Tim asked whether derived data like odds helps training): the site's own exact numbers (money per hand and its spread, chance to hit $5/$6/$8 next turn from the draw-odds code, actions/terminal ratio, turns to green out the Provinces), reusing the existing odds code so inputs match; heuristic scores go in as opinion features the net can override. Ablation: train with vs without them on the same compute and keep what measures stronger. Trained to imitate Hard's buys and predict the winner from ~20,000 Hard-vs-partner games. Trainer in plain JS (no installs). *Done when:* the net's winner prediction beats a scores-only baseline on held-out games, and net-guided search ≥ phase 1 over 2,000 games.

**3. Self-play loop.** Iterations of 1,000 games (70% self vs self, 30% vs partners and frozen Hard), the net learns from the search's visit shares and the result. A "card school" forces rarely tried openings (Chapel, Library, Mine). Estimated cost per game with search for both players: 5–15 s per process → about 1,000–3,000 games an hour on 4 processes → 20,000 games in a night, 100,000 in about 1–4 days of background time (reasoned from the measured speeds; measure in phase 1). *Done when:* ≥ 4,000 games vs frozen Hard and vs phase 1, both intervals clear of 50%; hole check; WebKit timing ≤ 1.5 s; download ≤ 1 MB.

**4. Later, only if 3 ships:** Intrigue cards (retrain), 3–4 players (separate net, as Temple Gates did), action-play by the net (low value per rl-v3).

## How this could be wrong
- **Luck caps the score.** Provincial beats Double Witch only 59.6%. A computer that wins 65% against Hard may still lose stretches to a strong human; only Tim's challenge log shows "nearly impossible to beat".
- **The training-time estimate is reasoned,** not measured: copying a game inside our generator-based engine may cost more than a playout.
- **Phone speed** is guessed from laptop Node (170 µs per evaluation); Safari on the iPhone may be 1–3x slower. Measure in WebKit.
- **Self-play finds money strategies and misses engines** (Halawi lost to Village/Smithy; Irpan predicted it). The card school and engine sparring partners are there for this, and the plan search hunting for holes checks it.
- **az-v1's 70% was against a weaker teacher** (a GA genome), not a per-kingdom plan with look-ahead like our Hard.

## Deliberately NOT planned
Copying unlicensed code (JCA374, alphaDOM). The Dominion Online human-games dataset. Transformers or any big library. Expansions beyond base + Intrigue. Paid compute. Replacing Hard. Online rooms (the new level stays vs-computer at first).

## Questions for Tim (recommended answers)
a. Name for the new top level? · recommended: "Expert" (working name; yours to change).
b. Make a free Kaggle account for this? · recommended: **no**: the work is game playing on CPU, which the GPU doesn't speed up; revisit only if the laptop needs > 4 days.
c. Credit line? · recommended: **yes, in the repo only** (a NOTICE file + test headers for the MIT-licensed sparring bots and a "design from" list), nothing on the site unless you want an About line.
d. Expert in 2-player games only at first? · recommended: yes.
e. Go on phases 0–1? · waiting for your "go".
