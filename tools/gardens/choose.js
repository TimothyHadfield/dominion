// The last step of choosing: recipes of field.json against every other plan in it, development seeds, no look-ahead. Prints the 6 that
// do best against each.  node tools/gardens/choose.js "M..last,M..last" [kingdoms] [pairs] [seed]
'use strict';
const T = require('./table.js'), F = require('./field.json'), B = T.SIDE.old.B; B.ROLL.on = false;
const ids = process.argv[2] === 'all' ? Object.keys(F).filter(k => /last$/.test(k)) : process.argv[2].split(','), n = Number(process.argv[3]) || 8, pairs = Number(process.argv[4]) || 15, seed = Number(process.argv[5]) || 7601;
const ks = Array.from({ length: n }, (_, i) => T.kingdom('both', seed, i)), bot = buy => ({ bot: { id: 'x', label: 'x', ppr: true, smart: true, buy }, B });
for (const id of ids) {
  if (!F[id]) throw new Error('unknown ' + id);
  const r = Object.keys(F).filter(k => k !== id).map(k => { let s = 0; ks.forEach((kd, i) => { for (let j = 0; j < pairs; j++) s += T.pair(kd, bot(F[k]), bot(F[id]), T.gameSeed(7990, i, j)); }); return [k, s / (n * pairs)]; }).sort((a, b) => b[1] - a[1]);
  console.log(id + ': beaten by ' + r.filter(x => x[1] > 0.5).length + ' of ' + r.length + '; worst ' + r.slice(0, 6).map(x => x[0] + ' ' + (100 * x[1]).toFixed(1)).join(', '));
}
