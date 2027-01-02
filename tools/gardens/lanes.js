// Runs a list of commands, two at a time (the laptop's limit). node tools/gardens/lanes.js step1|step4
'use strict';
const { spawn } = require('child_process'), path = require('path'), fs = require('fs');
const M = (a, b, group, seed, n, name) => [0, 1].map(h => ['match.js', '--a', a, '--b', b, '--group', group, '--seed', seed, '--from', h * n / 2, '--to', (h + 1) * n / 2, '--pairs', 10, '--out', 'out/' + name + '-' + h + '.json']);
const S = (target, group, seed, n, by) => Array.from({ length: n / by }, (_, q) => ['search.js', '--target', target, '--group', group, '--seed', seed, '--from', q * by, '--to', (q + 1) * by]);
const LIST = {
  step1: [].concat(...['found5', 'found6'].map(f => M(f, 'old', 'both', 1101, 80, 's1-both-' + f)), ...['found5', 'found6'].map(f => M(f, 'old', 'helper', 1102, 40, 's1-helper-' + f)),
    ...['found5', 'found6'].map(f => M(f, 'old', 'nohelper', 1103, 40, 's1-nohelper-' + f)), S('old', 'helper', 1202, 6, 3), S('old', 'nohelper', 1203, 6, 3)),
  step4: [].concat(...['found5', 'found6'].map(f => M(f, 'new', 'both', 4201, 80, 's4-' + f)), M('new', 'old', 'both', 4401, 80, 's4-newold'), S('new', 'both', 4301, 12, 3)),
};
const todo = LIST[process.argv[2]].map(a => a.map(String)), t0 = Date.now();
fs.mkdirSync('out', { recursive: true });
function next() {
  const a = todo.shift(); if (!a) return;
  let s = ''; const c = spawn(process.execPath, [path.join(__dirname, a[0])].concat(a.slice(1)));
  c.stdout.on('data', d => { s += d; }); c.stderr.on('data', d => { s += d; });
  c.on('close', code => { console.log('+ ' + a.join(' ') + '  [' + ((Date.now() - t0) / 60000).toFixed(1) + ' min]' + (code ? ' EXIT ' + code : '') + '\n' + s.trim()); next(); });
}
next(); next();
