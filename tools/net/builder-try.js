// The builder against Hard and the Expert ("THE ENGINE RIVAL" in docs/neural-computer-plan.md).
// node tools/net/builder-try.js --split train --seed 1 --group trim|no --from 0 --to 4 --pairs 4 --think 64 [--free 1] --out f.json
'use strict';
const X = require('./builder.js'), A = require('./arena.js'), P = require('./player.js'), K = require('./kingdoms.js'), B = require('./frozen/bots.js'), { SeatGame } = require('./seat-game.js');
const o = require('./args.js')(process.argv, { split: 'train', seed: 1, group: 'trim', from: 0, to: 1, pairs: 4, think: 64, free: 0, habit: 0, out: '' }); B.ROLL.on = true;
const hy = A.maker('hybrid:tools/net/nets/round1.json:0.02'), lv = A.maker('live'), rows = []; let t = Date.now(); const lap = () => { const s = Math.round((Date.now() - t) / 1000); t = Date.now(); return s; };
const show = l => l.map(r => r.card + Object.keys(r).filter(x => x !== 'card').map(x => ' ' + x + r[x]).join('')).join(' > ');
// whole games, seats swapped on the same shuffles; what each side did is kept, to explain the result
function match(k, me, it, pairs, seed) {
  const R = { pairs: [], me: {}, it: {}, turns: 0, acts: 0, late: 0, twoProv: 0, itTwo: 0, ends: {}, checked: 0 };
  for (let j = 0; j < pairs; j++) {
    let s = 0;
    for (const seat of [0, 1]) {
      const g = new SeatGame({ seed: (seed + j * 7919) >>> 0, kingdom: k, edition: 2, quiet: true, maxRounds: 80, first: 0, players: [0, 1].map(i => ({ name: 'P' + i, bot: i === seat ? me : it })) }), w = g.result.winners;
      s += w.includes(seat) ? 1 / w.length : 0; R.checked += g.checked; R.ends[g.result.reason] = (R.ends[g.result.reason] || 0) + 1;
      for (const x of g.turns) { const mine = x.seat === seat, d = mine ? R.me : R.it; for (const c of x.bought) d[c] = (d[c] || 0) + 1; const two = x.bought.filter(c => c === 'Province').length > 1; if (mine) { R.turns++; if (x.round >= 8) { R.late++; R.acts += x.played.length; } if (two) R.twoProv++; } else if (two) R.itTwo++; }
    }
    R.pairs.push(s / 2);
  }
  R.share = R.pairs.reduce((a, b) => a + b, 0) / pairs; R.acts = R.late ? +(R.acts / R.late).toFixed(2) : 0; return R;
}
const ks = X.kingdoms(o.split, o.seed, o.group, o.to);
for (let i = o.from; i < o.to; i++) {
  const k = ks[i], ex = hy.make(k), hard = lv.make(k), rivals = [P.plain(hard), P.plain(hard), P.quick(ex)], e = X.engineFor(k, rivals, 5 + i, { starts: K.hardPlans(k).map(s => s.buy) }), row = { i, group: o.group, k, list: e.list, fast: e.w, fastActs: e.acts, sec: [lap()] };
  if (o.free) { const f = X.engineFor(k, rivals, 5 + i, { min: 0, starts: K.hardPlans(k).map(s => s.buy) }); row.free = { w: f.w, acts: f.acts, list: f.list }; row.sec.push(lap()); }
  const seed = (Math.imul(o.seed + 5, 2654435761) ^ Math.imul(i + 1 + (o.group === 'trim' ? 0 : 5000), 1597334677)) >>> 0;
  if (o.habit) { row.habit = match(k, X.bot(e.list, P.plain(hard), 0), o.split === 'train' ? hard : ex, o.habit, seed); row.sec.push(lap()); }
  row.hard = match(k, X.bot(e.list, P.plain(hard), o.think), hard, o.pairs, seed); row.sec.push(lap());
  row.expert = match(k, X.bot(e.list, P.plain(hard), o.think), ex, o.pairs, seed); row.sec.push(lap());
  rows.push(row); if (o.out) require('fs').writeFileSync(o.out, JSON.stringify(rows));
  if (o.split === 'train') console.log(o.group, i, 'fast', (100 * e.w).toFixed(0), 'acts', e.acts.toFixed(1), row.free ? '| free ' + (100 * row.free.w).toFixed(0) + ' acts ' + row.free.acts.toFixed(1) : '', row.habit ? '| habit v Hard ' + (100 * row.habit.share).toFixed(0) : '', '| v Hard', (100 * row.hard.share).toFixed(0), 'acts', row.hard.acts, '| v Expert', (100 * row.expert.share).toFixed(0), '| s', row.sec.join('/'), '|', k.join(', '), '\n   ', show(e.list), row.free ? '\n    free: ' + show(row.free.list) : '');
  else console.log('kingdom', i, 'done', row.sec.join('/'));   // counted games: read once, with builder-read.js
}
