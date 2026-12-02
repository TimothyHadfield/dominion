// Arena: today's Hard (frozen copy in tests/baseline-sim.js) vs the current Hard (js/sim.js), 2 players,
// random base kingdoms, seats alternate every game, seeded and repeatable. Prints win share with a 95% interval.
// Run: node tests/arena.js [kingdoms=20] [gamesPerKingdom=40] [base|intrigue|both] [old|new]
// "old" as the 4th argument plays baseline vs baseline (fairness check: must come out about 50%).
// Note: both sides play through js/bots.js (the engine loads it), so this measures plan choice in sim.js;
// a change to bots.js play logic needs a per-seat bot module before it can be measured here.
'use strict';
const C = require('../js/cards.js');
const E = require('../js/engine.js');
const NEW = require('../js/sim.js');
const OLD = require('./baseline-sim.js');

const K = Number(process.argv[2]) || 20;
const G = Number(process.argv[3]) || 40;
const SET = process.argv[4] || 'base';
const B = process.argv[5] === 'old' ? OLD : NEW;
const rnd = E.mulberry32(777001);
const pool = C.pool(2, SET);
let wins = 0, n = 0, sq = 0;
const t0 = Date.now();
for (let i = 0; i < K; i++) {
  const k = pool.slice().sort(() => rnd() - 0.5).slice(0, 10);
  const a = B.hardFor(B.findBest(k).ranked[0].strat);
  const o = OLD.hardFor(OLD.findBest(k).ranked[0].strat);
  for (let j = 0; j < G; j++) {
    const w = NEW.versus(k, a, o, 1, (40000 + i * 9973 + (j >> 1) * 7919) >>> 0, { first: 0 });
    // versus(n=1) puts a in seat 0; play the same seed again with seats swapped
    const w2 = 1 - NEW.versus(k, o, a, 1, (40000 + i * 9973 + (j >> 1) * 7919) >>> 0, { first: 0 });
    const s = j % 2 === 0 ? w : w2;
    wins += s; sq += s * s; n++;
  }
}
const p = wins / n, sd = Math.sqrt(Math.max(0, sq / n - p * p));
const half = 1.96 * sd / Math.sqrt(n);
console.log(SET + ' ' + (B === OLD ? 'old vs old' : 'new vs old') + ': ' + n + ' games over ' + K + ' kingdoms: ' +
  (100 * p).toFixed(1) + '% +/- ' + (100 * half).toFixed(1) + ' (' + ((Date.now() - t0) / 1000).toFixed(0) + 's)');
