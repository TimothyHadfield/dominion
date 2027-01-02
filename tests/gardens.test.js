// The Gardens hole in Hard (docs/gardens-hole.md). Run: node tests/gardens.test.js
//   Easy and Medium play every game exactly as they did before the fix (Hard of 2027-01-01 is kept in tools/gardens/old),
//   Hard changes only where both Gardens and a gainer it can rush with are in the kingdom, and there it beats its old self.
'use strict';
const assert = require('assert');
const C = require('../js/cards.js'), E = require('../js/engine.js'), B = require('../js/bots.js'), S = require('../js/sim.js');
const O = { E: require('../tools/gardens/old/engine.js'), B: require('../tools/gardens/old/bots.js'), S: require('../tools/gardens/old/sim.js') };
const T = require('../tools/gardens/table.js');
let passed = 0;
function t(name, f) { const t0 = Date.now(); try { const n = f(); passed++; console.log('ok   ' + name + (n ? '  (' + n + ')' : '') + '  ' + (Date.now() - t0) + ' ms'); } catch (e) { process.exitCode = 1; console.error('FAIL ' + name + '\n  ' + e.message); } }
const kingdoms = (n, seed, must, ed, set) => { const r = E.mulberry32(seed), pool = C.pool(ed, set); return Array.from({ length: n }, () => { const k = must.slice(), rest = pool.filter(c => k.indexOf(c) < 0); while (k.length < 10) k.push(rest.splice(Math.floor(r() * rest.length), 1)[0]); return k; }); };

