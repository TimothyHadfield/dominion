# Plan: a near-unbeatable Dominion computer (2026-12-15)

## Tim's words
- 2026-12-14: "I don't necessarily mean perfect, I mean virtually as good as you can reasonably get them, and being nearly impossible to have a winning record against in the long run, no matter the human."
- 2026-12-11: "I origonally reffered to the Dominion AI on the IOS app and whatnot becuase it seems actually perfect and is incredibly hard to beat in any way. We read the article written about how it was made and tried to recreate it but didn't get great results."
- 2026-12-15: "I want to start woking on one that would be the most interesting and impressive. Dominion for example was very impressive and also interesting. Also I just talked to another chat and we decided that using other github code is a useful process for going very far without much more."

**Status:** NOTHING IS BUILT. Part of `manager-data/board-games-ai-plan.md` (game #10); its shared rule applies.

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
