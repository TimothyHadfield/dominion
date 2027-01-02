// Shows that each test in tests/net.test.js can fail: plants one fault at a time in a throwaway copy of the code and
// runs the test that should notice. Run: node tools/net/faults.js [part of a fault's name]
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '../..');
const F = [ // [fault, file, code now, faulty code, test]
  ['frozen Hard edited', 'frozen/bots.js', 'prov: 3, n: 24', 'prov: 3, n: 25', 'frozen Hard'],
  ['seats not swapped', 'seat-game.js', 'g2 = play(kingdom, [b, a], seed)', 'g2 = play(kingdom, [a, b], seed)', 'arena: Hard against'],
  ['illegal answers quietly dropped', 'seat-game.js', "if (why) throw new IllegalMove(", "if (why) a = null; if (0) throw new IllegalMove(", 'planted illegal'],
  ['held-out kingdoms not held out', 'kingdoms.js', "split === 'any' ||", 'true ||', 'splits'],
  ['input shows treasures in the rival\'s hand', 'encode.js', 'rivDraw: riv.draw.length', "rivDraw: riv.hand.filter(c => c === 'Silver' || c === 'Gold').length", 'no hidden card'],
  ['input shows my next card', 'encode.js', 'drawSize: me.draw.length', 'drawSize: IDX[me.draw[me.draw.length - 1]]', 'no hidden card'],
  ['view lists cards in their hidden order', 'encode.js', 'return m;\n}\nfunction publicView', 'const q = {}; for (const a of lists) for (const c of a) q[c] = m[c]; return q;\n}\nfunction publicView', 'no hidden card'],
  ['teacher in a real game keeps the real hidden cards', 'player.js', 'n, h, true)', 'n, h, false)', 'computers themselves'],
  ['rollout uses up the real Supply', 'rollout.js', 's.supply = Object.assign({}, g.supply)', 's.supply = g.supply', 'rollouts: right'],
  ['rollout counts the rival\'s wins', 'rollout.js', 'w.indexOf(p.i) >= 0', 'w.indexOf(1 - p.i) >= 0', 'rollouts: right'],
  ['self-play: the rival plays as me', 'rollout.js', 'bot: each ? each[o.i] : bot', 'bot: mine', 'self-play rollouts'],
  ['self-play: my later buys are the plan\'s', 'rollout.js', 'bot: each ? each[o.i] : bot', "bot: each ? (o.i === p.i ? Object.assign({}, each[o.i], { decide: undefined }) : each[o.i]) : bot", 'self-play rollouts'],
  ['gradient forgets a layer', 'train.js', 't += g2[k] * w2[o + k]', 't += g2[k]', 'trainer: its gradient'],
  ['interval counts games as independent', 'stats.js', 'half = 1.96 * sd / Math.sqrt(n)', 'half = 1.96 * 0.5 / Math.sqrt(2 * rows.reduce((a, r) => a + r.pairs, 0))', 'interval counts'],
  ['a job counted twice', 'merge.js', 'new Set(m.rows.map(r => r.i)).size !== m.rows.length', 'false', 'interval counts'],
  ['labels read one card off', 'train.js', 'const q = D.label[L + j];\n      if (j === pl || q === 255) continue;\n      const e =', 'const q = D.label[L + (j + 5) % X.ACTS];\n      if (j === pl || q === 255) continue;\n      const e =', 'tiny training'],
  ['the "shuffled" control is not shuffled', 'train.js', 'return Object.assign({}, D, { label: L });', 'return arguments[0];', 'tiny training'],
  ['play scales one input block differently', 'net.js', 'const s = x[i] / X.SCALE[i], o = i * b;', 'const s = x[i] / (i < 33 ? 8 : X.SCALE[i]), o = i * b;', 'playing code'],
];
const want = process.argv[2] || '';
let missed = 0;
for (const [name, file, now, bad, test] of F) {
  if (name.indexOf(want) < 0 && test.indexOf(want) < 0) continue;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'net-fault-'));
  fs.cpSync(path.join(ROOT, 'tools/net'), path.join(dir, 'tools/net'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'tests')); fs.copyFileSync(path.join(ROOT, 'tests/net.test.js'), path.join(dir, 'tests/net.test.js'));
  const f = path.join(dir, 'tools/net', file), src = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
  if (src.split(now).length !== 2) { console.log('CANNOT PLANT (code changed): ' + name); missed++; continue; }
  fs.writeFileSync(f, src.replace(now, () => bad));
  // the playing-code test needs the net made by the training test
  const r = spawnSync(process.execPath, [path.join(dir, 'tests/net.test.js'), test === 'playing code' ? 'playing code|tiny training' : test], { encoding: 'utf8', timeout: 300000 });
  const line = (r.stderr || '').split('\n').filter(l => l.startsWith('FAIL') && l.indexOf(test) >= 0)[0];
  if (!line) missed++;
  console.log((line ? 'caught  ' : 'MISSED  ') + name + '  ->  ' + test + (line ? ': ' + (r.stderr.split(line)[1] || '').trim().replace(/\s+/g, ' ').slice(0, 150) : ' ' + (r.stdout + r.stderr).slice(-300)));
  fs.rmSync(dir, { recursive: true, force: true });
}
console.log(missed ? missed + ' MISSED' : 'every planted fault was caught');
process.exitCode = missed ? 1 : 0;
