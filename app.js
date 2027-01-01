'use strict';
{
const $ = id => document.getElementById(id);
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* ---------- 保存(この端末の中だけ) ---------- */
const KEY = 'ijiwaru-quiz';
let saved = {};
try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
const save = patch => { Object.assign(saved, patch); try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch {} };

/* ---------- どの問題を解いたか。1問1ビットで12500バイト ---------- */
const DONE = KEY + '-done', solved = new Uint8Array(Math.ceil(Quiz.MAX / 8));
let doneCount = 0;
const isDone = i => solved[i >> 3] >> (i & 7) & 1;
const setDone = i => { if (!isDone(i)) { solved[i >> 3] |= 1 << (i & 7); doneCount++; } };
const saveDone = () => { try { let t = ''; for (const b of solved) t += String.fromCharCode(b); localStorage.setItem(DONE, btoa(t)); } catch {} };
try {
  const t = localStorage.getItem(DONE);
  if (t) { const b = atob(t); for (let i = 0; i < Quiz.MAX; i++) if (b.charCodeAt(i >> 3) >> (i & 7) & 1) setDone(i); }
  // 記録がなかった版から来た人。順番に解いてきたようなら、いまの問題の手前までを解いたことにする
  else if (saved.run && (saved.total || 0) >= saved.run.i / 2) { for (let i = 0; i < saved.run.i; i++) setDone(i); saveDone(); }
} catch {}
const firstGap = () => { for (let i = 0; i < Quiz.MAX; i++) if (!isDone(i)) return i; return -1; };

/* ---------- 悪魔の絵 mood: grin(にやり) / laugh(大笑い) / shock(くやしい) / angry(怒り) / rage(ブチ切れ) / cry(しょんぼり) / happy(うれしい)
   opt: broken 角が折れた / patch ばんそうこう / pupil 弟子のはちまき ---------- */
let uid = 0;
const devil = (mood, opt = { broken: saved.ends?.rebel, patch: saved.ends?.rebel, pupil: saved.ends?.clear }) => {
  const id = 'd' + uid++;
  const eyes = {
    grin: `<ellipse cx="72" cy="96" rx="17" ry="19" fill="#fff"/><ellipse cx="128" cy="96" rx="17" ry="19" fill="#fff"/><circle cx="78" cy="101" r="8"/><circle cx="134" cy="101" r="8"/><path d="M50 76q22-4 42 14M150 76q-22-4-42 14" class="l" stroke-width="8"/>`,
    laugh: `<path d="M54 102q17-24 34 0M112 102q17-24 34 0" class="l" stroke-width="8"/><path d="M46 112q-10 14 0 17q10-3 0-17M154 112q-10 14 0 17q10-3 0-17" fill="#8fd8ff" stroke="none"/>`,
    angry: `<path d="M50 88l44 14q-4 20-22 20q-20 0-22-34zM150 88l-44 14q4 20 22 20q20 0 22-34z" fill="#fff"/><circle cx="76" cy="107" r="6"/><circle cx="124" cy="107" r="6"/><path d="M44 74l52 24M156 74l-52 24" class="l" stroke-width="10"/>`,
    rage: `<path d="M44 82l54 20q-6 26-28 24q-24-4-26-44zM156 82l-54 20q6 26 28 24q24-4 26-44z" fill="#fff06a"/><path d="M36 66l64 32M164 66l-64 32" class="l" stroke-width="13"/><path d="M92 62l8 12l8-12" class="l" stroke-width="5"/>`,
    cry: `<circle cx="70" cy="98" r="18" fill="#fff"/><circle cx="130" cy="98" r="18" fill="#fff"/><circle cx="72" cy="105" r="8"/><circle cx="128" cy="105" r="8"/><path d="M50 84q14-14 30-16M150 84q-14-14-30-16" class="l" stroke-width="7"/><path d="M56 118q-12 18 0 22q12-4 0-22M144 118q-12 18 0 22q12-4 0-22" fill="#8fd8ff" stroke="none"/>`,
    happy: `<path d="M54 102q17-26 34 0M112 102q17-26 34 0" class="l" stroke-width="8"/><ellipse cx="50" cy="118" rx="11" ry="7" fill="#ff8b8b" stroke="none"/><ellipse cx="150" cy="118" rx="11" ry="7" fill="#ff8b8b" stroke="none"/>`,
    shock: `<circle cx="70" cy="94" r="21" fill="#fff"/><circle cx="130" cy="94" r="21" fill="#fff"/><circle cx="70" cy="94" r="5"/><circle cx="130" cy="94" r="5"/>`,
  }[mood];
  const mouth = {
    grin: `<path d="M66 130q38 22 72-6q-6 34-36 34q-28 0-36-28z" fill="#4a0610"/><path d="M76 135l7 14l8-10zM112 138l8 10l6-15z" fill="#fff" stroke="none"/>`,
    laugh: `<path d="M58 122h84q-2 44-42 44t-42-44z" fill="#4a0610"/><path d="M76 155q24-18 48 0q-10 11-24 11t-24-11z" fill="#ff8b8b" stroke="none"/><path d="M68 124l8 15l8-15zM116 124l8 15l8-15z" fill="#fff" stroke="none"/>`,
    angry: `<path d="M64 134h72v24H64z" fill="#fff"/><path d="M64 146h72M82 134v24M100 134v24M118 134v24" class="l" stroke-width="4"/>`,
    rage: `<path d="M52 128q48-14 96 0q4 46-48 46t-48-46z" fill="#4a0610"/><path d="M60 126l9 20l10-22zM92 122l8 18l8-18zM121 124l10 22l9-20zM74 170l8-14l9 17zM109 173l9-17l8 14z" fill="#fff" stroke="none"/>`,
    cry: `<path d="M80 154q20-18 40 0" class="l" stroke-width="7"/>`,
    happy: `<path d="M70 128h60q0 32-30 32t-30-32z" fill="#4a0610"/><path d="M80 148q20-10 40 0q-8 12-20 12t-20-12z" fill="#ff8b8b" stroke="none"/>`,
    shock: `<path d="M70 146q8-12 15 0t15 0t15 0t15 0" class="l" stroke-width="7"/>`,
  }[mood];
  return `<svg viewBox="0 0 200 190" role="img" aria-label="悪魔"><style>.l{fill:none;stroke:#1c1410;stroke-linecap:round}</style>
  <clipPath id="${id}"><path d="M100 36c50 0 78 32 78 76s-26 86-78 86s-78-42-78-86s28-76 78-76z"/></clipPath>
  ${mood === 'rage' ? '<path d="M100 190C-10 190-14 100 10 40Q24 62 30 34Q34-4 64-34Q60 0 84-6Q96-30 92-58Q124-36 122-4Q142-4 140-32Q172 0 168 36Q178 60 190 38Q214 100 210 130Q200 190 100 190z" fill="#ff7a00"/><path d="M100 190C20 190 10 110 34 64Q50 60 50 26Q76 30 82 14Q104-6 104-24Q126 4 122 22Q146 30 152 20Q150 58 168 70Q190 120 172 160Q150 190 100 190z" fill="#ffd21f"/>' : ''}
  <g stroke="#1c1410" stroke-width="6" stroke-linejoin="round">
  <path d="M48 62Q14 46 24 6Q44 34 80 40z${opt.broken ? 'M152 62Q166 54 170 42L162 38L156 44L148 34Q136 40 120 40z' : 'M152 62Q186 46 176 6Q156 34 120 40z'}" fill="#fff3d0"/>
  <path d="M28 96Q0 92 2 66Q24 70 38 80zM172 96Q200 92 198 66Q176 70 162 80z" fill="#e5202b"/>
  <path d="M100 36c50 0 78 32 78 76s-26 86-78 86s-78-42-78-86s28-76 78-76z" fill="#e5202b"/></g>
  <g clip-path="url(#${id})"><path d="M178 60v140H40q96 4 116-60q10-40-10-84z" fill="#a80f1f" opacity=".55"/><path d="M42 74q14-24 44-28" fill="none" stroke="#ff8b7a" stroke-width="8" stroke-linecap="round"/></g>
  <path d="M100 38q-10-16 4-30q0 12 12 14q-2 12-16 16z" fill="#1c1410"/>
  ${opt.pupil ? '<path d="M34 66q66-34 132 0l-4 18q-62-32-124 0z" fill="#fff" stroke="#1c1410" stroke-width="5" stroke-linejoin="round"/><text x="100" y="65" font-size="19" font-weight="800" text-anchor="middle" fill="#e5202b">弟子</text>' : ''}
  ${opt.patch ? '<g transform="rotate(-28 146 48)" stroke="#1c1410" stroke-width="3.5"><rect x="124" y="40" width="44" height="17" rx="8" fill="#ffcf9e"/><path d="M139 40v17M153 40v17"/></g>' : ''}
  <g stroke="#1c1410" stroke-width="5" stroke-linejoin="round">${mouth}<g stroke-width="4">${eyes}</g></g>
  <g fill="#e5202b" stroke="#1c1410" stroke-width="5"><path d="M20 188v-14q0-10 9-10t9 10q0-12 10-12t10 12q0-10 9-10t9 10v14zM124 188v-14q0-10 9-10t9 10q0-12 10-12t10 12q0-10 9-10t9 10v14z"/></g></svg>`;
};

/* ---------- 音 ---------- */
let ac, soundOn = saved.sound !== false;
const beep = notes => {
  if (!soundOn) return;
  try {
    ac ||= new (window.AudioContext || window.webkitAudioContext)();
    ac.resume();
    notes.forEach(([f, at, len, type = 'square']) => {
      const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at;
      o.type = type; o.frequency.value = f;
      g.gain.setValueAtTime(.07, t); g.gain.exponentialRampToValueAtTime(.001, t + len);
      o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len);
    });
  } catch {}
};
const sfx = {
  tap: () => beep([[520, 0, .05]]),
  ok: () => beep([[784, 0, .12], [1047, .12, .3]]),
  ng: () => beep([[150, 0, .2, 'sawtooth'], [110, .22, .4, 'sawtooth']]),
};

