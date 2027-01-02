// One found plan again in its own kingdom, on fresh shuffles ("STEP 4" in docs/neural-computer-plan.md).
// node tools/net/replay.js --target live|hybrid:<weights>:<margin> --seed 1861 --from 0 --to 250 --out f.json   (from/to = pairs of games)
// node tools/net/replay.js read <folder>
'use strict';
const fs = require('fs'), path = require('path');
const BAR = 0.52, PAIRS = 1000;
// kingdom 9 of the harder plan search (run 53306945436, seed 1851, file hh-1-0.json)
const KINGDOM = ['Throne Room', 'Smithy', 'Artisan', 'Bureaucrat', 'Militia', 'Gardens', 'Harbinger', 'Chapel', 'Library', 'Vassal'];
// (ppr comes from the plan it grew out of; the file kept only the buy rules. With it the 200 games of the search give their 55.5% again)
const PLAN = { id: 'hh-9', label: 'hh-9', ppr: true, smart: true, look: false, buy: [{ card: 'Province', minMoney: 16 }, { card: 'Province', prov: 4 }, { card: 'Duchy', prov: 5 }, { card: 'Gardens', upTo: 3, minDeck: 22 }, { card: 'Gold' }, { card: 'Estate', prov: 2 },
  { card: 'Estate', prov: 4 }, { card: 'Vassal', upTo: 1, minDeck: 13 }, { card: 'Library' }, { card: 'Silver' }] };
function files(d) { return fs.readdirSync(d, { withFileTypes: true }).flatMap(e => (e.isDirectory() ? files(path.join(d, e.name)) : /^rp-.*\.json$/.test(e.name) ? [path.join(d, e.name)] : [])); }

if (process.argv[2] === 'read') {
  const by = {};
  for (const f of files(process.argv[3])) { const r = JSON.parse(fs.readFileSync(f, 'utf8')); (by[r.target] = by[r.target] || []).push(...r.rows); }
  for (const t of Object.keys(by).sort()) {
    const rows = by[t], n = rows.length;
    if (n !== PAIRS || new Set(rows.map(r => r[0])).size !== PAIRS) throw new Error(t + ': ' + n + ' pairs, not ' + PAIRS);
    const w = rows.reduce((s, r) => s + r[1], 0) / n, half = 1.96 * Math.sqrt(rows.reduce((s, r) => s + (r[1] - w) ** 2, 0) / (n - 1) / n), p = x => (100 * x).toFixed(1);
    console.log((t === 'live' ? 'explanation only, against live Hard: ' : w - half > BAR ? 'A REAL HOLE: ' : 'NO HOLE by the bar: ') + p(w) + '% [' + p(w - half) + ', ' + p(w + half) + '], ' + 2 * n + ' games, ' + t);
  }
} else {
  const o = require('./args.js')(process.argv, { target: 'live', seed: 1, from: 0, to: 2, out: '' });
  const A = require('./arena.js'), B = require('./frozen/bots.js'), { pair } = require('./seat-game.js');
  B.ROLL.on = true;
  const bot = A.maker(o.target).make(KINGDOM), rows = [], count = { games: 0, checked: 0, ends: { provinces: 0, piles: 0, rounds: 0 } };
  for (let j = o.from; j < o.to; j++) rows.push([j, pair(KINGDOM, PLAN, bot, (Math.imul(o.seed + 5, 2654435761) ^ Math.imul(j + 1, 1597334677)) >>> 0, count)]);
  if (o.out) fs.writeFileSync(o.out, JSON.stringify({ target: o.target, seed: o.seed, rows }));
  console.log(o.target + ': ' + count.games + ' games, ' + count.checked + ' answers checked, ends ' + JSON.stringify(count.ends));   // no score here: it is read once, with "read"
}
