// Every recipe of manyfield.json (a part of them) at a table full of its copies, against every known person and counter-plan. Development
// seeds, no look-ahead. Share / even share; the best five people against each recipe.  node tools/gardens/manychoose.js --np 3 --part 0 --of 2
'use strict';
const T = require('./table.js'), F = require('./manyfield.json'), S = T.SIDE.old.S, B = T.SIDE.old.B; B.ROLL.on = false;
const o = require('./args.js')(process.argv, { np: 3, part: 0, of: 1, kingdoms: 16, shuffles: 3, seed: 7921, only: '' });
const bot = buy => ({ bot: { id: 'x', label: 'x', ppr: true, smart: true, buy }, B }), ks = Array.from({ length: o.kingdoms }, (_, i) => T.kingdom('both', o.seed, i));
const P = { money: () => T.seat('money'), medium: k => T.seat('medium', k), other: k => T.seat('other', k), one: () => T.seat('one'), found5: () => T.seat('found5'), found6: () => T.seat('found6'), rush: () => bot(S.gardens('Workshop').buy) };
for (const src of [F.counters, F.recipes]) for (const id in src) P[id] = () => bot(src[id]);
Object.keys(F.recipes).filter(id => !o.only || o.only.split(',').includes(id)).filter((_, i) => i % o.of === o.part).forEach(id => {
  const hard = bot(F.recipes[id]), rows = Object.keys(P).filter(p => p !== id).map(p => {
    let s = 0, n = 0; ks.forEach((k, i) => { const me = P[p](k); for (let j = 0; j < o.shuffles; j++) for (let at = 0; at < o.np; at++) { const w = T.play(k, Array.from({ length: o.np }, (_, q) => (q === at ? me : hard)), T.gameSeed(o.seed, i, j)).result.winners; n++; if (w.indexOf(at) >= 0) s += 1 / w.length; } });
    return [p, s / n * o.np];
  }).sort((a, b) => b[1] - a[1]), money = Math.max(...rows.filter(x => /^(money|medium|other)$/.test(x[0])).map(x => x[1]));
  console.log(o.np + 'p ' + id.padEnd(10) + ' worst ' + rows[0][1].toFixed(2) + '  money players ' + money.toFixed(2) + '  | ' + rows.slice(0, 5).map(x => x[0] + ' ' + x[1].toFixed(2)).join(', '));
});
