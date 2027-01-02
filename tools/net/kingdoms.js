// Kingdoms for the network work (docs/neural-computer-plan.md): base game, 2nd edition, 10 of 26 kingdom cards.
// Every kingdom belongs to exactly one split, decided by a hash of its cards, so no kingdom can be used for
// training and for the final match:  hash % 10 = 0 -> final (held out, one read), 1 -> val (choosing settings),
// 2..9 -> train.  The cards themselves are seen in training; only the mixes are new.
'use strict';
const C = require('./frozen/cards.js');
const E = require('./frozen/engine.js');
const S = require('./frozen/sim.js');

const POOL = C.pool(2, 'base');
function splitOf(kingdom) {
  const h = S.hashKingdom(kingdom) % 10;
  return h === 0 ? 'final' : h === 1 ? 'val' : 'train';
}
function draw10(r, must) {
  const k = (must || []).slice(), rest = POOL.filter(c => k.indexOf(c) < 0);
  while (k.length < 10) k.push(rest.splice(Math.floor(r() * rest.length), 1)[0]);
  return k;
}
// The i-th kingdom of a split for a seed: always the same one, whatever slice of the list a job plays.
function kingdom(split, seed, i, must) {
  const r = E.mulberry32((Math.imul(seed >>> 0, 2654435761) ^ Math.imul(i + 1, 1597334677)) >>> 0);
  for (let g = 0; g < 10000; g++) {
    const k = draw10(r, must);
    if (split === 'any' || splitOf(k) === split) return k;
  }
  throw new Error('no kingdom for split ' + split);
}
// group: both = with Gardens and Workshop, rest = not both of them, any = every kingdom
function grouped(group, split, seed, i, must) {
  if (group === 'any') return kingdom(split, seed, i);
  if (group === 'both') return kingdom(split, seed, i, ['Gardens', 'Workshop']);
  if (group !== 'rest') throw new Error('unknown group ' + group);
  for (let j = 0; j < 100; j++) { const k = kingdom(split, seed + 100000 * j, i, must); if (!(k.includes('Gardens') && k.includes('Workshop'))) return k; }
  throw new Error('no kingdom');
}
// Frozen Hard's plans for a kingdom, best first (the same search the site runs). Kept in memory per process.
const plans = new Map();
function hardPlans(k) {
  const key = k.slice().sort().join(',');
  if (!plans.has(key)) {
    if (plans.size > 400) plans.clear();
    plans.set(key, S.findBest(k).ranked.map(x => x.strat));
  }
  return plans.get(key);
}
module.exports = { POOL, splitOf, kingdom, grouped, hardPlans };
