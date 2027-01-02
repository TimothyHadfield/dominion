// Rehearsal sizes ("tiny": true in .github/net-run.json): every step end to end in about a minute each. Own seeds, so
// the rehearsal plays no game of the real pilot. Its final step uses "final" kingdoms of another seed (never read as a result).
'use strict';
module.exports = {
  data: { jobs: 1, kingdoms: 2, games: 12, k: 8, minutes: 5, trainSeed: 9101, valSeed: 9202, valKingdoms: 1 },
  train: { epochs: 4, h1: 32, h2: 16 },
  dev: { kingdoms: 1, pairs: 2, seed: 9303, margins: [0, 0.01, 0.02] },
  final: { jobs: 1, kingdoms: 1, pairs: 2, seed: 9404 },
  bench: { kingdoms: 1, pairs: 2, seed: 9505, holeSeed: 9606, holeKingdoms: 1, tries: 2, holePairs: 2, confirm: 4 },
};
