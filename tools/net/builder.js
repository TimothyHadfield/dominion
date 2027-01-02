// "The builder": a rival that plays like a good person who builds engines (docs/neural-computer-plan.md, "THE ENGINE RIVAL").
//   1. For a kingdom it looks for its own engine: a buying list with Villages kept in step with the cards that need them.
//      Lists that don't really run an engine (fewer than MIN_ACTS Actions a turn from turn 8 on) are not allowed.
//   2. In the game it doesn't follow the list blindly: every buy, and every Action where there is a real choice, is picked by
//      playing the rest of the game out many times and taking what wins most often.
// Fair: its futures see only what a person sees (own draw pile shuffled, the rival's unseen cards dealt again, no seed), and the
// rival in them is Hard's plain plan: it doesn't know it may be facing the network.
'use strict';
const E = require('./frozen/engine.js'), B = require('./frozen/bots.js'), C = require('./frozen/cards.js'), K = require('./kingdoms.js');
const { CARDS, is } = C, rng = E.mulberry32, MIN_ACTS = 2.5;
const VILLAGE = { Village: 1, Festival: 1, 'Throne Room': 0.5 };   // how many more terminals each one carries
const TERMINAL = c => is(c, 'Action') && !B.NON_TERMINAL.has(c);
const DRAW = ['Council Room', 'Smithy', 'Witch', 'Library', 'Moat'];
const FREE = ['Village', 'Festival', 'Laboratory', 'Market', 'Merchant', 'Poacher', 'Sentry', 'Harbinger'];   // playing one never costs an Action
const has = (h, c) => h.indexOf(c) >= 0;
const shuf = (a, r) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; };

// ---- the list. A rule: {card, upTo, turn (not before), prov (only when so few are left), room (a terminal: only while Villages carry it), need (a Village: only when terminals ask for it), till (not after this turn), minDeck, minMoney}
function buyByList(list, g, p) {
  const m = B.deckCounts(p); let t = 0, v = 0;
  for (const c in m) { if (c === '__total') continue; if (TERMINAL(c) && c !== 'Chapel') t += m[c]; if (VILLAGE[c]) v += m[c] * VILLAGE[c]; }
  let empty = 0; for (const c in g.supply) if (!g.supply[c]) empty++;
  let opp = -99; for (const o of g.players) if (o !== p) opp = Math.max(opp, g.vp(o));
  const mine = g.vp(p);
  for (const r of list) {
    const c = r.card, left = g.supply[c];
    if (!(left > 0) || CARDS[c].cost > g.coins) continue;
    if (r.upTo != null && (m[c] || 0) >= r.upTo) continue;
    if (r.turn != null && p.turns < r.turn && g.supply.Province > 5) continue;
    if (r.prov != null && g.supply.Province > r.prov) continue;
    if (r.minDeck != null && m.__total < r.minDeck) continue;
    if (r.minMoney != null && (m.Copper || 0) + 2 * (m.Silver || 0) + 3 * (m.Gold || 0) < r.minMoney) continue;
    if (r.till != null && p.turns > r.till) continue;
    if (r.room != null && t >= v + 1 + r.room) continue;
    if (r.need != null && v >= t + r.need) continue;
    if (((c === 'Province' && left === 1) || (left === 1 && empty >= 2)) && mine + (CARDS[c].vp || 0) < opp) continue;   // never end a lost game
    return c;
  }
  return null;
}
// ---- how it plays its cards when it follows habit: in its futures, and where there is nothing to choose
function habit(g, p) {
  const h = p.hand, at = c => h.indexOf(c);
  const terms = h.filter(TERMINAL), draw = DRAW.find(c => has(h, c));
  if (has(h, 'Throne Room') && !draw && has(h, 'Laboratory')) return at('Throne Room');
  for (const c of FREE) if (has(h, c)) return at(c);
  if (has(h, 'Cellar') && h.some(c => c === 'Curse' || (is(c, 'Victory')))) return at('Cellar');
  if (has(h, 'Throne Room') && terms.length) return at('Throne Room');
  if (has(h, 'Cellar') && g.actions > 1) return at('Cellar');
  if (!terms.length) return -1;
  if (draw && (p.draw.length + p.discard.length) > 0 && !(draw === 'Library' && h.length > 7)) return at(draw);
  const q = B.decide({ kind: 'action' }, g, p); return q;
}
function throne(g, p) {
  const h = p.hand, others = h.filter(TERMINAL).length;
  const order = (g.actions === 0 && others >= 2 ? ['Festival', 'Village'] : []).concat(['Council Room', 'Witch', 'Smithy', 'Laboratory', 'Militia', 'Market', 'Festival', 'Bandit', 'Sentry', 'Poacher', 'Merchant', 'Village', 'Moat']);
  for (const c of order) if (has(h, c)) return [h.indexOf(c)];
  return B.decide({ kind: 'pickHand', reason: 'throne', min: 0, max: 1 }, g, p);
}
function follow(list, req, g, p) {
  if (req.kind === 'buy') return buyByList(list, g, p);
  if (req.kind === 'action') return habit(g, p);
  if (req.reason === 'throne') return throne(g, p);
  if (req.kind === 'gain' && (req.maxCost != null)) {   // Workshop, Remodel, Artisan: what the list wants for that money
    const c = buyByList(list.filter(r => is(r.card, req.filter || r.card) || !req.filter), Object.assign(Object.create(g), { coins: req.maxCost }), p);
    if (c && g.gainOptions(req).indexOf(c) >= 0) return c;
  }
  return B.decide(req, g, p);
}

