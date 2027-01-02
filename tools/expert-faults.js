/* Breaks the Expert's files in one place at a time and checks that tests/expert.test.js notices each one.
   Run: node tools/expert-faults.js      (broken copies go to a temp folder; nothing in the repo is changed) */
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process');
const js = path.join(__dirname, '../js'), test = path.join(__dirname, '../tests/expert.test.js');
const B = 'expert-brain.js', P = 'expert.js';
const FAULTS = [
  [B, 'another margin', 'MARGIN = 0.02', 'MARGIN = 0.005'],
  [B, 'the network is never asked', 'if (t.req.kind !== \'buy\' ||', 'if (true ||'],
  [B, 'the network plays Gardens + Workshop too', '|| both(g.kingdom)', ''],
  [B, 'the network plays the endgame too', '|| endgame(g)', ''],
  [B, 'without the endgame look-ahead', 'p.bot = plan;', 'p.bot = Object.assign({}, plan, { look: false });'],
  [B, 'it picks the worst card', 'd[i] > bv', 'd[i] < -bv'],
  [B, 'the rival\'s deck is not seen', 'rival = tally([riv.draw, riv.hand, riv.discard, riv.play])', 'rival = tally([riv.play])'],
  [B, 'points are not seen', 'myVp - rivVp, p.turns', '0, p.turns'],
  [B, 'one input out of place', 'x[at + IDX[c] - 7] = 1; at += N - 7;', 'x[at + IDX[c] - 6] = 1; at += N - 7;'],
  [B, 'damaged weights are taken', 'if (!(Math.abs(w[i]) < 1e6))', 'if (false)'],
  [P, 'the rival\'s hand is told', 'hand: r.hand.length, draw: r.draw.length', 'hand: r.hand.length, cards: r.hand.slice(), draw: r.draw.length'],
  [P, 'the rival\'s cards go in as they lie', 'unseen: sorted(r.hand.concat(r.draw, r.discard))', 'unseen: r.hand.concat(r.draw, r.discard)'],
  [P, 'its draw pile goes in as it lies', 'draw: sorted(p.draw)', 'draw: p.draw.slice()'],
  [P, 'the seed is told', 'seat, plan, req:', 'seat, seed: g.setup.seed, plan, req:'],
  [P, 'a card of the rival is not counted', 'r.hand.concat(r.draw, r.discard))', 'r.hand.concat(r.draw, r.discard).slice(1))'],
  [P, 'an illegal answer is let through', 'if (why) {', 'if (false) {'],
  [P, 'it says yes to more opponents', 'opponents === 1 && ', ''],
  [P, 'it says yes to the 1st edition', 'edition === 2 && ', ''],
  [P, 'it says yes to cards it has never seen', ' && kingdom.every(c => POOL.has(c))', ''],
  [P, 'after a failure it never tries again', 'w = null; loading = null; ready = false; waiting.clear();', 'w = null; ready = false; waiting.clear();'],
  [P, 'a silent worker is waited for', 'end(new Error(\'expert: no answer\'))', 'undefined'],
  [P, 'loading may take for ever', ' || q.all >= whole', ''],
  [P, 'pieces of the files don\'t count as life', 'q.still = 0; return;', 'return;'],
  [P, 'time in another app counts', 'if (hidden()) return; ', ''],
  [P, 'the page is never asked if it is hidden', 'hidden = hidden || outOfSight;', 'hidden = () => false;'],
  [P, 'no second try', 'throw e; return f();', 'throw e; throw e;'],
  [P, 'a stopped question is asked again', 'if (/stopped/.test(e.message)) throw e; ', ''],
  [P, 'stop does nothing', 'if (waiting.size) end(', 'if (false) end('],
];
const only = process.argv[2], tmp = fs.mkdtempSync(path.join(js, '../tests/.faults-'));
let missed = 0, ran = 0;
process.on('exit', () => fs.rmSync(tmp, { recursive: true, force: true }));
for (const [file, what, from, to] of FAULTS) {
  if (only && !what.includes(only)) continue;
  ran++;
  const src = fs.readFileSync(path.join(js, file), 'utf8'); if (src.split(from).length !== 2) { console.log('FAIL not found exactly once: ' + what); missed++; continue; }
  const f = path.join(tmp, 'broken.js'); fs.writeFileSync(f, src.replace(from, () => to).replace(/require\('\.\//g, "require('../../js/"));
  const r = cp.spawnSync(process.execPath, [test], { env: Object.assign({}, process.env, { [file === B ? 'BRAIN' : 'PAGE']: f }), encoding: 'utf8', timeout: 240000 });
  const seen = r.status !== 0, by = (/FAIL (.{0,60})/.exec(r.stderr) || [])[1]; if (!seen) missed++; console.log((seen ? 'ok   noticed: ' : 'FAIL missed: ') + what + (by ? '   <- ' + by : seen ? '   <- stopped or timed out' : ''));
}
console.log(missed ? `FAILED ${missed}` : `PASS: ${ran} faults, all noticed`); process.exitCode = missed ? 1 : 0;
