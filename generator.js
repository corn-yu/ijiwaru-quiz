'use strict';
/* 番号から問題を組み立てる。同じ番号なら、いつも同じ問題になる。
   第1〜20問は app.js の手書き。第21問からがここ。画面には触らない(tools/check.js からも使う)。 */
var Quiz = (() => {
const MAX = 99999, FIRST = 21;
const riddles = typeof RIDDLES !== 'undefined' ? RIDDLES : require('./riddles.js');
const node = typeof WordGames === 'undefined', { WordGames: makeWords, OneOff: makeOnce } = node ? require('./wordgames.js') : { WordGames, OneOff };
const BOOK = node ? require('./words.js') : WORDBOOK, facts = node ? require('./facts.js') : FACTS, more = node ? require('./riddles2.js') : RIDDLES2;
const salts = typeof SALTS !== 'undefined' ? SALTS : (() => { try { return require('./salts.js'); } catch { return {}; } })();

/* ---------- 乱数 ---------- */
const rng = seed => {
  let a = Math.imul(seed ^ 0x9e3779b9, 0x85ebca6b) >>> 0;
  const f = () => { a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  for (let i = 0; i < 3; i++) f();
  const r = {
    i: (lo, hi) => lo + Math.floor(f() * (hi - lo + 1)),
    p: a => a[Math.floor(f() * a.length)],
    sh: a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; },
    s: (a, k) => r.sh(a).slice(0, k),
    yes: (p = .5) => f() < p,
  };
  return r;
};
const range = (n, f = i => i) => Array.from({ length: n }, (_, i) => f(i));
const sum = a => a.reduce((x, y) => x + y, 0);

/* ---------- 選択肢 ---------- */
const pick = (q, right, wrongs, why, more) => ({ kind: 'choice', q, opts: [right, ...wrongs].map(String), why, ...more });
// 数の問題。cands はひっかけの候補。足りないぶんは近い数でうめる
const num = (r, q, a, cands, unit, why, more) => {
  const w = [];
  const add = x => { if (Number.isInteger(x) && x >= 0 && x !== a && !w.includes(x) && w.length < 3) w.push(x); };
  cands.forEach(add);
  for (const d of r.sh([-3, -2, -1, 1, 2, 3])) add(a + d);
  return pick(q, a + unit, w.map(x => x + unit), why, more);
};

/* ---------- 言葉 ---------- */
const NAMES = 'ゆい けん はると さくら りく めい そうた あおい ひなた れん みお ゆうと かえで たくみ なな しょう ことね だいち まゆ こうき りこ はやて のぞみ あきら ちひろ つばさ まこと いおり すず げん'.split(' ');
const FOODS = 'カレー ラーメン すし うどん ピザ おでん そば 焼きそば ハンバーグ オムライス ぎょうざ 天ぷら プリン ケーキ たこ焼き からあげ シチュー 牛丼 コロッケ サンドイッチ'.split(' ');
const WORDS = 'あり いか うし えび おに かめ きつね くま けむし こま さる しか すいか せみ そり たこ ちくわ つくえ てがみ とけい なす にわとり ぬりえ ねこ のり はと ひつじ ふね へび ほたる まくら みみず むし めだか もも やま ゆき よる らくだ りす るすばん れもん ろば わに かもめ たぬき すずめ ごま いるか あさひ まつり りんご くじら らっぱ みかん きりん ぺんぎん らいおん ごはん しんかんせん たまねぎ からす すみれ れたす しまうま うさぎ かに しばいぬ えんぴつ つき さくら ねずみ とり めがね わかめ むらさき まめ やかん いす こあら'.split(' ');
const ANIMALS = 'うさぎ きつね たぬき いるか らくだ ひつじ くじら すずめ こあら ごりら かえる とかげ もぐら いたち つばめ かもめ からす ひよこ'.split(' ');
const COLORS = [['red', 'あか'], ['blue', 'あお'], ['green', 'みどり'], ['yellow', 'きいろ'], ['black', 'くろ'], ['white', 'しろ']];
const PAIRS = '日目 大犬 土士 未末 人入 力刀 木本 王玉 石右 鳥烏 己已 白自 氷永 牛午 問間 持待 めぬ わね ろる さき らち シツ ソン クタ コユ アマ チテ ウワ ぱば ポボ 今令 千干 天夫 田由 貝見 島鳥 体休 水木 太犬 名各 小少 候侯 微徴 綱網 遣遺 猫描 旅族 雪雷 柿姉 刺剌 瓜爪 0O 6b 9q 1l 5S 8B ○◎ ★☆ ▲△ ■□ ♠♣ ◆◇'.split(' ').map(s => [...s]);
const GROUPS = [['くだもの', 'りんご みかん ぶどう もも バナナ メロン いちご'], ['野菜', 'にんじん だいこん きゅうり なす ほうれん草 ごぼう'], ['鳥', 'すずめ からす はと つばめ ふくろう ペンギン ニワトリ'], ['虫', 'ちょう あり とんぼ かぶとむし せみ ばった'], ['魚', 'まぐろ さけ たい さば いわし さんま'], ['楽器', 'ピアノ ギター 太鼓 フルート バイオリン 木琴'], ['国', '日本 フランス ブラジル エジプト インド カナダ'], ['スポーツ', '野球 サッカー テニス 水泳 柔道 卓球'], ['文房具', 'えんぴつ 消しゴム 定規 のり はさみ ホチキス'], ['家具', '机 いす たんす 本棚 ベッド ソファ'], ['花', 'ばら ひまわり チューリップ すみれ あじさい たんぽぽ'], ['乗り物', '電車 バス 飛行機 自転車 船 トラック'], ['おかし', 'せんべい クッキー ようかん ドーナツ グミ ポテトチップス'], ['体の一部', 'ひじ ひざ かかと おでこ 耳たぶ 背中'], ['天気', '晴れ くもり 雨 雪 みぞれ 雷雨'], ['ほ乳類', 'イルカ コウモリ クジラ ライオン ネズミ カンガルー'], ['昔話の主人公', '桃太郎 浦島太郎 かぐや姫 一寸法師 金太郎'], ['県の名前', '青森 長野 香川 熊本 秋田 静岡'], ['数の単位', '百 千 万 億 兆'], ['家族', '父 母 祖父 いとこ おば 孫']].map(([a, b]) => [a, b.split(' ')]);
const EGROUPS = [['動物', '🐶 🐱 🐭 🐰 🦊 🐻 🐼 🐯 🦁 🐮 🐷 🐵'], ['くだもの', '🍎 🍊 🍋 🍌 🍉 🍇 🍓 🍑 🍒 🍍'], ['乗り物', '🚗 🚌 🚑 🚒 🚜 🚀 🚲 🚁 🚂 🛵'], ['海の生き物', '🐟 🐙 🦑 🦀 🐬 🐳 🦐 🐡'], ['楽器', '🎸 🎹 🥁 🎺 🎻 🎷'], ['スポーツの道具', '⚽ 🏀 🎾 🏈 ⚾ 🏐 🏓'], ['おかし', '🍩 🍪 🎂 🍫 🍬 🍭 🍮']].map(([a, b]) => [a, b.split(' ')]);
const EMOJI = [...EGROUPS.flatMap(g => g[1]), ...'👻 👽 🤖 🎃 ⛄ 🌵 🍄 🌻 🌙 ⭐ 🔥 🌈 ⚡ 🎈 🎁 🔑 🔨 💡 📷 ⏰ 👑 👓 🎩 👠 🧦 ☂️ 🏠 ⛺ 🗿 💣'.split(' ')];
const OPP = '右左 上下 前後 白黒 昼夜 男女 大小 高低 長短 強弱 多少 新古 明暗 内外 勝負 天地 遠近 重軽 東西 南北 朝晩 入出 始終 生死 有無 開閉 熱冷 甘辛'.split(' ').map(s => [...s]);
const LURE1 = '押すな|さわるな|ただの板|なんでもないよ|見るだけ|気にするな|おやすみ中|展示品|危険|あっち行って|お手をふれずに|からっぽ|ここは壁|ねてます|無視して|関係ないよ'.split('|');
const LURE2 = 'クリア! 次へ|正解! 次の問題へ|あと1秒で終了|とまっちゃった。押して|エラー。押してもどる|プレゼントを開ける|ヒントを見る|ごめん、やっぱり押して|時間切れ。やり直す|100点! 結果を見る|押すと時間が半分|くすぐったい?|本当は押すのが正解|いまだ! 押せ!|無料でもらう|ここだけの話、押せる|続きを読む|みんな押したよ|つぎへ|OK|とじる|やめる|時計がこわれた。直す|おめでとう!'.split('|');
const LURE3 = 'もうはなしていいよ|クリア! はなして|はなせ!|熱い! はなして|おわったよ|指、つかれたでしょ|はい、そこまで|いたいいたい|はなしたら正解|あれ、動かないね|ゆび、すべるよ|もう十分|電池がなくなる|ばくはつするぞ|正解! 指をはなして|つぎの問題だよ'.split('|');
const ASKS = 'このクイズ、おもしろいよね?|悪魔って、かっこいいよね?|まだまだ、つづけるよね?|きょうは早くねるよね?|友だちにもすすめるよね?|ひっかかって、くやしい?|自分は頭がいいと思う?|宿題は終わった?|悪魔の弟子になる?|もう一問、ほしい?|悪魔にあやまる?|おやつを分けてくれる?|この問題、好き?|手はあらった?|わたしのこと、信じてる?|次も来てくれる?|意地悪されて、うれしい?|ごめんなさい、できる?|部屋はかたづいてる?|ほめてほしい?|角、さわりたい?|くすぐってもいい?|降参する?|いっしょに歌う?'.split('|');
const YESNO = [['はい', 'いいえ'], ['うん', 'ううん'], ['もちろん', 'いやだ'], ['イエス', 'ノー'], ['そう思う', '思わない'], ['そのとおり', 'ちがう']];
const DECOY = 'つぎの問題へ|ここかも?|こっちこっち|たぶんこれ|うしろです|これが答え|正解はこちら|ここがうしろ|裏口|押すと出てくる|さがす|のぞく|めくる|ひみつのボタン|正解(本物)|まちがいなくこれ|信じて|出口|開けゴマ|どかす|スイッチ|呼び出しベル|鍵をあける|本当のボタン'.split('|');
const SAYS = 'さあ、どうかな。|よーく読んでね。|かんたんすぎた?|3秒で答えて。|ひっかけじゃないよ?|うふふ。|自信ある?|みんなここでまちがえる。|目がつかれてきた?|落ち着いて。落ち着ける?|これは親切な問題。|考えすぎかもよ。|考えなさすぎかもよ。|サービス問題だよ。たぶん。|深呼吸して。|紙に書いてもいいよ。|わたしは答えを知ってる。|ほら、早く早く。|さっきのはまぐれ?|指がふるえてるよ。|まばたき、忘れてない?|見てるよ。|これは自信作。|ずるはだめだよ。|えへへ、いい顔。|なやんでる、なやんでる。|見たまんま、かな?|ここからが本番。|ねむくなってきた?|わらってないよ。ぷぷ。'.split('|');

/* ---------- 問題の型 [名前, ヒント, はずれのセリフ, 作り方] ---------- */
const turn = m => [6, 3, 0, 7, 4, 1, 8, 5, 2].map(i => m[i]), mirror = m => [2, 1, 0, 5, 4, 3, 8, 7, 6].map(i => m[i]);
const clockText = t => { t = (t % 720 + 720) % 720; return `${Math.floor(t / 60) || 12}時${String(t % 60).padStart(2, '0')}分`; };
const clockFace = t => {
  const hand = (deg, len, w, c) => `<line x1="100" y1="100" x2="${(100 + len * Math.sin(deg * Math.PI / 180)).toFixed(1)}" y2="${(100 - len * Math.cos(deg * Math.PI / 180)).toFixed(1)}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
  return `<svg class="clock" viewBox="0 0 200 200" role="img" aria-label="鏡に映った時計"><circle cx="100" cy="100" r="92" fill="#fff" stroke="#1c1410" stroke-width="8"/>${range(12, i => `<line x1="100" y1="18" x2="100" y2="${i % 3 ? 27 : 36}" stroke="#1c1410" stroke-width="${i % 3 ? 4 : 7}" transform="rotate(${i * 30} 100 100)"/>`).join('')}${hand(t / 2, 44, 10, '#1c1410')}${hand(t % 60 * 6, 68, 6, '#e5202b')}<circle cx="100" cy="100" r="7"/></svg>`;
};
const table = (cells, cols) => `<div class="cells" style="grid-template-columns:repeat(${cols},minmax(0,1fr))">${cells.map(c => `<span>${c}</span>`).join('')}</div>`;
const lines = a => `<div class="lines">${a.map(x => `<p>${x}</p>`).join('')}</div>`;

const TYPES = [
/* ===== ことばのひっかけ ===== */
['しりとり', '最初の文字と、最後の文字の両方を見て。', 'つながらないか、「ん」で負け。', r => {
  for (;;) {
    const x = r.p(WORDS), e = x.slice(-1), next = WORDS.filter(w => w[0] === e && w !== x), good = next.filter(w => !w.endsWith('ん')), bad = next.filter(w => w.endsWith('ん'));
    if (e === 'ん' || !good.length) continue;
    const others = r.sh(WORDS.filter(w => w[0] !== e && w !== x)), a = r.p(good);
    return pick(`しりとり。<br>「${x}」の次に言っても<br>負けないのは?`, a, [...r.s(bad, 1), ...others].slice(0, 3), `「${e}」で始まって、「ん」で終わらない「${a}」。`);
  }
}],
['逆さ読み', '後ろから一文字ずつ、指でたどって。', 'とちゅうで入れかわってるよ。', r => {
  const w = r.s(WORDS.filter(w => w.length > 2 && !/[ゃゅょっ]/.test(w)), 2).join(''), a = [...w].reverse(), out = new Set();
  for (let i = 0; out.size < 3 && i < 60; i++) { const b = [...a], j = r.i(0, a.length - 2); [b[j], b[j + 1]] = [b[j + 1], b[j]]; if (b.join('') !== a.join('')) out.add(b.join('')); }
  return pick(`「${w}」を<br>逆から読むと?`, a.join(''), [...out], `後ろから読むと「${a.join('')}」。`, { long: 1 });
}],
['ならべかえ', '一文字ずつ、使えるかたしかめて。', '文字がたりないよ。', r => {
  for (;;) {
    const a = r.p(ANIMALS), more = r.s([...new Set(ANIMALS.join(''))], 3), bag = r.sh([...a, ...more]);
    const can = w => { const b = [...bag]; return [...w].every(c => { const i = b.indexOf(c); if (i < 0) return false; b.splice(i, 1); return true; }); };
    const no = ANIMALS.filter(x => !can(x)); if (no.length !== ANIMALS.length - 1) continue;
    const near = r.sh(no).sort((x, y) => [...y].filter(c => bag.includes(c)).length - [...x].filter(c => bag.includes(c)).length);
    return pick(`この文字から作れる<br>動物は?`, a, near.slice(0, 3), `ならべかえると「${a}」。`, { pic: table(bag, 6) });
  }
}],
/* ===== 推理 ===== */
['暗証番号', '1つずつ、選択肢を手がかりに当てはめて。', 'その番号だと、手がかりと合わない。', r => {
  const mk = () => r.s('0123456789'.split(''), 3).join(''), hit = (a, b) => { const h = [...a].filter((c, i) => c === b[i]).length; return [h, [...a].filter(c => b.includes(c)).length - h].join(); };
  const s = mk(), g = range(3, mk), fit = x => g.every(y => hit(y, s) === hit(y, x)); if (new Set([s, ...g]).size < 4 || g.filter(y => hit(y, s) !== '0,0').length < 2) return null;
  const w = [...new Set(range(40, () => { const b = [...s]; if (r.yes()) { const [i, j] = r.s([0, 1, 2], 2);[b[i], b[j]] = [b[j], b[i]]; } else b[r.i(0, 2)] = String(r.i(0, 9)); return b.join(''); }))].filter(x => new Set(x).size === 3 && !fit(x)).slice(0, 3); if (w.length < 3) return null;
  return pick(`3けたの暗証番号は?`, s, w, `ぜんぶの手がかりに合うのは${s}だけ。`, { pic: lines(g.map(y => { const [h, b] = hit(y, s).split(','); return `${y}: 場所も合う${h}こ、数字だけ合う${b}こ`; })) + '', tight: 1 });
}],
['犯人さがし', '「この人が犯人なら」と、一人ずつためして。', 'その人だと、話が合わない。', r => {
  const n = r.s(NAMES, 3), w = r.p(['プリンを食べた', 'つぼをわった', 'ドアをあけっぱなしにした', 'おならをした', '落書きをした', 'カギをなくした', 'ケーキをつまみ食いした', '花びんをたおした']), one = r.yes(), st = n.map((_, i) => { const m = r.i(0, 2), o = r.p([0, 1, 2].filter(x => x !== i)); return m === 0 ? [c => c === o, `犯人は${n[o]}だ`] : m === 1 ? [c => c !== i, 'わたしじゃない'] : [c => c !== o, `${n[o]}は犯人じゃない`]; });
  const ok = [0, 1, 2].filter(c => st.filter(s => s[0](c)).length === (one ? 1 : 2)); if (ok.length !== 1) return null;
  return pick(`${w}のはだれ?<br>${one ? '本当のことを言っている' : 'うそをついている'}<br>のは、1人だけ。`, n[ok[0]], n.filter((_, i) => i !== ok[0]), `${n[ok[0]]}が犯人のときだけ、${one ? '本当' : 'うそ'}が1人になる。`, { pic: lines(n.map((x, i) => `${x}「${st[i][1]}」`)) });
}],
['順番の推理', '上から順にならべて書いてみて。', 'もう一度、ならべなおして。', r => {
  const n = r.s(NAMES, 4), [m, l] = r.p([['背が高い', '背が低い'], ['足が速い', '足がおそい'], ['年上だ', '年下だ'], ['早起きだ', 'ねぼうだ'], ['声が大きい', '声が小さい'], ['力が強い', '力が弱い']]);
  const st = r.sh([0, 1, 2]).map(i => r.yes() ? `${n[i]}は${n[i + 1]}より${m}` : `${n[i + 1]}は${n[i]}より${l}`), k = r.i(0, 3);
  return pick(`${m.replace(/だ$/, 'な').replace(/(年上|早起き)な/, '$1の')}順にならべると、<br>${['1番目', '2番目', '3番目', '4番目'][k]}はだれ?`, n[k], n.filter((_, i) => i !== k), `順番は、${n.join('→')}。`, { pic: lines(st) });
}],
['うそつき悪魔', '悪魔の言葉を、ぜんぶ逆にして読んで。', 'わたしはうそしか言わないよ?', r => {
  const f = r.s(FOODS, 4), a = r.i(0, 3), mk = () => { const m = r.i(0, 2), [x, y] = r.s([0, 1, 2, 3], 2); return m === 0 ? [c => c === x || c === y, `${f[x]}か${f[y]}だよ`] : m === 1 ? [c => c === x, `${f[x]}だよ`] : [c => c !== x && c !== y, `${f[x]}でも${f[y]}でもないよ`]; };
  const st = [mk(), mk(), mk()], ok = [0, 1, 2, 3].filter(c => st.every(s => !s[0](c))); if (ok.length !== 1 || ok[0] !== a || new Set(st.map(s => s[1])).size < 3) return null;
  return pick(`悪魔の好物はどれ?<br>悪魔は、うそしか<br>言わない。`, f[a], f.filter((_, i) => i !== a), `ぜんぶうそになるのは、${f[a]}のときだけ。`, { pic: lines(st.map(s => `「${s[1]}」`)) });
}],
['鏡の時計', '左右をひっくり返すと、本当の時刻になる。', '鏡だってこと、わすれてない?', r => {
  const t = r.i(1, 143) * 5; if (t === 360) return null;
  const a = clockText(t), w = [...new Set([720 - t, ...r.sh([t + 60, t - 60, t + 30, 780 - t, 660 - t, t + 5, t - 5, t + 360])].map(clockText))].filter(x => x !== a).slice(0, 3);
  return pick('鏡に映った時計。<br>本当は何時?', a, w, `本当の時刻は${a}。`, { nf: 1, pic: clockFace(720 - t) });
}],
/* ===== 目のいじわる ===== */
['色と文字', '「色」と「文字」、どっちを聞かれてる?', '色と文字、どっちを見た?', r => {
  const k = r.i(4, 6), c = r.s(COLORS, k), m = r.i(0, 2), t = r.sh(c.map(x => x[1])), same = c.filter((x, i) => x[1] === t[i]).length;
  if (m === 2 ? same !== 1 : same !== 0) return null;
  const a = m === 2 ? c.findIndex((x, i) => x[1] === t[i]) : r.i(0, k - 1);
  return { kind: 'styled', q: [`${c[a][1]}色のボタンを押せ。`.replace('きいろ色', 'きいろ').replace('みどり色', 'みどり色'), `「${t[a]}」と書いてある<br>ボタンを押せ。`, '色と文字が合っている<br>ボタンを押せ。'][m], items: c.map((x, i) => ({ t: t[i], c: x[0] })), a, why: ['文字はうそ。色を見ればいい。', '色は関係なし。文字を読めばいい。', `合っているのは「${t[a]}」だけ。`][m] };
}],
['字の大きさ', '「値」と「字」、どっちの話?', '字の大きさと、値の大きさは別。', r => {
  const v = r.s(range(998, i => i + 2), 5), z = r.sh([16, 24, 34, 48, 104]), m = r.i(0, 3), key = m < 2 ? z : v, a = key.indexOf(m % 2 ? Math.min(...key) : Math.max(...key)), trap = m < 2 ? v : z;
  if (trap.indexOf(m % 2 ? Math.min(...trap) : Math.max(...trap)) === a) return null;
  return { kind: 'styled', sizes: 1, q: ['字がいちばん大きい<br>数を押せ。', '字がいちばん小さい<br>数を押せ。', '値がいちばん大きい<br>数を押せ。', '値がいちばん小さい<br>数を押せ。'][m], items: v.map((x, i) => ({ t: String(x), s: z[i] })), a, why: `答えは${v[a]}。` };
}],
['なかまはずれ', '1列ずつ、ゆっくり見て。', 'それは、みんなと同じ。', r => {
  const [x, y] = r.sh(r.p(PAIRS)), n = 6 * r.i(4, 6), a = r.i(0, n - 1);
  return { kind: 'grid', q: '1つだけちがう文字を<br>押せ。', n, x, y, a, why: `「${x}」の中に「${y}」が1つ。` };
}],
['ない数', '小さい順に、指でたどろう。', 'その数、ちゃんとあるよ。', r => {
  const s = r.i(1, 60), n = 6 * r.i(3, 4), v = range(n + 1, i => s + i), a = r.i(1, n - 1), shown = r.sh(v.filter((_, i) => i !== a));
  return num(r, `${s}から${s + n}まで<br>ならべたはずが、<br>1つたりない。どれ?`, v[a], r.s(shown, 3), '', `${v[a]}だけ、どこにもない。`, { pic: table(shown, 6) });
}],
['いくつある', '1列ごとに数えて、たそう。', 'おしい。数えなおして。', r => {
  const [x, y] = r.sh(r.p(PAIRS)), n = 6 * r.i(4, 5), k = r.i(6, n - 6), c = r.sh(range(n, i => i < k ? x : y));
  return num(r, `「${x}」はいくつある?`, k, [k + 1, k - 1, n - k], 'こ', `「${x}」は${k}こ、「${y}」は${n - k}こ。`, { pic: table(c, 6) });
}],
['場所と名前', 'ボタンの文字と、場所。どっちの話?', '文字にだまされた?', r => {
  const p = r.sh(range(6, i => i + 1)), m = r.i(0, 2), k = r.i(1, 6), a = m === 0 ? k - 1 : m === 1 ? 6 - k : p.indexOf(k);
  if (m < 2 && p[a] === k || m === 2 && a === k - 1) return null;
  return { kind: 'styled', slim: 1, nf: 1, q: [`6つの選択肢のうち、<br>上から${k}番目に<br>あるものを押せ。`, `6つの選択肢のうち、<br>下から${k}番目に<br>あるものを押せ。`, `「上から${k}番目」と<br>書いてあるものを押せ。`][m], items: p.map(x => ({ t: `上から${x}番目` })), a, why: m < 2 ? '場所の話。文字はうそだらけ。' : '書いてある文字の話。場所は関係ない。' };
}],
['記憶', '数字だけじゃなく、色も見ておこう。', 'そこは見てなかった?', r => {
  const d = range(5, () => r.i(1, 9)), c = r.p(COLORS.slice(0, 4)), m = r.p([0, 1, 3]), k = r.i(0, 4), base = { kind: 'memory', q: 'よく見て、おぼえろ。', show: `<p class="count ink-${c[0]}">${d.join('')}</p>`, ms: 3000 };
  if (m === 0) return { ...pick('数字は何色だった?', c[1], COLORS.slice(0, 4).filter(x => x !== c).map(x => x[1]), `${c[1]}色の${d.join('')}だった。`.replace('きいろ色', 'きいろ')), ...base, q2: '数字は何色だった?' };
  if (m === 1) return { ...num(r, '', d[k], d, '', `${d.join('')}の、左から${k + 1}番目は${d[k]}。`), ...base, q2: `左から${k + 1}番目の<br>数字は?` };
  const rev = [...d].reverse().join(''), w = [...new Set([d.join(''), ...range(20, () => { const b = [...rev], i = r.i(0, 3);[b[i], b[i + 1]] = [b[i + 1], b[i]]; return b.join(''); })])].filter(x => x !== rev).slice(0, 3); if (w.length < 2) return null;
  return { ...pick('', rev, w, `${d.join('')}を逆から読むと${rev}。`), ...base, q2: '逆から読むと?' };
}],
/* ===== 指のいじわる ===== */
['順番に押す', '「−」と「.」と「/」を見のがすな。', '順番がちがう。', r => {
  const up = r.yes(), set = new Map(), n = 6;
  while (set.size < n) { const m = r.i(0, 3), x = r.i(1, 40); const [v, t] = m === 0 ? [x, x] : m === 1 ? [-x, '−' + x] : m === 2 ? [x + .5, x + '.5'] : [1 / (x % 8 + 2), '1/' + (x % 8 + 2)]; set.set(v, String(t)); }
  const e = r.sh([...set]), seq = range(n).sort((a, b) => up ? e[a][0] - e[b][0] : e[b][0] - e[a][0]);
  return { kind: 'order', q: `${up ? '小さい' : '大きい'}順に、<br>ぜんぶ押せ。`, items: e.map(x => x[1]), seq, why: `正しい順番は、${seq.map(i => e[i][1]).join('、')}。` };
}],
['うそつきカウンター', '表示を信じるな。自分で数えろ。', '', r => {
  const n = r.i(6, 18), shown = [0]; while (shown.length < 60) shown.push(Math.max(0, shown.at(-1) + r.p([1, 1, 1, 0, 2, -1]))); if (shown[n] === n) return null;
  return { kind: 'press', q: `「押す」を<br>ちょうど${n}回押して、<br>「決定」。`, n, shown, why: `${n}回目の表示は${shown[n]}。うそだらけ。` };
}],
['がまん', 'なにが出てきても、さわらない。', '押すなって言ったのに。', r => {
  const s = r.i(4, 8);
  return { kind: 'wait', q: `${s}秒間、<br>なにも押すな。`, s, a: r.p(LURE1), b: r.p(LURE2), c: r.p(LURE2), at: r.i(12, 18) / 10, why: 'よくがまんした。ふつうの人は押す。' };
}],
['長押し', '自分で決めるまで、指をはなすな。', 'はなしちゃった。言われたから?', r => {
  const s = r.i(4, 12) / 2, [b, c] = r.s(LURE3, 2);
  return { kind: 'hold', q: `ボタンを${s}秒間、<br>押しつづけろ。`, s, b, c, at: r.i(5, 8) / 10, why: '悪魔の言うことを聞かなかったね。それが正解。' };
}],
['にげるボタン', 'しつこく追いかけると、いつかつかれる。', 'ふーん。じゃあ、もう一回。', r => {
  const n = r.i(3, 8), y = r.p(YESNO), spots = [[6, 36]]; while (spots.length <= n) { const p = [r.i(2, 60), r.i(0, 74)], l = spots.at(-1); if (p[0] > 15 && p[1] > 8 && p[1] < 64) continue; /* 「いいえ」と重ならない場所だけ */ if (Math.abs(p[0] - l[0]) + Math.abs(p[1] - l[1]) > 45) spots.push(p); }
  return { kind: 'dodge', q: r.p(ASKS).replace('、', '、<br>'), n, yes: y[0], no2: y[1], spots: spots.slice(1), why: `そんなに「${y[0]}」が押したかったんだ。うれしい。` };
}],
['うしろ', '白い紙ごと、指で動かして。', 'そこは「うしろ」じゃない。', r => ({
  kind: 'back', q: r.p(['正解のボタンは、<br>この問題のうしろに<br>ある。', 'この紙の下に、<br>正解をかくした。', '正解はどこ?<br>この紙のうらだよ。', 'わたしの足もとに、<br>正解がある。']),
  label: r.p(['正解', 'みつかった', 'ばれた', 'あたり', 'まぶしい']), items: r.s(DECOY, 3), why: '問題をどかせば出てくる。' })],
['体内時計', '「いーち、にーい」と声に出すと合いやすい。', '', r => {
  const t = r.i(30, 90) / 10, h = r.i(8, 20) / 10;
  return { kind: 'stop', q: `スタートから<br>${t.toFixed(1)}秒で止めろ。`, t, h, tol: r.p([.6, .7, .8]), why: '' };
}],
/* ===== 手を動かすパズル ===== */
['ぜんぶ赤に', '', '', r => {
  const [w, h] = r.p([[3, 3], [4, 3], [4, 4], [4, 4]]), n = w * h, ps = r.s(range(n), r.i(2, 4)).sort((a, b) => a - b), on = Array(n).fill(1);
  ps.forEach(i => near(i, w, h).forEach(j => { on[j] ^= 1; })); if (on.every(Boolean)) return null;
  return { kind: 'lights', q: '押すと、となりも<br>ひっくり返る。<br>ぜんぶ赤にしろ。', w, h, on, hint: `1つ教える。上から${Math.floor(ps[0] / w) + 1}段目の、左から${ps[0] % w + 1}番目を押して。`, ps, why: `じつは${ps.length}回でできる。` };
}],
['ひっくり返し', '大きい数を左はしへ運んで、それから奥へ返す。', '', r => {
  const v = r.s(range(60, i => i + 1), r.i(4, 5)); if (v.every((x, i) => !i || v[i - 1] < x)) return null;
  return { kind: 'flip', q: '押した数から左が<br>ひっくり返る。<br>左から小さい順にしろ。', v, why: '大きい数から順に、奥へ送ればいい。' };
}],
['ぴったりの合計', '', '', r => {
  const v = r.s(range(19, i => i + 1), 6), k = r.i(2, 3), T = sum(v.slice(0, k));
  return { kind: 'total', q: `いくつか選んで、<br>合計をぴったり<br>${T}にしろ。`, v: r.sh(v), T, sol: v.slice(0, k), hint: `${v[0]}は使うよ。`, why: `たとえば、${v.slice(0, k).join('+')}=${T}。` };
}],
/* ===== 目と記憶(2) ===== */
['まっくら', '指でなぞると、あたりが明るくなる。', 'それじゃない。', r => {
  const w = r.s(WORDS.filter(x => x.length < 4), 9), a = r.i(0, 8);
  return { kind: 'dark', q: `まっくらやみの中から<br>「${w[a]}」を<br>さがして押せ。`, items: w.map((t, i) => ({ t, x: i % 3 * 33 + r.i(2, 8), y: Math.floor(i / 3) * 33 + r.i(3, 14) })), a, why: '見えてから押す。それが暗やみのルール。' };
}],
['うごく言葉', '1つにしぼって、目で追いかけて。', 'よく見て。文字の順番がちがう。', r => {
  const w = r.p(WORDS.filter(x => x.length === 3 && new Set(x).size === 3)), v = [w, ...r.s([[0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]], 4).map(o => o.map(i => w[i]).join(''))], items = r.sh(v);
  return { kind: 'float', q: `うごきまわる<br>「${w}」をつかまえろ。`, items, a: items.indexOf(w), move: items.map((_, i) => [r.i(0, 60), i * 19, r.p([-1, 1]) * r.i(5, 11) / 10, r.p([-1, 1]) * r.i(4, 9) / 10]), why: 'ほかのは、文字の順番がちがう。' };
}],
['いっしゅん', '心の中で、名前を言いながら見て。', 'まばたきしてた?', r => {
  const e = r.s(EMOJI, 6), show = e.slice(0, 5), m = r.i(0, 2), k = r.i(0, 4);
  if (m === 0) return { ...pick('一瞬ずつ出る。<br>見のがすな。', e[5], r.s(show, 3), `出なかったのは${e[5]}。`), kind: 'flash', show, q2: '出てこなかったのは?' };
  const a = m === 1 ? k : 4 - k;
  return { ...pick('一瞬ずつ出る。<br>見のがすな。', show[a], r.s(show.filter((_, i) => i !== a), 3), `順番は、${show.join(' ')}。`), kind: 'flash', show, q2: `${m === 1 ? '最初' : '最後'}から数えて<br>${k + 1}番目は?` };
}],
['消えたのは', 'お話にして、おぼえてみて。', 'それ、まだいるよ。', r => {
  const e = r.s(EMOJI, 7), left = r.sh(e.slice(1));
  return { ...pick('この7つを<br>おぼえろ。', e[0], r.s(left, 3), `いなくなったのは${e[0]}。`), kind: 'memory', show: table(r.sh(e), 7), ms: 3500, q2: '1つ消えた。<br>どれが消えた?', pic2: table(left, 6) };
}],
['話を聞いてた?', 'だれが、なにを、何色で。', 'ちゃんと読んだ?', r => {
  const n = r.s(NAMES, 3), it = r.s(['帽子', 'くつ', 'かばん', 'マフラー', 'かさ', '手ぶくろ', 'めがね', '自転車', '風船'], 3), c = r.s(['赤', '青', '白', '黒', '緑', '黄色', '茶色', '紫'], 4), k = r.i(0, 2), o = (k + r.i(1, 2)) % 3, m = r.i(0, 2);
  const base = { kind: 'memory', show: lines(n.map((x, i) => `${x}は、${c[i]}の${it[i]}。`)), ms: 5000 };
  if (m === 0) return { ...pick('読んで、おぼえろ。', `${it[o]}は持ってない`, [c[k], c[o], c[3]], `${n[k]}が持っていたのは${it[k]}。${it[o]}は${n[o]}のもの。`), ...base, q2: `${n[k]}の${it[o]}は<br>何色?` };
  if (m === 1) return { ...pick('読んで、おぼえろ。', n[k], [...n.filter((_, i) => i !== k), 'だれでもない'], `${c[k]}の${it[k]}は${n[k]}のもの。`), ...base, q2: `${it[k]}を持って<br>いたのは?` };
  return { ...pick('読んで、おぼえろ。', c[k], c.filter((_, i) => i !== k), `${n[k]}の${it[k]}は${c[k]}。`), ...base, q2: `${it[k]}は<br>何色だった?` };
}],
['まねっこ', '「逆」と言われてないか、たしかめて。', '順番がちがう。', r => {
  const back = r.yes(), seq = range(r.i(5, 6), () => r.i(0, 3)); if (new Set(seq).size < 3) return null;
  return { kind: 'simon', q: back ? '光った順の、<br>「逆」の順に押せ。' : '光った順に押せ。', seq, input: back ? [...seq].reverse() : seq, why: back ? '最後から逆にたどれば正解。' : 'よく見てたね。' };
}],
['まちがいさがし', '1行ずつ、上と下をくらべて。', 'そこは、上と同じ。', r => {
  const e = r.s(EMOJI, 5), up = range(20, () => r.p(e)), a = r.i(0, 19), cells = [...up]; cells[a] = r.p(e.filter(x => x !== up[a]));
  return { kind: 'cells', q: '上と下で、1か所ちがう。<br>下のそこを押せ。', pic: table(up, 5), cells, cols: 5, a, why: `${up[a]}が${cells[a]}になっていた。` };
}],
['色のちがい', '少し離れて、全体を見て。', 'それは、みんなと同じ色。', r => {
  const h = r.i(0, 35) * 10, l = r.i(45, 62), d = r.p([-8, -7, 7, 8]), n = r.p([16, 25]), a = r.i(0, n - 1);
  return { kind: 'cells', q: '1まいだけ、<br>色がちがう。<br>それを押せ。', cells: Array(n).fill(''), bg: range(n, i => `hsl(${h} 70% ${i === a ? l + d : l}%)`), cols: Math.sqrt(n), a, why: `上から${Math.floor(a / Math.sqrt(n)) + 1}段目が、少しだけ${d > 0 ? '明るい' : '暗い'}。` };
}],
['目のさっかく', '指をあてて、はかってみて。', '目にだまされたね。', r => {
  const L = r.i(120, 170), d = r.p([0, 0, 14, 18, 22]), top = r.yes(), f = r.i(14, 24), xa = r.i(105, 135), xb = r.i(105, 135), A = top ? L + d : L, B = top ? L : L + d, out = r.yes();
  const arrow = (x, y, w, s) => { const l = x - w / 2, e = x + w / 2; return `<path d="M${l} ${y}H${e}M${l + s * f} ${y - f}L${l} ${y}L${l + s * f} ${y + f}M${e - s * f} ${y - f}L${e} ${y}L${e - s * f} ${y + f}" fill="none" stroke="#1c1410" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`; };
  return pick('まっすぐな横線。<br>長いのは、どっち?', d ? (top ? '上' : '下') : '同じ', ['上', '下', '同じ'].filter(x => x !== (d ? (top ? '上' : '下') : '同じ')), d ? 'さっかくの図に見えるけど、本当に長さがちがう。' : 'はしの羽のせいで、ちがって見えるだけ。', { nf: 1, pic: `<svg viewBox="0 0 240 130" role="img" aria-label="羽のついた2本の横線">${arrow(xa, 34, A, out ? 1 : -1)}${arrow(xb, 96, B, out ? -1 : 1)}</svg>` });
}],
['重なった漢字', '1つ見つけたら、その線を引いて考えて。', 'その線、どこにもないよ。', r => {
  const [a, b, c, d] = r.s([...'山川口田木火水土日月目耳手足力刀犬虫貝車門雨石竹米糸羊馬鳥魚牛玉王金心弓矢糸舟皿'].filter((x, i, a) => a.indexOf(x) === i), 4);
  return pick('漢字が2つ、<br>重なっている。<br>どれとどれ?', `${a}と${b}`, [`${a}と${c}`, `${d}と${b}`, `${c}と${d}`], `「${a}」と「${b}」。`, { pic: `<div class="overlap" role="img" aria-label="重なった2つの漢字"><span>${a}</span><span>${b}</span></div>` });
}],
['すきま', '見えている線の、向きに注目。', 'すきまから、ちがう線が見えてるよ。', r => {
  const g = r.s([...r.p(['犬太大木本米', '日目白田由甲', '鳥島烏馬魚', '雪雲雷電霜', '海池湖波河', '鉄銀銅針鈴', '花草茶菜葉', '読話語説記', '間問聞開閉', '遠近道通週', '春青表麦', '国困図因団', '右石左若君', '休体作住何', '時明晴暗昨'])], 4), s = r.i(0, 5) * 30, w = r.i(7, 11), k = r.i(4, 7), o = r.i(0, 9);
  return pick('すきまから見える<br>漢字はどれ?', g[0], g.slice(1), `かくれていたのは「${g[0]}」。`, { pic: `<div class="slit" role="img" aria-label="すきまから見える漢字"><span>${g[0]}</span><i style="background:repeating-linear-gradient(${s}deg,#e5202b 0 ${o}px,transparent ${o}px ${o + k}px,#e5202b ${o + k}px ${w + k}px)"></i></div>` });
}],
['いちばん多い', 'ぜんぶ数えなくても、少ないものは消せる。', 'おしい。よく数えて。', r => {
  const e = r.s(EMOJI, 4), hi = r.yes(), v = hi ? [9, 7, 5, 3] : [2, 4, 6, 12], bag = r.sh(e.flatMap((x, i) => Array(v[i]).fill(x)));
  return pick(`いちばん${hi ? '多い' : '少ない'}のは?`, e[0], e.slice(1), `${e.map((x, i) => x + v[i]).join('、')}。`, { pic: table(bag, 6) });
}],
['めくる', 'はしより、まんなかをめくろう。', 'ざんねん。別のものだった。', r => {
  const e = r.s(EMOJI, 4);
  return { ...pick('4まいだけめくって、<br>かくれた絵を当てろ。', e[0], e.slice(1), `正体は${e[0]}。`), kind: 'peek' };
}],
/* ===== ことば(2) ===== */
['ちがうなかま', '4つのうち3つに、共通点がある。', 'それは、ほかの2つのなかま。', r => {
  const [[a, x], [, y]] = r.s(GROUPS, 2), o = r.p(y), v = r.s(x, 3);
  return pick('なかまはずれは?', o, v, `ほかの3つは${a}。`);
}],
['五十音', '「あかさたな」の順に考えて。', '頭の中で、五十音を言ってみて。', r => {
  const f = x => x.normalize('NFD').replace(/[\u3099\u309a]/g, ''), w = r.s(WORDS.filter(x => !/[ぁぃぅぇぉゃゅょっ]/.test(x)), 4), last = r.yes(); if (new Set(w.map(f)).size < 4) return null;
  const s = [...w].sort((a, b) => f(a) < f(b) ? -1 : 1), a = last ? s[3] : s[0]; if (f(s[last ? 2 : 1])[0] !== f(a)[0] && r.yes(.6)) return null;
  return pick(`五十音順にならべると<br>いちばん${last ? '最後' : '最初'}は?`, a, s.filter(x => x !== a), `${s.join('→')}の順。`);
}],
['言葉さがし', '最初の文字を見つけたら、右と下を見て。', 'そこからは、つながらない。', r => {
  const w = r.p(WORDS.filter(x => x.length === 3 && new Set(x).size === 3)), down = r.yes(), x = r.i(0, down ? 5 : 3), y = r.i(0, down ? 2 : 4), a = y * 6 + x, step = down ? 6 : 1, c = range(30, () => r.p([...w, ...w, r.p(WORDS)[0]]));
  [...w].forEach((t, i) => { c[a + i * step] = t; });
  const hits = range(30).flatMap(i => [i % 6 < 4 && c[i] + c[i + 1] + c[i + 2] === w, i < 18 && c[i] + c[i + 6] + c[i + 12] === w].filter(Boolean)).length; if (hits !== 1) return null;
  return { kind: 'cells', q: `「${w}」が1つある。<br>「${w[0]}」のマスを押せ。<br>(右か下に読む)`, cells: c, cols: 6, a, nf: 1, why: `上から${y + 1}段目、左から${x + 1}番目。` };
}],
['そっくりな文字', '1文字ずつ、声に出してくらべて。', '1か所だけ、ちがうよ。', r => {
  const w = r.s(WORDS.filter(x => x.length === 3), 2).join(''), set = new Set();
  for (let i = 0; i < 80 && set.size < 11; i++) { const b = [...w], j = r.i(0, 4);[b[j], b[j + 1]] = [b[j + 1], b[j]]; if (r.yes()) { const k = r.i(0, 5); b[k] = r.p([...w]); } if (b.join('') !== w) set.add(b.join('')); }
  if (set.size < 11) return null; const a = r.i(0, 11), c = [...set]; c.splice(a, 0, w);
  return { kind: 'cells', q: `「${w}」と<br>まったく同じものを<br>押せ。`, cells: c, cols: 2, a, why: 'ほかは、どこかの文字がちがう。' };
}],
['反対と反対', '1つずつ、かたづけよう。', 'どちらかが逆だよ。', r => {
  const [p, q] = r.s(OPP, 2), x = r.i(0, 1), y = r.i(0, 1), m = r.i(1, 3), n = r.i(1, 3), rep = k => Array(k).fill('反対').join('の');
  const a = p[(x + m) % 2], b = q[(y + n) % 2], a2 = p[(x + m + 1) % 2], b2 = q[(y + n + 1) % 2];
  return pick(`「${p[x]}」の${rep(m)}と、<br>「${q[y]}」の${rep(n)}は?`, `${a}と${b}`, [`${a2}と${b}`, `${a}と${b2}`, `${a2}と${b2}`], `「${a}」と「${b}」。反対の反対は、もとどおり。`);
}],
['どっち向き', '立って、本当に回ってみて。', '自分も回ってる?', r => {
  const d = ['北', '東', '南', '西'], s = r.i(0, 3), t = range(r.i(3, 6), () => r.p([['右', 1], ['左', 3], ['後ろ', 2]])), a = (s + sum(t.map(x => x[1]))) % 4;
  return pick(`${d[s]}を向いて立つ。<br>下の順に向きを変えた。<br>いま、どっち向き?`, d[a], d.filter((_, i) => i !== a), `${[s, ...t].reduce((o, x, i) => i ? [...o, (o[i - 1] + x[1]) % 4] : [x], []).map(i => d[i]).join('→')}。`, { nf: 1, pic: lines([t.map(x => x[0]).join(' → ')]) });
}],
['旗あげ', '「あげない」は、そのままってこと。', '「ない」を見のがした?', r => {
  const c = r.s(['赤', '白', '青', '黄色'], 2), up = [0, 0], t = [];
  for (let i = r.i(4, 6); i--;) { const k = r.i(0, 1), m = r.i(0, 3); if (m === 0) up[k] = 1; if (m === 1) up[k] = 0; t.push(`${c[k]}${['あげて', 'さげて', 'あげない', 'さげない'][m]}`); }
  if (!t.some(x => x.endsWith('ない')) || new Set(t).size < 4) return null;
  const o = [`${c[0]}だけ`, `${c[1]}だけ`, '両方', 'どっちもなし'], a = up[0] ? up[1] ? 2 : 0 : up[1] ? 1 : 3;
  return pick('最初は両方さげている。<br>いま、あがっている<br>旗は?', o[a], o.filter((_, i) => i !== a), `あがっているのは「${o[a]}」。「〜ない」は動かさない。`, { pic: lines([t.slice(0, 3).join('、'), t.slice(3).join('、')]) });
}],
/* ===== 世の中のいじわる ===== */
['いじわるな設定', 'チェックしたときの意味を、1行ずつ考えて。', '来ちゃったよ。いらないのが。', r => {
  const x = r.s(['悪魔だより', '広告', 'うらない', '宿題', 'のろいの手紙', 'セール情報', 'ニュース', 'ポエム', '自慢話', 'なぞの写真', 'クーポン', '天気予報'], 3), a = r.i(0, 2);
  const T = [['を受け取る', 1], ['をことわらない', 1], ['の停止をやめる', 1], ['を受け取らない', 0], ['をことわる', 0], ['を止める', 0], ['の受け取りをやめる', 0]];
  const rows = x.map((t, i) => { const [s, p] = r.p(T); return { t: t + s, on: r.i(0, 1), want: +(p === +(i === a)) }; }); if (rows.every(o => o.on === o.want)) return null;
  return { kind: 'form', q: `「${x[a]}」だけが<br>届くようにして、<br>「決定」。`, rows, why: `チェックするのは${rows.filter(o => o.want).map(o => `「${o.t}」`).join('と') || '、なし。ぜんぶ外す'}。` };
}],
['消えない広告', '「〜ない」が入っていたら、2回読んで。', 'あーあ、広告が増えた。', r => {
  const good = ['広告を閉じる', 'もう見ない', '画面から消す', 'この広告を消す', '見るのをやめる'], bad = ['閉じない', '閉じるのをやめる', 'もっと見る', 'もう一度見る', '消すのをやめる', 'くわしく見る', 'まだ閉じない', '広告を増やす', '見ないのをやめる', '消さない'];
  const p = ['悪魔も', '99%の人が', 'いまだけ', 'なぜか', '1秒で', 'まだ間に合う'], s = ['泣いた枕', '笑うスリッパ', '歌うなべ', '空とぶ布団', 'しゃべるみかん', 'おどる消しゴム', 'ねむくなる水', 'においつき時計'];
  return { kind: 'ads', q: '広告を3つとも<br>閉じろ。', items: range(3, () => { const a = r.p(good), b = r.sh([a, ...r.s(bad, 3)]); return { t: r.p(p) + r.p(s), b, a: b.indexOf(a) }; }), why: '本当に閉じるボタンは、1つずつしかなかった。' };
}],
/* ===== 反射神経 ===== */
['もぐらたたき', 'にている文字にまざっている。あわてないで。', 'それ、ちがうやつ!', r => {
  const [g, b] = r.sh(r.p([['悪魔', '悪魚'], ['押せ', '押すな'], ['正解', '不正解'], ['もぐら', 'まくら'], ['たたけ', 'たけのこ'], ['ネコ', 'ネゴ'], ['右', '石'], ['犬', '太'], ['土', '士'], ['ぶた', 'ふた'], ['ばか', 'かば'], ['いま', 'まい'], ['😈', '👿'], ['🐻', '🐶'], ['🍎', '🍅'], ['🐭', '🐹']]));
  let last = -1; const seq = range(16, () => { let c; do c = r.i(0, 8); while (c === last); last = c; return [c, r.i(0, 1)]; }), n = r.i(4, 6); if (sum(seq.map(x => x[1])) < n) return null;
  return { kind: 'mole', q: `「${g}」だけを<br>${n}回たたけ。`, n, good: g, bad: b, seq, why: `「${b}」は、おとり。` };
}],
['信号', '文字は無視。色だけ見て。', '青じゃないのに押した。', r => {
  const L = ['青だよ!', 'いま!', '押して!', 'まだ', '待って', 'ちがう', '赤だよ', 'ほら!'], n = r.i(3, 7), seq = range(n, () => [r.p(['red', 'yellow', 'green', 'black', 'white']), r.p(L), r.i(5, 12) * 100]);
  return { kind: 'signal', q: 'ボタンが青くなった<br>ときだけ、押せ。<br>(緑は、青じゃない)', seq: [...seq, ['blue', r.p(L), 1300]], why: '言葉にまどわされなかったね。' };
}],
['矢印', '赤は反対。青はそのまま。', '赤と青で、逆になるよ。', r => {
  const seq = range(8, () => [r.i(0, 3), r.i(0, 1)]); if (new Set(seq.map(x => x[1])).size < 2) return null;
  return { kind: 'arrows', q: '青い矢印は、そのまま。<br>赤い矢印は、反対を<br>押せ。8回つづけて。', seq, why: '指が混乱しなかったね。' };
}],
['じゃんけん', '出された手より、命令を先に読んで。', '命令とちがう。', r => {
  const seq = range(6, () => [r.i(0, 2), r.i(0, 2)]); if (new Set(seq.map(x => x[1])).size < 3) return null;
  return { kind: 'janken', q: '命令どおりの手を<br>出せ。6回つづけて。', seq, why: 'わざと負けるのは、むずかしい。' };
}],
['連打', '指を2本使ってもいいよ。', 'おそーい。', r => {
  const s = r.i(6, 14) / 2, n = Math.round(s * r.i(30, 45) / 10);
  return { kind: 'mash', q: `${s}秒のあいだに<br>${n}回押せ。`, s, n, a: r.p(LURE1), b: r.p(LURE3).replace('はなし', '休ん').replace('はなせ', '休め'), why: '指、だいじょうぶ?' };
}],
/* ===== 考えるパズル ===== */
['カップ当て', '目をはなすな。まばたきもだめ。', 'そこには入ってない。', r => {
  const s = r.i(0, 2), sw = range(r.i(5, 8), () => r.p([[0, 1], [1, 2], [0, 2]])); let p = s; sw.forEach(([a, b]) => { p = p === a ? b : p === b ? a : p; });
  return { kind: 'cups', q: '玉が入ったカップを<br>目で追え。', s, sw, a: p, item: r.p(['🔴', '🍓', '💎', '🐸', '🍬', '👁️']), why: '目がいいね。' };
}],
['うそつき矢印', '1回ずつ押して、本当の向きをたしかめて。', '', r => {
  const w = 5, h = 5, open = Array(25).fill(0), D = [[0, -1], [1, 0], [0, 1], [-1, 0]], seen = new Set([0]), st = [0], from = {};
  while (st.length) { const c = st.at(-1), x = c % w, y = Math.floor(c / w), o = [0, 1, 2, 3].filter(d => { const X = x + D[d][0], Y = y + D[d][1]; return X >= 0 && X < w && Y >= 0 && Y < h && !seen.has(Y * w + X); }); if (!o.length) { st.pop(); continue; } const d = r.p(o), n = c + D[d][0] + D[d][1] * w; open[c] |= 1 << d; open[n] |= 1 << (d + 2) % 4; seen.add(n); from[n] = [c, d]; st.push(n); }
  const map = r.p([[2, 3, 0, 1], [1, 2, 3, 0], [3, 0, 1, 2], [0, 3, 2, 1], [2, 1, 0, 3], [1, 0, 3, 2]]), sol = []; for (let c = 24; c; c = from[c][0]) sol.unshift(map.indexOf(from[c][1]));
  return { kind: 'maze', q: '悪魔を🚪まで<br>つれていけ。ただし<br>矢印は、うそつき。', w, h, open, map, sol, why: '矢印のうそを見やぶった。' };
}],
['文字パズル', '上の段から、順にそろえよう。', '', r => {
  const word = r.p(['かたつむり', 'ゆきだるま', 'あさごはん', 'だいどころ', 'なつやすみ', 'ふゆやすみ', 'おとしだま', 'さくらもち', 'かしわもち', 'ところてん', 'たからもの', 'みずたまり', 'やまのぼり']), b = [0, 1, 2, 3, 4, 5], sol = []; let e = 5, last = -1;
  for (let i = r.i(6, 14); i--;) { const n = near(e, 3, 2).slice(1).filter(x => x !== last), t = r.p(n); sol.unshift(e);[b[e], b[t]] = [b[t], b[e]]; last = e; e = t; } if (b.every((x, i) => x === i)) return null;
  return { kind: 'slide', q: `すべらせて<br>「${word}」に<br>ならべろ。`, word, start: b, sol, why: `${sol.length}回以内でできる。` };
}],
['神経すいじゃく', '最初に見えるあいだに、2組はおぼえて。', 'まちがえすぎ。もう一度。', r => {
  const p = r.yes() ? r.s(EMOJI, 4) : r.s(['犬', '太', '大', '木', '本', '未', '末', '土', '士', '日', '目', '白', '自', '鳥', '烏', '島'], 4);
  return { kind: 'pairs', q: '同じ絵をそろえろ。<br>まちがいは4回まで。', cards: r.sh([...p, ...p]), why: 'おぼえてたね。' };
}],
['一筆書き', 'すみっこを、後まわしにしない。', '', r => {
  const w = 4, h = 4, sol = [r.i(0, 15)]; for (;;) { const o = near(sol.at(-1), w, h).slice(1).filter(x => !sol.includes(x)); if (!o.length) break; sol.push(r.p(o)); } if (sol.length < 11) return null;
  return { kind: 'path', q: '😈から始めて、<br>ぜんぶのマスを<br>1回ずつ通れ。', w, h, s: sol[0], block: range(16).filter(i => !sol.includes(i)), sol, why: '行き止まりを後まわしにするのがコツ。' };
}],
['ひねくれつまみ', '少し動かして、どう変わるか見て。', '数字がちがう。', r => {
  const t = r.i(5, 95), m = r.i(0, 1), o = r.i(15, 85);
  return { kind: 'slider', q: `つまみを動かして<br>${t}に合わせ、<br>「決定」。`, t, m, o, why: m ? 'つまみの目もりが、ずれていた。' : 'つまみが、逆向きだった。' };
}],
['にげるキーボード', '押す前に、毎回さがしなおして。', '文字がちがう。', r => {
  const w = r.s(WORDS.filter(x => x.length <= 3 && !/[ゃゅょっ]/.test(x)), 2).join(''), k = new Set(w); while (k.size < 12) k.add(r.p([...'あいうえおかきくけこさしすせそたちつてとなにぬねのはまみむめもやゆよらりるれろわ']));
  return { kind: 'type', q: `「${w}」と<br>入力しろ。`, w, keys: r.sh([...k]), why: 'キーがにげても、打てた。' };
}],
['あみだくじ', '横線があったら、かならず曲がる。', '曲がり角を1つ、見のがした。', r => {
  const n = 4, rows = 8, rungs = range(rows, () => r.p([[0], [1], [2], [0, 2], []])), s = r.i(0, 3); let c = s; rungs.forEach(x => { if (x.includes(c)) c++; else if (x.includes(c - 1)) c--; }); if (sum(rungs.map(x => x.length)) < 7) return null;
  const X = i => 30 + i * 60, Y = i => 38 + i * 15, svg = `<svg viewBox="0 0 240 186" role="img" aria-label="あみだくじ"><g stroke="#1c1410" stroke-width="5" stroke-linecap="round">${range(n, i => `<path d="M${X(i)} 26V160"/>`).join('')}${rungs.map((x, y) => x.map(i => `<path d="M${X(i)} ${Y(y)}H${X(i + 1)}"/>`).join('')).join('')}</g><g font-size="20" font-weight="800" text-anchor="middle">${range(n, i => `<text x="${X(i)}" y="182">${'①②③④'[i]}</text>`).join('')}</g><text x="${X(s)}" y="20" font-size="20" text-anchor="middle">😈</text></svg>`;
  return pick('😈から下へ進むと、<br>どこに着く?', '①②③④'[c], [...'①②③④'].filter((_, i) => i !== c), `着くのは${'①②③④'[c]}。`, { nf: 1, pic: svg });
}],
['矢印の道', '指でたどれば、まちがえない。', '1歩ずつ、数えて。', r => {
  const c = range(25, () => r.i(0, 3)), s = r.i(0, 24), k = r.i(4, 7), D = [-5, 1, 5, -1], seen = [s]; let p = s;
  for (let i = 0; i < k; i++) { const d = c[p]; if ((d === 0 && p < 5) || (d === 2 && p > 19) || (d === 1 && p % 5 === 4) || (d === 3 && p % 5 === 0)) return null; p += D[d]; if (seen.includes(p)) return null; seen.push(p); }
  return { kind: 'cells', q: `赤いマスから、<br>矢印どおりに${k}歩。<br>着いたマスを押せ。`, cells: c.map(d => '↑→↓←'[d]), cols: 5, a: p, s, nf: 1, why: `上から${Math.floor(p / 5) + 1}段目、左から${p % 5 + 1}番目。` };
}],
['回した形', '頭の中で、見本をくるっと回して。', 'それは裏返しか、別の形。', r => {
  const b = range(9, () => r.i(0, 1)), key = m => m.join(''), rot = m => [m, turn(m), turn(turn(m)), turn(turn(turn(m)))], n = sum(b); if (n < 4 || n > 6 || new Set(rot(b).map(key)).size < 4) return null;
  const same = rot(b).map(key), a = r.p(rot(b).slice(1)), w = []; for (let i = 0; i < 60 && w.length < 3; i++) { let m = r.p(rot(i % 2 ? b : mirror(b))); if (i % 2) { m = [...m]; const x = r.p(range(9).filter(j => m[j])), y = r.p(range(9).filter(j => !m[j])); m[x] = 0; m[y] = 1; } if (!same.includes(key(m)) && !w.map(key).includes(key(m))) w.push(m); } if (w.length < 3) return null;
  const draw = m => `<i class="mini">${m.map(x => `<b${x ? ' class="on"' : ''}></b>`).join('')}</i>`;
  return pick('回すと見本と同じに<br>なるのは?<br>(裏返しはだめ)', draw(a), w.map(draw), 'ほかは、裏返しか別の形だった。', { nf: 1, two: 1, pic: draw(b) });
}],
['書いてある場所', '「書いてある」と「ある」はちがう。', '文字と場所、どっちの話?', r => {
  const P = ['左上', '上', '右上', '左', 'まんなか', '右', '左下', '下', '右下'], c = r.sh(P), k = r.i(0, 8), at = r.yes(); if (c[k] === P[k]) return null;
  return { kind: 'cells', q: at ? `${P[k]}に「ある」<br>マスを押せ。` : `「${P[k]}」と<br>「書いてある」マスを<br>押せ。`, cells: c, cols: 3, a: at ? k : c.indexOf(P[k]), nf: 1, why: at ? '場所の話だから、文字は無視。' : '文字の話だから、場所は無視。' };
}],
['ぜんぶ集めろ', '1つ残らず。でも、よけいなものは押さない。', 'それ、ちがうなかま。', r => {
  const g = r.s(EGROUPS, 3), k = r.i(3, 5), v = r.sh([...r.s(g[0][1], k).map(t => [t, 1]), ...r.s([...g[1][1], ...g[2][1]], 12 - k).map(t => [t, 0])]);
  return { kind: 'all', q: `${g[0][0]}だけを、<br>ぜんぶ押せ。`, items: v.map(x => x[0]), hits: v.map((x, i) => x[1] ? i : -1).filter(i => i >= 0), why: `${g[0][0]}は${k}つだった。` };
}],
['爆弾の線', '手がかりに合わない線を、1本ずつ消そう。', 'ドカーン!', r => {
  const c = r.s(['赤', '青', '緑', '黄', '黒', '白'], 5), mk = () => { const x = r.i(0, 4), n = c[x]; return r.p([[i => i !== x, `${n}ではない`], [i => Math.abs(i - x) === 1, `${n}のとなり`], [i => i > x, `${n}より右`], [i => i < x, `${n}より左`], [i => Math.abs(i - x) !== 1, `${n}のとなりではない`], [i => i > 0 && i < 4, 'はしではない'], [i => i !== 2, 'まんなかではない']]); };
  const st = range(3, mk), ok = f => range(5).filter(i => f.every(s => s[0](i))), a = ok(st); if (a.length !== 1 || new Set(st.map(s => s[1])).size < 3 || st.some((_, i) => ok(st.filter((_, j) => j !== i)).length === 1)) return null;
  return { kind: 'wires', q: '爆弾だ!<br>正しい線を1本だけ<br>切れ。', c, a: a[0], pic: lines(st.map(s => `切るのは、${s[1]}。`)), why: `切るのは${c[a[0]]}の線。` };
}],
['電気のスイッチ', '1つのスイッチが、いくつもの電気につながっている。', '', r => {
  const m = range(4, () => r.i(1, 31)), k = r.s([0, 1, 2, 3], r.i(2, 3)).sort(); if (k.reduce((a, i) => a ^ m[i], 0) !== 31 || new Set(m).size < 4 || m.includes(31)) return null;
  return { kind: 'switches', q: '電気を5つとも<br>つけろ。', m, sol: k, why: `押すのは${k.map(i => 'ABCD'[i]).join('と')}。` };
}],
['色わけ', '空いている入れものを、うまく使って。', '', r => {
  const c = r.s([0, 1, 2, 3, 4], 3), v = r.sh([0, 0, 0, 1, 1, 1, 2, 2, 2]), t = [v.slice(0, 3), v.slice(3, 6), v.slice(6), []], sol = solveTubes(t); if (!sol || sol.length < 4) return null;
  return { kind: 'tubes', q: '同じ色どうしを<br>1つの入れものに<br>まとめろ。', t: t.map(x => x.map(i => c[i])), sol, why: `いちばん短くて${sol.length}回。` };
}],
['悪魔と対戦', '残りの数を、悪魔にとっていやな数にしよう。', '', r => {
  const n = r.i(8, 21), m = r.i(2, 4), lose = r.yes(); if (n % (m + 1) === (lose ? 1 : 0)) return null; const t = (n - (lose ? 1 : 0)) % (m + 1);
  const e = r.p(EMOJI);
  return { kind: 'nim', q: `1回に1〜${m}こ取る。<br>最後の1こを取ったら<br>${lose ? '負け' : '勝ち'}。悪魔に勝て。`, n, m, lose, e, hint: `最初に${t}こ取ろう。そのあとは、悪魔とあわせて${m + 1}こずつ。`, why: `悪魔とあわせて${m + 1}こずつ取れば、かならず勝てる。` };
}],
['あと1手', 'たて、よこ、ななめ。○が3つある列は?', 'そこに置いても、そろわない。', r => {
  const L = [...range(4, i => range(4, j => i * 4 + j)), ...range(4, i => range(4, j => j * 4 + i)), [0, 5, 10, 15], [3, 6, 9, 12]], b = Array(16).fill(''), o = r.sh(range(16)); o.slice(0, 6).forEach(i => { b[i] = '○'; }); o.slice(6, 12).forEach(i => { b[i] = '×'; });
  const win = m => range(16).filter(i => !b[i] && L.some(l => l.includes(i) && l.every(j => j === i || b[j] === m))), w = win('○'), full = L.some(l => l.every(j => b[j] === '○') || l.every(j => b[j] === '×')); if (w.length !== 1 || full) return null;
  return { kind: 'cells', q: '○の番。<br>4つならべて勝てる<br>マスを押せ。', cells: b, cols: 4, a: w[0], why: `上から${Math.floor(w[0] / 4) + 1}段目、左から${w[0] % 4 + 1}番目。` };
}],
];
// 色わけパズルを、いちばん短い手順で解く。解けなければ null
function solveTubes(t0) {
  const key = t => t.map(x => x.join('')).join('|'), done = t => t.every(x => !x.length || x.length === 3 && new Set(x).size === 1);
  let q = [[t0, []]]; const seen = new Set([key(t0)]);
  while (q.length) { const next = []; for (const [t, path] of q) { if (done(t)) return path; for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) { const u = pour(t, a, b); if (u && !seen.has(key(u))) { seen.add(key(u)); next.push([u, [...path, [a, b]]]); } } } q = next; }
  return null;
}
// aからbへ、上の同じ色をまとめてうつす。うつせなければ null
function pour(t, a, b) {
  const A = [...t[a]], B = [...t[b]], c = A.at(-1); if (a === b || !A.length || B.length === 3 || B.length && B.at(-1) !== c) return null;
  while (A.length && A.at(-1) === c && B.length < 3) B.push(A.pop());
  return t.map((x, i) => i === a ? A : i === b ? B : x);
}
function near(i, w, h) { const x = i % w, y = Math.floor(i / w), o = [i]; if (x) o.push(i - 1); if (x < w - 1) o.push(i + 1); if (y) o.push(i - w); if (y < h - 1) o.push(i + w); return o; }

/* ---------- じゃま。同じ型でも、感じがかわる ---------- */
const TWISTS = { timer: '時間は15秒だけね。', confirm: 'ほんとにそれでいい?', cover: 'ここ、いごこちいいな。', opposite: 'わざと、だよ。', swap: 'じっとしてるの、苦手。', flip: 'あれ、天井かな?', mirror: '鏡の国へようこそ。', blink: 'まばたきしてる?', vanish: '問題文、すぐかたづけるね。' };
const twistsFor = s => {
  if (s.kind === 'choice') { const v = s.pic ? ['confirm', 'cover', 'opposite'] : ['timer', 'confirm', 'cover', 'opposite', 'swap']; if (!s.nf) v.push('flip'); if (!s.pic && s.type !== 'なぞなぞ') v.push('blink', 'vanish', 'mirror'); return v; }
  if (['grid', 'cells', 'order', 'styled', 'all'].includes(s.kind)) return s.nf ? ['cover'] : ['cover', 'flip'];
  return [];
};
const twist = (n, s) => {
  if (n < 30) return s; const r = rng(n * 31 + 7), v = twistsFor(s); if (!v.length || !r.yes(.35)) return s; const tw = r.p(v);
  return { ...s, tw, say: TWISTS[tw], ...(tw === 'opposite' && { q: `わざと、まちがえろ。<br>${s.q}`, hint: '正解「じゃない」ものを押せばいい。', no: 'それは正解。わざとまちがえてって言ったのに。', why: `わざとまちがえるのが正解。ちなみに、${s.why}` }) };
};

/* ---------- 番号 → 問題 ---------- */
const PLAY = TYPES.length; TYPES.push(...makeWords({ pick, range, BOOK, FACTS: facts }));
const old = rng(2027).sh(riddles).map(x => ['なぞなぞ', '音、書かれていないこと、思いこみ。どれかがあやしい。', 'ざんねん。頭をやわらかくして。', pick(x[0], x[1], x.slice(2, 5), x[5])]);
const mixed = [...old, ...rng(515).sh(makeOnce({ pick, rng, RIDDLES2: more, FACTS: facts }))];
// 言葉のパズルが続かないように、体を使う遊びのあいだに入れる
const K = TYPES.length, Q4 = Math.ceil(K / 4), order = (() => { const a = rng(99).sh(range(PLAY)), b = rng(98).sh(range(K - PLAY)).map(i => i + PLAY), out = [], m = b.length; for (let i = 0; i < K; i++) out.push(Math.floor((i + 1) * m / K) > Math.floor(i * m / K) ? b.pop() : a.pop()); return out; })(), perms = new Map();
// 一度しか出さない問題は、第22問から1問おき
const riddleAt = n => { const k = n - 22; return k >= 0 && k % 2 === 0 && k / 2 < mixed.length ? mixed[k / 2] : null; };
// 型は K 問でひとまわり。4つの組の中だけでまぜるので、同じ型は K の3/4問より近くには出ない
const typeOf = n => {
  const k = n - FIRST - Math.min(mixed.length, Math.max(0, Math.ceil((n - 22) / 2))), b = Math.floor(k / K);
  if (!perms.has(b)) { if (perms.size > 50) perms.clear(); const r = rng(b * 7919 + 13); perms.set(b, range(4).flatMap(g => r.sh(order.slice(g * Q4, (g + 1) * Q4)))); }
  return perms.get(b)[k % K];
};
const make = (n, salt = salts[n] || 0) => {
  const x = riddleAt(n), r = rng(n + salt * 100003), say = r.p(SAYS);
  if (x) return twist(n, { ...x[3], type: x[0], say, hint: x[1], no: x[2] });
  const [type, hint, no, f] = TYPES[typeOf(n)];
  for (let i = 0; i < 20000; i++) { const s = f(r); if (s) return twist(n, { type, say, hint, no, ...s }); }
  throw Error('作れない問題: ' + n);
};
return { MAX, FIRST, TYPES: TYPES.map(t => t[0]), RIDDLES: riddles.length + more.length, ONCE: mixed.length, make, near, pour };
})();
if (typeof module !== 'undefined') module.exports = Quiz;