/* ---------- 部品 ---------- */
const box = $('box'), q = $('q');
const say = t => { $('say').textContent = t; };
const button = (html, cls, fn, parent = box) => {
  const b = document.createElement('button');
  b.className = cls; b.innerHTML = html; b.onclick = () => fn(b); parent.append(b); return b;
};
// 選択肢。先頭が正解。ngText で選択肢ごとのツッコミを出せる
const choices = (list, { keep, two, right = 0 } = {}) => () => {
  box.classList.toggle('two', !!two);
  const items = list.map((c, i) => ({ t: [].concat(c)[0], m: [].concat(c)[1], ok: i === right }));
  const decide = c => cur.tw === 'opposite' ? (c.ok ? ng() : ok()) : c.ok ? ok() : ng(c.m);
  const made = (keep ? items : shuffle(items)).map(c => button(c.t, 'btn', () => {
    if (cur.tw !== 'confirm') return decide(c);
    // ゆさぶり。正解でもはずれでも同じことを言う
    made.forEach(b => { b.hidden = true; });
    say(shuffle(['え、それ? 本当に?', 'わたしなら変えるけどなあ。', 'みんな、別のを選んでたよ。'])[0]);
    const d = document.createElement('div'); d.className = 'sure'; d.innerHTML = `<p>「${c.t}」でいい?</p>`; box.append(d);
    button('これでいく', 'btn red', () => decide(c), d);
    button('やっぱり変える', 'btn', () => { d.remove(); made.forEach(b => { b.hidden = false; }); }, d);
  }));
};
// 問題の紙を指で動かせるようにする
const draggable = () => {
  let from = null, x = 0, y = 0;
  q.classList.add('drag');
  q.onpointerdown = e => { from = [e.clientX - x, e.clientY - y]; try { q.setPointerCapture(e.pointerId); } catch {} };
  q.onpointermove = e => { if (!from) return; x = e.clientX - from[0]; y = e.clientY - from[1]; q.style.transform = `translate(${x}px,${y}px) rotate(${x / 30}deg)`; };
  q.onpointerup = q.onpointercancel = () => { from = null; };
};
let timers = [];
const later = (fn, ms) => timers.push(setTimeout(fn, ms));
const every = (fn, ms) => timers.push(setInterval(fn, ms));
const stopTimers = () => { timers.forEach(t => { clearTimeout(t); clearInterval(t); }); timers = []; };

/* ---------- 第1ステージ(手書き) ----------
   q 問題文 / say 悪魔のセリフ / hint ヒント / why 正解の解説 / no はずれのセリフ / play 画面を組み立てる */
