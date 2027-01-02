# Dominion Lab — progress

## START HERE
2027-01-02 (build 39, branch `expert-level`, NOT merged or live until the auditor and the lead say so): a fourth computer, **Expert**, above Hard: a small trained network picks the buys before the endgame, the rest is Hard. Only 1 opponent, 2nd edition base cards, offline games. Everything about it, its bars, timing and tests: docs/expert-level.md.
2027-01-01: shared kits updated (`online.js` e980ca45, profile 2.5.2, fx 1.0.4). In `js/app.js`: a room the kit still remembers is kept after a reload without internet (`kitRoom()`); Back while still asking a host stops asking, with no message, and the form is free again (`net.snap = null` on leaving). Checked with two headless WebKit phones on the Firebase emulator: join and leave, reload without internet, host reload right after a friend's move. Not on a real iPhone.
Read order: this file → CLAUDE.md → docs/rules-check.md → docs/ideas.md → chat.md.
2026-12-30 (build 28): profile kit 2.4.2 + shared `online.js` a77165e1 (a winner who leaves a finished online game keeps their name), files swapped only (games between friends aren't wired here, so that part stays off).
2026-12-30 (build 25, new-user test): the laptop's **large card shows all its words** (`fitBig()` in `js/app.js`: long texts print a little smaller, then the picture gives way, never under 10 px). Test: `node tests/bigcard-ui.mjs` (every card, 1440 and 1280). Profile kit 2.3.0 (the game's own Back handling stays in charge).
2026-12-15 (plan only, NOTHING BUILT): near-unbeatable computer ("Expert", trained net + search over buys, trained in our own JS engine): docs/neural-computer-plan.md. Waiting on Tim's go for phases 0–1.
2026-12-14 (build 22): **game log + challenge games** (profile kit 2.0, copied unchanged). `logSync()` in `js/app.js` runs on every `renderPlay()`; names and per-game numbers are `LOG`/`details` in `js/domprofile.js`. A challenge game has no Undo, buy hints or odds. Online games are now logged (not rated); not checked on live Firebase. Test: `node tests/challenge-ui.mjs <url> <outDir>`.
2026-12-02 (build 21, computers pass): Hard's endgame look-ahead made strictly fair (look 2); stronger-plan search (plan v3, evolved plans) built and measured but NOT switched on: no clear gain with the look-ahead (51.6% +/- 2.3 vs the frozen Hard, 700 games). Arena `node tests/arena.js`; details docs/ai-strength.md.
2026-12-01 (build 19): the log says "You win" and "You put a card onto your deck" (was "You wins", "their").
Last updated: 2026-11-27, fit pass (readable sizes on phone + laptop, see Status). Before that 2026-10-28, wave 3: optional Intrigue 2nd edition (26 cards; Settings → Kingdom cards, off by default), Videos + Intrigue sections in Rules, Supply name chips at 320x460, "Ask before ending a turn" (on). Earlier the same day (kit sweep: `_coach` 1.1.0, `_pwa` 1.3.0, `_profile` 1.1.0 byte-identical; pwa data-version 14; no data-extra needed: worker.js, its importScripts and online.js are all in the offline cache, checked in WebKit; pwa-check 18/18). Before that: 2026-10-27 (Hard 2nd pass: endgame look-ahead; before that the improvement pass: Undo, Daily, My stats, guided game + Rules, install, art).
Live: https://timothyhadfield.github.io/dominion/ · Repo: https://github.com/TimothyHadfield/dominion

## Goal right now
Dominion base game (1st + 2nd edition) vs 1–3 computers or online friends, with an odds layer, a best-plan finder per kingdom, a randomizer with strength notes, and a Study screen. Done and live; waiting on Tim's feedback.

