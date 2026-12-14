// Challenge games + game log, headless: node tests/challenge-ui.mjs <url> [shotDir]
import { check } from '../../_profile/tools/challenge-check.mjs';
// one step of my own turn: play nothing, buy the dearest thing on offer (true when the game is over)
const step = (p) => p.evaluate(() => {
  const g = DomApp.store.game; if (!g || g.finished) return true;
  const v = DomApp.table.view(0), k = v.pending && v.pending.kind;
  if (k === 'buy') { const n = ['Province', 'Gold', 'Silver'].find((c, i) => v.supply[c] && v.coins >= [8, 6, 3][i]); DomApp.act(n || null); }
  else if (k === 'pickHand' || k === 'pickList') DomApp.act(Array.from({ length: v.pending.min || 0 }, (_, i) => i));
  else if (k === 'yesno') DomApp.act(false);
  else if (k === 'choose') DomApp.act([0]);
  else DomApp.act(null);
  return false;
});
await check({
  game: 'dominion', url: process.argv[2], out: process.argv[3],
  init: () => { try { if (!localStorage.getItem('dominion:v1')) localStorage.setItem('dominion:v1', JSON.stringify({ v: 1, settings: { level: 'easy', opps: 2 } })); } catch (e) {} },
  ready: async (p) => { await p.waitForTimeout(800); const no = p.getByText('No thanks', { exact: true }); if (await no.isVisible().catch(() => false)) await no.click(); },
  setup: (p) => p.click('[data-set="opps"] [data-v="1"]'),
  start: async (p) => { await p.click('[data-start]'); await p.waitForTimeout(400); },
  off: (p) => p.evaluate(() => !document.querySelector('[data-btn="undo"], .pile.hint') && !/Simulator would|next hand/i.test(document.querySelector('#v-play').textContent)),
  move: async (p) => { await step(p); await step(p); await step(p); await p.waitForTimeout(500); },
  leave: async (p) => { await p.click('[data-btn="quit"]'); },
  lost: () => { const s = JSON.parse(localStorage['dominion:v1']); s.game = null; localStorage['dominion:v1'] = JSON.stringify(s); },
  finish: async (p) => { for (let i = 0; i < 900; i++) { if (await step(p)) return; await p.waitForTimeout(15); } },
  finishMs: 6000, need: ['n', 'f', 'k', 'l', 'v', 'o', 'sc', 'os'], x: ['prov', 'money', 'eight', 'deck', 'act', 'best'],
});