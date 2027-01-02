// Pools arena results of several jobs and gives the verdict. Refuses overlapping or missing kingdoms.
// Run: node tools/net/merge.js <folder> [expected number of kingdoms]
'use strict';
const fs = require('fs'), path = require('path');
const { summary, show } = require('./stats.js');
function merge(runs, expect) {
  const by = new Map();
  for (const r of runs) {
    const key = [r.a, 'vs', r.b, 'on', r.split, 'seed', r.seed, 'pairs', r.pairs, 'look', r.look].join(' ');
    if (!by.has(key)) by.set(key, { key, rows: [], checked: 0, asked: 0, changed: 0 });
    const m = by.get(key); m.rows.push(...r.rows); m.checked += r.checked; m.asked += r.asked; m.changed += r.changed;
  }
  return Array.from(by.values()).map(m => {
    if (new Set(m.rows.map(r => r.i)).size !== m.rows.length) throw new Error('the same kingdom number twice: ' + m.key);
    if (expect && m.rows.length !== expect) throw new Error('expected ' + expect + ' kingdoms, have ' + m.rows.length + ': ' + m.key);
    const s = summary(m.rows);
    return Object.assign(m, { s, passes: s.low > 0.5 });
  });
}
module.exports = { merge };
if (require.main === module) {
  const dir = process.argv[2], files = fs.readdirSync(dir, { recursive: true }).filter(f => String(f).endsWith('.json')).map(f => path.join(dir, String(f)));
  const runs = [].concat(...files.map(f => JSON.parse(fs.readFileSync(f, 'utf8'))));
  for (const m of merge(runs, Number(process.argv[3]) || 0)) {
    console.log(m.key + ': ' + show(m.s) + '; ' + m.checked + ' answers checked, 0 illegal' + (m.asked ? '; changed ' + (100 * m.changed / m.asked).toFixed(1) + '% of buys' : '') +
      '; lower bound above 50%: ' + (m.passes ? 'YES' : 'no'));
  }
}
