// The plan search that found the hole (tools/net/holes.js on branch neural-computer), against old or new Hard.
// Same method and sizes; it may also start from the two found plans and from them with another card in Workshop's place,
// so it is at least as strong. The best find is played again on NEW shuffles: only that number counts.
//   node tools/gardens/search.js --target new --group both --seed 4301 --from 0 --to 6
'use strict';
const T = require('./table.js'), E = require('./old/engine.js'), S = require('./old/sim.js'), PARTNERS = require('./partners.js');
const o = require('./args.js')(process.argv, { target: 'old', group: 'both', seed: 1, from: 0, to: 1, tries: 40, pairs: 10, confirm: 100, out: '' }), found = [];
const side = s => ({ bot: Object.assign({}, s, { smart: true, look: false }), B: T.SIDE.old.B });
const match = (k, a, b, n, seed) => { let s = 0, q = 0; for (let j = 0; j < n; j++) { const x = T.pair(k, a, b, (seed + j * 7919) >>> 0); s += x; q += x * x; } const w = s / n; return { w, half: 1.96 * Math.sqrt(Math.max(1e-9, q / n - w * w) / (n - 1)) }; };
let holes = 0, sum = 0;
for (let i = o.from; i < o.to; i++) {
  const k = T.kingdom(o.group, o.seed, i), target = T.seat(o.target, k), seed = (S.hashKingdom(k) ^ Math.imul(o.seed, 2654435761)) >>> 0, r = E.mulberry32(seed);
  const starts = T.ranked('old', k).concat(o.target === 'new' ? T.ranked('new', k) : [], PARTNERS.filter(p => p.needs.every(c => k.indexOf(c) >= 0)).map(p => p.bot));
  for (const f of ['found5', 'found6']) starts.push(T.attacker(f, T.FOUND[f]));
  if (k.indexOf('Workshop') < 0) for (const x of T.HELP) if (k.indexOf(x) >= 0) starts.push(T.attacker('found6:' + x, T.FOUND.found6.map(q => (q.card === 'Workshop' ? Object.assign({}, q, { card: x }) : q.card === 'Copper' ? { card: 'Copper' } : q))));
  let best = null, bw = -1;
  for (const s of starts) { const w = match(k, side(s), target, o.pairs, seed).w; if (w > bw) { bw = w; best = s; } }
  for (let t = 0; t < o.tries; t++) {
    const m = S.mutate(best, k, r); if (!m) continue;
    const sd = (seed + 1000003 * (t + 1)) >>> 0;
    if (match(k, side(m), target, o.pairs, sd).w > match(k, side(best), target, o.pairs, sd).w) best = m;
  }
  const c = match(k, side(best), target, o.confirm, (seed ^ 0x2545f491) >>> 0), hole = c.w > 0.55 && c.w - c.half > 0.5;
  if (hole) holes++; sum += c.w; found.push({ i, share: c.w, low: c.w - c.half, hole, k: k.join(), target: target.bot.label, buy: best.buy });
  console.log('#' + i + ' ' + (100 * c.w).toFixed(1) + '% +/- ' + (100 * c.half).toFixed(1) + (hole ? '  HOLE  ' : '  ') + k.join(', ') + '  | target: ' + target.bot.label + ' | ' + JSON.stringify(best.buy));
}
if (o.out) require('fs').writeFileSync(o.out, JSON.stringify({ search: 1, seed: o.seed, target: o.target, group: o.group, rows: found }));
console.log(holes + ' holes in ' + (o.to - o.from) + ' ' + o.group + ' kingdoms against ' + o.target + '; mean ' + (100 * sum / (o.to - o.from)).toFixed(1) + '%');
