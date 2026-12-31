'use strict';
/* 第21〜99999問をぜんぶ作って、答えが1つか・同じ問題がないかを調べる。
   node tools/check.js         調べるだけ
   node tools/check.js --fix   重なった番号を作り直し、salts.js に書く */
const fs = require('fs'), path = require('path');
const Quiz = require('../generator.js'), file = path.join(__dirname, '../salts.js');
const fix = process.argv.includes('--fix'), salts = {}, seen = new Map(), bad = [], count = {}, dups = {};
const sig = s => JSON.stringify([s.kind, s.q, s.q2, s.pic, s.opts && [s.opts[0], ...s.opts.slice(1).sort()], s.items, s.n, s.x, s.y, s.a, s.b, s.c, s.at, s.show, s.seq, s.s, s.spots, s.yes, s.label, s.h, s.tol, s.on, s.v, s.shown && s.shown.slice(0, s.n + 1)]);
for (let n = Quiz.FIRST; n <= Quiz.MAX; n++) {
  let s = fix ? Quiz.make(n, 0) : Quiz.make(n), k = sig(s), t = 0;
  while (seen.has(k)) { dups[s.type] = (dups[s.type] || 0) + 1; if (!fix || ++t > 300) { bad.push(`${n} は ${seen.get(k)} と同じ (${s.type})`); break; } s = Quiz.make(n, t); k = sig(s); }
  if (t) salts[n] = t;
  seen.set(k, n); count[s.type] = (count[s.type] || 0) + 1;
  if (s.opts && (s.opts.length < 3 || new Set(s.opts).size !== s.opts.length)) bad.push(`${n} 選択肢がおかしい (${s.type}) ${s.opts}`);
  if (/undefined|NaN|null/.test(JSON.stringify(s))) bad.push(`${n} 値がおかしい (${s.type}) ${JSON.stringify(s)}`);
}
if (fix) fs.writeFileSync(file, `'use strict';\n/* tools/check.js --fix が作る。重なった番号と、作り直した回数 */\nvar SALTS = ${JSON.stringify(salts).replace(/"/g, '')};\nif (typeof module !== 'undefined') module.exports = SALTS;\n`);
console.log(`型 ${Object.keys(count).length}種類、調べた問題 ${seen.size}`);
if (fix) console.log('作り直し', Object.keys(salts).length, dups);
if (bad.length) { console.log(`問題あり ${bad.length}件`); console.log(bad.slice(0, 15).join('\n')); process.exitCode = 1; } else console.log('重なりなし、選択肢の異常なし');
