// The table for the Gardens work (docs/gardens-hole.md): who plays, on which kingdoms.
//   old     Hard of 2027-01-01 (tools/gardens/old, its own copies, so its look-ahead shares no memory with the new one)
//   new     Hard as it is in js/ now
//   found5, found6   the two plans the plan search found in run 53267765218, unchanged
//   rush    the Gardens rush Hard already knew
//   one     1 Workshop, then Gardens;  counter: the plan that did best against the new recipe in the search (field.json M12stress4)
//   medium, money   the Medium computer and plain Big Money, as on the site
// Every answer is checked against the rules; an illegal one throws.
'use strict';
const E = require('./old/engine.js');
const C = require('./old/cards.js');
const SIDE = { old: { B: require('./old/bots.js'), S: require('./old/sim.js') }, new: { B: require('../../js/bots.js'), S: require('../../js/sim.js') } };

const FOUND = {
  found5: [{ card: 'Province' }, { card: 'Festival', upTo: 1 }, { card: 'Gardens' }, { card: 'Workshop', upTo: 8 }, { card: 'Duchy', pileLE: ['Gardens', 0] }, { card: 'Workshop', upTo: 10 },
    { card: 'Estate', pileLE: ['Gardens', 2] }, { card: 'Copper', upTo: 2 }],
  found6: [{ card: 'Province' }, { card: 'Gardens' }, { card: 'Workshop', upTo: 8 }, { card: 'Duchy', pileLE: ['Gardens', 0] }, { card: 'Workshop', upTo: 10 }, { card: 'Estate', pileLE: ['Gardens', 2] },
    { card: 'Silver', upTo: 2 }, { card: 'Copper', upTo: 4 }],
};
// 1 Workshop, then Gardens: the plan of the auditor's probe, easy for a person to copy
const ONE = [{ card: 'Province' }, { card: 'Workshop', upTo: 1 }, { card: 'Gardens' }, { card: 'Workshop', upTo: 8 }, { card: 'Duchy', pileLE: ['Gardens', 0] }, { card: 'Workshop', upTo: 10 }, { card: 'Estate' }, { card: 'Copper' }];
const attacker = (id, buy) => ({ id, label: id, ppr: true, buy, smart: true, look: false });

const plans = { old: new Map(), new: new Map() }, searchMs = { old: [0, 0], new: [0, 0] };
function ranked(side, k, ed) {
  const key = k.slice().sort().join() + (ed || 2), m = plans[side];
  if (!m.has(key)) { const t = Date.now(); m.set(key, SIDE[side].S.findBest(k, { edition: ed || 2 }).ranked.map(x => x.strat)); searchMs[side][0] += Date.now() - t; searchMs[side][1]++; }
  return m.get(key);
}
function seat(spec, k, ed, np) { // np: players at the table (2 if not given); the old Hard plays the same plan at every table
  // development only: new Hard with (look) and without (nolook) its endgame look-ahead, and its best plan that isn't a Gardens rush
  if (spec === 'look' || spec === 'nolook') return { bot: Object.assign({}, SIDE.new.S.hardFor(ranked('new', k, ed)[0], np), { look: spec === 'look' ? 2 : false }), B: SIDE.new.B };
  if (spec === 'other') return { bot: Object.assign({}, ranked('old', k, ed).find(p => !/Gardens/.test(p.label)), { smart: true, look: false }), B: SIDE.old.B };
  if (SIDE[spec]) return { bot: SIDE[spec].S.hardFor(ranked(spec, k, ed)[0], np), B: SIDE[spec].B };
  if (spec === 'one') return { bot: attacker('one', ONE), B: SIDE.old.B };
  if (spec === 'counter') return { bot: attacker('counter', require('./field.json').M12stress4), B: SIDE.old.B };
  // the plan that did best against the 3- or 4-player recipe of docs/gardens-34.md (run 53297187141)
  if (spec === 'best') { const F = require('./manyfield.json'); return { bot: attacker('best', np === 4 ? F.recipes.B3champ8 : F.counters.B0c8), B: SIDE.old.B }; }
  if (FOUND[spec]) return { bot: attacker(spec, FOUND[spec]), B: SIDE.old.B };
  if (spec === 'rush') return { bot: Object.assign(SIDE.old.S.gardens('Workshop'), { smart: true }), B: SIDE.old.B };
  if (spec === 'medium') return { bot: SIDE.old.S.mediumFor(k), B: SIDE.old.B };
  if (spec === 'money') return { bot: SIDE.old.S.bigMoney(), B: SIDE.old.B };
  throw new Error('unknown player ' + spec);
}

