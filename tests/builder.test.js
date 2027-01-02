// The engine rival (tools/net/builder.js). node tests/builder.test.js
'use strict';
const assert = require('assert'), E = require('../tools/net/frozen/engine.js'), X = require('../tools/net/builder.js'), P = require('../tools/net/player.js'), K = require('../tools/net/kingdoms.js'), { SeatGame } = require('../tools/net/seat-game.js');
const k = X.kingdoms('train', 3, 'trim', 1)[0], hard = P.hardBot(k), plain = P.plain(hard);
const LIST = [{ card: 'Province', turn: 9 }, { card: 'Duchy', prov: 4 }, { card: 'Estate', prov: 2 }, { card: 'Chapel', upTo: 1 }, { card: 'Laboratory', upTo: 5 }, { card: 'Market', upTo: 3 }, { card: 'Smithy', upTo: 3, room: 0 }, { card: 'Council Room', upTo: 3, room: 0 }, { card: 'Village', upTo: 6, need: 1 }, { card: 'Gold', upTo: 3 }, { card: 'Silver', upTo: 2 }, { card: 'Gold' }];
let n = 0; const t = (name, f) => { const r = f(); n++; console.log('ok   ' + name + (r ? '  (' + r + ')' : '')); };
const mix = (a, r) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const game = (kingdom, seed, a, b, rounds) => new SeatGame({ seed, kingdom, edition: 2, quiet: true, maxRounds: rounds || 80, first: 0, players: [{ name: 'a', bot: a }, { name: 'b', bot: b }] });

// every choice of two whole games asked again with everything hidden changed: piles shuffled, the rival's cards dealt again, other seed
function asked(make) {
  let bad = 0, all = 0; const r = E.mulberry32(4);
  for (const seat of [0, 1]) {
    const me = make(), spy = Object.assign({}, me, { decide: (req, g, p) => {
      const a = me.decide(req, g, p); if (req.kind !== 'buy' && req.kind !== 'action') return a;
      const o = g.players[1 - seat], pool = mix(o.hand.concat(o.draw, o.discard), r), h = o.hand.length, d = o.draw.length, z = Object.create(Object.getPrototypeOf(g));
      Object.assign(z, g, { setup: { seed: 99 }, rand: () => { throw new Error('the game\'s own dice'); } });
      const mine = Object.assign({}, p, { draw: mix(p.draw.slice(), r) }), his = Object.assign({}, o, { hand: pool.slice(0, h), draw: pool.slice(h, h + d), discard: pool.slice(h + d) }); z.players = seat ? [his, mine] : [mine, his];
      all++; if (me.decide(req, z, mine) !== a) bad++; return a;
    } });
    game(k, 5 + seat, seat ? plain : spy, seat ? spy : plain, 30);
  }
  return [all, bad];
}
t('it never uses what a person can\'t see; a planted peek is caught', () => {
  const [all, bad] = asked(() => X.bot(LIST, plain, 20)); assert.strictEqual(bad, 0); assert.ok(all > 40);
  const peek = asked(() => { const b = X.bot(LIST, plain, 0), d = b.decide; b.decide = (q, g, p) => (q.kind === 'buy' && g.players[1 - p.i].hand.includes('Silver') ? null : d(q, g, p)); return b; }); assert.ok(peek[1] > 0, 'peek missed');
  return all + ' choices';
});
// Real games on dice that can be copied. From every choice, a future with the same cards and the same dice must end as the real game does.
function futures(spoil) {
  let all = 0, off = 0;
  for (let s = 1; s < 7; s++) {
    const kk = X.kingdoms('train', 3, s % 2 ? 'trim' : 'no', 3)[s >> 1 > 2 ? 0 : s >> 1], pl = P.plain(P.hardBot(kk)), habit = X.bot(LIST, pl, 0), said = []; let at = -1;
    const dice = (from, tell) => { let j = from; return () => { j++; if (tell) at = j; return E.mulberry32((s * 1000003 + j) >>> 0)(); }; };
    const spy = Object.assign({}, habit, { decide: (req, g, p) => {
      if (at < 0) { at = 0; g.rand = dice(0, true); }
      const a = habit.decide(req, g, p); if (req.kind !== 'action' && req.kind !== 'buy') return a;
      const f = Object.create(X.Future.prototype); for (const x of ['ed', 'n', 'maxRounds', 'kingdom', 'startProvinces', 'first', 'cur', 'round', 'phase', 'actions', 'buys', 'coins', 'merchants', 'silverDone', 'costOff', 'playedN']) f[x] = g[x];
      Object.assign(f, { quiet: true, supply: Object.assign({}, g.supply), trash: [], log: [], turns: [], rand: dice(at), players: g.players.map(o => ({ i: o.i, name: '', bot: o.i ? pl : { list: LIST }, draw: o.draw.slice(), hand: o.hand.slice(), discard: o.discard.slice(), play: o.play.slice(), turns: o.turns })) });
      if (spoil) spoil(f); f.gen = f.rest(f.players[0], a); f.advance(undefined); said.push(JSON.stringify([f.result.vp, f.result.turns, f.result.winners])); return a;
    } });
    const g = game(kk, s, spy, pl), real = JSON.stringify([g.result.vp, g.result.turns, g.result.winners]); all += said.length; off += said.filter(x => x !== real).length;
  }
  return [all, off];
}
t('a future from the middle of a turn follows the real rules: same cards, same dice, same end; planted faults are caught', () => {
  const [all, off] = futures(); assert.strictEqual(off, 0, off + ' of ' + all + ' end differently'); assert.ok(all > 150);
  for (const [what, f] of [['a buy too many', x => { x.buys++; }], ['no money yet', x => { x.coins = 0; }], ['a turn too few', x => { x.players[1].turns--; }]]) assert.ok(futures(f)[1] > 0, what + ' was missed');
  return all + ' futures';
});
t('legal all the way: whole games with thinking', () => { let c = 0; for (let s = 0; s < 2; s++) c += game(k, 40 + s, X.bot(LIST, plain, 20), hard, 40).checked; return c + ' answers'; });
t('its kingdoms: Village, a card that draws, an extra buy, never Gardens + Workshop, held out', () => { for (const q of ['trim', 'no']) for (const x of X.kingdoms('final', 9, q, 30)) { assert.strictEqual(K.splitOf(x), 'final'); assert.ok(x.includes('Village') && ['Market', 'Festival', 'Council Room'].some(c => x.includes(c)) && !(x.includes('Gardens') && x.includes('Workshop'))); assert.strictEqual(x.includes('Chapel') || x.includes('Sentry'), q === 'trim'); } });
console.log(n + ' passed');