## Status
| Part | State |
|---|---|
| Engine (all 39 base cards, both editions, 2–4 players) | Done. 26 engine tests. |
| Computers Easy / Medium / Hard | Done, measured 2026-10-27 (`node tools/measure-levels.js 100 60`, 6,000 games a pair): Hard beats Easy 84.5% (was 82.3%), Medium 63.1% (was 59.9%, 55.3% before that); Medium beats Easy 76.8%. Ratings 1200 / 1410 / 1500. Hard = plan search v2 + endgame sense (`smart`) + endgame look-ahead (`look`: bots.js rollBuy, rollouts once ≤3 Provinces left or 2 piles ≤2). Decision time on the laptop: avg 45 ms, max 115 ms (2 players) / 165 ms (4 players, 3 Hard). Target 65% vs Medium NOT reached. |
| Computers pass (2026-12-02) | Hard's look-ahead is now **look 2** (new games): rollout seeds and its memo key come only from what Hard can see (never the game seed), and a rival's unplayed cards (hand + draw + discard) are dealt again from all of them. Before, 3 of 16 test positions changed Hard's buy when only hidden cards moved; now 0 (`tests/ai.test.js`, failed on the old code first). Strength unchanged: look 2 vs look 1 49.9% (576 games). Saved games keep look 1 and replay as before (test plays old plans move for move against the frozen bots). Arena: `node tests/arena.js [kingdoms] [seedPairs] [base\|intrigue\|both] [old\|new] [look 1\|0] [firstKingdom]` vs the Hard frozen 2026-12-01 (`tests/baseline-sim.js` + `baseline-bots.js`); 2 processes max, ~2 s a game with look-ahead. Plan v3 (`findBest(k,{v:3})`, Provincial-style evolution) is in sim.js but off (PLAN_V 2): +2.8% without the look-ahead, +1.6 +/- 2.3 with it, search 3x longer. Ladder numbers in STRENGTH_NOTE not re-measured (look 2 = look 1 in strength). |
| Improvement pass (2026-10-27) | Undo in your own turn until something new shows (not Daily/guided; game counts "with help"); Daily kingdom vs Hard (same kingdom + shuffles for everyone, local best + streak); My stats + 10 achievements (`_profile` 1.1.0, js/domprofile.js); guided first game (9 steps) + Rules sheet (`_coach`, js/domcoach.js); home-screen install + offline (`_pwa` 1.3.0 since 10-28, pwa-check 18/18); fx.js re-copied; art finish (clouds/stars/sun, coin shine, vignette); Province chime, pile-out flash, last-2-Provinces pulse; laptop card box shows the hovered pile, else the sim's buy or last card bought. |
| Intrigue 2nd ed. (wave 3, 2026-10-28) | Done, optional: Settings → Kingdom cards = Base only (default) / Base + Intrigue / Intrigue only; random kingdoms, swap and the 6 rulebook sets follow it. 26 cards in engine (new request kinds `choose` = option buttons, `name` = tap any pile; `gain` takes `exact` and `to`; Bridge via `costOff`), bots, sim plans (Dukes plan, Ironworks Gardens rush), strength table (`build-strength.js 2000 --intrigue`), original art, rules-check section. 32 tests in tests/intrigue.test.js (30 failed before the engine work). Ladder `measure-levels.js 40 40 intrigue`: Hard–Easy 78.7%, Hard–Medium 58.4%, Medium–Easy 74.3%; `both`: 83.0 / 60.0 / 75.4. Base games unchanged (same seeds replay identically). Harem shown under its 2024 name Farm. |
| Wave 3 extras (2026-10-28) | Rules sheet: Videos (4 YouTube links checked by oembed) + Intrigue section. Supply at ≤140px tall (320x460) turns into name chips (`@container` rule in index.html): names 1.7px → 9.5px. Settings "Ask before ending a turn" (default on): End turn with a buy and money for a useful card asks first (Estate only once ≤3 Provinces left; not online). "Remember last setup" already existed (settings + kingdom persist). |
| Kit sweep 2 (2026-10-28) | `_coach` 1.2.0 + `_pwa` 1.4.0 byte copies; first-visit offer `place:'auto', avoid:['[data-start]']` (measured off the tab bar and Deal at 393x659, 320x568, 659x393); pwa data-version 16; Settings 320px no sideways scroll; select already dark. Found, not fixed: at 320 the Play/Daily/Rules row (`.morerow`) runs 16px past the card edge. |
| Fit pass 2026-11-27 | Done. Phones: Supply piles fill the width (a little squarer than real cards): names 5.2–7.1px → 10px, cost 6.8px → 12px, counts 9.5 → 12px; basics go 4+3 when the Supply is ≤360px wide (320 phones, phone on its side). My played cards on phones: all copies on one stack (first-played order), wide tiles for 1–3 different cards, name chips (2 rows; 3 rows at 320 wide and sideways) for 4+: names ~4px → 10px. Laptop: cost/count 12px, played names 10px (play row clamp 12.5vh/104px), 11+ played stacks group by name. 3-seat plates drop the dot (names "Ea…" → "Easy 1"). Counters 12–13px. Hand names 10px on phones. Test: `node tests/fit-ui.mjs` (10 screens, failed 10/10 before, WebKit). |
| Odds bar + deck tracker | Done (exact math). |
| Kingdom tab: presets, Random, swap, card %, best plan, opening | Done. Plan finder runs in a Web Worker. |
| Study tab: buys vs sim, draw luck, points race | Done. |
| Online rooms (shared `_online` module, Firebase `th-board-games`) | Done. Two-browser test passed: create, join, play to the end, reload mid-game, host leave. 7 online tests. |
| Rules check with sources | Done: docs/rules-check.md. |
| Design pass (2026-10-20) | Done: laptop supply tiles fill the column as tall cards, info box fixed height, bigger hand; phone hand 68x100; SE short-screen rule; dark select; tray "pop" class bug fixed. |
| Art fix (2026-10-20) | Province redrawn as a castle on hills (house → manor → castle trio); Harbinger and Poacher redrawn (subjects were cropped off the tiles). Others checked, fine. art.js?v=2. |
| Sound & effects (2026-10-20) | Done: js/fx.js (shared copy) + js/dom-fx.js (event diff → timed sounds/animations), Settings → "Sound & effects". 13 fx tests (`node tests/fx.test.js`). Map below. |
| Real-table look (2026-10-20) | Done: wood table from the player's seat. Supply laid out like the real game (basics Copper/Silver/Gold/Curse + Estate/Duchy/Province, Trash on laptop, 10 kingdom piles in 2 rows of 5 by cost), piles drawn as card stacks whose thickness tracks the count. Me at the bottom: deck (stack), hand fan, messy discard pile; play area above; opponents across the top (deck, hand of backs, discard). Real-proportion cards (59x92) with name banner, art, text box, type line, cost coin; navy card back. Motion: cards dealt face-down from the deck with a 3-D turn, played cards slide from hand, buys fly to the discard pile. Helpers kept (info plate, odds bar, log/deck table in laptop side panel or the log button). Uses shared `_table` kit copies css/table.css + js/table.js. |
| Edge pass (2026-10-20) | Done: 54 weird scenarios tested, 21 failed, 20 fixed (table below). 15 edge tests (`node tests/edge.test.js`). |
| Visibility pass (2026-10-21) | Done: my hand sorted (Actions, Treasures, Victory, Curses) with copies on one tight stack + "×N" badge, so each different card shows its name (11-card hand at 393px: 18px slivers → full names). Played cards: the same card played in a row stacks with "×N" (order kept); opponent's turn labelled with their name. Tap a played card or an opponent's discard pile to read it in the prompt box / laptop big card (`ui.look`). Checks in scratchpad vis/dominion (check.mjs 155, taps.mjs 18, WebKit + Chrome). |
| QA pass (2026-10-19, scratchpad dom-qa.mjs) | 15 edition × seats × level games played to the end with a reload mid-game; 6 kinds of corrupt saved data; 60 fast taps; hash/back. One bug found and fixed (saved opps 99 → 99 computers; settings now clamped on load). |

