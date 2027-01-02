// tools/gardens/mix.js: the solver and the way a mix is played. node tests/gardens-mix.test.js
'use strict';
const assert = require('assert'), M = require('../tools/gardens/mix.js'), T = require('../tools/gardens/table.js');
// rock, paper, scissors (win 90%) has one answer: a third each; a fourth plan that loses to all gets nothing
const a = [[0.5, 0.1, 0.9, 0.9], [0.9, 0.5, 0.1, 0.9], [0.1, 0.9, 0.5, 0.9], [0.1, 0.1, 0.1, 0.5]], v = M.solve(['r', 'p', 's', 'x'], ['r', 'p', 's', 'x'], a);
assert.deepStrictEqual(v.mix.map(x => x.id).sort(), ['p', 'r', 's']); for (const x of v.mix) assert.ok(Math.abs(x.w - 1 / 3) < 0.03, JSON.stringify(v.mix)); assert.ok(v.worst[0][1] < 0.53 && Math.abs(v.bound - 0.5) < 0.02, v.bound + '');
// one plan that beats everything is played alone
assert.deepStrictEqual(M.solve(['a', 'b'], ['a', 'b'], [[0.5, 0.8], [0.2, 0.5]]).mix.map(x => x.id), ['a']);
// a mix of one plan against itself is exactly even; a mix is the weighted average of its members
const F = require('../tools/gardens/field.json'), ks = Array.from({ length: 10 }, (_, i) => T.kingdom('both', 7990, i)), one = (x, y) => M.againstMix(F[x], [{ w: 1, buy: F[y] }], ks, 40, 3);
assert.strictEqual(one('M12last', 'M12last'), 0.5);
const p = one('one', 'M12last'), q = one('one', 'z3'), m = M.againstMix(F.one, [{ w: 0.25, buy: F.M12last }, { w: 0.75, buy: F.z3 }], ks, 40, 3);
assert.ok(Math.abs(p - q) > 0.1, 'members too alike for the check: ' + p + ' ' + q); assert.ok(Math.abs(m - (0.25 * p + 0.75 * q)) < 0.05, [p, q, m].join(' '));
console.log('4 passed');
