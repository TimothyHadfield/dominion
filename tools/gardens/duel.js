// Looks for a Gardens rush that no other plan beats clearly, on development kingdoms only, plans without look-ahead.
// Each round: (1) small changes to the champion are kept when it does better against the whole field (its worst match
// against a rush counts fully, its average against money plans counts half); (2) a counter-plan is searched against the
// new champion, and joins the field. At the end everything is measured again on other development kingdoms.
//   node tools/gardens/duel.js --seed 7301 --rounds 7 --minutes 150 --group both
// --field 10 adds the 10 plans of field.json (every champion and counter-plan of the first runs) that do best against the start;
// --stress 6 searches 6 more counter-plans against the last champion, each from another start, and drops its idle rules.
'use strict';
const T = require('./table.js'), E = require('./old/engine.js'), S = T.SIDE.old.S, B = T.SIDE.old.B;
const o = require('./args.js')(process.argv, { seed: 7301, group: 'both', rounds: 7, tries: 140, counter: 160, kingdoms: 10, pairs: 12, check: 30, minutes: 150, start: 'z3', field: 0, stress: 0, stressTries: 300 });
if (o.seed < 7000 || o.seed > 7999) throw new Error('development seeds are 7000 to 7999');
B.ROLL.on = false;
const ed = T.GROUPS[o.group].ed || 2, W = o.group === 'ironworks' ? 'Ironworks' : o.group === 'woodcutter' ? 'Woodcutter' : 'Workshop';
const r = E.mulberry32(o.seed), pick = a => a[Math.floor(r() * a.length)], t0 = Date.now(), late = () => (Date.now() - t0) / 60000 > o.minutes;
const P = { card: 'Province' }, G = { card: 'Gardens' }, w = u => ({ card: W, upTo: u }), le = (card, pile, x) => ({ card, pileLE: [pile, x] });
const TAIL = [le('Duchy', 'Gardens', 0), w(10), { card: 'Estate' }, { card: 'Copper' }];
const Z3 = [P, w(1), le('Gardens', 'Gardens', 7), le('Gardens', W, 3), w(8), G].concat(TAIL), ONE = [P, w(1), G, w(8)].concat(TAIL);
const swapW = b => b.map(x => (x.card === 'Workshop' ? w(x.upTo) : x));
const bot = (id, buy) => ({ bot: { id, label: id, ppr: true, smart: true, buy }, B });
const ks = (n, seed) => Array.from({ length: n }, (_, i) => T.kingdom(o.group, seed, i));
const work = ks(o.kingdoms, o.seed), fresh = ks(20, 7400 + o.seed % 50);

