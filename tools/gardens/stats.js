// Win share with a 95% interval. The unit is the kingdom (all its pairs averaged first): games on one kingdom are
// alike, so counting games or pairs as independent would make the interval too narrow.
'use strict';
function summary(rows) { // rows: [{i, pairs, sum}]  sum = a's pair scores added up
  const m = rows.map(r => r.sum / r.pairs), n = m.length;
  const mean = m.reduce((a, b) => a + b, 0) / n;
  const sd = n > 1 ? Math.sqrt(m.reduce((a, b) => a + (b - mean) ** 2, 0) / (n - 1)) : NaN;
  const half = 1.96 * sd / Math.sqrt(n);
  return { kingdoms: n, games: 2 * rows.reduce((a, r) => a + r.pairs, 0), share: mean, half, low: mean - half, high: mean + half };
}
const show = s => (100 * s.share).toFixed(1) + '% +/- ' + (100 * s.half).toFixed(1) + ' [' + (100 * s.low).toFixed(1) + ', ' + (100 * s.high).toFixed(1) + '] (' + s.games + ' games, ' + s.kingdoms + ' kingdoms)';
module.exports = { summary, show };