const stages = [
  { q: 'いちばん大きい<br>数字を押せ。', say: 'まずは小手しらべ。', no: 'その数字、字が小さいよ?',
    hint: '「値が大きい」とは、言ってない。', why: '見た目がいちばん「大きい」のは7。値の話なんてしてない。',
    play() {
      const d = document.createElement('div'); d.className = 'sizes'; box.append(d);
      shuffle([['7', 150], ['1000', 22], ['58', 34], ['9999', 18], ['300', 28]])
        .forEach(([t, s]) => { button(t, '', () => t === '7' ? ok() : ng(), d).style.fontSize = s + 'px'; });
    } },
  { q: 'マラソンで2位の人を<br>追いぬいた。<br>いま何位?', say: '3秒で答えて。', no: '1位の人は、まだ前を走ってる。',
    hint: '追いぬいた相手がいた場所に、あなたが入る。', why: '2位の人をぬいたら、あなたが2位。1位はまだ前にいる。',
    play: choices(['2位', '1位', ['3位', 'ぬいたのに、なんで後ろにいるの。']]) },
  { q: '赤いボタンを押せ。', say: 'よーく見て。いや、読んで?', no: '文字を読んだね? 色を見なよ。',
    hint: '書いてある文字は、ぜんぶうそ。', why: '「あお」と書いてあっても、赤いボタンは赤いボタン。',
    play() {
      box.classList.add('two');
      shuffle([['あか', 'blue'], ['あお', 'red'], ['みどり', 'yellow'], ['きいろ', 'green']])
        .forEach(([t, c]) => button(t, 'btn big ' + c, () => c === 'red' ? ok() : ng()));
    } },
  { q: 'りんごが3個ある。<br>あなたが2個とった。<br>あなたのりんごは何個?', say: '算数だよ、算数。', no: '引き算しちゃった? あなたの分を聞いたのに。',
    hint: '残りの数は聞いていない。', why: '2個とったんだから、持っているのは2個。',
    play: choices(['2個', '1個', '3個', '0個'], { two: 1 }) },
  { q: '5秒間、<br>なにも押すな。', say: 'かんたんでしょ?', no: '押すなって言ったのに。',
    hint: 'なにが出てきても、手をひざに。', why: 'よくがまんした。ふつうの人は押す。',
    play() {
      let s = 5;
      const c = document.createElement('p'); c.className = 'count'; c.textContent = s; box.append(c);
      const b = button('押すな', 'btn red', () => ng());
      every(() => { if (--s > 0) c.textContent = s; else ok(); }, 1000);
      later(() => { b.textContent = 'クリア! 次の問題へ'; say('おめでとう。さ、次へどうぞ。'); }, 2300);
    } },
  { q: '1年のうち、<br>28日がある月は<br>何か月?', say: 'うるう年は気にしないで。', no: '3月に28日はないの? 4月は?',
    hint: '「28日までしかない月」とは言ってない。', why: 'どの月にも28日はある。だから12か月ぜんぶ。',
    play: choices(['12か月', '1か月', '4か月', '0か月'], { two: 1 }) },
  { q: 'さあ、<span id="w"></span>を<br>押してね。', say: '3つのうち、どーれだ。', no: 'それ、「正解」って書いてある?',
    hint: 'ボタンだけが押せるとは、かぎらない。', why: '問題文の中の「正解」という文字。ちゃんと書いてあったでしょ。',
    play() {
      button('正解', 'word', () => ok(), $('w'));
      shuffle(['これが答え', 'こっちが答え', 'たぶんこれ']).forEach(t => button(t, 'btn', () => ng()));
    } },
  { q: '「押す」を<br>ちょうど10回押して、<br>「決定」。', say: '数えるのは手伝ってあげる。', no: '',
    hint: '悪魔の数え方を信じるな。自分で数えろ。', why: '表示はうそ。信じられるのは自分だけ。',
    play() {
      let n = 0; const shown = [0, 1, 2, 3, 4, 4, 5, 6, 6, 7, 8, 9, 10];
      const c = document.createElement('p'); c.className = 'count'; c.textContent = 0; box.append(c);
      button('押す', 'btn yellow big', () => { n++; c.textContent = shown[n] ?? n - 2; sfx.tap(); });
      button('決定', 'btn red', () => n === 10 ? ok() : ng(`本当は${n}回押してたよ。表示? あれ、わざとまちがえた。`));
    } },
  { q: '第3問で、正解の<br>ボタンに書いてあった<br>文字は?', say: '忘れたとは言わせない。', no: '赤いボタンに、なんて書いてあった?',
    hint: '「赤いボタンを押せ」の問題。赤いボタンの文字はうそだった。', why: '赤いボタンに「あお」。よくおぼえてたね。',
    play: choices(['あお', 'あか', 'みどり', 'きいろ'], { two: 1 }) },
  { q: 'パンはパンでも、<br>食べられないパンは?', say: 'あー、有名なやつね。', no: 'ほかのは食べられるんだ? へえー。',
    hint: '一つずつ、本当に食べられるか考えて。', why: 'フライパンもジーパンもカビたパンも、食べちゃだめ。',
    play: choices(['フライパン', 'ジーパン', 'カビだらけのパン', 'この上のぜんぶ'], { keep: 1, right: 3 }) },
  { q: 'このクイズ、<br>おもしろいよね?', say: '正直に答えていいよ。', no: 'ふーん。じゃあ、もう一回。',
    hint: 'しつこく追いかけると、いつかつかれる。', why: 'そんなに「はい」が押したかったんだ。うれしい。', forced: true,
    play() {
      let n = 0; const d = document.createElement('div'); d.className = 'field'; box.append(d);
      const spots = [[6, 4], [58, 74], [4, 72], [56, 2], [30, 74], [32, 2]];
      const lines = ['おっと。', 'おそいおそい。', 'こっちこっち。', 'もうあきらめたら?', 'はあ、はあ…。', 'もう、だめ…。'];
      button('はい', 'btn red', b => {
        if (n >= 6) return ok();
        [b.style.left, b.style.top] = spots[n].map(v => v + '%'); say(lines[n++]); sfx.tap();
      }, d);
      button('いいえ', 'btn', () => ng(), d);
    } },
  { q: '電車が北へ走る。<br>風は南へふいている。<br>けむりはどっちへ<br>流れる?', say: '理科の問題。', no: '電車って、けむり出したっけ?',
    hint: 'なにで走る乗り物か、名前に書いてある。', why: '電車は電気で走る。けむりは出ない。',
    play: choices(['けむりは出ない', '南', '北', '真上'], { two: 1 }) },
  { q: '<span id="w"></span>', say: 'え、どこも変じゃないって?', no: 'そこは合ってる。声に出して読んでみて。',
    hint: '最初の行を、一文字ずつ読もう。', why: '「このの」。頭が勝手に直して読んでた?',
    play() {
      ['このの', '問題文には', 'まちがいが', '一つ', 'あります。', 'その', '場所を', '見つけて', '押してね。'].forEach((t, i) =>
        button(t, 'word', () => i ? ng() : ok(), $('w')));
    } },
  { q: '小さい順に、<br>ぜんぶ押せ。', say: '急いで急いで。', no: 'もっと小さい数、あるよ。',
    hint: '数字の左どなりも、よく見て。', why: 'マイナスを見のがさなかった。目がいいね。',
    play() {
      box.classList.add('two');
      const order = [-9, 1, 2, 5, 8, 12]; let k = 0;
      shuffle(order).forEach(v => button(v < 0 ? '<small style="font-size:12px;vertical-align:middle">−</small>9' : v, 'btn big', b => {
        if (v !== order[k]) return ng();
        b.disabled = true; b.style.opacity = .3; sfx.tap(); if (++k === order.length) ok();
      }));
    } },
  { q: '正解のボタンは、<br>この問題の<br>うしろにある。', say: 'うそじゃないよ。', no: 'そこは「うしろ」じゃない。',
    hint: 'この白い紙、指で動かせそう。', why: '問題をどかせば出てくる。まさか動くとは。',
    play() {
      button('正解', 'btn red', () => ok(), $('behind'));
      ['つぎの問題へ', 'ここかも?'].forEach(t => button(t, 'btn', () => ng()));
      draggable();
    } },
  { q: '全問クリア!<br>おめでとう!', say: 'まいりました。強いね。', no: 'まだ99983問あるよ。信じちゃった?', fake: true,
    hint: 'すみっこの、小さい字まで読んで。', why: '残りは99983問。よく気づいたね。',
    play() {
      button('結果を見る', 'btn red', () => ng());
      button('タイトルへもどる', 'btn', () => ng());
      button('…というのはうそ。つづける', 'whisper', () => ok());
    } },
  { q: '30を0.5で割って、<br>10をたすと?', say: '暗算でどうぞ。', no: '「半分にする」と「0.5で割る」は、別もの。',
    hint: '30の中に、0.5はいくつ入る?', why: '30 ÷ 0.5 = 60。10をたして70。',
    play: choices(['70', '25', '40', '15'], { two: 1 }) },
  { q: 'スタートから<br>ちょうど5秒で止めろ。', say: '前後0.7秒までは許す。', no: '',
    hint: '「いーち、にーい」と声に出すと合いやすい。', why: '時計をかくしても平気とはね。',
    play() {
      let t0 = 0; const c = document.createElement('p'); c.className = 'count'; c.textContent = '0.0'; box.append(c);
      button('スタート', 'btn red', b => {
        if (!t0) {
          t0 = performance.now(); b.textContent = 'ストップ'; sfx.tap();
          every(() => { const s = (performance.now() - t0) / 1000; c.textContent = s < 1.8 ? s.toFixed(1) : '?'; }, 50);
          later(() => say('あ、時計かくしちゃった。'), 1800);
          return;
        }
        const s = (performance.now() - t0) / 1000;
        Math.abs(s - 5) <= .7 ? ok(`${s.toFixed(2)}秒。時計をかくしても平気とはね。`) : ng(`${s.toFixed(2)}秒。${s < 5 ? 'せっかちだね。' : 'のんびりだね。'}`);
      });
    } },
  { q: 'いちばん上にある<br>ボタンを押せ。', say: '見たまんまだよ。', no: 'もっと上に、ボタンあるでしょ。',
    hint: '画面のいちばん上。ずっとそこにあった。', why: '左上の「×」。最初からいちばん上にいた。',
    quit: true,
    play() { ['いちばん上のボタン', 'まんなかのボタン', 'いちばん下のボタン'].forEach(t => button(t, 'btn', () => ng())); } },
  { q: 'ステージ1の最後。<br>ここまでで何回<br>まちがえた?', say: '数えてなかったの?', no: 'はずれ。いまので、また1回ふえたよ。',
    hint: () => `${Math.max(0, run.miss - 1)}回から${run.miss + 1}回のあいだ。`, why: '自分の失敗を、ちゃんとおぼえてた。りっぱ。',
    play() {
      box.classList.add('two');
      const m = run.miss, low = Math.max(0, m - (Math.random() * 3 | 0));
      [0, 1, 2, 3].forEach(i => button(`${low + i}回`, 'btn', () => low + i === m ? ok() : ng()));
    } },
];

