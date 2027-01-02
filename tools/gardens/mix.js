// A mix of Gardens recipes for live Hard with 2 players (docs/gardens-mix.md): one recipe is drawn at random for every game, so a person can't
// prepare the one counter-plan. Development seeds, plans without look-ahead, except "test", which plays the counted seeds.
//   matrix --part 0 --of 4 --out out/m-0.json          every plan of field.json (and 3 money players) against every other
//   solve <folder with m-*.json, n-*.json>             the best mix against every plan in the table; writes mix.json
//   grow --in <folder> --seed 7661 --minutes 25 --out  searches counter-plans against the mix, adds them, solves again, and so on
//   test --seed 5901 --part 0 --of 4                   freshly searched counters against mix.json, each confirmed on new kingdoms
'use strict';
const fs = require('fs'), path = require('path'), T = require('./table.js'), E = require('./old/engine.js'), { summary } = require('./stats.js'), FIELD = require('./field.json');
const S = T.SIDE.old.S, B = T.SIDE.old.B; B.ROLL.on = false;
const mode = process.argv[2], o = require('./args.js')(process.argv.slice(0, 2).concat(process.argv.slice(mode === 'solve' ? 4 : 3)), { part: 0, of: 1, out: '', in: '', seed: 7661, minutes: 25, tries: 150, kingdoms: 20, pairs: 6, limit: 0, searches: 2, testTries: 300, confirm: 40, each: 5 });
const MONEY = { money: () => ({ bot: S.bigMoney(), B }), medium: k => ({ bot: S.mediumFor(k), B }), other: k => T.seat('other', k) };
const FLOOR = { money: 0.90, medium: 0.80, other: 0.75 }; // the mix's own share against each
const bot = buy => ({ bot: { id: 'x', label: 'x', ppr: true, smart: true, buy }, B }), ks = (n, seed) => Array.from({ length: n }, (_, i) => T.kingdom('both', seed, i));
const seatOf = (plans, id) => (MONEY[id] ? MONEY[id] : () => bot(plans[id]));
function share(a, b, K, pairs, seed) { let s = 0; K.forEach((k, i) => { const x = a(k), y = b(k); for (let j = 0; j < pairs; j++) s += T.pair(k, x, y, T.gameSeed(seed, i, j)); }); return s / (K.length * pairs); }
const MK = () => ks(o.kingdoms, 7651);

