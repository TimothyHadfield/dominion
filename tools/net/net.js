// The playing side of the network: reads a weights file and turns one encoded position into numbers. No training code
// here (that is train.js, which has its own forward pass; tests/net.test.js checks the two agree).
// Layers: inputs -> h1 -> h2 -> 34 buy numbers + 1 value number.
//   buy number c  = how much better buying c is than the plan's move, in win share / D_SCALE
//   value number  = log-odds that the player to move wins if both follow Hard's plan from here
'use strict';
const fs = require('fs');
const X = require('./encode.js');

const D_SCALE = 0.1;
class Net {
  constructor(f) {
    if (f.encV !== X.ENC_V || f.sizes[0] !== X.SIZE || f.names !== nameKey()) throw new Error('weights were trained on other inputs');
    this.sizes = f.sizes; this.info = f.info || {};
    const all = Buffer.from(f.w, 'base64');
    const w = new Float32Array(all.buffer.slice(all.byteOffset, all.byteOffset + all.length));
    const [a, b, c, d] = f.sizes;
    if (w.length !== a * b + b + b * c + c + c * d + d) throw new Error('weights file has the wrong length');
    let at = 0; const cut = n => w.subarray(at, at += n);
    this.w1 = cut(a * b); this.b1 = cut(b); this.w2 = cut(b * c); this.b2 = cut(c); this.w3 = cut(c * d); this.b3 = cut(d);
    this.h1 = new Float32Array(b); this.h2 = new Float32Array(c);
    this.skip = f.noDerived ? X.DERIVED : null;
  }
  // x: Int8Array from encode(). Returns {d: Float32Array(34) win-share differences, v: win chance}
  run(x) {
    const [a, b, c, d] = this.sizes, { w1, w2, w3, h1, h2 } = this, out = new Float32Array(d);
    h1.set(this.b1); h2.set(this.b2); out.set(this.b3);
    for (let i = 0; i < a; i++) {
      if (x[i] === 0 || (this.skip && this.skip[i])) continue;
      const s = x[i] / X.SCALE[i], o = i * b;
      for (let j = 0; j < b; j++) h1[j] += s * w1[o + j];
    }
    for (let i = 0; i < b; i++) { const s = h1[i]; if (s <= 0) continue; const o = i * c; for (let j = 0; j < c; j++) h2[j] += s * w2[o + j]; }
    for (let i = 0; i < c; i++) { const s = h2[i]; if (s <= 0) continue; const o = i * d; for (let j = 0; j < d; j++) out[j] += s * w3[o + j]; }
    const diff = new Float32Array(X.ACTS);
    for (let j = 0; j < X.ACTS; j++) diff[j] = out[j] * D_SCALE;
    return { d: diff, v: 1 / (1 + Math.exp(-out[X.ACTS])) };
  }
}
function nameKey() { let h = 2166136261; for (const ch of X.NAMES.join('|')) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
function load(file) { return new Net(JSON.parse(fs.readFileSync(file, 'utf8'))); }
module.exports = { Net, load, nameKey, D_SCALE };
