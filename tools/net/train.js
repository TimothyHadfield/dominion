// Trainer in plain JS (no packages). Learns two things per position:
//   value: the chance the player to move wins if both follow Hard's plan from here (from the plan move's rollouts)
//   buys : for every card tried, how much more often it wins than the plan's move (same shuffles)
// Run: node tools/net/train.js --data data --val val --out net.json [--epochs 12] [--h1 256] [--h2 128] [--noDerived 1]
'use strict';
const fs = require('fs'), path = require('path');
const E = require('./frozen/engine.js');
const X = require('./encode.js');
const { nameKey, D_SCALE } = require('./net.js');

const sig = z => 1 / (1 + Math.exp(-z));
class Trainer {
  constructor(o) {
    this.o = o = Object.assign({ h1: 256, h2: 128, lr: 1e-3, batch: 256, epochs: 12, wd: 1e-5, buyWeight: 0.5, seed: 1, noDerived: 0 }, o);
    const a = X.SIZE, b = o.h1, c = o.h2, d = X.ACTS + 1;
    this.sizes = [a, b, c, d];
    const r = this.r = E.mulberry32(o.seed + 99), gauss = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(6.283185307 * r());
    const init = (n, s) => { const w = new Float32Array(n); for (let i = 0; i < n; i++) w[i] = s * gauss(); return w; };
    // start the last layer near zero: an untrained net says "no better than the plan"
    this.p = [init(a * b, Math.sqrt(2 / 60)), new Float32Array(b), init(b * c, Math.sqrt(2 / b)), new Float32Array(c), init(c * d, 0.01), new Float32Array(d)];
    this.g = this.p.map(w => new Float32Array(w.length)); this.m = this.p.map(w => new Float32Array(w.length)); this.s = this.p.map(w => new Float32Array(w.length));
    this.t = 0;
    if (o.init) { // go on from an earlier net of the same shape
      const f = typeof o.init === 'string' ? JSON.parse(fs.readFileSync(o.init, 'utf8')) : o.init, all = Buffer.from(f.w, 'base64'), w = new Float32Array(all.buffer.slice(all.byteOffset, all.byteOffset + all.length));
      if (f.encV !== X.ENC_V || f.names !== nameKey() || f.sizes.join() !== this.sizes.join()) throw new Error('the start net has another shape or other inputs');
      let at = 0; for (const q of this.p) { q.set(w.subarray(at, at + q.length)); at += q.length; }
    }
    this.h1 = new Float32Array(b); this.h2 = new Float32Array(c); this.out = new Float32Array(d);
    this.g1 = new Float32Array(b); this.g2 = new Float32Array(c); this.go = new Float32Array(d);
    this.nz = new Int32Array(a); this.nv = new Float32Array(a); this.nn = 0;
  }
  forward(x, off) {
    const [a, b, c, d] = this.sizes, [w1, b1, w2, b2, w3, b3] = this.p, { h1, h2, out, nz, nv } = this;
    let nn = 0;
    for (let i = 0; i < a; i++) { const q = x[off + i]; if (q !== 0 && !(this.o.noDerived && X.DERIVED[i])) { nz[nn] = i; nv[nn++] = q / X.SCALE[i]; } }
    this.nn = nn;
    h1.set(b1); h2.set(b2); out.set(b3);
    for (let q = 0; q < nn; q++) { const s = nv[q], o = nz[q] * b; for (let j = 0; j < b; j++) h1[j] += s * w1[o + j]; }
    for (let i = 0; i < b; i++) { if (h1[i] <= 0) { h1[i] = 0; continue; } const s = h1[i], o = i * c; for (let j = 0; j < c; j++) h2[j] += s * w2[o + j]; }
    for (let i = 0; i < c; i++) { if (h2[i] <= 0) { h2[i] = 0; continue; } const s = h2[i], o = i * d; for (let j = 0; j < d; j++) out[j] += s * w3[o + j]; }
    return out;
  }
  // adds one record's gradient; returns [value loss, buy loss]
  learn(D, i) {
    const [, b, c, d] = this.sizes, [, , w2, , w3] = this.p, [G1, B1, G2, B2, G3, B3] = this.g, { h1, h2, out, g1, g2, go, nz, nv } = this;
    this.forward(D.x, i * X.SIZE);
    go.fill(0);
    const L = i * X.ACTS, two = 2 * D.k, pl = D.plan[i], base = D.label[L + pl] / two;
    let tried = 0, lb = 0;
    for (let j = 0; j < X.ACTS; j++) if (j !== pl && D.label[L + j] !== 255) tried++;
    for (let j = 0; j < X.ACTS; j++) {
      const q = D.label[L + j];
      if (j === pl || q === 255) continue;
      const e = out[j] - (q / two - base) / D_SCALE;
      lb += e * e / tried; go[j] = this.o.buyWeight * e / tried;
    }
    const v = sig(out[X.ACTS]), lv = -(base * Math.log(v + 1e-9) + (1 - base) * Math.log(1 - v + 1e-9));
    go[X.ACTS] = v - base;
    g2.fill(0); g1.fill(0);
    for (let j = 0; j < d; j++) if (go[j] !== 0) { const s = go[j]; B3[j] += s; for (let k = 0; k < c; k++) if (h2[k] > 0) { g2[k] += s * w3[k * d + j]; G3[k * d + j] += s * h2[k]; } }
    for (let k = 0; k < c; k++) if (g2[k] !== 0) B2[k] += g2[k];
    for (let q = 0; q < b; q++) {
      const s = h1[q]; if (s <= 0) continue;
      const o = q * c; let t = 0;
      for (let k = 0; k < c; k++) { t += g2[k] * w2[o + k]; G2[o + k] += s * g2[k]; }
      g1[q] = t; B1[q] += t;
    }
    for (let q = 0; q < this.nn; q++) { const s = nv[q], o = nz[q] * b; for (let j = 0; j < b; j++) G1[o + j] += s * g1[j]; }
    return [lv, lb];
  }
  step(n, lr) {
    this.t++;
    const c1 = 1 - Math.pow(0.9, this.t), c2 = 1 - Math.pow(0.999, this.t), wd = this.o.wd;
    for (let q = 0; q < this.p.length; q++) {
      const p = this.p[q], g = this.g[q], m = this.m[q], s = this.s[q], decay = q % 2 === 0 ? 1 - lr * wd : 1;
      for (let i = 0; i < p.length; i++) {
        const y = g[i] / n; g[i] = 0;
        m[i] = 0.9 * m[i] + 0.1 * y; s[i] = 0.999 * s[i] + 0.001 * y * y;
        p[i] = p[i] * decay - lr * (m[i] / c1) / (Math.sqrt(s[i] / c2) + 1e-8);
      }
    }
  }
  fit(D, each) {
    const { epochs, batch, lr } = this.o, order = new Uint32Array(D.n), total = epochs * Math.ceil(D.n / batch);
    for (let i = 0; i < D.n; i++) order[i] = i;
    let done = 0;
    for (let e = 0; e < epochs; e++) {
      for (let i = D.n - 1; i > 0; i--) { const j = Math.floor(this.r() * (i + 1)), t = order[i]; order[i] = order[j]; order[j] = t; }
      let lv = 0, lb = 0;
      for (let at = 0; at < D.n; at += batch) {
        const end = Math.min(D.n, at + batch);
        for (let i = at; i < end; i++) { const l = this.learn(D, order[i]); lv += l[0]; lb += l[1]; }
        this.step(end - at, lr * (0.02 + 0.98 * 0.5 * (1 + Math.cos(Math.PI * done++ / total))) * Math.min(1, done / 100));
      }
      if (each) each(e + 1, lv / D.n, lb / D.n);
    }
    return this;
  }
  file(info) {
    const n = this.p.reduce((t, w) => t + w.length, 0), all = new Float32Array(n);
    let at = 0; for (const w of this.p) { all.set(w, at); at += w.length; }
    return { encV: X.ENC_V, names: nameKey(), sizes: this.sizes, noDerived: this.o.noDerived ? 1 : 0, info: info || {}, w: Buffer.from(all.buffer).toString('base64') };
  }
}

