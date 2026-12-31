'use strict';
/* 第21〜99999問をぜんぶ作って、答えが1つか・同じ問題がないかを調べる。
   node tools/check.js         調べるだけ
   node tools/check.js --fix   重なった番号を作り直し、salts.js に書く */
const fs = require('fs'), path = require('path');
const Quiz = require('../generator.js'), file = path.join(__dirname, '../salts.js');
const fix = process.argv.includes('--fix'), salts = {}, seen = new Map(), bad = [], count = {}, dups = {}, long = {};
const sig = s => { if (s.key) return s.type + '|' + s.key; const { type, say, hint, no, why, tw, sol, ps, ...x } = s; if (tw === 'opposite') x.q = x.q.replace(/^.*?<br>/, ''); if (x.opts) x.opts = [x.opts[0], ...x.opts.slice(1).sort()]; if (x.shown) x.shown = x.shown.slice(0, x.n + 1); return JSON.stringify(x); };
for (let n = Quiz.FIRST; n <= Quiz.MAX; n++) {
  let s = fix ? Quiz.make(n, 0) : Quiz.make(n), k = sig(s), t = 0;
  while (seen.has(k)) { dups[s.type] = (dups[s.type] || 0) + 1; if (!fix || ++t > 300) { bad.push(`${n} は ${seen.get(k)} と同じ (${s.type})`); break; } s = Quiz.make(n, t); k = sig(s); }
  if (t) salts[n] = t;
  seen.set(k, n); count[s.type] = (count[s.type] || 0) + 1;
  if (s.opts && (s.opts.length < 3 || new Set(s.opts).size !== s.opts.length)) bad.push(`${n} 選択肢がおかしい (${s.type}) ${s.opts}`);
  { const t = s.q.replace(/^わざと、まちがえろ。<br>/, '').split('<br>').find(x => [...x.replace(/<[^>]+>/g, '')].length > 14); if (t) long[s.type] = t; }
  if (/undefined|NaN|null/.test(JSON.stringify(s))) bad.push(`${n} 値がおかしい (${s.type}) ${JSON.stringify(s)}`);
}
if (fix) fs.writeFileSync(file, `'use strict';\n/* tools/check.js --fix が作る。重なった番号と、作り直した回数 */\nvar SALTS = ${JSON.stringify(salts).replace(/"/g, '')};\nif (typeof module !== 'undefined') module.exports = SALTS;\n`);
console.log(`型 ${Object.keys(count).length}種類、調べた問題 ${seen.size}`);
if (fix) console.log('作り直し', Object.keys(salts).length, dups);
if (Object.keys(long).length) console.log('1行が14文字より長い', long);
if (bad.length) { console.log(`問題あり ${bad.length}件`); console.log(bad.slice(0, 15).join('\n')); process.exitCode = 1; } else console.log('重なりなし、選択肢の異常なし');
