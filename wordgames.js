'use strict';
/* 言葉・漢字・絵の名前のパズル。generator.js の「型」と同じ形 [名前, ヒント, はずれのセリフ, 作り方] で返す。
   key は問題の中身。同じ key の問題は二度出さない(tools/check.js がたしかめる)。 */
var WordGames = ({ pick, range, BOOK, FACTS }) => {
const all = [...new Set(Object.values(BOOK).flat())].filter(w => w.length > 1), dict = new Set(all), cat = w => Object.keys(BOOK).filter(k => BOOK[k].includes(w));
const flat = all.filter(w => !w.includes('ー')), solid = flat.filter(w => !/[ゃゅょっぁぃぇ]/.test(w));
const PLACE = { 生き物: '生き物', 食べ物: '食べ物', 道具: '道具', 体: '体の部分', 乗り物: '乗り物', 人: '人', 場所: '場所' };
const ends = w => w.at(-1), sorted = w => [...w].sort().join('');
const share = (a, b) => { const x = [...b]; let n = 0; for (const c of a) { const i = x.indexOf(c); if (i >= 0) { x.splice(i, 1); n++; } } return n; };
const like = (r, w, ok, n = 3, from = flat) => r.sh(from.filter(x => x !== w && x.length === w.length && ok(x))).sort((a, b) => share(b, w) - share(a, w)).slice(0, n); // にた言葉
const ham = (a, b) => a.length !== b.length ? 9 : [...a].filter((c, i) => c !== b[i]).length;
const lines = a => `<div class="lines">${a.map(x => `<p>${x}</p>`).join('')}</div>`, bigText = t => `<p class="wide">${t}</p>`;
const grid = (cells, cols) => `<div class="cells" style="grid-template-columns:repeat(${cols},minmax(0,1fr))">${cells.map(c => `<span>${c}</span>`).join('')}</div>`;
const ROWS = 'あいうえお かきくけこ さしすせそ たちつてと なにぬねの はひふへほ まみむめも や_ゆ_よ らりるれろ わ____'.split(' '), PLAIN = ROWS.join('').replaceAll('_', '') + 'をん';
const base = c => c === 'ん' ? c : c.normalize('NFD')[0].replace(/[ゃゅょっ]/, x => 'やゆよつ'['ゃゅょっ'.indexOf(x)]);
const vowel = c => { if (c === 'ん') return 'ん'; const b = base(c), row = ROWS.find(x => x.includes(b)); return row ? 'あいうえお'[row.indexOf(b)] : 'お'; };
const CONS = { か: 'k', が: 'g', さ: 's', ざ: 'z', た: 't', だ: 'd', な: 'n', は: 'h', ば: 'b', ぱ: 'p', ま: 'm', や: 'y', ら: 'r', わ: 'w', あ: '' };
const cons = c => { if (c === 'ん') return 'n'; const b = base(c), row = ROWS.find(x => x.includes(b))[0], mark = c.normalize('NFD')[1] || ''; return CONS[(row + mark).normalize('NFC')]; };

/* 絵と、その名前。だれが見ても同じ名前になるものだけ */
const PICS = '🐶いぬ 🐱ねこ 🐮うし 🐷ぶた 🐵さる 🐻くま 🐼ぱんだ 🐘ぞう 🦒きりん 🐪らくだ 🐸かえる 🐢かめ 🐍へび 🐇うさぎ 🐿️りす 🐑ひつじ 🐎うま 🦌しか 🦊きつね 🐧ぺんぎん 🦉ふくろう 🐙たこ 🦑いか 🦀かに 🦐えび 🐬いるか 🐋くじら 🐝はち 🐜あり 🐌かたつむり 🕷️くも 🦍ごりら 🐨こあら 🦇こうもり 🦝あらいぐま 🦘かんがるー 🍎りんご 🍊みかん 🍇ぶどう 🍓いちご 🍉すいか 🍌ばなな 🍑もも 🍋れもん 🍅とまと 🥕にんじん 🍆なす 🌽とうもろこし 🥚たまご 🍙おにぎり 🍣すし 🍞ぱん 🧀ちーず 🍡だんご 🍢おでん 🌰くり 🧅たまねぎ 🥔じゃがいも 🍍ぱいなっぷる 🍕ぴざ 🚗くるま 🚲じてんしゃ 🚀ろけっと ⛵よっと 🚂きかんしゃ 🚁へりこぷたー 🔑かぎ ✂️はさみ ✏️えんぴつ 📖ほん 🪑いす ⏰めざまし ☂️かさ 👓めがね 👒ぼうし 👞くつ 🧦くつした 🧤てぶくろ 👑かんむり 🔨かなづち 🪚のこぎり 🧹ほうき 🪣ばけつ 🥁たいこ 🎸ぎたー 📷かめら ☎️でんわ 📺てれび 💡でんきゅう 🏠いえ 🏯しろ 🗻やま 🌙つき ⭐ほし ☁️くも 🌈にじ 🔥ひ ❄️ゆき 🌸さくら 🌻ひまわり 🌵さぼてん 🍄きのこ 👃はな 👂みみ 🦷は 👅した 👣あしあと 🎈ふうせん 🎎ひなにんぎょう 🎏こいのぼり 🎐ふうりん 🎲さいころ 🪁たこ 🧲じしゃく 🪓おの 🧊こおり 🪆まとりょーしか 🎃かぼちゃ 👹おに 👺てんぐ 👻おばけ 🤖ろぼっと 🧻といれっとぺーぱー 🪥はぶらし 🧽すぽんじ 🎹ぴあの 🎻ばいおりん 🎺らっぱ 🧵いと 🪡はり 📮ぽすと 🗿もあい 🥷にんじゃ 🧙まほうつかい 🧜にんぎょ 🎅さんた'.split(' ').map(x => { const i = x.search(/[ぁ-ん]/); return [x.slice(0, i), x.slice(i)]; });
const nameOf = new Map(PICS), picOnly = PICS.filter(p => p[1].length > 1 && !/[ゃゅょっー]$/.test(p[1]));

/* 漢字 */
const HUB = FACTS.中心.trim().split(/\s+/).map(x => { const [a, b] = x.split(':'), [l, r] = b.split('|'); return { a, l: [...new Set(l)], r: [...new Set(r)] }; });
const bridges = (l, r) => HUB.filter(h => h.l.includes(l) && h.r.includes(r)), fits = (h, L, R) => L.filter(c => h.l.includes(c)).length + R.filter(c => h.r.includes(c)).length;

const creatures = BOOK.生き物.filter(w => w.length > 1), hasIn = (w, list) => list.filter(c => c !== w && w.includes(c));
const hideouts = all.filter(w => !BOOK.生き物.includes(w) && hasIn(w, creatures).length), plainWords = flat.filter(w => w.length > 2 && !BOOK.生き物.includes(w) && !creatures.some(c => w.includes(c)));
const word = (r, lo, hi, from = flat) => { for (;;) { const w = r.p(from); if (w.length >= lo && w.length <= hi) return w; } };
// 1文字ちがいの組
const EDIT = (() => { const g = new Map(), out = []; for (const w of flat) if (w.length < 6) for (let i = 0; i < w.length; i++) { const k = w.slice(0, i) + '_' + w.slice(i + 1); if (!g.has(k)) g.set(k, []); g.get(k).push(w); } for (const v of g.values()) for (const a of v) for (const b of v) if (a !== b) out.push([a, b]); return out; })();
const ADD = flat.flatMap(b => range(b.length, i => [b.slice(0, i) + b.slice(i + 1), b])).filter(([a]) => dict.has(a) && a.length > 1);

return [
['すきまの生き物', '2つの言葉の、つなぎ目を見て。', 'そんなのは、かくれてない。', r => {
  const k = r.p(['生き物', '生き物', '食べ物', '道具', '体']), list = BOOK[k].filter(w => w.length > 1 && !w.includes('ー')), a = word(r, 2, 5), b = word(r, 2, 5), s = a + b; if (a === b) return null;
  const hit = range(a.length - 1, i => i + 1).flatMap(i => range(4, n => s.slice(a.length - i, a.length - i + n + 2)).filter(x => x.length > i && list.includes(x))), h = [...new Set(hit)]; if (h.length !== 1 || list.some(w => s.includes(w) && w !== h[0])) return null;
  return pick(`つなげて読むと、<br>${PLACE[k]}が1つ<br>かくれている。なに?`, h[0], like(r, h[0], x => !s.includes(x), 3, list), `「${s}」の中に「${h[0]}」。`, { key: a + b, pic: bigText(`${a} ＋ ${b}`), nf: 1 });
}],
['1文字だけ', '1文字ずつ、くらべてみて。', '2文字以上かえないと、なれないよ。', r => {
  const m = r.i(0, 3); if (m) { const [a, b] = r.p(EDIT), w = like(r, a, x => ham(x, a) > 1 && x !== b); return w.length < 3 ? null : pick(`「${a}」の1文字だけ<br>かえると、なれる<br>ものは?`, b, w, `「${a}」→「${b}」。`, { key: 'か' + a + b }); }
  const [a, b] = r.p(ADD), d = r.yes(), [x, y] = d ? [b, a] : [a, b], w = like(r, y, z => z !== x && (d ? !range(b.length, i => b.slice(0, i) + b.slice(i + 1)).includes(z) : !range(z.length, i => z.slice(0, i) + z.slice(i + 1)).includes(a))); if (w.length < 3) return null;
  return pick(d ? `「${x}」から1文字<br>どろぼうされた。<br>のこったのは?` : `「${x}」に1文字だけ<br>たすと、なれる<br>ものは?`, y, w, `「${x}」→「${y}」。`, { key: (d ? 'ぬ' : 'た') + x + y });
}],
['言葉の計算', 'ひくのは、文字。かわりに入れるのも、文字。', '同じ場所に、入れかえてみて。', r => {
  const [a, b] = r.p(EDIT), i = [...a].findIndex((c, j) => c !== b[j]), w = r.sh(flat.filter(x => x !== a && x !== b && x.length === b.length)).sort((x, y) => ham(x, b) - ham(y, b)).slice(0, 3); if ([...a].filter(c => c === a[i]).length > 1) return null;
  return pick('数字のない計算。<br>答えは?', b, w, `「${a}」の「${a[i]}」が「${b[i]}」にかわって「${b}」。`, { key: a + b, pic: bigText(`${a} − ${a[i]} ＋ ${b[i]}`) });
}],
['ばらばら', '1文字ずつ、使えるかたしかめて。', '文字がたりないよ。', r => {
  const w = word(r, 4, 7), n = r.i(0, 2), more = r.s([...PLAIN].filter(c => !w.includes(c)), n), bag = r.sh([...w, ...more]), k = x => share(x, bag.join('')) === x.length; if (!n && bag.join('') === w) return null;
  const o = like(r, w, x => !k(x)); if (o.length < 3) return null;
  return pick(n ? `${n}文字あまる。<br>作れる言葉は?` : 'ぜんぶ使って<br>できる言葉は?', w, o, `ならべかえると「${w}」。`, { key: w + n, pic: grid(bag, bag.length > 6 ? 5 : bag.length) });
}],
['同じ文字', '1つの言葉だけで決めないで。3つとも。', '1つは合っても、ほかが変になる。', r => {
  const c = r.p([...'あいうえかきくけこさしすせたちつてとなにねのはひふへまみむめもやゆよらりるれろわがぎぐごじずだばびぶどん']), ws = r.s(flat.filter(w => w.length < 5 && [...w].filter(x => x === c).length === 1), 3); if (ws.length < 3) return null;
  const hole = ws.map(w => w.replace(c, '○')), o = r.sh([...PLAIN]).filter(x => x !== c).map(x => [x, hole.filter(h => dict.has(h.replace('○', x))).length]).filter(x => x[1] < 2).sort((a, b) => b[1] - a[1]).slice(0, 3).map(x => x[0]);
  return pick('○には、ぜんぶ<br>同じ文字が入る。<br>なに?', c, o, `${ws.map(w => `「${w}」`).join('')}。`, { key: [...ws].sort().join() + c, pic: lines(hole), nf: 1 });
}],
['しりとりの道', '最後の文字と、最初の文字をつなげて。', 'そこは、つながらない。', r => {
  const n = r.i(4, 5), w = [word(r, 2, 5, solid)]; while (w.length < n) { const c = solid.filter(x => x[0] === ends(w.at(-1)) && x.length < 6 && !w.includes(x)); if (!c.length) return null; w.push(r.p(c)); }
  let ways = 0; const go = (a, left) => { if (!left.length) return ways++; left.forEach((x, i) => { if (x[0] === ends(a)) go(x, left.filter((_, j) => j !== i)); }); }; go(w[0], w.slice(1)); if (ways !== 1) return null;
  const items = r.sh(w); return { kind: 'order', q: 'しりとりになるように、<br>順番に押せ。<br>' + `最初は「${w[0]}」。`, items, seq: w.map(x => items.indexOf(x)), key: w.join(), why: w.join('→') + '。' };
}],
['かくれてない', '言葉の中を、2文字ずつ見ていこう。', 'その中には、いるよ。', r => {
  const h = r.s(hideouts, 3), a = r.p(plainWords); return pick('生き物が<br>かくれていない<br>言葉は?', a, h, h.map(w => `${w}(${hasIn(w, creatures)[0]})`).join('、') + '。', { key: [...h].sort().join() + a });
}],
['母音だけ', '声に出して、口の形をくらべて。', '口の形がちがう。', r => {
  const m = r.i(0, 1), w = word(r, 3, 5, solid), f = x => [...x].map(m ? c => cons(c) + '＿' : vowel).join(m ? ' ' : '・'), o = like(r, w, x => f(x) !== f(w), 3, solid); if (o.length < 3) return null;
  return pick(m ? 'ローマ字の「AIUEO」<br>だけ、ぬすまれた。<br>元の言葉は?' : 'のばして言うと、<br>口の形はこうなる。<br>元の言葉は?', w, o, `「${w}」。`, { key: m + w, pic: bigText(m ? f(w).toUpperCase().replace(/^＿/, '＿') : f(w)), nf: 1 });
}],
['ずらし暗号', '五十音表を思いうかべて。例と同じだけ動かす。', 'ずらす向きが、ぎゃくかも。', r => {
  const L = [...PLAIN].filter(c => !'をん'.includes(c)), m = r.i(0, 2), sh = c => { if (m === 2) { const i = ROWS.findIndex(x => x.includes(c)), j = ROWS[i].indexOf(c), t = ROWS[(i + 1) % 10][j]; return t === '_' || t === undefined ? null : t; } return L[(L.indexOf(c) + (m ? 43 : 1)) % 44]; };
  const pl = flat.filter(w => [...w].every(c => L.includes(c) && sh(c))), w = word(r, 2, 4, pl), e = word(r, 2, 3, pl), enc = x => [...x].map(sh).join(''); if (e === w || share(e, w)) return null; const o = like(r, w, x => enc(x) !== enc(w), 3, pl); if (o.length < 3) return null;
  return pick('悪魔の暗号。<br>「？」に入る、元の<br>言葉は?', w, o, `五十音で${['1つ前', '1つ後ろ', '1つ前の行'][m]}にもどすと「${w}」。`, { key: m + w, pic: lines([`${e} → ${enc(e)}`, `？ → ${enc(w)}`]), nf: 1 });
}],
['絵の頭文字', '絵の名前の、最初の1文字だけ読んで。', '名前の最初の文字を、つなげて。', r => spell(r, w => w[0], '頭')],
['絵のおしり', '絵の名前の、最後の1文字だけ読んで。', '最後の文字だよ。', r => spell(r, w => ends(w), 'おしり')],
['絵しりとり', '絵の名前を、声に出してみて。', 'そこは、つながらない。', r => {
  const n = r.i(4, 6), w = [r.p(picOnly)]; while (w.length < n) { const c = picOnly.filter(x => x[1][0] === ends(w.at(-1)[1]) && !w.includes(x)); if (!c.length) return null; w.push(r.p(c)); }
  let ways = 0; const go = (a, left) => { if (!left.length) return ways++; left.forEach((x, i) => { if (x[1][0] === ends(a[1])) go(x, left.filter((_, j) => j !== i)); }); }; go(w[0], w.slice(1)); if (ways !== 1) return null;
  const items = r.sh(w); return { kind: 'order', q: `絵の名前で、しりとり。<br>最初は${w[0][0]}。<br>順番に押せ。`, items: items.map(x => x[0]), seq: w.map(x => items.indexOf(x)), key: w.map(x => x[1]).join(), nf: 1, big: 1, why: w.map(x => x[1]).join('→') + '。' };
}],
['絵の名前', '見た目じゃなくて、名前のほう。', '名前を、ひらがなで書いてみて。', r => {
  const c = r.p([...'かきくしたつとなにはまみめりるれろんびがごぎ']), n = r.i(2, 6), [t, f, y] = r.p([[`名前に「${c}」が<br>入っている絵は?`, w => w.includes(c), 1], [`名前に「${c}」が<br>入っていない絵は?`, w => !w.includes(c), 1], [`名前が、ちょうど<br>${n}文字の絵は?`, w => w.length === n, 1], [`名前が${n}文字じゃ<br>ない絵は?`, w => w.length !== n, 1], [`名前の2文字目が<br>「${c}」の絵は?`, w => w[1] === c, 1]]);
  const a = r.sh(PICS.filter(p => f(p[1]))), b = r.sh(PICS.filter(p => !f(p[1]))); if (!a.length || b.length < 3) return null; const o = b.slice(0, 3); if (new Set([a[0], ...o].map(p => p[1])).size < 4) return null;
  return pick(t, a[0][0], o.map(p => p[0]), `${[a[0], ...o].map(p => p[0] + p[1]).join('、')}。`, { key: t + a[0][1] + o.map(p => p[1]).sort(), two: 1, big: 1, nf: 1 });
}],
['まんなかの漢字', '矢印の順に読むと、どれも2文字の言葉。', '1つは合っても、ほかが言葉にならない。', r => {
  const h = r.p(HUB), nl = Math.min(h.l.length, h.r.length < 2 ? 3 : 2), L = r.s(h.l, nl), R = r.s(h.r, 4 - nl); if (L.length + R.length < 4 || HUB.some(x => x !== h && fits(x, L, R) > 2)) return null;
  const o = r.sh(HUB.filter(x => x !== h)).sort((x, y) => fits(y, L, R) - fits(x, L, R)).slice(0, 3).map(x => x.a), c = ['', '', '', '', '？', '', '', '', '']; const s = L.length === 3 ? [1, 3, 0, 5] : L.length === 1 ? [1, 3, 5, 7] : [1, 3, 5, 7]; [...L, ...R].forEach((x, i) => { c[s[i]] = x; });
  return pick('？に入る漢字は?<br>4つとも、2文字の<br>言葉になる。', h.a, o, `${[...L.map(x => x + h.a), ...R.map(x => h.a + x)].join('、')}。`, { key: h.a + [...L].sort() + '|' + [...R].sort(), pic: lines([L.map(x => `${x}？`).join('　'), R.map(x => `？${x}`).join('　')]), nf: 1 });
}],
['漢字の橋', '前とも、後ろとも、言葉になる字。', '片方としか、つながらない。', r => {
  const h = r.p(HUB), l = r.p(h.l), x = r.p(h.r); if (!l || !x || l === x || bridges(l, x).length !== 1) return null; const o = r.sh(HUB.filter(y => y !== h && y.a !== l && y.a !== x && !bridges(l, x).includes(y))).sort((a, b) => fits(b, [l], [x]) - fits(a, [l], [x])).slice(0, 3).map(y => y.a);
  return pick('まんなかに1文字<br>入れて、2つの言葉を<br>つなげ。', h.a, o, `「${l}${h.a}」と「${h.a}${x}」。`, { key: l + h.a + x, pic: bigText(`${l} → ？ → ${x}`), nf: 1 });
}],
['まるい言葉', 'どこから読むのかな。1文字ずつ、ためして。', 'そんな文字、入ってないよ。', r => {
  const w = word(r, 3, 6), back = r.yes(), k = r.i(1, w.length - 1), a = [...(back ? [...w].reverse().join('') : w)], c = [...a.slice(k), ...a.slice(0, k)], o = like(r, w, x => sorted(x) !== sorted(w)); if (o.length < 3) return null;
  const svg = `<svg class="ring" viewBox="0 0 220 220" role="img" aria-label="まるくならんだ文字"><circle cx="110" cy="110" r="78" fill="none" stroke="#1c1410" stroke-width="5" stroke-dasharray="3 9"/>${c.map((x, i) => { const t = i / c.length * 6.283 - 1.571; return `<circle cx="${(110 + 78 * Math.cos(t)).toFixed(1)}" cy="${(110 + 78 * Math.sin(t)).toFixed(1)}" r="26" fill="#fff" stroke="#1c1410" stroke-width="4"/><text x="${(110 + 78 * Math.cos(t)).toFixed(1)}" y="${(120 + 78 * Math.sin(t)).toFixed(1)}" font-size="29" font-weight="800" text-anchor="middle">${x}</text>`; }).join('')}</svg>`;
  return pick(back ? '左回りに読む。<br>どこから読むかは、<br>わすれた。' : '右回りに読む。<br>どこから読むかは、<br>わすれた。', w, o, `「${w}」。`, { key: +back + w, pic: svg, nf: 1 });
}],
['まざった言葉', '1つ目の言葉を、順番に消していって。', '消したあとの、のこりを読んで。', r => {
  const a = word(r, 3, 5), b = word(r, 3, 5); if (a === b || Math.abs(a.length - b.length) > 1) return null; const [x, y] = a.length >= b.length ? [a, b] : [b, a], s = [...x].map((c, i) => c + (y[i] || '')).join(''), t = r.yes(), [g, h] = t ? [x, y] : [y, x], o = like(r, h, z => sorted(z) !== sorted(h) && z !== g); if (o.length < 3) return null;
  return pick(`2つの言葉が、1文字<br>ずつまざった。1つは<br>「${g}」。もう1つは?`, h, o, `「${g}」と「${h}」。`, { key: [a, b].sort().join() + t, pic: bigText(s) });
}],
['半分の文字', '見えるところの、線の数と向き。', 'よーく見て。形がちがう。', r => {
  const w = word(r, 3, 5), t = r.yes(), o = r.sh(flat.filter(x => x !== w && x.length === w.length)).sort((a, b) => ham(a, w) - ham(b, w)).slice(0, 3); return pick(`${t ? '下' : '上'}半分が、悪魔に<br>食べられた。なんて<br>書いてあった?`, w, o, `「${w}」。`, { key: +t + w, pic: `<p class="half ${t ? 'top' : 'low'}">${w}</p>`, nf: 1 });
}],
['かさなった言葉', '見つけやすい文字を1つ、さがして。', 'その文字は、重なってない。', r => {
  const w = word(r, 3, 4, flat.filter(x => new Set(x).size === x.length)), m = r.yes(), o = like(r, w, x => sorted(x) !== sorted(w)); if (o.length < 3) return null;
  return pick(m ? `${w.length}文字が重なって、<br>しかも鏡うつし。<br>元の言葉は?` : `${w.length}文字ぜんぶ、<br>同じ場所に書いた。<br>元の言葉は?`, w, o, `「${w}」。`, { key: +m + w, pic: `<div class="stack${m ? ' mir' : ''}">${r.sh([...w]).map(c => `<b>${c}</b>`).join('')}</div>`, nf: 1 });
}],
['ななめ読み', '左上の角から、右下の角へ。', 'それは、たてか横に読んだでしょ。', r => {
  const n = r.i(3, 4), w = word(r, n, n), d = r.yes(), rows = [...w].map((c, i) => { const j = d ? n - 1 - i : i, k = flat.filter(x => x.length === n && x[j] === c && x !== w); return k.length ? r.p(k) : null; }); if (rows.includes(null) || new Set(rows).size < n) return null;
  return pick(d ? '右上から左下へ、<br>ななめに読むと?' : '左上から右下へ、<br>ななめに読むと?', w, [...r.s(rows, 1), ...like(r, w, x => !rows.includes(x), 2)], `「${w}」。`, { key: w + rows.join(), pic: grid(rows.flatMap(x => [...x]), n), nf: 1 });
}],
['1文字ずつ', '出てくる順番に、注意。', '順番がちがうよ。', r => {
  const w = word(r, 3, 5), b = r.yes(), o = like(r, w, x => sorted(x) !== sorted(w)); if (o.length < 3) return null;
  return { ...pick('1文字ずつ出るよ。<br>まばたき禁止。', w, o, `「${w}」。`), kind: 'flash', show: b ? [...w].reverse() : [...w], q2: b ? '後ろの文字から<br>出しました。<br>なんて言葉?' : 'つなげると、<br>なんて言葉?', key: +b + w };
}],
['悪魔の好み', '「好き」に全部あって、「きらい」に1つもないもの。', 'それは、きらいなほう。', r => {
  const c = r.p([...'あいうかきくけこさしすせたちつとなにのはひふまみむめもやらりるろわん']), k = r.p(Object.keys(PLACE)), n = r.i(2, 5);
  const RULES = [...[...PLAIN].flatMap(x => [w => w.includes(x), w => w[0] === x, w => ends(w) === x]), ...range(6, i => w => w.length === i + 2), ...Object.keys(BOOK).map(z => w => BOOK[z].includes(w)), w => w.includes('ー'), w => /[がぎぐげござじずぜぞだぢづでどばびぶべぼ]/.test(w), w => new Set(w).size < w.length], [rule, t] = r.p([[w => w.includes(c), `「${c}」が入っている`], [w => w[0] === c, `「${c}」で始まる`], [w => ends(w) === c, `「${c}」で終わる`], [w => w.length === n, `${n}文字`], [w => BOOK[k].includes(w), PLACE[k]]]);
  const yes = r.s(all.filter(w => w.length < 7 && rule(w)), 4), no = r.s(all.filter(w => w.length < 7 && !rule(w)), 6); if (yes.length < 4) return null; const o = [yes[3], ...no.slice(3)], ok = RULES.filter(f => yes.slice(0, 3).every(f) && !no.slice(0, 3).some(f)); if (!ok.length || !ok.every(f => o.every((w, i) => f(w) === !i))) return null;
  return pick('悪魔の好みには、<br>きまりがある。<br>好きなのは、どれ?', yes[3], no.slice(3), `好きなのは、${t}${PLACE[k] === t ? '' : 'もの'}。`, { key: [...yes, ...no].sort().join(), pic: lines([`😈好き: ${yes.slice(0, 3).join('・')}`, `💢きらい: ${no.slice(0, 3).join('・')}`]), nf: 1 });
}],
['うそはどれ', '4つとも、1文字ずつたしかめて。', 'それは本当のこと。', r => {
  const mk = t => { const w = word(r, 3, 5), m = r.i(0, 4), i = r.i(1, 2), c = r.p([...'いうかきくしたつとなにまらりるん']); if (m === 0) { const n = t ? w.length : w.length + r.p([-1, 1]); return `「${w}」は${n}文字`; } if (m === 1) { if (w.includes(c) !== t) return null; return `「${w}」に「${c}」がある`; } if (m === 2) { if (w.length > 4) return null; const v = [...w].reverse(); if (!t) [v[0], v[1]] = [v[1], v[0]]; const s = v.join(''); if (!t && s === [...w].reverse().join('')) return null; return `「${w}」の逆は「${s}」`; } if (m === 3) { const x = t ? w[i] : r.p([...'かきたつなまりる']); if (!t && x === w[i]) return null; return `「${w}」の${i + 1}文字目は「${x}」`; } if (w.includes(c) === t) return null; return `「${w}」に「${c}」はない`; };
  const get = t => { for (;;) { const s = mk(t); if (s) return s; } }, o = [get(false), get(true), get(true), get(true)]; if (new Set(o).size < 4) return null; return pick('1つだけ、うそ。<br>どれ?', o[0], o.slice(1), 'のこりの3つは、本当。', { key: [...o].sort().join() });
}],
['文字あつめ', 'なんのなかまを作るのか、わすれないで。', 'その文字は、まだ先か、いらない字。', r => {
  const k = r.p(['生き物', '食べ物', '道具', '乗り物', '人', '場所', '体']), w = word(r, 3, 6, flat), n = r.i(1, 3); if (!BOOK[k].includes(w) || new Set(w).size < w.length) return null; const same = all.filter(x => x !== w && BOOK[k].includes(x) && x.length === w.length && share(x, w) === w.length); if (same.length) return null;
  const more = r.s([...PLAIN].filter(c => !w.includes(c)), n), bag = [...w, ...more]; if (BOOK[k].some(x => x !== w && x.length === w.length && share(x, bag.join('')) === x.length)) return null;
  return { kind: 'type', q: `文字を順に押して、<br>${w.length}文字の${PLACE[k]}を<br>作れ。`, w, keys: r.sh(bag), key: w + n, why: `「${w}」。` };
}],
['さかさ入力', '最後の文字から、1つずつ。', '後ろから、だよ。', r => {
  const a = word(r, 2, 3, solid), b = word(r, 2, 3, solid), w = a + b; if (a === b || new Set(w).size < w.length) return null; const v = [...w].reverse().join(''), more = r.s([...PLAIN].filter(c => !w.includes(c)), 9 - w.length); return { kind: 'type', q: `「${w}」を<br>後ろから入力しろ。`, w: v, keys: r.sh([...w, ...more]), key: w, why: `「${v}」。` };
}],
];

// 絵の名前から1文字ずつ取って、言葉を作る
function spell(r, f, t) {
  const w = word(r, 2, 4, flat.filter(x => [...x].every(c => PICS.some(p => p[1].length > 1 && f(p[1]) === c)))), used = [], ps = [...w].map(c => { const k = PICS.filter(p => p[1].length > 1 && f(p[1]) === c && !used.includes(p[1])); if (!k.length) return null; const p = r.p(k); used.push(p[1]); return p; }); if (ps.includes(null)) return null;
  const o = like(r, w, x => sorted(x) !== sorted(w)); if (o.length < 3) return null;
  return pick(`絵の名前の、<br>${t}の文字だけ<br>つなげると?`, w, o, `${ps.map(p => `${p[0]}${p[1]}`).join('、')}で「${w}」。`, { key: w + used.join(), pic: `<p class="wide emo">${ps.map(p => p[0]).join('')}</p>`, nf: 1 });
}
};