// The mix with the best worst case over every column (multiplicative weights for both sides, averaged), then small weights dropped.
function solve(rows, cols, a) {
  const n = rows.length, m = cols.length, lp = new Float64Array(n), lq = new Float64Array(m), P = new Float64Array(n), Q = new Float64Array(m), N = 20000, soft = (l, out) => { let t = -Infinity, z = 0; for (const x of l) if (x > t) t = x; for (let i = 0; i < l.length; i++) { out[i] = Math.exp(l[i] - t); z += out[i]; } for (let i = 0; i < l.length; i++) out[i] /= z; };
  const p = new Float64Array(n), q = new Float64Array(m);
  for (let t = 1; t <= N; t++) {
    soft(lp, p); soft(lq, q); const e = 0.08;
    for (let i = 0; i < n; i++) { let s = 0; for (let j = 0; j < m; j++) s += a[i][j] * q[j]; lp[i] += e * s; }
    for (let j = 0; j < m; j++) { let s = 0; for (let i = 0; i < n; i++) s += a[i][j] * p[i]; lq[j] -= e * s; }
    if (t > N / 2) { for (let i = 0; i < n; i++) P[i] += p[i]; for (let j = 0; j < m; j++) Q[j] += q[j] / (N / 2); }
  }
  // no mix at all can hold its worst opponent under `bound` (the best any single plan does against the opponents' own best mix)
  const bound = 1 - Math.max(...rows.map((_, i) => { let s = 0; for (let j = 0; j < m; j++) s += a[i][j] * Q[j]; return s; }));
  let z = P.reduce((x, y) => x + y, 0); for (let i = 0; i < n; i++) P[i] = P[i] / z < 0.03 ? 0 : P[i] / z; z = P.reduce((x, y) => x + y, 0);
  const mix = []; for (let i = 0; i < n; i++) if (P[i]) mix.push({ id: rows[i], w: P[i] / z });
  const worst = cols.map((c, j) => [c, 1 - mix.reduce((s, x) => s + x.w * a[rows.indexOf(x.id)][j], 0)]).sort((x, y) => y[1] - x[1]);
  return { mix: mix.sort((x, y) => y.w - x.w), worst, bound };
}
// cells: {"x|y": share of x against y}, each pair of plans once
const cell = (C, x, y) => (x === y ? 0.5 : C[x + '|' + y] != null ? C[x + '|' + y] : C[y + '|' + x] != null ? 1 - C[y + '|' + x] : null);
function load(dir) { const C = {}, plans = {}; Object.keys(FIELD).slice(0, o.limit || undefined).forEach(x => { plans[x] = FIELD[x]; }); for (const f of fs.readdirSync(dir, { recursive: true }).map(String).filter(f => /^[mn]-.*json$/.test(path.basename(f)))) { const r = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); Object.assign(C, r.cells); Object.assign(plans, r.plans || {}); } return { C, plans }; }
function best({ C, plans }) {
  const rows = Object.keys(plans).filter(x => Object.keys(plans).every(y => cell(C, x, y) != null)), cols = rows.concat(Object.keys(MONEY));
  // against money players the mix has to keep its floor (docs/gardens-mix.md): that much of its share counts as even
  const v = solve(rows, cols, rows.map(x => cols.map(y => cell(C, x, y) - (FLOOR[y] ? FLOOR[y] - 0.5 : 0))));
  v.money = Object.keys(FLOOR).map(y => y + ' ' + pc(v.mix.reduce((s, x) => s + x.w * cell(C, x.id, y), 0))).join(', '); return v;
}
// a plan's share against the mix; the members are dealt out in proportion to their weights
function againstMix(buy, mix, K, pairs, seed) { const list = mixList(buy, mix, K, pairs, seed); return list.reduce((s, r) => s + r.sum, 0) / (K.length * pairs); }
function mixList(buy, mix, K, pairs, seed) {
  const a = bot(buy), seats = mix.map(x => bot(x.buy)); let u = (seed * 0.7548776662) % 1;
  return K.map((k, i) => { let sum = 0; for (let j = 0; j < pairs; j++) { u = (u + 0.6180339887) % 1; let c = 0, m = 0; while (m < mix.length - 1 && (c += mix[m].w) <= u) m++; sum += T.pair(k, a, seats[m], T.gameSeed(seed, i, j)); } return { i, pairs, sum }; });
}
function changer(r) { // the same small changes as duel.js
  const pick = a => a[Math.floor(r() * a.length)], W = 'Workshop';
  return buy => {
    const b = JSON.parse(JSON.stringify(buy)), n = r(), i = Math.floor(r() * b.length), x = b[i];
    if (n < 0.4) {
      if (x.upTo != null && (!x.pileLE || r() < 0.5)) { x.upTo += r() < 0.5 ? -1 : 1; if (x.upTo < 1) return null; }
      else if (x.pileLE) { x.pileLE[1] += r() < 0.5 ? -1 : 1; if (x.pileLE[1] < 0 || x.pileLE[1] > 9) delete x.pileLE; }
      else if (x.minDeck) x.minDeck += r() < 0.5 ? -3 : 3;
      else if (x.card === W || x.card === 'Silver' || x.card === 'Copper') x.upTo = 1 + Math.floor(r() * 8);
      else x.pileLE = [pick(['Gardens', W]), Math.floor(r() * 9)];
    } else if (n < 0.6) { const j = Math.min(b.length - 1, i + 1 + Math.floor(r() * 2)); if (i === j) return null; b[i] = b[j]; b[j] = x; }
    else if (n < 0.87) {
      const q = { card: pick([W, W, 'Gardens', 'Gardens', 'Estate', 'Duchy', 'Silver', 'Copper']) };
      if (q.card === W || q.card === 'Silver' || (q.card === 'Gardens' && r() < 0.3)) q.upTo = 1 + Math.floor(r() * (q.card === W ? 10 : 3));
      if (r() < 0.6) q.pileLE = [pick(['Gardens', W, 'Estate']), Math.floor(r() * 9)];
      if (r() < 0.15) q.minDeck = 12 + 3 * Math.floor(r() * 6);
      b.splice(i, 0, q);
    } else { if (b.length < 5) return null; b.splice(i, 1); }
    return b;
  };
}
function hunt(start, mix, K, tries, r, late) { // a change must win a quick look and a longer one, both on fresh shuffles
  const change = changer(r); let c = start;
  for (let t = 0; t < tries && !late(); t++) {
    let m = change(c); if (m && r() < 0.3) m = change(m) || m; if (!m) continue;
    const s = 7500000 + Math.floor(r() * 1e6);
    if (againstMix(m, mix, K, 12, s) <= againstMix(c, mix, K, 12, s) + 0.004) continue;
    if (againstMix(m, mix, K, 36, s + 1e6) > againstMix(c, mix, K, 36, s + 1e6) + 0.004) c = m;
  }
  return c;
}
const pc = x => (100 * x).toFixed(1), tell = v => v.mix.map(x => x.id + ' ' + pc(x.w) + '%').join(', ') + ' | the mix gets ' + v.money + ' | no mix holds under ' + pc(v.bound) + ' | hardest: ' + v.worst.slice(0, 5).map(x => x[0] + ' ' + pc(x[1])).join(', ');
const withBuys = (mix, plans) => mix.map(x => Object.assign({ buy: plans[x.id] }, x));
module.exports = { solve, mixList, againstMix };

