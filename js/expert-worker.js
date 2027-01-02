/* Runs the Expert's thinking (js/expert-brain.js) away from the page. js/expert.js sends {id, load} once, then {id, table}; the
   answer is {id, answer} or {id, error}. Keep the ?v= here equal to index.html's; bump them with the files. */
importScripts('cards.js?v=2', 'bots.js?v=5', 'odds.js?v=1', 'engine.js?v=4', 'expert-brain.js?v=1');
let net = null;
// piece by piece, so a slow line isn't taken for a dead one
async function read(url, more) {
  const r = await fetch(url);
  if (!r.ok) throw new Error('expert: file ' + r.status);
  if (!r.body || !r.body.getReader) return r.json();
  const reader = r.body.getReader(), dec = new TextDecoder(); let s = '';
  for (;;) { const { done, value } = await reader.read(); if (done) break; s += dec.decode(value, { stream: true }); more(); }
  return JSON.parse(s + dec.decode());
}
self.onmessage = async e => {
  const q = e.data;
  try {
    if (q.load) {
      if (!net) net = new self.DomExpertBrain.Net(await read(new URL('../data/expert-net.json?v=1', self.location.href), () => self.postMessage({ id: q.id, more: true })));
      self.postMessage({ id: q.id }); return;
    }
    self.postMessage({ id: q.id, answer: self.DomExpertBrain.decide(q.table, net) });
  } catch (err) { self.postMessage({ id: q.id, error: String((err && err.message) || err) }); }
};
