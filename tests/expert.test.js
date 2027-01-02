// The Expert level's files (docs/expert-level.md). node tests/expert.test.js
// BRAIN / PAGE = another copy of js/expert-brain.js / js/expert.js (tools/expert-faults.js hands in broken ones).
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const C = require('../js/cards.js'), E = require('../js/engine.js'), B = require('../js/bots.js'), S = require('../js/sim.js');
const brain = require(process.env.BRAIN || '../js/expert-brain.js'), X = require(process.env.PAGE || '../js/expert.js');
const file = path.join(__dirname, '../data/expert-net.json'), net = new brain.Net(JSON.parse(fs.readFileSync(file, 'utf8')));
const GAMES = require('./data/expert-games.json'), wire = x => JSON.parse(JSON.stringify(x)), wait = ms => new Promise(f => setTimeout(f, ms));
let passed = 0; const tests = [], t = (name, f) => tests.push([name, f]);

// a game where `seat` is asked like a person, the other one is a computer
const deal = (k, seed, seat, other, more) => { const players = [0, 1].map(i => ({ name: 'P' + i, bot: i === seat ? null : other })); return E.newGame(Object.assign({ seed, kingdom: k, edition: 2, players, maxRounds: 80, first: 0 }, more)); };
const kingdom = (r, must) => { const k = must.slice(), rest = C.pool(2, 'base').filter(c => !k.includes(c)); while (k.length < 10) k.push(rest.splice(Math.floor(r() * rest.length), 1)[0]); return k; };

