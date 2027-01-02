/* Breaks js/app.js in one place at a time and checks that tests/expert-ui.mjs (laptop size) notices each one.
   Run: node tools/expert-ui-faults.js      (works on a copy of the site in a temp folder; about 2 minutes a fault) */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const ROOT = path.join(__dirname, '..'), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dom-faults-'));
const FAULTS = [
  ['leaving while it is down counts as a loss', 'if (free || expertDown()) {', 'if (false) {'],
  ['Reset while it is down counts as a loss', 'if (expertDown() && PF) PF.cancel(\'g\');', ''],
  ['slow loading is not free', '{ g.down = true; save(); }', '{}'],
  ['time out of sight counts', 'if (document.hidden) return;', ''],
  ['a redraw swallows the tap', 'press.due = press.down; if (!press.down && ui.tab', 'if (ui.tab'],
  ['taps count while it thinks', 'if (expertWaits()) return; // a tap', '// a tap'],
  ['its moves can be undone while it thinks', 'if (expertWaits()) { store.game.undo = [];', 'if (expertWaits()) { store.game.undo.push(before);'],
  ['on offer where it can\'t play', '(l === \'expert\' && !fits ? \' disabled\' : \'\')', '\'\''],
  ['a failed start begins the game', 'ui.starting = false; toast(\'Expert could not load.', 'ui.starting = false; startGame({ level: \'expert\' }); toast(\'Expert could not load.'],
];
for (const f of ['index.html', 'sw.js', 'manifest.webmanifest', 'css', 'js', 'data', 'assets', 'img', 'icons', 'fonts']) if (fs.existsSync(path.join(ROOT, f))) fs.cpSync(path.join(ROOT, f), path.join(tmp, f), { recursive: true });
process.on('exit', () => fs.rmSync(tmp, { recursive: true, force: true }));
const src = fs.readFileSync(path.join(ROOT, 'js/app.js'), 'utf8'), only = process.argv[2];
let missed = 0, ran = 0;
for (const [what, from, to] of FAULTS) {
  if (only && !what.includes(only)) continue;
  ran++;
  if (src.split(from).length !== 2) { console.log('FAIL not found exactly once: ' + what); missed++; continue; }
  fs.writeFileSync(path.join(tmp, 'js/app.js'), src.replace(from, () => to));
  const r = cp.spawnSync(process.execPath, [path.join(ROOT, 'tests/expert-ui.mjs')], { env: Object.assign({}, process.env, { ROOT: tmp, ONLY: 'laptop', FIRST: '1' }), encoding: 'utf8', timeout: 400000 });
  const by = (/FAIL (.{0,110})/.exec(r.stdout) || [])[1], seen = r.status !== 0 && !!by; if (!seen) missed++;
  console.log((seen ? 'ok   noticed: ' : 'FAIL missed: ') + what + (by ? '   <- ' + by : ''));
}
console.log(missed ? `FAILED ${missed}` : `PASS: ${ran} faults, all noticed`); process.exitCode = missed ? 1 : 0;