// Scores on positions the net never trained on. `run(x, off)` -> {d, v}.
//   gain[margin]: average win share the net's changed buys add per position, by rollouts it never saw (0 = keeps the plan);
//   se over kingdoms, because positions of one kingdom are alike.
function evaluate(D, run, margins) {
  // buyR2 is mostly "leaving the plan costs something" (a net taught with every label on the wrong card still gets most of
  // it); pickR2 takes each position's average away first, so it counts only knowing WHICH card is better.
  const two = 2 * D.k; let ll = 0, lr = 0, e1 = 0, e0 = 0, p1 = 0, p0 = 0;
  const by = margins.map(() => new Map()), moved = margins.map(() => 0);
  for (let i = 0; i < D.n; i++) {
    const { d, v } = run(D.x.subarray(i * X.SIZE, (i + 1) * X.SIZE)), L = i * X.ACTS, pl = D.plan[i], base = D.label[L + pl] / two, y = D.res[i] / 2;
    ll -= y * Math.log(v + 1e-9) + (1 - y) * Math.log(1 - v + 1e-9);
    lr += (v - base) * (v - base);
    let best = pl, bv = -Infinity, n = 0, st = 0, se = 0, sst = 0, sse = 0;
    for (let j = 0; j < X.ACTS; j++) {
      const q = D.label[L + j]; if (j === pl || q === 255) continue;
      const t = q / two - base, e = d[j] - t; n++; st += t; se += e; sst += t * t; sse += e * e;
      if (d[j] > bv) { bv = d[j]; best = j; }
    }
    e1 += sse; e0 += sst; if (n) { p1 += sse - se * se / n; p0 += sst - st * st / n; }
    margins.forEach((m, q) => {
      const ch = best !== pl && bv > m; if (ch) moved[q]++;
      const z = by[q].get(D.kn[i]) || [0, 0]; z[0] += ch ? D.label[L + best] / two - base : 0; z[1]++; by[q].set(D.kn[i], z);
    });
  }
  const gain = margins.map((m, q) => {
    let s = 0; for (const z of by[q].values()) s += z[0];
    const mean = s / D.n; let ss = 0; for (const z of by[q].values()) ss += (z[0] - mean * z[1]) ** 2;
    return { margin: m, gain: mean, se: Math.sqrt(ss) / D.n, changed: moved[q] / D.n };
  });
  return { n: D.n, kingdoms: by[0].size, resultLogLoss: ll / D.n, valueRmse: Math.sqrt(lr / D.n), buyR2: 1 - e1 / e0, pickR2: 1 - p1 / p0, gain };
}
// The yardstick for the value number: the best guess from the two scores alone (logistic, fitted on the training data).
function scoresOnly(D, V) {
  const at = X.NAMES.indexOf('vpDiff'), f = (Q, i) => Q.x[i * X.SIZE + at] / 12;
  let a = 0, b = 0;
  for (let t = 0; t < 400; t++) {
    let ga = 0, gb = 0; const n = Math.min(D.n, 20000);
    for (let i = 0; i < n; i++) { const e = sig(a + b * f(D, i)) - D.res[i] / 2; ga += e; gb += e * f(D, i); }
    a -= 2 * ga / n; b -= 2 * gb / n;
  }
  let ll = 0;
  for (let i = 0; i < V.n; i++) { const p = sig(a + b * f(V, i)), y = V.res[i] / 2; ll -= y * Math.log(p + 1e-9) + (1 - y) * Math.log(1 - p + 1e-9); }
  return ll / V.n;
}
// The control: the same positions with labels that no longer belong to them (buy labels shuffled among the cards tried
// in the position; the plan move's share, which is the value label, taken from another position).
function shuffled(D, seed) {
  const r = E.mulberry32(seed), L = D.label.slice();
  for (let i = 0; i < D.n; i++) {
    const o = i * X.ACTS, js = []; for (let j = 0; j < X.ACTS; j++) if (L[o + j] !== 255) js.push(j);
    for (let q = js.length - 1; q > 0; q--) { const w = Math.floor(r() * (q + 1)), a = o + js[q], b = o + js[w], t = L[a]; L[a] = L[b]; L[b] = t; }
  }
  // move every position's whole level to another position's (keeps the differences inside a position)
  const two = 2 * D.k;
  for (let i = D.n - 1; i > 0; i--) {
    const k = Math.floor(r() * (i + 1)), di = L[i * X.ACTS + D.plan[i]], dk = L[k * X.ACTS + D.plan[k]];
    for (const [q, d] of [[i, dk - di], [k, di - dk]]) for (let j = 0; j < X.ACTS; j++) { const a = q * X.ACTS + j; if (L[a] !== 255) L[a] = Math.max(0, Math.min(two, L[a] + d)); }
    const t = D.res[i]; D = i === D.n - 1 ? Object.assign({}, D, { res: D.res.slice() }) : D; D.res[i] = D.res[k]; D.res[k] = t;
  }
  return Object.assign({}, D, { label: L });
}
module.exports = { Trainer, evaluate, scoresOnly, shuffled };

