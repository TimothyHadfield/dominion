// Arena: the current Hard (js/sim.js plan + js/bots.js play) vs today's Hard frozen on 2026-12-01
// (tests/baseline-sim.js picks its plan; its play is the old path of js/bots.js, which tests/ai.test.js
// proves still plays move for move like the frozen tests/baseline-bots.js).
// 2 players, random kingdoms, every seed is played twice with the seats (and so the first player) swapped.
// Seeded and repeatable. Prints the new side's win share (ties count half) with a 95% interval.
//
// Run: node tests/arena.js [kingdoms=20] [seedPairs=10] [base|intrigue|both] [old|new] [look=1|0] [firstKingdom=0]
//   old   = frozen Hard vs frozen Hard (fairness check: must come out about 50%)
//   look 0 turns the endgame rollouts off for both sides (about 500x faster; for screening ideas)
// Plans are cached in the OS temp folder (dominion-arena-plans.json), since a plan search takes seconds.
// To try plan search v3 (evolved plans): set SEARCH_V = 3 in js/sim.js and raise PLAN_V (it names the cached plans here too).
'use strict';
const fs = require('fs'), os = require('os'), path = require('path');
const C = require('../js/cards.js');
const E = require('../js/engine.js');
const B = require('../js/bots.js');
const NEW = require('../js/sim.js');
const OLD = require('./baseline-sim.js');

const K = Number(process.argv[2]) || 20;
const G = Number(process.argv[3]) || 10;
const SET = process.argv[4] || 'base';
const MODE = process.argv[5] || 'new';
const LOOK = process.argv[6] == null ? 1 : Number(process.argv[6]);
const FROM = Number(process.argv[7]) || 0;
const QUIET = !!process.env.ARENA_QUIET;
B.ROLL.on = !!LOOK;

const cacheFile = path.join(os.tmpdir(), 'dominion-arena-plans.json');
let cache = {};
try { cache = JSON.parse(fs.readFileSync(cacheFile, 'utf8')); } catch (e) { cache = {}; }
function cached(tag, k, make) {
  const key = tag + '|' + k.slice().sort().join(',');
  if (!cache[key]) {
    cache[key] = make();
    try { // merge with what other arena processes wrote meanwhile
      let disk = {}; try { disk = JSON.parse(fs.readFileSync(cacheFile, 'utf8')); } catch (e) { disk = {}; }
      fs.writeFileSync(cacheFile, JSON.stringify(Object.assign(disk, cache)));
    } catch (e) { /* cache is only a speed-up */ }
  }
  return cache[key];
}
const oldStrat = k => cached('old' + OLD.PLAN_V, k, () => OLD.findBest(k).ranked[0].strat);
const oldPlan = k => OLD.hardFor(oldStrat(k));
// same plan search version: same plan, but with the current Hard's play flags (e.g. the look-ahead version)
const newPlan = k => NEW.hardFor(NEW.PLAN_V === OLD.PLAN_V ? oldStrat(k) : cached('new' + NEW.PLAN_V, k, () => NEW.findBest(k).ranked[0].strat));

const rnd = E.mulberry32(777001);
const pool = C.pool(2, SET);
let wins = 0, n = 0, sq = 0;
const t0 = Date.now();
const per = [];
for (let i = 0; i < FROM + K; i++) {
  const k = pool.slice().sort(() => rnd() - 0.5).slice(0, 10);
  if (i < FROM) continue;
  const a = MODE === 'old' ? oldPlan(k) : newPlan(k);
  const o = oldPlan(k);
  let kw = 0;
  for (let j = 0; j < G; j++) {
    const seed = (40000 + i * 9973 + j * 7919) >>> 0;
    // the same shuffles twice: new side in seat 0 (goes first), then in seat 1
    const w1 = NEW.versus(k, a, o, 1, seed, { first: 0 });
    const w2 = 1 - NEW.versus(k, o, a, 1, seed, { first: 0 });
    // the pair is the unit (its two games share the shuffles), so the interval is taken over pairs
    const x = (w1 + w2) / 2;
    wins += w1 + w2; sq += x * x; n++; kw += w1 + w2;
  }
  per.push({ i, plan: a.label, old: o.label, w: kw / (2 * G) }); // kw counts games
  if (!QUIET) console.log('#' + i + ' ' + (100 * kw / (2 * G)).toFixed(0) + '%  new: ' + a.label + '  old: ' + o.label);
}
const p = wins / (2 * n), sd = Math.sqrt(Math.max(0, sq / n - p * p));
const half = 1.96 * sd / Math.sqrt(n);
console.log(SET + ' ' + (MODE === 'old' ? 'old vs old' : 'new vs old') + (LOOK ? '' : ' (no look-ahead)') + ': ' + (2 * n) + ' games (' + n + ' seed pairs) over ' + K +
  ' kingdoms (from #' + FROM + '): ' + (100 * p).toFixed(1) + '% +/- ' + (100 * half).toFixed(1) + '  [sumPairScore=' + (wins / 2).toFixed(2) +
  ' sumSq=' + sq.toFixed(3) + ' pairs=' + n + ' to pool runs] (' + ((Date.now() - t0) / 1000).toFixed(0) + 's)');
