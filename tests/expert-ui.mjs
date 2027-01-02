/* The Expert level in a real page: iPhone size in Safari's engine, laptop size in Chrome. Serves itself.
     node tests/expert-ui.mjs [shots folder]       (ONLY=phone or ONLY=laptop; ROOT=<folder> tests another copy)
   1. the choice: shown, off where Expert can't play, rooms and the Daily get Hard
   2. a game: thinks in a worker only, real messages hold no seed and nothing hidden, the same answers as in node
   3. leaving the tab, reload and quitting while it thinks; taps meanwhile do nothing
   4. it can't load: before a game, in a game; the page says so, nobody plays for it, Try again works, and NO way out costs a loss
   5. a whole game without internet counts as a game against Expert */
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { dirname, extname, join } from 'node:path';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';
const pw = createRequire(join(homedir(), '.claude/tools/package.json'))('playwright'), require = createRequire(import.meta.url);
const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = process.env.ROOT || join(HERE, '..'), shots = process.argv[2];
const E = require('../js/engine.js'), X = require('../js/expert.js'), brain = require('../js/expert-brain.js'), net = new brain.Net(JSON.parse(readFileSync(join(HERE, '../data/expert-net.json'), 'utf8')));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const seen = [];   // the last files asked for
let down = false, broken = '';   // broken: '' | 'worker' (500) | 'net' (500) | 'hang' (the net never comes)
const server = createServer(async (q, r) => {
  if (down) return q.socket.destroy();
  let p = decodeURIComponent(q.url.split('?')[0]).replace(/^\/game/, ''); if (p.endsWith('/')) p += 'index.html';
  seen.push((broken || 'fine') + ' ' + p);
  if (broken === 'worker' && p.includes('expert-worker') || broken === 'net' && p.includes('expert-net')) { r.writeHead(500); return r.end(); }
  if (broken === 'hang' && p.includes('expert-net')) return;
  try { const d = await readFile(join(ROOT, p)); r.writeHead(200, { 'Content-Type': TYPES[extname(p)] || 'application/octet-stream', 'Last-Modified': 'Sat, 02 Jan 2027 12:00:00 GMT' }); r.end(d); } catch (e) { r.writeHead(404); r.end(); }
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const URL_ = `http://localhost:${server.address().port}/game/`;
let bad = 0;
const ok = (n, good, info) => { if (!good) bad++; console.log((good ? 'ok   ' : 'FAIL ') + n + (info === undefined ? '' : '  ' + JSON.stringify(info))); if (!good && process.env.FIRST) process.exit(1); };
setTimeout(() => { console.log('FAIL out of time'); process.exit(3); }, 900000).unref();

// keeps every message to the Expert's worker with what is hidden at that moment; __slow holds answers back
const spy = () => {
  const Real = window.Worker; window.__asked = []; window.__made = 0; window.__killed = 0; window.__slow = 0;
  window.Worker = class extends Real {
    constructor(...a) { super(...a); this.ex = /expert/.test(a[0]); if (this.ex) window.__made++; }
    terminate() { if (this.ex) window.__killed++; this.dead = true; return super.terminate(); }
    postMessage(m) {
      if (this.ex && m.table) { const g = DomEngine.materialize(DomApp.table.state), s = m.table.seat; this.q = { m: JSON.parse(JSON.stringify(m)), seed: g.setup.seed, n: DomApp.table.state.actions.length, hand: g.players[1 - s].hand.slice(), next: g.players[s].draw.slice(), rnext: g.players[1 - s].draw.slice() }; window.__asked.push(this.q); }
      return super.postMessage(m);
    }
    set onmessage(f) { super.onmessage = e => { if (this.ex && this.q && 'answer' in e.data) this.q.answer = e.data.answer; const s = this.ex && e.data && 'answer' in e.data ? window.__slow : 0; if (s) setTimeout(() => { if (!this.dead) f(e); }, s); else f(e); }; }
  };
};
const KINGDOM = ['Cellar', 'Market', 'Merchant', 'Militia', 'Mine', 'Moat', 'Remodel', 'Smithy', 'Village', 'Witch'];
for (const [name, engine, width, height] of [['phone', 'webkit', 393, 659], ['laptop', 'chromium', 1280, 800]]) {
  if (process.env.ONLY && process.env.ONLY !== name) continue;
  down = false; broken = '';
  const b = await pw[engine].launch(), errs = []; let c, p;
  const t = s => `${name}: ${s}`, shot = async n => { if (shots) { await p.waitForTimeout(350); await p.screenshot({ path: join(shots, `expert-${n}-${name}.png`) }); } };
  const until = (f, a) => p.waitForFunction(f, a, { timeout: 60000, polling: 50 }).catch(async e => {   // gave up: say what the page looked like
    console.log('FAIL ' + name + ': waited 60 s', JSON.stringify(await p.evaluate(() => ({ asked: window.__asked.length, made: window.__made, killed: window.__killed, hidden: document.hidden, ready: DomExpert.ready(), buttons: [...document.querySelectorAll('#v-play [data-btn]')].map(x => x.dataset.btn).join(), line: (document.querySelector('.info .p1') || {}).textContent, boxes: document.querySelectorAll('[data-c]').length, actions: DomApp.table && DomApp.table.state.actions.length, down: DomApp.store.game && DomApp.store.game.down })).catch(x => String(x))), JSON.stringify(seen.slice(-12)));
    await shot('stuck'); throw e;
  });
  const booted = () => until(() => window.DomApp && document.querySelector('#v-play').children.length);
  const open = async settings => {   // a new visitor
    broken = ''; down = false; if (c) await c.close(); c = await b.newContext({ viewport: { width, height }, hasTouch: name === 'phone' }); p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); p.setDefaultTimeout(30000);
    await c.addInitScript(spy);
    await c.addInitScript(s => { try { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('coach-offer:dominion-first-game', '1'); localStorage.setItem('game-pwa:offer', 'x'); localStorage.setItem('dominion:v1', s); } } catch (e) { /* blocked */ } },
      JSON.stringify({ v: 1, settings: Object.assign({ edition: 2, cards: 'base', odds: true, hints: true, confirmEnd: false, opps: 1, level: 'expert' }, settings), kingdom: KINGDOM, plans: {}, game: null, last: null }));
    await p.goto(URL_ + '#play'); await booted(); await shut();
  };
  const shut = () => p.evaluate(() => { if (window.COACH && COACH.closeOffer) COACH.closeOffer(); document.querySelectorAll('.coach-offer').forEach(x => x.remove()); });
  const seg = () => p.evaluate(() => [...document.querySelectorAll('[data-set="level"] button')].map(x => x.dataset.v + (x.getAttribute('aria-pressed') === 'true' ? '*' : '') + (x.disabled ? '-' : '')).join(' '));
  const st = () => p.evaluate(() => { const g = DomApp.store.game, v = DomApp.table && DomApp.table.view(0); return { game: !!g, level: g && g.level, down: !!(g && g.down), n: DomApp.table ? DomApp.table.state.actions.length : -1, mine: !!(v && v.pending), over: !!(v && v.over), line: (document.querySelector('.info .p1') || {}).textContent, asked: window.__asked.length, made: window.__made, killed: window.__killed }; });
  const mine = () => until(() => { const v = DomApp.table && DomApp.table.view(0); return v && (v.pending || v.over); });
  // one answer of mine: Medium's
  const step = () => p.evaluate(() => { const g = DomEngine.materialize(DomApp.table.state); if (g.over || g.pending.player !== 0) return false; const a = DomBots.decide(g.pending, g, Object.assign({}, g.players[0], { bot: DomSim.mediumFor(g.kingdom) })); DomApp.act(a === undefined ? null : a); return true; });
  const turn = async () => { for (let i = 0; i < 40; i++) { await mine(); const a = await st(); if (a.over) return; await step(); const z = await st(); if (!z.mine && !z.over) return; if (z.asked > a.asked) return; } };
  const deal = async () => { await p.click('[data-start]'); await until(() => DomApp.table); };
  const losses = () => p.evaluate(() => { const s = Profile.stats(); return { losses: s.losses, games: s.games, log: Profile.log().filter(x => x.r === 'l').length, open: !!Profile.openGame('g') }; });
  const LOCK = 900;   // the app ignores button taps right after a redraw (ui.btnLock, against double taps)
  const quit = async () => { await p.waitForTimeout(LOCK); await p.click('[data-btn="quit"]'); await p.waitForSelector('[data-c="yes"], .pf-dlg'); const text = await p.evaluate(() => (document.querySelector('[data-c="yes"]') || { closest: () => null }).closest('div') ? document.querySelector('[data-c="yes"]').closest('div').parentElement.textContent : 'kit dialog'); await shot('quit'); await p.click('[data-c="yes"]'); await until(() => !DomApp.table); return text; };
  const forget = () => p.evaluate(async () => { for (const k of await caches.keys()) { const x = await caches.open(k); for (const r of await x.keys()) if (/expert-(worker|net)/.test(r.url)) await x.delete(r); } });
  const breakIt = async how => { await p.evaluate(() => navigator.serviceWorker.ready.then(() => 1)); await p.waitForTimeout(600); broken = how; await forget(); await p.reload(); await booted(); await shut(); await forget(); };

  // 1. the choice
  await open();
  ok(t('Expert is there and chosen, no worker before it is needed'), await seg() === 'easy medium hard expert*' && (await st()).made === 0, await seg());
  const fits = () => p.evaluate(() => ({ page: document.documentElement.scrollWidth <= innerWidth, cut: [...document.querySelectorAll('[data-set="level"] button, [data-set="level"] small')].filter(x => x.scrollWidth > x.clientWidth + 1 && getComputedStyle(x).display !== 'inline').map(x => x.textContent), deal: document.querySelector('[data-start]').getBoundingClientRect().bottom <= innerHeight, spill: [...document.querySelectorAll('[data-set="level"] button')].filter(x => { const r = document.createRange(); r.selectNodeContents(x); const q = r.getBoundingClientRect(), k = x.getBoundingClientRect(); return q.left < k.left || q.right > k.right || k.right > x.closest('.panel').getBoundingClientRect().right - 5; }).map(x => x.textContent) }));
  let f = await fits(); ok(t('the row fits, Deal is on screen'), f.page && f.deal && !f.cut.length && !f.spill.length, f); await shot('setup');
  if (name === 'phone') { await p.setViewportSize({ width: 320, height: 568 }); await p.waitForTimeout(200); f = await fits(); ok('320 wide: the row fits', f.page && !f.cut.length && !f.spill.length, f); await shot('setup-320'); await p.setViewportSize({ width, height }); await p.waitForTimeout(200); }
  await p.click('[data-set="opps"] [data-v="2"]'); const two = await seg(); await shot('off'); await p.click('[data-set="opps"] [data-v="1"]'); const one = await seg();
  ok(t('2 opponents: off, Hard instead; back to 1: Expert again'), two === 'easy medium hard* expert-' && one === 'easy medium hard expert*', { two, one });
  await p.click('[data-set="opps"] [data-v="2"]'); await deal(); let z = await st(); ok(t('dealing with 2 opponents gives two Hards'), z.level === 'hard' && await p.evaluate(() => DomApp.store.game.state.setup.players.slice(1).every(x => x.bot)), z);
  await open({ edition: 1 }); const ed1 = await seg(); await open({ cards: 'both' }); const plain = await seg(); await p.evaluate(() => { DomApp.store.kingdom = DomApp.store.kingdom.slice(1).concat('Baron'); DomApp.ui.tab = 'play'; }); await p.click('[data-set="opps"] [data-v="1"]'); const intr = await seg();
  ok(t('1st edition and Intrigue cards: off; only base cards dealt: on'), / expert-$/.test(ed1) && / expert-$/.test(intr) && / expert\*$/.test(plain), { ed1, plain, intr });
  await open(); const help = p.locator('.q[data-q*="stronger than Hard"]'); ok(t('the ? says how strong it is and where it plays'), /60\.6% of 12,000 games on card sets without both Gardens and Workshop\. With both it plays like Hard\. Only against 1 opponent/.test(await help.getAttribute('data-q'))); await help.click(); await shot('help'); await open();

  // 2. a game
  await p.click('[data-start]'); await p.waitForTimeout(30); await shot('loading'); await until(() => DomApp.table); z = await st();
  ok(t('the game starts against Expert'), z.level === 'expert' && await p.evaluate(() => DomApp.table.view(0).players[1].name === 'Expert'), z);
  for (let i = 0; i < 9; i++) await turn(); await mine(); await p.waitForTimeout(600); await shot('game'); z = await st();
  const asked = await p.evaluate(() => window.__asked), state = await p.evaluate(() => DomApp.table.state);
  const keys = 'actions,buys,coins,costOff,cur,discard,draw,ed,first,hand,kingdom,maxRounds,merchants,phase,plan,play,playedN,req,rival,round,seat,silverDone,startProvinces,supply,trash,turns', sorted = a => a.slice().sort();
  const secret = asked.filter(q => { const m = q.m.table, s = JSON.stringify(q.m); return Object.keys(m).sort().join() !== keys || Object.keys(m.rival).sort().join() !== 'draw,hand,play,turns,unseen' || s.includes(String(q.seed)) || JSON.stringify(m.draw) !== JSON.stringify(sorted(q.next)) || JSON.stringify(m.rival.unseen) !== JSON.stringify(sorted(m.rival.unseen)) || typeof m.rival.hand !== 'number'; }).length;
  ok(t('the real messages: only what the seat may know, no seed, heaps sorted'), asked.length > 8 && secret === 0, { asked: asked.length, secret });
  // in node: the same questions, asked of the whole game, give the same answers
  let g = E.newGame(state.setup), i = 0, diff = 0; for (const a of state.actions) { if (a.seat === 1) { const r = brain.decide(JSON.parse(JSON.stringify(X.table(E.materialize(g), 1, asked[0].m.table.plan))), net), q = asked[i++]; if (JSON.stringify(r === undefined ? null : r) !== JSON.stringify(a.answer) || JSON.stringify(q.answer) !== JSON.stringify(a.answer)) diff++; } g = E.apply(g, a); }
  ok(t('the same answers as in node'), i === asked.length && diff === 0, { answers: i, diff });
  ok(t('its thinking code is not in the page, one worker for all'), await p.evaluate(() => typeof window.DomExpertBrain === 'undefined') && z.made === 1, { made: z.made });

  // 3. while it thinks (answers held back)
  const hold = async ms => { await mine(); await p.evaluate(ms => { window.__slow = ms; }, ms); await turn(); await until(() => /Waiting for Expert/.test((document.querySelector('.info .p1') || {}).textContent)); return st(); };
  let a = await hold(3000); await shot('waiting'); await p.evaluate(() => { DomApp.act(null); DomApp.act(-1); DomApp.undo(); }); z = await st();
  ok(t('it says it waits; my taps meanwhile do nothing'), /Waiting for Expert/.test(a.line) && !a.mine && z.n === a.n && !await p.evaluate(() => DomApp.canUndo() || /Not your decision/.test(document.body.textContent)), { line: a.line });
  await p.evaluate(() => { location.hash = '#settings'; document.querySelector('[data-tab="settings"]').click(); window.__slow = 50; }); await mine(); const tab = await p.evaluate(() => DomApp.ui.tab); await p.evaluate(() => document.querySelector('[data-tab="play"]').click()); z = await st();
  ok(t('another tab meanwhile: its turn is there on the way back, and I am not pulled back'), tab === 'settings' && z.mine && z.n > a.n, { tab });
  a = await hold(3000); { const q = await p.locator('[data-btn="quit"]').boundingBox(); await p.mouse.move(q.x + q.width / 2, q.y + q.height / 2); await p.waitForTimeout(LOCK); await p.evaluate(() => { window.__slow = 0; }); await p.mouse.down(); await mine(); await p.waitForTimeout(150); const held = (await st()).line; await p.mouse.up(); await p.waitForTimeout(300); const asked = await p.evaluate(() => !!document.querySelector('[data-c="yes"]')), line = (await st()).line; await p.evaluate(() => { const x = document.querySelector('[data-c]:not([data-c="yes"])'); if (x) x.click(); });
    ok(t('its answer lands while my finger is on a button: the tap counts, then the screen changes'), asked && /Waiting/.test(held) && !/Waiting/.test(line), { asked, held, line }); }
  a = await hold(3000); await p.reload(); await booted(); await shut(); await mine(); z = await st(); ok(t('reload while it thinks: it goes on'), z.n > a.n && z.mine);
  a = await hold(8000); const before3 = await losses(); await quit(); await p.click('[data-set="level"] [data-v="easy"]'); await deal(); const n0 = (await st()).n; await p.waitForTimeout(8300); z = await st();
  ok(t('quitting while it thinks: the old answer never lands in the next game; a game it could play counts as left'), z.n === n0 && z.level === 'easy' && z.killed > a.killed, { n0, n: z.n, before3, after: await losses() });

  // 4. it can't load. Before a game: nothing has begun
  await open(); await p.evaluate(() => navigator.serviceWorker.ready.then(() => 1)); await breakIt('net'); const l0 = await losses(); await p.click('[data-start]'); await until(() => /could not load/.test(document.body.textContent)); await shot('noload'); z = await st(); const l1 = await losses();
  ok(t('it can\'t load before a game: said so, no game begun, no loss, Deal is back'), !z.game && l1.losses === l0.losses && l1.games === l0.games && !l1.open && await p.evaluate(() => !document.querySelector('[data-start]').disabled) && z.made === 2, { z, l1 });
  broken = ''; await deal(); ok(t('and a tap later it plays'), (await st()).level === 'expert');
  // in a game, each way it can fail and each way out, challenge games too (those count a quit as a loss)
  const inGame = async (how, chal) => { await open(); await p.evaluate(c => Profile.setChallenge(c), chal); await deal(); for (let i = 0; i < 3; i++) await turn(); await mine(); const l = await losses(), ch = await p.evaluate(() => Profile.isChallenge('g')); await breakIt(how); await mine(); return { l, ch }; };
  for (const [how, chal] of [['worker', true], ['net', false]]) {
    const q = await inGame(how, chal); a = await st(); await turn(); await until(() => document.querySelector('[data-btn="exagain"]')); const n1 = (await st()).n; await p.waitForTimeout(700); z = await st(); await shot('failed-' + how);
    ok(t(how + ' broken: the page says so, two tries, nobody plays for it'), z.line === 'Expert could not load' && z.n === n1 && !z.mine && z.down && z.made === 2 && q.ch === chal, z);
    const text = await quit(), l = await losses(); ok(t(how + ' broken, ' + (chal ? 'challenge' : 'plain') + ' game: Quit says no loss and is none'), /no loss/.test(text) && l.losses === q.l.losses && l.log === q.l.log && !l.open, { text, was: q.l, l });
  }
  { const q = await inGame('net', true); await turn(); await until(() => document.querySelector('[data-btn="exagain"]')); broken = ''; await p.waitForTimeout(LOCK); await p.click('[data-btn="exagain"]'); await mine(); z = await st(); ok(t('Try again goes on with the same game, which counts again'), z.mine && !z.down && await p.evaluate(() => Profile.isChallenge('g'))); }
  { const q = await inGame('hang', true); await turn(); await p.waitForTimeout(2300); z = await st(); ok(t('slow to load: leaving is free from 1.5 s on'), z.down && /Waiting for Expert/.test(z.line), z); const text = await quit(), l = await losses(); ok(t('leaving while it loads: no loss'), /no loss/.test(text) && l.losses === q.l.losses && !l.open, { text, l }); }
  { const q = await inGame('net', true); await turn(); await until(() => document.querySelector('[data-btn="exagain"]')); await p.reload(); await booted(); await shut(); await until(() => document.querySelector('[data-btn="exagain"]')); let l = await losses(); const r1 = l.losses === q.l.losses; await p.evaluate(() => document.querySelector('[data-tab="settings"]').click()); await p.click('[data-reset]'); await p.click('[data-c="yes"]'); await p.waitForTimeout(800); await until(() => window.DomApp); l = await losses();   // (it comes back on Settings)
 ok(t('closing and coming back, then Reset: no loss'), r1 && l.losses === q.l.losses && l.log === q.l.log && !l.open && !(await st()).game, { was: q.l, l }); }
  { const q = await inGame('net', true); await p.waitForTimeout(LOCK); await p.click('[data-btn="quit"]'); await p.waitForSelector('.pf-dlg'); const l = await losses(); ok(t('on my own turn, with nothing wrong yet, a challenge game still asks as always'), l.open); void q; }
  // hidden page: the clock for "slow" stands still
  { await inGame('hang', false); await p.evaluate(() => { window.__hid = true; Object.defineProperty(document, 'hidden', { configurable: true, get: () => window.__hid }); }); await turn(); await p.waitForTimeout(2300); a = await st(); await p.evaluate(() => { window.__hid = false; }); await p.waitForTimeout(2300); z = await st(); ok(t('only time in sight counts'), !a.down && z.down, { hidden: a.down, seen: z.down }); }

  // 5. offline, by a visitor who has never met the Expert
  await open(); await p.evaluate(() => navigator.serviceWorker.ready.then(() => 1)); await p.waitForTimeout(1500); down = true; await p.reload(); await booted(); await shut(); await deal();
  for (let k = 0; k < 90 && !(await st()).over; k++) await turn();
  await p.waitForTimeout(300); z = await st(); const rec = await p.evaluate(() => { const g = DomApp.store.game, r = DomApp.table.view(0), l = Profile.log()[0] || {}; return { fin: g.finished, rec: g.recorded, level: l.l, r: l.r, want: r.result.winners.length > 1 ? 'd' : r.result.winners[0] === 0 ? 'w' : 'l', games: Profile.stats().games }; });
  ok(t('a whole game without internet, kept as a game against Expert'), z.over && rec.fin && rec.rec && rec.level === 'expert' && rec.r === rec.want && rec.games === 1, rec); await p.waitForTimeout(6000); await shot('end');
  down = false; ok(t('no page errors'), !errs.length, errs.slice(0, 5));
  await b.close();
}
server.closeAllConnections(); server.close();
console.log(bad ? `FAILED ${bad}` : 'PASS'); process.exitCode = bad ? 1 : 0; setTimeout(() => process.exit(), 200);
