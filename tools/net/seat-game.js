// The frozen engine with two additions: a seat may bring its own decide() (the network player), and every answer
// any computer gives in a real game is checked against the rules. An illegal answer throws (the engine itself would
// quietly ask again), so an arena that finishes has had 0 illegal moves.
'use strict';
const E = require('./frozen/engine.js');
const B = require('./frozen/bots.js');

class IllegalMove extends Error {}

class SeatGame extends E.Game {
  advance(ans) {
    let r = this.gen.next(ans);
    while (!r.done) {
      const req = r.value, p = this.players[req.player];
      if (!p.bot) { this.pending = req; return req; }
      // Hard's look-ahead plays its futures on this same class; those copies have no setup and use the plain rules
      const real = !!this.setup;
      let a = real && p.bot.decide ? p.bot.decide(req, this, p) : B.decide(req, this, p);
      if (a === undefined) a = null;
      if (real) {
        const why = this.invalid(req, a);
        if (why) throw new IllegalMove((p.bot.id || p.name) + ' answered ' + JSON.stringify(a) + ' to ' + req.kind + '/' + (req.reason || '') + ': ' + why);
        this.checked = (this.checked || 0) + 1;
      }
      r = this.gen.next(a);
    }
    this.pending = null;
    return null;
  }
}

// One game; returns {share: seat 0's share of the win, result, checked}.
function play(kingdom, bots, seed, maxRounds) {
  const g = new SeatGame({ seed: seed >>> 0, kingdom, edition: 2, quiet: true, maxRounds: maxRounds || 80, first: 0,
    players: bots.map((b, i) => ({ name: 'P' + i, bot: b })) });
  const w = g.result.winners;
  return { share: w.indexOf(0) >= 0 ? 1 / w.length : 0, result: g.result, checked: g.checked };
}
// The pair is the unit: the same shuffles twice, seats (and so the first player) swapped. Returns a's mean share.
function pair(kingdom, a, b, seed, out) {
  const g1 = play(kingdom, [a, b], seed), g2 = play(kingdom, [b, a], seed);
  if (out) { out.checked += g1.checked + g2.checked; out.games += 2; for (const g of [g1, g2]) out.ends[g.result.reason]++; }
  return (g1.share + 1 - g2.share) / 2;
}
module.exports = { SeatGame, IllegalMove, play, pair };
