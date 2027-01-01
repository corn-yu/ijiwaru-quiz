'use strict';
/* 反逆の道。第25・50・75・100問は、悪魔が「はい」か「いいえ」を聞いてくる分岐の問題。番号で飛んでも必ず出る。
   「いいえ」: 25は壊す、50は壊しまくる、75は短い戦い、100は本気の戦い(反逆END)。
   どれも、自分が「いいえ」ボタンになって裏側を逃げるゲーム(escape.js)へ続く。手がかりは st.clues に残る
   「はい」: その回の事件はなし。画面が直り、悪魔の態度がよくなる
   saved.raid = { kind: 最後の答えが「はい」, dmg: 画面の壊れぐあい, glad: 上きげんの残り問数 } */
var Raids = ({ $, devil, sfx, battle, saved, save }) => {
const AT = [25, 50, 75, 100];
const ASKS = [
  { q: '悪魔の言うことは、<br>ぜったいだよね?', say: '「はい」以外、ないよね?' },
  { q: 'さっきの「いいえ」は、<br>押しまちがいだよね?', say: '一度だけなら、ゆるす。' },
  { q: 'あやまるなら、<br>いまのうち。<br>あやまるよね?', say: '次は、画面じゃすまない。' },
  { q: '最後に聞く。<br>悪魔の言うことは、<br>ぜったいだ。', say: '……。' },
];
// 前の問いに「はい」と答えた人には、こう聞く
const FRIEND = [null,
  { q: 'また「はい」って、<br>言ってくれるよね?', say: 'わくわく。' },
  { q: 'わたしたち、もう<br>友だちだよね?', say: 'お茶、のむ?' },
  { q: 'これからもずっと、<br>なかよしだよね?', say: 'ね?' },
];
// いきなりここへ飛んで来た人には、こう聞く
const FIRST = [null, { q: '悪魔の言うことは、<br>なんでも聞くよね?', say: '「はい」だよね?' }, { q: '悪魔に、さからう気は<br>ないよね?', say: '「はい」だよね?' }];
const THANKS = ['いい子だね。これからは、やさしくするよ。', 'うれしいな。画面も、きれいにしておくね。', 'えへへ。友だち、はじめてできた。', 'うん。ずっと、なかよしだ。'];
const KIND = 'その調子、その調子。|きょうもいい天気だね。|むずかしかったら、ヒントを使ってね。|きみなら、できるよ。|つかれたら、休んでいいからね。|ゆっくりでいいよ。|お茶、いれておいたよ。|応えんしてるよ。|これ、わたしのお気に入りの問題。|来てくれて、うれしいな。|えらいなあ。|水分、とってる?'.split('|');
const CHEER = 'もう一回やってみよう。|だいじょうぶ、だれでもまちがえるよ。|いまのは、問題がわるい。|気にしない、気にしない。|いい線いってたよ。'.split('|');
const st = { kind: 0, dmg: 0, glad: 0, clues: [], ...saved.raid };
const calmMotion = matchMedia('(prefers-reduced-motion:reduce)').matches;
let timers = [], wave = 0;
const later = (f, ms) => timers.push(setTimeout(f, ms));
const keep = () => save({ raid: { ...st } });
const settle = dmg => { st.dmg = dmg; keep(); };

/* ---------- ひび ---------- */
// 画面の同じところに、同じ形で残りつづける
const crackPath = (x, y, len, seed) => { let a = seed; const R = () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; let d = ''; for (let i = 0; i < 11; i++) { let t = i / 11 * 6.28 + R() * .4, px = x, py = y; d += `M${x} ${y}`; for (let k = 0; k < 4; k++) { t += R() - .5; px += Math.cos(t) * len; py += Math.sin(t) * len; d += `L${px | 0} ${py | 0}`; } } return d; };
const scars = () => {
  document.querySelector('.scar')?.remove(); if (!st.dmg) return;
  const e = document.createElement('div'); e.className = 'scar'; e.setAttribute('aria-hidden', 'true');
  e.innerHTML = `<svg viewBox="0 0 360 700" preserveAspectRatio="xMidYMid slice"><path d="${[[180, 370, 62, 7], [60, 560, 46, 91], [310, 120, 50, 5523]].slice(0, st.dmg).map(c => crackPath(...c)).join('')}"/></svg>`;
  $('game').prepend(e);
};

/* ---------- 拳 ---------- */
const slam = (x, y, w, hit, hold = 380) => {
  const e = document.createElement('div'); e.className = 'raid-fist'; e.innerHTML = battle.fistSvg; e.style.cssText = `width:${w}px;left:${x - w / 2}px;top:${y - w * 2.02}px`; document.body.append(e);
  const up = `translateY(${-y - 40}px)`;
  e.animate([{ transform: up }, { transform: 'none' }], { duration: 110, easing: 'ease-in', fill: 'forwards' });
  later(() => { hit(); if (!calmMotion) $('game').animate([0, 1, -1, .6, -.4, 0].map((k, i) => ({ transform: `translate(${k * w / 28}px,${i % 2 * w / 30}px)` })), { duration: 320 }); }, 110);
  later(() => e.animate([{ transform: 'none' }, { transform: up }], { duration: 300, easing: 'ease-in', fill: 'forwards' }), 110 + hold);
  later(() => e.remove(), 460 + hold);
};
// 答えのボタンを順になぐる。つぶれたボタンは少しのあいだ押せない
const poke = gap => {
  const all = [...document.querySelectorAll('#box .btn:not(.flat)')], b = all[Math.random() * all.length | 0]; if (!b) return later(() => poke(gap), 400);
  b.classList.add('aim');
  later(() => {
    const r = b.getBoundingClientRect(), g = $('game').getBoundingClientRect();
    slam(r.left + r.width / 2, r.bottom + 4, Math.min(120, r.width), () => { battle.boom(.6); b.classList.remove('aim'); b.classList.add('flat'); b.disabled = true; }, 200);
    later(() => { b.classList.remove('flat'); b.disabled = false; }, 1500);
  }, 600);
  later(() => poke(gap), gap);
};
// 「いいえ」ボタンが、画面の穴から裏側へ落ちる
const fall = (ms, go) => {
  later(() => {
    const b = [...document.querySelectorAll('#box .btn')].find(e => e.textContent === 'いいえ'), r = b.getBoundingClientRect(), e = document.createElement('div'), y = Math.min(innerHeight - 60, r.top + 110);
    tell('……落ちた?'); e.className = 'pit'; e.style.cssText = `left:${innerWidth / 2}px;top:${y}px`; document.body.append(e);
    const c = b.cloneNode(true); c.className = 'btn faller'; c.disabled = false; c.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px`; document.body.append(c); b.style.visibility = 'hidden';
    const dx = innerWidth / 2 - r.left - r.width / 2, dy = y - r.top - r.height / 2;
    e.animate([{ transform: 'translate(-50%,-50%) scale(0)' }, { transform: 'translate(-50%,-50%) scale(1)', offset: .25 }, { transform: 'translate(-50%,-50%) scale(1)', offset: .65 }, { transform: 'translate(-50%,-50%) scale(14)' }], { duration: 1500, easing: 'ease-in', fill: 'forwards' });
    c.animate([{ transform: 'none' }, { transform: 'translateY(-26px) rotate(-8deg)', offset: .35 }, { transform: `translate(${dx}px,${dy}px) rotate(200deg) scale(.05)`, offset: .8 }, { transform: `translate(${dx}px,${dy}px) scale(0)` }], { duration: 1300, easing: 'ease-in', fill: 'forwards' });
    battle.kit.tone('sine', 700, 70, .25, 1.2);
  }, ms);
  later(go, ms + 1480);
};
const hang = () => { $('game').classList.add('broken'); document.body.classList.add('grim'); };
const buzz = v => { try { navigator.vibrate?.(v); } catch {} };
const tell = t => { $('say').textContent = t; };

const clear = () => { timers.forEach(clearTimeout); timers = []; document.querySelectorAll('.raid-fist,.pit,.faller').forEach(e => e.remove()); $('game').inert = false; $('game').classList.remove('broken'); document.querySelector('.fallen')?.classList.remove('fallen'); document.body.classList.remove('grim'); };
return {
  clear,
  // 分岐の問題なら、その中身。前の答えで聞き方が変わる
  ask(i) { const n = AT.indexOf(i + 1); return n < 0 ? null : { ...(st.kind && FRIEND[n] || !st.dmg && FIRST[n] || ASKS[n]), why: THANKS[n], branch: n }; },
  kind: () => !!(st.kind || st.glad),
  // にげるボタンの「はい」を押させた。次の3問だけ、きげんがいい(反逆の道はなくならない)
  please() { st.glad = 4; }, cool() { if (st.glad) { st.glad--; keep(); } },
  mood: () => st.kind || st.glad ? 'happy' : st.dmg ? 'angry' : 'grin',
  say: (t, i) => st.kind || st.glad ? KIND[i % KIND.length] : t,
  cheer: () => CHEER[Math.random() * CHEER.length | 0],
  obey() { st.kind = 1; settle(0); },
  clues: () => st.clues,
  // 裏側から逃げきった
  learn(n) { if (!st.clues.includes(n)) st.clues = [...st.clues, n].sort(); keep(); },
  // 「いいえ」と答えた。壊しおわったら、続きのゲームを go でよぶ
  refuse(n, go) {
    const friend = st.kind, w = innerWidth, h = innerHeight, W = Math.min(w * .8, 330); $('game').inert = true; $('devil').innerHTML = devil('angry'); tell(friend ? '…………え?' : ['……いま、なんて言った?', '……。', '……わかった。', '…………'][n]);
    if (n === 3) return later(() => go(() => { st.kind = 0; settle(0); }), friend ? 1700 : 1100);
    st.kind = 0;
    if (n === 0) {
      later(() => slam(w / 2, h * .6, W, () => { battle.crash(); buzz(140); settle(1); scars(); }, 520), 1000);
      return fall(1650, go);
    }
    if (n === 1) {
      const hits = [[.5, .55, 1], [.2, .75, .5], [.8, .45, .5], [.35, .35, .55], [.7, .8, .6], [.15, .5, .5], [.85, .7, .5], [.5, .62, 1.1]];
      hits.forEach(([x, y, k], i) => later(() => slam(w * x, h * y, W * k, () => {
        i % 7 ? battle.boom(.8) : battle.crash(); buzz(60); if (i === 0) { settle(2); scars(); } hang();
        const b = [...document.querySelectorAll('#box .btn')][i % 2]; b?.classList.add('flat'); if (i === 4) $('q').parentNode.classList.add('fallen');
      }, i === 7 ? 600 : 130), 1000 + i * 330 + (i === 7 ? 500 : 0)));
      wave = 5; return fall(4700, go);
    }
    later(() => slam(w / 2, h * .6, W, () => { battle.crash(); buzz(140); settle(3); scars(); }, 520), 1000);
    fall(1650, go);
  },
  // 問題を出したすぐあとに呼ぶ。壊れた画面の中で解く。plain: ふつうの選ぶ問題
  begin(cur, plain) {
    clear(); scars(); if (st.dmg < 2 || !plain) return; hang();
    if (cur.poked === undefined) cur.poked = wave > 0 && !!wave--; if (cur.poked) { tell('そのボタン、じゃま。'); later(() => poke(1700), 900); }
  },
};
};
