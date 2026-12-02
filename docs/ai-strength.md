# Dominion computer strength (2026-12-01)

## 1. What "perfect" means here
Dominion (2 players, a random 10-card kingdom, hidden shuffles) is not solved and is far too big to compute
exactly: every shuffle is a chance node and every turn has many buys. "Perfect" in practice means the best
strategy for each kingdom (found by simulation) played with sound tactics and an exact endgame. It is not
reachable on a phone; "very strong" is: a simulation-tuned buy plan per kingdom plus rollouts at the end.

A note on the ceiling: in a mirror between two good money-style bots most games are decided by shuffle luck.
Published numbers show how flat the top is: Provincial (the strongest known evolved bot) beats Double Witch
only 59.6% and wins 55% vs the RL bot of Halawi et al. So 65% against today's Hard (already a per-kingdom
simulated plan with an endgame look-ahead) is far beyond what the best published programs show against
comparable opponents.

## 2. Method
- **Arena** `node tests/arena.js [kingdoms] [seedPairs] [base|intrigue|both] [old|new] [look 1|0] [firstKingdom]`:
  current Hard vs Hard frozen on 2026-12-01 (`tests/baseline-sim.js` + `tests/baseline-bots.js`), random
  kingdoms, every seed played twice with the seats (and first player) swapped, ties count half, 95% interval.
  `old` = baseline vs baseline (50.0% by construction); `look 0` switches the rollouts off (~500x faster).
- **Plan v3 (built, measured, NOT switched on; `findBest(k, {v: 3})`):** the old plan search, then an evolution step in the style of Provincial (Fisher):
  small random changes to the winning buy list (a count, a threshold, two rules swapped, a card added or
  dropped) are kept only when the changed plan beats the current plan with statistical confidence (paired
  seeds, z > 2) and still does as well against the field (other finalists, Medium's plan, every plan it has
  beaten). Fixed seeds from the kingdom, so the same kingdom always gives the same plan.
- **Fair play (look 2):** the endgame look-ahead used the game's random seed for its rollout seeds and its
  results depended on where hidden cards sat (3 of 16 test positions changed their buy when only hidden cards
  moved). Look 2 seeds from public information only and re-deals every rival card it can't see. Saved games
  with look 1 replay as before (`tests/ai.test.js` plays old plans move for move against the frozen bots).

## 3. Sources
- Halawi et al. 2024, "Dominion: A New Frontier for AI Research" (Provincial vs heuristic bots, RL bot): https://arxiv.org/abs/2405.06846
- Provincial (Fisher, Stanford, evolved buy menus per kingdom): https://graphics.stanford.edu/~mdfisher/DominionAI.html
- Gerigk & Engels, deep RL for Dominion (AIIDE): https://ojs.aaai.org/index.php/AIIDE/article/download/27518/27291/31569
- Jansen & Tollisen 2014, MCTS for Dominion (68.5% vs Single/Double Witch): https://uia.brage.unit.no/uia-xmlui/handle/11250/221382
- Geronimoo's simulator: https://github.com/Geronimoo/DominionSim · Dominiate: https://github.com/rspeer/dominiate
- https://wiki.dominionstrategy.com/index.php/Big_Money

## 4. Measured (2026-12-01/02, saturated laptop, fixed seeds; % = new side's win share, ties half, 95% interval over seed pairs)
| Test | Games | Result |
|---|---|---|
| Arena fairness: frozen Hard vs frozen Hard | 1,200 | 50.0% (seats swapped on the same shuffles) |
| Look-ahead worth: Hard without vs with it (same plan) | 192 | 47.7% +/- 3.3 (the look-ahead is worth ~2 points) |
| Rollout rival = own plan instead of Big Money | 192 | 50.0% +/- 2.3 (no gain, dropped) |
| Fair look-ahead (look 2) vs old look 1 | 576 | 49.9% (48.7 / 50.3 / 50.8 in 3 runs of 96 pairs): fairness costs nothing measurable |
| Plan v3 evolution, 40 / 150 / 400 tries, no look-ahead | 1,600 / 1,600 / 720 | 51.6 +/- 0.8 / 53.1 +/- 1.2 / 53.5 +/- 2.0 |
| Plan v3 (300 tries) vs old, no look-ahead, kingdoms 42-101 | 2,400 | 53.4 / 52.1 (two halves; per-game interval +/- 4) |
| **Plan v3 + look 2 vs frozen Hard (real Hard), kingdoms 42-101** | **700** | **51.6% +/- 2.3: not a clear gain** |
| Plan search time in WebKit Worker (laptop under load) | | v3 ~37 s vs v2 ~12.5 s for the same kingdom |
Why v3 shrinks with the look-ahead on: most kept changes tune the end (Duchy/Estate/Province thresholds), and the
look-ahead already overrides those buys once 3 Provinces are left. Move time (CPU, laptop under load, 2- and 4-player
games, 1,882 decisions): look 2 avg 23 ms, max 593 ms; look 1 avg 21 ms, max 499 ms (same cost).

**Shipped:** look 2 (fair play) only. Hard's plan search is unchanged (PLAN_V 2), so the Kingdom tab and the Daily
are exactly as before. Not shipped: plan v3 (no clear gain with the look-ahead, 3x longer search; the Daily waits for it).

## 5. Next step toward perfect
1. Evolve only the early/mid-game part of the plan (kingdom-card counts, order vs Gold, minDeck), never the
   end thresholds the look-ahead already handles; measure with look on (`node tests/arena.js 30 6 base new 1 42`
   after setting PLAN_V = 3).
2. Real engine plans (village + draw + trasher: Chapel/Remodel/Moneylender into Lab/Market/Festival + Smithy/Library/Witch)
   with play logic that counts actions; Provincial wins 99% vs a Village/Smithy engine bot but ~60% vs Double Witch,
   so the big wins are in kingdoms where an engine beats Big Money + X.
3. Fair deck tracking for the look-ahead (which of a rival's cards are known to be in the discard since their last
   shuffle) needs a public shuffle record per turn in the engine's turn records.
4. Longer term: a learned value function (the RL bot of Halawi et al. matches Provincial) is the path past
   simulation-tuned buy rules; too heavy for a phone page without a small pre-trained table.
