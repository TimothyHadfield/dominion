// Plans that beat a network (saved.json), kept as rivals for self-play and as starting points of the next hole search.
// Each: {id, from, buy}. A plan fits a kingdom when every kingdom card it buys is there.
'use strict';
const C = require('./frozen/cards.js');
const LIST = require('./saved.json'), BASIC = new Set(C.BASICS);
const bot = s => ({ id: s.id, label: s.id, ppr: true, buy: s.buy, smart: true, look: false });
const fitting = k => LIST.filter(s => s.buy.every(r => BASIC.has(r.card) || k.includes(r.card))).map(bot);
module.exports = { LIST, bot, fitting };
