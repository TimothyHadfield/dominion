// Step 2: why does Hard's plan search miss the found plan? Development seeds only.
//   node tools/gardens/why.js [kingdoms] [seed] [group]
'use strict';
const T = require('./table.js'), { summary, show } = require('./stats.js'), S = T.SIDE.old.S, B = T.SIDE.old.B;
const n = Number(process.argv[2]) || 20, seed = Number(process.argv[3]) || 7101, group = process.argv[4] || 'both', ed = T.GROUPS[group].ed || 2;
B.ROLL.on = false; // plans against plans: fast, and it is how the search itself plays
const W = group === 'ironworks' ? 'Ironworks' : group === 'woodcutter' ? 'Woodcutter' : 'Workshop';
const rush = S.gardens(W).buy, G = { card: 'Gardens' }, tail = [{ card: 'Silver', upTo: 2 }, { card: 'Copper', upTo: 4 }];
const w = n => ({ card: W, upTo: n });
const mid = [{ card: 'Duchy', pileLE: ['Gardens', 0] }, w(10), { card: 'Estate', pileLE: ['Gardens', 2] }];
const V = {
  'rush (Hard now)': rush,
  'rush, only the order changed': [rush[0], G, w(8)].concat(rush.slice(3)),
  'rush, only the last two rules changed': rush.slice(0, 6).concat(tail),
  found6: T.FOUND.found6.map(r => (r.card === 'Workshop' ? w(r.upTo) : r)), found5: T.FOUND.found5.map(r => (r.card === 'Workshop' ? w(r.upTo) : r)),
};
for (const m of [1, 2, 3, 4, 5]) V[m + ' ' + W + 's before Gardens'] = [rush[0], w(m), G, w(8)].concat(mid, rush.slice(6));
const bot = (id, buy) => ({ bot: { id, label: id, ppr: true, smart: true, buy }, B });
const ks = Array.from({ length: n }, (_, i) => T.kingdom(group, seed, i));
const run = (a, bOf, pairs, sd) => show(summary(ks.map((k, i) => { let s = 0; const b = bOf(k); for (let j = 0; j < pairs; j++) s += T.pair(k, a, b, T.gameSeed(sd, i, j), ed); return { i, pairs, sum: s }; })));
console.log(n + ' ' + group + ' kingdoms, seed ' + seed + ', no look-ahead');
for (const id in V) {
  const a = bot(id, V[id]);
  console.log(id.padEnd(40) + ' vs Big Money ' + run(a, () => ({ bot: Object.assign(S.bigMoney(), { smart: true }), B }), 30, 7777).slice(0, 27) + ' | vs the rush ' + run(a, () => bot('rush', rush), 30, 7778).slice(0, 27));
}
// what the search itself does: rank by the Big Money number, then the top 4 play each other
const at = {}; let first = 0, over = 0;
for (const k of ks) {
  const r = S.findBest(k, { edition: ed }), top = r.ranked[0].strat.label; at[top] = (at[top] || 0) + 1;
  const f = Object.assign(bot('x', V.found6).bot, { smart: false }), other = r.ranked.map(x => x.strat);
  if (/Gardens/.test(top)) first++;
  if (other.every(s => S.versus(k, f, s, 120, 5, { edition: ed }) > 0.5)) over++;
}
console.log('Hard picks: ' + JSON.stringify(at));
console.log('found6 would beat every finalist in the search\'s own matches in ' + over + ' of ' + n + ' kingdoms; it is not on the candidate list: ' + !S.candidates(ks[0], 2).some(c => JSON.stringify(c.buy) === JSON.stringify(V.found6)));