const MONEY = {
  money: () => ({ bot: Object.assign(S.bigMoney(), { smart: true }), B }), medium: k => ({ bot: S.mediumFor(k), B }),
  other: k => ({ bot: Object.assign({}, T.ranked('old', k, ed).find(p => !/Gardens/.test(p.label)), { smart: true }), B }),
};
const RUSH = { rush: S.gardens(W).buy, found5: swapW(T.FOUND.found5), found6: swapW(T.FOUND.found6), one: ONE, z3: Z3 };
function share(buy, of, K, pairs, seed) { let s = 0; const a = bot('a', buy); K.forEach((k, i) => { const b = of(k); for (let j = 0; j < pairs; j++) s += T.pair(k, a, b, T.gameSeed(seed, i, j), ed); }); return s / (K.length * pairs); }
const against = b => () => bot('b', b);
const POOL = o.field ? require('./field.json') : {};
// worst rush match + half the money average; floor lets a hopeless change stop early
function value(buy, K, pairs, seed, floor) {
  let low = 1, m = 0;
  for (const id in MONEY) m += share(buy, MONEY[id], K, Math.ceil(pairs / 2), seed) / 3;
  for (const id of Object.keys(RUSH).reverse()) { low = Math.min(low, share(buy, against(RUSH[id]), K, pairs, seed)); if (floor != null && low + m / 2 < floor) break; }
  return low + m / 2;
}
function change(buy) {
  const b = JSON.parse(JSON.stringify(buy)), n = r(), i = 1 + Math.floor(r() * (b.length - 1)), x = b[i];
  if (n < 0.4) {
    if (x.upTo != null && (!x.pileLE || r() < 0.5)) { x.upTo += r() < 0.5 ? -1 : 1; if (x.upTo < 1) return null; }
    else if (x.pileLE) { x.pileLE[1] += r() < 0.5 ? -1 : 1; if (x.pileLE[1] < 0 || x.pileLE[1] > 9) delete x.pileLE; }
    else if (x.minDeck) { x.minDeck += r() < 0.5 ? -3 : 3; }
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
}
const pc = x => (100 * x).toFixed(1).padStart(6), say = b => b.map(x => x.card[0] + x.card[1] + (x.upTo ? '<' + x.upTo : '') + (x.pileLE ? '[' + x.pileLE[0][0] + x.pileLE[1] + ']' : '') + (x.minDeck ? '(' + x.minDeck + ')' : '')).join(' ');
function climb(start, tries, f) { // f(buy, pairs, seed, floor): a change must win a quick look and a longer one
  let best = start;
  for (let t = 0; t < tries && !late(); t++) {
    let m = change(best); if (m && r() < 0.3) m = change(m) || m; if (!m) continue;
    const s1 = 7500000 + Math.floor(r() * 1e6), was = f(best, o.pairs, s1);
    if (f(m, o.pairs, s1, was) <= was + 0.004) continue;
    const s2 = s1 + 1e6, was2 = f(best, 3 * o.pairs, s2);
    if (f(m, 3 * o.pairs, s2, was2) > was2 + 0.004) best = m;
  }
  return best;
}
let champ = o.start === 'one' ? ONE : o.start === 'found6' ? RUSH.found6 : o.start === 'z3' ? Z3 : POOL[o.start];
if (!champ) throw new Error('unknown start ' + o.start);
if (o.field) for (const [id, b, x] of Object.keys(POOL).filter(id => id !== o.start).map(id => [id, POOL[id], share(POOL[id], against(champ), work, 2 * o.pairs, 7550000)]).sort((a, b) => b[2] - a[2]).slice(0, o.field)) { RUSH[id] = b; console.log('field: ' + id + ' ' + pc(x)); }
const champs = { z3: Z3, one: ONE }; if (o.field) champs[o.start] = champ;
for (let n = 1; n <= o.rounds && !late(); n++) {
  champ = climb(champ, o.tries, (b, p, sd, fl) => value(b, work, p, sd, fl)); champs['champ' + n] = champ;
  let c = null, cw = -1;
  for (const id in RUSH) { const x = share(RUSH[id], against(champ), work, 2 * o.pairs, 7600000 + n); if (x > cw) { cw = x; c = RUSH[id]; } }
  c = climb(c, o.counter, (b, p, sd) => share(b, against(champ), work, 2 * p, sd));
  RUSH['counter' + n] = c;
  console.log('round ' + n + ' [' + ((Date.now() - t0) / 60000).toFixed(0) + ' min]\n  champion ' + say(champ) + '\n  counter  ' + say(c) + '\n  counter wins ' + pc(share(c, against(champ), fresh, o.check, 7700000 + n)));
}
if (o.stress) {
  // idle rules: dropping them changes no result at all on 20 kingdoms against the whole field
  const score = b => Object.keys(MONEY).map(m => share(b, MONEY[m], fresh, 6, 7810000)).concat(Object.keys(RUSH).map(x => share(b, against(RUSH[x]), fresh, 6, 7810000))).join();
  let was = score(champ); for (let i = champ.length - 1; i > 0; i--) { const b = champ.filter((_, j) => j !== i); if (score(b) === was) champ = b; }
  champs.last = champ; console.log('last champion without idle rules: ' + say(champ));
  const starts = Object.assign({}, POOL, RUSH), ids = Object.keys(starts).map(id => [id, share(starts[id], against(champ), work, o.pairs, 7560000)]).sort((a, b) => b[1] - a[1]);
  for (let n = 0; n < o.stress && !late(); n++) {
    const id = n === 1 ? 'last itself' : ids[n < 3 ? n : Math.floor(r() * ids.length)][0];
    const c = climb(n === 1 ? champ : starts[id], o.stressTries, (b, p, sd) => share(b, against(champ), work, 2 * p, sd));
    RUSH['stress' + (n + 1)] = c; console.log('stress from ' + id + ': ' + pc(share(c, against(champ), fresh, 100, 7820000 + n)) + '  ' + say(c));
  }
}
console.log('\nOn 20 other development kingdoms, ' + o.check + ' pairs each\n' + ''.padEnd(10) + Object.keys(MONEY).concat(Object.keys(RUSH)).map(x => x.slice(0, 8).padStart(9)).join(''));
for (const id in champs) console.log(id.padEnd(10) + Object.keys(MONEY).map(m => MONEY[m]).concat(Object.keys(RUSH).map(x => against(RUSH[x]))).map(of => pc(share(champs[id], of, fresh, o.check, 7800000)).padStart(9)).join(''));
console.log('\n' + JSON.stringify(champs));