t('the same answers as the tested computer, game for game, through the real messages', () => {
  let n = 0, changed = 0;
  for (const q of GAMES) {
    let st = deal(q.kingdom, q.seed, q.seat, q.hard); const got = [];
    while (!E.materialize(st).over) { const g = E.materialize(st), a = brain.decide(wire(X.table(g, q.seat, q.plan)), net); assert.deepStrictEqual(a === undefined ? null : a, q.answers[got.length], 'game ' + q.seed + ', answer ' + got.length); got.push(a); st = E.apply(st, { seat: q.seat, answer: a === undefined ? null : a }); }
    assert.strictEqual(got.length, q.answers.length); assert.deepStrictEqual(wire(E.materialize(st).result), q.result); n += got.length; changed += q.changed;
  }
  assert.ok(n > 800 && changed > 30); return n + ' answers in ' + GAMES.length + ' games, ' + changed + ' of them the network\'s own';
});
t('its plan is the one Hard finds on the site', () => { for (const i of [0, 7]) assert.deepStrictEqual(wire(S.hardFor(S.findBest(GAMES[i].kingdom).ranked[0].strat, 2)), GAMES[i].plan); });
t('every kind of question: answered from the message as from the whole table', () => {
  const kinds = new Set(); let n = 0;
  for (const card of C.pool(2, 'base')) for (let s = 0; s < 3; s++) {
    const r = E.mulberry32(s + 31 * card.length + card.charCodeAt(1)), k = kingdom(r, card === 'Militia' ? ['Militia', 'Moat'] : [card, 'Militia', 'Bandit']), plan = S.hardFor(S.withCard(card, 3, true), 2), rival = S.withCard(s ? 'Militia' : k.includes('Bandit') ? 'Bandit' : 'Militia', 2);
    let st = deal(k, 400 + s, s % 2, rival);
    while (!E.materialize(st).over) {
      const g = E.materialize(st), p = g.players[s % 2], req = g.pending, a = brain.decide(wire(X.table(g, s % 2, plan)), net);
      if (req.kind !== 'buy') { p.bot = plan; let b = B.decide(req, g, p); p.bot = null; if (b === undefined) b = null; assert.deepStrictEqual(a === undefined ? null : a, b, card + ' ' + req.kind + '/' + req.reason); kinds.add(req.kind + '/' + (req.reason || '')); n++; }
      st = E.apply(st, { seat: s % 2, answer: a === undefined ? null : a });
    }
  }
  assert.ok(kinds.size >= 15, [...kinds].join(' ')); return n + ' questions of ' + kinds.size + ' kinds';
});
// what a seat can't see, changed: both draw piles shuffled, the rival's unseen cards dealt again, another seed
const hide = (g, seat, r) => {
  const mix = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }, p = g.players[seat], q = g.players[1 - seat], all = mix(q.hand.concat(q.draw, q.discard)), h = q.hand.length, d = q.draw.length;
  const z = Object.create(Object.getPrototypeOf(g)); Object.assign(z, g, { setup: Object.assign({}, g.setup, { seed: 123456 }), players: g.players.slice(), log: [], turns: [] });
  z.players[seat] = Object.assign({}, p, { draw: mix(p.draw.slice()) }); z.players[1 - seat] = Object.assign({}, q, { hand: all.slice(0, h), draw: all.slice(h, h + d), discard: all.slice(h + d) }); return z;
};
const spots = each => { const r = E.mulberry32(5); let n = 0; for (const q of GAMES.slice(0, 12)) { let st = deal(q.kingdom, q.seed, q.seat, q.hard); for (const a of q.answers) { const g = E.materialize(st); each(g, hide(g, q.seat, r), q); n++; st = E.apply(st, { seat: q.seat, answer: a }); } } return n; };
t('no hidden card and no seed in any message; planted peeks are caught', () => {
  const same = tab => { let bad = 0; const n = spots((g, z, q) => { if (JSON.stringify(tab(g, q.seat, q.plan)) !== JSON.stringify(tab(z, q.seat, q.plan))) bad++; }); return [n, bad]; };
  const [n, bad] = same(X.table); assert.strictEqual(bad, 0);
  for (const [what, peek] of [['rival hand', (g, s) => g.players[1 - s].hand.slice().sort()], ['own next card', (g, s) => g.players[s].draw[g.players[s].draw.length - 1]], ['rival next card', (g, s) => g.players[1 - s].draw[0]], ['seed', g => g.setup.seed]])
    assert.ok(same((g, s, plan) => Object.assign({ peek: peek(g, s) }, X.table(g, s, plan)))[1] > 20, 'a planted peek was missed: ' + what);
  return n + ' messages';
});
t('it plays only 2 players, 2nd edition, cards of the base set', () => {
  const k = GAMES[0].kingdom, first = C.pool(1).find(c => !C.pool(2).includes(c)), intrigue = C.pool(2, 'both').find(c => !C.pool(2, 'base').includes(c));
  assert.ok(X.can(k, 2, 1)); assert.ok(!X.can(k, 2, 2)); assert.ok(!X.can(k, 2, 3)); assert.ok(!X.can(k, 1, 1)); assert.ok(!X.can(k.slice(1).concat(intrigue), 2, 1)); assert.ok(!X.can(k.slice(1).concat(first), 2, 1));
});
t('damaged or wrong weights are refused', () => {
  const f = JSON.parse(fs.readFileSync(file, 'utf8')); assert.throws(() => new brain.Net(Object.assign({}, f, { w: f.w.slice(0, -400) })), /expert/); assert.throws(() => new brain.Net(Object.assign({}, f, { sizes: [286].concat(f.sizes.slice(1)) })), /fit/);
  const w = Buffer.from(f.w, 'base64'); w.writeFloatLE(NaN, 4000); assert.throws(() => new brain.Net(Object.assign({}, f, { w: w.toString('base64') })), /damaged/);
  assert.ok(fs.statSync(file).size + ['expert', 'expert-brain', 'expert-worker'].reduce((s, x) => s + fs.statSync(path.join(__dirname, '../js', x + '.js')).size, 0) < 1e6, 'over 1 MB');
});