## Standing instructions (Tim's words)
- "do dominion"
- "build regular play online with a computer or other online players for all the games and their common varients that match exactly the play of the in-person game."
- "Really work on the webdesign of the games, aswell as art, fitting it with an iphone and computer"
- "make sure that everything works properlly without errors or whatnot... Make sure to get everything right like rules and artwork and specific numbers of cards"
- Common brief: $0, no copyrighted art or rulebook text, no page scroll on main screens, bottom tabs on phone, "?" explains why, choices in Settings.
- "add opptional sounds you can add to the games that reflect what's happening in the game accurately as well as win celebrations, and other fun annimations to go along with everything. Just make sure everything is customizable in the settings so the user can play as preffered." (2026-10-20)
- "could you also make sure that each of the games also have a look to them so that the game (either board or card layout) looks almost identical to how the board or card layout looks like in real life, so it's easy to understand if you've already played it before, and also so it feels more like you're actually playing in real life rather than you're playing it online. Even things like how youre cards or other things are laid out infront of you, make it look like they are actual cards laid out similar to how it looks like in real life. Make the decks look like actual decks. Make the board have the same design as it does in real life with the same layouts. It should look kind of like you're looking through a camera that is connected to a user's glasses that is playing in real life (not actually, but the layout and style of everything should be similar)." (2026-10-20)
- "for a lot of the games the cards or board layout is too small to easily see what's going on. ... Fix this so the view of what's happening and where everything is is very clear. Consider parts of the board that are dense in what's happening and if the user can reasonably see it." (2026-10-21)
- "I've noticed the games often have good user interfaces but could be improved especially when a scenario happens that the game might've not really thought about or whatnot. Could you focus on making each game perfect especially in scenarios that the game doesn't expect or are a little weird." (2026-10-20)