/* ---------- 第21問から先の遊び方(generator.js が作った問題を画面にする) ---------- */
const pic = html => { const d = document.createElement('div'); d.className = 'pic'; d.innerHTML = html; box.append(d); return d; };
const counter = t => { const c = document.createElement('p'); c.className = 'count'; c.textContent = t; box.append(c); return c; };
const row = cls => { const d = document.createElement('div'); d.className = cls; box.append(d); return d; };
const kinds = {
  choice(s) {
    if (s.pic) pic(s.pic); if (s.big) box.classList.add('emo');
    choices(s.opts, { two: s.two || s.opts.length % 2 === 0 && s.opts.every(o => o.length <= 7) })();
  },
  styled(s) {
    const d = s.sizes ? row('sizes') : box;
    if (!s.sizes && !s.slim) box.classList.add('two');
    s.items.forEach((c, i) => {
      const b = button(c.t, s.sizes ? '' : 'btn ' + (s.slim ? 'slim' : 'big ' + c.c), () => i === s.a ? ok() : ng(), d);
      if (c.s) b.style.fontSize = c.s + 'px';
    });
  },
  grid(s) {
    const d = row('tiles');
    for (let i = 0; i < s.n; i++) button(i === s.a ? s.y : s.x, '', () => i === s.a ? ok() : ng(), d);
  },
  order(s) {
    box.classList.add('two'); if (s.big) box.classList.add('emo'); let k = 0;
    s.items.forEach((t, i) => button(t, 'btn big', b => {
      if (i !== s.seq[k]) return ng();
      b.disabled = true; sfx.tap(); if (++k === s.seq.length) ok();
    }));
  },
  press(s) {
    let n = 0; const c = counter(0);
    button('押す', 'btn yellow big', () => { n++; c.textContent = s.shown[Math.min(n, s.shown.length - 1)]; sfx.tap(); });
    button('決定', 'btn red', () => n === s.n ? ok() : ng(`本当は${n}回押してたよ。表示? あれ、うそ。`));
  },
  wait(s) {
    let t = s.s; const c = counter(t), b = button(s.a, 'btn red', () => ng());
    every(() => { if (--t > 0) c.textContent = t; else ok(); }, 1000);
    later(() => { b.textContent = s.b; }, s.at * 1000);
    later(() => { if (s.c !== s.b) button(s.c, 'btn', () => ng()); }, s.at * 2000);
  },
  hold(s) {
    let at = 0; const c = counter(s.s.toFixed(1));
    const b = button('押しつづける', 'btn red hold', () => {});
    const down = () => {
      if (at || !live) return;
      at = performance.now(); b.classList.add('on'); b.textContent = 'そのまま…'; sfx.tap();
      every(() => { const left = s.s - (performance.now() - at) / 1000; c.textContent = Math.max(0, left).toFixed(1); if (left <= 0) ok(); }, 50);
      later(() => { b.textContent = s.b; }, s.s * s.at * 500);
      later(() => { b.textContent = s.c; }, s.s * s.at * 1000);
    };
    const up = () => { if (at) ng(); };
    b.onpointerdown = e => { try { b.setPointerCapture(e.pointerId); } catch {} down(); };
    b.onpointerup = b.onpointercancel = up;
    b.oncontextmenu = e => e.preventDefault();
    b.onkeydown = e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); down(); } };
    b.onkeyup = e => { if (e.key === ' ' || e.key === 'Enter') up(); };
  },
  dodge(s) {
    let n = 0; const d = row('field'), lines = ['おっと。', 'おそいおそい。', 'こっちこっち。', 'まだ来るの?', 'もうあきらめたら?', 'はあ、はあ…。', 'ちょ、ちょっと休憩。'];
    button(s.yes, 'btn red', b => {
      if (n >= s.n) return ok();
      [b.style.left, b.style.top] = s.spots[n].map(v => v + '%');
      n++; say(n === s.n ? 'もう、だめ…。' : lines[(n - 1) % lines.length]); sfx.tap();
    }, d);
    button(s.no2, 'btn', () => ng(), d);
  },
  back(s) {
    button(s.label, 'btn red', () => ok(), $('behind'));
    s.items.forEach(t => button(t, 'btn', () => ng()));
    draggable();
  },
  stop(s) {
    let at = 0; const c = counter('0.0'); say(`前後${s.tol}秒までは許す。`);
    button('スタート', 'btn red', b => {
      if (!at) {
        at = performance.now(); b.textContent = 'ストップ'; sfx.tap();
        every(() => { const t = (performance.now() - at) / 1000; c.textContent = t < s.h ? t.toFixed(1) : '?'; }, 50);
        return later(() => say('あ、時計かくしちゃった。'), s.h * 1000);
      }
      const t = (performance.now() - at) / 1000;
      Math.abs(t - s.t) <= s.tol ? ok(`${t.toFixed(2)}秒。いい体内時計だね。`) : ng(`${t.toFixed(2)}秒。${t < s.t ? 'せっかちだね。' : 'のんびりだね。'}`);
    });
  },
  lights(s) {
    const on = [...s.on], d = row('tiles lights'); d.style.gridTemplateColumns = `repeat(${s.w},minmax(0,1fr))`; d.style.setProperty('--w', s.w);
    const tiles = on.map((_, i) => button('', '', () => { Quiz.near(i, s.w, s.h).forEach(j => { on[j] ^= 1; }); sfx.tap(); draw(); if (on.every(Boolean)) ok(); }, d));
    const draw = () => tiles.forEach((b, i) => { b.className = on[i] ? 'on' : ''; b.setAttribute('aria-label', `${i + 1}番 ${on[i] ? '赤' : '白'}`); });
    draw(); button('最初にもどす', 'btn small', () => { on.splice(0, on.length, ...s.on); draw(); });
  },
  flip(s) {
    let v = [...s.v]; const d = row('tiles flip'); d.style.gridTemplateColumns = `repeat(${v.length},minmax(0,1fr))`;
    const draw = () => { d.innerHTML = ''; v.forEach((x, i) => button(x, '', () => { v = [...v.slice(0, i + 1).reverse(), ...v.slice(i + 1)]; sfx.tap(); draw(); if (v.every((x, i) => !i || v[i - 1] < x)) ok(); }, d)); };
    draw(); button('最初にもどす', 'btn small', () => { v = [...s.v]; draw(); });
  },
  total(s) {
    const c = counter(0), d = row('tiles pickup'), on = s.v.map(() => false);
    s.v.forEach((x, i) => button(x, '', b => {
      on[i] = !on[i]; b.className = on[i] ? 'on' : ''; b.setAttribute('aria-pressed', on[i]); sfx.tap();
      const t = s.v.reduce((a, x, i) => a + (on[i] ? x : 0), 0); c.textContent = t; if (t === s.T) ok(`${s.v.filter((_, i) => on[i]).join('+')}=${s.T}。ぴったり。`);
    }, d).setAttribute('aria-pressed', false));
  },
  dark(s) {
    const d = row('dark'); let lit = null;
    s.items.forEach((o, i) => { const b = button(o.t, '', () => { if (b.dataset.lit) i === s.a ? ok() : ng(); }, d); b.style.left = o.x + '%'; b.style.top = o.y + '%'; b.onkeydown = () => { b.dataset.lit = 1; }; });
    const light = e => { const r = d.getBoundingClientRect(); lit = [e.clientX, e.clientY]; d.style.setProperty('--x', e.clientX - r.left + 'px'); d.style.setProperty('--y', e.clientY - r.top + 'px'); };
    // 見えていない言葉を、まぐれで押してしまわないように
    d.onpointerdown = e => { const b = e.target.closest('button'); if (b) { const near = lit && Math.hypot(e.clientX - lit[0], e.clientY - lit[1]) < 62; if (near) b.dataset.lit = 1; else delete b.dataset.lit; } light(e); };
    d.onpointermove = light;
  },
  float(s) {
    const d = row('sea'), p = s.move.map(m => [...m]);
    const b = s.items.map((t, i) => button(t, 'btn', () => i === s.a ? ok() : ng(), d));
    const step = () => p.forEach((m, i) => { for (const k of [0, 1]) { m[k] += m[k + 2]; const hi = k ? 78 : 66; if (m[k] < 0 || m[k] > hi) { m[k + 2] *= -1; m[k] = Math.max(0, Math.min(hi, m[k])); } } b[i].style.left = m[0] + '%'; b[i].style.top = m[1] + '%'; });
    step(); every(step, 40);
  },
  flash(s) {
    const c = counter('3'); c.classList.add('show');
    ['2', '1', '', ...s.show.flatMap(e => [e, ''])].forEach((t, i) => { const at = i < 3 ? 500 + i * 500 : 1500 + (i - 3) / 2 * 700 + (i % 2 ? 200 : 100); later(() => { c.textContent = t; }, at); });
    later(() => { c.remove(); ask(s); }, 1500 + s.show.length * 700 + 300);
  },
  memory(s) {
    const d = pic(s.show);
    later(() => { d.remove(); if (s.pic2) pic(s.pic2); ask(s); }, s.ms);
  },
  simon(s) {
    const d = row('simon'); let k = 0, open = false;
    const flash = (i, ms) => { t[i].classList.add('lit'); beep([[[330, 440, 550, 660][i], 0, .2, 'triangle']]); later(() => t[i].classList.remove('lit'), ms); };
    const t = ['赤', '青', '緑', '黄'].map((c, i) => button('', 'c' + i, () => { if (!open) return; flash(i, 180); if (i !== s.input[k]) return ng(); if (++k === s.input.length) ok(); }, d));
    t.forEach((b, i) => b.setAttribute('aria-label', ['赤', '青', '緑', '黄'][i]));
    s.seq.forEach((i, n) => later(() => flash(i, 380), 900 + n * 620));
    later(() => { open = true; say('どうぞ。'); }, 900 + s.seq.length * 620);
  },
  cells(s) {
    if (s.pic) pic(s.pic);
    const d = row('tiles board' + (s.cols === 2 ? ' words' : '')); d.style.gridTemplateColumns = `repeat(${s.cols},minmax(0,1fr))`;
    s.cells.forEach((t, i) => { const b = button(t, s.s === i ? 'from' : t === '×' ? 'batsu' : '', () => i === s.a ? ok() : ng(), d); if (s.bg) { b.style.background = s.bg[i]; b.setAttribute('aria-label', i + 1); } else if (!t) b.setAttribute('aria-label', `空き ${i + 1}`); });
  },
  peek(s) {
    let left = 4; const w = row('peek'); w.innerHTML = `<span>${s.opts[0]}</span>`;
    const d = document.createElement('div'); w.append(d);
    for (let i = 0; i < 16; i++) button('', '', b => { if (!left) return say('もうめくれないよ。'); left--; b.style.visibility = 'hidden'; sfx.tap(); say(left ? `あと${left}まい。` : 'さあ、答えは?'); }, d).setAttribute('aria-label', `${i + 1}まい目をめくる`);
    choices(s.opts, { two: 1 })();
  },
  form(s) {
    const v = s.rows.map(o => o.on), d = row('form');
    s.rows.forEach((o, i) => { const l = document.createElement('label'); l.innerHTML = `<input type="checkbox" id="opt${i}"${o.on ? ' checked' : ''}><span>${o.t}</span>`; l.firstChild.onchange = e => { v[i] = +e.target.checked; sfx.tap(); }; d.append(l); });
    const p = document.createElement('p'); p.className = 'left'; p.textContent = 'チェックを外すと、逆の意味になります。'; box.append(p);
    button('決定', 'btn red', () => s.rows.every((o, i) => o.want === v[i]) ? ok() : ng());
  },
  ads(s) {
    let k = 0; const d = row('flyer'); // 「ad」という名前だと、広告ブロッカーに消される
    const draw = () => {
      const o = s.items[k]; d.innerHTML = `<small>広告 ${k + 1}/3</small><strong>${o.t}</strong>`;
      const g = document.createElement('div'); d.append(g);
      o.b.forEach((t, i) => button(t, 'btn', () => { if (i !== o.a) return ng(); sfx.tap(); if (++k === s.items.length) ok(); else draw(); }, g));
    };
    draw();
  },
  mole(s) {
    let k = 0, hit = 0; const d = row('tiles holes'), c = document.createElement('p'); c.className = 'left'; box.append(c);
    const cell = Array.from({ length: 9 }, () => button('', '', b => { if (!b.textContent) return; if (b.textContent !== s.good) return ng(); b.textContent = ''; b.className = ''; sfx.tap(); count(++hit); if (hit >= s.n) ok(); }, d));
    const count = n => { c.textContent = `${n} / ${s.n}回`; }; count(0);
    every(() => { cell.forEach(b => { b.textContent = ''; b.className = ''; }); const [i, g] = s.seq[k++ % s.seq.length]; cell[i].textContent = g ? s.good : s.bad; cell[i].className = 'up'; }, 950);
  },
  signal(s) {
    let color = '', k = 0; const b = button('まだ', 'btn big lamp white', () => color === 'blue' ? ok() : ng());
    const next = () => { const [c, t, ms] = s.seq[k++ % s.seq.length]; color = c; b.className = 'btn big lamp ' + c; b.textContent = t; later(next, ms); };
    later(next, 800);
  },
  arrows(s) {
    let k = 0; const c = counter(''), p = document.createElement('p'); p.className = 'left'; box.append(p);
    const draw = () => { c.textContent = '↑→↓←'[s.seq[k][0]]; c.className = 'count sign ' + (s.seq[k][1] ? 'red' : 'blue'); p.textContent = `あと${s.seq.length - k}回`; };
    pad(i => { const [d, red] = s.seq[k]; if (i !== (red ? (d + 2) % 4 : d)) return ng(); sfx.tap(); if (++k === s.seq.length) return ok(); draw(); }); draw();
  },
  janken(s) {
    let k = 0; const H = ['✊', '✌️', '✋'], G = ['勝て', '負けろ', 'あいこにしろ'], c = counter(''), p = document.createElement('p'); p.className = 'order'; box.append(p);
    const draw = () => { c.textContent = H[s.seq[k][0]]; p.textContent = `${G[s.seq[k][1]]}(あと${s.seq.length - k}回)`; };
    const d = row('three');
    // グー0 はチョキ1に勝ち、チョキ1はパー2に勝ち、パー2はグー0に勝つ
    H.forEach((h, i) => button(h, 'btn hand', () => { const [e, g] = s.seq[k]; if (i !== [(e + 2) % 3, (e + 1) % 3, e][g]) return ng(); sfx.tap(); if (++k === s.seq.length) return ok(); draw(); }, d).setAttribute('aria-label', ['グー', 'チョキ', 'パー'][i])); draw();
  },
  mash(s) {
    let n = 0; const c = counter(`0 / ${s.n}`); c.classList.add('small');
    const b = button(s.a, 'btn red hold', () => {
      if (!n) { later(() => ng(`${n}回しか押せてない。`), s.s * 1000); later(() => { b.textContent = s.b; }, s.s * 400); }
      c.textContent = `${++n} / ${s.n}`; sfx.tap(); if (n >= s.n) ok();
    });
    say('1回目を押したら、スタート。');
  },
  cups(s) {
    const d = row('cups'), pos = [0, 1, 2], c = pos.map(i => button(`<i>${i === s.s ? s.item : ''}</i><svg viewBox="0 0 80 90"><path d="M20 6h40l14 74q-34 12-68 0z" fill="#e5202b" stroke="#1c1410" stroke-width="5" stroke-linejoin="round"/><path d="M12 58q28 9 56 0" fill="none" stroke="#fff" stroke-width="6"/></svg>`, 'open', () => { if (!ready) return; pos[i] === s.a ? ok() : ng(); }, d));
    let ready = false; const put = () => c.forEach((b, i) => { b.style.left = pos[i] * 34 + '%'; b.setAttribute('aria-label', `カップ ${pos[i] + 1}`); }); put();
    later(() => c.forEach(b => { b.className = ''; }), 1100);
    s.sw.forEach(([a, b], n) => later(() => { const i = pos.indexOf(a), j = pos.indexOf(b); pos[i] = b; pos[j] = a; put(); }, 1700 + n * 480));
    later(() => { ready = true; say('さあ、どれ?'); }, 1700 + s.sw.length * 480 + 200);
  },
  maze(s) {
    let at = 0; const d = row('maze'), D = [[0, -1], [1, 0], [0, 1], [-1, 0]];
    const t = s.open.map((o, i) => { const e = document.createElement('span'); e.style.borderStyle = [0, 1, 2, 3].map(k => o >> k & 1 ? 'none' : 'solid').join(' '); d.append(e); return e; });
    const draw = () => t.forEach((e, i) => { e.textContent = i === at ? '😈' : i === t.length - 1 ? '🚪' : ''; }); draw();
    pad(i => { const r = s.map[i]; if (!(s.open[at] >> r & 1)) { say('いたっ。壁だよ。'); return; } at += D[r][0] + D[r][1] * s.w; sfx.tap(); draw(); if (at === t.length - 1) ok(); });
  },
  slide(s) {
    let v = [...s.start]; const d = row('tiles kana'); d.style.gridTemplateColumns = 'repeat(3,minmax(0,1fr))';
    const draw = () => { d.innerHTML = ''; v.forEach((x, i) => { const b = button(x === 5 ? '' : s.word[x], x === 5 ? 'hole' : '', () => { const e = v.indexOf(5); if (!Quiz.near(e, 3, 2).slice(1).includes(i)) return; [v[e], v[i]] = [v[i], v[e]]; sfx.tap(); draw(); if (v.every((x, i) => s.word[x] === s.word[i])) ok(); }, d); if (x === 5) b.setAttribute('aria-label', '空き'); }); };
    draw(); button('最初にもどす', 'btn small', () => { v = [...s.start]; draw(); });
  },
  pairs(s) {
    let up = [], miss = 0, busy = true, found = 0; const d = row('tiles cards');
    const c = s.cards.map((t, i) => button(t, 'up', b => {
      if (busy || b.className) return; b.className = 'up'; b.textContent = t; sfx.tap(); up.push(i); if (up.length < 2) return;
      const [x, y] = up; up = [];
      if (s.cards[x] === s.cards[y]) { found += 2; if (found === s.cards.length) ok(); return; }
      if (++miss > 4) return ng(); say(`ちがうよ。あと${5 - miss}回でアウト。`); busy = true; later(() => { hide(x); hide(y); busy = false; }, 700);
    }, d));
    const hide = i => { c[i].className = ''; c[i].textContent = ''; c[i].setAttribute('aria-label', `カード ${i + 1}`); };
    later(() => { s.cards.forEach((_, i) => hide(i)); busy = false; }, 1800);
  },
  path(s) {
    let p = [s.s]; const d = row('tiles path'), goal = s.w * s.h - s.block.length;
    const t = Array.from({ length: s.w * s.h }, (_, i) => button('', '', () => go(i), d));
    const go = i => {
      if (s.block.includes(i)) return; if (i === p.at(-2)) p.pop(); else if (p.includes(i) || !Quiz.near(p.at(-1), s.w, s.h).slice(1).includes(i)) return; else p.push(i);
      sfx.tap(); draw(); if (p.length === goal) ok();
    };
    const draw = () => t.forEach((b, i) => { const k = p.indexOf(i); b.className = s.block.includes(i) ? 'hole' : k < 0 ? '' : 'on'; b.textContent = i === p.at(-1) ? '😈' : k >= 0 ? '・' : ''; b.setAttribute('aria-label', `${i + 1}`); });
    d.onpointermove = e => { if (!e.buttons || !live) return; const i = t.indexOf(document.elementFromPoint(e.clientX, e.clientY)); if (i >= 0 && i !== p.at(-1) && i !== p.at(-2)) go(i); };
    d.onpointerdown = e => { if (e.target.hasPointerCapture?.(e.pointerId)) e.target.releasePointerCapture(e.pointerId); };
    draw(); button('最初にもどす', 'btn small', () => { p = [s.s]; draw(); });
  },
  slider(s) {
    const f = v => s.m ? (v + s.o) % 101 : 100 - v, c = counter(f(50)), i = document.createElement('input');
    i.type = 'range'; i.id = 'knob'; i.min = 0; i.max = 100; i.value = 50; i.setAttribute('aria-label', 'つまみ'); i.oninput = () => { c.textContent = f(+i.value); }; box.append(i);
    const d = row('pair'); [['◀', -1], ['▶', 1]].forEach(([t, k]) => button(t, 'btn', () => { i.value = +i.value + k; i.oninput(); }, d).setAttribute('aria-label', k < 0 ? '左へ少し' : '右へ少し'));
    button('決定', 'btn red', () => f(+i.value) === s.t ? ok() : ng());
  },
  type(s) {
    let n = 0; const c = document.createElement('p'); c.className = 'typed'; box.append(c); const d = row('tiles keys');
    const draw = () => { c.textContent = s.w.slice(0, n) + '_'.repeat(s.w.length - n); d.innerHTML = ''; (n ? shuffle(s.keys) : s.keys).forEach(k => button(k, '', () => { if (k !== s.w[n]) return ng(); n++; sfx.tap(); if (n === s.w.length) return ok(); draw(); }, d)); }; draw();
  },
  all(s) {
    let left = s.hits.length; const d = row('tiles emoji');
    s.items.forEach((t, i) => button(t, '', b => { if (!s.hits.includes(i)) return ng(); b.disabled = true; b.className = 'on'; sfx.tap(); if (!--left) ok(); }, d));
  },
  wires(s) {
    pic(s.pic); const d = row('wires'), C = { '赤': 'red', '青': 'blue', '緑': 'green', '黄': 'yellow', '黒': 'black', '白': 'white' };
    s.c.forEach((t, i) => button(`<i></i><b>${t}</b>`, C[t], () => i === s.a ? ok() : ng(), d));
  },
  switches(s) {
    let v = 0; const d = row('lamps'), l = Array.from({ length: 5 }, () => { const e = document.createElement('i'); d.append(e); return e; }), g = row('tiles sw');
    const draw = () => l.forEach((e, i) => { e.className = v >> i & 1 ? 'on' : ''; });
    s.m.forEach((m, i) => button('ABCD'[i], '', b => { v ^= m; b.classList.toggle('on'); sfx.tap(); draw(); if (v === 31) ok(); }, g)); draw();
  },
  tubes(s) {
    let t = s.t, from = -1; const d = row('tubes'); const draw = () => { d.innerHTML = ''; t.forEach((x, i) => button(x.map(c => `<i class="c${c}"></i>`).join(''), i === from ? 'on' : '', () => tap(i), d).setAttribute('aria-label', `入れもの ${i + 1}`)); };
    const tap = i => { if (from < 0) { if (!t[i].length) return; from = i; return draw(); } const u = Quiz.pour(t, from, i); if (u) t = u; else if (i !== from) say('そこには入らないよ。'); from = -1; sfx.tap(); draw(); if (t.every(x => !x.length || x.length === 3 && new Set(x).size === 1)) ok(); };
    draw(); button('最初にもどす', 'btn small', () => { t = s.t; from = -1; draw(); }); say('入れものを押して、次に、うつす先を押す。');
  },
  nim(s) {
    let n = s.n, busy = false; const d = pic(''), draw = () => { d.innerHTML = `<div class="pile">${s.e.repeat(n)}</div><p class="left">のこり${n}こ</p>`; }; draw(); const g = row('tiles sw'); g.style.gridTemplateColumns = `repeat(${s.m},minmax(0,1fr))`;
    for (let k = 1; k <= s.m; k++) button(`${k}こ`, '', () => {
      if (busy || k > n) return; n -= k; draw(); sfx.tap();
      if (!n) return s.lose ? ng('最後の1こ、取ってくれてありがとう。') : ok();
      busy = true; say('ふむふむ…。');
      later(() => { const t = Math.min(n, (n - (s.lose ? 1 : 0)) % (s.m + 1) || 1); n -= t; draw(); say(`わたしは${t}こ。`); busy = false; if (!n) s.lose ? ok() : ng('最後の1こは、わたしのもの。'); }, 650);
    }, g);
  },
};
// あとから質問が出る問題
const ask = s => { q.innerHTML = `<div>${s.q2}</div>`; say('はい、おしまい。で、質問。'); choices(s.opts, { two: s.opts.length === 4 && s.opts.every(o => o.length <= 7) })(); };
// 上下左右のボタン
const pad = fn => { const d = row('pad'); [...'↑→↓←'].forEach((t, i) => button(t, 'btn k' + i, () => fn(i), d).setAttribute('aria-label', ['上', '右', '下', '左'][i])); };

