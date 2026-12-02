# Dominion computer strength (2026-12-01, stopped early by the 15-minute reset)

## 1. What "perfect" means
Dominion (2-player, random kingdom, hidden shuffles) is not solved and is far too large to compute exactly. "Perfect" in practice = the best strategy found by simulation for each kingdom, played with sound tactical choices. Reachable on a phone only as "very strong": a simulation-tuned plan per kingdom (what Hard already does) plus better in-turn decisions.

## 2. State and method
- Hard already uses the standard strong method (Geronimoo / Dominiate style): per kingdom, simulate candidate buy plans (Big Money + X, two terminals, village/draw engines, Gardens rushes) and pick the best, plus an endgame look-ahead. progress.md records earlier tries that did NOT help: Monte Carlo rollout buys, oracle plan choice (plan choice is saturated), more plan families.
- This pass: froze today's Hard as `tests/baseline-sim.js` + `tests/baseline-bots.js` and added `tests/arena.js` (new vs frozen Hard, random kingdoms, seats alternate, 95% interval). No new brain was built in the time left.

## 3. Sources
- https://github.com/Geronimoo/DominionSim
- https://github.com/rspeer/dominiate
- https://wiki.dominionstrategy.com/index.php/Big_Money
- Provincial (Stanford, evolved buy bots): https://graphics.stanford.edu/~mdfisher/DominionAI.html

## 4. Measured
- Old vs old fairness run started (`node tests/arena.js 6 40 base old`); it did not finish within 5 minutes on the saturated laptop. NOT measured.

## 5. Next step toward perfect
1. Make the engine accept a per-seat bot module so play-logic changes in bots.js can be measured against the frozen copy.
2. Biggest known gaps vs strong sims: real engine plans (draw-to-X, village counts tied to terminal draw), trasher openings (Chapel/Remodel/Moneylender into Gold/Lab), attack-aware plan choice, and the Penultimate Province Rule done right. Tune each in the arena with fixed seeds; ship only at 65%+ vs the frozen Hard.
