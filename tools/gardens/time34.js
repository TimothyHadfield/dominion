// Bar C of docs/gardens-34.md: time per decision, one new and one old Hard at the same table, the other seats Medium.
//   node tools/gardens/time34.js --np 3 --seed 6823 --kingdoms 20 --out out/time-3.json
'use strict';
const fs = require('fs'), T = require('./table.js');
const o = require('./args.js')(process.argv, { np: 3, seed: 1, kingdoms: 20, out: '' });
const sum = { new: [0, 0], old: [0, 0] };
for (let i = 0; i < o.kingdoms; i++) {
  const k = T.kingdom('both', o.seed, i), a = T.seat('new', k, 2, o.np), b = T.seat('old', k, 2, o.np), med = T.seat('medium', k);
  // both orders, so neither always warms the machine up for the other
  for (const first of [a, b]) T.play(k, [first, first === a ? b : a].concat(Array(o.np - 2).fill(med)), T.gameSeed(o.seed, i, 0));
  for (const [h, s] of [['new', a], ['old', b]]) { sum[h][0] += s.ns / 1e6; sum[h][1] += s.asked; }
}
const ms = h => sum[h][0] / sum[h][1], ratio = ms('new') / ms('old');
console.log(o.np + ' players: new ' + ms('new').toFixed(3) + ' ms a decision, old ' + ms('old').toFixed(3) + ', ratio ' + ratio.toFixed(2));
if (o.out) fs.writeFileSync(o.out, JSON.stringify({ np: o.np, seed: o.seed, kingdoms: o.kingdoms, sum, ratio }));
