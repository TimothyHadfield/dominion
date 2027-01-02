// --name value options over a list of defaults; an option nobody knows stops the run (a typo must not run for hours).
'use strict';
module.exports = function args(argv, defaults) {
  const o = Object.assign({}, defaults);
  for (let i = 2; i < argv.length; i += 2) {
    const k = argv[i].replace(/^--/, '');
    if (!argv[i].startsWith('--') || !(k in defaults) || argv[i + 1] === undefined) throw new Error('unknown option ' + argv[i]);
    o[k] = typeof defaults[k] === 'number' ? Number(argv[i + 1]) : argv[i + 1];
    if (typeof defaults[k] === 'number' && !Number.isFinite(o[k])) throw new Error('not a number: ' + argv[i]);
  }
  return o;
};
