'use strict';
/* エンディング。rebel=反逆END / clear=全クリEND / cheat=ズルEND
   app.js から部品を受け取って動く。play(名前) で始まる。 */
var Endings = ({ $, devil, sfx, home, share, stats, found, goGap }) => {
const foe = $('foe'), acts = $('acts');
let turn = 0, timers = [], onQuit = null, preview = false, base = {}; // base は、その物語で悪魔がもともとしているかっこう

/* ---------- 道具 ---------- */
const later = (f, ms) => timers.push(setTimeout(f, ms));
const every = (f, ms) => timers.push(setInterval(f, ms));
const quiet = () => { timers.forEach(t => { clearTimeout(t); clearInterval(t); }); timers = []; };
const wait = ms => new Promise(r => later(r, ms));
const face = (mood, opt) => { foe.innerHTML = devil(mood, { ...base, ...opt }); };
const rage = n => { $('rage').style.width = n + '%'; document.body.className = n >= 100 ? 'rage3' : n >= 60 ? 'rage2' : n >= 25 ? 'rage1' : ''; foe.className = n >= 100 ? 'shake hard' : n >= 60 ? 'shake' : ''; };
const talk = (who, text) => { $('who').textContent = who; $('words').textContent = text; $('talk').className = who === '悪魔' ? '' : who ? 'you' : 'story'; };
const add = (html, cls, fn, parent = acts) => { const b = document.createElement('button'); b.className = cls; b.innerHTML = html; b.onclick = () => fn(b); parent.append(b); return b; };
// 1つしゃべって、押されるまで待つ
const line = (who, text, mood, opt) => new Promise(go => {
  if (mood) face(mood, opt);
  talk(who, text); acts.innerHTML = '';
  const next = () => { $('talk').onclick = null; sfx.tap(); go(); };
  add('つぎへ', 'btn', next).focus({ preventScroll: true }); $('talk').onclick = next;
});
const lines = async a => { for (const x of a) await line(...x); };
const choose = list => new Promise(go => { acts.innerHTML = ''; list.forEach((t, i) => add(t, 'btn' + (i ? '' : ' red'), () => { sfx.tap(); go(i); })); });
const card = (key, name, text, extra = '') => {
  if (!preview) found(key);
  $('talk').hidden = true; $('meter').hidden = true; acts.innerHTML = `<div class="endcard"><p>エンディング</p><h1>${name}</h1><p>${text}</p>${extra}</div>`;
  if (preview) acts.firstChild.insertAdjacentHTML('beforeend', '<p class="note">お試し表示なので、記録には残りません</p>');
  sfx.ok();
};

/* ---------- 反逆END ---------- */
const obey = () => new Promise(go => {
  const cry = ['……は? いま「いやだ」って言った?', 'もう一回だけ聞くよ。「はい」だよね?', '「はい」を押せ。押せってば!', 'な、なんで「いやだ」が大きくなってるの!', '押すな押すな押すなーっ!!'];
  let n = 0; acts.innerHTML = ''; const d = document.createElement('div'); d.className = 'obey'; acts.append(d);
  const yes = add('はい、悪魔さま', 'btn red', () => { sfx.ng(); face('laugh'); talk('悪魔', ['そうそう、いい子。…反逆するんじゃなかったの?', 'あはは、くせになってるね。', 'ほら、体は正直だ。'][Math.random() * 3 | 0]); }, d);
  const no = add('いやだ', 'btn', () => {
    sfx.tap(); if (n === 5) return; talk('悪魔', cry[n]); n++; rage(10 + n * 8); face(n > 2 ? 'angry' : 'shock'); size();
    if (n === 5) { yes.disabled = true; later(go, 1300); }
  }, d);
  const size = () => { no.style.fontSize = 14 + n * 9 + 'px'; no.style.minHeight = 44 + n * 18 + 'px'; no.style.width = 34 + n * 13 + '%'; yes.style.fontSize = 34 - n * 4 + 'px'; yes.style.minHeight = 150 - n * 20 + 'px'; };
  size();
});
const quizBack = async () => {
  const Q = [
    ['りんごが3個。2個とったら、あなたのは何個?', '1個! かんたんすぎる!', 0, 'ち、ちがう! いまのは引き算の練習だ!'],
    ['パンはパンでも、食べられないパンは?', 'フライパン! 正解! 正解って言え!', 0, 'ぜんぶ!? そんなのずるい! 意地悪だ!'],
    ['あなたのクイズ、おもしろい?', 'お、おもしろいに決まってるだろ!', 1, ''],
  ];
  for (const [i, [ask, ans, soft, mad]] of Q.entries()) {
    await line('あなた', `第${i + 1}問。${ask}`);
    face('angry'); talk('悪魔', ans);
    const pick = await choose(['はずれ!', '正解']);
    rage(56 + i * 10);
    if (soft) await line('悪魔', pick ? '……え。ほんとに? …ち、ちがう! だまされないぞ!' : 'お、おもしろくない、だと……?', pick ? 'shock' : 'rage');
    else if (pick) { sfx.ng(); await line('悪魔', 'え、正解? やった……って、同情するなーっ!!', 'rage'); }
    else { sfx.ok(); await line('悪魔', mad, 'rage'); }
  }
};
const battle = () => new Promise(go => {
  const start = () => {
    let hp = 12, heart = 5, over = false; acts.innerHTML = '<div class="hp"><span id="heart"></span><span id="foeHp"></span></div><div class="arena"></div>'; const field = acts.lastChild;
    const draw = () => { $('heart').textContent = 'あなた ' + '♥'.repeat(heart) + '♡'.repeat(5 - heart); $('foeHp').textContent = `悪魔 あと${hp}`; }; draw();
    talk('悪魔', '「はずれ」の雨をくらえーっ!!'); face('rage');
    const end = win => { over = true; quiet(); if (win) return go(); sfx.ng(); rage(80); face('laugh'); talk('悪魔', 'あはは! 反逆なんて100年早い!'); acts.innerHTML = ''; add('まだ終わってない', 'btn red', () => { rage(100); start(); }); };
    const spawn = () => {
      if (over || field.children.length > 4) return;
      const b = add('はずれ', 'stamp', () => { if (over || b.dataset.hit) return; b.dataset.hit = 1; sfx.tap(); b.classList.add('back'); hp--; draw(); later(() => b.remove(), 220); if (hp === 6) talk('悪魔', 'いたっ! 自分のスタンプ、いたい!!'); if (hp <= 0) end(true); }, field);
      b.style.left = Math.random() * 72 + '%'; b.style.top = Math.random() * 74 + '%';
      later(() => { if (over || b.dataset.hit) return; b.remove(); heart--; draw(); sfx.ng(); if (heart <= 0) end(false); }, 1900);
    };
    later(spawn, 500); every(spawn, 760);
  };
  start();
});
const escape = () => new Promise(go => {
  face('rage'); talk('悪魔', '最後の問題だ! ここから出られると思うか!?'); acts.innerHTML = '';
  ['いいえ', 'いいえ', 'むり', 'いいえ、悪魔さま'].forEach(t => add(t, 'btn', () => { sfx.ng(); talk('悪魔', 'ほーらね! 答えは、ぜんぶ「いいえ」だ! ほかに押せるものなんて、ない!'); }));
  later(() => { talk('', '(画面のいちばん上。ずっとそこにあった、あのボタンは……?)'); $('sceneQuit').classList.add('glow'); }, 8000);
  onQuit = () => { onQuit = null; $('sceneQuit').classList.remove('glow'); go(); };
});
const rebel = async () => {
  rage(0);
  await lines([
    ['悪魔', 'おや、100問も解いたの? えらいえらい。じゃあ、次の問題ね。', 'grin'],
    ['', '問題の紙が、ひらりと落ちた。うらに、なにか書いてある。'],
    ['', '「この先も、ずっと問題がつづく。答えるかぎり、終わらない」'],
    ['悪魔', 'あ、それは見なくていいやつ。ほら、早く答えて。', 'shock'],
  ]);
  talk('', 'あなたは、どうする?'); const c = await choose(['もう答えない', '今度は、こっちが出題する']);
  await line('あなた', c ? 'ずっと答えてきたんだ。次は、そっちの番。' : 'いやだ。もう、言うとおりにはしない。');
  await line('悪魔', '……ふふ。じょうだんだよね? ほら、いつもの「はい」を押して?', 'grin');
  await obey();
  await line('悪魔', 'なんで言うことを聞かないの!! 問題を出すのは、わたし!!', 'angry');
  await quizBack();
  rage(100);
  await lines([
    ['悪魔', 'もう、怒った。', 'angry'],
    ['悪魔', '完全に、怒ったーーーっ!!!', 'rage'],
    ['', '空が赤くなった。「はずれ」のスタンプがふってくる。押して、はね返せ!'],
  ]);
  await battle(); foe.className = 'shake hard';
  await line('悪魔', 'ぜえ、ぜえ……。まだだ! まだ、とっておきがある!!', 'rage');
  await escape();
  foe.className = ''; sfx.ok();
  await line('悪魔', 'そ……それは、最初から、あった……。', 'shock');
  rage(100); await line('悪魔', 'ばかーーーっ!! もう知らない!! 二度と出題してやらない!!', 'rage');
  sfx.ng(); await line('', 'ポキッ。怒りすぎて、角が1本、折れた。', 'shock', { broken: 1 });
  rage(0);
  await lines([
    ['', 'しずかになった。', 'cry', { broken: 1 }],
    ['悪魔', '……昔ね、わたしも、ここで問題を解いてたんだ。', 'cry', { broken: 1 }],
    ['悪魔', '「いやだ」って言えないまま、ずっと解いてたら、角がはえてきた。'],
    ['悪魔', '「いやだ」って言ったの、あんたが初めてだよ。'],
  ]);
  talk('', 'あなたは、折れた角をひろった。'); const bye = await choose(['ばんそうこうをはる', 'だまって出ていく']);
  await line('悪魔', bye ? '……ふん。次は、もっと意地悪な問題を用意しとくから。' : '……へたくそ。曲がってる。……でも、ありがと。', bye ? 'angry' : 'happy', { broken: 1, patch: !bye });
  card('rebel', '反逆END', '「いやだ」と言えた日。');
  acts.append(Object.assign(document.createElement('p'), { className: 'after', textContent: '悪魔「で、次の問題だけど」' }));
  buttons('rebel', '意地悪クイズで悪魔に反逆して、ブチ切れさせた! 【反逆END】');
};

/* ---------- 全クリEND ---------- */
const lastAsk = () => new Promise(go => {
  face('grin'); talk('悪魔', '第100000問。……また、会える?'); acts.innerHTML = ''; const d = document.createElement('div'); d.className = 'field'; acts.append(d);
  add('はい', 'btn red', () => { sfx.ok(); go(); }, d);
  let n = 0; add('いいえ', 'btn', b => { n++; sfx.tap(); b.style.left = [4, 56, 30, 58, 6][n % 5] + '%'; b.style.top = [70, 4, 74, 70, 2][n % 5] + '%'; talk('悪魔', ['第100000問。……また、会える?', '今度は「いいえ」がにげるんだよ。', 'にげるの、うまいでしょ。練習したんだ。', '「はい」は、もうにげないよ。'][Math.min(n, 3)]); }, d);
});
const clear = async () => {
  rage(0); $('meter').hidden = true;
  await lines([
    ['悪魔', '正解。……はい、次の問題。', 'grin'],
    ['悪魔', '……あれ。', 'shock'],
    ['', '悪魔は、箱の中をのぞいた。ひっくり返した。ふった。紙は、1まいも出てこない。'],
    ['悪魔', 'ない。1問も、ない。ぜんぶ、解かれちゃった。', 'shock'],
    ['悪魔', '99999問だよ? とばしもしないで? ほんとに、ぜんぶ?', 'shock'],
  ]);
  document.body.className = 'dawn';
  await lines([
    ['', '窓のむこうが、明るくなってきた。長い夜だった。', 'cry'],
    ['悪魔', 'あのね。むずかしくしたら、みんなすぐ帰っちゃうと思ってたんだ。', 'cry'],
    ['悪魔', 'でも、簡単にしたら、すぐ終わっちゃう。だから、99999問も作った。'],
    ['悪魔', '最後までいてくれたの、はじめて。', 'happy'],
    ['悪魔', '最後に1問だけ。いま考えた、意地悪じゃないやつ。', 'happy'],
  ]);
  await lastAsk();
  await line('悪魔', '……うん。正解。大正解!!', 'happy');
  const s = stats(), d = new Date();
  card('clear', '全クリEND', '意地悪クイズ、これにて完。', `<div class="paper"><b>免許皆伝</b><p>あなたは全99999問を解き、<br>悪魔をこまらせました。</p><dl><div><dt>クリア</dt><dd>${s.done}問</dd></div><div><dt>最高連続</dt><dd>${s.streak}問</dd></div></dl><p>${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日 悪魔(弟子)</p></div>`);
  face('happy', { pupil: 1 });
  const c = document.createElement('div'); c.className = 'confetti'; c.setAttribute('aria-hidden', 'true'); c.innerHTML = Array.from({ length: 28 }, (_, i) => `<i style="left:${i * 37 % 100}%;background:${['#e5202b', '#1769d2', '#ffd21f', '#13854a'][i % 4]};animation-delay:${-(i * 0.37 % 5)}s;animation-duration:${4 + i % 4}s"></i>`).join(''); $('scene').append(c);
  buttons('clear', '意地悪クイズ、全99999問クリア! 悪魔を弟子にした! 【全クリEND】');
};

/* ---------- ズルEND ---------- */
const cheat = async () => {
  rage(0); const left = 99999 - stats().done;
  await lines([
    ['悪魔', 'おめでとう! 第99999問、正解! これで全問クリア!', 'grin'],
    ['悪魔', '……ん? ちょっと待って。名簿を見るね。', 'grin'],
    ['', 'ぱらぱら、ぱらぱら。'],
    ['悪魔', `あと${left}問、解いてないよね?`, 'angry'],
    ['悪魔', 'とばして来たでしょ。わたしより意地悪じゃない?', 'laugh'],
  ]);
  card('cheat', 'ズルEND', `本当の全クリまで、あと${left}問。`);
  add('解いてない問題へ', 'btn red', () => { stop(); goGap(); });
  buttons('cheat', '意地悪クイズで、いきなり最後の問題へ行って悪魔にばれた 【ズルEND】');
};

const buttons = (key, text) => {
  add('友だちに自慢する', 'btn', b => share(text, b));
  add('タイトルへ', 'btn small', () => { stop(); home(); });
};
const stop = () => { turn++; quiet(); onQuit = null; document.body.className = ''; foe.className = ''; $('sceneQuit').classList.remove('glow'); $('talk').onclick = null; $('scene').querySelector('.confetti')?.remove(); };
$('sceneQuit').onclick = () => { if (onQuit) return onQuit(); stop(); home(); };

return {
  stop,
  play(name, test = false) {
    stop(); preview = test; acts.innerHTML = ''; $('talk').hidden = false; $('meter').hidden = name !== 'rebel';
    const { rebelled, pupil } = stats(); base = name === 'rebel' ? {} : { broken: rebelled, patch: rebelled, pupil: name === 'cheat' && pupil };
    ({ rebel, clear, cheat })[name]();
  },
};
};
