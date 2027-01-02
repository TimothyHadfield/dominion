// The counted games of "THE ENGINE RIVAL" (docs/neural-computer-plan.md).
// node tools/net/builder-read.js kingdoms     writes engine-kingdoms.json (done once, before the games)
// node tools/net/builder-read.js <folder>     the verdict, read once
'use strict';
const fs = require('fs'), path = require('path'), { summary } = require('./stats.js'), { ENGINE } = require('./job.js'), FILE = path.join(__dirname, 'engine-kingdoms.json');
if (process.argv[2] === 'kingdoms') { const X = require('./builder.js'), o = {}; for (const g of ['trim', 'no']) o[g] = X.kingdoms('final', ENGINE.seed, g, ENGINE.kingdoms); fs.writeFileSync(FILE, JSON.stringify(o, null, 1)); console.log(o.trim.length, o.no.length); } else {
  const files = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => (e.isDirectory() ? files(path.join(d, e.name)) : /^en-.*\.json$/.test(e.name) ? [path.join(d, e.name)] : []));
  const rows = files(process.argv[3] || process.argv[2]).flatMap(f => JSON.parse(fs.readFileSync(f, 'utf8'))), want = JSON.parse(fs.readFileSync(FILE, 'utf8')), p = x => (100 * x).toFixed(1);
  for (const g of ['trim', 'no']) want[g].forEach((k, i) => { const m = rows.filter(r => r.group === g && r.i === i); if (m.length !== 1 || m[0].k.join() !== k.join()) throw new Error(g + ' ' + i + ': ' + m.length + ' results, or another kingdom'); for (const x of ['hard', 'expert']) if (m[0][x].pairs.length !== ENGINE.pairs) throw new Error(g + ' ' + i + ': pairs'); });
  const sum = (a, x) => summary(a.map(r => ({ i: r.group + r.i, pairs: r[x].pairs.length, sum: r[x].pairs.reduce((s, q) => s + q, 0) }))), say = s => p(s.share) + '% [' + p(s.low) + ', ' + p(s.high) + '], ' + s.games + ' games, ' + s.kingdoms + ' kingdoms';
  const H = sum(rows, 'hard'), X = sum(rows, 'expert'), real = H.low > ENGINE.six;
  console.log('1. against live Hard: ' + say(H) + (real ? H.low > 0.5 ? ' -> REAL: it beats Hard' : ' -> REAL: clearly better than the six standard strategies (28.4%)' : ' -> NOT SHOWN TO BE A REAL ENGINE PLAYER: the test says nothing'));
  if (real) console.log('2. against the Expert: ' + say(X) + (X.low > 0.5 ? ' -> CLEARLY ABOVE 50%' : X.share <= 0.5 ? ' -> 50% OR BELOW' : ' -> above 50%, but not clearly'));
  console.log('\nexplanation only');
  const has = c => r => r.k.includes(c), groups = [['Chapel or Sentry', r => r.group === 'trim'], ['neither', r => r.group === 'no'], ['Chapel', has('Chapel')], ['Witch', has('Witch')], ['no Witch', r => !r.k.includes('Witch')], ['Laboratory', has('Laboratory')], ['Festival', has('Festival')], ['Market', has('Market')], ['Council Room', has('Council Room')], ['Throne Room', has('Throne Room')], ['Militia', has('Militia')]];
  for (const [n, f] of groups) { const a = rows.filter(f); if (a.length > 3) console.log(n + ': Hard ' + say(sum(a, 'hard')) + ' | Expert ' + say(sum(a, 'expert'))); }
  console.log('following its list by habit only, against the Expert: ' + say(sum(rows, 'habit')));
  for (const x of ['hard', 'expert']) {
    const t = { me: {}, it: {} }; let games = 0, two = 0, itTwo = 0; for (const r of rows) { games += 2 * r[x].pairs.length; two += r[x].twoProv; itTwo += r[x].itTwo; for (const s of ['me', 'it']) for (const c in r[x][s]) t[s][c] = (t[s][c] || 0) + r[x][s][c]; }
    console.log('against ' + x + ', a game: Actions a turn from turn 8 ' + (rows.reduce((s, r) => s + r[x].acts, 0) / rows.length).toFixed(1) + '; turns with 2 Provinces ' + (two / games).toFixed(2) + ' and ' + (itTwo / games).toFixed(2) + '; cards bought (rival / computer) ' +
      Object.keys(Object.assign({}, t.me, t.it)).map(c => [c, (t.me[c] || 0) / games, (t.it[c] || 0) / games]).sort((a, b) => Math.abs(b[1] - b[2]) - Math.abs(a[1] - a[2])).slice(0, 14).map(a => a[0] + ' ' + a[1].toFixed(2) + '/' + a[2].toFixed(2)).join(', '));
  }
  for (const r of rows.slice().sort((a, b) => b.expert.share - a.expert.share)) console.log(r.group + ' ' + r.i + '  Hard ' + p(r.hard.share) + '  Expert ' + p(r.expert.share) + '  habit ' + p(r.habit.share) + '  ' + r.k.join(', '));
}