// ---- the page side with pretend workers: act(message, reply) says what each worker does
const q0 = GAMES[0], g0 = () => E.materialize(deal(q0.kingdom, q0.seed, q0.seat, q0.hard)), LIM = { answer: 200, piece: 200, load: 600 };
function rig(act, limits, hidden) {
  const log = { made: 0, killed: 0 };
  const x = X.create(() => { const no = ++log.made, w = { dead: false, terminate() { this.dead = true; log.killed++; }, postMessage(m) { m = wire(m); setTimeout(() => { if (!w.dead) act(m, d => { if (!w.dead) w.onmessage({ data: Object.assign({ id: m.id }, d) }); }, no, w); }, 1); } }; return w; }, Object.assign({}, LIM, limits), hidden || (() => false));
  return Object.assign(log, { x, go: () => x.choose(g0(), q0.seat, q0.plan) });
}
const good = (m, reply) => reply(m.load ? {} : { answer: brain.decide(m.table, net) }), fails = (p, re) => assert.rejects(p, re);
t('a good worker: loaded once, its answers come through', async () => { const r = rig(good); await r.x.load(); assert.ok(r.x.ready); assert.deepStrictEqual(await r.go(), q0.answers[0]); await r.go(); assert.strictEqual(r.made, 1); assert.strictEqual(r.killed, 0); });
t('one failure is tried again quietly with a new worker, a second one is an error, and the next try starts afresh', async () => {
  for (const break1 of [(m, reply) => reply({ error: 'boom' }), () => {}, (m, reply, no, w) => w.onerror({ message: 'boom' }), (m, reply) => reply(m.load ? {} : { answer: 'Colony' })]) {
    const once = rig((m, reply, no, w) => (no === 1 ? break1 : good)(m, reply, no, w)); assert.deepStrictEqual(await once.go(), q0.answers[0]); assert.strictEqual(once.made, 2);
    let fixed = false; const r = rig((m, reply, no, w) => (fixed ? good : break1)(m, reply, no, w)); await fails(r.go(), /boom|no answer|legal/); assert.strictEqual(r.made, 2); assert.ok(!r.x.ready); fixed = true; assert.deepStrictEqual(await r.go(), q0.answers[0]);
  }
  const none = X.create(() => { throw new Error('no workers here'); }, LIM, () => false); await fails(none.load(), /no workers/);
});
t('loading: pieces keep it alive, silence ends it, and there is an end to it all in all', async () => {
  const slow = rig((m, reply) => { if (!m.load) return good(m, reply); for (let i = 1; i < 4; i++) setTimeout(() => reply({ more: true }), 100 * i); setTimeout(() => reply({}), 400); }); await slow.x.load(); assert.strictEqual(slow.made, 1);
  const drip = rig((m, reply) => { const h = setInterval(() => reply({ more: true }), 50); setTimeout(() => clearInterval(h), 3000); }), t0 = Date.now(); await fails(drip.x.load(), /no answer/); assert.ok(Date.now() - t0 > 1000, 'too early'); assert.ok(Date.now() - t0 < 3000, 'too late'); assert.strictEqual(drip.made, 2);
});
t('only time in sight counts', async () => {
  let hid = true, out = ''; const r = rig(() => {}, {}, () => hid); r.go().catch(e => { out = e.message; }); await wait(900); assert.strictEqual(out, ''); assert.strictEqual(r.made, 1); hid = false; await wait(900); assert.ok(/no answer/.test(out));
  global.document = { hidden: true }; const own = X.create(() => ({ terminate() {}, postMessage() {} }), LIM); out = ''; own.load().catch(e => { out = e.message; }); await wait(800); delete global.document; assert.strictEqual(out, '', 'the page itself is not asked if it is hidden'); own.stop();
});
t('stop: the answer nobody waits for is dropped, not tried again', async () => { const r = rig((m, reply) => { if (m.load) reply({}); }); const p = r.go(); await wait(40); r.x.stop(); await fails(p, /stopped/); await wait(40); assert.strictEqual(r.made, 1); assert.strictEqual(r.killed, 1); });

(async () => {
  for (const [name, f] of tests) { const t0 = Date.now(); try { const n = await f(); passed++; console.log('ok   ' + name + (n ? '  (' + n + ')' : '') + '  ' + (Date.now() - t0) + ' ms'); } catch (e) { process.exitCode = 1; console.error('FAIL ' + name + '\n  ' + String(e.message).slice(0, 400)); if (process.env.BRAIN || process.env.PAGE) break; } }
  console.log(passed + ' passed'); process.exit();
})();
