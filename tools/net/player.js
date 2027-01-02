// The computers that can sit in the arena. Each is a maker: kingdom -> bot for a seat.
//   hard       today's Hard, frozen (its plan for the kingdom + endgame look-ahead 2)
//   net        Hard, except that before the endgame the network may replace the plan's buy when it expects to gain
//              more than `margin` win share. Endgame, Action play and gained cards stay Hard's, so a match against
//              Hard measures only what the network's buys are worth.
//   rollouts   the same, but the buy is picked by playing the futures out now (what the network is taught from):
//              tells apart "the net didn't learn it" and "there was nothing to learn"
'use strict';
const B = require('./frozen/bots.js');
const S = require('./frozen/sim.js');
const X = require('./encode.js');
const K = require('./kingdoms.js');
const R = require('./rollout.js');

const hardBot = k => S.hardFor(K.hardPlans(k)[0]);

// Hard's own test for "the look-ahead takes over from here" (bots.js rollTime, not exported there)
function endgame(g) {
  if (g.supply.Province <= Math.round(B.ROLL.prov * g.startProvinces / 8)) return true;
  let low = 0;
  for (const k in g.supply) if (g.supply[k] <= 2) low++;
  return low >= 2;
}
const plain = plan => Object.assign({}, plan, { smart: true, look: false, decide: undefined });
const planMove = (plan, g, p) => B.chooseBuy(plain(plan), g, p) || null;

// pick(g, p, plan, move, choices) -> index into encode.LIST / NONE
function withPicker(k, id, pick) {
  const plan = hardBot(k);
  const bot = Object.assign({}, plan, { id });
  bot.stats = { asked: 0, changed: 0 };
  bot.decide = (req, g, p) => {
    if (req.kind !== 'buy' || endgame(g)) return B.decide(req, g, p);
    const move = planMove(plan, g, p), v = X.publicView(g, p.i), ch = X.choices(v, move);
    bot.stats.asked++;
    if (ch.length < 2) return move;
    const i = pick(g, p, plan, move, ch, v);
    const card = i === X.NONE ? null : X.LIST[i];
    if (card !== move) bot.stats.changed++;
    return card;
  };
  return bot;
}
function bestOf(d, ch, move, margin) {
  const m = move == null ? X.NONE : X.IDX[move];
  let best = m, bv = margin;
  for (const i of ch) if (i !== m && d[i] > bv) { bv = d[i]; best = i; }
  return best;
}
function netBot(k, net, margin) {
  return withPicker(k, 'net', (g, p, plan, move, ch, v) => bestOf(net.run(X.encode(v, plan, move)).d, ch, move, margin));
}
// the same computer without the endgame look-ahead: how it plays in self-play games and inside their rollouts
const quick = bot => Object.assign({}, bot, { look: false });
function rolloutBot(k, n, margin) {
  return withPicker(k, 'rollouts', (g, p, plan, move, ch) => {
    // fair: seeded from public facts only, and the rival's whole unplayed deck is dealt again
    const v = X.publicView(g, p.i);
    let h = 7; for (const ch1 of JSON.stringify(v)) h = (Math.imul(h, 31) + ch1.charCodeAt(0)) >>> 0;
    const w = R.label(g, p, plain(plan), ch, n, h, true), m = w[ch.indexOf(move == null ? X.NONE : X.IDX[move])];
    const d = {}; ch.forEach((i, j) => { d[i] = (w[j] - m) / n; });
    return bestOf(d, ch, move, margin);
  });
}
module.exports = { quick, hardBot, netBot, rolloutBot, endgame, plain, planMove, bestOf };
