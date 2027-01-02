// What each GitHub step runs (workflow .github/workflows/gardens.yml). The sizes and seeds of the counted bars are here.
//   node tools/gardens/job.js plan           the jobs, for the workflow
//   node tools/gardens/job.js run <number>   runs one job's commands, 4 side by side (logs in out/)
'use strict';
const fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const LANES = 4;
// [name, a, b, group, seed, kingdoms, commands]; 10 pairs each
const MATCHES = [
  ['found5', 'found5', 'new', 'both', 5201, 80, 8], ['found6', 'found6', 'new', 'both', 5201, 80, 8],
  ['one', 'one', 'new', 'both', 5203, 80, 8], ['counter', 'counter', 'new', 'both', 5204, 80, 8],
  ['newold', 'new', 'old', 'both', 5401, 80, 8], ['elsewhere', 'new', 'old', 'elsewhere', 5501, 200, 20],
  ['new-medium', 'new', 'medium', 'both', 5601, 80, 8], ['old-medium', 'old', 'medium', 'both', 5601, 80, 8],
  ['new-money', 'new', 'money', 'both', 5602, 80, 8], ['old-money', 'old', 'money', 'both', 5602, 80, 8],
  ['ironworks', 'new', 'old', 'ironworks', 5701, 40, 4], ['woodcutter', 'new', 'old', 'woodcutter', 5702, 40, 4],
];
const SEARCH = { group: 'both', seed: 5301, kingdoms: 12 };
// bar 10, 3 and 4 players (the number of players is added to the seed); 3 shuffles, each once from every seat
const MANY = { medium: 200, attack: 80, seedMedium: 4800, seedAttack: 4810 };
function many() {
  const cmds = [], add = (me, them, np, seed, n, by) => { for (let q = 0; q < n; q += by) cmds.push(['many.js', '--me', me, '--them', them, '--np', np, '--seed', seed + np, '--from', q, '--to', q + by, '--shuffles', 3, '--out', 'out/' + ['many', me, them, np, q].join('-') + '.json']); };
  for (const np of [4, 3]) { for (const h of ['new', 'old']) add(h, 'medium', np, MANY.seedMedium, MANY.medium, 20); for (const x of ['found5', 'found6', 'one']) for (const h of ['old', 'new']) add(x, h, np, MANY.seedAttack, MANY.attack, 20); }
  const jobs = Array.from({ length: 6 }, () => []); cmds.forEach((c, i) => jobs[i % 6].push(c)); return jobs;
}
// bars A and C of docs/gardens-34.md; seeds by version, the number of players is added. Timing runs last, each alone in its job.
const M34 = { people: ['found5', 'found6', 'one', 'money', 'medium', 'other'], reported: ['best'], kingdoms: 80, seed: { 1: 6800, 2: 6810 }, time: { 1: 6820, 2: 6830 } };
function bars34(v) {
  if (!M34.seed[v]) throw new Error('version 1 or 2');
  const cmds = []; for (const np of [4, 3]) for (const x of M34.people.concat(M34.reported)) for (const h of ['old', 'new']) for (let q = 0; q < M34.kingdoms; q += 20)
    cmds.push(['many.js', '--me', x, '--them', h, '--np', np, '--seed', M34.seed[v] + np, '--from', q, '--to', q + 20, '--shuffles', 3, '--out', 'out/' + ['p34', x, h, np, q].join('-') + '.json']);
  const jobs = [[], []]; cmds.forEach((c, i) => jobs[i % 2].push(c));
  return jobs.concat([[3, 4].map(np => ['time34.js', '--np', np, '--seed', M34.time[v] + np, '--kingdoms', 20, '--out', 'out/time-' + np + '.json'])]);
}
function bars() {
  const cmds = [];
  for (const [name, a, b, group, seed, n, by] of MATCHES) for (let q = 0; q < by; q++)
    cmds.push(['match.js', '--a', a, '--b', b, '--group', group, '--seed', seed, '--from', q * n / by, '--to', (q + 1) * n / by, '--pairs', 10, '--out', 'out/' + name + '-' + q + '.json']);
  for (let i = 0; i < SEARCH.kingdoms; i++) cmds.push(['search.js', '--target', 'new', '--group', SEARCH.group, '--seed', SEARCH.seed, '--from', i, '--to', i + 1, '--out', 'out/search-' + i + '.json']);
  const jobs = Array.from({ length: 6 }, () => []);
  cmds.forEach((c, i) => jobs[i % 6].push(c));
  return jobs;
}
function parts(c) {
  const jobs = c.step === 'bars' ? bars() : c.step === 'many' ? many() : c.step === 'bars34' ? bars34(c.version) :c.step === 'dev' || c.step === 'step1' ? c.jobs.map(j => j.map(s => s.split(' '))) : null;
  if (!jobs || jobs.length > 6) throw new Error('unknown step, or more than 6 jobs');
  return jobs.map((run, i) => ({ name: c.step + '-' + i, run: run.map(a => a.map(String)) }));
}
module.exports = { M34, bars34, MANY,many, bars, parts, MATCHES, SEARCH };
if (require.main === module) {
  const c = JSON.parse(fs.readFileSync('.github/gardens-run.json', 'utf8')), ps = parts(c);
  if (process.argv[2] === 'plan') console.log('step=' + c.step + '\nparts=' + JSON.stringify(ps.map((p, i) => ({ i, name: p.name }))));
  else {
    const todo = ps[Number(process.argv[3])].run.slice(); let n = 0;
    fs.mkdirSync('out', { recursive: true });
    const next = () => {
      const a = todo.shift(); if (!a) return;
      const log = 'out/log-' + process.argv[3] + '-' + n++ + '.txt', fd = fs.openSync(log, 'w');
      const ch = spawn(process.execPath, [path.join(__dirname, a[0])].concat(a.slice(1)), { stdio: ['ignore', fd, fd] });
      ch.on('close', code => { fs.closeSync(fd); if (code !== 0) process.exitCode = 1; console.log('+ ' + a.join(' ') + '\n' + fs.readFileSync(log, 'utf8').trim() + (code ? '\nexit code ' + code : '')); next(); });
    };
    for (let i = 0; i < LANES; i++) next();
  }
}
