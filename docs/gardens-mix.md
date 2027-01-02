# Mixing Gardens recipes for live Hard, 2 players (branch `hard-gardens-mix`, 2027-01)

## WHERE IT STANDS
Lowest priority, at most 2 job-hours in all, 1 job at a time, tools only: **nothing in `js/` changes here.** Ordered by the auditor and the lead on 2027-01-02 as a cheap extra.

**The problem:** with Gardens + Workshop live Hard always plays the same recipe, and a counter-plan found by searching against it (`field.json` M12stress4) wins 57.3%.
**The idea:** draw one of several recipes at random for every game, so that no single counter-plan is good against all of them.

## Rules, written before the first game
1. `mix.js matrix`: all 163 kept plans and 3 money players against each other, 20 development kingdoms × 6 pairs (only each recipe's six worst matches had been kept so far).
2. `mix.js solve`: the weights with the best worst case; weights under 3% dropped.
3. `mix.js grow`, 4 lanes × 25 minutes: counter-plans searched against the mix join the table, the mix is solved again. Then the mix is fixed and committed (`mix.json`).
4. **The test, one read, seed 5901:** 8 fresh counter searches against the fixed mix (300 changes each; the first 4 from the hardest known plans, the others from random ones of the 40 hardest).
   Every find is played again on 40 new kingdoms × 5 pairs. **Passes when the best of the 8 is under 55%.** The best of 8 finds is a little inflated by picking; that counts against the mix, so no correction.
Plans play without look-ahead, as the live recipe does.

5. **Added after the table, before any counter search or test:** the mix must also keep at least 90% against Big Money, 80% against Medium's plan and 75% against the best plan that isn't a
   Gardens rush (two of them are the floors the live recipe was chosen by). The solver counts a share at the floor as even, and the test measures them too: passing needs every floor as well.

## Log
- Table: `gardens-run/mix1`, run 53306098412 (3 minutes), 13,200 matchups, kept in `tools/gardens/mixtable/`. Without floors the best mix is even against every kept counter-plan (worst 50.2%),
  but gets only 49% against the best plan that isn't a Gardens rush, where the live recipe gets about 84%. That would make Hard weaker against ordinary play, hence rule 5.
