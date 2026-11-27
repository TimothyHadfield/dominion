// Fit check (2026-11-27): can a player read everything on the table without scrolling?
// node tests/fit-ui.mjs   (needs Playwright; looks in ./node_modules, then ~/.claude/tools)
// Builds a crowded late game (me + 3 computers, 12 cards in hand, 14 in play, 1 Province left) and an early
// 2-player game, opens each in WebKit at 5 sizes and measures: no page scroll, Supply names >= 10px and not cut,
// cost and count numbers >= 12px, played-card names >= 10px, hand names >= 10px, counters >= 12px, seat names not cut.
import { createRequire } from 'node:module';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
let pw;
for (const base of [ROOT + '/package.json', path.join(os.homedir(), '.claude/tools/package.json')]) {
  try { pw = createRequire(base)('playwright'); break; } catch (e) { /* next */ }
}
if (!pw) { console.log('SKIP: Playwright not found'); process.exit(0); }
const E = require(ROOT + '/js/engine.js'), S = require(ROOT + '/js/sim.js'), B = require(ROOT + '/js/bots.js');

// ---- game states, made by playing real games (my seat answered by a draw-engine plan)
const kingdom = ['Cellar', 'Moat', 'Village', 'Smithy', 'Militia', 'Festival', 'Laboratory', 'Library', 'Market', 'Council Room'];
const mine = { id: 'me', label: 'me', buy: [{ card: 'Province', minDeck: 22 }, { card: 'Gold', minDeck: 30 }, { card: 'Laboratory', upTo: 5 }, { card: 'Festival', upTo: 2 }, { card: 'Market', upTo: 3 }, { card: 'Council Room', upTo: 2 }, { card: 'Village', upTo: 3 }, { card: 'Smithy', upTo: 2 }, { card: 'Moat', upTo: 1 }, { card: 'Cellar', upTo: 1 }, { card: 'Duchy', prov: 5 }, { card: 'Gold' }, { card: 'Silver' }] };
function drive(players, stop) {
  for (let seed = 1; seed < 300; seed++) {
    let st = E.newGame({ seed, kingdom, edition: 2, players, advisor: S.bigMoney(), maxRounds: 80, first: 0 });
    for (let n = 0; n < 3000; n++) {
      const g = E.materialize(st), p = g.players[0], req = g.pending;
      if (g.over || !req || req.player !== 0) break;
      if (stop(g, p, req)) return st;
      p.bot = mine; let ans; try { ans = B.decide(req, g, p); } finally { p.bot = null; }
      st = E.apply(st, { seat: 0, answer: ans });
    }
  }
  throw new Error('no state found');
}
const crowded = drive([{ name: 'You' }, { name: 'Easy 1', bot: S.bigMoney() }, { name: 'Easy 2', bot: S.bigMoney() }, { name: 'Easy 3', bot: S.bigMoney() }],
  (g, p, req) => g.round >= 14 && (req.kind === 'action' || req.kind === 'buy') && p.hand.length >= 10 && p.play.length >= 7 && new Set(p.hand).size >= 6 && new Set(p.play).size >= 4);
const normal = drive([{ name: 'You' }, { name: 'Easy', bot: S.bigMoney() }], (g, p, req) => g.round >= 4 && req.kind === 'buy');
const cg = E.materialize(crowded).players[0];
console.log('crowded: hand', cg.hand.length, 'in play', cg.play.length);

// ---- static server
const T = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  fs.readFile(path.join(ROOT, p), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': T[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }); r.end(d); });
});
await new Promise(res => server.listen(0, '127.0.0.1', res));
const URL0 = 'http://127.0.0.1:' + server.address().port + '/#play';

const store = st => JSON.stringify({ v: 1, settings: { edition: 2, cards: 'base', odds: true, hints: true, confirmEnd: true, opps: st.setup.players.length - 1, level: 'easy' }, kingdom, plans: {}, last: null,
  game: { state: st, started: Date.now(), planReady: true, level: 'easy', opps: st.setup.players.length - 1, undo: [], helped: false, recorded: false, daily: null, tutorial: false } });
const SIZES = [[393, 659, 1], [320, 568, 1], [659, 393, 1], [1280, 800, 0], [1440, 900, 0]];
const SHOTS = process.env.FIT_SHOTS || '';