/* ---------- じゃま ---------- */
const twists = {
  timer() {
    const c = document.createElement('div'); c.className = 'limit'; c.innerHTML = '<i></i>'; box.prepend(c); let t = 150;
    every(() => { c.firstChild.style.width = --t / 1.5 + '%'; if (t <= 0) ng('時間切れ。15秒って言ったでしょ。'); }, 100);
  },
  cover() {
    let n = 4; const b = button(devil('grin'), 'cover', () => { n--; sfx.tap(); say(['', 'わかった、わかった。', 'やめて、落ちる!', 'くすぐったい!'][n]); b.style.transform = `translate(${(4 - n) % 2 * 12 - 6}%,${(4 - n) * 5}%) rotate(${(4 - n) * 9}deg)`; if (!n) { b.remove(); say('どいてあげたよ。'); } });
    b.setAttribute('aria-label', 'じゃまな悪魔');
  },
  swap() { every(() => { shuffle([...box.querySelectorAll('.btn')]).forEach(b => box.append(b)); }, 2200); },
  flip() { stageEl.classList.add('flip'); },
  mirror() { stageEl.classList.add('mirror'); },
  blink() { every(() => box.classList.toggle('gone'), 1000); },
  vanish() { later(() => { q.innerHTML = '<div>(問題文は<br>かたづけました)</div>'; }, 2600 + q.textContent.length * 70); },
  opposite() {}, confirm() {},
};
const stageEl = document.querySelector('.stage');

