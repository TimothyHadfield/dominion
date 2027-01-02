/* The Expert's thinking: Hard, except that before the endgame a small trained network may pick another buy (docs/expert-level.md).
   Runs in js/expert-worker.js and in the node tests, never in the page. It is handed a "table" (js/expert.js): what the seat may
   know, nothing else. The network's inputs and sums are those of tools/net/encode.js and net.js on branch neural-computer; the
   weights only fit these inputs, so nothing here may change without training and measuring again (tests/expert.test.js). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./cards.js'), require('./engine.js'), require('./bots.js'), require('./odds.js'));
  else root.DomExpertBrain = factory(root.DomCards, root.DomEngine, root.DomBots, root.DomOdds);
})(typeof self !== 'undefined' ? self : this, function (Cards, Engine, Bots, Odds) {
  'use strict';
  const { CARDS, is } = Cards;
  const MARGIN = 0.02;      // the network's buy must be worth this much more (win share) than the plan's
  const D_SCALE = 0.1;

  // ---- what the network sees
  const LIST = Cards.BASICS.concat(Cards.pool(2, 'base')), N = LIST.length, NONE = N, ACTS = N + 1, IDX = {};
  LIST.forEach((c, i) => { IDX[c] = i; });
  const COINS = LIST.map(c => CARDS[c].coin || 0), plus = (c, k) => (CARDS[c].plus && CARDS[c].plus[k]) || 0;
  const SCALARS = [8, 2, 20, 20, 20, 12, 1, 2, 2, 20, 20, 10, 10, 20, 20, 25, 25, 50, 100, 100, 100, 3, 3, 6, 4, 3, 3, 6, 4];
  const SCALE = [].concat(LIST.map(() => 10), LIST.slice(7).map(() => 1), LIST.map(() => 4), LIST.map(() => 3), LIST.map(() => 4), LIST.map(() => 1),
    LIST.concat([0]).map(() => 1), LIST.map(() => 4), SCALARS);
  const SIZE = SCALE.length;

  function tally(lists) {
    const n = new Uint8Array(N), m = {};
    for (const a of lists) for (const c of a) n[IDX[c]]++;
    for (let i = 0; i < N; i++) if (n[i]) m[LIST[i]] = n[i];
    return m;
  }
  function choices(g, planMove) {
    const out = [];
    for (let i = 0; i < N; i++) {
      const c = LIST[i];
      if (!(g.supply[c] > 0) || g.cost(c) > g.coins) continue;
      if (c === 'Curse' || (c === 'Copper' && g.supply.Gardens == null)) { if (c !== planMove) continue; }
      out.push(i);
    }
    out.push(NONE);
    return out;
  }
  const clamp = x => (x > 127 ? 127 : x < -127 ? -127 : Math.round(x));
  function deckFacts(m) {
    let n = 0, coin = 0, term = 0, extra = 0, cards = 0, coins = 0;
    for (const c in m) {
      const k = m[c]; n += k; coin += k * COINS[IDX[c]];
      if (is(c, 'Action')) {
        if (!Bots.NON_TERMINAL.has(c)) term += k;
        extra += k * Math.max(0, plus(c, 'actions') - 1); cards += k * plus(c, 'cards'); coins += k * plus(c, 'coins');
      }
    }
    return { n, coin, term, extra, cards, coins };
  }
  function encode(g, p, plan, planMove, can) {
    const x = new Int8Array(SIZE), riv = g.players[(p.i + 1) % g.n];
    const mine = tally([p.draw, p.hand, p.discard, p.play]), draw = tally([p.draw]), rival = tally([riv.draw, riv.hand, riv.discard, riv.play]);
    let at = 0;
    for (let i = 0; i < N; i++) { const s = g.supply[LIST[i]]; x[at + i] = s == null ? 0 : clamp(s); } at += N;
    for (const c of g.kingdom) x[at + IDX[c] - 7] = 1; at += N - 7;
    for (const c in mine) x[at + IDX[c]] = clamp(mine[c]); at += N;
    for (const c in draw) x[at + IDX[c]] = clamp(draw[c]); at += N;
    for (const c in rival) x[at + IDX[c]] = clamp(rival[c]); at += N;
    for (const i of can) if (i < N) x[at + i] = 1; at += N;
    x[at + (planMove == null ? NONE : IDX[planMove])] = 1; at += ACTS;
    for (const r of plan.buy) { const i = at + IDX[r.card]; x[i] = Math.max(x[i], Math.min(8, r.upTo == null ? 8 : r.upTo)); } at += N;
    const a = deckFacts(mine), b = deckFacts(rival), myVp = g.vp(p), rivVp = g.vp(riv), rest = {};
    let empty = 0, low = 0;
    for (const c in g.supply) { if (g.supply[c] === 0) empty++; else if (g.supply[c] <= 2) low++; }
    for (const c in mine) { const k = mine[c] - (draw[c] || 0); if (k) rest[c] = k; }
    const next = Odds.nextHand(draw, rest, 5).dist;
    const vals = [g.coins, g.buys, g.round, myVp, rivVp, myVp - rivVp, p.turns - riv.turns, empty, low, a.n, b.n, p.draw.length, riv.draw.length,
      a.coin, b.coin, 25 * a.coin / Math.max(1, a.n), 25 * b.coin / Math.max(1, b.n), 10 * Odds.mean(next), 100 * Odds.atLeast(next, 5), 100 * Odds.atLeast(next, 6), 100 * Odds.atLeast(next, 8),
      a.term, a.extra, a.cards, a.coins, b.term, b.extra, b.cards, b.coins];
    for (let i = 0; i < vals.length; i++) x[at + i] = clamp(vals[i]);
    if (at + vals.length !== SIZE) throw new Error('expert: wrong number of inputs');
    return x;
  }

  // ---- the network: inputs -> 256 -> 128 -> one number for each buy (and one that isn't used here)
  function bytes(b64) {
    if (typeof Buffer !== 'undefined') { const b = Buffer.from(b64, 'base64'); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); }
    const s = atob(b64), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u.buffer;
  }
  class Net {
    constructor(f) {
      const [a, b, c, d] = f.sizes, raw = bytes(f.w), w = new Float32Array(raw.byteLength % 4 ? 0 : raw);
      if (a !== SIZE || d !== ACTS + 1 || w.length !== a * b + b + b * c + c + c * d + d) throw new Error('expert: the weights do not fit');
      for (let i = 0; i < w.length; i++) if (!(Math.abs(w[i]) < 1e6)) throw new Error('expert: the weights are damaged');
      this.sizes = f.sizes; let at = 0; const cut = n => w.subarray(at, at += n);
      this.w1 = cut(a * b); this.b1 = cut(b); this.w2 = cut(b * c); this.b2 = cut(c); this.w3 = cut(c * d); this.b3 = cut(d);
      this.h1 = new Float32Array(b); this.h2 = new Float32Array(c);
    }
    run(x) {
      const [a, b, c, d] = this.sizes, { w1, w2, w3, h1, h2 } = this, out = new Float32Array(d), diff = new Float32Array(ACTS);
      h1.set(this.b1); h2.set(this.b2); out.set(this.b3);
      for (let i = 0; i < a; i++) { if (x[i] === 0) continue; const s = x[i] / SCALE[i], o = i * b; for (let j = 0; j < b; j++) h1[j] += s * w1[o + j]; }
      for (let i = 0; i < b; i++) { const s = h1[i]; if (s <= 0) continue; const o = i * c; for (let j = 0; j < c; j++) h2[j] += s * w2[o + j]; }
      for (let i = 0; i < c; i++) { const s = h2[i]; if (s <= 0) continue; const o = i * d; for (let j = 0; j < d; j++) out[j] += s * w3[o + j]; }
      for (let j = 0; j < ACTS; j++) diff[j] = out[j] * D_SCALE;
      return diff;
    }
  }

  // ---- the table as a game the rules and Hard can read. The rival's unseen cards lie in alphabetical order: nobody knows better.
  function game(t) {
    const g = Object.create(Engine.Game.prototype), me = t.seat;
    Object.assign(g, { ed: t.ed, n: 2, kingdom: t.kingdom, supply: t.supply, startProvinces: t.startProvinces, maxRounds: t.maxRounds, first: t.first, cur: t.cur, round: t.round, phase: t.phase,
      actions: t.actions, buys: t.buys, coins: t.coins, costOff: t.costOff, merchants: t.merchants, silverDone: t.silverDone, playedN: t.playedN, trash: t.trash, quiet: true, log: [], turns: [], over: false,
      setup: { seed: 0 } });   // the real seed is never told
    const r = t.rival, u = r.unseen;
    const mine = { i: me, name: '', bot: null, hand: t.hand, draw: t.draw, discard: t.discard, play: t.play, turns: t.turns };
    const riv = { i: 1 - me, name: '', bot: null, hand: u.slice(0, r.hand), draw: u.slice(r.hand, r.hand + r.draw), discard: u.slice(r.hand + r.draw), play: r.play, turns: r.turns };
    g.players = me === 0 ? [mine, riv] : [riv, mine];
    return g;
  }
  const both = k => k.includes('Gardens') && k.includes('Workshop');
  // Hard's own test for "the look-ahead takes over from here" (js/bots.js rollTime)
  function endgame(g) {
    if (g.supply.Province <= Math.round(Bots.ROLL.prov * g.startProvinces / 8)) return true;
    let low = 0;
    for (const k in g.supply) if (g.supply[k] <= 2) low++;
    return low >= 2;
  }
  /** The answer to the question on the table: what this seat's computer would say. */
  function decide(t, net) {
    const g = game(t), p = g.players[t.seat], plan = t.plan;
    p.bot = plan;
    if (t.req.kind !== 'buy' || both(g.kingdom) || endgame(g)) return Bots.decide(t.req, g, p);   // with Gardens and Workshop it is Hard
    const move = Bots.chooseBuy(Object.assign({}, plan, { smart: true, look: false }), g, p) || null, can = choices(g, move);
    if (can.length < 2) return move;
    const d = net.run(encode(g, p, plan, move, can)), m = move == null ? NONE : IDX[move];
    let best = m, bv = MARGIN;
    for (const i of can) if (i !== m && d[i] > bv) { bv = d[i]; best = i; }
    return best === NONE ? null : LIST[best];
  }
  return { Net, decide, SIZE, MARGIN };
});