// ---- futures: a copy of the game that goes on from the middle of my turn
class Future extends E.Game {
  advance(ans) {
    let r = this.gen.next(ans);
    while (!r.done) { const q = r.value, p = this.players[q.player], b = p.bot; let a = b.list ? follow(b.list, q, this, p) : B.decide(q, this, p); if (a === undefined) a = null; r = this.gen.next(a); }
    return null;
  }
  *rest(p, first) {   // the rest of this turn, starting with `first`, then the game
    let now = first; this.rec = { played: [], bought: [], suggest: [] };
    if (this.phase === 'action') {
      while (this.actions > 0 && p.hand.some(c => is(c, 'Action'))) {
        const a = now !== undefined ? now : yield { kind: 'action', player: p.i }; now = undefined;
        if (a === -1 || a == null) break;
        const card = p.hand.splice(a, 1)[0]; p.play.push(card); this.actions--; yield* this.playAction(p, card);
      }
      now = undefined; this.phase = 'buy';
      const tre = p.hand.filter(c => is(c, 'Treasure')); p.hand = p.hand.filter(c => !is(c, 'Treasure'));
      for (const c of tre) { p.play.push(c); this.coins += CARDS[c].coin; if (c === 'Silver' && !this.silverDone) { this.silverDone = true; this.coins += this.merchants; } }
    }
    while (this.buys > 0) {
      const b = now !== undefined ? now : yield { kind: 'buy', player: p.i }; now = undefined;
      if (b == null || !this.canBuy(b)) break;
      this.coins -= this.cost(b); this.buys--; this.gain(p, b);
    }
    p.discard.push(...p.hand, ...p.play); p.hand = []; p.play = []; this.costOff = 0; this.drawCards(p, 5);
    if (!this.endReached()) { this.cur = (this.cur + 1) % this.n; if (this.cur === this.first) this.round++; if (this.round <= this.maxRounds) { yield* this.main(); return; } }
    this.finish();
  }
}
function future(g, p, list, rival, first, seed) {
  const r = rng(seed), s = Object.create(Future.prototype);
  Object.assign(s, { ed: g.ed, rand: r, n: g.n, quiet: true, maxRounds: g.maxRounds, kingdom: g.kingdom, supply: Object.assign({}, g.supply), startProvinces: g.startProvinces, trash: [], log: [], turns: [], advisor: null, first: g.first,
    cur: g.cur, round: g.round, phase: g.phase, actions: g.actions, buys: g.buys, coins: g.coins, merchants: g.merchants, silverDone: g.silverDone, costOff: g.costOff || 0, playedN: g.playedN, over: false, result: null, pending: null, answered: 0 });
  s.players = g.players.map(o => {
    const q = { i: o.i, name: '', bot: o === p ? { list } : rival, draw: o.draw.slice(), hand: o.hand.slice(), discard: o.discard.slice(), play: o.play.slice(), turns: o.turns };
    if (o === p) shuf(q.draw.sort(), r);
    else { const pool = shuf(q.hand.concat(q.draw, q.discard).sort(), r), h = q.hand.length, d = q.draw.length; q.hand = pool.slice(0, h); q.draw = pool.slice(h, h + d); q.discard = pool.slice(h + d); }
    return q;
  });
  s.gen = s.rest(s.players[p.i], first); s.advance(undefined);
  const w = s.result.winners; return w.indexOf(p.i) >= 0 ? 1 / w.length : 0;
}
// the best of `opts` (the first one is habit): everybody gets 24 futures, the better ones more; habit gives way only to something clearly better
function choose(g, p, list, rival, opts, more) {
  if (opts.length < 2) return opts[0];
  let h = 7; const pub = JSON.stringify([g.supply, p.hand, p.draw.slice().sort(), p.turns, g.phase, g.actions, g.buys, g.coins, g.players[1 - p.i].turns]); for (let i = 0; i < pub.length; i++) h = (Math.imul(h, 31) + pub.charCodeAt(i)) >>> 0;
  const c = opts.map((o, i) => ({ o, i, w: 0, n: 0 })), run = (e, to) => { for (; e.n < to; e.n++) e.w += future(g, p, list, rival, e.o, (h + e.n * 7919) >>> 0); };
  const sort = a => a.sort((x, y) => y.w / y.n - x.w / x.n || x.i - y.i), base = c[0];
  for (const e of c) run(e, 24);
  let top = sort(c.slice()).slice(0, 3); if (!top.includes(base)) top.push(base);
  for (const e of top) run(e, Math.max(24, more >> 2));
  top = sort(top).slice(0, 2); if (!top.includes(base)) top.push(base);
  for (const e of top) run(e, more);
  const best = sort(top)[0]; return best.w / best.n > base.w / base.n + 0.02 ? best.o : base.o;
}
function options(g, p, list) {
  const own = buyByList(list, g, p), out = [own];
  for (const c in g.supply) if (c !== own && c !== 'Curse' && c !== 'Copper' && g.canBuy(c) && !(c === 'Estate' && g.supply.Province > 4) && !(c === 'Silver' && g.coins >= 6)) out.push(c);
  if (own !== null) out.push(null);
  return out;
}
function actions(g, p) {
  const h = p.hand, own = habit(g, p), out = [own], seen = new Set([h[own]]);
  if (own >= 0 && FREE.includes(h[own]) && !has(h, 'Throne Room')) return out;
  h.forEach((c, i) => { if (is(c, 'Action') && !seen.has(c)) { seen.add(c); out.push(i); } });
  if (own !== -1) out.push(-1);
  return out;
}
/** A seat: {list, rival (Hard's plain plan for the kingdom), think (most futures a choice; 0 = habit only)} */
function bot(list, rival, think) {
  const b = { id: 'builder', label: 'builder', buy: [{ card: 'Province' }], stats: { asked: 0, changed: 0 } };
  b.decide = (req, g, p) => {
    const own = follow(list, req, g, p); if (!think || (req.kind !== 'buy' && req.kind !== 'action')) return own;
    const opts = req.kind === 'buy' ? options(g, p, list) : actions(g, p), a = choose(g, p, list, rival, opts, think);
    b.stats.asked++; if (a !== own) b.stats.changed++; return a;
  };
  return b;
}

