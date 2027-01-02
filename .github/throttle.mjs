// does the processor limit reach code run this way? The same late 4-player look-aheads at rate 1 and 4, in the same browser
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
const { chromium } = createRequire(path.join(os.homedir(), '.claude/tools/x.js'))('playwright');
const dir = path.resolve(process.argv[2], 'js') + '/';
const browser = await chromium.launch();
for (const rate of [1, 4, 1, 4]) {
  const page = await browser.newPage();
  for (const f of ['cards', 'bots', 'odds', 'engine', 'strength-data', 'sim', 'online-game']) await page.addScriptTag({ path: dir + f + '.js' });
  const cdp = await page.context().newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate', { rate });
  const r = await page.evaluate(() => {
    const t0 = performance.now(); let x = 0; for (let i = 0; i < 2e8; i++) x = (x + i * 7) | 0; const loop = performance.now() - t0;
    const E = DomEngine, G = DomOnlineGame.game, ms = [];
    for (let i = 0; i < 6; i++) {
      const rng = E.mulberry32(9100 + i), rest = DomCards.pool(2, 'base'), k = []; while (k.length < 10) k.push(rest.splice(Math.floor(rng() * rest.length), 1)[0]);
      let s = G.setup(4, { kingdom: k, level: 'hard', plan: DomSim.quickPlan(k) }, rng, [{ kind: 'human', name: 'A' }, { kind: 'computer' }, { kind: 'computer' }, { kind: 'computer' }]);
      const me = DomSim.mediumFor(k);
      while (!G.isOver(s)) { const g = E.materialize(s), answer = DomBots.decide(g.pending, g, Object.assign({}, g.players[0], { bot: me })); const t = performance.now(); s = G.apply(s, 0, { answer }); ms.push(performance.now() - t); }
    }
    return { loop: Math.round(loop), sum: Math.round(ms.reduce((a, b) => a + b, 0)), worst: Math.round(Math.max(...ms)) };
  });
  console.log('rate ' + rate, JSON.stringify(r)); await page.close();
}
await browser.close();

