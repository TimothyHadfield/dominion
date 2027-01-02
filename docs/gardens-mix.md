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

## Log