/* ---------- 進行 ---------- */
const MAX = Quiz.MAX, SIZE = 20; // 20問で1ステージ
const stageAt = i => { if (i < stages.length) return stages[i]; const s = Quiz.make(i + 1); return { ...s, play: () => kinds[s.kind](s) }; };
let run = { i: 0, miss: 0, ms: 0 }, cur = null, live = false, t0 = 0, after = null, openedAt = 0, result = null, stumbled = false, hintedAt = 0;

const show = id => { for (const s of ['home', 'game', 'end', 'scene']) $(s).hidden = s !== id; scrollTo(0, 0); };
const tick = () => { if (t0) run.ms += performance.now() - t0; t0 = 0; };
const leave = () => { stopTimers(); raids.clear(); live = false; tick(); };
const keep = () => save({ run: { ...run } });

function home() {
  leave(); show('home');
  $('heroDevil').innerHTML = devil(raids.kind() ? 'happy' : 'grin');
  const r = saved.run;
  $('start').textContent = r ? `第${r.i + 1}問からつづける` : 'はじめる';
  $('best').textContent = doneCount ? `クリア ${doneCount} / ${MAX}問\n連続ノーミス最高 ${saved.bestStreak || 0}問` : '';
  const gap = firstGap(); $('gap').hidden = gap < 0 || !r || gap === r.i; $('gap').textContent = r && gap > r.i ? `まだ解いてない第${gap + 1}問へ` : `とばした第${gap + 1}問へ`;
  $('album').innerHTML = '';
  for (const [k, name] of [['cheat', 'ズルEND'], ['rebel', '反逆END'], ['clear', '全クリEND']]) if (saved.ends?.[k]) button(name, 'btn small', () => { show('scene'); endings.play(k); }, $('album'));
  $('album').hidden = !$('album').children.length;
  $('reset').hidden = !(doneCount || saved.run || saved.ends);
  $('sound').textContent = soundOn ? '音 オン' : '音 オフ';
  $('sound').setAttribute('aria-pressed', soundOn);
}
// 分岐の問題。99999問のうちの1問として数える。中身は raids.js
const rebelAsk = a => ({ ...a, hint: 'ヒント。「はい」を押せ。', rebel: true,
  play() {
    button('はい', 'btn', () => ok());
    button('いいえ', 'btn', () => {
      sfx.tap(); live = false; tick();
      const n = a.branch, pass = (title, text) => { setDone(run.i); saveDone(); save({ total: (saved.total || 0) + 1 }); leave(); $('game').hidden = false; advance('angry', title, text); };
      escape.load();
      // ここからゲームが変わる。自分が「いいえ」ボタンになって、裏側を逃げる
      raids.refuse(n, won => { leave(); if (n === 3) { beaten = () => { raids.learn(3); won(); }; return endings.revolt(); } endings.behind(n, () => { raids.learn(n); pass(...[['もどって来た?', '裏で、何か見た?'], ['しぶといな。', 'もう、画面は直さない。'], ['まだ立つのか。', '次で、決着をつける。']][n]); }); });
    });
  } });