## Edge pass scenarios (2026-10-20)
Full list: 54 scenarios in 5 families (rules R1–R19, people P1–P6, taps T1–T12, devices D1–D9, screens S1–S8). Rules via `tests/edge.test.js`; taps, devices and screens via headless WebKit at 8 sizes (393x659, 320x568, 320x460, 659x393, 568x320, 1280x800, 1280x600, 640x400 = 200% zoom).
| Family | Tested | Failed | Fixed | Fixes |
|---|---|---|---|---|
| Rules | 19 | 4 | 4 | Tiebreak / shared win / round-limit end now explained on the end screen and log (no rule changed) |
| People | 6 | 3 | 3 | Online computers named "Hard" / "Hard 1, Hard 2" not "Player 3"; same or blank names told apart; long names no longer cut short in landscape |
| Taps | 12 | 6 | 6 | Double tap on Buy phase / End turn / Confirm no longer skips a step (400 ms guard after the prompt changes); Back closes the log sheet, Quit confirm and "?" bubble instead of leaving the table |
| Devices | 9 | 4 | 3 | Setup fits without scrolling at 320 px and both phone landscapes; second tab follows the first instead of overwriting the game |
| Screens | 8 | 4 | 4 | "Empty" chip no longer covers odds; long type lines shrink; seats don't touch at 320 px/landscape; game-over shows the result instead of "nothing in play" |
Left: setup at 320x460 (SE with a browser bar) still hides "How Dominion works" under the tabs (Deal stays visible); opening "How Dominion works" scrolls inside the setup box by design.

