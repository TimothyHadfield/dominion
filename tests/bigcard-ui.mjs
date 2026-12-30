// The laptop's large card (top right) shows all its words, for every card: node tests/bigcard-ui.mjs [shotDir]
// (needs a browser slot; ROOT=<folder> tests another copy)
import { createRequire } from 'node:module';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os';
import { fileURLToPath } from 'node:url';
const ROOT = process.env.ROOT || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), shots = process.argv[2];
const pw = createRequire(path.join(os.homedir(), '.claude/tools/package.json'))('playwright');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json' };
const server = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; fs.readFile(path.join(ROOT, p), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': T[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); });
await new Promise(ok => server.listen(0, '127.0.0.1', ok));
let bad = 0; const ok = (n, g, i) => { if (!g) bad++; console.log((g ? 'ok   ' : 'FAIL ') + n + (g ? '' : '  ' + JSON.stringify(i))); };
const b = await pw.chromium.launch();
for (const [w, h] of [[1440, 900], [1280, 800]]) {
  const p = await b.newPage({ viewport: { width: w, height: h } }); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
  await p.goto(`http://127.0.0.1:${server.address().port}/#play`); await p.waitForFunction(() => window.DomApp);
  const no = p.getByText('No thanks', { exact: true }); await p.waitForTimeout(500); if (await no.isVisible().catch(() => false)) await no.click();
  await p.evaluate(() => DomApp.startGame()); await p.waitForSelector('.supply .pile[data-tile]'); await p.waitForTimeout(1200);
  const names = await p.evaluate(() => { return Object.keys(window.DomCards.CARDS); });
  // every card in turn on one pile of the Supply, pointed at like a mouse does
  const pile = p.locator('.supply .pile[data-tile]').first(), cut = []; let n = 0, small = 99, art = 1;
  for (const name of names.length ? names : await p.$$eval('.supply .pile[data-tile]', e => e.map(x => x.dataset.tile))) {
    const r = await p.evaluate(name => {
      const el = document.querySelector('.supply .pile[data-tile]'), was = el.dataset.tile; el.dataset.tile = name; el.dispatchEvent(new MouseEvent('mouseover', { bubbles: true })); el.dataset.tile = was;
      const c = document.querySelector('#g-side .cf.big'), t = c && c.querySelector('.tx'); if (!t) return null;
      const box = t.getBoundingClientRect(), rg = document.createRange(); rg.selectNodeContents(t); const q = rg.getBoundingClientRect();
      return { name: c.querySelector('.nm').textContent, need: Math.round(q.height), have: Math.round(box.height), cut: q.top < box.top - 1.5 || q.bottom > box.bottom + 1.5, font: parseFloat(getComputedStyle(t).fontSize), words: t.textContent.length };
    }, name);
    if (!r) continue;
    n++; small = Math.min(small, r.font); if (r.cut) cut.push(r);
    if (shots && /^(Diplomat|Remodel|Replace|Village)$/.test(name)) await p.screenshot({ path: path.join(shots, `big-${name}-${w}.png`), clip: { x: w - 420, y: 0, width: 420, height: 460 } });
  }
  ok(`${w}: ${n} cards checked (every card in the game)`, n >= 50, n);
  ok(`${w}: none cuts its words`, !cut.length, cut); ok(`${w}: letters at least 10 px (smallest ${small})`, small >= 10, small);
  if (shots) await p.screenshot({ path: path.join(shots, `table-${w}.png`) });
  ok(`${w}: no page errors`, !errs.length, errs); await p.close();
}
await b.close(); server.close(); console.log(bad ? `FAILED ${bad}` : 'PASS'); process.exitCode = bad ? 1 : 0;
