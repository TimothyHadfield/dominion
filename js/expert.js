/* The "Expert" level, page side. The thinking is js/expert-brain.js and always runs in js/expert-worker.js, never here.
 *   DomExpert.can(kingdom, edition, opponents)  does it play this game?
 *   DomExpert.choose(g, seat, plan)  -> Promise of the answer for the seat the live game g is waiting for
 *   DomExpert.load() / stop()        get it ready / forget the answer being worked out
 * In the engine the Expert's seat has no computer of its own, so the game waits there like for a person (js/app.js expertTurn).
 * It is handed a "table": what that seat may know. Its own draw pile goes in sorted, the rival's unseen cards as one sorted
 * heap with the sizes of hand and draw pile, and never the seed. The answer must be legal by js/engine.js, or it counts as a
 * failure. It never falls back to another level: a failure is an error the page shows.
 */
(function () {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports;
  const C = node ? require('./cards.js') : self.DomCards;
  const WORKER = 'js/expert-worker.js?v=1';
  const ANSWER_MS = 15000;   // no answer after this long = broken (one takes well under a second)
  const PIECE_MS = 20000;    // loading: no new piece of the files for this long
  const LOAD_MS = 60000;     // loading, all in all. All three count only while the page is in sight
  const POOL = new Set(C.pool(2, 'base'));   // the cards it was trained on

  const can = (kingdom, edition, opponents) => opponents === 1 && edition === 2 && kingdom.length === 10 && kingdom.every(c => POOL.has(c));

  const sorted = a => a.slice().sort();
  function table(g, seat, plan) {
    const p = g.players[seat], r = g.players[1 - seat];
    return {
      seat, plan, req: JSON.parse(JSON.stringify(g.pending)), ed: g.ed, kingdom: g.kingdom.slice(), supply: Object.assign({}, g.supply), startProvinces: g.startProvinces, maxRounds: g.maxRounds,
      trash: sorted(g.trash), first: g.first, cur: g.cur, round: g.round, phase: g.phase, actions: g.actions, buys: g.buys, coins: g.coins, costOff: g.costOff || 0,
      merchants: g.merchants, silverDone: g.silverDone, playedN: g.playedN,
      hand: p.hand.slice(), draw: sorted(p.draw), discard: p.discard.slice(), play: p.play.slice(), turns: p.turns,   // its own discards as they lie: it put them there
      rival: { unseen: sorted(r.hand.concat(r.draw, r.discard)), hand: r.hand.length, draw: r.draw.length, play: r.play.slice(), turns: r.turns },
    };
  }

  const outOfSight = () => typeof document !== 'undefined' && document.hidden;
  /** start() makes the worker, hidden() says if the page is out of sight; limits = {answer, piece, load} (the tests hand in pretend ones). */
  function create(start, limits, hidden) {
    const L = Object.assign({ answer: ANSWER_MS, piece: PIECE_MS, load: LOAD_MS }, limits); hidden = hidden || outOfSight;
    let w = null, loading = null, ready = false, seq = 0;
    const waiting = new Map();
    function end(err) {   // everything waiting fails; the next question starts a new worker
      const all = Array.from(waiting.values());
      if (w) w.terminate();
      w = null; loading = null; ready = false; waiting.clear();
      for (const q of all) { clearInterval(q.timer); q.rej(err); }
    }
    function ask(msg, quiet, whole) {
      return new Promise((res, rej) => {
        const id = ++seq, step = quiet / 20, q = { res, rej, still: 0, all: 0 };
        // Small steps, not one long timer: a phone stops the worker while you are in another app, and a page that was
        // asleep gets one late step, not the whole time it slept.
        q.timer = setInterval(() => { if (hidden()) return; q.still += step; q.all += step; if (q.still >= quiet || q.all >= whole) end(new Error('expert: no answer')); }, step);
        waiting.set(id, q);
        w.postMessage(Object.assign({ id }, msg));
      });
    }
    function load() {
      if (loading) return loading;
      try {
        const mine = w = start();
        w.onmessage = e => {
          const d = e.data || {}, q = waiting.get(d.id);
          if (w !== mine) return;
          if (d.error) { end(new Error(d.error)); return; }
          if (!q) return;
          if (d.more) { q.still = 0; return; }
          waiting.delete(d.id); clearInterval(q.timer); q.res(d);
        };
        w.onerror = e => { if (e && e.preventDefault) e.preventDefault(); if (w === mine) end(new Error('expert: ' + ((e && e.message) || 'worker'))); };
      } catch (e) { w = null; return Promise.reject(e); }
      loading = ask({ load: true }, L.piece, L.load).then(() => { ready = true; });
      return loading;
    }
    // One failure is tried again quietly, with a new worker; the second is an error.
    const twice = f => f().catch(e => { if (/stopped/.test(e.message)) throw e; return f(); });
    async function once(g, seat, plan) {
      const t = table(g, seat, plan);
      await load();
      const a = (await ask({ table: t }, L.answer, L.answer)).answer, ans = a === undefined ? null : a, why = g.invalid(g.pending, ans);
      if (why) { const e = new Error('expert: its answer is not legal here: ' + why); end(e); throw e; }
      return ans;
    }
    function stop() { if (waiting.size) end(new Error('expert: stopped')); }
    return { load: () => twice(load), choose: (g, seat, plan) => twice(() => once(g, seat, plan)), stop, get ready() { return ready; } };
  }

  const page = node ? null : create(() => new Worker(WORKER));
  const api = { can, table, create, load: () => page.load(), choose: (g, seat, plan) => page.choose(g, seat, plan), stop: () => page.stop(), ready: () => page.ready };
  if (node) module.exports = api; else self.DomExpert = api;
})();