class Table extends E.Game {
  advance(ans) {
    let r = this.gen.next(ans);
    while (!r.done) {
      const req = r.value, p = this.players[req.player], s = this.setup && this.setup.players[req.player].seat;
      let a;
      if (s) { // a real game (the look-ahead's futures have no setup)
        const t = process.hrtime.bigint(); a = s.B.decide(req, this, p); s.ns = (s.ns || 0) + Number(process.hrtime.bigint() - t); s.asked = (s.asked || 0) + 1;
      } else a = SIDE.old.B.decide(req, this, p);
      if (a === undefined) a = null;
      if (s) { const why = this.invalid(req, a); if (why) throw new Error('ILLEGAL ' + p.bot.id + ' ' + JSON.stringify(a) + ' to ' + req.kind + '/' + req.reason + ': ' + why); }
      r = this.gen.next(a);
    }
    return null;
  }
}
function play(k, seats, seed, ed) {
  const g = new Table({ seed: seed >>> 0, kingdom: k, edition: ed || 2, quiet: true, maxRounds: 80, first: 0, players: seats.map((s, i) => ({ name: 'P' + i, bot: s.bot, seat: s })) });
  const w = g.result.winners;
  return { share: w.indexOf(0) >= 0 ? 1 / w.length : 0, result: g.result };
}
// the same shuffles twice, seats swapped; a's mean share
function pair(k, a, b, seed, ed) { return (play(k, [a, b], seed, ed).share + 1 - play(k, [b, a], seed, ed).share) / 2; }

// Kingdom groups. HELP: gains a card without giving one up, or +Buy.
const HELP = ['Artisan', 'Bureaucrat', 'Bandit', 'Market', 'Festival', 'Council Room'];
const has = (k, c) => k.indexOf(c) >= 0;
const GROUPS = {
  both: { must: ['Gardens', 'Workshop'], ok: () => true },
  helper: { must: ['Gardens'], ok: k => !has(k, 'Workshop') && HELP.some(c => has(k, c)) },
  nohelper: { must: ['Gardens'], ok: k => !has(k, 'Workshop') && !HELP.some(c => has(k, c)) },
  elsewhere: { must: [], ok: k => !(has(k, 'Gardens') && has(k, 'Workshop')) },
  ironworks: { must: ['Gardens', 'Ironworks'], ok: k => !has(k, 'Workshop'), ed: 2, set: 'both' },
  woodcutter: { must: ['Gardens', 'Woodcutter'], ok: k => !has(k, 'Workshop'), ed: 1, set: 'base' },
};
function kingdom(group, seed, i) {
  const G = GROUPS[group], pool = C.pool(G.ed || 2, G.set || 'base');
  const r = E.mulberry32((Math.imul(seed >>> 0, 2654435761) ^ Math.imul(i + 1, 1597334677)) >>> 0);
  for (let t = 0; t < 100000; t++) {
    const k = G.must.slice(), rest = pool.filter(c => k.indexOf(c) < 0);
    while (k.length < 10) k.push(rest.splice(Math.floor(r() * rest.length), 1)[0]);
    if (G.ok(k)) return k;
  }
  throw new Error('no kingdom for ' + group);
}
const gameSeed = (seed, i, j) => (Math.imul(seed + 5, 2654435761) ^ Math.imul(i * 4099 + j + 1, 1597334677)) >>> 0;
module.exports = { searchMs, SIDE, FOUND, GROUPS, HELP, attacker, ranked, seat, play, pair, kingdom, gameSeed };
