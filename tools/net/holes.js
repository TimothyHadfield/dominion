// Hole check: searches for a simple buy plan that beats a computer. Starts from Hard's finalists and the partners that
// fit the kingdom, changes one rule at a time (sim.js mutate) and keeps what scores better. The best find is then
// played again on NEW seeds: only that second number counts (the first is inflated by picking the winner).
// Run: node tools/net/holes.js --target hard|net:<weights>:<margin> --split val --seed 21 --from 0 --to 5 [--tries 60]
//   --group both = kingdoms with Gardens and Workshop, rest = kingdoms without both; --saved 1 also starts from saved.json; --out f.json
// A hole = more than 55% on the new seeds with the lower 95% bound above 50%.
'use strict';
const B = require('./frozen/bots.js');
const E = require('./frozen/engine.js');
const S = require('./frozen/sim.js');
const K = require('./kingdoms.js');
const A = require('./arena.js');
const PARTNERS = require('./partners.js');
const SAVED = require('./saved.js');
const { pair } = require('./seat-game.js');

const attacker = s => Object.assign({}, s, { smart: true, look: false });
function match(k, a, b, pairs, seed) {
  let s = 0, sq = 0;
  for (let j = 0; j < pairs; j++) { const x = pair(k, a, b, (seed + j * 7919) >>> 0); s += x; sq += x * x; }
  const w = s / pairs; return { w, half: 1.96 * Math.sqrt(Math.max(1e-9, sq / pairs - w * w) / (pairs - 1)) };
}
function hunt(k, target, o) {
  const seed = (S.hashKingdom(k) ^ Math.imul(o.seed, 2654435761)) >>> 0, r = E.mulberry32(seed);
  const start = K.hardPlans(k).concat(PARTNERS.filter(p => p.needs.every(c => k.indexOf(c) >= 0)).map(p => p.bot), o.saved ? SAVED.fitting(k) : [], o.six ? [S.bigMoney()] : []); // the other five of the six standard strategies are partners already
  let best = null, bw = -1;
  for (const s of start) { const w = match(k, attacker(s), target, o.pairs, seed).w; if (w > bw) { bw = w; best = s; } }
  for (let t = 0; t < o.tries; t++) {
    const m = S.mutate(best, k, r);
    if (!m) continue;
    const sd = (seed + 1000003 * (t + 1)) >>> 0; // both on the same fresh shuffles
    if (match(k, attacker(m), target, o.pairs, sd).w > match(k, attacker(best), target, o.pairs, sd).w) best = m;
  }
  const c = match(k, attacker(best), target, o.confirm, (seed ^ 0x2545f491) >>> 0);
  return { plan: best, share: c.w, half: c.half, hole: c.w > 0.55 && c.w - c.half > 0.5 };
}
module.exports = { hunt };
if (require.main === module) {
  const o = require('./args.js')(process.argv, { target: 'hard', split: 'val', seed: 21, from: 0, to: 2, tries: 60, pairs: 10, confirm: 100, look: 1, group: 'any', saved: 0, six: 0, out: '' });
  B.ROLL.on = !!o.look;
  const mk = A.maker(o.target); let holes = 0; const found = [];
  for (let i = o.from; i < o.to; i++) {
    const k = K.grouped(o.group, o.split, o.seed, i), h = hunt(k, mk.make(k), o);
    found.push({ i, group: o.group, share: h.share, half: h.half, hole: h.hole, k, buy: h.plan.buy });
    if (h.hole) holes++;
    console.log('#' + i + ' best attacker ' + (100 * h.share).toFixed(1) + '% +/- ' + (100 * h.half).toFixed(1) + (h.hole ? '  HOLE ' : '  ') + k.join(', ') + '  ' + JSON.stringify(h.plan.buy));
  }
  if (o.out) require('fs').writeFileSync(o.out, JSON.stringify({ target: o.target, split: o.split, seed: o.seed, found }));
  console.log(holes + ' holes in ' + (o.to - o.from) + ' kingdoms against ' + o.target);
}
