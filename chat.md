# Dominion Lab — chat log

## 2027-01-01 — shared kits e980ca45 / 2.5.2 / 1.0.4 (builder rollout-A): copied in, three small changes around joining, leaving and reloading a room; see progress.md.

## 2026-12-30 — new-user test fix, build 25 (builder, manager brief)
- **Asked:** fix what the new-user test found: the large card at the top right (laptop) cut its own text (Remodel).
- **Fixed:** as in progress.md. `tests/bigcard-ui.mjs` failed on the old code for the cards with longer texts and passes now for every card.

## 2026-12-02 — computers pass (manager brief, all games)
- **Asked:** "could you also deploy a bunch of agents to work on making the computers a lot better at the board and card games? I eventually want to make them all basically perfect, but let's just start with very very good for now, unless you think there's a better path to perfect."
- **Decided:** arena first (frozen Hard of 2026-12-01). Fairness fix shipped (look 2). Plan v3 (Provincial-style evolved buy lists) built but left off: no clear gain once the look-ahead is on. Rival-plays-own-plan rollouts: no gain, dropped. Levels and names unchanged.
- **Built:** tests/arena.js (paired seeds, both seats, look on/off, plan cache), tests/ai.test.js (4), bots.js look 2, sim.js `evolve`/`paired`/findBest v3 path (off), docs/ai-strength.md (method, sources, numbers, next steps); bots.js?v=5, sim.js?v=6, worker.js?v=7, app.js?v=20, build 21.
- **Verified:** fairness test 3/16 changed choices on look 1, 0/16 on look 2; old plans replay move for move vs frozen bots. look 2 vs look 1 49.9% (576 games); v3+look 2 vs frozen Hard 51.6% +/- 2.3 (700 games); v3 alone 52.8% (2,400 games, no look). All node suites green; pwa-check 17/18 (same failure on main). WebKit 393x659: 12 turns vs Hard by taps, 1280x800: a game to the end, no console errors.
- **Open:** a decisive gain needs engine plans and mid-game-only tuning (docs/ai-strength.md §5); real iPhone timing.

## 2026-11-27 — fit pass (manager brief, Tim: "make sure the user can actually see the full screen and everything")
- **Built:** phone Supply piles fill the width (names 10px, cost/count 12px), 4+3 basics on narrow Supplies, phone played cards as wide tiles / name chips grouped by name, laptop cost/count 12px + played names 10px, 3-seat plates fit, counters 12px+. app.js?v=17, pwa data-version 18.
- **Verified:** new `tests/fit-ui.mjs` (crowded 4-player late game: 12 in hand, 14 in play; + early game) at 393x659, 320x568, 659x393, 1280x800, 1440x900 in WebKit: 10/10 failed before, 10/10 pass after. engine 26, edge 15, smart 12, profile 6, fx 14, intrigue 32, online 7, pwa-check 18/18. Played a card + tapped a chip + crossed the 899px width in WebKit, 0 console errors. 320x460 and 568x320 looked at: no worse than before.
- **Open:** NOT verified fit-pass line.

## 2026-10-28 — kit sweep 2: coach 1.2.0 (offer avoids Deal + tab bar), pwa 1.4.0 (data-version 16); all suites + pwa-check 18/18 green; offer rects measured at 3 sizes.

## 2026-10-28 — wave 3 (manager brief)
- **Asked:** "Just make the games better" — Videos in Rules, Intrigue 2nd ed. as an optional set, readable Supply at 320x460, practical settings.
- **Built:** 26 Intrigue cards (cards/engine/bots/sim/art/app), Settings → Kingdom cards, choice buttons, Wishing Well naming, Bridge-aware tiles; Videos + Intrigue rules sections; Supply name chips at 320x460; "Ask before ending a turn". Versions bumped, pwa data-version 15, app 1.1.
- **Verified:** intrigue 32 (30 failed first), engine 26, edge 15, fx 14, profile 6, smart 12, online 7, pwa-check 18/18. Ladder intrigue 78.7/58.4/74.3, both 83.0/60.0/75.4. Headless WebKit shots at 393x659, 320x460, 659x393, 1280x800, 1440x900: no overflow or console errors; buttons click-tested.
- **Open:** see NOT verified (wave 3 line).

