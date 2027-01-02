// Choosing the fix, on development seeds only: each candidate rush against everything it may meet.
//   node tools/gardens/try.js [kingdoms] [seed] [group] [pairs] [name filter]
'use strict';
const T = require('./table.js'), { summary } = require('./stats.js'), S = T.SIDE.old.S, B = T.SIDE.old.B;
const n = Number(process.argv[2]) || 16, seed = Number(process.argv[3]) || 7201, group = process.argv[4] || 'both', pairs = Number(process.argv[5]) || 20, filt = new RegExp(process.argv[6] || '');
const ed = T.GROUPS[group].ed || 2, W = group === 'ironworks' ? 'Ironworks' : group === 'woodcutter' ? 'Woodcutter' : 'Workshop';
B.ROLL.on = false;
const P = { card: 'Province' }, G = { card: 'Gardens' }, w = u => ({ card: W, upTo: u }), at = x => ({ card: 'Gardens', pileLE: ['Gardens', x] });
const end = [{ card: 'Duchy', pileLE: ['Gardens', 0] }, w(10), { card: 'Estate', pileLE: ['Gardens', 2] }, { card: 'Silver', upTo: 1 }, { card: 'Copper' }];
const C = { rush: S.gardens(W).buy, '1 first': [P, w(1), G, w(8)].concat(end) };
// answer: as soon as one (or two) Gardens are gone, Gardens come before more gainers
for (const x of [7, 6]) for (const k of [1, 2, 3, 8]) C['answer' + x + ' after ' + k] = (k < 8 ? [P, w(k), at(x), w(8), G] : [P, at(x), w(8), G]).concat(end);
for (const u of [5, 6]) C['answer7 after 1, ' + u + ' gainers'] = [P, w(1), at(7), w(u), G, w(8)].concat(end);
// race: also once the gainer pile is low. Against money that means "I have 10 - x"; against another rush it comes twice as early
const low = x => ({ card: 'Gardens', pileLE: [W, x] });
for (const x of [3, 4, 5, 6]) for (const k of [1, 2]) C['race' + x + ' after ' + k] = [P, w(k), at(7), low(x), w(8), G].concat(end);
for (const x of [4, 5]) C['race' + x + ', silver tail'] = [P, w(1), at(7), low(x), w(8), G].concat(end.slice(0, 3), [{ card: 'Silver', upTo: 3 }, { card: 'Copper' }]);
for (const x of [4, 5]) C['race' + x + ', estate 4'] = [P, w(1), at(7), low(x), w(8), G, end[0], w(10), { card: 'Estate', pileLE: ['Gardens', 4] }].concat(end.slice(3));
for (const x of [4, 5]) C['race' + x + ', no w10'] = [P, w(1), at(7), low(x), w(8), G, end[0], end[2], w(10)].concat(end.slice(3));
const est = (x, u) => [end[0], w(u || 10), { card: 'Estate', pileLE: ['Gardens', x] }].concat(end.slice(3));
for (const x of [3, 4, 5]) for (const e of [3, 5, 6, 8]) C['r' + x + ' e' + e] = [P, w(1), at(7), low(x), w(8), G].concat(est(e));
for (const e of [4, 6]) C['1 first e' + e] = [P, w(1), G, w(8)].concat(est(e));
const E0 = { card: 'Estate' }, D0 = end[0], full = (k, x, u, tail) => [P].concat(k ? [w(k)] : [], [at(7)], x ? [low(x)] : [], [w(u), G], tail);
const T0 = [D0, w(10), E0, { card: 'Copper' }]; // Silver can never be reached: an Estate is cheaper
for (const x of [2, 3, 4]) C['z' + x] = full(1, x, 8, T0);
for (const k of [0, 1, 2, 3, 4, 5]) C['k' + k] = [P].concat(k ? [w(k)] : [], [G, w(8)], T0);
for (const k of [2, 3, 4]) C['k' + k + ' answer'] = [P, w(1), at(7), w(k), G, w(8)].concat(T0);
for (const k of [2, 3, 4]) C['k' + k + ' answer race7'] = [P, w(1), at(7), low(7), w(k), G, w(8)].concat(T0);
C['k3 g1'] = [P, w(1), { card: 'Gardens', upTo: 1 }, at(6), low(3), w(8), G].concat(T0);
C['k3 race8'] = full(1, 8, 8, T0); C['k3 race7'] = full(1, 7, 8, T0); C['k3 race6'] = full(1, 6, 8, T0);
C['z3 after 0'] = full(0, 3, 8, T0); C['z3 after 2'] = full(2, 3, 8, T0);
C['z3 w7'] = full(1, 3, 7, T0); C['z3 estate before w'] = full(1, 3, 8, [D0, E0, w(10), { card: 'Copper' }]);
C['z3 duchy any'] = full(1, 3, 8, [{ card: 'Duchy' }, w(10), E0, { card: 'Copper' }]); C['z3 duchy at 2'] = full(1, 3, 8, [{ card: 'Duchy', pileLE: ['Gardens', 2] }, w(10), E0, { card: 'Copper' }]);
C['z3 no copper'] = full(1, 3, 8, [D0, w(10), E0]);
C['r4 e4 estates before w10'] = [P, w(1), at(7), low(4), w(8), G, end[0], { card: 'Estate', pileLE: ['Gardens', 3] }, w(10), { card: 'Estate', pileLE: ['Gardens', 4] }].concat(end.slice(3));
const buyBot = (id, buy) => ({ bot: { id, label: id, ppr: true, smart: true, buy }, B });
const fixG = b => b.map(r => (r.card === 'Workshop' ? w(r.upTo) : r));
const ks = Array.from({ length: n }, (_, i) => T.kingdom(group, seed, i));
const MEET = {
  money: () => ({ bot: Object.assign(S.bigMoney(), { smart: true }), B }), medium: k => ({ bot: S.mediumFor(k), B }),
  'best non-Gardens': k => ({ bot: Object.assign({}, T.ranked('old', k, ed).find(p => !/Gardens/.test(p.label)), { smart: true }), B }),
  rush: () => buyBot('rush', C.rush), found5: () => buyBot('f5', fixG(T.FOUND.found5)), found6: () => buyBot('f6', fixG(T.FOUND.found6)), '1 first': () => buyBot('1', C['1 first']),
  'answer7/8': () => buyBot('a78', C['answer7 after 8']), z3: () => buyBot('z3', C.z3), k0: () => buyBot('k0', C.k0), k2: () => buyBot('k2', C.k2), '1 first + e': () => buyBot('1e', [P, w(1), G, w(8)].concat(T0)),
};
console.log(n + ' ' + group + ' kingdoms x ' + pairs + ' pairs, seed ' + seed + ', no look-ahead\n' + ''.padEnd(28) + Object.keys(MEET).map(m => m.slice(0, 12).padStart(13)).join(''));
for (const id in C) {
  if (!filt.test(id)) continue;
  const a = buyBot(id, C[id]);
  console.log(id.padEnd(28) + Object.keys(MEET).map(m => { const s = summary(ks.map((k, i) => { let x = 0; const b = MEET[m](k); for (let j = 0; j < pairs; j++) x += T.pair(k, a, b, T.gameSeed(7990, i, j), ed); return { i, pairs, sum: x }; })); return ((100 * s.share).toFixed(0) + ' ±' + (100 * s.half).toFixed(0)).padStart(13); }).join(''));
}
