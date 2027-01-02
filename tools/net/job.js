// What each GitHub step runs (workflow .github/workflows/net.yml). All sizes and seeds of the pilot are here, fixed
// before any counted game; .github/net-run.json only names the step and the earlier run to build on.
//   node tools/net/job.js plan           the jobs of this step, for the workflow
//   node tools/net/job.js run <number>   runs one job's commands side by side (logs in out/)
'use strict';
const fs = require('fs'), path = require('path'), { spawn } = require('child_process');

const CORES = 4;
const SIZE = {
  data: { jobs: 5, kingdoms: 100, games: 30, k: 10, minutes: 300, trainSeed: 101, valSeed: 202, valKingdoms: 30 }, // kingdoms per process: 5 x 4 x 100 = 2,000
  train: { epochs: 12, h1: 256, h2: 128 },
  dev: { kingdoms: 30, pairs: 10, seed: 303, margins: [0, 0.01, 0.02] },
  final: { jobs: 3, kingdoms: 100, pairs: 5, seed: 404 }, // kingdoms per process: 3 x 4 x 100 = 1,200
  bench: { kingdoms: 10, pairs: 5, seed: 505, holeSeed: 606, holeKingdoms: 3, tries: 40, holePairs: 10, confirm: 100 }, // kingdoms per process (and partner); a hole check plays about 1,000 pairs a kingdom
};
// Self-play (docs/neural-computer-plan.md, "Self-play"). Kingdoms are per process; seeds get the round number added.
const SELF = {
  nets: 'tools/net/nets/round', margin: 0.02,
  holes: { both: 3, rest: 6, seedBoth: 1701, seedRest: 1801, tries: 40, pairs: 10, confirm: 100 }, // before round 1: 12 + 24 kingdoms
  price: { kingdoms: 8, games: 16, seed: 1000 },
  data: { jobs: 8, kingdoms: 60, both: 4, seed: 1100, minutes: 150 }, val: { kingdoms: 15, games: 8, seed: 1200 },
  train: { epochs: 10, lr: 0.0005, h1: 256, h2: 128 },
  test: { prev: 100, hard: 50, pairs: 5, saved: 5, seedPrev: 1310, seedHard: 1320, seedSaved: 1330, both: 2, rest: 2, seedBoth: 1340, seedRest: 1350 },
};
function self(c, four, out) {
  const r = c.round, prev = SELF.nets + (r - 1) + '.json', H = SELF.holes, t = SELF.test;
  if (!(r >= 0 && r <= 2)) throw new Error('net-run.json: round 0, 1 or 2');
  const holes = (net, group, seed, n) => four(q => ['holes.js', '--target', net + ':' + SELF.margin, '--split', 'val', '--group', group, '--seed', seed, '--from', q * n, '--to', (q + 1) * n, '--tries', H.tries, '--pairs', H.pairs, '--confirm', H.confirm, '--saved', 1, '--out', 'out/holes-' + group + '-' + q + '.json']);
  const play = (split, seed, a, n, games, id) => ['selfplay.js', '--net', prev, '--split', split, '--seed', seed + r, '--from', a, '--to', a + n, '--games', games, '--minutes', SELF.data.minutes, '--out', 'out/' + id + '.bin'];
  if (c.step === 'sp-holes') for (const g of ['both', 'rest']) out.push({ name: 'holes-' + g, run: holes('net:' + SELF.nets + r + '.json', g, g === 'both' ? H.seedBoth : H.seedRest, H[g]) });
  else if (c.step === 'sp-price') out.push({ name: 'data-price', run: four(q => play('train', SELF.price.seed, q * SELF.price.kingdoms, SELF.price.kingdoms, SELF.price.games, 'p-' + q)) });
  else if (c.step === 'sp-data') {
    const d = SELF.data, g = need(c, 'games');
    for (let j = 0; j < d.jobs; j++) out.push({ name: 'data-self-' + j, run: four(q => play('train', d.seed, (j * CORES + q) * d.kingdoms, d.kingdoms, g, 's-' + j + '-' + q).concat(['--both', d.both])) });
    out.push({ name: 'data-val', run: four(q => play('val', SELF.val.seed, q * SELF.val.kingdoms, SELF.val.kingdoms, SELF.val.games, 'v-' + q)) });
  } else if (c.step === 'sp-train') {
    need(c, 'dataRun');
    out.push({ name: 'nets', run: [['train.js', '--data', 'in', '--val', 'in', '--init', prev, '--lr', SELF.train.lr, '--epochs', SELF.train.epochs, '--h1', SELF.train.h1, '--h2', SELF.train.h2, '--seed', 10 + r, '--out', 'out/round' + r + '.json']] });
  } else if (c.step === 'sp-test') {
    need(c, 'trainRun');
    const net = 'net:in/nets/round' + r + '.json:' + SELF.margin, arena = (a, b, seed, n, id) => four(q => ['arena.js', '--a', a, '--b', b, '--split', 'val', '--seed', seed + r, '--from', q * n, '--to', (q + 1) * n, '--pairs', t.pairs, '--quiet', 1, '--out', 'out/' + id + '-' + q + '.json']);
    out.push({ name: 'test-games', run: arena(net, 'net:' + prev + ':' + SELF.margin, t.seedPrev, t.prev, 'prev').concat(arena(net, 'hard', t.seedHard, t.hard, 'hard'), arena('saved', net, t.seedSaved, t.saved, 'saved')) });
    out.push({ name: 'test-holes', run: holes(net.replace(/:[^:]*$/, ''), 'both', t.seedBoth + r, t.both).concat(holes(net.replace(/:[^:]*$/, ''), 'rest', t.seedRest + r, t.rest)) });
  } else throw new Error('unknown step ' + c.step);
}
// The hybrid (docs/neural-computer-plan.md, "THE HYBRID"): kingdoms are per process, all without the pair Gardens + Workshop
const HYBRID = { net: 'hybrid:tools/net/nets/round1.json:0.02', six: { kingdoms: 100, pairs: 2, seed: 1410 }, final: { jobs: 3, kingdoms: 100, pairs: 5, seed: 1404 }, holes: { jobs: 3, kingdoms: 2, tries: 160, pairs: 10, confirm: 100, seed: 1851 } };
function hybrid(c, four, out) {
  if (c.step === 'hy-six') {
    const h = HYBRID.six, n = h.kingdoms / CORES;
    out.push({ name: 'six', run: [].concat(...['live', HYBRID.net].map((b, j) => four(q => ['arena.js', '--a', 'six', '--b', b, '--split', 'val', '--group', 'rest', '--seed', h.seed, '--from', q * n, '--to', (q + 1) * n, '--pairs', h.pairs, '--quiet', 1, '--out', 'out/six-' + j + '-' + q + '.json']))) });
  } else if (c.step === 'hy-holes') {
    const h = HYBRID.holes;
    for (let j = 0; j < h.jobs; j++) out.push({ name: 'holes-' + j, run: four(q => { const a = (j * CORES + q) * h.kingdoms; return ['holes.js', '--target', HYBRID.net, '--split', 'val', '--group', 'rest', '--seed', h.seed, '--from', a, '--to', a + h.kingdoms, '--tries', h.tries, '--pairs', h.pairs, '--confirm', h.confirm, '--saved', 1, '--six', 1, '--out', 'out/hh-' + j + '-' + q + '.json']; }) });
  } else if (c.step === 'hy-final') {
    const h = HYBRID.final;
    for (let j = 0; j < h.jobs; j++) out.push({ name: 'final-' + j, run: four(q => { const a = (j * CORES + q) * h.kingdoms; return ['arena.js', '--a', HYBRID.net, '--b', 'live', '--split', 'final', '--group', 'rest', '--seed', h.seed, '--from', a, '--to', a + h.kingdoms, '--pairs', h.pairs, '--quiet', 1, '--out', 'out/hf-' + j + '-' + q + '.json']; }) });
  } else if (c.step === 'hy-replay') { // one found plan, 1,000 pairs against the hybrid and (explanation only) live Hard
    out.push({ name: 'replay', run: [].concat(...[HYBRID.net, 'live'].map((b, j) => four(q => ['replay.js', '--target', b, '--seed', 1861, '--from', q * 250, '--to', (q + 1) * 250, '--out', 'out/rp-' + j + '-' + q + '.json']))) });
  } else if (c.step === 'hy-engine') { // THE ENGINE RIVAL, counted: every kingdom of engine-kingdoms.json once
    const n = ENGINE.kingdoms * 2 / ENGINE.jobs / CORES, H = ENGINE.kingdoms * 2 / n / 2; // kingdoms a process; processes a group
    for (let j = 0; j < ENGINE.jobs; j++) out.push({ name: 'engine-' + j, run: four(q => { const a = j * CORES + q, g = a % 2 ? 'no' : 'trim', b = (a >> 1) * n; if (b >= H * n) throw new Error('too many'); return ['builder-try.js', '--split', 'final', '--seed', ENGINE.seed, '--group', g, '--from', b, '--to', b + n, '--pairs', ENGINE.pairs, '--think', ENGINE.think, '--habit', 40, '--out', 'out/en-' + a + '.json']; }) });
  } else if (c.step === 'hy-engdev') { // the engine rival while it is being built: training kingdoms, not counted
    out.push({ name: 'engdev', run: four(q => ['builder-try.js', '--split', 'train', '--seed', c.seed || 1, '--group', q % 2 ? 'no' : 'trim', '--from', (q >> 1) * 4, '--to', (q >> 1) * 4 + 4, '--pairs', 6, '--think', 240, '--free', 0, '--habit', 40, '--out', 'out/ed-' + q + '.json']) });
  } else throw new Error('unknown step ' + c.step);
}
const ENGINE = { jobs: 6, kingdoms: 36, pairs: 8, think: 240, seed: 1871, six: 0.284 }; // kingdoms per group (with / without Chapel or Sentry)
const T = 'tools/net/';
function need(c, k) { if (c[k] == null || c[k] === '') throw new Error('net-run.json: this step needs "' + k + '"'); return c[k]; }
function parts(c, size) {
  const Z = size || SIZE, four = f => Array.from({ length: CORES }, (_, q) => f(q)), out = [];
  if (c.step === 'data') {
    const d = Z.data;
    for (let j = 0; j < d.jobs; j++) out.push({ name: 'data-train-' + j, run: four(q => { const a = (j * CORES + q) * d.kingdoms;
      return ['data.js', '--split', 'train', '--seed', d.trainSeed, '--from', a, '--to', a + d.kingdoms, '--games', d.games, '--k', d.k, '--minutes', d.minutes, '--out', 'out/t-' + j + '-' + q + '.bin']; }) });
    out.push({ name: 'data-val', run: four(q => ['data.js', '--split', 'val', '--seed', d.valSeed, '--from', q * d.valKingdoms, '--to', (q + 1) * d.valKingdoms, '--games', d.games, '--k', d.k, '--minutes', d.minutes, '--out', 'out/v-' + q + '.bin']) });
  } else if (c.step === 'train') {
    need(c, 'dataRun');
    const a = ['--epochs', Z.train.epochs, '--h1', Z.train.h1, '--h2', Z.train.h2];
    const one = (id, more) => ['train.js', '--data', 'in', '--val', 'in', '--out', 'out/net-' + id + '.json'].concat(a, more);
    out.push({ name: 'nets', run: [one('main', []), one('noderived', ['--noDerived', 1]), one('shuffled', ['--shuffle', 1])] });
  } else if (c.step === 'dev') {
    need(c, 'trainRun');
    const d = Z.dev, seats = d.margins.map(m => ['m' + m, 'net:in/nets/net-main.json:' + m]).concat([['noderived', 'net:in/nets/net-noderived.json:0.01'], ['shuffled', 'net:in/nets/net-shuffled.json:0.01'], ['teacher', 'rollouts:64:0.02']]);
    const cmd = ([id, a], q) => ['arena.js', '--a', a, '--b', 'hard', '--split', 'val', '--seed', d.seed, '--from', q * d.kingdoms, '--to', (q + 1) * d.kingdoms, '--pairs', d.pairs, '--quiet', 1, '--out', 'out/' + id + '-' + q + '.json'];
    for (const s of seats) out.push({ name: 'dev-' + s[0], run: four(q => cmd(s, q)) });
  } else if (c.step === 'final') {
    need(c, 'trainRun'); const m = Number(need(c, 'margin')), d = Z.final;
    if (Z.dev.margins.indexOf(m) < 0) throw new Error('margin must be one of the dev margins');
    for (let j = 0; j < d.jobs; j++) out.push({ name: 'final-' + j, run: four(q => { const a = (j * CORES + q) * d.kingdoms;
      return ['arena.js', '--a', 'net:in/nets/net-main.json:' + m, '--b', 'hard', '--split', 'final', '--seed', d.seed, '--from', a, '--to', a + d.kingdoms, '--pairs', d.pairs, '--quiet', 1, '--out', 'out/f-' + j + '-' + q + '.json']; }) });
  } else if (c.step === 'bench') {
    const d = Z.bench, r = q => ['--seed', d.seed, '--from', q * d.kingdoms, '--to', (q + 1) * d.kingdoms, '--pairs', d.pairs, '--quiet', 1];
    out.push({ name: 'bench-partners', run: four(q => ['arena.js', '--a', 'partners', '--b', 'hard', '--split', 'any'].concat(r(q), ['--out', 'out/p-' + q + '.json'])) });
    out.push({ name: 'bench-holes', run: four(q => ['holes.js', '--target', 'hard', '--split', 'val', '--seed', d.holeSeed, '--from', q * d.holeKingdoms, '--to', (q + 1) * d.holeKingdoms, '--tries', d.tries, '--pairs', d.holePairs, '--confirm', d.confirm]) });
  } else if (/^hy-/.test(c.step)) hybrid(c, four, out);
  else self(c, four, out);
  return out.map(p => ({ name: p.name, run: p.run.map(a => a.map(String)) }));
}
// which files of the earlier run a step needs, and how many kingdoms the pooled result must have (0 = no verdict)
function info(c, size) {
  const Z = size || SIZE;
  return { step: c.step, from: String(/train$/.test(c.step) ? c.dataRun : c.trainRun || ''), want: /train$/.test(c.step) ? 'data-*' : 'nets',
    merge: c.step === 'final' ? Z.final.jobs * CORES * Z.final.kingdoms : c.step === 'dev' ? CORES * Z.dev.kingdoms : c.step === 'bench' ? CORES * Z.bench.kingdoms : 0 };
}
module.exports = { parts, info, SIZE, SELF, HYBRID, ENGINE, CORES };