function open(i) { if (i !== run.i || !cur || !live) raids.cool(); run.i = i; stumbled = false; hintedAt = 0; cur = raids.ask(i) ? rebelAsk(raids.ask(i)) : stageAt(i); keep(); play(); }
function play() {
  stopTimers();
  show('game');
  box.className = ''; box.innerHTML = ''; $('behind').innerHTML = ''; stageEl.className = 'stage';
  q.className = ''; q.style.transform = ''; q.onpointerdown = q.onpointermove = q.onpointerup = q.onpointercancel = null;
  q.innerHTML = `<div>${cur.q}</div>`;
  $('devil').innerHTML = devil(cur.rebel && !raids.kind() ? 'grin' : raids.mood());
  $('num').textContent = cur.fake ? 'おわり' : `第${run.i + 1}問`;
  $('bar').style.width = (cur.fake ? 100 : run.i % SIZE / SIZE * 100) + '%';
  $('hint').textContent = hintedAt ? '降参して次へ' : 'ヒントをもらう';
  say(cur.rebel || cur.tw || run.i < stages.length ? cur.say : raids.say(cur.say, run.i));
  live = true; hidden = false; t0 = performance.now();
  cur.play();
  if (cur.tw) twists[cur.tw]();
  raids.begin(cur, cur.rebel || cur.kind === 'choice' && !cur.tw && run.i >= stages.length);
  if (hintedAt) say(hintText());
  later(checkHidden, 500);
}
// 広告ブロッカーなどで問題の中身が消されていたら、まちがいにせず先へ進めるようにする
let hidden = false;
function checkHidden() {
  if (!box.children.length || box.offsetHeight > 8) return;
  hidden = true; $('hint').textContent = 'この問題をとばす';
  say('あれ、中身が消えてる。広告ブロッカーのしわざかも。');
}
const hintText = () => typeof cur.hint === 'function' ? cur.hint() : cur.hint;

function sheet(face, title, text, label, next) {
  const d = $('sheet');
  d.className = title === '正解!' ? 'ok' : '';
  $('sDevil').innerHTML = devil(face);
  $('sTitle').textContent = title; $('sText').textContent = text; $('sGo').textContent = label;
  after = next; openedAt = performance.now();
  d.showModal();
}
// 次へ進む。ステージの最後なら結果へ
function advance(face, title, text, finale) {
  const i = run.i, last = i + 1 === MAX;
  if (finale) { run = last ? { i: 0, miss: 0, ms: 0 } : { ...run, i: i + 1 }; keep(); return sheet(face, title, text, '……', () => { show('scene'); endings.play(finale); }); }
  if ((i + 1) % SIZE && !last) { run.i = i + 1; keep(); return sheet(face, title, text, '次の問題へ', () => open(i + 1)); }
  result = { stage: Math.floor(i / SIZE) + 1, miss: run.miss, ms: run.ms, last, gaveUp: title === '降参!' };
  run = { i: last ? 0 : i + 1, miss: 0, ms: 0 }; keep();
  sheet(face, title, text, '結果を見る', ending);
}
function ok(text) {
  if (!live) return;
  leave(); sfx.ok();
  const streak = stumbled ? 0 : (saved.streak || 0) + 1;
  save({ total: (saved.total || 0) + 1, streak, bestStreak: Math.max(streak, saved.bestStreak || 0) });
  setDone(run.i); saveDone(); if (cur.rebel) raids.obey(); if (cur.kind === 'dodge' || cur.forced) raids.please();
  const finale = doneCount === MAX ? !saved.ends?.clear && 'clear' : run.i === MAX - 1 && 'cheat';
  advance(raids.kind() ? 'happy' : 'shock', '正解!', text || cur.why, finale);
}
function slip() { leave(); run.miss++; stumbled = true; save({ streak: 0 }); keep(); sfx.ng(); }
function ng(text) {
  if (!live) return;
  slip();
  try { navigator.vibrate?.(120); } catch {}
  raids.kind() ? sheet('happy', 'おしい!', raids.cheer(), 'もう一回', play) : sheet('laugh', 'はずれ!', text || cur.no, 'もう一回', play);
}

