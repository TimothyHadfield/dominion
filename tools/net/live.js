// Hard as it is on the site now (2 players), and the hybrid: the network's computer everywhere except kingdoms with both Gardens and
// Workshop, where it is live Hard. live/ holds copies of js/sim.js and js/strength-data.js of commit a207356; the cards, rules and the
// way a plan is played are unchanged since the frozen Hard, so live/ passes those on (tests/net.test.js checks both against js/ of that commit).
'use strict';
const S = require('./live/sim.js');
const P = require('./player.js');
const isBoth = k => k.includes('Gardens') && k.includes('Workshop');
const plans = new Map();
function liveBot(k) {
  const key = k.slice().sort().join(',');
  if (!plans.has(key)) { if (plans.size > 400) plans.clear(); plans.set(key, S.findBest(k).ranked[0].strat); }
  return S.hardFor(plans.get(key), 2);
}
const hybridBot = (k, net, margin) => (isBoth(k) ? liveBot(k) : P.netBot(k, net, margin));
module.exports = { isBoth, liveBot, hybridBot, SIM: S };