if (require.main === module) {
  const c = JSON.parse(fs.readFileSync('.github/net-run.json', 'utf8')), size = c.tiny ? require('./tiny.js') : SIZE; // tiny = the rehearsal: the same steps, minutes instead of hours
  const ps = parts(c, size);
  if (process.argv[2] === 'plan') console.log('cfg=' + JSON.stringify(info(c, size)) + '\nparts=' + JSON.stringify(ps.map((p, i) => ({ i, name: p.name }))));
  else {
    const p = ps[Number(process.argv[3])], todo = p.run.slice(), lanes = Number(process.env.NET_LANES) || CORES; let n = 0;
    fs.mkdirSync('out', { recursive: true });
    const next = () => {
      const a = todo.shift(); if (!a) return;
      const log = 'out/log-' + n++ + '.txt', fd = fs.openSync(log, 'w');
      console.log('+ node ' + T + a.join(' '));
      const ch = spawn(process.execPath, ['--max-old-space-size=5000', path.join(T, a[0])].concat(a.slice(1)), { stdio: ['ignore', fd, fd] });
      ch.on('close', code => { fs.closeSync(fd); if (code !== 0) process.exitCode = 1; console.log(fs.readFileSync(log, 'utf8').trim().split('\n').slice(-12).map(l => l.slice(0, 900)).join('\n') + (code ? '\nexit code ' + code : '')); next(); });
    };
    for (let i = 0; i < lanes; i++) next();
  }
}