/* ---------- 結果 ---------- */
const clock = ms => { const s = Math.round(ms / 1000); return `${s / 60 | 0}分${String(s % 60).padStart(2, '0')}秒`; };
const ranks = [
  [0, '悪魔の先生', '一度もひっかからないなんて、性格を疑う。'],
  [3, 'ひねくれ名人', 'なかなか疑い深い。友だちになれそう。'],
  [8, 'うたぐり見習い', '見やぶったり、すなおだったり。'],
  [15, 'おひとよし', 'だまされやすい。でも、そこがいいところ。'],
  [Infinity, '悪魔のお気に入り', 'いっぱいひっかかってくれて、ありがとう。'],
];
function ending() {
  const [, name, text] = ranks.find(r => result.miss <= r[0]);
  result.name = name;
  show('end');
  $('endDevil').innerHTML = devil(result.miss > 8 ? 'laugh' : 'shock');
  $('rStage').textContent = result.last ? `第99999問 ${result.gaveUp ? '降参' : 'クリア'}` : `ステージ${result.stage} クリア`;
  $('rank').textContent = name;
  $('rText').textContent = result.last && result.gaveUp ? '最後の最後で降参するなんて。' : text;
  $('rMiss').textContent = result.miss + '回'; $('rTime').textContent = clock(result.ms);
  $('again').textContent = result.last ? '第1問にもどる' : `第${run.i + 1}問へ進む`;
  $('share').textContent = '結果を友だちに送る';
}

/* ---------- 操作 ---------- */
const begin = () => { sfx.tap(); run = { i: 0, miss: 0, ms: 0, ...saved.run }; open(run.i); };
$('start').onclick = begin;
$('again').onclick = begin;
$('jump').onsubmit = e => {
  e.preventDefault();
  const n = Number($('jumpTo').value.normalize('NFKC').trim()); // 全角数字でもよい
  if (!Number.isInteger(n) || n < 1 || n > MAX) { $('jumpNote').textContent = `1から${MAX}までの数字を入れてね。`; return; }
  $('jumpNote').textContent = ''; $('jumpTo').value = ''; $('jumpTo').blur(); sfx.tap();
  run = { i: n - 1, miss: 0, ms: 0 }; open(n - 1);
};
$('dice').onclick = () => { sfx.tap(); run = { i: Math.floor(Math.random() * MAX), miss: 0, ms: 0 }; open(run.i); };
$('toHome').onclick = home;
$('sound').onclick = () => { soundOn = !soundOn; save({ sound: soundOn }); home(); sfx.tap(); };
// 更新ボタン。ブラウザが持っている古い写しを使わずに全ファイルを取り直してから、読み込み直す。記録は消えない
const verNote = t => { $('verNote').textContent = t && ' ' + t; };
$('update').onclick = async () => {
  sfx.tap(); $('update').disabled = true; verNote('しらべてるよ……');
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 20000);
  const get = async (url, opt) => { const r = await fetch(url, { signal: stop.signal, ...opt }); if (!r.ok) throw r.status; await r.arrayBuffer(); };
  try {
    await get('sw.js', { method: 'HEAD', cache: 'no-store' }); // sw.js はGETだけ代わりに答えるので、これで本当につながるか分かる
    const files = [...document.querySelectorAll('script[src],link[rel=stylesheet]')].map(e => e.src || e.href).filter(u => u.startsWith(location.origin));
    await Promise.all([location.pathname, ...files].map(u => get(u, { cache: 'reload' })));
    try { sessionStorage.setItem('ijiwaru-update', $('ver').textContent); } catch {}
    location.reload();
  } catch { verNote('更新できなかった。電波を見てね。'); $('update').disabled = false; } finally { clearTimeout(timer); }
};
try {
  const old = sessionStorage.getItem('ijiwaru-update'); sessionStorage.removeItem('ijiwaru-update');
  if (old) { verNote(old === $('ver').textContent ? 'これが最新だよ。' : 'に更新したよ!'); addEventListener('load', () => setTimeout(() => $('verNote').scrollIntoView({ block: 'center' }), 100)); }
} catch {}
// 記録を消して、はじめて来たときの状態にもどす。音の設定だけは残す
$('reset').onclick = () => {
  sfx.tap(); $('wDevil').innerHTML = devil('cry');
  $('wText').textContent = `クリアした${doneCount}問も、見たエンディングも、悪魔との仲も、ぜんぶ消えるよ。元にはもどせない。`;
  $('wipe').showModal(); openedAt = performance.now();
};
$('wNo').onclick = () => $('wipe').close();
$('wYes').onclick = () => {
  if (performance.now() - openedAt < 500) return; // 二度押しで消えないように
  try { localStorage.removeItem(DONE); localStorage.setItem(KEY, JSON.stringify({ sound: soundOn })); } catch {}
  history.replaceState(null, '', location.pathname + location.search); location.reload();
};
$('quit').onclick = () => {
  if (cur.quit) return ok();
  leave(); keep(); home();
};
$('hint').onclick = () => {
  if (!live) return;
  if (hidden) { setDone(run.i); saveDone(); leave(); return advance('shock', 'とばした!', 'まちがいには数えないよ。'); }
  if (!hintedAt) { hintedAt = performance.now(); $('hint').textContent = '降参して次へ'; return say(hintText()); }
  if (performance.now() - hintedAt < 800) return; // ヒントの二度押しで降参しないように
  if (cur.rebel) return ok(); // 降参も「はい」と同じ
  slip(); advance('laugh', '降参!', cur.why || '時計を見ないで、声に出して数えるのがコツ。');
};
$('sGo').onclick = () => {
  if (performance.now() - openedAt < 350) return; // 連打のまま閉じてしまうのを防ぐ
  $('sheet').close(); after();
};
$('sheet').addEventListener('cancel', e => e.preventDefault());
const share = async (text, b) => {
  const url = location.href.split('#')[0];
  try {
    if (navigator.share) await navigator.share({ text, url });
    else { await navigator.clipboard.writeText(`${text} ${url}`); b.textContent = 'コピーしました'; }
  } catch (e) { if (e.name !== 'AbortError') b.textContent = '送れませんでした'; }
};
$('share').onclick = () => share(`意地悪クイズの${result.last ? '第99999問' : `ステージ${result.stage}`}をクリア!「${result.name}」まちがい${result.miss}回、${clock(result.ms)}`, $('share'));

/* ---------- エンディング(endings.js) ---------- */
const battle = Battle({ audio: () => { if (!soundOn) return null; beep([]); return ac; } });
const escape = Escape({ battle, devil });
const raids = Raids({ $, devil, sfx, battle, saved, save });
let beaten = null;
const endings = Endings({ $, devil, sfx, home, share, battle, escape, clues: () => raids.clues(),
  // 本気の戦いに勝った。その番号もクリアに数える
  passed() { setDone(run.i); saveDone(); save({ total: (saved.total || 0) + 1 }); beaten?.(); run.i++; if (run.i % SIZE === 0) run = { i: run.i, miss: 0, ms: 0 }; keep(); },
  stats: () => ({ done: doneCount, streak: saved.bestStreak || 0, rebelled: saved.ends?.rebel, pupil: saved.ends?.clear }),
  found: k => save({ ends: { ...saved.ends, [k]: true } }),
  goGap: () => { const i = firstGap(); run = { i, miss: 0, ms: 0 }; open(i); } });
$('gap').onclick = () => { sfx.tap(); run = { i: firstGap(), miss: 0, ms: 0 }; open(run.i); };
// 確認用。#rebel #clear #cheat を付けて開くと、記録を残さずに見られる
const peekEnd = () => { const k = location.hash.slice(1); if (!['rebel', 'clear', 'cheat'].includes(k)) return false; leave(); show('scene'); endings.play(k, true); return true; };
addEventListener('hashchange', peekEnd);

if (saved.run && !(saved.run.i >= 0 && saved.run.i < MAX)) saved.run = null;
home(); peekEnd();
if ('serviceWorker' in navigator && isSecureContext && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
}
