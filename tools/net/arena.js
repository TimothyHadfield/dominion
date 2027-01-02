// Arena: computer a against computer b, 2 players, every seed played twice with the seats swapped.
// Run: node tools/net/arena.js --a net:net.json:0.01 --b hard --split val --seed 11 --from 0 --to 20 --pairs 10 --out r.json
//   computers: hard | net:<weights>:<margin> | rollouts:<n>:<margin> | <partner id from partners.js> | saved:<id from saved.json>
//   --split final|val|train|any   which kingdoms (kingdoms.js); --look 0 turns Hard's endgame look-ahead off for both
//   live = Hard on the site now, hybrid:<weights>:<margin>, money = plain Big Money (live.js); --group rest = no kingdom with both Gardens and Workshop
//   --a partners (or six, or saved) plays every partner in turn against b
// Any illegal answer stops the run with exit code 2. Results of several jobs: node tools/net/merge.js <folder>
'use strict';
const fs = require('fs'), path = require('path');
const B = require('./frozen/bots.js');
const K = require('./kingdoms.js');
const P = require('./player.js');
const PARTNERS = require('./partners.js');
const N = require('./net.js');
const SAVED = require('./saved.js');
const L = require('./live.js');
// the six standard strategies of the hybrid's first bar (docs/neural-computer-plan.md, "THE HYBRID")
const SIX = ['money', 'double-witch', 'big-smithy', 'village-smithy', 'chapel-thin', 'militia-press'];
const { pair, IllegalMove } = require('./seat-game.js');
const { summary, show } = require('./stats.js');

function maker(spec) {
  const [kind, x, y] = spec.split(/:(?![\\/])/);
  if (kind === 'hard') return { needs: [], make: P.hardBot };
  if (kind === 'net') { const net = N.load(x), m = Number(y); if (!(m >= 0)) throw new Error('net needs a margin'); return { needs: [], make: k => P.netBot(k, net, m) }; }
  if (kind === 'live') return { needs: [], make: L.liveBot };
  if (kind === 'hybrid') { const net = N.load(x), m = Number(y); if (!(m >= 0)) throw new Error('hybrid needs a margin'); return { needs: [], make: k => L.hybridBot(k, net, m) }; }
  if (kind === 'money') return { needs: [], make: () => L.SIM.bigMoney() }; // plain Big Money, the site's Easy
  if (kind === 'rollouts') return { needs: [], make: k => P.rolloutBot(k, Number(x), Number(y)) };
  if (kind === 'saved') { const s = SAVED.LIST.find(q => q.id === x); if (!s) throw new Error('unknown saved plan ' + x); return { needs: Array.from(new Set(s.buy.map(r => r.card))).filter(c => K.POOL.indexOf(c) >= 0), make: () => SAVED.bot(s) }; }
  const p = PARTNERS.find(q => q.id === kind);
  if (!p) throw new Error('unknown computer ' + spec);
  return { needs: p.needs, make: () => p.bot };
}
function run(o, log) {
  const a = maker(o.a), b = maker(o.b), rows = [], out = { games: 0, checked: 0, ends: { provinces: 0, piles: 0, rounds: 0 } };
  let asked = 0, changed = 0;
  B.ROLL.on = !!o.look;
  for (let i = o.from; i < o.to; i++) {
    const must = a.needs.concat(b.needs.filter(c => a.needs.indexOf(c) < 0)), k = o.group === 'rest' ? K.grouped('rest', o.split, o.seed, i, must) : K.kingdom(o.split, o.seed, i, must);
    const x = a.make(k), y = b.make(k);
    let sum = 0;
    for (let j = 0; j < o.pairs; j++) sum += pair(k, x, y, (Math.imul(o.seed + 5, 2654435761) ^ Math.imul(i * 4099 + j + 1, 1597334677)) >>> 0, out);
    if (x.stats) { asked += x.stats.asked; changed += x.stats.changed; }
    rows.push({ i, pairs: o.pairs, sum, k: k.join(',') });
    if (log) log('#' + i + ' ' + (100 * sum / o.pairs).toFixed(0) + '%');
  }
  return { a: o.a, b: o.b, split: o.split + (o.group === 'rest' ? '-rest' : ''), seed: o.seed, look: o.look, pairs: o.pairs, rows, games: out.games, checked: out.checked, illegal: 0, ends: out.ends, asked, changed };
}
module.exports = { run, maker, SIX };

if (require.main === module) {
  const o = require('./args.js')(process.argv, { a: 'hard', b: 'hard', split: 'any', seed: 1, from: 0, to: 10, pairs: 5, look: 1, group: 'any', out: '', quiet: 0 });
  const t0 = Date.now(), list = o.a === 'six' ? SIX : o.a === 'partners' ? PARTNERS.map(p => p.id) : o.a === 'saved' ? SAVED.LIST.map(s => 'saved:' + s.id) : [o.a], all = [];
  try {
    for (const a of list) {
      const r = run(Object.assign({}, o, { a }), o.quiet ? null : console.log);
      all.push(r);
      console.log(a + ' vs ' + o.b + ' on ' + o.split + (o.look ? '' : ' (no look-ahead)') + ': ' + show(summary(r.rows)) + '; ' + r.checked + ' answers checked, 0 illegal; ends ' + JSON.stringify(r.ends) +
        (r.asked ? '; changed ' + (100 * r.changed / r.asked).toFixed(1) + '% of ' + r.asked + ' buys' : '') + '; ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s');
    }
  } catch (e) { if (!(e instanceof IllegalMove)) throw e; console.error('ILLEGAL MOVE: ' + e.message); process.exitCode = 2; }
  if (o.out && !process.exitCode) { fs.mkdirSync(path.dirname(path.resolve(o.out)), { recursive: true }); fs.writeFileSync(o.out, JSON.stringify(all)); }
}
