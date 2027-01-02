// a against b on a group of kingdoms, every shuffle played twice with the seats swapped.
//   node tools/gardens/match.js --a found5 --b old --group both --seed 1101 --from 0 --to 40 --pairs 10 --out out/x.json
//   node tools/gardens/match.js --pool "out/x.json,out/y.json"     one interval over all their kingdoms
// Prints a's share with a 95% interval over KINGDOMS, and each side's time per decision.
'use strict';
const fs = require('fs'), path = require('path');
const T = require('./table.js'), { summary, show } = require('./stats.js');
const o = require('./args.js')(process.argv, { a: 'found5', b: 'old', group: 'both', seed: 1, from: 0, to: 4, pairs: 5, out: '', pool: '', each: 0 });
function report(r) {
  const diff = r.rows.filter(x => x.samePlan === 0), ms = s => (r.time[s][0] / 1e6 / r.time[s][1]).toFixed(3);
  console.log(r.a + ' vs ' + r.b + ' on ' + r.group + ' seed ' + r.seed + ': ' + show(summary(r.rows)) + '; ms per decision ' + r.a + ' ' + ms('a') + ', ' + r.b + ' ' + ms('b') +
    (r.rows[0].samePlan != null ? '; plan differs in ' + diff.length + (diff.length > 1 ? ': ' + show(summary(diff)) : '') : ''));
}
if (o.pool) {
  const rs = o.pool.split(',').map(f => JSON.parse(fs.readFileSync(f, 'utf8'))), r = rs[0];
  for (const q of rs.slice(1)) { for (const k of ['a', 'b', 'group', 'seed', 'pairs']) if (q[k] !== r[k]) throw new Error('different matches: ' + k); r.rows.push(...q.rows); for (const s of ['a', 'b']) for (const i of [0, 1]) r.time[s][i] += q.time[s][i]; }
  if (new Set(r.rows.map(x => x.i)).size !== r.rows.length) throw new Error('a kingdom counted twice');
  report(r);
} else {
  const r = { a: o.a, b: o.b, group: o.group, seed: o.seed, pairs: o.pairs, rows: [], time: { a: [0, 0], b: [0, 0] } }, ed = T.GROUPS[o.group].ed;
  for (let i = o.from; i < o.to; i++) {
    const k = T.kingdom(o.group, o.seed, i), a = T.seat(o.a, k, ed), b = T.seat(o.b, k, ed), row = { i, pairs: o.pairs, sum: 0, k: k.join(), plans: [a.bot.label, b.bot.label] };
    if (T.SIDE[o.a] && T.SIDE[o.b]) row.samePlan = JSON.stringify(a.bot.buy) === JSON.stringify(b.bot.buy) ? 1 : 0;
    for (let j = 0; j < o.pairs; j++) row.sum += T.pair(k, a, b, T.gameSeed(o.seed, i, j), ed);
    r.time.a[0] += a.ns; r.time.a[1] += a.asked; r.time.b[0] += b.ns; r.time.b[1] += b.asked;
    r.rows.push(row);
    r.searchMs = T.searchMs;
    if (o.each) console.log('#' + i + ' ' + (100 * row.sum / o.pairs).toFixed(0) + '%  ' + row.plans.join(' | ') + '  ' + row.k);
  }
  if (o.out) { fs.mkdirSync(path.dirname(path.resolve(o.out)), { recursive: true }); fs.writeFileSync(o.out, JSON.stringify(r)); }
  report(r);
}
