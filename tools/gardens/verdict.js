// Pools the counted bars' files and says pass or fail for each bar of docs/gardens-hole.md.  node tools/gardens/verdict.js <folder>
'use strict';
const fs = require('fs'), path = require('path'), { summary, show } = require('./stats.js'), { MATCHES, SEARCH } = require('./job.js');
const dir = process.argv[2], files = fs.readdirSync(dir), load = re => files.filter(f => re.test(f)).map(f => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')));
function pool(name) {
  const [, a, b, group, seed, n] = MATCHES.find(m => m[0] === name), rs = load(new RegExp('^' + name + '-\\d+\\.json$')), rows = [].concat(...rs.map(r => r.rows)).sort((x, y) => x.i - y.i);
  for (const r of rs) if (r.a !== a || r.b !== b || r.group !== group || r.seed !== seed || r.pairs !== 10) throw new Error('wrong match in ' + name);
  if (rows.length !== n || rows.some((x, i) => x.i !== i)) throw new Error(name + ': ' + rows.length + ' kingdoms, not 0 to ' + (n - 1));
  const sum2 = (f, s) => rs.reduce((t, r) => [t[0] + f(r)[s][0], t[1] + f(r)[s][1]], [0, 0]);
  return { rows, s: summary(rows), ms: s => { const t = sum2(r => r.time, s); return t[0] / 1e6 / t[1]; }, search: s => { const t = sum2(r => r.searchMs, s); return t[0] / t[1]; } };
}
let failed = 0;
const say = (bar, ok, text) => { if (!ok) failed++; console.log((ok ? 'PASS ' : 'FAIL ') + bar + ': ' + text + '\n'); };
for (const f of ['found5', 'found6']) { const p = pool(f); say('1 ' + f + ' against new Hard', p.s.share <= 0.52 && p.s.high < 0.55, show(p.s)); }
{ const p = pool('one'); say('9 "1 Workshop, then Gardens" against new Hard', p.s.share <= 0.52 && p.s.high < 0.55, show(p.s)); }
console.log('     no bar: the strongest known counter-plan against new Hard ' + show(pool('counter').s) + '\n');
{
  const rows = [].concat(...load(/^search-\d+\.json$/).map(r => { if (r.seed !== SEARCH.seed || r.target !== 'new' || r.group !== SEARCH.group) throw new Error('wrong search'); return r.rows; })).sort((a, b) => a.i - b.i);
  if (rows.length !== SEARCH.kingdoms || rows.some((x, i) => x.i !== i)) throw new Error('searches missing');
  say('2 plan search against new Hard', !rows.some(r => r.hole), rows.map(r => (100 * r.share).toFixed(1) + (r.hole ? ' HOLE' : r.share > 0.55 ? ' (above 55, not sure)' : '')).join(', ') + '; mean ' + (100 * rows.reduce((t, r) => t + r.share, 0) / rows.length).toFixed(1));
  for (const r of rows) if (r.share > 0.55) console.log('   #' + r.i + ' ' + r.k + ' | ' + r.target + ' | ' + JSON.stringify(r.buy) + '\n');
}
const nb = pool('newold'); say('3 new against old, both cards', nb.s.low > 0.5, show(nb.s));
function other(bar, name, floor) {
  const p = pool(name), diff = p.rows.filter(r => !r.samePlan);
  say(bar, !diff.length || p.s.low > floor, diff.length ? 'plan differs in ' + diff.length + ' of ' + p.rows.length + ' kingdoms; ' + show(p.s) : 'the same plan in all ' + p.rows.length + ' kingdoms; ' + show(p.s));
}
other('4 new against old, kingdoms without both cards', 'elsewhere', 0.49);
say('5 time per decision', nb.ms('a') <= 1.1 * nb.ms('b'), 'new ' + nb.ms('a').toFixed(3) + ' ms, old ' + nb.ms('b').toFixed(3) + ' ms, ratio ' + (nb.ms('a') / nb.ms('b')).toFixed(3) + '; plan search new ' + nb.search('new').toFixed(0) + ' ms, old ' + nb.search('old').toFixed(0) + ' ms');
for (const m of ['medium', 'money']) {
  const a = pool('new-' + m), b = pool('old-' + m), d = summary(a.rows.map((r, i) => { if (r.k !== b.rows[i].k) throw new Error('not the same kingdoms'); return { i, pairs: 10, sum: r.sum - b.rows[i].sum }; }));
  say('7 against ' + m + ', new minus old', d.low > -0.01, 'new ' + show(a.s) + ', old ' + show(b.s) + ', difference ' + (100 * d.share).toFixed(1) + ' +/- ' + (100 * d.half).toFixed(1) + ' points');
}
other('8 new against old, Gardens + Ironworks', 'ironworks', 0.49); other('8 new against old, Gardens + Woodcutter', 'woodcutter', 0.49);
console.log(failed ? failed + ' bar(s) FAILED' : 'every bar here passed (bar 6, Easy and Medium unchanged, is tests/gardens.test.js)');
