// Bars A and C of docs/gardens-34.md, from the files of the step {"step": "bars34", "version": 1}.  node tools/gardens/verdict34.js <folder> [version]
'use strict';
const fs = require('fs'), path = require('path'), { summary } = require('./stats.js'), { M34 } = require('./job.js');
const dir = process.argv[2], v = Number(process.argv[3] || JSON.parse(fs.readFileSync('.github/gardens-run.json', 'utf8')).version), files = fs.readdirSync(dir, { recursive: true }).map(String).filter(f => /\.json$/.test(f));
const read = re => files.filter(f => re.test(path.basename(f))).map(f => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')));
const all = read(/^p34-/), show = s => (100 * s.share).toFixed(1) + ' [' + (100 * s.low).toFixed(1) + ', ' + (100 * s.high).toFixed(1) + ']'; let failed = 0;
for (const np of [3, 4]) {
  for (const me of M34.people.concat(M34.reported)) {
    const get = them => {
      const rows = [].concat(...all.filter(r => r.me === me && r.them === them && r.np === np).map(r => { if (r.seed !== M34.seed[v] + np || r.shuffles !== 3) throw new Error('wrong run'); return r.rows; })).sort((a, b) => a.i - b.i);
      if (rows.length !== M34.kingdoms || rows.some((x, i) => x.i !== i)) throw new Error([me, them, np].join(' ') + ': ' + rows.length + ' kingdoms'); return summary(rows);
    };
    const n = get('new'), o = get('old'), bar = M34.people.includes(me), ok = n.low <= 1 / np; if (bar && !ok) failed++;
    console.log((bar ? (ok ? 'PASS A ' : 'FAIL A ') : '       ') + np + ' players, ' + me + ' among new Hards ' + show(n) + ', among today\'s ' + show(o) + ', even ' + (100 / np).toFixed(1));
  }
  const t = read(new RegExp('^time-' + np + '\\.json$')); if (t.length !== 1 || t[0].seed !== M34.time[v] + np || t[0].kingdoms !== 20) throw new Error('time file');
  const ok = t[0].ratio <= 1.10; if (!ok) failed++; console.log((ok ? 'PASS C ' : 'FAIL C ') + np + ' players, time per decision ' + t[0].ratio.toFixed(2) + ' times today\'s');
}
console.log(failed ? failed + ' FAILED' : 'bars A and C passed');
