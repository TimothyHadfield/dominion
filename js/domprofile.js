/* domprofile.js: Dominion's part of the player profile (shared kit js/profile.js, never edit that one here):
   the computer levels' ratings, the achievements, the Daily game and turning a game into a result.

   What counts as one game: a whole game vs computers. Leaving before the end counts as a loss.
   A game where you used Undo counts as "with help" and isn't rated. Online games are logged but not
   rated; the guided first game isn't counted. Plain script: window.DomProfile in the browser, module.exports in node. */
(function (root) {
  'use strict';
  // Elo of each level from head-to-head games (tools/measure-levels.js, progress.md):
  // difference = 400·log10(p / (1 − p)), rounded to 10, Easy anchored at 1200. Ladder of 2026-10-27 with Hard's
  // endgame look-ahead (6,000 games a pair): Medium beats Easy 76.8% (+208), Hard beats Medium 63.1% (+93) and
  // Easy 84.5% (+295): Hard = mean of 1501 and 1495. (Before the look-ahead: 59.9% / 82.3%, Hard 1470.)
  const LEVELS = [{ id: 'easy', name: 'Easy', rating: 1200 }, { id: 'medium', name: 'Medium', rating: 1410 }, { id: 'hard', name: 'Hard', rating: 1500 }, { id: 'expert', name: 'Expert', rating: 1560 }];
  const RANK = { easy: 0, medium: 1, hard: 2, expert: 3 };

  const won = c => !!(c.last && c.last.won);
  const ex = c => (c.last && c.last.extra) || {};
  const ACH = [
    { id: 'first', title: 'First win', desc: 'Win a game of Dominion', test: c => c.stats.wins >= 1 },
    { id: 'medium', title: 'Landholder', desc: 'Win against Medium', test: c => won(c) && RANK[c.last.level] >= 1 },
    { id: 'hard', title: 'Crowned', desc: 'Win against Hard', test: c => won(c) && RANK[c.last.level] >= 2 },
    { id: 'table', title: 'Full table', desc: 'Win against 3 computers', test: c => won(c) && ex(c).opps >= 3 },
    { id: 'double', title: 'Double Province', desc: 'Buy 2 Provinces in one turn', test: c => ex(c).bestTurn >= 2 },
    { id: 'six', title: 'Six Provinces', desc: 'Own 6 Provinces at the end of a game', test: c => ex(c).provinces >= 6 },
    { id: 'landslide', title: 'Landslide', desc: 'Win by 20 points or more', test: c => won(c) && ex(c).margin >= 20 },
    { id: 'gardens', title: 'Green thumb', desc: 'Win with 4 or more Gardens', test: c => won(c) && ex(c).gardens >= 4 },
    { id: 'streak', title: 'Hat trick', desc: 'Win 3 in a row', test: c => c.stats.bestStreak >= 3 },
    { id: 'daily', title: 'Daily ruler', desc: '3-day Daily streak', test: c => c.daily.streak >= 3 },
  ];

  // Today's Daily game: the same 2nd-edition kingdom and the same shuffles for everyone that day, you vs 1 Hard.
  const DAILY = { level: 'hard', opps: 1, edition: 2 };

  // Names for the Stats tab (the game log, kit 2.0)
  const LOG = { scoreName: 'Points', othersName: 'Best opponent', roundsName: 'Turns', note: 'No undo, hints or odds. Quitting is a loss.',
    x: { prov: { name: 'Provinces', dp: 1 }, money: { name: 'Money per turn', dp: 1 }, eight: { name: 'Turns with $8 or more', pct: true }, deck: { name: 'Cards in your deck', dp: 1 }, act: { name: 'Actions played per turn', dp: 1 }, curse: { name: 'Curses', dp: 1 }, best: { name: 'Same buy as the simulator', pct: true } } };
  const variant = v => (v.edition === 1 ? '1st' : '2nd') + ' edition' + (root.DomCards && (v.kingdom || []).some(c => (root.DomCards.CARDS[c] || {}).set === 'intrigue') ? ', Intrigue' : '');
  const seatOf = (v, me) => (v.turns[0] ? (me - v.turns[0].seat + v.players.length) % v.players.length + 1 : null);
  function details(v, me) {
    const p = v.players[me], T = v.turns.filter(t => t.seat === me), A = T.filter((t, i) => v.over || i < T.length - 1), n = A.length, sum = f => A.reduce((a, t) => a + f(t), 0);
    const key = l => l.slice().sort().join('|'), sg = A.filter(t => t.suggest), avg = f => (n ? Math.round(sum(f) / n * 100) / 100 : null);
    return { score: p.vp, others: v.players.filter(q => q.seat !== me).map(q => q.vp), rounds: p.turns, players: v.players.length, seat: seatOf(v, me), variant: variant(v),
      x: { prov: p.owned.Province || 0, money: avg(t => t.coins || 0), eight: n ? A.filter(t => t.coins >= 8).length / n : null, deck: p.total, act: avg(t => (t.played || []).filter(c => TREASURE.indexOf(c) < 0).length), curse: p.owned.Curse || 0,
        best: sg.length ? sg.filter(t => key(t.suggest) === key(t.bought)).length / sg.length : null } };
  }
  const TREASURE = ['Copper', 'Silver', 'Gold', 'Farm', 'Harem'];

  function init(onDaily) {
    if (!root.Profile) return false;
    root.Profile.init({
      game: 'dominion', levels: LEVELS, achievements: ACH, draws: true,
      modes: { computer: { name: 'vs computer' }, help: { name: 'With help' }, online: { name: 'Online' } }, log: LOG,
      daily: { title: 'Daily kingdom', onPlay: () => onDaily && onDaily() },
    });
    return true;
  }

  /** Today's kingdom: 10 cards drawn with the day's seeded random numbers (same list for everyone). */
  function dailyKingdom(pool, rng) {
    const p = pool.slice().sort();
    for (let i = p.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); const t = p[i]; p[i] = p[j]; p[j] = t; }
    return p.slice(0, 10);
  }

  /** What a game adds up to for me, from the engine's view (v = DomEngine.view(state, me)). */
  function summary(v, me) {
    const mine = v.players[me];
    let opp = -Infinity;
    v.players.forEach(pl => { if (pl.seat !== me) opp = Math.max(opp, pl.vp); });
    let bestTurn = 0;
    v.turns.forEach(t => { if (t.seat === me) bestTurn = Math.max(bestTurn, t.bought.filter(c => c === 'Province').length); });
    return {
      vp: mine.vp, margin: mine.vp - opp, opps: v.players.length - 1, bestTurn,
      provinces: mine.owned.Province || 0, gardens: mine.owned.Gardens || 0, curses: mine.owned.Curse || 0, turns: mine.turns,
    };
  }

  /** A finished (or abandoned) game -> Profile.recordResult input. g: { v, me, level, helped, daily } */
  function result(g) {
    const v = g.v, me = g.me;
    let w = false, draw = false;
    if (v.over && v.result) {
      const win = v.result.winners;
      if (win.indexOf(me) >= 0) { if (win.length > 1) draw = true; else w = true; }
    }
    const mode = g.helped ? 'help' : 'computer';
    const extra = summary(v, me);
    if (!v.over) extra.quit = true;
    return { mode, level: mode === 'computer' ? g.level : null, won: w, draw, score: extra.vp, daily: !!g.daily, extra };
  }

  const api = { LEVELS, ACH, DAILY, RANK, LOG, variant, seatOf, details, init, dailyKingdom, summary, result };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.DomProfile = api;
})(typeof window !== 'undefined' ? window : globalThis);
