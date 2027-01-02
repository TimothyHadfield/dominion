// Sparring partners and "hole check" opponents: well-known Dominion strategies written in our own buy-rule format
// (js/bots.js). Strategy ideas only, no outside code. `needs` = kingdom cards the strategy can't do without; the
// arena fills the rest of the kingdom at random.
'use strict';
const S = require('./frozen/sim.js');
const END = [{ card: 'Province' }, { card: 'Duchy', prov: 4 }, { card: 'Estate', prov: 2 }];
const P = (id, kind, needs, buy) => ({ id, kind, needs, bot: { id, label: id, ppr: true, smart: true, buy } });
const PARTNERS = [
  P('double-witch', 'sparring', ['Witch'], END.concat([{ card: 'Witch', upTo: 1 }, { card: 'Gold' }, { card: 'Duchy', prov: 6 }, { card: 'Witch', upTo: 2 }, { card: 'Silver' }])),
  P('big-smithy', 'sparring', ['Smithy'], END.concat([{ card: 'Gold' }, { card: 'Duchy', prov: 6 }, { card: 'Smithy', upTo: 1 }, { card: 'Smithy', upTo: 2, minDeck: 16 }, { card: 'Silver' }])),
  P('village-smithy', 'sparring', ['Village', 'Smithy', 'Market'], [{ card: 'Province', minMoney: 12 }, { card: 'Province', prov: 4 }, { card: 'Duchy', prov: 3 }, { card: 'Estate', prov: 1 },
    { card: 'Gold', upTo: 3 }, { card: 'Market', upTo: 5 }, { card: 'Smithy', upTo: 1 }, { card: 'Village', lessThan: 'Smithy' }, { card: 'Smithy', upTo: 4 }, { card: 'Silver', upTo: 3 }, { card: 'Village', upTo: 5 }]),
  Object.assign(P('gardens-rush', 'sparring', ['Workshop', 'Gardens'], []), { bot: Object.assign({}, S.gardens('Workshop'), { smart: true }) }),
  // openings and endings a fixed plan may not expect
  P('pile-out', 'hole', ['Workshop', 'Village', 'Cellar'], [{ card: 'Province' }, { card: 'Workshop', upTo: 6 }, { card: 'Duchy', prov: 8 }, { card: 'Estate', minDeck: 16 }, { card: 'Village' }, { card: 'Workshop' }, { card: 'Cellar' }]),
  P('curse-war', 'hole', ['Witch', 'Moat'], END.concat([{ card: 'Witch', upTo: 3 }, { card: 'Gold' }, { card: 'Duchy', prov: 7 }, { card: 'Silver', upTo: 4 }, { card: 'Moat', upTo: 2 }, { card: 'Silver' }])),
  P('duchy-dance', 'hole', [], [{ card: 'Province' }, { card: 'Duchy', minDeck: 15 }, { card: 'Estate', prov: 3 }, { card: 'Gold' }, { card: 'Silver' }]),
  P('chapel-thin', 'hole', ['Chapel', 'Laboratory'], [{ card: 'Province', minMoney: 9 }, { card: 'Province', prov: 5 }, { card: 'Duchy', prov: 4 }, { card: 'Estate', prov: 2 }, { card: 'Gold', upTo: 3 },
    { card: 'Laboratory', upTo: 5 }, { card: 'Gold' }, { card: 'Silver', upTo: 1 }, { card: 'Chapel', upTo: 1 }, { card: 'Silver' }]),
  P('militia-press', 'hole', ['Militia'], END.concat([{ card: 'Militia', upTo: 1 }, { card: 'Gold' }, { card: 'Duchy', prov: 6 }, { card: 'Militia', upTo: 3 }, { card: 'Silver' }])),
];
module.exports = PARTNERS;
