// The network work in tools/net (docs/neural-computer-plan.md). node tests/net.test.js   (about a minute, 1 process)
// Where a check could pass for the wrong reason, the same check is also run on a planted fault and must catch it.
'use strict';
const assert = require('assert');
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const T0 = path.join(__dirname, '../tools/net');
const E = require(T0 + '/frozen/engine.js'), B = require(T0 + '/frozen/bots.js'), S = require(T0 + '/frozen/sim.js');
const X = require(T0 + '/encode.js'), K = require(T0 + '/kingdoms.js'), P = require(T0 + '/player.js'), R = require(T0 + '/rollout.js');
const D = require(T0 + '/data.js'), { Trainer, evaluate, scoresOnly, shuffled } = require(T0 + '/train.js'), { Net } = require(T0 + '/net.js');
const { SeatGame, IllegalMove, play, pair } = require(T0 + '/seat-game.js');
const { summary } = require(T0 + '/stats.js'), { merge } = require(T0 + '/merge.js');

let passed = 0;
function t(name, fn) {
  if (process.argv[2] && !new RegExp(process.argv[2]).test(name)) return; // node tests/net.test.js <part of a name>
  const t1 = Date.now();
  try { const note = fn(); passed++; console.log('ok   ' + name + (note ? '  (' + note + ')' : '') + '  ' + (Date.now() - t1) + ' ms'); }
  catch (e) { console.error('FAIL ' + name + '\n  ' + e.message); process.exitCode = 1; }
}
const KS = [
  ['Cellar', 'Market', 'Merchant', 'Militia', 'Mine', 'Moat', 'Remodel', 'Smithy', 'Village', 'Workshop'],
  ['Chapel', 'Festival', 'Laboratory', 'Library', 'Witch', 'Bandit', 'Poacher', 'Vassal', 'Harbinger', 'Gardens'],
];
// stops at seat 0's buys in games of Hard's plan (seat 0) against Hard's plan, and calls f(g, p) there
function atBuys(k, seed, f) {
  const plan = P.plain(K.hardPlans(k)[0]);
  const spy = Object.assign({}, plan, { decide: (req, g, p) => { if (req.kind === 'buy') f(g, p, plan); return B.decide(req, g, p); } });
  return play(k, [spy, plan], seed);
}
// everything seat p can't see, changed: the rival's unplayed cards dealt again, own draw order, the seed
function hide(g, p) {
  const o = g.players[1 - p.i], pool = o.hand.concat(o.draw, o.discard).reverse(), h = o.hand.length, d = o.draw.length;
  const keep = { hand: o.hand, draw: o.draw, discard: o.discard, mine: p.draw, setup: g.setup };
  o.hand = pool.slice(0, h); o.draw = pool.slice(h, h + d); o.discard = pool.slice(h + d); p.draw = p.draw.slice().reverse();
  g.setup = Object.assign({}, g.setup, { seed: g.setup.seed + 12345 });
  return () => { o.hand = keep.hand; o.draw = keep.draw; o.discard = keep.discard; p.draw = keep.mine; g.setup = keep.setup; };
}
// how many positions give another answer when only hidden cards moved
function leaks(answer, games) {
  let n = 0, bad = 0;
  for (const k of KS) for (let s = 1; s <= games; s++) atBuys(k, s * 77, (g, p, plan) => {
    const a = JSON.stringify(answer(g, p, plan)), back = hide(g, p), b = JSON.stringify(answer(g, p, plan));
    back(); n++; if (a !== b) bad++;
  });
  return { n, bad };
}
const enc = (g, p, plan, view) => Array.from(X.encode(view || X.publicView(g, p.i), plan, P.planMove(plan, g, p)));