## Event → sound map (js/dom-fx.js, from the log + turn records diff, so computers and online friends sound the same)
| Event | Sound | Animation |
|---|---|---|
| Deal (new game) / reshuffle | `shuffle` | deck bar pops (mine) |
| Card into my hand | `cardDeal` per card, 60 ms apart | existing deal-in, now started in step with the sound (≤ 400 ms) |
| Action played | `cardFlip` | existing pop-in in the tray |
| Treasures paid / Moneylender +$3 | `coins` | my $ counter counts up |
| Buy / gain | `cardSlide` | top card of the pile flies to my discard pile (mine) or their discard; "+N" VP float |
| Province bought | `province` (own: rising 4-note chime) + big moment | mine: star burst + `ding`; theirs: Prov chip pops |
| A Supply pile runs out (not the game-ending last Province) | `pileout` (own: low thud) | the pile flashes red and shakes |
| Provinces drop to 2 left | — | Prov chip flashes and pulses |
| Attack played (Militia, Witch, Bandit, Bureaucrat, Spy, Thief) | `hit` (full when it hits me, softer when mine) | my hand shakes / their chips shake |
| Curse gained | `curse` (own: sour falling pair) | chip flashes purple, "-1" |
| Trash / lost to Bandit, Thief | `trash` (own: paper crumple) | — |
| Discard, put on deck, Cellar | `cardFlip` (softer) | — |
| Moat block | `block` (own: shield clank) | chip pops |
| Thief steals | `capture` | — |
| Your turn after waiting (online only; vs computers it's instant) | `turn` | info box flashes |
| Illegal tap (2nd tap on an unaffordable tile / non-Action in Action phase, rejected move) | `error` | — |
| Game over | VP count-up on every chip, then `celebrate` win (confetti in my colour) / lose | |
Other players' sounds play at 0.75 volume. A whole computer turn is spaced out over ≤ 2.6 s; Fast = 0.55×.

## Traps
- 2026-12-02: the look-ahead memo (bots.js) keys look-2 choices on public info + seat only, not on the plan. Two different look-2 plans in the SAME seat position would share answers: in experiments give each variant its own key, or results come out exactly 50% (it happened once).
- 2026-12-02: `tests/arena.js` caches plans in the OS temp folder (`dominion-arena-plans.json`, keyed `old2|`/`new3|` + kingdom). Delete it after changing the plan search of the same PLAN_V.
- **2026-12-30: game-pwa kit 1.5.0** (build 24): the "New version" check no longer fires on a deploy that didn't happen. A newer server date is only a hint now; the live files must really differ (`js/pwa.js`, `sw.js`, `tools/pwa-check.mjs` copied unchanged).
- 2026-12-02: `tools/pwa-check.mjs` fails 1/18 ("old build's cache deleted after the new one installs") on main too (build 20), not caused by the computers pass. Not investigated.
- 2026-12-01: `tests/edge.test.js` cuts the log-line expression out of `js/app.js` to check "your deck"; rewording that line means updating its regex.
- **online.js cache stamp (2026-10-27):** every import of `js/online.js` uses `?v=9e5f984d` (2026-12-16: + "Find players" button, 2-digit codes), the `_online` content stamp. After a re-copy: put the new stamp from `node ../_online/tools/stamp.mjs` there, bump the importing file's `?v=` (and pwa.js `data-version`), then `node ../_online/tools/stamp.mjs --check .` must say OK.
- `js/online.js` is a COPY of `../_online/online.js`. Never edit it here; recopy when the shared module changes.
- After changing any strategy in js/sim.js or js/bots.js: rerun `node tools/build-strength.js` (about 2.5 min) and `node tools/measure-levels.js`, then update STRENGTH_NOTE in js/app.js.
- No build step: bump `?v=` in index.html when changing a js file after the first deploy.
- wiki.dominionstrategy.com is behind a bot check; WebFetch fails. Use headless Playwright Chromium.
- WebKit logs "access control checks" for Firestore/worker requests cut off by a page reload. That is noise from the reload, not an app error.
- Online snapshots can arrive with `mine` empty for a moment; renderGame shows "Connecting…" then.
- Local test servers used ports 8231 and 8467. Old servers from past sessions still hold 8231 and serve stale files: use a fresh port (8793 on 10-20) and curl it first.
- `.pop` is the help bubble's class and the bubble code removes any `.pop` on click. Never reuse it on cards (played cards use `popin`).
- Card art is drawn in a 100x64 box with `slice`: phone tiles crop top/bottom, tall laptop tiles crop the sides (~x 12–88 visible). Keep each subject centred.
- `js/fx.js` is a COPY of `../_fx/fx.js`; never edit it here. Game-specific sounds go through `FX.define` in js/dom-fx.js.
- A DomEngine view shares its turn records with the live game (they keep changing): fx keeps `DomFx.snap(v)` as "prev", never the view itself.
- Chips carry `data-chip` (not `data-seat`: the lobby click handler uses `data-seat`).
- `css/table.css` and `js/table.js` are COPIES of `../_table/`; never edit them here.
- Supply card width uses container-query units (cqw/cqh) on `.supply`. FX.flyTo clones an element outside that container, so `fxDom.tile` sets `--cw` inline in px first (else the clone renders huge).
- WebKit ignores backface-visibility on the dealing ghost: faces swap via the `.half` class at the half turn. Don't "simplify" it back.
- Dimmed hand cards use a filter, not opacity (overlapping fan cards would show through).
- Double-tap guard: `ui.askKey` (turn|phase|pending|actions|buys|hand size) changes → `ui.btnLock` (performance.now clock) = render end + 400 ms, then extended to paint + 250 ms (layout/paint run after renderGame returns and took 100–600 ms under load). Taps are judged by `e.timeStamp` (when the finger landed). Buttons except deck/log ignore taps while locked. Test harness must wait for the lock before a deliberate tap.
- Overlays (log sheet, Quit confirm, "?" bubble) push a history state; Back closes them first (`ui.skipPop` when closed by hand). Don't remove the pushState in `sheet()`.
- `window.DomApp.ui` is exposed for tests only (also startGame, startDaily, startTutorial, undo, canUndo, openRules, openStats).
- Hard's plan cache key ends `#v<DomSim.PLAN_V>`; boot drops other versions. Bump PLAN_V when the plan search changes. Saved games keep the plan in their setup, so old games replay the same; the `smart` flag is added only when a game starts (`DomSim.hardFor` in startGame and, since 2027-01-02, branch `online-hard`, in online-game.js `setup`), never to old setups. Online Hard had been left on the plain plan since 10-28 with no reason written down. The room's state now carries Hard's look-ahead choices (`look`), because a device that takes over as host replays every choice (up to 2.2 s on the laptop without the list, a few ms with it). The computer moves run inside `Engine.apply`, on the page itself, online and offline alike (worst 0.5 s on the laptop with 4 players); a worker would need the shared kit to wait for a move. A seat a person leaves mid-game still plays the plain plan (`advisor`), at every level. Trap: `game.bot` passes a copy of the player, and the look-ahead compares players by identity, so never give that path `look` as it is.
- **Hard's look-ahead must replay identically.** Bots answer inside the engine and saved games replay, so `rollBuy` is deterministic: seeds from setup.seed + turn, a budget of simulated *turns* (never the clock), never touches `g.rand`. Changing `ROLL` numbers (bots.js) changes old games' replays: give the new behaviour a new flag value (e.g. `look: 2`) and keep the old one. Saved games without `look` never run it. Chosen buys are memoised and saved as `store.game.look` (`DomBots.lookSave/lookLoad`), so Undo/reopen don't redo the rollouts (reload of a late 4-player game: 9 ms in WebKit). A full ladder with the look-ahead takes ~33 min per half: split kingdoms over 2 node jobs (scratchpad improve/dominion/h2/ladder.js).
- Undo: `infoPrint` = turn + turn count + last log line by another player + every opponent's pile sizes + my draw size. Any change = new information = undo stack cleared. A Moat reveal moves no cards: the log line is what catches it (fixed 10-27; 257/257 leaks before, 0 after).
- Kit copies, never edit here: js/profile.js + css/profile.css (`_profile`), js/coach.js + css/coach.css (`_coach`), js/pwa.js + sw.js + tools/make-icons.mjs + tools/pwa-check.mjs (`_pwa`). All `-text` in .gitattributes. Bump `data-version` on pwa.js with every release.
- Fit pass: phone played-card mode (wide/chips) is decided in renderGame from `PHONE` (matchMedia max-width 899px); a listener redraws when the width crosses 899. Phone Supply rules sit inside `@container (min-height: 141px)` so the 320x460 name-chip mode stays as it was.
- Tests: `node tests/fit-ui.mjs` (10 screens, WebKit, ~1 min; Playwright from ~/.claude/tools), `node tests/engine.test.js` (26), `edge` (15), `smart` (12, ~2 s), `ai` (4, fair play + old games replay, ~1 min), `profile` (6), `fx` (14), `node tests/online.test.mjs` (7), `node tools/pwa-check.mjs` (18). Browser flow checks: scratchpad improve/dominion/flows.mjs (19) and moat.mjs.
- Guided game = DomCoach.GAME (seed 1: you open $4 then $3). Coach step titles are read by `.coach-title`.
- Playwright WebKit `touchscreen.tap` waits ~1 s per tap: test real double taps with two dispatched clicks 70 ms apart.
- My hand's DOM order = engine hand order (taps, deal motion); only positions are grouped (`handGroups` + `groupFan` override the TABLE.fan api's `layout`, which its ResizeObserver calls). The chosen copy goes on top of its stack, so `onHand` maps a tap on any copy of the chosen card to the chosen index (else a second tap on a lower copy reselected forever). Picking several cards (Militia, Cellar, Chapel) uses the loose layout: every copy gets its own room.
- `ui.look` (tap a played card / opponent discard) is separate from `ui.sel` on purpose: `ui.sel` equal to a pile name makes the next pile tap buy it.
- WebKit won't size an SVG by flex:1 or by top+bottom when absolutely positioned: give card art explicit heights (or calc()).

