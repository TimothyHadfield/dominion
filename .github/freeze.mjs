// Worst freeze of an online host's page: 1 person + 3 Hards, Chromium with the processor held to a quarter.
// Each person's move = what the host's page does in one go: game.apply (the three Hards answer inside it) + the public view.
//   node .github/freeze.mjs <folder of main> <folder of online-hard>
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
const { chromium } = createRequire(path.join(os.homedir(), '.claude/tools/x.js'))('playwright');
const FILES = ['cards', 'bots', 'odds', 'engine', 'strength-data', 'sim', 'online-game'];
const browser = await chromium.launch();
for (const [name, dir] of [['today', process.argv[2]], ['online-hard', process.argv[3]], ['today again', process.argv[2]], ['online-hard again', process.argv[3]]]) {
  const page = await browser.newPage();
  for (const f of FILES) await page.addScriptTag({ path: path.join(dir, 'js', f + '.js') });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const moves = [], handover = []; let leaked = 0, looks = 0;
  for (let i = 0; i < 24; i++) {
    const r = await page.evaluate((i) => {
      const E = DomEngine, B = DomBots, S = DomSim, G = DomOnlineGame.game, rng = E.mulberry32(9100 + i), pool = DomCards.pool(2, i % 3 === 2 ? 'both' : 'base');
      const k = i % 4 === 3 ? ['Gardens', 'Workshop'] : [], rest = pool.filter(c => !k.includes(c));
      while (k.length < 10) k.push(rest.splice(Math.floor(rng() * rest.length), 1)[0]);
      let s = G.setup(4, { kingdom: k, level: 'hard', plan: S.quickPlan(k) }, rng, [{ kind: 'human', name: 'A' }, { kind: 'computer' }, { kind: 'computer' }, { kind: 'computer' }]);
      const me = S.mediumFor(k), ms = []; let leaked = 0;
      while (!G.isOver(s)) {
        const g = E.materialize(s), answer = B.decide(g.pending, g, Object.assign({}, g.players[0], { bot: me }));
        const t = performance.now(); s = G.apply(s, 0, { answer }); const pub = JSON.stringify(G.publicView(s)); ms.push(performance.now() - t);
        if (/"look"/.test(pub) || /"look"/.test(JSON.stringify(G.privateView(s, 0)))) leaked++;
      }
      return { ms, leaked, looks: Object.keys(s.look || {}).length, json: JSON.stringify(s) };
    }, i);
    moves.push(...r.ms); leaked += r.leaked; looks += r.looks;
    if (i < 8) { // another device takes over at the end of the game: a fresh page that remembers nothing
      const p2 = await browser.newPage(); for (const f of FILES) await p2.addScriptTag({ path: path.join(dir, 'js', f + '.js') });
      await (await p2.context().newCDPSession(p2)).send('Emulation.setCPUThrottlingRate', { rate: 4 });
      handover.push(await p2.evaluate(j => { const t = performance.now(); DomOnlineGame.game.publicView(JSON.parse(j)); return performance.now() - t; }, r.json)); await p2.close();
    }
  }
  const q = f => moves.slice().sort((a, b) => a - b)[Math.min(moves.length - 1, Math.floor(f * moves.length))].toFixed(0);
  console.log(name + ': ' + moves.length + ' moves, median ' + q(0.5) + ', 95% ' + q(0.95) + ', 99% ' + q(0.99) + ', WORST ' + q(1) + ' ms; over 2 s: ' + moves.filter(x => x > 2000).length +
    '; worst takeover ' + Math.max(...handover).toFixed(0) + ' ms; choices kept ' + looks + '; views showing `look`: ' + leaked);
  await page.close();
}
await browser.close();