t('frozen Hard is the Hard of 2027-01-01, unchanged', () => {
  const h = crypto.createHash('sha256');
  for (const f of ['bots', 'cards', 'engine', 'odds', 'sim', 'strength-data']) h.update(fs.readFileSync(T0 + '/frozen/' + f + '.js', 'utf8').replace(/\r\n/g, '\n'));
  assert.strictEqual(h.digest('hex').slice(0, 16), '53558b93d9b53ff1');
});
t('arena: Hard against itself is exactly even, the same twice, every answer legal', () => {
  const k = KS[0], h = P.hardBot(k), out = { games: 0, checked: 0, ends: { provinces: 0, piles: 0, rounds: 0 } };
  const a = [1, 2].map(s => pair(k, h, h, s, out));
  assert.deepStrictEqual(a, [0.5, 0.5]);
  // and a sure winner gets everything from either side (Hard against itself would also be even with the seats never swapped)
  const idle = Object.assign({}, P.plain(S.bigMoney()), { decide: (req, g, p) => (req.kind === 'buy' ? null : B.decide(req, g, p)) });
  assert.deepStrictEqual([pair(k, P.plain(h), idle, 1), pair(k, idle, P.plain(h), 1)], [1, 0]);
  const m = P.plain(S.bigMoney()), g1 = play(k, [h, m], 5), g2 = play(k, [h, m], 5);
  assert.deepStrictEqual(g1.result, g2.result);
  assert.ok(out.checked > 100);
  return out.checked + ' answers checked';
});
t('arena: a planted illegal buy is caught', () => {
  const cheat = Object.assign({}, P.plain(S.bigMoney()), { decide: (req, g, p) => (req.kind === 'buy' ? 'Province' : B.decide(req, g, p)) });
  assert.throws(() => play(KS[0], [cheat, P.plain(S.bigMoney())], 3), IllegalMove);
});
t('splits: no training kingdom is ever a held-out one, and a seed gives the same list', () => {
  const seen = { train: new Set(), val: new Set(), final: new Set() };
  for (const s of ['train', 'val', 'final']) for (let i = 0; i < 300; i++) {
    const k = K.kingdom(s, 9, i); assert.strictEqual(new Set(k).size, 10); assert.strictEqual(K.splitOf(k), s);
    seen[s].add(k.slice().sort().join()); assert.deepStrictEqual(K.kingdom(s, 9, i), k);
  }
  for (const x of seen.final) assert.ok(!seen.train.has(x) && !seen.val.has(x));
});
t('no hidden card reaches the inputs; planted peeks are caught', () => {
  const clean = leaks(enc, 3);
  assert.strictEqual(clean.bad, 0);
  assert.strictEqual(leaks((g, p) => X.publicView(g, p.i), 3).bad, 0, 'the view itself changes'); // also the order cards are listed in (a real leak, found here)
  // three peeks somebody could write by accident: the rival's hand, the rival's real draw pile, my own next card
  const plant = f => (g, p, plan) => { const v = X.publicView(g, p.i); f(v, g, p); return enc(g, p, plan, v); };
  const peeks = {
    'rival hand': plant((v, g, p) => { v.rival = {}; for (const c of g.players[1 - p.i].hand) v.rival[c] = (v.rival[c] || 0) + 1; }),
    'rival draw pile': plant((v, g, p) => { v.rivVp += g.players[1 - p.i].draw.filter(c => c === 'Gold' || c === 'Silver').length; }),
    'own next card': plant((v, g, p) => { v.coins += X.IDX[p.draw[p.draw.length - 1]] || 0; }),
  };
  const notes = Object.keys(peeks).map(n => { const r = leaks(peeks[n], 3); assert.ok(r.bad > 0, 'missed a peek at the ' + n); return n + ' ' + r.bad; });
  return clean.n + ' positions clean; caught: ' + notes.join(', ');
});
t('the computers themselves decide the same when only hidden cards move', () => {
  const net = new Net(new Trainer({ h1: 16, h2: 8, seed: 3 }).file()); for (let i = 0; i < net.w3.length; i++) net.w3[i] *= 300;
  let changed = 0;
  const ask = make => { const bots = {}; return (g, p) => {
    const key = g.kingdom.join(), b = bots[key] || (bots[key] = make(g.kingdom)), keep = p.bot;
    p.bot = b; const a = P.endgame(g) ? 'endgame' : b.decide({ kind: 'buy', player: p.i }, g, p); p.bot = keep; changed = b.stats.changed; return a; }; };
  const a = leaks(ask(k => P.netBot(k, net, 0)), 2);
  assert.strictEqual(a.bad, 0); assert.ok(changed > 0, 'the net never changed a buy, so this proves nothing');
  const b = leaks(ask(k => P.rolloutBot(k, 2, 0)), 1);
  assert.strictEqual(b.bad, 0);
  return a.n + ' + ' + b.n + ' positions';
});
t('rollouts: right at a known ending, and they leave the real game alone', () => {
  let n = 0;
  atBuys(KS[0], 4, (g, p, plan) => {
    const before = JSON.stringify([g.supply, g.players.map(o => [o.hand, o.draw, o.discard, o.play]), g.coins, g.buys]);
    R.label(g, p, plan, X.choices(X.publicView(g, p.i), null), 2, 5, false);
    assert.strictEqual(JSON.stringify([g.supply, g.players.map(o => [o.hand, o.draw, o.discard, o.play]), g.coins, g.buys]), before); n++;
    // last Province, level scores, $8: buying it wins for certain
    const c = [g.supply.Province, g.coins]; g.supply.Province = 1; g.coins = 8;
    if (g.vp(p) + 6 > g.vp(g.players[1])) assert.strictEqual(R.label(g, p, plan, [X.IDX.Province], 4, 9, false)[0], 4);
    if (g.vp(p) + 6 < g.vp(g.players[1])) assert.strictEqual(R.label(g, p, plan, [X.IDX.Province], 4, 9, false)[0], 0);
    g.supply.Province = c[0]; g.coins = c[1];
  });
  assert.ok(n > 5);
});
t('self-play rollouts: two seats, each playing as itself; the old labels when both follow the plan', () => {
  const idle = plan => Object.assign({}, plan, { decide: (req, g, p) => (req.kind === 'buy' ? null : B.decide(req, g, p)) });
  const net = P.quick(P.netBot(KS[0], new Net(new Trainer({ h1: 16, h2: 8, seed: 3 }).file()), 0)); let n = 0, won = 0, lost = 0, all = 0;
  atBuys(KS[0], 6, (g, p, plan) => {
    const ch = X.choices(X.publicView(g, p.i), P.planMove(plan, g, p)).slice(-3), before = JSON.stringify([g.supply, g.players.map(o => [o.hand, o.draw, o.discard, o.play])]);
    assert.deepStrictEqual(R.label(g, p, [plan, plan], ch, 3, 11, false), R.label(g, p, plan, ch, 3, 11, false)); n++;
    R.label(g, p, [net, plan], ch, 1, 11, false); assert.strictEqual(JSON.stringify([g.supply, g.players.map(o => [o.hand, o.draw, o.discard, o.play])]), before);
    if (g.round > 2) return; // early on, whoever never buys loses for certain
    all += 3 * ch.length; won += R.label(g, p, [plan, idle(plan)], ch, 3, 11, false).reduce((a, b) => a + b, 0); lost += R.label(g, p, [idle(plan), plan], ch, 3, 11, false).reduce((a, b) => a + b, 0);
  });
  assert.ok(n > 5 && all > 0); assert.strictEqual(won, all, 'the rival does not play as itself: ' + won + ' of ' + all); assert.strictEqual(lost, 0, 'I do not play as myself: ' + lost);
  return n + ' positions';
});
t('self-play data: the same twice, all four kinds of rival, labels for the plan\'s card and at most 7 cards', () => {
  const SP = require(T0 + '/selfplay.js'), net = new Net(new Trainer({ h1: 16, h2: 8, seed: 3 }).file()), get = () => { const rs = [], r = SP.make(net, 'train', 31, 0, 6, 8, { k: 1, label: 0.1 }, x => rs.push(...x)); return [Buffer.concat(rs), r]; };
  const [a, r] = get(), [b] = get(); assert.ok(a.equals(b)); assert.ok(r.rivals.net > r.rivals.hard && r.rivals.hard > 0 && r.rivals.money > 0, JSON.stringify(r.rivals));
  const G = ['Gardens', 'Workshop'].concat(KS[0].filter(c => c !== 'Workshop').slice(0, 8)), kinds = new Set(); for (let i = 0; i < 40; i++) kinds.add(SP.gameRecords(G, 1, i * 7 + 1, net, Object.assign({}, SP.DEFAULTS, { k: 1, label: 0 })).kind); assert.ok(kinds.has('saved'), 'never met a saved plan');
  for (let o = 0; o < a.length; o += D.REC) { const L = a.subarray(o + X.SIZE, o + X.SIZE + X.ACTS), t = L.filter(q => q !== 255).length; assert.ok(t >= 2 && t <= 7); assert.ok(L[a[o + X.SIZE + X.ACTS]] !== 255); }
  const seen = []; const spy = Object.assign({}, SP.DEFAULTS, { k: 1, label: 0, both: 2 }), old = K.grouped; K.grouped = (...q) => { const k = old(...q); seen.push(k); return k; };
  try { SP.make(net, 'train', 31, 0, 4, 1, spy, () => {}); } finally { K.grouped = old; } assert.strictEqual(seen.length, 2); for (const k of seen) assert.ok(k.includes('Gardens') && k.includes('Workshop') && K.splitOf(k) === 'train');
  return r.records + ' positions, rivals ' + JSON.stringify(r.rivals);
});
t('training can go on from a net: before the first step it answers exactly as that net', () => {
  const a = new Trainer({ h1: 16, h2: 8, seed: 3 }).file(), b = new Trainer({ h1: 16, h2: 8, seed: 9, init: a }).file(), c = new Trainer({ h1: 16, h2: 8, seed: 9 }).file();
  assert.strictEqual(a.w, b.w); assert.notStrictEqual(a.w, c.w); assert.throws(() => new Trainer({ h1: 12, h2: 8, init: a }), /another shape/);
});
t('trainer: its gradient matches the slope measured by nudging weights', () => {
  const o = { k: 4, label: 1, eps: 0.3, wildGames: 0 }, recs = D.gameRecords(KS[0], 1, 12, o), data = D.wrap(recs, recs.length, { k: 4, split: 'train' });
  const T = new Trainer({ h1: 12, h2: 7, seed: 2 }); for (let i = 0; i < T.p[4].length; i++) T.p[4][i] *= 30;
  const loss = i => { const g = T.g.map(a => a.slice()), [v, b] = T.learn(data, i); T.g.forEach((a, q) => a.set(g[q])); return v + 0.5 * T.o.buyWeight * b; };
  let worst = 0, used = 0;
  for (const i of [0, 3, data.n - 1]) {
    T.g.forEach(a => a.fill(0)); T.learn(data, i); const G = T.g.map(a => a.slice());
    for (let q = 0; q < 6; q++) for (let z = 0; z < 12; z++) {
      let best = -1; const at = Math.floor(z * G[q].length / 12); for (let j = at; j < Math.min(G[q].length, at + 400); j++) if (best < 0 || Math.abs(G[q][j]) > Math.abs(G[q][best])) best = j;
      if (Math.abs(G[q][best]) < 1e-3) continue;
      const w = T.p[q][best], h = 2e-3; T.p[q][best] = w + h; const up = loss(i); T.p[q][best] = w - h; const dn = loss(i); T.p[q][best] = w;
      const slope = (up - dn) / (2 * h); used++; worst = Math.max(worst, Math.abs(slope - G[q][best]) / (Math.abs(slope) + 0.01));
    }
  }
  assert.ok(used > 50, 'too few weights checked: ' + used);
  assert.ok(worst < 0.05, 'off by ' + worst);
  return used + ' weights, worst ' + (100 * worst).toFixed(2) + '%';
});