## Decisions
- Engine = generator replay: state `{v, setup, actions}`, `apply` validates, `view(state, seat)` hides hands and draw order.
- Computers chosen before the start are answered inside the engine (no Firestore writes); `game.bot` only for seats handed over mid-game.
- Hard = best plan from the finder; Medium = Big Money + the single best card; Easy = Big Money.
- Gardens rush reordered (Workshops first): went from 1% to 90% vs Big Money.
- Phone hand cards hide the type label (it was cramped); laptop shows it.
- Hand and play area group copies into stacks with "×N" (2026-10-21) instead of a fan of slivers.
- Design pass: selection = orange outline + glow, no movement; unaffordable tiles greyed; laptop info box height = big card height so picking a card never resizes it.
- 5–6 players and holding back Treasures not supported (see docs/rules-check.md). Still so after the 10-27 pass: 5–6 needs the Base Cards box (Tim's call).
- Hard v2 (10-27): adds "Big Money + 2 X, early" plans (X before Gold, 2nd copy at 11 cards; from per-card tuning: Witch 64% → 77% vs BM+Witch) and finalists also play Medium's plan. Tried and dropped: Monte Carlo rollout buys (42.7% vs Medium, 2.3 s a game), v3 finalists picked vs Medium (60.6%, no gain).
- Hard 2nd pass (10-27): endgame-only rollouts with successive halving (24 each, +96 for the top two, pruned candidates) = +3.2 vs Medium. Measured and not used: rollouts from 6 Provinces left (worse than from 3–4), an oracle that picks each kingdom's plan by 200 games vs Medium (59.4%: plan choice is saturated), terminal + cantrip plan families like 2 Witches + Labs (+≤1.8, biased upper bound; not worth the plan-search time on phones).
- Intrigue (10-28): optional set, off by default; Harem named Farm (2024 name, Tim's call); Secret Passage offers Top, 2nd–10th, Bottom; pick-two choices send on the second tap (no Confirm button).
- Stats: games vs computer are rated; Undo games = "With help" (unrated); quitting mid-game = loss; guided and online games never count; a game left with no turn played is not counted.
- 11-27 fit pass: phone Supply tiles stretch to fill the width (not real 59x92 proportions) so text can be 10/12px; phone played cards group all copies by name (play order no longer shown on phones; laptops keep it up to 10 stacks); 4+ different played cards on phones are name chips, no picture.
- 11-25 (Catan lessons): the end is held 4.5 s (2.5 s on fast animations) before the result: winner's plate glows gold, the pile of the game's last buy is ringed, the info box says "X win(s)! · why · who played → bought", the play row shows the last turn's actions and no buttons; then the usual result (`ending` / `ui.finaleUntil` in renderGame). Already fine: random first player, own VP on your plate, no page scroll at 393x659 / 1280x720. Not changed: a computer's whole turn still lands at once (summarised in the info line); pacing it move by move is a bigger change. Verified: full games vs Easy in headless WebKit at both sizes, 0 errors.

## NOT verified
- Computers pass (12-02): look-2 timing on a real iPhone (laptop CPU under load: avg 23 ms, max 593 ms a decision, same as look 1); a 10+ turn game vs Hard played by taps in WebKit at 393x659 (12 turns) and 1280x800 (to the end), no console errors, not on a real phone. Online rooms untouched (online Hard gets the plain plan as before).
- Fit pass (11-27): not on a real iPhone. Still small, not changed: 568x320 (SE on its side) seat names "E…" and 6+ played chips scroll sideways; 320x460 Supply name chips 9.5px (as before); "pick from a list" cards (Sentry, Bandit…) still 31px cards; opponents' deck/discard badges 9px; covered hand cards show part of the name ("Festiva").
- A real iPhone (only Safari's engine at 393px via phone-view).
- Online with 3–4 humans at once (tested 2 humans; computers fill other seats in node tests).
- Hard beats Medium 63%, under the 65% target. Medium is already Big Money + the best card, so the gap is small; retuning Medium down is Tim's call. Look-ahead timing measured on the laptop only (node + headless WebKit: worst human move incl. 3 Hard turns 462 ms); not timed on a real iPhone.
- Improvement pass (10-27): Daily streak across real days, PWA install on a real iPhone, and the new sounds (chime, thud) never heard. 320x460 game screen has tiny supply tiles (same as before the pass).
- Sounds never heard: Playwright WebKit on Windows has no Web Audio; sound logic verified with a fake AudioContext in node only. Online fx (other humans' moves) verified by node diff tests, not in two live browsers.
- Real-table look: an outside reviewer ran in the edge pass (2026-10-20); its layout bugs were fixed. Its pure-style ideas (plaque buttons, no dimmed cards, bigger played cards, phone Trash pile, hide tabs in game) were left for Tim. Online table not shot in two live browsers (online node tests pass; same render path).
- Edge pass: setup at 320x460 (SE + browser bar) leaves "How Dominion works" under the tab bar. Two-tab sync tested locally only, not with online games (online already syncs through Firebase).
- Visibility pass: still small on phones (real-proportion cards in 574px): supply names 7px (393) / 5.5px (320), played cards 31px wide, opponents' discards 14px; all readable by tapping. Reviewer left items for Tim: desktop "Tap a card" box empty most of the time (fixed 10-27), "Hard 3:…" prompt cut at 320/landscape, "You" plate at the 320px edge.
- Wave 3 (10-28): Intrigue cards played by people only through headless drives (Courtier, Pawn, Steward, Secret Passage, Wishing Well, end-turn question) and node tests; Masquerade/Torturer/Swindler/Diplomat prompts for a human not clicked in a browser. Online Intrigue only via the shared engine (node), not two live browsers. 320x568 Supply still card mode (names 5.5px). Hard vs Medium on Intrigue 58.4% (40 kingdoms only).
- Design pass checked at 393x659, iPhone SE, 1280x800 and 1280x680 (WebKit). Not checked: laptops under ~650px tall, 3-opponent status row on SE.

## Rejected / parked
- ~~Win-probability graph~~: too slow on iPhones (see docs/ideas.md).
- ~~Full Penultimate Province Rule~~: measured worse (42% vs Big Money).
- ~~Look-ahead rollouts with the rival playing Hard's own plan~~ (12-02): 50.0% +/- 2.3, no gain.
- ~~Plan v3 as Hard's default~~ (12-02): +1.6 +/- 2.3 with the look-ahead, 3x slower search. Try again only with the mid-game-only version (docs/ai-strength.md §5).
- ~~Pass-the-phone~~: hidden hands; online rooms cover it.