/* 一度しか出さない問題。[型の名前, ヒント, はずれのセリフ, 問題] の列 */
var OneOff = ({ pick, rng, RIDDLES2, FACTS }) => {
const out = [], sp = k => FACTS[k].trim().split(/\s+/).map(x => x.split('=')), r = rng(4242);
const others = (list, a, n = 3) => r.sh([...new Set(list)].filter(x => x !== a)).slice(0, n);
const put = (t, h, no, s) => out.push([t, h, no, s]);
for (const x of RIDDLES2) put('なぞなぞ', '音、書かれていないこと、思いこみ。どれかがあやしい。', 'ざんねん。頭をやわらかくして。', pick(x[0], x[1], x.slice(2, 5), x[5]));
const G = sp('合体').map(([a, b]) => [a, b.split(',')]);
for (const [a, b] of G) { const near = r.sh(G.filter(x => x[0] !== a && x[1].some(y => b.includes(y)) && x[1].slice().sort().join() !== b.slice().sort().join())), far = r.sh(G.filter(x => x[0] !== a && !near.includes(x) && x[1].slice().sort().join() !== b.slice().sort().join())); put('合体する漢字', 'へんは左、かんむりは上。頭の中で組み立てて。', 'その字だと、部品があまる。', pick('ばらばらの漢字。<br>元の1文字は?', a, [...near, ...far].slice(0, 3).map(x => x[0]), `合体すると「${a}」。`, { pic: `<p class="wide">${r.sh(b).join(' ＋ ')}</p>`, nf: 1 })); }
const Y = sp('難読'); for (const [a, b] of Y) put('読めない漢字', '漢字の意味から、想像して。', 'そうは読まない。', pick('なんて読む?', b, r.sh(Y.filter(x => x[1] !== b).map(x => x[1])).sort((x, y) => Math.abs(x.length - b.length) - Math.abs(y.length - b.length)).slice(0, 3), `「${a}」は「${b}」。`, { pic: `<p class="wide">${a}</p>`, nf: 1 }));
const K = sp('ことわざ'), brk = s => s.length <= 12 ? s : s.slice(0, Math.ceil(s.length / 2)) + '<br>' + s.slice(Math.ceil(s.length / 2));
for (const [a, b] of K) put('ことわざ', '昔の人が言いそうなのは、どれ?', 'それだと、意味がわからない。', pick(`${brk(a.replace('□', '○○'))}<br>○○は?`, b, others(K.map(x => x[1]).filter(x => !a.includes(x)), b), `「${a.replace('□', b)}」。`));
for (const [a, b, c] of sp('首都')) put('首都', 'いちばん有名な町が、首都とはかぎらない。', 'そこは首都じゃない。', pick(`${a}の<br>首都は?`, b, [c, ...others(sp('首都').map(x => x[1]), b, 9).filter(x => x !== c).slice(0, 2)], `${b}。${c}じゃないよ。`));
for (const [a, b, c] of sp('県庁')) put('県庁', '大きい町や有名な町とは、かぎらない。', 'そこに県庁はない。', pick(`${a}${a === '北海道' ? 'の道庁' : 'の県庁'}が<br>ある町は?`, b, [c, ...others(sp('県庁').map(x => x[1]), b, 2)], `${b}。${c}じゃないよ。`));
for (const [a, b] of FACTS.和製.trim().split(/ (?=[^ =]*[ァ-ヶ][^=]*=)/).map(x => x.split('='))) put('英語じゃない', '日本でしか通じない言い方だよ。', 'それは、べつのもの。', pick(`「${a}」。<br>英語では?`, b, others(FACTS.和製.trim().split(/ (?=[^ =]*[ァ-ヶ][^=]*=)/).map(x => x.split('=')[1]), b), `英語では「${b}」。`));
for (const [a, b] of sp('数え方')) put('数え方', '「個」でも通じるけど、昔からの言い方。', 'そうは数えない。', pick(`${a}。<br>昔ながらの<br>数え方は?`, b, others(sp('数え方').map(x => x[1]), b), `「1${b}、2${b}」。`));
const J = sp('四字'); for (const [a, b] of J) put('四字熟語', '全部で、4文字の言葉。', 'その字だと、別の意味になっちゃう。', pick('□に入る漢字は?', b, others(J.map(x => x[1]).filter(x => !a.includes(x)), b), `「${a.replace('□', b)}」。`, { pic: `<p class="wide">${a}</p>`, nf: 1 }));
for (const [a, b] of sp('語呂')) put('数字の言葉', '数字を1つずつ、いろんな読み方で。', '読み方を変えてみて。', pick('数字で書いた手紙。<br>なんて読む?', b, others(sp('語呂').map(x => x[1]), b), `「${b}」。`, { pic: `<p class="wide">${a}</p>`, nf: 1 }));
return out;
};
if (typeof module !== 'undefined') module.exports = { WordGames, OneOff };
