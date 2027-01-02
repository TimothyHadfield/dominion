// What the network sees. Two steps on purpose:
//   publicView(g, seat)  copies out of the live game only what that seat may know (the Supply, scores, its own cards
//                        with the draw pile as counts, each rival's deck as counts plus pile sizes);
//   encode(view, plan)   turns that view into whole numbers (Int8). It never gets the game itself.
// Training data stores exactly these numbers and the player computes them with this same file.
// A rival's discard pile is treated as unknown (only the top card shows at the table), like Hard's look 2.
'use strict';
const C = require('./frozen/cards.js');
const B = require('./frozen/bots.js');
const O = require('./frozen/odds.js');
const { CARDS, is } = C;

const ENC_V = 1;
const LIST = C.BASICS.concat(C.pool(2, 'base')); // 7 + 26
const N = LIST.length, NONE = N, ACTS = N + 1;
const IDX = {}; LIST.forEach((c, i) => { IDX[c] = i; });
const KING = LIST.slice(7);
const COINS = LIST.map(c => CARDS[c].coin || 0);
const plus = (c, k) => (CARDS[c].plus && CARDS[c].plus[k]) || 0;

const SCALARS = [['coins', 8], ['buys', 2], ['round', 20], ['myVp', 20], ['rivVp', 20], ['vpDiff', 12], ['extraTurn', 1], ['emptyPiles', 2], ['lowPiles', 2],
  ['myDeck', 20], ['rivDeck', 20], ['myDraw', 10], ['rivDraw', 10],
  // derived: the site's own numbers (money in the deck, next-hand odds, actions against terminals)
  ['myMoney', 20], ['rivMoney', 20], ['myDensity', 25], ['rivDensity', 25], ['handMean', 50], ['p5', 100], ['p6', 100], ['p8', 100],
  ['myTerminals', 3], ['myExtraActions', 3], ['myDrawPower', 6], ['myCoinPower', 4], ['rivTerminals', 3], ['rivExtraActions', 3], ['rivDrawPower', 6], ['rivCoinPower', 4]];
const DERIVED_FROM = 13;
const NAMES = [].concat(LIST.map(c => 'supply ' + c), KING.map(c => 'kingdom ' + c), LIST.map(c => 'mine ' + c), LIST.map(c => 'draw ' + c),
  LIST.map(c => 'rival ' + c), LIST.map(c => 'can ' + c), LIST.concat(['nothing']).map(c => 'plan says ' + c), LIST.map(c => 'plan cap ' + c), SCALARS.map(s => s[0]));
const SCALE = [].concat(LIST.map(() => 10), KING.map(() => 1), LIST.map(() => 4), LIST.map(() => 3), LIST.map(() => 4), LIST.map(() => 1),
  LIST.concat([0]).map(() => 1), LIST.map(() => 4), SCALARS.map(s => s[1]));
const SIZE = NAMES.length;
const DERIVED = NAMES.map((n, i) => i >= SIZE - SCALARS.length + DERIVED_FROM);

function tally(lists) {
  const n = new Uint8Array(N), m = {};
  for (const a of lists) for (const c of a) n[IDX[c]]++;
  // always listed in the same card order: the order cards happen to lie in a pile is hidden too
  for (let i = 0; i < N; i++) if (n[i]) m[LIST[i]] = n[i];
  return m;
}
function publicView(g, seat) {
  const me = g.players[seat], riv = g.players[(seat + 1) % g.n];
  return {
    kingdom: g.kingdom, supply: Object.assign({}, g.supply), coins: g.coins, buys: g.buys, costOff: g.costOff || 0, round: g.round, n: g.n,
    mine: tally([me.draw, me.hand, me.discard, me.play]), draw: tally([me.draw]), drawSize: me.draw.length,
    myVp: g.vp(me), myTurns: me.turns,
    rival: tally([riv.draw, riv.hand, riv.discard, riv.play]), rivDraw: riv.draw.length, rivVp: g.vp(riv), rivTurns: riv.turns,
  };
}
// The buys the network chooses from (training and play use this same list). Curses never; Copper only with Gardens
// about or when the plan itself says so; buying nothing always.
function choices(v, planMove) {
  const out = [];
  for (let i = 0; i < N; i++) {
    const c = LIST[i];
    if (!(v.supply[c] > 0) || Math.max(0, CARDS[c].cost - v.costOff) > v.coins) continue;
    if (c === 'Curse' || (c === 'Copper' && v.supply.Gardens == null)) { if (c !== planMove) continue; }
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
      if (!B.NON_TERMINAL.has(c)) term += k;
      extra += k * Math.max(0, plus(c, 'actions') - 1); cards += k * plus(c, 'cards'); coins += k * plus(c, 'coins');
    }
  }
  return { n, coin, term, extra, cards, coins };
}
function encode(v, plan, planMove) {
  const x = new Int8Array(SIZE);
  let at = 0;
  for (let i = 0; i < N; i++) { const s = v.supply[LIST[i]]; x[at + i] = s == null ? 0 : clamp(s); } at += N;
  for (const c of v.kingdom) x[at + IDX[c] - 7] = 1; at += KING.length;
  for (const c in v.mine) x[at + IDX[c]] = clamp(v.mine[c]); at += N;
  for (const c in v.draw) x[at + IDX[c]] = clamp(v.draw[c]); at += N;
  for (const c in v.rival) x[at + IDX[c]] = clamp(v.rival[c]); at += N;
  for (const i of choices(v, planMove)) if (i < N) x[at + i] = 1; at += N;
  x[at + (planMove == null ? NONE : IDX[planMove])] = 1; at += ACTS;
  for (const r of plan.buy) { const i = at + IDX[r.card]; x[i] = Math.max(x[i], Math.min(8, r.upTo == null ? 8 : r.upTo)); } at += N;
  const a = deckFacts(v.mine), b = deckFacts(v.rival);
  let empty = 0, low = 0;
  for (const c in v.supply) { if (v.supply[c] === 0) empty++; else if (v.supply[c] <= 2) low++; }
  const rest = {};
  for (const c in v.mine) { const k = v.mine[c] - (v.draw[c] || 0); if (k) rest[c] = k; }
  const next = O.nextHand(v.draw, rest, 5).dist;
  const vals = [v.coins, v.buys, v.round, v.myVp, v.rivVp, v.myVp - v.rivVp, v.myTurns - v.rivTurns, empty, low, a.n, b.n, v.drawSize, v.rivDraw,
    a.coin, b.coin, 25 * a.coin / Math.max(1, a.n), 25 * b.coin / Math.max(1, b.n), 10 * O.mean(next), 100 * O.atLeast(next, 5), 100 * O.atLeast(next, 6), 100 * O.atLeast(next, 8),
    a.term, a.extra, a.cards, a.coins, b.term, b.extra, b.cards, b.coins];
  for (let i = 0; i < vals.length; i++) x[at + i] = clamp(vals[i]);
  if (at + vals.length !== SIZE || vals.length !== SCALARS.length) throw new Error('encode: size mismatch');
  return x;
}
module.exports = { ENC_V, LIST, N, NONE, ACTS, IDX, NAMES, SCALE, SIZE, DERIVED, publicView, choices, encode };
