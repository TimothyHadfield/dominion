// 3 and 4 players: one seat plays `me`, all others `them`. Every shuffle is played once with `me` in each seat, so an even share is
// 1/players. Hard plays whole, look-ahead included.
//   node tools/gardens/many.js --me new --them medium --np 3 --seed 4803 --from 0 --to 20 --shuffles 3 --out out/x.json
//   node tools/gardens/many.js --verdict <folder>      bar 10 of docs/gardens-hole.md, from the files of the step "many"
'use strict';
const fs = require('fs'), path = require('path'), { summary } = require('./stats.js');
const o = require('./args.js')(process.argv, { me: '', them: '', np: 3, seed: 1, from: 0, to: 1, shuffles: 3, out: '', verdict: '' });
const ATTACK = ['found5', 'found6', 'one'];
if (!o.verdict) {
  const T = require('./table.js'), rows = [];
  for (let i = o.from; i < o.to; i++) {
    const k = T.kingdom('both', o.seed, i), me = T.seat(o.me, k, 2, o.np), them = T.seat(o.them, k, 2, o.np); let sum = 0;
    for (let j = 0; j < o.shuffles; j++) for (let at = 0; at < o.np; at++) {
      const w = T.play(k, Array.from({ length: o.np }, (_, q) => (q === at ? me : them)), T.gameSeed(o.seed, i, j)).result.winners;
      if (w.indexOf(at) >= 0) sum += 1 / w.length;
    }
    rows.push({ i, pairs: o.shuffles * o.np, sum, k: k.join(), plan: me.bot.label });
  }
  const s = summary(rows); console.log(o.np + ' players, ' + o.me + ' among ' + o.them + ', kingdoms ' + o.from + ' to ' + (o.to - 1) + ': ' + (100 * s.share).toFixed(1) + '%');
  if (o.out) fs.writeFileSync(o.out, JSON.stringify({ me: o.me, them: o.them, np: o.np, seed: o.seed, shuffles: o.shuffles, rows }));
} else {
  const { MANY } = require('./job.js'), all = fs.readdirSync(o.verdict).filter(f => /^many-.*json$/.test(f)).map(f => JSON.parse(fs.readFileSync(path.join(o.verdict, f), 'utf8')));
  const get = (me, them, np, seed, n) => {
    const rows = [].concat(...all.filter(r => r.me === me && r.them === them && r.np === np).map(r => { if (r.seed !== seed || r.shuffles !== 3) throw new Error('wrong run'); return r.rows; })).sort((a, b) => a.i - b.i);
    if (rows.length !== n || rows.some((x, i) => x.i !== i)) throw new Error([me, them, np].join(' ') + ': ' + rows.length + ' kingdoms, not ' + n); return rows;
  };
  const show = s => (100 * s.share).toFixed(1) + ' [' + (100 * s.low).toFixed(1) + ', ' + (100 * s.high).toFixed(1) + ']';
  for (const np of [3, 4]) {
    const a = get('new', 'medium', np, MANY.seedMedium + np, MANY.medium), b = get('old', 'medium', np, MANY.seedMedium + np, MANY.medium);
    const d = summary(a.map((r, i) => { if (r.k !== b[i].k) throw new Error('not the same kingdoms'); return { i, pairs: r.pairs, sum: r.sum - b[i].sum }; }));
    console.log((d.low > -0.02 ? 'PASS ' : 'FAIL ') + '10, ' + np + ' players among Mediums: new ' + show(summary(a)) + ', old ' + show(summary(b)) + ', new minus old ' + show(d) + ' points; ' + a.length + ' kingdoms');
    for (const x of ATTACK) for (const h of ['old', 'new']) { const s = summary(get(x, h, np, MANY.seedAttack + np, MANY.attack)); console.log('     ' + x + ' among ' + h + ' Hards: ' + show(s) + ', even is ' + (100 / np).toFixed(1) + (s.low > 1 / np ? '  BEATS THEM' : '')); }
  }
}
