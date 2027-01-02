// Looks for a plan that several computers can play at one table: everybody but one seat plays the recipe, and the recipe is changed so
// that the best of the others (money players, known racers, counter-plans found on the way) wins as little as possible.
// Development kingdoms only, no look-ahead. Numbers are shares divided by the even share: 1.00 = the person wins a fair part.
//   node tools/gardens/manyduel.js --np 3 --seed 7901 --minutes 60 [--start old|new|one|<recipe of manyfield.json>] [--field 14]
// --field n: the n plans of manyfield.json that do best against the start sit at the table from the beginning
'use strict';
const T = require('./table.js'), E = require('./old/engine.js'), S = T.SIDE.old.S, B = T.SIDE.old.B;
const o = require('./args.js')(process.argv, { np: 3, seed: 7901, start: 'old', rounds: 8, tries: 120, counter: 80, kingdoms: 8, shuffles: 4, check: 8, minutes: 60, field: 0 });
if (o.seed < 7000 || o.seed > 7999) throw new Error('development seeds are 7000 to 7999');
B.ROLL.on = false;
const r = E.mulberry32(o.seed), pick = a => a[Math.floor(r() * a.length)], t0 = Date.now(), late = () => (Date.now() - t0) / 60000 > o.minutes;
const ks = (n, seed) => Array.from({ length: n }, (_, i) => T.kingdom('both', seed, i)), work = ks(o.kingdoms, o.seed), fresh = ks(20, 7940);
const bot = buy => ({ bot: { id: 'x', label: 'x', ppr: true, smart: true, buy }, B });
const PEOPLE = {
  money: () => T.seat('money'), medium: k => T.seat('medium', k), other: k => T.seat('other', k), one: () => T.seat('one'), found5: () => T.seat('found5'), found6: () => T.seat('found6'),
  rush: () => bot(S.gardens('Workshop').buy),
};
function share(person, buy, K, shuffles, seed) {
  let s = 0, n = 0; const hard = bot(buy);
  K.forEach((k, i) => { const me = person(k); for (let j = 0; j < shuffles; j++) for (let at = 0; at < o.np; at++) { const w = T.play(k, Array.from({ length: o.np }, (_, q) => (q === at ? me : hard)), T.gameSeed(seed, i, j)).result.winners; n++; if (w.indexOf(at) >= 0) s += 1 / w.length; } });
  return s / n * o.np;
}
let order = Object.keys(PEOPLE);
// the best person's share; stops as soon as it is over `cap`. The one who stopped it is asked first next time
function worst(buy, K, shuffles, seed, cap) {
  let w = 0; for (const id of order.slice()) { const x = share(PEOPLE[id], buy, K, shuffles, seed); if (x > w) w = x; if (cap != null && w > cap) { order = [id].concat(order.filter(q => q !== id)); break; } }
  return w;
}
const PILES = ['Gardens', 'Workshop', 'Estate', 'Duchy', 'Province'];
function change(buy) {
  const b = JSON.parse(JSON.stringify(buy)), n = r(), i = Math.floor(r() * b.length), x = b[i];
  if (n < 0.4) {
    if (x.upTo != null && (!x.pileLE || r() < 0.5)) { x.upTo += r() < 0.5 ? -1 : 1; if (x.upTo < 1) return null; }
    else if (x.pileLE) { x.pileLE[1] += r() < 0.5 ? -1 : 1; if (x.pileLE[1] < 0 || x.pileLE[1] > 12) delete x.pileLE; }
    else if (x.minDeck) x.minDeck += r() < 0.5 ? -3 : 3;
    else if (x.card === 'Province') x.minMoney = pick([8, 12, 16]);
    else if (x.card === 'Workshop' || x.card === 'Silver' || x.card === 'Copper') x.upTo = 1 + Math.floor(r() * 8);
    else x.pileLE = [pick(PILES), Math.floor(r() * 12)];
  } else if (n < 0.6) { const j = Math.min(b.length - 1, i + 1 + Math.floor(r() * 2)); if (i === j) return null; b[i] = b[j]; b[j] = x; }
  else if (n < 0.87) {
    const q = { card: pick(['Workshop', 'Workshop', 'Gardens', 'Gardens', 'Estate', 'Duchy', 'Silver', 'Gold', 'Copper']) };
    if (q.card === 'Workshop' || (q.card === 'Silver' && r() < 0.7) || (q.card === 'Gardens' && r() < 0.3)) q.upTo = 1 + Math.floor(r() * 8);
    if (r() < 0.5) q.pileLE = [pick(PILES), Math.floor(r() * 12)];
    if (r() < 0.15) q.minDeck = 12 + 3 * Math.floor(r() * 6);
    b.splice(i, 0, q);
  } else { if (b.length < 5) return null; b.splice(i, 1); }
  return b;
}
function climb(start, tries, better) { let best = start; for (let t = 0; t < tries && !late(); t++) { let m = change(best); if (m && r() < 0.3) m = change(m) || m; if (m && better(m, best)) best = m; } return best; }
const say = b => b.map(x => x.card.slice(0, 2) + (x.upTo ? '<' + x.upTo : '') + (x.pileLE ? '[' + x.pileLE[0][0] + x.pileLE[1] + ']' : '') + (x.minDeck ? '(' + x.minDeck + ')' : '') + (x.minMoney ? '$' + x.minMoney : '')).join(' ');
const START = { old: S.gardens('Workshop').buy, new: T.SIDE.new.S.gardens('Workshop').buy, one: T.seat('one').bot.buy }, champs = { old: START.old, new: START.new }, F = require('./manyfield.json');
let champ = START[o.start] || F.recipes[o.start]; if (!champ) throw new Error('unknown start');
if (!START[o.start]) champs[o.start] = champ;
if (o.field) {
  const all = Object.assign({}, F.counters, F.recipes), top = Object.keys(all).map(id => [id, share(() => bot(all[id]), champ, work, 2, 7550000)]).sort((a, b) => b[1] - a[1]).slice(0, o.field);
  for (const [id, x] of top) { PEOPLE['f' + id] = () => bot(all[id]); order.unshift('f' + id); console.log('field: ' + id + ' ' + x.toFixed(2)); }
}
for (let n = 1; n <= o.rounds && !late(); n++) {
  champ = climb(champ, o.tries, (m, b) => {
    const s1 = 7500000 + Math.floor(r() * 1e6), was = worst(b, work, o.shuffles, s1); if (worst(m, work, o.shuffles, s1, was - 0.01) > was - 0.01) return false;
    const was2 = worst(b, work, 3 * o.shuffles, s1 + 1e6); return worst(m, work, 3 * o.shuffles, s1 + 1e6, was2 - 0.005) <= was2 - 0.005;
  });
  champs['champ' + n] = champ;
  let c = null, cw = -1; for (const b of [champ, START.one, START.new].concat(Object.keys(PEOPLE).filter(k => /^(counter|f[A-Z])/.test(k)).map(k => PEOPLE[k]().bot.buy))) { const x = share(() => bot(b), champ, work, 2 * o.shuffles, 7600000 + n); if (x > cw) { cw = x; c = b; } }
  c = climb(c, o.counter, (m, b) => { const s = 7650000 + Math.floor(r() * 1e5), f = (q, z, sd) => share(() => bot(q), champ, work, z * o.shuffles, sd); return f(m, 1, s) > f(b, 1, s) + 0.02 && f(m, 3, s + 1e6) > f(b, 3, s + 1e6) + 0.01; });
  const cc = c; PEOPLE['counter' + n] = () => bot(cc); order.unshift('counter' + n);
  console.log('round ' + n + ' [' + ((Date.now() - t0) / 60000).toFixed(0) + ' min]\n  recipe  ' + say(champ) + '\n  counter ' + say(c) + '  ' + share(PEOPLE['counter' + n], champ, fresh, o.check, 7700000 + n).toFixed(2));
}
const ids = Object.keys(PEOPLE);
console.log('\n' + o.np + ' players, each person among copies of the recipe, 20 other kingdoms, share / even share\n' + ''.padEnd(8) + ids.map(x => x.slice(0, 8).padStart(9)).join(''));
for (const id in champs) console.log(id.padEnd(8) + ids.map(p => share(PEOPLE[p], champs[id], fresh, o.check, 7800000).toFixed(2).padStart(9)).join(''));
console.log('\n' + JSON.stringify(champs));
