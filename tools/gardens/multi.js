// Gardens rushes at 3 and 4 players (the Gardens pile is then 12), development seeds only: one seat plays the recipe, the others
// Medium or the old rush; the seat goes round. An even share is 33% or 25%. Plans only.   node tools/gardens/multi.js [kingdoms] [seed] [games]
'use strict';
const T = require('./table.js'), { summary } = require('./stats.js'), S = T.SIDE.old.S, B = T.SIDE.old.B, NEW = T.SIDE.new.S;
B.ROLL.on = T.SIDE.new.B.ROLL.on = false;
const n = Number(process.argv[2]) || 12, seed = Number(process.argv[3]) || 7501, games = Number(process.argv[4]) || 24;
const ks = Array.from({ length: n }, (_, i) => T.kingdom('both', seed, i)), seat = buy => ({ bot: { id: 'x', label: 'x', ppr: true, smart: true, buy }, B });
const ME = { old: S.gardens('Workshop').buy, new: NEW.gardens('Workshop').buy, found6: T.FOUND.found6 };
const THEM = { Medium: k => ({ bot: S.mediumFor(k), B }), 'the old rush': () => seat(ME.old), 'the new rush': () => seat(ME.new) };
for (const np of [3, 4]) for (const them in THEM) for (const me in ME) {
  const s = summary(ks.map((k, i) => { let x = 0; for (let j = 0; j < games; j++) { const a = seat(ME[me]), at = j % np, seats = Array.from({ length: np }, (_, q) => (q === at ? a : THEM[them](k))), w = T.play(k, seats, T.gameSeed(seed, i, Math.floor(j / np)), 2).result.winners; if (w.indexOf(at) >= 0) x += 1 / w.length; } return { i, pairs: games, sum: x }; }));
  console.log(np + ' players, ' + me + ' rush among ' + them + ': ' + (100 * s.share).toFixed(0) + '% +/- ' + (100 * s.half).toFixed(0));
}
