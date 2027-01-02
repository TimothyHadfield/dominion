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
  } else throw new Error('unknown step ' + c.step);
  return out.map(p => ({ name: p.name, run: p.run.map(a => a.map(String)) }));
}
// which files of the earlier run a step needs, and how many kingdoms the pooled result must have (0 = no verdict)
function info(c, size) {
  const Z = size || SIZE;
  return { step: c.step, from: String(c.step === 'train' ? c.dataRun : c.trainRun || ''), want: c.step === 'train' ? 'data-*' : 'nets',
    merge: c.step === 'final' ? Z.final.jobs * CORES * Z.final.kingdoms : c.step === 'dev' ? CORES * Z.dev.kingdoms : c.step === 'bench' ? CORES * Z.bench.kingdoms : 0 };
}
module.exports = { parts, info, SIZE, CORES };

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