// one small data set for the rest
const gather = (split, n, games) => { const rs = []; D.make(split, 31, 0, n, games, { k: 6, label: 0.5 }, r => rs.push(...r)); return D.wrap(rs, rs.length, { k: 6, split }); };
let train, val, real;
t('tiny training run: learns on held-out kingdoms what a run with shuffled labels does not', () => {
  train = gather('train', 10, 4); val = gather('val', 4, 3);
  const fit = d => { const T = new Trainer({ h1: 32, h2: 16, epochs: 20, batch: 32, seed: 4 }).fit(d); const net = new Net(T.file()); return { T, net, e: evaluate(val, x => net.run(x), [0]) }; };
  real = fit(train); const fake = fit(shuffled(train, 5)), s = scoresOnly(train, val);
  const says = e => 'buys R2 ' + e.buyR2.toFixed(3) + ', which card ' + e.pickR2.toFixed(3) + ', value error ' + e.valueRmse.toFixed(3) + ', result log loss ' + e.resultLogLoss.toFixed(3);
  const note = train.n + ' / ' + val.n + ' positions; real: ' + says(real.e) + '; shuffled: ' + says(fake.e) + '; scores only ' + s.toFixed(3);
  assert.ok(real.e.buyR2 > 0.05, note); assert.ok(fake.e.buyR2 < 0.02, note);
  // knowing WHICH card, not only that leaving the plan costs something (over 4 training seeds: 0.055 to 0.065, shuffled -0.018 to -0.003)
  assert.ok(real.e.pickR2 > 0.03, note); assert.ok(fake.e.pickR2 < 0.02, note);
  assert.ok(real.e.valueRmse < fake.e.valueRmse - 0.03, note);
  return note;
});
t('the playing code gives the trainer\'s numbers, in real games', () => {
  const { T, net } = real; let worst = 0, n = 0;
  const differ = other => { worst = 0; n = 0; const spy = { run: x => { const a = other.run(x), o = T.forward(x, 0); n++;
    for (let j = 0; j < X.ACTS; j++) worst = Math.max(worst, Math.abs(a.d[j] - o[j] * 0.1)); worst = Math.max(worst, Math.abs(a.v - 1 / (1 + Math.exp(-o[X.ACTS])))); return a; } };
    for (const k of KS) play(k, [P.netBot(k, spy, 0.01), P.plain(K.hardPlans(k)[0])], 21); return worst; };
  const same = differ(net), count = n; assert.ok(count > 15); assert.ok(same < 1e-5, 'off by ' + same);
  // planted: every input read one place off
  const f = T.file(), bad = new Net(f); bad.w1.copyWithin(bad.sizes[1], 0);
  assert.ok(differ(bad) > 1e-3, 'a damaged weights file was not noticed');
  const other = Object.assign({}, f, { names: 1 }); assert.throws(() => new Net(other), /other inputs/);
  return count + ' positions, worst ' + same.toExponential(1);
});
t('interval counts kingdoms, not games; pooled results refuse a kingdom counted twice', () => {
  const s = summary([{ pairs: 50, sum: 30 }, { pairs: 50, sum: 20 }, { pairs: 50, sum: 30 }, { pairs: 50, sum: 20 }]);
  assert.strictEqual(s.share, 0.5); assert.ok(Math.abs(s.half - 1.96 * 0.11547 / 2) < 1e-4);
  const r = { a: 'x', b: 'hard', split: 'final', seed: 1, pairs: 2, look: 1, checked: 1, asked: 0, changed: 0, rows: [{ i: 0, pairs: 2, sum: 2 }, { i: 1, pairs: 2, sum: 1.9 }] };
  assert.strictEqual(merge([r])[0].passes, true); assert.throws(() => merge([r, r]), /twice/); assert.throws(() => merge([r], 3), /expected 3/);
});
t('live Hard: the files of a207356, the same plan as the frozen Hard except with Gardens and Workshop', () => {
  const L = require(T0 + '/live.js'), blob = f => { const s = fs.readFileSync(T0 + '/live/' + f + '.js', 'utf8').replace(/\r\n/g, '\n'); return crypto.createHash('sha1').update('blob ' + Buffer.byteLength(s) + '\0' + s).digest('hex').slice(0, 12); };
  assert.deepStrictEqual([blob('sim'), blob('strength-data')], ['2c8dd650274b', 'ff9d9d4e3a70']);
  assert.ok(require(T0 + '/live/bots.js') === B && require(T0 + '/live/engine.js') === E);
  for (let i = 0; i < 6; i++) { const k = K.grouped('rest', 'val', 9410, i); assert.deepStrictEqual(L.liveBot(k), P.hardBot(k)); }
  for (let i = 0; i < 3; i++) { const k = K.grouped('both', 'val', 9410, i), b = L.liveBot(k); assert.strictEqual(b.id, 'gardens:Workshop'); assert.strictEqual(b.look, false); assert.notDeepStrictEqual(b.buy, P.hardBot(k).buy); }
});
t('the hybrid: whole games of live Hard with Gardens and Workshop, of the net everywhere else', () => {
  const L = require(T0 + '/live.js'), net = require(T0 + '/net.js').load(T0 + '/nets/round1.json'), same = (k, a, b) => [1, 2, 3].filter(s => JSON.stringify(play(k, [a, P.hardBot(k)], s).result) === JSON.stringify(play(k, [b, P.hardBot(k)], s).result)).length;
  const both = K.grouped('both', 'val', 9411, 0), rest = K.grouped('rest', 'val', 9411, 0), h = k => L.hybridBot(k, net, 0.02);
  assert.strictEqual(same(both, h(both), L.liveBot(both)), 3); assert.ok(!h(both).decide); assert.ok(same(both, h(both), P.netBot(both, net, 0.02)) < 3);
  assert.strictEqual(same(rest, h(rest), P.netBot(rest, net, 0.02)), 3); assert.ok(h(rest).decide); assert.ok(same(rest, h(rest), L.liveBot(rest)) < 3);
});
t('the hybrid\'s first bar: every kingdom once, against both the same ones; the verdict catches no difference and mixed-up kingdoms', () => {
  const J = require(T0 + '/job.js'), { six } = require(T0 + '/hybrid-verdict.js'), { SIX, maker } = require(T0 + '/arena.js'), H = J.HYBRID.six, run = J.parts({ step: 'hy-six' })[0].run, arg = (a, n) => a[a.indexOf(n) + 1];
  for (const b of ['live', J.HYBRID.net]) { const seen = []; for (const a of run.filter(x => arg(x, '--b') === b)) { assert.strictEqual(arg(a, '--seed'), String(H.seed)); for (let i = +arg(a, '--from'); i < +arg(a, '--to'); i++) seen.push(i); } assert.deepStrictEqual(seen.sort((x, y) => x - y), Array.from({ length: H.kingdoms }, (_, i) => i)); }
  for (const id of SIX) for (let i = 0; i < 20; i++) { const k = K.grouped('rest', 'val', H.seed, i, maker(id).needs); assert.ok(maker(id).needs.every(c => k.includes(c)) && !(k.includes('Gardens') && k.includes('Workshop')) && K.splitOf(k) === 'val'); }
  const fake = (b, shift, k0) => SIX.map(id => ({ a: id, b, split: 'val-rest', seed: H.seed, look: 1, pairs: H.pairs, checked: 1, asked: 0, changed: 0, rows: Array.from({ length: H.kingdoms }, (_, i) => ({ i, pairs: 2, sum: 0.6 + 0.3 * (i % 3) - shift * (i % 2 ? 0.2 : 0.1), k: k0 + i })) }));
  assert.strictEqual(six(fake('live', 0, 'k').concat(fake(J.HYBRID.net, 0, 'k')), H).pass, false); assert.strictEqual(six(fake('live', 0, 'k').concat(fake(J.HYBRID.net, 1, 'k')), H).pass, true); assert.strictEqual(six(fake('live', 0, 'k').concat(fake(J.HYBRID.net, -1, 'k')), H).pass, false);
  assert.throws(() => six(fake('live', 0, 'k').concat(fake(J.HYBRID.net, 1, 'q')), H), /same kingdoms/); assert.throws(() => six(fake('live', 0, 'k'), H), /0 results/);
  for (const [step, n] of [['hy-final', 1200], ['hy-holes', 24]]) { const ps = J.parts({ step }), seen = []; assert.strictEqual(ps.length, 3); for (const a of [].concat(...ps.map(p => p.run))) { assert.strictEqual(arg(a, '--group'), 'rest'); for (let i = +arg(a, '--from'); i < +arg(a, '--to'); i++) seen.push(i); } assert.deepStrictEqual(seen.sort((x, y) => x - y), Array.from({ length: n }, (_, i) => i)); }
});
console.log(passed + ' passed');
