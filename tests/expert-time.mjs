/* How long the Expert takes for one decision, in Safari's engine and in Chrome, asked as the page asks it.
     node tests/expert-time.mjs [chromium|webkit]
   Chrome's own slow-down does not reach workers, so GitHub runs this twice: as it is, and with the whole browser held to a
   quarter of one processor (expert-check.yml). "loop" is a fixed piece of work in a worker: it shows how slow it really was. */
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { dirname, extname, join } from 'node:path';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';
const pw = createRequire(join(homedir(), '.claude/tools/package.json'))('playwright'), require = createRequire(import.meta.url), ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json' };
const server = createServer(async (q, r) => { let p = q.url.split('?')[0]; if (p === '/') p = '/index.html'; try { const d = await readFile(join(ROOT, p)); r.writeHead(200, { 'Content-Type': TYPES[extname(p)] || 'application/octet-stream' }); r.end(d); } catch (e) { r.writeHead(404); r.end(); } });
await new Promise(r => server.listen(0, '127.0.0.1', r));
const games = require('./data/expert-games.json').filter((g, i) => i % 2 === 0 || i === 7);   // every question of 13 games, endgames (the slow part) included
for (const engine of process.argv[2] ? [process.argv[2]] : ['webkit', 'chromium']) {
  const b = await pw[engine].launch({ timeout: 120000 }), c = await b.newContext({ viewport: { width: 393, height: 659 }, serviceWorkers: 'block' }), p = await c.newPage();
  p.setDefaultTimeout(900000); await p.goto(`http://localhost:${server.address().port}/`, { timeout: 120000 }); await p.waitForFunction(() => window.DomExpert && window.DomApp); await p.waitForTimeout(3000);
  const t = await p.evaluate(async games => {
    const loop = await new Promise(ok => { const w = new Worker(URL.createObjectURL(new Blob(['const t=performance.now();let x=1;for(let i=0;i<3e8;i++)x=(Math.imul(x,31)+i)|0;postMessage([performance.now()-t,x])']))); w.onmessage = e => ok(Math.round(e.data[0])); });
    const t0 = performance.now(); await DomExpert.load(); const load = Math.round(performance.now() - t0), rows = [];
    for (const q of games) {
      const players = [0, 1].map(i => ({ name: 'P' + i, bot: i === q.seat ? null : q.hard }));
      let st = DomEngine.newGame({ seed: q.seed, kingdom: q.kingdom, edition: 2, players, maxRounds: 80, first: 0 });
      for (const a of q.answers) { const g = DomEngine.materialize(st), t1 = performance.now(), got = await DomExpert.choose(g, q.seat, q.plan); rows.push({ ms: performance.now() - t1, what: `game ${q.seed}, round ${g.round}, ${g.pending.kind}, ${g.supply.Province} Provinces left`, wrong: JSON.stringify(got) !== JSON.stringify(a) }); st = DomEngine.apply(st, { seat: q.seat, answer: a }); }
    }
    const s = rows.map(r => r.ms).sort((x, y) => x - y), slow = rows.slice().sort((x, y) => y.ms - x.ms).slice(0, 5).map(r => `${Math.round(r.ms)} ms: ${r.what}`);
    return { loop, load, decisions: s.length, middle: Math.round(s[s.length >> 1]), p95: Math.round(s[Math.floor(s.length * .95)]), slowest: Math.round(s[s.length - 1]), wrong: rows.filter(r => r.wrong).length, slow };
  }, games);
  const good = t.slowest <= 1500 && !t.wrong; console.log((good ? 'ok   ' : 'FAIL ') + engine + ': ms, slowest decision 1.5 s or less  ' + JSON.stringify(Object.assign({}, t, { slow: undefined })) + '\n       ' + t.slow.join('\n       ')); if (!good) process.exitCode = 1;
  await b.close();
}
server.closeAllConnections(); server.close();
