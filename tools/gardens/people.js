// Bar 11 of docs/gardens-hole.md: money players among 2 or 3 old or new Hards.  node tools/gardens/people.js <folder with people-*.json>
'use strict';
const fs = require('fs'), path = require('path'), { summary } = require('./stats.js'), dir = process.argv[2];
const show = s => (100 * s.share).toFixed(1) + ' [' + (100 * s.low).toFixed(1) + ', ' + (100 * s.high).toFixed(1) + ']';
let failed = 0;
for (const np of [3, 4]) for (const me of ['money', 'medium', 'other', 'one']) {
  const [o, n] = ['old', 'new'].map(h => { const r = JSON.parse(fs.readFileSync(path.join(dir, 'people-' + me + '-' + h + '-' + np + '.json'), 'utf8')); if (r.me !== me || r.them !== h || r.np !== np || r.seed !== 7830 + np || r.rows.length !== 40) throw new Error('wrong file'); return summary(r.rows); });
  const bar = me !== 'one', ok = n.low <= 1 / np; if (bar && !ok) failed++;
  console.log((bar ? (ok ? 'PASS ' : 'FAIL ') : '     ') + np + ' players, ' + me + ' among new Hards ' + show(n) + ', among old ' + show(o) + ', even ' + (100 / np).toFixed(1));
}
console.log(failed ? failed + ' FAILED' : 'bar 11 passed');