// ---- looking for the engine of a kingdom: many random lists, the best ones changed step by step; fast games against the quick rivals given
function randomList(k, r) {
  const pick = a => a[Math.floor(r() * a.length)], n = (a, b) => a + Math.floor(r() * (b - a + 1)), x = [], add = (c, o) => { if (k.includes(c) || CARDS[c].cost != null && ['Gold', 'Silver'].includes(c)) x.push([r() + (o.at || 0), Object.assign({ card: c }, o, { at: undefined })]); };
  const draws = DRAW.filter(c => k.includes(c)), main = draws.length ? pick(draws) : null;
  for (const c of draws) if (c === main || r() < 0.3) add(c, { upTo: c === main ? n(2, 5) : n(1, 2), room: n(0, 1) });
  add('Village', { upTo: n(3, 7), need: n(0, 1) }); add('Festival', { upTo: n(1, 5), at: -0.1 }); add('Laboratory', { upTo: n(2, 8), at: -0.3 }); add('Market', { upTo: n(1, 5), at: -0.1 });
  if (r() < 0.8) add('Chapel', { upTo: 1, at: 0.3 }); if (r() < 0.8) add('Sentry', { upTo: n(1, 2), at: -0.3 }); if (r() < 0.5) add('Throne Room', { upTo: n(1, 3) }); if (r() < 0.5) add('Militia', { upTo: 1, room: n(0, 1) });
  for (const c of ['Poacher', 'Merchant', 'Cellar', 'Harbinger']) if (r() < 0.25) add(c, { upTo: n(1, 2), at: 0.3 });
  for (const c of ['Moneylender', 'Remodel', 'Bandit', 'Artisan', 'Mine']) if (r() < 0.2) add(c, { upTo: 1, room: n(0, 1), at: 0.1 });
  add('Gold', { upTo: n(1, 5), at: r() < 0.5 ? -0.3 : 0.3 }); add('Silver', { upTo: n(1, 3), at: 0.4 });
  return [{ card: 'Province', turn: n(6, 13) }, { card: 'Duchy', prov: n(2, 5) }, { card: 'Estate', prov: n(1, 2) }].concat(x.sort((a, b) => a[0] - b[0]).map(e => JSON.parse(JSON.stringify(e[1]))), [{ card: 'Gold', turn: n(8, 14) }]);
}
function change(list, k, r) {
  const m = JSON.parse(JSON.stringify(list)), pick = a => a[Math.floor(r() * a.length)], w = r();
  if (w < 0.5) { const q = pick(m), key = pick(Object.keys(q).filter(x => x !== 'card').concat(['upTo'], r() < 0.3 ? [pick(['turn', 'till'])] : [])); if (q[key] == null) { if (q.card === 'Province') return null; q[key] = key === 'upTo' ? 3 : 4 + Math.floor(r() * 8); } else if (r() < 0.15 && q.card !== 'Province') delete q[key]; else q[key] = Math.max(key === 'room' || key === 'need' ? -1 : 1, q[key] + (r() < 0.5 ? -1 : 1)); } else if (w < 0.75) { const i = 1 + Math.floor(r() * (m.length - 2)), t = m[i]; m[i] = m[i + 1]; m[i + 1] = t; } else if (w < 0.9) { const c = pick(k.filter(c => is(c, 'Action')).concat(['Silver', 'Gold'])); m.splice(1 + Math.floor(r() * m.length), 0, Object.assign({ card: c, upTo: 1 + Math.floor(r() * 3) }, TERMINAL(c) && c !== 'Chapel' ? { room: 0 } : {})); } else m.splice(1 + Math.floor(r() * (m.length - 1)), 1);
  return m;
}
// one fast game: my share, and how many Actions I played a turn from my 8th turn on
class Fast extends E.Game {
  advance(ans) {
    let r = this.gen.next(ans);
    while (!r.done) { const q = r.value, p = this.players[q.player], b = p.bot; let a = b.list ? follow(b.list, q, this, p) : b.decide ? b.decide(q, this, p) : B.decide(q, this, p); if (a === undefined) a = null; r = this.gen.next(a); }
    return null;
  }
}
function fast(k, list, rival, seat, seed) {
  const g = new Fast({ seed, kingdom: k, edition: 2, quiet: true, maxRounds: 60, first: 0, players: [0, 1].map(i => ({ name: '', bot: i === seat ? { list } : rival })) });
  let acts = 0, n = 0; for (const t of g.turns) if (t.seat === seat && t.round >= 8) { acts += t.played.length; n++; }
  const w = g.result.winners; return { w: w.includes(seat) ? 1 / w.length : 0, acts, n };
}
// more games for a list: x keeps the sums, so a list that stays in the race is known better and better
function rate(k, x, rivals, from, to) {
  for (let j = from; j < to; j++) for (const s of [0, 1]) { const q = fast(k, x.list, rivals[j % rivals.length], s, (991 + j * 7919) >>> 0); x.sum += q.w; x.played += q.acts; x.late += q.n; x.games++; }
  x.w = x.sum / x.games; x.acts = x.late ? x.played / x.late : 0; return x;
}
const fresh = list => ({ list, sum: 0, played: 0, late: 0, games: 0, w: 0, acts: 0 });
function engineFor(k, rivals, seed, size) {
  const Z = Object.assign({ random: 600, gens: 40, min: MIN_ACTS, starts: [] }, size), r = rng(seed); let at = 0; const next = n => { const a = at; at += n; return [a, at]; };
  const score = x => (x.acts >= Z.min ? 1 : 0.1) * Math.max(0.001, x.w - 0.25 / Math.sqrt(x.games)), best = a => a.sort((x, y) => score(y) - score(x));   // (half a standard error off: luck counts less)
  const all = (a, n) => { const [p, q] = next(n); for (const x of a) rate(k, x, rivals, p, q); return best(a); };
  let pool = Z.starts.map(fresh); for (let i = 0; i < Z.random; i++) pool.push(fresh(randomList(k, r)));
  pool = all(pool, 6).slice(0, Z.random / 10); pool = all(pool, 24).slice(0, 16); pool = all(pool, 60).slice(0, 10);
  for (let t = 0; t < Z.gens; t++) {
    const kids = []; while (kids.length < 32) { let m = pool[Math.floor(r() * r() * pool.length)].list; for (let i = 1 + Math.floor(r() * 3); i > 0; i--) m = change(m, k, r) || m; kids.push(fresh(m)); }
    const good = all(all(kids, 12).slice(0, 8), 48).slice(0, 4); all(pool, 24); pool = best(pool.concat(good)).slice(0, 10);
  }
  const top = pool.slice(0, 3).map(x => rate(k, fresh(x.list), rivals, 1000000, 1000200));
  return best(top)[0];   // {list, w (400 fast games it hadn't seen, habit only), acts}
}
// ---- kingdoms where good people build engines: a Village, cards that draw, an extra buy. trim = with Chapel or Sentry, no = without
const engineKingdom = (k, trim) => k.includes('Village') && ['Smithy', 'Council Room', 'Laboratory', 'Witch'].some(c => k.includes(c)) && ['Market', 'Festival', 'Council Room'].some(c => k.includes(c)) &&
  (k.includes('Chapel') || k.includes('Sentry')) === (trim === 'trim') && !(k.includes('Gardens') && k.includes('Workshop'));
function kingdoms(split, seed, trim, n) { const out = [], seen = new Set(); for (let i = 0; out.length < n; i++) { const k = K.kingdom(split, seed, i), key = k.slice().sort().join(); if (engineKingdom(k, trim) && !seen.has(key)) { seen.add(key); out.push(k); } } return out; }
module.exports = { bot, engineFor, rate, kingdoms, engineKingdom, MIN_ACTS, Future, future, options, actions, follow };
