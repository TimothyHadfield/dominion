// Training data: games between today's best computers' plans, with some random buys mixed in so the network also sees
// decks Hard would not build. At a share of the buys every sensible card is tried out by rollouts (rollout.js).
// Run: node tools/net/data.js --split train --from 0 --to 50 --games 40 --k 16 --seed 1 --out data/a.bin [--minutes 100]
// File: 4 bytes header length, JSON header, then records of header.rec bytes:
//   encoded position (Int8 x SIZE), label per buy (34 x 2*wins, 255 = not tried), plan's buy, 2*final result, kingdom number (4)
'use strict';
const fs = require('fs'), path = require('path');
const E = require('./frozen/engine.js');
const X = require('./encode.js');
const K = require('./kingdoms.js');
const P = require('./player.js');
const R = require('./rollout.js');
const { SeatGame } = require('./seat-game.js');

const REC = X.SIZE + X.ACTS + 1 + 1 + 4;

// One game on kingdom number kn. Returns its records (Buffers). Same arguments, same records.
function gameRecords(kingdom, kn, seed, o) {
  const r = E.mulberry32(seed), ranked = K.hardPlans(kingdom), hard = P.plain(ranked[0]), recs = [[], []];
  const wild = r() < o.wildGames; // some whole games wander a lot more
  const eps = wild ? 0.5 : o.eps;
  const bots = [0, 1].map(seat => {
    const mine = P.plain(r() < 0.6 ? ranked[0] : ranked[Math.floor(r() * ranked.length)]);
    return Object.assign({}, mine, { id: 'data', decide: (req, g, p) => {
      if (req.kind !== 'buy' || P.endgame(g)) return require('./frozen/bots.js').decide(req, g, p);
      const move = P.planMove(hard, g, p), v = X.publicView(g, seat), ch = X.choices(v, move);
      if (ch.length > 1 && r() < o.label) {
        const b = Buffer.alloc(REC, 255), x = X.encode(v, hard, move);
        Buffer.from(x.buffer, x.byteOffset, x.length).copy(b, 0);
        const w = R.label(g, p, hard, ch, o.k, Math.floor(r() * 4294967296), false);
        ch.forEach((i, j) => { b[X.SIZE + i] = Math.round(2 * w[j]); });
        b[X.SIZE + X.ACTS] = move == null ? X.NONE : X.IDX[move];
        b.writeUInt32LE(kn >>> 0, X.SIZE + X.ACTS + 2);
        recs[seat].push(b);
      }
      if (r() < eps && ch.length > 1) { const i = ch[Math.floor(r() * ch.length)]; return i === X.NONE ? null : X.LIST[i]; }
      return P.planMove(mine, g, p);
    } });
  });
  const g = new SeatGame({ seed: (seed ^ 0x9e3779b9) >>> 0, kingdom, edition: 2, quiet: true, maxRounds: 80, first: 0, players: bots.map((b, i) => ({ name: 'P' + i, bot: b })) });
  const w = g.result.winners;
  recs.forEach((list, seat) => { for (const b of list) b[X.SIZE + X.ACTS + 1] = w.indexOf(seat) >= 0 ? 2 / w.length : 0; });
  return recs[0].concat(recs[1]);
}
const DEFAULTS = { k: 16, eps: 0.1, wildGames: 0.2, label: 0.5 };
function header(o) { return Object.assign({ encV: X.ENC_V, size: X.SIZE, acts: X.ACTS, rec: REC }, o); }
function make(split, seed, from, to, games, o, onRecs, stop) {
  o = Object.assign({}, DEFAULTS, o);
  let n = 0, kDone = 0;
  for (let i = from; i < to; i++) {
    if (stop && stop()) break;
    const k = K.kingdom(split, seed, i);
    for (let j = 0; j < games; j++) {
      const rs = gameRecords(k, i, (Math.imul(seed + 17, 2654435761) ^ Math.imul(i * 1009 + j + 1, 1597334677)) >>> 0, o);
      n += rs.length; onRecs(rs);
    }
    kDone++;
  }
  return { records: n, kingdoms: kDone };
}
// All records of one split under a folder, as one object the trainer reads. Each file says itself which split it is.
function load(dir, split, max) {
  const files = fs.readdirSync(dir, { recursive: true }).map(String).filter(f => f.endsWith('.bin')).sort().map(f => path.join(dir, f));
  const parts = []; let h = null, n = 0;
  for (const f of files) {
    const b = fs.readFileSync(f), L = b.readUInt32LE(0), hh = JSON.parse(b.toString('utf8', 4, 4 + L));
    if (hh.encV !== X.ENC_V || hh.rec !== REC) throw new Error(f + ': other input version');
    if (hh.split !== split) continue;
    if (h && h.k !== hh.k) throw new Error(f + ': other number of rollouts (' + hh.k + ')');
    h = h || hh;
    const body = b.subarray(4 + L), c = Math.floor(body.length / REC);
    parts.push(body.subarray(0, c * REC)); n += c;
  }
  if (!h) throw new Error('no ' + split + ' data in ' + dir);
  return wrap(parts, n, h, max);
}
function wrap(parts, n, h, max) {
  n = Math.min(n, max || Infinity);
  const X8 = new Int8Array(n * X.SIZE), L = new Uint8Array(n * X.ACTS), plan = new Uint8Array(n), res = new Uint8Array(n), kn = new Uint32Array(n);
  let i = 0;
  for (const p of parts) for (let o = 0; o + REC <= p.length && i < n; o += REC, i++) {
    X8.set(new Int8Array(p.buffer, p.byteOffset + o, X.SIZE), i * X.SIZE);
    L.set(p.subarray(o + X.SIZE, o + X.SIZE + X.ACTS), i * X.ACTS);
    plan[i] = p[o + X.SIZE + X.ACTS]; res[i] = p[o + X.SIZE + X.ACTS + 1]; kn[i] = p.readUInt32LE(o + X.SIZE + X.ACTS + 2);
  }
  return { n, x: X8, label: L, plan, res, kn, k: h.k, split: h.split };
}
module.exports = { make, gameRecords, load, wrap, header, REC, DEFAULTS };

if (require.main === module) {
  const a = require('./args.js')(process.argv, { split: 'train', from: 0, to: 2, games: 20, seed: 1, out: 'data.bin', minutes: 0, k: DEFAULTS.k, eps: DEFAULTS.eps, wildGames: DEFAULTS.wildGames, label: DEFAULTS.label });
  fs.mkdirSync(path.dirname(path.resolve(a.out)), { recursive: true });
  const t0 = Date.now(), fd = fs.openSync(a.out, 'w');
  const h = Buffer.from(JSON.stringify(header({ split: a.split, k: a.k, seed: a.seed, from: a.from, to: a.to, games: a.games, eps: a.eps, wildGames: a.wildGames, label: a.label })));
  const L = Buffer.alloc(4); L.writeUInt32LE(h.length); fs.writeSync(fd, Buffer.concat([L, h]));
  const r = make(a.split, a.seed, a.from, a.to, a.games, a, rs => { if (rs.length) fs.writeSync(fd, Buffer.concat(rs)); },
    a.minutes ? () => Date.now() - t0 > a.minutes * 60000 : null);
  fs.closeSync(fd);
  console.log(JSON.stringify(Object.assign({ out: a.out, seconds: Math.round((Date.now() - t0) / 1000) }, r)));
}