// every move of a whole game, as one string
function replay(En, Bo, k, ed, bots, seed) {
  const g = new En.Game({ seed, kingdom: k, edition: ed, quiet: false, maxRounds: 80, first: 0, players: bots.map((b, i) => ({ name: 'P' + i, bot: b })) });
  return JSON.stringify([g.result, g.log, g.players.map(p => [p.draw, p.hand, p.discard, p.play]), g.supply]);
}
t('Easy and Medium: same plan and the same whole games as before', () => {
  let games = 0;
  for (const [must, ed, set] of [[[], 2, 'base'], [['Gardens', 'Workshop'], 2, 'base'], [['Gardens', 'Ironworks'], 2, 'both'], [['Gardens', 'Woodcutter'], 1, 'base']]) {
    for (const k of kingdoms(25, 20270102, must, ed, set)) {
      const now = [S.bigMoney(), S.mediumFor(k)], was = [O.S.bigMoney(), O.S.mediumFor(k)];
      assert.deepStrictEqual(now, was);
      for (const seats of [[0, 1], [1, 0], [1, 1, 0]]) { games++; assert.strictEqual(replay(E, B, k, ed, seats.map(i => now[i]), 500 + games), replay(O.E, O.B, k, ed, seats.map(i => was[i]), 500 + games)); }
    }
  }
  return games + ' games';
});
t('Hard: the same plans and finalists as before without a Gardens rush in the kingdom', () => {
  let n = 0;
  for (const k of kingdoms(200, 99, [], 2, 'base')) {
    if (k.indexOf('Gardens') >= 0 && k.indexOf('Workshop') >= 0) continue;
    assert.deepStrictEqual(S.candidates(k, 2), O.S.candidates(k, 2)); assert.deepStrictEqual(S.quickPlan(k), O.S.quickPlan(k)); n++;
    if (n <= 4) assert.deepStrictEqual(S.findBest(k).ranked, O.S.findBest(k).ranked);
  }
  assert.deepStrictEqual(S.HARD, O.S.HARD);
  return n + ' kingdoms, 4 whole searches';
});
t('Hard: with Gardens and Workshop it beats its old self and holds the plan that beat it', () => {
  B.ROLL.on = O.B.ROLL.on = false; // plans only, so this stays quick; the counted games are in docs/gardens-hole.md
  let vsOld = 0, found = 0, n = 0;
  for (let i = 0; i < 6; i++) {
    const k = T.kingdom('both', 7900, i), a = T.seat('new', k), b = T.seat('old', k), f = T.seat('found6', k);
    for (let j = 0; j < 40; j++) { vsOld += T.pair(k, a, b, T.gameSeed(7900, i, j)); found += T.pair(k, f, a, T.gameSeed(7901, i, j)); n++; }
  }
  B.ROLL.on = O.B.ROLL.on = true;
  const say = 'new against old ' + (100 * vsOld / n).toFixed(1) + '%, found plan against new ' + (100 * found / n).toFixed(1) + '%';
  assert.ok(vsOld / n > 0.6, say); assert.ok(found / n < 0.56, say);
  return say;
});
t('Hard plays the Gardens rush without the look-ahead, and every other plan with it', () => {
  const k = T.kingdom('both', 7900, 0); assert.strictEqual(S.hardFor(S.gardens('Workshop')).look, false); assert.strictEqual(T.seat('new', k).bot.look, false);
  for (const np of [3, 4]) assert.strictEqual(S.hardFor(S.gardens('Workshop', np)).look, false);
  for (const p of [S.bigMoney(), S.gardens('Workshop', true), S.gardens('Ironworks')].concat(S.candidates(k, 2).filter(c => c.id !== 'gardens:Workshop'))) assert.deepStrictEqual(S.hardFor(p), O.S.hardFor(p));
});
t('3 and 4 players: each has its own Gardens rush, online too; every other plan and kingdom plays exactly as before', () => {
  const OG = require('../js/online-game.js').game, rng = () => 0.37; let games = 0, rush = 0, own = 0; const ks = [0, 1].map(i => T.kingdom('both', 7910, i)).concat([T.kingdom('elsewhere', 7911, 0), T.kingdom('elsewhere', 7911, 1)]);
  for (const k of ks) {
    const both = k.includes('Gardens') && k.includes('Workshop'), plan = S.findBest(k).ranked[0].strat, was = O.S.findBest(k).ranked[0].strat, quick = S.quickPlan(k), wasQ = O.S.quickPlan(k), bare = b => [b.label, b.buy, b.ppr, b.smart, b.look];
    for (const np of [3, 4]) {
      if (/Gardens rush/.test(was.label) && both) {
        const mine = S.gardens('Workshop', np), bot = S.hardFor(plan, np), on = OG.setup(np, { kingdom: k, level: 'hard', plan }, rng, [{ kind: 'human', name: 'A' }]).setup;
        assert.deepStrictEqual(bot.buy, mine.buy); assert.notDeepStrictEqual(bot.buy, was.buy); assert.notDeepStrictEqual(bot.buy, S.gardens('Workshop').buy); assert.strictEqual(bot.label, was.label);
        assert.deepStrictEqual(S.hardFor(S.forTable(plan, np)), bot); assert.deepStrictEqual(on.players[1].bot.buy, mine.buy); assert.deepStrictEqual(on.advisor.buy, mine.buy);
        assert.deepStrictEqual(S.hardFor(quick, np).buy, /Gardens rush/.test(wasQ.label) ? mine.buy : wasQ.buy); own++; continue;
      }
      assert.deepStrictEqual(bare(S.hardFor(plan, np)), bare(O.S.hardFor(was))); assert.deepStrictEqual(bare(S.hardFor(quick, np)), bare(O.S.hardFor(wasQ)));
      const now = Array(np).fill(S.hardFor(plan, np)), old = Array(np).fill(O.S.hardFor(was)); games++; assert.strictEqual(replay(E, B, k, 2, now, 900 + games), replay(O.E, O.B, k, 2, old, 900 + games));
      const room = OG.setup(np, { kingdom: k, level: 'hard', plan }, rng, [{ kind: 'human', name: 'A' }]).setup; assert.deepStrictEqual(bare(room.players[1].bot), bare(O.S.hardFor(was))); assert.deepStrictEqual(bare(room.advisor), bare(was));
    }
    const two = S.hardFor(plan, 2); assert.ok(!('many' in two)); assert.deepStrictEqual(two, S.hardFor(plan)); assert.ok(!('many' in OG.setup(2, { kingdom: k, level: 'hard', plan }, rng, [{ kind: 'human', name: 'A' }]).setup.players[1].bot));
    if (both) { rush++; assert.deepStrictEqual(two.buy, S.gardens('Workshop').buy); assert.notDeepStrictEqual(two.buy, was.buy); } else assert.ok(!plan.many);
  }
  assert.ok(own >= 2 && games >= 4, own + ' own, ' + games + ' games');
  return games + ' whole games as before, ' + own + ' tables with their own recipe, ' + rush + ' kingdoms with both cards';
});
t('3 and 4 players: "1 Workshop, then Gardens" and Big Money no longer win more than their share among Hards', () => {
  B.ROLL.on = O.B.ROLL.on = false; const say = [];
  for (const np of [3, 4]) for (const who of ['one', 'money']) {
    let s = 0, n = 0;
    for (let i = 0; i < 6; i++) {
      const k = T.kingdom('both', 7920, i), me = T.seat(who, k), hard = T.seat('new', k, 2, np);
      for (let j = 0; j < 6; j++) for (let at = 0; at < np; at++) { const w = T.play(k, Array.from({ length: np }, (_, q) => (q === at ? me : hard)), T.gameSeed(7920, i, j)).result.winners; n++; if (w.includes(at)) s += 1 / w.length; }
    }
    say.push(np + ' players ' + who + ' ' + (100 * s / n).toFixed(0) + '%'); assert.ok(s / n < 1.4 / np, say.join(', '));
  }
  B.ROLL.on = O.B.ROLL.on = true; return say.join(', ');
});
t('Hard\'s plans found by the old search are not reused (the app keys them on PLAN_V)', () => { assert.notStrictEqual(S.PLAN_V, O.S.PLAN_V); });
console.log(passed + ' passed');