if (require.main === module) {
  const data = require('./data.js'), { Net } = require('./net.js');
  const a = require('./args.js')(process.argv, { data: 'data', val: 'val', out: 'net.json', epochs: 12, h1: 256, h2: 128, lr: 1e-3, seed: 1, noDerived: 0, max: 0, shuffle: 0, init: '' });
  let D = data.load(a.data, 'train', a.max || undefined); const V = data.load(a.val, 'val');
  if (a.shuffle) D = shuffled(D, 5);
  console.log('training positions', D.n, 'held-out', V.n);
  const MARGINS = [0, 0.005, 0.01, 0.02, 0.03, 0.05], before = a.init ? evaluate(V, (n => x => n.run(x))(require('./net.js').load(a.init)), MARGINS) : undefined;
  const t0 = Date.now(), T = new Trainer(a), hist = [];
  T.fit(D, (e, lv, lb) => { const s = { epoch: e, value: +lv.toFixed(4), buys: +lb.toFixed(4), min: +((Date.now() - t0) / 60000).toFixed(1) }; hist.push(s); console.log(JSON.stringify(s)); });
  const net = new Net(T.file()), ev = evaluate(V, x => net.run(x), MARGINS);
  const info = { args: a, trained: D.n, hist, heldOut: ev, heldOutStartNet: before, scoresOnlyLogLoss: scoresOnly(D, V) };
  fs.mkdirSync(path.dirname(path.resolve(a.out)), { recursive: true });
  fs.writeFileSync(a.out, JSON.stringify(T.file(info)));
  fs.writeFileSync(a.out.replace(/\.json$/, '') + '-report.json', JSON.stringify(info, null, 1));
  console.log(JSON.stringify(info.heldOut), 'scores only', info.scoresOnlyLogLoss);
  if (before) console.log('the start net on the same positions ' + JSON.stringify(before));
}