if (require.main !== module) { /* used by the tests */ }
else if (mode === 'matrix') {
  const ids = Object.keys(FIELD).slice(0, o.limit || undefined), all = ids.concat(Object.keys(MONEY)), K = MK(), cells = {}; let n = 0;
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < all.length; j++) if (n++ % o.of === o.part) cells[ids[i] + '|' + all[j]] = share(seatOf(FIELD, ids[i]), seatOf(FIELD, all[j]), K, o.pairs, 7651);
  fs.writeFileSync(o.out, JSON.stringify({ cells })); console.log(Object.keys(cells).length + ' matchups');
} else if (mode === 'solve') {
  const d = load(process.argv[3]), v = best(d); console.log(Object.keys(d.plans).length + ' plans; ' + tell(v));
  fs.writeFileSync(path.join(__dirname, 'mix.json'), '[\n' + withBuys(v.mix, d.plans).map(x => JSON.stringify(x)).join(',\n') + '\n]\n');
} else if (mode === 'grow') {
  const d = load(o.in), K = MK(), work = ks(10, 7652), r = E.mulberry32(o.seed), t0 = Date.now(), late = () => (Date.now() - t0) / 60000 > o.minutes, mine = {}, cells = {};
  for (let n = 1; !late(); n++) {
    const v = best(d), mix = withBuys(v.mix, d.plans); console.log('[' + ((Date.now() - t0) / 60000).toFixed(0) + ' min] ' + tell(v));
    const from = v.worst.filter(x => !MONEY[x[0]]), start = d.plans[from[n % 2 ? 0 : Math.floor(r() * Math.min(20, from.length))][0]];
    const c = hunt(start, mix, work, o.tries, r, late), id = 'G' + o.seed + 'c' + n, now = Object.keys(d.plans); d.plans[id] = mine[id] = c;
    for (const y of now.concat(Object.keys(MONEY))) d.C[id + '|' + y] = cells[id + '|' + y] = share(seatOf(d.plans, id), seatOf(d.plans, y), K, o.pairs, 7651);
    console.log('  counter ' + n + ' wins ' + pc(againstMix(c, mix, ks(20, 7653), 30, 7800000 + n)) + ' on other kingdoms: ' + JSON.stringify(c));
  }
  console.log('end: ' + tell(best(d))); fs.writeFileSync(o.out, JSON.stringify({ plans: mine, cells }));
} else if (mode === 'test') {
  const mix = require('./mix.json'), starts = Object.assign({}, FIELD, require('./mixfield.json')), work = ks(12, o.seed + 1), fresh = ks(o.confirm, o.seed), r = E.mulberry32(o.seed * 10 + o.part), rows = [];
  const order = Object.keys(starts).map(id => [id, againstMix(starts[id], mix, work, 10, 7560000)]).sort((a, b) => b[1] - a[1]);
  for (let n = 0; n < o.searches; n++) {
    const at = n * o.of + o.part, id = at < 4 ? order[at][0] : order[Math.floor(r() * 40)][0], c = hunt(starts[id], mix, work, o.testTries, r, () => false), s = summary(mixList(c, mix, fresh, o.each, 5900000 + at));
    rows.push({ from: id, share: s.share, low: s.low, high: s.high, buy: c }); console.log('counter from ' + id + ': ' + pc(s.share) + '% [' + pc(s.low) + ', ' + pc(s.high) + '] ' + JSON.stringify(c));
  }
  const money = {};
  if (o.part === 0) for (const y in MONEY) { // the floors, on the same new kingdoms: the money player against the mix, turned round
    const seats = mix.map(x => bot(x.buy)); let u = 0.3; const l = fresh.map((k, i) => { const a = MONEY[y](k); let sum = 0; for (let j = 0; j < 10; j++) { u = (u + 0.6180339887) % 1; let c = 0, m = 0; while (m < mix.length - 1 && (c += mix[m].w) <= u) m++; sum += 1 - T.pair(k, a, seats[m], T.gameSeed(5950000, i, j)); } return { i, pairs: 10, sum }; });
    const s = summary(l); money[y] = s; console.log('the mix against ' + y + ': ' + pc(s.share) + '% [' + pc(s.low) + ', ' + pc(s.high) + '], floor ' + pc(FLOOR[y]));
  }
  if (o.out) fs.writeFileSync(o.out, JSON.stringify({ seed: o.seed, rows, money }));
} else throw new Error('matrix, solve, grow or test');
