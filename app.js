'use strict';
{
const $ = id => document.getElementById(id);
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* ---------- 保存(この端末の中だけ) ---------- */
const KEY = 'ijiwaru-quiz';
let saved = {};
try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
const save = patch => { Object.assign(saved, patch); try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch {} };

/* ---------- 悪魔の絵 mood: grin(にやり) / laugh(大笑い) / shock(くやしい) ---------- */
let uid = 0;
const devil = mood => {
  const id = 'd' + uid++;
  const eyes = {
    grin: `<ellipse cx="72" cy="96" rx="17" ry="19" fill="#fff"/><ellipse cx="128" cy="96" rx="17" ry="19" fill="#fff"/><circle cx="78" cy="101" r="8"/><circle cx="134" cy="101" r="8"/><path d="M50 76q22-4 42 14M150 76q-22-4-42 14" class="l" stroke-width="8"/>`,
    laugh: `<path d="M54 102q17-24 34 0M112 102q17-24 34 0" class="l" stroke-width="8"/><path d="M46 112q-10 14 0 17q10-3 0-17M154 112q-10 14 0 17q10-3 0-17" fill="#8fd8ff" stroke="none"/>`,
    shock: `<circle cx="70" cy="94" r="21" fill="#fff"/><circle cx="130" cy="94" r="21" fill="#fff"/><circle cx="70" cy="94" r="5"/><circle cx="130" cy="94" r="5"/>`,
  }[mood];
  const mouth = {
    grin: `<path d="M66 130q38 22 72-6q-6 34-36 34q-28 0-36-28z" fill="#4a0610"/><path d="M76 135l7 14l8-10zM112 138l8 10l6-15z" fill="#fff" stroke="none"/>`,
    laugh: `<path d="M58 122h84q-2 44-42 44t-42-44z" fill="#4a0610"/><path d="M76 155q24-18 48 0q-10 11-24 11t-24-11z" fill="#ff8b8b" stroke="none"/><path d="M68 124l8 15l8-15zM116 124l8 15l8-15z" fill="#fff" stroke="none"/>`,
    shock: `<path d="M70 146q8-12 15 0t15 0t15 0t15 0" class="l" stroke-width="7"/>`,
  }[mood];
  return `<svg viewBox="0 0 200 190" role="img" aria-label="悪魔"><style>.l{fill:none;stroke:#1c1410;stroke-linecap:round}</style>
  <clipPath id="${id}"><path d="M100 36c50 0 78 32 78 76s-26 86-78 86s-78-42-78-86s28-76 78-76z"/></clipPath>
  <g stroke="#1c1410" stroke-width="6" stroke-linejoin="round">
  <path d="M48 62Q14 46 24 6Q44 34 80 40zM152 62Q186 46 176 6Q156 34 120 40z" fill="#fff3d0"/>
  <path d="M28 96Q0 92 2 66Q24 70 38 80zM172 96Q200 92 198 66Q176 70 162 80z" fill="#e5202b"/>
  <path d="M100 36c50 0 78 32 78 76s-26 86-78 86s-78-42-78-86s28-76 78-76z" fill="#e5202b"/></g>
  <g clip-path="url(#${id})"><path d="M178 60v140H40q96 4 116-60q10-40-10-84z" fill="#a80f1f" opacity=".55"/><path d="M42 74q14-24 44-28" fill="none" stroke="#ff8b7a" stroke-width="8" stroke-linecap="round"/></g>
  <path d="M100 38q-10-16 4-30q0 12 12 14q-2 12-16 16z" fill="#1c1410"/>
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
  (keep ? items : shuffle(items)).forEach(c => button(c.t, 'btn', () => c.ok ? ok() : ng(c.m)));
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
    hint: 'しつこく追いかけると、いつかつかれる。', why: 'そんなに「はい」が押したかったんだ。うれしい。',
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
    if (s.pic) pic(s.pic);
    choices(s.opts, { two: s.opts.length % 2 === 0 && s.opts.every(o => o.length <= 7) })();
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
    box.classList.add('two'); let k = 0;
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
  memory(s) {
    const c = counter(s.show); c.classList.add('ink-' + s.c);
    later(() => {
      c.remove(); q.innerHTML = `<div>${s.q2}</div>`; say('はい、おしまい。で、質問。');
      choices(s.opts, { two: s.opts.length === 4 })();
    }, 3000);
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
  steps(s) {
    let v = 0, left = s.x + s.y; const c = counter(0), p = document.createElement('p'); p.className = 'left'; box.append(p);
    const draw = () => { c.textContent = String(v).replace('-', '−'); p.textContent = `あと${left}回`; };
    const add = d => { v += d; left--; sfx.tap(); draw(); if (v === s.T) ok(); else if (!left) ng(`${String(v).replace('-', '−')}になって、もう押せない。`); };
    draw(); const d = row('pair');
    button('+' + s.a, 'btn red big', () => add(s.a), d); button('−' + s.b, 'btn blue big', () => add(-s.b), d);
    button('最初にもどす', 'btn small', () => { v = 0; left = s.x + s.y; draw(); });
  },
};

/* ---------- 進行 ---------- */
const MAX = Quiz.MAX, SIZE = 20; // 20問で1ステージ
const stageAt = i => { if (i < stages.length) return stages[i]; const s = Quiz.make(i + 1); return { ...s, play: () => kinds[s.kind](s) }; };
let run = { i: 0, miss: 0, ms: 0 }, cur = null, live = false, t0 = 0, after = null, openedAt = 0, result = null, stumbled = false, hintedAt = 0;

const show = id => { for (const s of ['home', 'game', 'end']) $(s).hidden = s !== id; scrollTo(0, 0); };
const tick = () => { if (t0) run.ms += performance.now() - t0; t0 = 0; };
const leave = () => { stopTimers(); live = false; tick(); };
const keep = () => save({ run: { ...run } });

function home() {
  leave(); show('home');
  $('heroDevil').innerHTML = devil('grin');
  const r = saved.run;
  $('start').textContent = r ? `第${r.i + 1}問からつづける` : 'はじめる';
  $('best').textContent = saved.total ? `これまでの正解 ${saved.total}問 / 連続ノーミス最高 ${saved.bestStreak || 0}問` : '';
  $('sound').textContent = soundOn ? '音 オン' : '音 オフ';
  $('sound').setAttribute('aria-pressed', soundOn);
}
function open(i) { run.i = i; stumbled = false; hintedAt = 0; cur = stageAt(i); keep(); play(); }
function play() {
  stopTimers();
  show('game');
  box.className = ''; box.innerHTML = ''; $('behind').innerHTML = '';
  q.className = ''; q.style.transform = ''; q.onpointerdown = q.onpointermove = q.onpointerup = q.onpointercancel = null;
  q.innerHTML = `<div>${cur.q}</div>`;
  $('devil').innerHTML = devil('grin');
  $('num').textContent = cur.fake ? 'おわり' : `第${run.i + 1}問`;
  $('bar').style.width = (cur.fake ? 100 : run.i % SIZE / SIZE * 100) + '%';
  $('hint').textContent = hintedAt ? '降参して次へ' : 'ヒントをもらう';
  say(cur.say);
  live = true; t0 = performance.now();
  cur.play();
  if (hintedAt) say(hintText());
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
function advance(face, title, text) {
  const i = run.i, last = i + 1 === MAX;
  if ((i + 1) % SIZE && !last) { run.i = i + 1; keep(); return sheet(face, title, text, '次の問題へ', () => open(i + 1)); }
  result = { stage: Math.floor(i / SIZE) + 1, miss: run.miss, ms: run.ms, last };
  run = { i: last ? 0 : i + 1, miss: 0, ms: 0 }; keep();
  sheet(face, title, text, '結果を見る', ending);
}
function ok(text) {
  if (!live) return;
  leave(); sfx.ok();
  const streak = stumbled ? 0 : (saved.streak || 0) + 1;
  save({ total: (saved.total || 0) + 1, streak, bestStreak: Math.max(streak, saved.bestStreak || 0) });
  advance('shock', '正解!', text || cur.why);
}
function slip() { leave(); run.miss++; stumbled = true; save({ streak: 0 }); keep(); sfx.ng(); }
function ng(text) {
  if (!live) return;
  slip();
  try { navigator.vibrate?.(120); } catch {}
  sheet('laugh', 'はずれ!', text || cur.no, 'もう一回', play);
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
  $('rStage').textContent = result.last ? '第99999問まで、本当に到達' : `ステージ${result.stage} クリア`;
  $('rank').textContent = name;
  $('rText').textContent = result.last ? 'もう意地悪は残ってない。完敗です。' : text;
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
$('quit').onclick = () => {
  if (cur.quit) return ok();
  leave(); keep(); home();
};
$('hint').onclick = () => {
  if (!live) return;
  if (!hintedAt) { hintedAt = performance.now(); $('hint').textContent = '降参して次へ'; return say(hintText()); }
  if (performance.now() - hintedAt < 800) return; // ヒントの二度押しで降参しないように
  slip(); advance('laugh', '降参!', cur.why || '時計を見ないで、声に出して数えるのがコツ。');
};
$('sGo').onclick = () => {
  if (performance.now() - openedAt < 350) return; // 連打のまま閉じてしまうのを防ぐ
  $('sheet').close(); after();
};
$('sheet').addEventListener('cancel', e => e.preventDefault());
$('share').onclick = async () => {
  const text = `意地悪クイズの${result.last ? '第99999問' : `ステージ${result.stage}`}をクリア!「${result.name}」まちがい${result.miss}回、${clock(result.ms)}`;
  try {
    if (navigator.share) await navigator.share({ text, url: location.href });
    else { await navigator.clipboard.writeText(`${text} ${location.href}`); $('share').textContent = 'コピーしました'; }
  } catch (e) { if (e.name !== 'AbortError') $('share').textContent = '送れませんでした'; }
};

if (saved.run && !(saved.run.i >= 0 && saved.run.i < MAX)) saved.run = null;
home();
if ('serviceWorker' in navigator && isSecureContext && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
}
