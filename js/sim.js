/* Simulator: strategy library, whole-game runner and the "best simple plan" finder.
   Same method as the classic Dominion simulators (Geronimoo's, Dominiate): buy-rule bots
   play thousands of games head to head and we count wins (ties count half). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./cards.js'), require('./engine.js'), require('./bots.js'),
      (function () { try { return require('./strength-data.js'); } catch (e) { return null; } })());
  } else root.DomSim = factory(root.DomCards, root.DomEngine, root.DomBots, root.DomStrength || null);
})(typeof self !== 'undefined' ? self : this, function (Cards, Engine, Bots, Strength) {
  'use strict';
  const { CARDS, is } = Cards;

  const END = [{ card: 'Province' }, { card: 'Duchy', prov: 4 }, { card: 'Estate', prov: 2 }];
  // Hard's tuned endgame: no Province until the deck holds $16 of Treasure (measured +2.7% vs untuned, 4000 games)
  const END_T = [{ card: 'Province', minMoney: 16 }, { card: 'Province', prov: 4 }, { card: 'Duchy', prov: 4 }, { card: 'Estate', prov: 2 }];
  // Victory cards that do nothing else (Gardens, Duke) can't be 'Big Money + X'; Mill, Nobles, Farm can
  const pureVictory = x => is(x, 'Victory') && !is(x, 'Action') && !is(x, 'Treasure');
  const plural = x => (x === 'Nobles' ? x : /y$/.test(x) ? x.slice(0, -1) + 'ies' : /(ch|sh|s)$/.test(x) ? x + 'es' : x + 's');
  function bigMoney() {
    return { id: 'bm', label: 'Big Money', buy: END.concat([{ card: 'Gold' }, { card: 'Duchy', prov: 6 }, { card: 'Silver' }]) };
  }
  // Big Money plus one kingdom card. Terminals (no +Action) are capped so they don't collide.
  // early: the card comes before Gold and the 2nd copy at 11 cards (tuned per card, 2026-10-27: Witch 64% -> 76%
  // vs Big Money + Witch, Militia 60% -> 63%; scratchpad tune.js).
  function withCard(x, k, tuned, early) {
    const nonTerm = Bots.NON_TERMINAL.has(x);
    const rules = [];
    // cheap cantrips would crowd out Silver, so they're capped at 2
    if (nonTerm) rules.push({ card: x, upTo: CARDS[x].cost >= 5 ? 8 : 2 });
    else {
      rules.push({ card: x, upTo: 1 });
      if (k >= 2) rules.push({ card: x, upTo: 2, minDeck: early ? 11 : 16 });
      if (k >= 3) rules.push({ card: x, upTo: 3, minDeck: 24 });
    }
    const first = early || CARDS[x].cost >= 6;
    const pre = first ? rules : [];
    const post = first ? [] : rules;
    const label = (nonTerm ? 'Big Money + ' + plural(x) : 'Big Money + ' + (k > 1 ? k + ' ' + plural(x) : x)) + (early ? ', early' : '');
    return {
      id: 'bm+' + x + (nonTerm ? '' : ':' + k) + (tuned ? '+t' : '') + (early ? 'e' : ''), label, ppr: !!tuned, key: x,
      buy: (tuned ? END_T : END).concat(pre, [{ card: 'Gold' }, { card: 'Duchy', prov: 6 }], post, [{ card: 'Silver' }]),
    };
  }
  function twoCards(x, y) {
    return {
      id: 'bm+' + x + '+' + y, label: 'Big Money + ' + x + ' + ' + y, ppr: true,
      buy: END_T.concat([{ card: 'Gold' }, { card: 'Duchy', prov: 6 }, { card: x, upTo: 1 }, { card: y, upTo: 1 }, { card: x, upTo: 2, minDeck: 18 }, { card: 'Silver' }]),
    };
  }
  function villageDraw(v, d) {
    return {
      id: 'eng:' + v + '+' + d, label: d + ' + ' + v + ' engine', ppr: true,
      buy: END_T.concat([{ card: 'Gold' }, { card: 'Duchy', prov: 6 }, { card: v, lessThan: d }, { card: d, upTo: 4 }, { card: 'Silver' }]),
    };
  }
  // Workshop's recipe (2027-01-02) came from a search against its own counter-plans (docs/gardens-hole.md): the older one, still
  // used for the other two gainers, lost about 80% to a plain 'Gardens first, then Workshops' rush.
  // That recipe is for 2 players. With 3 or 4, several computers racing each other handed the game to whoever played money (Big Money won
  // 88% among two of them, 7% among two with the older recipe), so those tables have their own (docs/gardens-34.md): many = 3 or 4 is
  // the recipe for that many players, any other true value the older one, which the search still uses to decide whether to rush there.
  function gardens(g, many) {
    if (g === 'Workshop' && (many === 3 || many === 4)) return {
      id: 'gardens:Workshop:' + many, label: 'Workshop / Gardens rush', ppr: true,
      buy: many === 3 ? [{ card: 'Workshop', upTo: 2 }, { card: 'Province' }, { card: 'Duchy' }, { card: 'Gardens', pileLE: ['Workshop', 3] }, { card: 'Gold', pileLE: ['Gardens', 5] },
        { card: 'Workshop', upTo: 7, pileLE: ['Estate', 0] }, { card: 'Gardens', pileLE: ['Duchy', 11] }, { card: 'Estate', pileLE: ['Gardens', 6] }, { card: 'Silver', upTo: 3 },
        { card: 'Workshop', upTo: 9 }, { card: 'Gardens', upTo: 3 }, { card: 'Copper' }]
        : [{ card: 'Workshop', upTo: 2 }, { card: 'Province' }, { card: 'Duchy' }, { card: 'Gardens', pileLE: ['Workshop', 5] }, { card: 'Estate', pileLE: ['Gardens', 3] },
          { card: 'Workshop', upTo: 3 }, { card: 'Estate', pileLE: ['Duchy', 4] }, { card: 'Gold', pileLE: ['Estate', 0], minDeck: 15 }, { card: 'Estate', pileLE: ['Workshop', 4] },
          { card: 'Workshop', upTo: 10 }, { card: 'Copper' }],
    };
    if (g === 'Workshop' && !many) return {
      id: 'gardens:' + g, label: g + ' / Gardens rush', ppr: true,
      buy: [{ card: 'Province' }, { card: 'Duchy', pileLE: ['Estate', 7] }, { card: 'Gardens', pileLE: [g, 6] }, { card: g, upTo: 2 },
        { card: 'Duchy' }, { card: 'Estate', pileLE: [g, 3] }, { card: 'Silver', upTo: 7 }, { card: 'Gardens' },
        { card: 'Estate', pileLE: ['Gardens', 4] }, { card: 'Copper' }],
    };
    return {
      id: 'gardens:' + g + (g === 'Workshop' ? ':many' : ''), label: g + ' / Gardens rush', ppr: true,
      // gainers first, then Gardens (Gardens-first measured 1% vs Big Money, this order 90%; 600 games, 2026-10-19)
      buy: [{ card: 'Province' }, { card: g, upTo: 8 }, { card: 'Gardens' }, { card: 'Duchy', pileLE: ['Gardens', 0] }, { card: g, upTo: 10 },
        { card: 'Estate', pileLE: ['Gardens', 2] }, { card: 'Silver', upTo: 1 }, { card: 'Copper' }],
    };
  }

  // Duke (Intrigue): Big Money that greens on Duchies and Dukes a little earlier
  function dukes() {
    return {
      id: 'dukes', label: 'Big Money + Duchies & Dukes', ppr: true,
      buy: [{ card: 'Province', minMoney: 16 }, { card: 'Province', prov: 4 }, { card: 'Duchy', prov: 6 }, { card: 'Duke', prov: 6 }, { card: 'Estate', prov: 2 },
        { card: 'Gold' }, { card: 'Duchy', prov: 7 }, { card: 'Duke', prov: 7 }, { card: 'Silver' }],
    };
  }

  // Hard's candidate plans (all with the tuned endgame).
  function candidates(kingdom, v, many) {
    const out = [Object.assign(bigMoney(), { id: 'bm+t', ppr: true, buy: END_T.concat([{ card: 'Gold' }, { card: 'Duchy', prov: 6 }, { card: 'Silver' }]) })];
    for (const x of kingdom) {
      if (pureVictory(x)) continue;
      if (Bots.NON_TERMINAL.has(x)) out.push(withCard(x, 1, true));
      else {
        out.push(withCard(x, 1, true)); out.push(withCard(x, 2, true));
        if (v >= 2 && CARDS[x].cost < 6 && CARDS[x].cost >= 3) out.push(withCard(x, 2, true, true));
      }
    }
    // two different terminals: the three best singles by the measured table, paired
    const tab = Strength && Strength.byCard;
    if (tab) {
      const top = kingdom.filter(x => !pureVictory(x) && !Bots.NON_TERMINAL.has(x) && tab[x]).sort((a, b) => tab[b].win - tab[a].win).slice(0, 3);
      for (let i = 0; i < top.length; i++) for (let j = i + 1; j < top.length; j++) out.push(twoCards(top[i], top[j]));
    }
    if (kingdom.indexOf('Gardens') >= 0) {
      for (const g of ['Workshop', 'Woodcutter', 'Ironworks']) if (kingdom.indexOf(g) >= 0) out.push(gardens(g, many));
    }
    const villages = kingdom.filter(x => ['Village', 'Festival', 'Mining Village', 'Shanty Town'].indexOf(x) >= 0);
    const draws = kingdom.filter(x => ['Smithy', 'Council Room', 'Library', 'Witch', 'Moat', 'Torturer', 'Courtyard', 'Masquerade', 'Diplomat', 'Patrol'].indexOf(x) >= 0);
    for (const v of villages) for (const d of draws) out.push(villageDraw(v, d));
    if (kingdom.indexOf('Duke') >= 0) out.push(dukes());
    return out;
  }

  function playGame(kingdom, strats, seed, opts) {
    opts = opts || {};
    const g = new Engine.Game({
      seed, kingdom, edition: opts.edition || 2, quiet: true, maxRounds: opts.maxRounds || 60, first: opts.first,
      players: strats.map((s, i) => ({ name: 'P' + i, bot: s })),
    });
    return g.result;
  }
  // Win share of strategy a vs b over n games (2 players, first seat alternates via the seed).
  function versus(kingdom, a, b, n, seed0, opts) {
    let a1 = 0;
    for (let i = 0; i < n; i++) {
      const swap = i % 2 === 1;
      const r = playGame(kingdom, swap ? [b, a] : [a, b], (seed0 + i * 7919) >>> 0, Object.assign({ first: 0 }, opts));
      const aSeat = swap ? 1 : 0;
      if (r.winners.indexOf(aSeat) >= 0) a1 += 1 / r.winners.length;
    }
    return a1 / n;
  }

  function hashKingdom(k) {
    let h = 2166136261;
    for (const c of k.slice().sort().join('|')) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }

  // Best simple plan for a kingdom. Stage 1: every candidate vs Big Money (singles use the
  // measured table when present). Stage 2: the top few play a round robin, plus (v2) a match vs Medium's
  // plan counted as one more rival; best average wins. v1 -> v2 + endgame sense: Hard vs Medium 56% -> 60%
  // (40 kingdoms x 200 games, 2026-10-27).
  function findBest(kingdom, opts) {
    opts = opts || {};
    const v = opts.v == null ? SEARCH_V : opts.v;
    const report = opts.onProgress;
    // v3: the search so far is the first 40% of the bar, the evolution the rest
    if (report && v >= 3) opts = Object.assign({}, opts, { onProgress: x => report(0.4 * Math.min(1, x)) });
    const n1 = opts.n1 || 60, n2 = opts.n2 || 120, top = opts.top || 4;
    const seed = hashKingdom(kingdom);
    const bm = bigMoney();
    const cands = candidates(kingdom, v, opts.many);
    const table = opts.table === undefined ? (Strength && Strength.byId) : opts.table;
    const scored = [];
    let done = 0;
    for (const c of cands) {
      let w;
      if (c.id === 'bm' || c.id === 'bm+t') w = 0.5;
      else if (table && table[c.id.replace(/\+t$/, '')] != null) w = table[c.id.replace(/\+t$/, '')];
      else w = versus(kingdom, c, bm, n1, seed + done, opts);
      scored.push({ strat: c, vsBM: w });
      done++;
      if (opts.onProgress) opts.onProgress(done / (cands.length + top * (top - 1) / 2 + (v >= 2 ? top : 0)));
    }
    scored.sort((a, b) => b.vsBM - a.vsBM);
    const short = scored.slice(0, top);
    const med = v >= 2 ? mediumFor(kingdom) : null;
    const tot = short.map(() => 0);
    let pairs = 0;
    for (let i = 0; i < short.length; i++) {
      for (let j = i + 1; j < short.length; j++) {
        const w = versus(kingdom, short[i].strat, short[j].strat, n2, seed + 1000 + pairs * 31, opts);
        tot[i] += w; tot[j] += 1 - w;
        pairs++;
        if (opts.onProgress) opts.onProgress((cands.length + pairs) / (cands.length + top * (top - 1) / 2 + (v >= 2 ? top : 0)));
      }
    }
    // v2: each finalist also plays Medium's plan (the money player it must beat), counted like one more rival
    const opps = short.length - 1 + (v >= 2 ? 1 : 0);
    if (v >= 2) {
      short.forEach((s, i) => { s.vsMed = versus(kingdom, s.strat, med, n2, seed + 3000 + i * 37, opts); tot[i] += s.vsMed; if (opts.onProgress) opts.onProgress((cands.length + pairs + i + 1) / (cands.length + pairs + short.length)); });
    }
    short.forEach((s, i) => { s.rr = opps > 0 ? tot[i] / opps : 1; });
    short.sort((a, b) => b.rr - a.rr);
    if (v >= 3) {
      const field = short.slice(1).map(s => s.strat).concat(med ? [med] : []);
      const ev = evolve(kingdom, short[0].strat, field, Object.assign({}, opts, { onProgress: report ? x => report(0.4 + 0.6 * x) : null }));
      // the tuned plan takes plan 1's place (its % stays plan 1's, measured before tuning)
      if (ev.label !== short[0].strat.label) short[0] = { strat: ev, vsBM: short[0].vsBM, rr: short[0].rr, tuned: true };
    }
    // the best plan also carries the one for 3 or 4 players (forTable), searched with the older Gardens recipe
    if (!opts.many && twoRecipes(kingdom)) short[0].strat = Object.assign({}, short[0].strat, { many: findBest(kingdom, Object.assign({}, opts, { many: true, onProgress: null })).ranked[0].strat });
    return { ranked: short, all: scored };
  }

  // ---- Plan v3: evolve the winning plan for this kingdom (2026-12-01) ----
  // The method of Provincial (Fisher's evolved Dominion bots): a plan is an ordered buy list; small random
  // changes (a count, a threshold, two rules swapped, a kingdom card added or dropped) are kept only when the
  // changed plan beats the current best head to head AND still does as well against the field (the other
  // finalists and every plan it has beaten so far). Fixed seeds, so the same kingdom always evolves the same.
  function cloneStrat(s) { return JSON.parse(JSON.stringify(s)); }
  function mutate(s, kingdom, r) {
    const m = cloneStrat(s);
    const b = m.buy;
    const pick = a => a[Math.floor(r() * a.length)];
    const kind = r();
    if (kind < 0.42) { // nudge a number on one rule
      const rule = pick(b);
      const keys = ['prov', 'upTo', 'minDeck', 'minMoney'].filter(x => rule[x] != null);
      if (rule.card === 'Province' && rule.minMoney == null && rule.prov == null) keys.push('minMoney');
      if (rule.card !== 'Province' && rule.card !== 'Duchy' && rule.card !== 'Estate' && rule.upTo == null) keys.push('upTo');
      if (!keys.length) return null;
      const key = pick(keys);
      const step = { prov: 1, upTo: 1, minDeck: 3, minMoney: 2 }[key];
      const start = rule[key] != null ? rule[key] : key === 'minMoney' ? 14 : key === 'upTo' ? 3 : 0;
      const v = start + (r() < 0.5 ? -step : step);
      if (v < (key === 'upTo' || key === 'prov' ? 1 : 0)) delete rule[key]; else rule[key] = v;
    } else if (kind < 0.62) { // swap two neighbouring rules
      if (b.length < 3) return null;
      const i = 1 + Math.floor(r() * (b.length - 2));
      const t = b[i]; b[i] = b[i + 1]; b[i + 1] = t;
    } else if (kind < 0.85) { // add a rule
      const cards = kingdom.filter(x => CARDS[x] && x !== 'Curse').concat(['Gold', 'Silver', 'Duchy', 'Estate']);
      const card = pick(cards);
      const rule = { card };
      if (card === 'Duchy' || card === 'Estate') rule.prov = 1 + Math.floor(r() * 5);
      else if (card !== 'Gold' && card !== 'Silver') rule.upTo = 1 + Math.floor(r() * 3);
      if (r() < 0.3 && rule.upTo) rule.minDeck = 10 + 3 * Math.floor(r() * 5);
      b.splice(1 + Math.floor(r() * b.length), 0, rule);
    } else { // drop a rule (never the last one standing for Province)
      if (b.length < 3) return null;
      const i = 1 + Math.floor(r() * (b.length - 1));
      b.splice(i, 1);
    }
    return m;
  }
  // Each seed played twice with the seats swapped: plans that play the same score exactly 0.5, so only
  // games where the plans really differ move the score. Returns {w: a's share, se: its standard error}.
  // stop (optional): after every 5 pairs, stop early when the mean is no better than even, or when every
  // pair so far was an exact split (the change almost surely never shows in play).
  function paired(kingdom, a, b, pairs, seed0, opts, stop) {
    let s = 0, sq = 0, same = 0;
    for (let i = 0; i < pairs; i++) {
      if (stop && i > 0 && i % 5 === 0 && (s / i <= 0.5 || same === i)) return { w: s / i, se: 1, cut: true };
      const sd = (seed0 + i * 7919) >>> 0;
      const o = Object.assign({ first: 0 }, opts);
      const r1 = playGame(kingdom, [a, b], sd, o), r2 = playGame(kingdom, [b, a], sd, o);
      const x = ((r1.winners.indexOf(0) >= 0 ? 1 / r1.winners.length : 0) + (r2.winners.indexOf(1) >= 0 ? 1 / r2.winners.length : 0)) / 2;
      s += x; sq += x * x;
      if (r1.winners.join() === r2.winners.join() && r1.vp.join() === r2.vp.join()) same++;
    }
    const w = s / pairs;
    return { w, se: Math.sqrt(Math.max(1e-9, sq / pairs - w * w) / pairs) };
  }
  function evolve(kingdom, start, field, opts) {
    opts = opts || {};
    const r = Engine.mulberry32((hashKingdom(kingdom) ^ 0x5bd1e995) >>> 0);
    // 300 tries: 50.9% at 60, 53.1% at 150, 53.5% at 400 vs the old plan (arena, no look-ahead, 2026-12-01)
    const iters = opts.iters || 300, n1 = opts.e1 || 20, n2 = opts.e2 || 60, nf = opts.ef || 16, z = opts.z || 2;
    let champ = cloneStrat(start);
    const hall = field.slice();
    let seed = (hashKingdom(kingdom) + 777) >>> 0;
    const vsField = (s, sd) => hall.reduce((t, f, i) => t + paired(kingdom, s, f, nf, (sd + i * 131) >>> 0, opts).w, 0) / Math.max(1, hall.length);
    let kept = 0;
    for (let it = 0; it < iters; it++) {
      if (opts.onProgress) opts.onProgress(it / iters);
      const m = mutate(champ, kingdom, r);
      if (!m) continue;
      seed = (seed + 104729) >>> 0;
      const a = paired(kingdom, m, champ, n1, seed, opts, true);
      if (a.cut || a.w <= 0.5 + a.se) continue;
      const b = paired(kingdom, m, champ, n2, (seed + 51) >>> 0, opts);
      const w = (a.w * n1 + b.w * n2) / (n1 + n2), se = b.se * Math.sqrt(n2 / (n1 + n2));
      if (w - 0.5 <= z * se || w <= 0.52) continue;
      if (hall.length) {
        const fs = (seed + 999) >>> 0;
        if (vsField(m, fs) < vsField(champ, fs) - 0.02) continue;
      }
      hall.push(champ);
      if (hall.length > 6) hall.splice(field.length ? 1 : 0, 1);
      champ = m; kept++;
    }
    champ.id = (start.id || 'plan') + '~' + kept;
    champ.label = start.label + (kept ? ', tuned' : '');
    return champ;
  }

  // Instant stand-in for Hard while the simulation runs: the best tuned single card by the table.
  function quickPlan(kingdom) {
    const best = quickFor(kingdom);
    return twoRecipes(kingdom) ? Object.assign({}, best, { many: quickFor(kingdom, true) }) : best;
  }
  function quickFor(kingdom, many) {
    const tab = Strength && Strength.byId;
    const cands = candidates(kingdom, undefined, many);
    let best = cands[0], bw = 0.5;
    for (const c of cands) {
      const w = tab ? tab[c.id.replace(/\+t$/, '')] : null;
      if (w != null && w > bw) { bw = w; best = c; }
    }
    return best;
  }

  // Medium computer: Big Money + one copy of the kingdom card that measured best on its own.
  function mediumFor(kingdom) {
    let best = null, bw = -1;
    for (const x of kingdom) {
      if (pureVictory(x)) continue;
      for (const k of [1]) {
        const s = withCard(x, k);
        const w = Strength && Strength.byId && Strength.byId[s.id] != null ? Strength.byId[s.id] : 0.5;
        if (w > bw) { bw = w; best = s; }
      }
    }
    if (!best || bw <= 0.5) return bigMoney();
    return best;
  }

  // The Hard computer: its plan for this kingdom, plus endgame sense (never ends the game on a losing buy,
  // takes a winning game-ending buy). Old saved games keep their plain plan, so they replay the same.
  // look: the endgame look-ahead (bots.js rollBuy), added 2026-10-27. A separate flag so games saved before it
  // (smart only) replay exactly as they were played.
  // look 2 (2026-12-01): the same look-ahead, made strictly fair (see bots.js rollBuy).
  const HARD = { smart: true, look: 2 };
  // SEARCH_V: how Hard searches for its plan. v3 (evolve the plan, findBest opts.v = 3) measured +2.8% without the look-ahead but only +1.6 +/- 2.3 with it
  // (700 games, 2026-12-01) and made the search ~2.5x slower, so Hard stays on v2. See docs/ai-strength.md.
  const SEARCH_V = 2;
  // The app keys its plan cache on PLAN_V, so old cached plans are searched again: raise it whenever a search can
  // give another plan (the method or a recipe). 4 = the new Gardens rush (2027-01-02); 3 was the v3 experiment.
  const PLAN_V = 4;
  // No look-ahead with the Workshop / Gardens rush: it imagines rivals who play Big Money, and in a Gardens race that lost 8 points
  // against the same plan without it and won nothing against the others (480 games each, 2027-01-02, docs/gardens-hole.md).
  // The same for the 3- and 4-player recipes: no better with it, and 1.3 to 1.5 times as slow (docs/gardens-34.md).
  function hardFor(plan, seats) {
    plan = forTable(plan, seats);
    return Object.assign({}, plan, HARD, /^gardens:Workshop(:[34])?$/.test(plan.id) ? { look: false } : null);
  }
  // Kingdoms where the plan depends on the number of players, and the plan for a table with `seats` players (2 if not given).
  function twoRecipes(kingdom) { return kingdom.indexOf('Gardens') >= 0 && kingdom.indexOf('Workshop') >= 0; }
  function forTable(plan, seats) {
    if (!plan || !plan.many) return plan;
    if (seats > 2 && Array.isArray(plan.many.buy)) return plan.many.id === 'gardens:Workshop:many' ? gardens('Workshop', seats > 3 ? 4 : 3) : plan.many;
    const p = Object.assign({}, plan); delete p.many;
    return p;
  }

  // What a plan buys on its first two turns, for the two possible opening splits ($4/$3 and $5/$2).
  function opening(strat, kingdom) {
    const supply = Engine.supplyFor(kingdom, 2);
    const out = {};
    for (const split of [[4, 3], [5, 2]]) {
      const counts = { Copper: 7, Estate: 3, __total: 10 };
      out[split.join('/')] = split.map(coins => {
        const c = Bots.ruleCard(strat, { coins, counts, supply, provScale: 1, g: null });
        if (c) { counts[c] = (counts[c] || 0) + 1; counts.__total++; }
        return c || null;
      });
    }
    return out;
  }

  return { opening, hardFor, forTable, HARD, PLAN_V, SEARCH_V, evolve, mutate, bigMoney, withCard, twoCards, villageDraw, gardens, candidates, playGame, versus, findBest, quickPlan, mediumFor, hashKingdom };
});
