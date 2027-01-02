// "How often do I win if I buy this now and both of us then follow Hard's plan to the end?" Played out n times per
// candidate with the same shuffles for every candidate, so the differences between candidates are much less noisy
// than the shares themselves. This is the teacher: the network learns these numbers, never the positions' secrets.
//   fair = false (training labels): the rival's real discard pile stays, hand + draw are reshuffled, so averaged over
//          many positions the label is right for what the player could know. Labels may use hidden cards; inputs never.
//   fair = true (a computer deciding in a real game): the rival's whole unplayed deck is dealt again, like look 2.
'use strict';
const E = require('./frozen/engine.js');
const B = require('./frozen/bots.js');
const X = require('./encode.js');

function shuf(a, r) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

function one(g, p, bot, card, seed, fair) {
  const r = E.mulberry32(seed), s = Object.create(E.Game.prototype);
  s.ed = g.ed; s.rand = r; s.n = g.n; s.quiet = true; s.maxRounds = g.maxRounds; s.kingdom = g.kingdom;
  s.supply = Object.assign({}, g.supply); s.startProvinces = g.startProvinces; s.trash = []; s.log = []; s.turns = [];
  s.advisor = null; s.first = g.first; s.costOff = g.costOff || 0; s.playedN = 0; s.over = false; s.result = null; s.pending = null; s.answered = 0;
  s.players = g.players.map(o => {
    const q = { i: o.i, name: o.name, bot, draw: o.draw.slice(), hand: o.hand.slice(), discard: o.discard.slice(), play: o.play.slice(), turns: o.turns };
    if (o === p) shuf(fair ? q.draw.sort() : q.draw, r);
    else {
      const pool = shuf(fair ? q.hand.concat(q.draw, q.discard).sort() : q.hand.concat(q.draw), r), h = q.hand.length, d = q.draw.length;
      q.hand = pool.slice(0, h); q.draw = pool.slice(h, h + d); if (fair) q.discard = pool.slice(h + d);
    }
    return q;
  });
  const me = s.players[p.i];
  s.coins = g.coins; s.buys = g.buys; s.round = g.round; s.cur = g.cur;
  // this buy, then the plan for any buys left
  let c = card;
  while (c) {
    if (!s.canBuy(c)) throw new Error('rollout: illegal buy ' + c);
    s.coins -= s.cost(c); s.buys--; s.gain(me, c);
    c = s.buys > 0 ? B.chooseBuy(bot, s, me) : null;
  }
  me.discard.push(...me.hand, ...me.play); me.hand = []; me.play = []; s.costOff = 0;
  s.drawCards(me, 5);
  if (s.endReached()) s.finish();
  else {
    s.cur = (g.cur + 1) % g.n; s.round = g.round + (s.cur === g.first ? 1 : 0);
    if (s.round > s.maxRounds) s.finish();
    else { s.gen = s.main(); s.advance(undefined); }
  }
  const w = s.result.winners;
  return w.indexOf(p.i) >= 0 ? 1 / w.length : 0;
}
// Win-share sums for each candidate index in `choices`.
function label(g, p, bot, choices, n, seed, fair) {
  return choices.map(i => {
    const card = i === X.NONE ? null : X.LIST[i];
    let w = 0;
    for (let j = 0; j < n; j++) w += one(g, p, bot, card, (seed + j * 7919) >>> 0, fair);
    return w;
  });
}
module.exports = { one, label };