const MEASURE = () => {
  const vis = el => { const b = el.getBoundingClientRect(); const cs = getComputedStyle(el); return b.width > 1 && b.height > 1 && cs.visibility !== 'hidden' && cs.display !== 'none'; };
  const fsz = el => parseFloat(getComputedStyle(el).fontSize);
  const bad = [];
  const doc = document.documentElement;
  if (doc.scrollWidth > innerWidth + 1 || doc.scrollHeight > innerHeight + 1) bad.push('page scrolls ' + doc.scrollWidth + 'x' + doc.scrollHeight);
  const cut = el => el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 2;
  const need = (sel, min, what, checkCut) => {
    const els = [...document.querySelectorAll(sel)].filter(vis);
    for (const el of els) {
      const f = fsz(el), t = el.textContent.trim();
      if (f < min - 0.05) bad.push(what + ' "' + t + '" ' + f.toFixed(1) + 'px < ' + min);
      // a name squeezed into a box shorter than its letters is cut top and bottom
      if (checkCut && el.getBoundingClientRect().height < f * 1.15) bad.push(what + ' "' + t + '" box ' + el.getBoundingClientRect().height.toFixed(1) + 'px tall for ' + f + 'px text');
      if (checkCut && cut(el)) bad.push(what + ' "' + t + '" cut (' + el.scrollWidth + '>' + el.clientWidth + ' / ' + el.scrollHeight + '>' + el.clientHeight + ')');
      const b = el.getBoundingClientRect();
      if (b.bottom > innerHeight + 1 || b.right > innerWidth + 1 || b.left < -1) bad.push(what + ' "' + t + '" off screen');
    }
    return els.length;
  };
  const n = {};
  n.supplyNames = need('.supply .pile > .cf .nm', 10, 'supply name', true);
  n.costs = need('.supply .pile > .cf .cost', 12, 'supply cost', false);
  n.counts = need('.supply .pile .cnt', 12, 'pile count', false);
  n.played = need('.play .cards .cf .nm', 10, 'played name', true);
  need('.play .cards .pcount', 12, 'played count', false);
  n.hand = need('.hand > .cf .nm', 10, 'hand name', false);
  need('.counters .tbl-token, .counters .tbl-coin', 12, 'counter', false);
  n.plates = need('.seat .tbl-plate .nmx', 10, 'seat name', true);
  // every played card group must be on screen (no hidden sideways scroll inside the play row)
  const cards = document.querySelector('.play .cards');
  if (cards && cards.scrollWidth > cards.clientWidth + 1) bad.push('play row scrolls sideways ' + cards.scrollWidth + '>' + cards.clientWidth);
  // the supply must use the width it has: no more than 22% empty wood beside the kingdom piles on phones
  const sup = document.querySelector('.supply'), kg = document.querySelector('.kingdom');
  if (sup && kg && innerWidth < 900) {
    const piles = [...kg.querySelectorAll('.pile')].map(p => p.getBoundingClientRect());
    const used = Math.max(...piles.map(b => b.right)) - Math.min(...piles.map(b => b.left));
    const w = sup.getBoundingClientRect().width;
    if (used < w * 0.78) bad.push('kingdom uses ' + Math.round(used) + ' of ' + Math.round(w) + 'px');
  }
  return { bad, n };
};

let fails = 0;
const browser = await pw.webkit.launch();
for (const [name, st] of [['crowded', crowded], ['normal', normal]]) {
  for (const [w, h, phone] of SIZES) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: !!phone,
      userAgent: phone ? 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1' : undefined });
    await ctx.addInitScript(s => { try { if (!sessionStorage.getItem('seeded')) { localStorage.clear(); localStorage.setItem('dominion:v1', s); sessionStorage.setItem('seeded', '1'); } localStorage.setItem('game-pwa:offer', 'x'); } catch (e) { /* */ } }, store(st));
    const pg = await ctx.newPage(); const errs = [];
    pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); }); pg.on('pageerror', e => errs.push(String(e)));
    await pg.goto(URL0); await pg.waitForSelector('.supply .pile'); await pg.waitForTimeout(1500);
    const r = await pg.evaluate(MEASURE);
    if (errs.length) r.bad.push('console: ' + errs.join(' | '));
    if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, name + '-' + w + 'x' + h + '.png') });
    const tag = name + ' ' + w + 'x' + h;
    if (r.bad.length) { fails++; console.log('FAIL', tag, '(' + r.bad.length + ')\n   ' + [...new Set(r.bad)].slice(0, 14).join('\n   ')); }
    else console.log('ok  ', tag, JSON.stringify(r.n));
    await ctx.close();
  }
}
await browser.close(); server.close();
console.log(fails ? fails + ' of 10 screens fail' : 'all 10 screens fit');
process.exitCode = fails ? 1 : 0;
