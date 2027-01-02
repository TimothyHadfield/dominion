// Verdicts of "THE HYBRID" in docs/neural-computer-plan.md.  node tools/net/hybrid-verdict.js six <folder> | final <folder>
'use strict';
const fs = require('fs'), path = require('path'), { merge } = require('./merge.js'), { summary, show } = require('./stats.js'), { HYBRID } = require('./job.js'), { SIX } = require('./arena.js');
// The six strategies, paired by kingdom (same kingdoms, same shuffles): hybrid minus Hard, averaged over the six with equal weight.
function six(runs, H) {
  const all = merge(runs, H.kingdoms), out = []; let mean = 0, varSum = 0, hard = 0, hybrid = 0;
  for (const id of SIX) {
    const get = b => { const m = all.filter(x => x.key.startsWith(id + ' vs ' + b) && x.key.includes(' seed ' + H.seed + ' pairs ' + H.pairs + ' look 1')); if (m.length !== 1) throw new Error(id + ' vs ' + b + ': ' + m.length + ' results'); return m[0].rows.slice().sort((p, q) => p.i - q.i); };
    const a = get('live'), b = get('hybrid'), d = summary(b.map((r, i) => { if (r.k !== a[i].k || r.i !== a[i].i) throw new Error('not the same kingdoms'); if (r.k.includes('Gardens') && r.k.includes('Workshop')) throw new Error('a Gardens + Workshop kingdom'); return { i: r.i, pairs: r.pairs, sum: r.sum - a[i].sum }; }));
    const sa = summary(a), sb = summary(b); out.push({ id, hard: sa, hybrid: sb, d });
    mean += d.share / SIX.length; varSum += (d.half / 1.96 / SIX.length) ** 2; hard += sa.share / SIX.length; hybrid += sb.share / SIX.length;
  }
  const half = 1.96 * Math.sqrt(varSum); return { rows: out, hard, hybrid, mean, low: mean - half, high: mean + half, pass: mean + half < 0 };
}
module.exports = { six };
if (require.main === module) {
  const [, , what, dir] = process.argv, files = fs.readdirSync(dir, { recursive: true }).map(String).filter(f => f.endsWith('.json') && path.basename(f).startsWith(what === 'six' ? 'six-' : 'hf-'));
  const runs = [].concat(...files.map(f => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')))), p = x => (100 * x).toFixed(1);
  if (what === 'six') {
    const v = six(runs, HYBRID.six);
    for (const r of v.rows) console.log(r.id + ': against Hard ' + show(r.hard) + '; against the hybrid ' + show(r.hybrid) + '; difference ' + p(r.d.share) + ' [' + p(r.d.low) + ', ' + p(r.d.high) + ']');
    console.log((v.pass ? 'PASS' : 'FAIL') + ' average of the six: ' + p(v.hard) + '% against Hard, ' + p(v.hybrid) + '% against the hybrid, difference ' + p(v.mean) + ' [' + p(v.low) + ', ' + p(v.high) + '] points (needs the whole interval below 0)');
  } else { const m = merge(runs, HYBRID.final.jobs * 4 * HYBRID.final.kingdoms); if (m.length !== 1) throw new Error('one match expected'); console.log((m[0].passes ? 'PASS ' : 'FAIL ') + m[0].key + ': ' + show(m[0].s) + '; ' + m[0].checked + ' answers checked, 0 illegal'); }
}
