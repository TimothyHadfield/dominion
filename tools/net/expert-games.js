// Whole games of the tested hybrid against live Hard, every answer of the hybrid written down: the fixed set the page's Expert must repeat
// (tests/expert.test.js on branch expert-level). Own seeds, nothing counted.  node tools/net/expert-games.js <out.json>
'use strict';
const fs = require('fs'), K = require('./kingdoms.js'), L = require('./live.js'), N = require('./net.js'), { SeatGame } = require('./seat-game.js'), B = require('./frozen/bots.js');
const net = N.load(__dirname + '/nets/round1.json'), games = [];
for (let i = 0; i < 24; i++) {
  const k = K.grouped(i % 8 === 7 ? 'both' : 'rest', 'val', 9420, i), seat = i % 2, hard = L.liveBot(k), plan = L.SIM.hardFor(L.SIM.findBest(k).ranked[0].strat, 2), bot = L.hybridBot(k, net, 0.02), answers = [], kinds = {};
  const spy = Object.assign({}, bot, { decide: (req, g, p) => { let a = bot.decide ? bot.decide(req, g, p) : B.decide(req, g, p); if (a === undefined) a = null; answers.push(a); kinds[req.kind] = (kinds[req.kind] || 0) + 1; return a; } });
  const g = new SeatGame({ seed: 77000 + i, kingdom: k, edition: 2, quiet: true, maxRounds: 80, first: 0, players: [0, 1].map(j => ({ name: 'P' + j, bot: j === seat ? spy : hard })) });
  games.push({ kingdom: k, seed: 77000 + i, seat, plan, hard, answers, changed: bot.stats ? bot.stats.changed : 0, result: g.result }); console.log(i, answers.length, JSON.stringify(kinds), 'changed', games[i].changed);
}
fs.writeFileSync(process.argv[2], '[\n' + games.map(g => JSON.stringify(g)).join(',\n') + '\n]\n');