## 2026-10-19 — first build + phase 2
- **Asked:** "do dominion" (base game vs computers, odds, best plan per kingdom, randomizer, Study). Phase 2: online play, exact rules and variants, ideas, art and design, no errors.
- **Decided:** generator-replay engine; computer levels from measured plans; Gardens rush fixed; 1st / 2nd / Both editions in Settings; online through the shared `_online` module.
- **Built:** whole site (index.html, js/*, original SVG art), docs/rules-check.md, docs/ideas.md (13 built, 7 skipped), tools for strength table and level measurement.
- **Verified:** `node tests/engine.test.js` (26 pass) and `node tests/online.test.mjs` (7 pass), each with a mutation that made a test fail. Two WebKit browsers played a full online game against live Firebase, including a reload and the host leaving. phone-view at 393px and desktop for every tab and a full game: no console errors, no overflow.
- **Open:** real iPhone check; Hard only 55% vs Medium.

## 2026-10-21 — visibility pass
- **Asked:** "for a lot of the games the cards or board layout is too small to easily see what's going on ... Consider parts of the board that are dense" (manager brief, all games).
- **Built:** app.js `handGroups`/`groupFan` (hand sorted, copies stacked with ×N, covered names left-aligned, loose layout when picking several), stack-tap mapping in `onHand`, played-card runs stacked with ×N, opponent's name in their play row, `ui.look` tap-to-read for played cards and opponent discards; index.html CSS for these. app.js?v=8.
- **Verified:** scratchpad vis/dominion: check.mjs 31 failures on the old build → 155/155 pass (WebKit, Chrome); taps.mjs 18/18 (stack-tap test failed 3/3 without the `onHand` mapping); 40 after-shots at 393x659, 320x568, 659x393, 1280x800, 1440x900: no page scroll, overflow or console errors; engine 26, edge 15, fx 13, online 7. One read-only reviewer; its regressions fixed (play order kept, badge off the cost coin, wider tap area on opponent discards).
- **Open:** phone supply names and played cards still small (tap to read); real iPhone.

## 2026-10-20 — edge pass (weird scenarios)
- **Asked:** "Could you focus on making each game perfect especially in scenarios that the game doesn't expect or are a little weird." Plus: run the table-look reviewer that never ran; fix setup scrolling at 320 px and phone landscape.
- **Built:** end screen explains the ending (shared win, tiebreak, round limit) via engine `result.reason/tiebreak`; online computer and duplicate/blank names; 400 ms double-tap guard; Back closes overlays; two-tab sync; setup split into two merged panels with landscape 2-column grid; reviewer layout fixes (Empty chip, type lines, seats, SE landscape table, game-over info). Versions: engine 2, online-game 2, app 6, worker 2.
- **Verified:** tests edge 15 (5 failed before the fix), engine 26, online 7, fx 13. Headless WebKit scripts (scratchpad edge/dominion) at 8 sizes: before 22/32 setup checks failed, after all pass except 320x460; taps T1–T12 + D6–D8 pass (8 failed on the old code); layout S 96 checks pass.
- **Open:** style ideas from the reviewer left for Tim; 320x460 setup; real iPhone.

## 2026-10-20 — visual design pass
- **Asked:** "review them again for design improvements especially visually" (manager brief, all games).
- **Built:** CSS polish in index.html (laptop table, phone hand, SE rule, dark select, tiles, kingdom, settings); app.js `pop`→`popin` (played cards were taking the help bubble's style and could vanish on a tap).
- **Verified:** before/after WebKit shots of 9 states x phone/laptop (scratchpad design/dominion/), no page scroll or overflow; tray bug shown on old (3→2 cards after a tap) and fixed (3→3); 26 + 7 tests pass.
- **Open:** real iPhone look.

## 2026-10-20 — card art fix
- **Asked:** "the map of the US in TTR looks nothing like the US. Fix this and any other similar problems accross the games" (manager brief: Province art read as a blank wall).
- **Built:** js/art.js: Province = castle (two blue-coned towers, keep, red flags, gate, path, two hills); Harbinger (horn) and Poacher (bow + rabbit) re-centred so the tiles' crop no longer hides them. art.js?v=2.
- **Verified:** 26 + 7 tests pass; WebKit 393px + desktop game shots and art gallery incl. greyed tiles (scratchpad design/dominion-art/before|after); no overflow or console errors.
- **Open:** real iPhone look.

## 2026-10-20 — sounds, celebrations, animations
- **Asked:** "add opptional sounds ... win celebrations, and other fun annimations ... customizable in the settings" (manager brief, all games).
- **Built:** js/fx.js (copy of _fx), js/dom-fx.js (view diff → timed sounds + animations; own `trash`, `curse`, `block` sounds), app.js hooks (data-chip / data-ctr tags, error sound, Settings section), index.html (scripts, fx rows styled like the other switches, Animations off / Fast CSS), tests/fx.test.js.
- **Verified:** 13 fx tests (seen failing first: module missing, then a win/lose swap failed 3), 26 engine + 7 online pass. WebKit: full games (1 and 3 opponents, storage blocked) with no console errors, no scroll/overflow, no overlays left; shots of Settings, mid-game buy, win (star burst, VP count-up, confetti) at 393px + desktop (scratchpad design/dominion-fx/).
- **Open:** hearing it on a real iPhone; online fx in two live browsers.

## 2026-10-20 — real-table look
- **Asked:** make the game look like the real card layout on a real table, "like you're looking through a camera that is connected to a user's glasses" (manager brief, all games).
- **Built:** index.html game CSS rewritten (wood table, real Supply layout, stacked piles, real-proportion card faces + navy back, my deck/hand fan/discard at the bottom, opponents across the top, laptop side panel for big card/deck table/log); app.js renderGame rewritten + deal/flip/slide motion; dom-fx.js buys fly to the discard; css/table.css + js/table.js (copies of _table); js/fx.js recopied (1.0.3).
- **Verified:** 26 engine + 13 fx + 7 online tests pass. WebKit shots of setup/mid/late/end at 393x659, 320x568, 659x393, 1280x800, 1280x680: no console errors, no page scroll, no horizontal overflow on the table (scratchpad table/dominion/before|after). Motion script: ghosts deal and turn, nothing left hidden afterwards, play and buy land in the right place, phone + desktop.
- **Open:** independent reviewer agent not run (sub-agent limit); real iPhone look.

## 2026-10-27 — improvement pass (manager brief, all games)
- **Asked:** "start building every single improvement you can think of after your competitor analysis" / "make our boardgames the best in every single metric we can". Brief: Hard ≥ 65% vs Medium, variants, steal-list items, kits (_coach, _profile 1.1.0, _pwa 1.2.0, _fx), art + key moments, no empty bands. Online untouched (another builder).
- **Decided:** Hard = plan search v2 + endgame sense; Monte Carlo and v3 measured no better, dropped. No 5–6 players (needs Base Cards; Tim's call). Study tab = end-of-game review; treasures were already auto-played.
- **Built:** bots.js smartBuy; sim.js hardFor/PLAN_V/early plans/Medium gauntlet; app.js Undo, Daily, stats recording, quit = loss, guided game, Rules, My stats, laptop hover card box, PWA hook; js/domprofile.js, js/domcoach.js; kit copies + manifest + icons; art.js finish; dom-fx.js Province chime, pile-out, endnear. Tests smart (7), profile (6), fx +1.
- **Verified:** ladder 100×60: Hard vs Easy 80.3 → 82.3%, vs Medium 55.3 → 59.9%, Medium vs Easy 76.8%. New tests seen failing on the old code first (smart 4 fails, fx 2, Moat-undo 257/257 leaks). flows.mjs 19/19 in WebKit (tutorial, Undo, Daily, quit = loss, Rules/stats + Back); pwa-check 18/18; sizes 320x460 → 1440x900 in WebKit + Chrome: no overflow, no page errors, Deal/Daily/Undo visible. One reviewer: 2 bugs (Moat undo leak, Daily race) fixed.
- **Open:** 65% target missed (60%); sounds and Daily streak over real days not checked; real iPhone.

## 2026-10-27 — Hard, second pass (manager brief)
- **Asked:** make Hard clearly stronger (≥65% vs Medium), genuinely different methods, ≤300 ms a decision, Easy/Medium unchanged, not learnable.
- **Built:** bots.js endgame look-ahead (`rollBuy`: rollouts from the real position, hidden cards reshuffled, successive halving, pruned candidates, turn budget, memo saved with the game); faster `smartBuy`; `look` flag in sim.js HARD; app.js saves/loads the memo; ratings Hard 1500; versions bumped (build 13).
- **Verified:** ladder 100×60: Hard vs Medium 59.9 → 63.1%, vs Easy 82.3 → 84.5%, Medium vs Easy 76.8% (same). Decision time avg 45 ms, max 115 ms (2p) / 165 ms (4p). smart tests 12 (look-ahead test failed on the old code: took the Province that hands the rival the win). All suites green. WebKit smoke: 4p vs 3 Hard to 2 Provinces left, reload resumes, replay 9 ms, no console errors.
- **Open:** 65% still not reached; plan choice measured saturated (oracle 59.4%).

