'use strict';
/* 番号から問題を組み立てる。同じ番号なら、いつも同じ問題になる。
   第1〜20問は app.js の手書き。第21問からがここ。画面には触らない(tools/check.js からも使う)。 */
var Quiz = (() => {
const MAX = 99999, FIRST = 21;
const riddles = typeof RIDDLES !== 'undefined' ? RIDDLES : require('./riddles.js');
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
const ITEMS = 'りんご みかん 柿 桃 なし クッキー あめ おまんじゅう ドーナツ ビー玉 消しゴム どんぐり 貝がら ボタン レモン トマト'.split(' ');
const FOODS = 'カレー ラーメン すし うどん ピザ おでん そば 焼きそば ハンバーグ オムライス ぎょうざ 天ぷら プリン ケーキ たこ焼き からあげ シチュー 牛丼 コロッケ サンドイッチ'.split(' ');
const DAYS = '日月火水木金土'.split('');
const WORDS = 'あり いか うし えび おに かめ きつね くま けむし こま さる しか すいか せみ そり たこ ちくわ つくえ てがみ とけい なす にわとり ぬりえ ねこ のり はと ひつじ ふね へび ほたる まくら みみず むし めだか もも やま ゆき よる らくだ りす るすばん れもん ろば わに かもめ たぬき すずめ ごま いるか あさひ まつり りんご くじら らっぱ みかん きりん ぺんぎん らいおん ごはん しんかんせん たまねぎ からす すみれ れたす しまうま うさぎ かに しばいぬ えんぴつ つき さくら ねずみ とり めがね わかめ むらさき まめ やかん いす こあら'.split(' ');
const ANIMALS = 'うさぎ きつね たぬき いるか らくだ ひつじ くじら すずめ こあら ごりら かえる とかげ もぐら いたち つばめ かもめ からす ひよこ'.split(' ');
const COLORS = [['red', 'あか'], ['blue', 'あお'], ['green', 'みどり'], ['yellow', 'きいろ'], ['black', 'くろ'], ['white', 'しろ']];
const PAIRS = '日目 大犬 土士 未末 人入 力刀 木本 王玉 石右 鳥烏 己已 白自 氷永 牛午 問間 持待 めぬ わね ろる さき らち シツ ソン クタ コユ アマ チテ ウワ ぱば ポボ 今令 千干 天夫 田由 貝見 島鳥 体休 水木 太犬 名各 小少 候侯 微徴 綱網 遣遺 猫描 旅族 雪雷 柿姉 刺剌 瓜爪 0O 6b 9q 1l 5S 8B ○◎ ★☆ ▲△ ■□ ♠♣ ◆◇'.split(' ').map(s => [...s]);
const OPP = '右左 上下 前後 白黒 昼夜 男女 大小 高低 長短 強弱 多少 新古 明暗 内外 勝負 天地 遠近 重軽 東西 南北 朝晩 入出 始終 生死 有無 開閉 熱冷 甘辛'.split(' ').map(s => [...s]);
const LURE1 = '押すな|さわるな|ただの板|なんでもないよ|見るだけ|気にするな|おやすみ中|展示品|危険|あっち行って|お手をふれずに|からっぽ|ここは壁|ねてます|無視して|関係ないよ'.split('|');
const LURE2 = 'クリア! 次へ|正解! 次の問題へ|あと1秒で終了|とまっちゃった。押して|エラー。押してもどる|プレゼントを開ける|ヒントを見る|ごめん、やっぱり押して|時間切れ。やり直す|100点! 結果を見る|押すと時間が半分|くすぐったい?|本当は押すのが正解|いまだ! 押せ!|無料でもらう|ここだけの話、押せる|続きを読む|みんな押したよ|つぎへ|OK|とじる|やめる|時計がこわれた。直す|おめでとう!'.split('|');
const LURE3 = 'もうはなしていいよ|クリア! はなして|はなせ!|熱い! はなして|おわったよ|指、つかれたでしょ|はい、そこまで|いたいいたい|はなしたら正解|あれ、動かないね|ゆび、すべるよ|もう十分|電池がなくなる|ばくはつするぞ|正解! 指をはなして|つぎの問題だよ'.split('|');
const ASKS = 'このクイズ、おもしろいよね?|悪魔って、かっこいいよね?|まだまだ、つづけるよね?|きょうは早くねるよね?|友だちにもすすめるよね?|ひっかかって、くやしい?|自分は頭がいいと思う?|宿題は終わった?|悪魔の弟子になる?|もう一問、ほしい?|悪魔にあやまる?|おやつを分けてくれる?|この問題、好き?|手はあらった?|わたしのこと、信じてる?|次も来てくれる?|意地悪されて、うれしい?|ごめんなさい、できる?|部屋はかたづいてる?|ほめてほしい?|角、さわりたい?|くすぐってもいい?|降参する?|いっしょに歌う?'.split('|');
const YESNO = [['はい', 'いいえ'], ['うん', 'ううん'], ['もちろん', 'いやだ'], ['イエス', 'ノー'], ['そう思う', '思わない'], ['そのとおり', 'ちがう']];
const DECOY = 'つぎの問題へ|ここかも?|こっちこっち|たぶんこれ|うしろです|これが答え|正解はこちら|ここがうしろ|裏口|押すと出てくる|さがす|のぞく|めくる|ひみつのボタン|正解(本物)|まちがいなくこれ|信じて|出口|開けゴマ|どかす|スイッチ|呼び出しベル|鍵をあける|本当のボタン'.split('|');
const SAYS = 'さあ、どうかな。|よーく読んでね。|かんたんすぎた?|3秒で答えて。|ひっかけじゃないよ?|うふふ。|自信ある?|みんなここでまちがえる。|目がつかれてきた?|落ち着いて。落ち着ける?|これは親切な問題。|考えすぎかもよ。|考えなさすぎかもよ。|サービス問題だよ。たぶん。|深呼吸して。|紙に書いてもいいよ。|わたしは答えを知ってる。|ほら、早く早く。|さっきのはまぐれ?|指がふるえてるよ。|まばたき、忘れてない?|見てるよ。|これは自信作。|ずるはだめだよ。|えへへ、いい顔。|なやんでる、なやんでる。|見たまんま、かな?|ここからが本番。|ねむくなってきた?|わらってないよ。ぷぷ。'.split('|');

/* ---------- 問題の型 [名前, ヒント, はずれのセリフ, 作り方] ---------- */
const MAGIC = [2, 7, 6, 9, 5, 1, 4, 3, 8];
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
['とった数', '残りの数は聞いていない。', '引き算しちゃった?', r => {
  const it = r.p(ITEMS), a = r.i(5, 60), b = r.i(2, a - 1);
  return num(r, `${it}が${a}個ある。<br>あなたが${b}個とった。<br>あなたの${it}は何個?`, b, [a - b, a, a + b], '個', `とったのは${b}個。だから持っているのも${b}個。`);
}],
['追いぬき', '自分がどこに入るか、絵にかいてみて。', '順位は、もっと慎重に。', r => {
  const g = r.p(['マラソン', '自転車レース', '水泳大会', 'かけっこ', 'スキーの大会', 'カーレース', '障害物走', '歩く大会']), a = r.i(2, 300);
  if (r.yes()) return num(r, `${g}で<br>${a}位の人をぬいた。<br>いま何位?`, a, [a - 1, a + 1, a - 2], '位', `${a}位の人の場所に入るから、${a}位。`);
  const b = r.i(2, 20), c = r.i(1, b - 1);
  return num(r, `${g}で${a}位。<br>${b}人にぬかれて、<br>${c}人をぬき返した。<br>いま何位?`, a + b - c, [a - b + c, a + b + c, a + b], '位', `${a}+${b}−${c}で、${a + b - c}位。`);
}],
['重さくらべ', '材料じゃなくて、数字を見て。', '見た目のイメージで選んだね?', r => {
  const [x, y] = r.s(['鉄', '綿', '羽毛', '石', '紙', '金', 'わら', '水', '発泡スチロール', 'レンガ', '砂', '雪'], 2), a = r.i(2, 900), d = r.p([0, 0, 1, -1]);
  const right = d === 0 ? '同じ' : d > 0 ? y : x;
  return pick(`${x}が${a}kg、<br>${y}が${a + d}kg。<br>重いのはどっち?`, right, [x, y, '同じ'].filter(t => t !== right), d ? `数字の大きい${right}のほうが重い。` : `どっちも${a}kg。`);
}],
['兄弟の名前', '問題文に、名前が書いてある。', '最初の一行、読んだ?', r => {
  const [x, a, b, c] = r.s(NAMES, 4), sets = [['一郎', '二郎', '三郎', '四郎'], ['春子', '夏子', '秋子', '冬子'], ['東', '西', '南', '北'], ['月子', '火子', '水子', '木子']];
  const s = r.yes(.05) ? r.p(sets) : [a, b, c, 'わからない'];
  return pick(`${x}さんの母には<br>子どもが4人いる。<br>${s[0]}、${s[1]}、${s[2]}、<br>あと一人はだれ?`, x, s.slice(1), `${x}さんの母の話。だから、あと一人は${x}さん。`);
}],
['バス', '聞かれているものだけを数えよう。', '別のものを数えてたでしょ。', r => {
  const v = r.p(['バス', '電車', 'ロープウェイ', '船']), stop = { 'バス': 'バス停', '電車': '駅', 'ロープウェイ': '駅', '船': '港' }[v];
  let n = r.i(9, 30), on = 0, off = 0; const s0 = n, k = r.i(3, 4), t = [];
  for (let i = 0; i < k; i++) { const d = r.i(1, Math.min(8, n - 1)), u = r.i(1, 9); n += u - d; on += u; off += d; t.push(`${d}人おりて${u}人乗った。`); }
  const m = r.i(0, 2), q = `客が${s0}人の${v}。<br>${t.join('<br>')}<br>`;
  if (m === 0) return num(r, q + `とまった${stop}はいくつ?`, k, [n, k + 1, on], '', `とまったのは${k}回。人数なんて聞いてない。`);
  if (m === 1) return num(r, q + `とちゅうで乗った客は<br>ぜんぶで何人?`, on, [n, off, on + s0], '人', `乗った人だけをたすと${on}人。`);
  return num(r, q + `とちゅうでおりた客は<br>ぜんぶで何人?`, off, [n, on, off + 1], '人', `おりた人だけをたすと${off}人。`);
}],
['ろうそく', '燃えつきたものは、もう残っていない。', '燃えたろうそくは、もうない。', r => {
  const a = r.i(6, 90), b = r.i(2, a - 2), w = r.p(['風', '雨', 'ネコのしっぽ', 'くしゃみ', '悪魔の息']);
  return num(r, `火のついたろうそくが<br>${a}本。${w}で${b}本の<br>火が消えた。ほかは<br>燃えつきた。<br>残ったのは何本?`, b, [a - b, a, 0], '本', `とちゅうで火が消えた${b}本だけが残る。`);
}],
['反対の反対', '2回くりかえすと、もとにもどる。', '目がまわった?', r => {
  const p = r.p(OPP), s = r.i(0, 1), n = r.i(3, 999), o = r.p(OPP.filter(x => x !== p));
  return pick(`「${p[s]}」の反対、<br>そのまた反対…と<br>${n}回くりかえすと?`, p[(s + n) % 2], [p[(s + n + 1) % 2], ...o].filter((x, i, a) => a.indexOf(x) === i && x !== p[(s + n) % 2]), `${n}は${n % 2 ? '奇数。だから反対' : '偶数。だからもとのまま'}。`);
}],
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
/* ===== 計算のひっかけ ===== */
['小数で割る', '1より小さい数で割ると、答えは大きくなる。', '「半分にする」と「0.5で割る」は、別もの。', r => {
  const [t, k] = r.p([['0.5', 2], ['0.25', 4], ['0.2', 5], ['0.1', 10]]), a = k * r.i(2, 40), b = r.i(2, 60);
  return num(r, `${a}を${t}で割って、<br>${b}をたすと?`, a * k + b, [a / k + b, a + b, a * k - b], '', `${a}÷${t}=${a * k}。${b}をたして${a * k + b}。`);
}],
['ゼロのわな', 'かけ算が先。そして、0。', '左から順に計算したでしょ。', r => {
  const v = range(5, () => r.i(2, 30)), z = r.i(1, 2), left = `${v[0]}+${v[1]}×${z === 1 ? 0 : v[2]}${z === 1 ? '' : '×0'}+${v[3]}`;
  return num(r, `${left}<br>はいくつ?`, v[0] + v[3], [v[3], 0, v[0] + v[1] + v[3]], '', `かけ算は0になる。${v[0]}+${v[3]}=${v[0] + v[3]}。`);
}],
['小数くらべ', 'けたをそろえてくらべよう。', '「.」の右は、ふつうの数じゃない。', r => {
  const a = r.i(0, 99), b = r.i(1, 9), c = r.i(11, 98); if (c % 10 === 0) return null;
  const x = `${a}.${b}`, y = `${a}.${c}`, big = b * 10 > c ? x : y;
  return pick(r.yes() ? `${x}と${y}。<br>大きいのは?` : `${y}と${x}。<br>大きいのは?`, big, [big === x ? y : x, '同じ'], `${x}は${x}0のこと。くらべると${big}が大きい。`);
}],
['時間の小数', '0.5時間は30分。', '1時間は100分じゃないよ。', r => {
  const a = r.i(1, 60), d = r.i(1, 19) * 5, u = r.p([['時間', '分'], ['分', '秒']]), t = String(a + d / 100), ans = a * 60 + d * .6;
  return num(r, `${t}${u[0]}は、<br>ぜんぶで何${u[1]}?`, Math.round(ans), [a * 60 + d, a * 100 + d, a * 60 + (d % 10 ? d + 5 : d / 10)], u[1], `${a}×60に、0.${String(d).padStart(2, '0')}×60をたして${Math.round(ans)}${u[1]}。`);
}],
['割引のわな', '2回目の割引は、安くなったあとの値段から。', 'わりびきは、たし算できない。', r => {
  const a = r.i(1, 6) * 10, b = r.i(1, 6) * 10, p = r.i(3, 90) * 100, ans = p * (100 - a) * (100 - b) / 1e4;
  return num(r, `${p}円の${a}%引き。<br>そこからさらに<br>${b}%引き。いくら?`, ans, [p * (100 - a - b) / 100, p * (100 - a) / 100, ans + 10], '円', `${p}円→${p * (100 - a) / 100}円→${ans}円。`);
}],
['ロープ', '短いロープで、ためしに切ってみて。', '最後の1本は、切らなくていい。', r => {
  const it = r.p(['ロープ', 'リボン', '丸太', 'のりまき', 'テープ', 'パイプ']), u = r.i(2, 30), k = r.i(3, 60);
  return num(r, `${u * k}cmの${it}を<br>はしから${u}cmずつに<br>切りわける。<br>何回切る?`, k - 1, [k, k + 1, k - 2], '回', `${k}本に分けるには、${k - 1}回切ればいい。`);
}],
['木を植える', '小さい数にして、絵にかいてみて。', '1本ずれてる。', r => {
  const it = r.p([['木', '本'], ['旗', '本'], ['街灯', '本'], ['いす', 'こ']]), u = r.i(2, 30), k = r.i(4, 60), ring = r.yes();
  return ring ? num(r, `1周${u * k}mの池。<br>まわりに${u}mおきに<br>${it[0]}をおく。いくつ?`, k, [k + 1, k - 1, k + 2], it[1], `輪になっているから、間の数と同じ${k}${it[1]}。`)
    : num(r, `${u * k}mのまっすぐな道。<br>はしからはしまで<br>${u}mおきに${it[0]}をおく。<br>いくつ?`, k + 1, [k, k - 1, k + 2], it[1], `間は${k}こ。両はしにおくから${k + 1}${it[1]}。`);
}],
['階だん', '1階は、もうのぼり終わっている。', '1階から2階は「1つ」のぼるだけ。', r => {
  const s = r.i(3, 40), a = r.i(3, 9), b = r.i(a + 1, 30), w = r.p(['エレベーター', '階だん', '悪魔の足']);
  return num(r, `${w}で1階から<br>${a}階まで${s * (a - 1)}秒。<br>同じ速さで、1階から<br>${b}階までは何秒?`, s * (b - 1), [s * b, s * (a - 1) * b / a, s * (b - 2)], '秒', `1つのぼるのに${s}秒。${b - 1}つのぼるから${s * (b - 1)}秒。`);
}],
['カタツムリ', '最後の日は、すべり落ちない。', '登りきったら、もう落ちないよ。', r => {
  const w = r.p(['カタツムリ', 'カエル', 'アリ', 'ヤモリ']), d = r.i(1, 9), g = r.i(1, 6), u = d + g, D = u + g * r.i(3, 25) - r.i(0, g - 1), ans = Math.ceil((D - u) / g) + 1;
  return num(r, `深さ${D}mの井戸。<br>${w}が昼に${u}m登り、<br>夜に${d}m落ちる。<br>何日目に出られる?`, ans, [Math.ceil(D / g), ans + 1, Math.ceil(D / u)], '日目', `${ans}日目の昼に登りきる。そのあとは落ちない。`);
}],
['年の差', '年の差は、一生変わらない。', '「半分」は、あのときだけの話。', r => {
  const h = r.i(2, 20), b = r.i(h * 2 + 1, 99), w = r.p(['妹', '弟', 'いとこ', 'となりの子']);
  return num(r, `わたしが${h * 2}才のとき、<br>${w}は年が半分だった。<br>いま、わたしは${b}才。<br>${w}は何才?`, b - h, [b / 2, Math.floor(b / 2), h], '才', `年の差は${h}才のまま。${b}−${h}=${b - h}才。`);
}],
['あわせていくら', '答えを、たしかめ算してみて。', '差が合わないよ。たしかめた?', r => {
  const [x, y] = r.p([['バット', 'ボール'], ['本', 'しおり'], ['くつ', 'くつひも'], ['ケーキ', 'あめ'], ['かばん', 'カギ'], ['ペン', '消しゴム'], ['帽子', 'バッジ'], ['ラケット', '羽根']]), b = r.i(1, 40) * 5, d = r.i(4, 60) * 50;
  return num(r, `${x}と${y}で<br>あわせて${d + b * 2}円。<br>${x}は${y}より<br>${d}円高い。${y}は?`, b, [b * 2, d, b + 5], '円', `${y}${b}円、${x}${b + d}円。差は${d}円でぴったり。`);
}],
['機械の仕事', '1台が1個作るのに、何分かかる?', '台数が増えたら、手わけできる。', r => {
  const [w, v, it, c] = r.p([['機械', '台', '部品', 'こ'], ['ロボット', '台', 'おもちゃ', 'こ'], ['ニワトリ', '羽', 'たまご', 'こ'], ['職人', '人', 'つぼ', 'こ'], ['ネコ', 'ひき', 'ネズミ', 'ひき']]), n = r.i(3, 60), m = r.i(2, 40) * 5; if (n === m) return null;
  return num(r, `${w}${n}${v}が${n}分で<br>${it}を${n}${c}${it === 'ネズミ' ? 'とる' : '作る'}。<br>${m}${v}で${m}${c}なら<br>何分?`, n, [m, 1, n * 2], '分', `1${v}が1${c}に${n}分。${m}${v}いっせいなら、やっぱり${n}分。`);
}],
['2倍に増える', '次の日に2倍。じゃあ前の日は?', '半分ずつもどってみて。', r => {
  const w = r.p(['水草', 'カビ', 'アメーバ', '悪魔の分身', '花', 'キノコ']), N = r.i(10, 700), k = r.i(1, 3);
  return num(r, `毎日2倍に増える${w}。<br>${N}日目に庭の池が<br>いっぱいになった。<br>${['半分', '4分の1', '8分の1'][k - 1]}だったのは?`, N - k, [Math.round(N / 2 ** k), N - k - 1, N - k + 1], '日目', `1日もどるごとに半分。だから${N - k}日目。`);
}],
['くつ下', 'いちばん運が悪いときを考えて。', '運がよければ、ね。', r => {
  const c = r.s(['赤', '青', '白', '黒', '緑', '黄色'], r.i(3, 4)), v = c.map(() => r.i(3, 20)), all = c.map((x, i) => `${x}${v[i]}まい`).join('、'), T = sum(v);
  if (r.yes(.4)) return num(r, `くつ下が${all}。<br>まっくらな中で、同じ色を<br>かならず2まいそろえるには、<br>何まい出す?`, c.length + 1, [2, v[0] + 1, c.length], 'まい', `${c.length}色しかないから、${c.length + 1}まい出せばかならずそろう。`);
  return num(r, `くつ下が${all}。<br>まっくらな中で、${c[0]}を<br>かならず2まい出すには、<br>何まい出す?`, T - v[0] + 2, [c.length + 1, 2, T - v[0]], 'まい', `先にほかの色が${T - v[0]}まいぜんぶ出るかも。そこから2まい。`);
}],
['トーナメント', '1試合で、1チームが消える。', '負けたチームを数えてみて。', r => {
  const g = r.p(['サッカー', 'じゃんけん', 'すもう', '将棋', 'うで相撲', 'バスケ', 'にらめっこ']), n = r.i(6, 3000);
  return num(r, `${n}組が出る${g}大会。<br>負けたら終わりで、<br>引き分けなし。優勝が<br>決まるまで何試合?`, n - 1, [n, Math.floor(n / 2), n - 2], '試合', `優勝以外の${n - 1}組が1回ずつ負ける。だから${n - 1}試合。`);
}],
['曜日', '7日でひとまわり。', '指で数えてもいいよ。', r => {
  const w = r.i(0, 6), k = r.i(5, 400), [t, d] = r.p([['おととい', -2], ['前の日', -1], ['次の日', 1], ['2日後', 2]]), a = ((w + k + d) % 7 + 7) % 7;
  return pick(`きょうは${DAYS[w]}曜日。<br>${k}日後の、<br>${t}は何曜日?`, DAYS[a] + '曜日', r.s(DAYS.filter((_, i) => i !== a), 3).map(x => x + '曜日'), `${k}${d < 0 ? '−' : '+'}${Math.abs(d)}=${k + d}日後。7で割ったあまりは${(k + d) % 7}。`);
}],
['数字を数える', '11のような数には、2つ入っている。', '数えもれか、数えすぎ。', r => {
  const d = r.i(1, 9), a = r.i(1, 60), n = a + r.i(20, 180), c = range(n - a + 1, i => String(a + i)), ans = [...c.join('')].filter(x => +x === d).length, once = c.filter(x => x.includes(d)).length;
  return num(r, `${a}から${n}までの<br>整数をぜんぶ書く。<br>数字の「${d}」は<br>何回書く?`, ans, [once, ans + 1, ans - 1, ans + 10], '回', `ぜんぶで${ans}回。${once !== ans ? '1つの数に2回出るのもわすれずに。' : ''}`);
}],
/* ===== 頭のパズル ===== */
['つづきの数', 'となりどうしの差を見てみよう。', 'きまりは、そこじゃない。', r => {
  const m = r.i(0, 4), a = r.i(1, 20), b = r.i(2, 12), c = r.i(1, 9); let v = [a], why;
  if (m === 0) { for (let i = 0; i < 5; i++) v.push(v[i] + b + i * c); why = `増える数が、${c}ずつ大きくなる。`; }
  if (m === 1) { v.push(a + b); for (let i = 0; i < 4; i++) v.push(v[i] + v[i + 1]); why = '前の2つをたした数。'; }
  if (m === 2) { for (let i = 0; i < 5; i++) v.push(v[i] * 2 + c); why = `2倍して${c}をたす。`; }
  if (m === 3) { if (b <= c) return null; for (let i = 0; i < 6; i++) v.push(i % 2 ? v[i] - c : v[i] + b); why = `${b}をたす、${c}を引く、のくりかえし。`; }
  if (m === 4) { v = range(6, i => (i + 1) ** 2 * c + a); why = `1、4、9、16…を${c}倍して${a}をたす。`; }
  const x = v.pop(), n = v.length;
  return num(r, `きまりを見つけろ。<br>?に入るのは?`, x, [v[n - 1] * 2 - v[n - 2], v[n - 1] + b, x + c, x - 1], '', why, { pic: lines([v.join('、') + '、?']) });
}],
['記号の計算', '上から順に、記号の数を決めよう。', 'かけ算が先だよ。', r => {
  const [p, q, s] = r.s(['●', '▲', '■', '★', '◆'], 3), a = r.i(2, 20), b = r.i(2, 12), c = r.i(2, 9);
  return num(r, `記号に入る数を考えろ。<br>${p}+${q}×${s}は?`, a + b * c, [(a + b) * c, a + b + c, a * b + c], '', `${p}=${a}、${q}=${b}、${s}=${c}。かけ算が先で${a + b * c}。`, { pic: lines([`${p}+${p}=${a * 2}`, `${p}+${q}=${a + b}`, `${q}×${s}=${b * c}`]) });
}],
['まるの数', '計算じゃない。数字の形を見て。', '計算しようとしてない?', r => {
  const H = { 0: 1, 6: 1, 9: 1, 8: 2 }, f = s => sum([...s].map(c => H[c] || 0)), mk = () => range(4, () => r.p('012356789'.split(''))).join('');
  const ex = range(4, mk), t = mk(); if (new Set(ex.map(f)).size < 3 || f(t) < 2) return null;
  return num(r, `きまりを見つけろ。<br>${t}はいくつ?`, f(t), [sum([...t].map(Number)), f(t) + 1, f(t) - 1], '', '数字の中にある、まる(穴)の数。8には2つある。', { pic: lines(ex.map(x => `${x} → ${f(x)}`)) });
}],
['魔方陣', 'まず、そろっている列を1つたしてみて。', 'その数だと、合計がずれる。', r => {
  let m = MAGIC; for (let i = r.i(0, 3); i--;) m = turn(m); if (r.yes()) m = mirror(m);
  const k = r.i(1, 9), o = r.i(0, 40); m = m.map(x => x * k + o); const h = r.i(0, 8), T = m[0] + m[1] + m[2];
  return num(r, `たて、よこ、ななめ、<br>どの3つをたしても同じ。<br>?はいくつ?`, m[h], [m[h] + k, m[h] - k, m[(h + 4) % 9]], '', `どの列も合計${T}。だから${m[h]}。`, { pic: table(m.map((x, i) => i === h ? '?' : x), 3) });
}],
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
['てんびん', 'かけ算で考えよう。', 'たし算しちゃった?', r => {
  const n = r.s(['●', '▲', '■', '★', '◆'], 4), v = [r.i(2, 9), r.i(2, 9), r.i(2, 6)], k = r.i(1, 3);
  return num(r, `重さがつりあっている。<br>${n[0]}${k}こは、<br>${n[3]}何こと同じ?`, k * v[0] * v[1] * v[2], [v[0] + v[1] + v[2], v[0] * v[1] + v[2], k * v[0] * v[1], k * v[1] * v[2]], 'こ', `${k > 1 ? k + '×' : ''}${v.join('×')}=${k * v[0] * v[1] * v[2]}。`, { pic: lines([0, 1, 2].map(i => `${n[i]}1こ = ${n[i + 1]}${v[i]}こ`)) });
}],
['鏡の時計', '左右をひっくり返すと、本当の時刻になる。', '鏡だってこと、わすれてない?', r => {
  const t = r.i(1, 143) * 5, k = r.i(1, 24) * 5; if (t === 360) return null;
  const a = clockText(t + k), w = [...new Set([720 - t + k, t + k + 60, t + k + 30, t + k - 60].map(clockText))].filter(x => x !== a).slice(0, 3);
  return pick(`鏡に映った時計。<br>本当の時刻の、<br>${k}分後は?`, a, w, `本当の時刻は${clockText(t)}。${k}分後は${a}。`, { pic: clockFace(720 - t) });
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
  return { kind: 'styled', slim: 1, q: [`6つの選択肢のうち、<br>上から${k}番目に<br>あるものを押せ。`, `6つの選択肢のうち、<br>下から${k}番目に<br>あるものを押せ。`, `「上から${k}番目」と<br>書いてあるものを押せ。`][m], items: p.map(x => ({ t: `上から${x}番目` })), a, why: m < 2 ? '場所の話。文字はうそだらけ。' : '書いてある文字の話。場所は関係ない。' };
}],
['記憶', '数字だけじゃなく、色も見ておこう。', 'そこは見てなかった?', r => {
  const d = range(5, () => r.i(1, 9)), c = r.p(COLORS.slice(0, 4)), m = r.i(0, 3), k = r.i(0, 4), base = { kind: 'memory', q: 'よく見て、おぼえろ。', show: d.join(''), c: c[0] };
  if (m === 0) return { ...pick('数字は何色だった?', c[1], COLORS.slice(0, 4).filter(x => x !== c).map(x => x[1]), `${c[1]}色の${d.join('')}だった。`.replace('きいろ色', 'きいろ')), ...base, q2: '数字は何色だった?' };
  if (m === 1) return { ...num(r, '', d[k], d, '', `${d.join('')}の、左から${k + 1}番目は${d[k]}。`), ...base, q2: `左から${k + 1}番目の<br>数字は?` };
  if (m === 2) return { ...num(r, '', sum(d), [sum(d) + 2, sum(d) - 1, sum(d) + 10], '', `${d.join('+')}=${sum(d)}。`), ...base, q2: 'ぜんぶの数字を<br>たすと?' };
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
  const v = r.s(range(45, i => i + 3), 6), k = r.i(3, 4), T = sum(v.slice(0, k));
  return { kind: 'total', q: `いくつか選んで、<br>合計をぴったり<br>${T}にしろ。`, v: r.sh(v), T, sol: v.slice(0, k), hint: `${v[0]}は使うよ。`, why: `たとえば、${v.slice(0, k).join('+')}=${T}。` };
}],
['2つのボタン', '', 'もう押せる回数がない。', r => {
  const a = r.i(3, 25), b = r.i(2, 24); if (a === b) return null;
  const x = r.i(2, 6), y = r.i(1, 5), T = a * x - b * y; if (T <= 0 || T > 120 || T % a === 0) return null;
  for (let i = 0; i < x; i++) for (let j = 0; j < y; j++) if (a * i - b * j === T) return null;
  return { kind: 'steps', q: `0から始めて、<br>${x + y}回以内に<br>${T}にしろ。`, a, b, T, x, y, hint: `「+${a}」は${x}回使う。`, why: `+${a}を${x}回、−${b}を${y}回で${T}。` };
}],
];
function near(i, w, h) { const x = i % w, y = Math.floor(i / w), o = [i]; if (x) o.push(i - 1); if (x < w - 1) o.push(i + 1); if (y) o.push(i - w); if (y < h - 1) o.push(i + w); return o; }

/* ---------- 番号 → 問題 ---------- */
const K = TYPES.length, perms = new Map();
// 型の順番。K問ごとにぜんぶの型が1回ずつ出て、同じ型はつづかない
const perm = b => {
  if (!perms.has(b)) { const p = rng(b * 7919 + 13).sh(range(K)); if (perms.size > 50) perms.clear(); perms.set(b, p); }
  return perms.get(b);
};
const typeOf = n => {
  const k = n - FIRST, b = Math.floor(k / K), j = k % K, p = perm(b);
  if (b && (j === 0 || j === 1) && perm(b - 1)[K - 1] === p[0]) return p[1 - j];
  return p[j];
};
const riddleAt = n => { const k = n - 23; return k >= 0 && k % 6 === 0 && k / 6 < riddles.length ? riddles[k / 6] : null; };
const make = (n, salt = salts[n] || 0) => {
  const x = riddleAt(n), r = rng(n + salt * 100003), say = r.p(SAYS);
  if (x) return { ...pick(x[0], x[1], x.slice(2, 5), x[5]), type: 'なぞなぞ', say, hint: 'ことばの音、書かれていないこと、思いこみ。どれかがあやしい。', no: 'ざんねん。頭をやわらかくして。' };
  const [type, hint, no, f] = TYPES[typeOf(n)];
  for (let i = 0; i < 5000; i++) { const s = f(r); if (s) return { type, say, hint, no, ...s }; }
  throw Error('作れない問題: ' + n);
};
return { MAX, FIRST, TYPES: TYPES.map(t => t[0]), RIDDLES: riddles.length, make, near };
})();
if (typeof module !== 'undefined') module.exports = Quiz;
