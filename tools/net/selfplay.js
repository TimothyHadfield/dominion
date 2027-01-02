// Self-play data (docs/neural-computer-plan.md, "Self-play"). The current net plays; its rival is the same net (60%), frozen Hard's
// plan (20%) or a saved plan / Big Money (20%). At a share of the net's buys every sensible card is tried: bought, then the net plays
// on as itself and the rival as itself, k times with the same shuffles for every card. Same file format as data.js.
//   node tools/net/selfplay.js --net tools/net/nets/round0.json --split train --seed 1101 --from 0 --to 10 --games 8 --out out/a.bin --minutes 100
'use strict';
const fs = require('fs'), path = require('path');
const E = require('./frozen/engine.js'), B = require('./frozen/bots.js'), S = require('./frozen/sim.js');
const X = require('./encode.js'), K = require('./kingdoms.js'), P = require('./player.js'), R = require('./rollout.js'), D = require('./data.js'), N = require('./net.js'), SAVED = require('./saved.js');
const { SeatGame } = require('./seat-game.js');
const REC = D.REC;

// who sits across: [kind, computer]. Kingdoms with a fitting saved plan meet one in 3 of 4 of the "plan" games, else Big Money.
function rival(r, k, hard, me) {
  const u = r();
  if (u < 0.6) return ['net', me];
  if (u < 0.8) return ['hard', hard];
  const fit = SAVED.fitting(k);
  if (fit.length && r() < 0.75) return ['saved', fit[Math.floor(r() * fit.length)]];
  return ['money', P.plain(S.bigMoney())];
}
// which cards to try: the plan's, the net's 3 best, and others at random, `n` in all (the others stay "not tried")
function sample(r, ch, plan, d, n) {
  if (ch.length <= n) return ch;
  const top = ch.filter(c => c !== plan).sort((a, b) => d[b] - d[a]), take = [plan].concat(top.splice(0, 3));
  while (take.length < n) take.push(top.splice(Math.floor(r() * top.length), 1)[0]);
  return ch.filter(c => take.includes(c));
}
function gameRecords(kingdom, kn, seed, net, o) {
  const r = E.mulberry32(seed), hard = P.plain(K.hardPlans(kingdom)[0]), me = P.quick(P.netBot(kingdom, net, o.margin));
  const [kind, other] = rival(r, kingdom, hard, me), seat = r() < 0.5 ? 0 : 1, eps = r() < o.wildGames ? 0.5 : o.eps;
  const play = seat ? [other, me] : [me, other], recs = [[], []];
  const bots = play.map((b, i) => {
    if (b !== me) return b;
    return Object.assign({}, me, { decide: (req, g, p) => {
      if (req.kind !== 'buy' || P.endgame(g)) return me.decide(req, g, p);
      const move = P.planMove(hard, g, p), v = X.publicView(g, i), ch = X.choices(v, move);
      if (ch.length > 1 && r() < o.label) {
        const b = Buffer.alloc(REC, 255), x = X.encode(v, hard, move);
        Buffer.from(x.buffer, x.byteOffset, x.length).copy(b, 0);
        const mv = move == null ? X.NONE : X.IDX[move], tried = sample(r, ch, mv, net.run(x).d, o.tries);
        const w = R.label(g, p, play, tried, o.k, Math.floor(r() * 4294967296), false);
        tried.forEach((c, j) => { b[X.SIZE + c] = Math.round(2 * w[j]); });
        b[X.SIZE + X.ACTS] = mv;
        b.writeUInt32LE(kn >>> 0, X.SIZE + X.ACTS + 2);
        recs[i].push(b);
      }
      if (r() < eps && ch.length > 1) { const c = ch[Math.floor(r() * ch.length)]; return c === X.NONE ? null : X.LIST[c]; }
      return me.decide(req, g, p);
    } });
  });
  const g = new SeatGame({ seed: (seed ^ 0x9e3779b9) >>> 0, kingdom, edition: 2, quiet: true, maxRounds: 80, first: 0, players: bots.map((b, i) => ({ name: 'P' + i, bot: b })) });
  const w = g.result.winners;
  recs.forEach((list, i) => { for (const b of list) b[X.SIZE + X.ACTS + 1] = w.indexOf(i) >= 0 ? 2 / w.length : 0; });
  return { recs: recs[0].concat(recs[1]), kind };
}
const DEFAULTS = { k: 10, eps: 0.1, wildGames: 0.1, label: 0.5, margin: 0.02, tries: 7, both: 0 }; // both: n = every n-th kingdom has Gardens and Workshop
function make(net, split, seed, from, to, games, o, onRecs, stop) {
  o = Object.assign({}, DEFAULTS, o); const out = { records: 0, kingdoms: 0, rivals: {} };
  for (let i = from; i < to; i++) {
    if (stop && stop()) break;
    const k = o.both && i % o.both === o.both - 1 ? K.grouped('both', split, seed, i) : K.kingdom(split, seed, i);
    for (let j = 0; j < games; j++) {
      const g = gameRecords(k, i, (Math.imul(seed + 17, 2654435761) ^ Math.imul(i * 1009 + j + 1, 1597334677)) >>> 0, net, o);
      out.records += g.recs.length; out.rivals[g.kind] = (out.rivals[g.kind] || 0) + 1; onRecs(g.recs);
    }
    out.kingdoms++;
  }
  return out;
}
module.exports = { make, gameRecords, sample, DEFAULTS };

if (require.main === module) {
  const a = require('./args.js')(process.argv, Object.assign({ net: '', split: 'train', seed: 1, from: 0, to: 1, games: 8, out: 'data.bin', minutes: 0 }, DEFAULTS));
  const net = N.load(a.net), t0 = Date.now(), cpu0 = process.cpuUsage(); B.ROLL.on = false;
  fs.mkdirSync(path.dirname(path.resolve(a.out)), { recursive: true });
  const fd = fs.openSync(a.out, 'w'), h = Buffer.from(JSON.stringify(D.header(a))), L = Buffer.alloc(4); L.writeUInt32LE(h.length); fs.writeSync(fd, Buffer.concat([L, h]));
  const r = make(net, a.split, a.seed, a.from, a.to, a.games, a, rs => { if (rs.length) fs.writeSync(fd, Buffer.concat(rs)); }, a.minutes ? () => Date.now() - t0 > a.minutes * 60000 : null);
  fs.closeSync(fd); const c = process.cpuUsage(cpu0), sec = (c.user + c.system) / 1e6;
  console.log(JSON.stringify(Object.assign({ out: a.out, seconds: Math.round((Date.now() - t0) / 1000), cpuMsPerRecord: +(1000 * sec / Math.max(1, r.records)).toFixed(1) }, r)));
}
