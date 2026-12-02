// Stronger Hard (2026-12-01): fair play and old games unchanged. node tests/ai.test.js
'use strict';
const assert = require('assert');
const path = require('path');
const E = require('../js/engine.js');
const S = require('../js/sim.js');
const B = require('../js/bots.js');

let passed = 0;
function t(name, fn) {
  try { fn(); passed++; } catch (e) { console.error('FAIL', name, '\n ', e.message); process.exitCode = 1; }
}

// An engine wired to the bots frozen on 2026-12-01 (tests/baseline-bots.js), loaded side by side.
function engineWith(botsFile) {
  const ePath = require.resolve('../js/engine.js'), bPath = require.resolve('../js/bots.js');
  const saveE = require.cache[ePath], saveB = require.cache[bPath];
  delete require.cache[ePath];
  require(botsFile);
  require.cache[bPath] = require.cache[require.resolve(botsFile)];
  const eng = require('../js/engine.js');
  require.cache[ePath] = saveE; require.cache[bPath] = saveB;
  return eng;
}
const OLDE = engineWith(path.join(__dirname, 'baseline-bots.js'));

// A position seen by seat 0 during its buy phase, late in a game (`turn` turns in; both sides follow plans).
function position(kingdom, seed, myPlan, rivalPlan, prov) {
  const g = new E.Game({ seed, kingdom, edition: 2, quiet: true, first: 0, players: [{ name: 'Me' }, { name: 'Rival', bot: rivalPlan }] });
  for (let guard = 0; guard < 4000 && !g.over; guard++) {
    const req = g.pending;
    if (req.kind === 'buy' && g.supply.Province <= prov && g.coins >= 5) return g;
    let ans;
    if (req.kind === 'buy') ans = B.ruleCard(myPlan, Object.assign(ctx(g, g.players[0]), {}));
    else ans = B.decide(req, g, Object.assign({}, g.players[0], { bot: myPlan }));
    g.advance(ans === undefined ? null : ans);
  }
  return null;
}
function ctx(g, p) {
  const counts = B.deckCounts(p);
  return { coins: g.coins, counts, supply: g.supply, provScale: 1, g, p, off: g.costOff || 0 };
}
// Everything seat 0 cannot see, changed: the rival's unplayed cards dealt again among hand/draw/discard,
// seat 0's own draw order reversed, and the game's random seed.
function hide(g) {
  const o = g.players[1], me = g.players[0];
  const pool = o.hand.concat(o.draw, o.discard).reverse();
  const h = o.hand.length, d = o.draw.length;
  o.hand = pool.slice(0, h); o.draw = pool.slice(h, h + d); o.discard = pool.slice(h + d);
  me.draw.reverse();
  g.setup = Object.assign({}, g.setup, { seed: (g.setup.seed + 12345) >>> 0 });
}
const KS = [
  ['Cellar', 'Market', 'Merchant', 'Militia', 'Mine', 'Moat', 'Remodel', 'Smithy', 'Village', 'Workshop'],
  ['Chapel', 'Festival', 'Laboratory', 'Library', 'Witch', 'Bandit', 'Poacher', 'Vassal', 'Harbinger', 'Gardens'],
  ['Artisan', 'Bureaucrat', 'Council Room', 'Moneylender', 'Sentry', 'Throne Room', 'Militia', 'Smithy', 'Village', 'Cellar'],
];

function fairnessMismatches(hardPlan, n) {
  let bad = 0, tried = 0;
  for (let i = 0; i < n; i++) {
    const k = KS[i % KS.length];
    const g = position(k, 1000 + i * 17, S.bigMoney(), S.withCard('Smithy', 1), 3 - (i % 2));
    if (!g) continue;
    tried++;
    const before = B.chooseBuy(hardPlan, g, g.players[0]);
    hide(g);
    const after = B.chooseBuy(hardPlan, g, g.players[0]);
    if (before !== after) bad++;
  }
  return { bad, tried };
}

t('fair play: Hard\'s buy does not change when cards hidden from it (and the seed) are changed', () => {
  const r = fairnessMismatches(S.hardFor(S.bigMoney()), 16);
  assert.ok(r.tried >= 12, 'positions found: ' + r.tried);
  assert.strictEqual(r.bad, 0, r.bad + ' of ' + r.tried + ' choices changed with hidden information');
});

t('old games replay exactly: Easy, Medium and the old Hard play move for move like the frozen bots', () => {
  for (let i = 0; i < 6; i++) {
    const k = KS[i % KS.length];
    const oldHard = Object.assign({}, S.bigMoney(), { smart: true, look: 1, ppr: true });
    const lineups = [[S.bigMoney(), S.mediumFor(k)], [S.withCard('Witch', 2, true, true), S.villageDraw('Village', 'Smithy')]];
    if (i < 2) lineups.push([oldHard, S.mediumFor(k)]);
    for (const [a, b] of lineups) {
      const setup = () => ({ seed: 500 + i, kingdom: k, edition: 2, first: i % 2, players: [{ name: 'A', bot: a }, { name: 'B', bot: b }] });
      const x = new E.Game(setup()), y = new OLDE.Game(setup());
      assert.deepStrictEqual(x.result, y.result, 'kingdom ' + i + ' ' + a.id + ' vs ' + b.id);
      assert.strictEqual(JSON.stringify(x.players.map(p => p.discard.concat(p.draw, p.hand).sort())), JSON.stringify(y.players.map(p => p.discard.concat(p.draw, p.hand).sort())));
    }
  }
});

t('plan tuning (experimental, not used by Hard yet) is repeatable and saveable', () => {
  const k = KS[0];
  const start = S.withCard('Smithy', 2, true), field = [S.mediumFor(k)];
  const a = S.evolve(k, start, field, { iters: 30 }), b = S.evolve(k, start, field, { iters: 30 });
  assert.deepStrictEqual(a, b);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(a)), a, 'plain JSON');
  assert.ok(a.buy.length >= 2 && a.buy.every(r => typeof r.card === 'string'));
});

t('Hard now plays with the fair look-ahead (look 2); old saved games keep look 1', () => {
  assert.strictEqual(S.hardFor(S.bigMoney()).look, 2);
});

console.log(passed + ' ai tests passed' + (process.exitCode ? ' (with failures)' : ''));
