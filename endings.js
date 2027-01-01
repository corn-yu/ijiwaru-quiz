'use strict';
/* エンディング。rebel=反逆END / clear=全クリEND / cheat=ズルEND
   app.js から部品を受け取って動く。play(名前) で始まる。 */
var Endings = ({ $, devil, sfx, home, share, stats, found, goGap, battle, escape, clues, passed }) => {
const foe = $('foe'), acts = $('acts');
let timers = [], fight = null, preview = false, base = {}; // base は、その物語で悪魔がもともとしているかっこう

/* ---------- 道具 ---------- */
const later = (f, ms) => timers.push(setTimeout(f, ms));
const quiet = () => { timers.forEach(t => { clearTimeout(t); clearInterval(t); }); timers = []; };
const face = (mood, opt) => { foe.innerHTML = devil(mood, { ...base, ...opt }); };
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
  $('talk').hidden = true; acts.innerHTML = `<div class="endcard"><p>エンディング</p><h1>${name}</h1><p>${text}</p>${extra}</div>`;
  if (preview) acts.firstChild.insertAdjacentHTML('beforeend', '<p class="note">お試し表示なので、記録には残りません</p>');
  sfx.ok();
};

/* ---------- 反逆END。ふつうの問題のふり → 画面を壊される → たたかい(battle.js) ---------- */
let fake = null, asked = false; // asked: 問題の途中から始まった
const SHARDS = 5; // 5×5に割る
const smash = done => {
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, layer = document.createElement('div'); layer.className = 'smash'; layer.innerHTML = `<div class="fist">${battle.fistSvg}</div>`;
  document.body.append(layer); const fist = layer.firstChild; fake.inert = true;
  // 1発目。ひびが入る
  fist.animate([{ transform: 'translate(-50%,-110%)' }, { transform: 'translate(-50%,0)' }], { duration: 110, easing: 'ease-in', fill: 'forwards' });
  later(() => {
    battle.crash(); navigator.vibrate?.(120); if (!calm) fake.animate([0, 14, -12, 9, -6, 0].map((x, i) => ({ transform: `translate(${x}px,${i % 2 * 16}px) rotate(${x / 9}deg)` })), { duration: 380 });
    let d = ''; const w = innerWidth, h = innerHeight; for (let i = 0; i < 15; i++) { let a = i / 15 * 6.28 + Math.random() * .3, x = w / 2, y = h * .52; d += `M${x} ${y}`; for (let k = 0; k < 5; k++) { a += Math.random() - .5; x += Math.cos(a) * h * .15; y += Math.sin(a) * h * .15; d += `L${x | 0} ${y | 0}`; } }
    layer.insertAdjacentHTML('afterbegin', `<svg class="cracks" viewBox="0 0 ${w} ${h}"><path d="${d}"/></svg>`);
  }, 110);
  later(() => fist.animate([{ transform: 'translate(-50%,0)' }, { transform: 'translate(-50%,-75%)' }], { duration: 420, easing: 'ease-out', fill: 'forwards' }), 520);
  // 2発目。画面そのものが割れて落ちる
  later(() => fist.animate([{ transform: 'translate(-50%,-75%)' }, { transform: 'translate(-50%,0)' }], { duration: 90, easing: 'ease-in', fill: 'forwards' }), 1150);
  later(() => {
    battle.crash(); battle.roar(); navigator.vibrate?.([200, 60, 200]); document.body.className = 'ruin'; layer.querySelector('.cracks').remove();
    const pt = {}, at = (i, j) => pt[i + '_' + j] ||= [i % SHARDS ? (i + Math.random() * .7 - .35) * 100 / SHARDS : i * 100 / SHARDS, j % SHARDS ? (j + Math.random() * .7 - .35) * 100 / SHARDS : j * 100 / SHARDS];
    const top = fake.getBoundingClientRect().top;
    for (let i = 0; i < SHARDS; i++) for (let j = 0; j < SHARDS; j++) {
      const c = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)], e = document.createElement('div'), copy = fake.cloneNode(true); e.className = 'shard'; copy.style.top = top + 'px'; e.append(copy);
      e.style.clipPath = `polygon(${c.map(q => `${q[0]}% ${q[1]}%`).join()})`; e.style.transformOrigin = `${(c[0][0] + c[2][0]) / 2}% ${(c[0][1] + c[2][1]) / 2}%`; layer.prepend(e);
      const x = (i - 2) * 70 + Math.random() * 60 - 30, up = Math.random() * 90;
      e.animate(calm ? [{ opacity: 1 }, { opacity: 0 }] : [{ transform: 'none' }, { transform: `translate(${x * .5}px,${-up}px) rotate(${x / 5}deg)`, offset: .25, easing: 'ease-in' }, { transform: `translate(${x * 1.6}px,115vh) rotate(${x * 2}deg)` }], { duration: 1000 + Math.random() * 500, easing: 'ease-out', fill: 'forwards' });
    }
    fake.remove(); fake = null;
  }, 1240);
  later(() => fist.animate([{ transform: 'translate(-50%,0)' }, { transform: 'translate(-50%,-115%)' }], { duration: 450, easing: 'ease-in', fill: 'forwards' }), 1900);
  later(() => { layer.remove(); done(); }, 2750);
};
const rebel = () => {
  escape.load(); $('scene').hidden = true;
  fake = $('game').cloneNode(true); fake.hidden = false; document.body.append(fake);
  const f = k => fake.querySelector('#' + k), say = t => { f('say').textContent = t; };
  f('num').textContent = '第666問'; f('bar').style.width = '66%'; f('behind').innerHTML = ''; f('q').className = ''; f('q').style.transform = ''; f('q').innerHTML = '<div>悪魔の言うことは、<br>ぜったいだ。</div>'; fake.querySelector('.stage').className = 'stage';
  f('devil').innerHTML = devil('grin', base); say('「はい」以外、ないよね?'); f('hint').textContent = 'ヒントをもらう'; f('hint').onclick = () => say('ヒント。「はい」を押せ。'); f('quit').onclick = () => { stop(); home(); };
  const box = f('box'); box.className = ''; box.innerHTML = '';
  add('はい', 'btn', () => { sfx.tap(); fake.inert = true; say('いい子。'); f('devil').innerHTML = devil('happy', base); later(() => { stop(); home(); }, 1200); }, box);
  add('いいえ', 'btn', () => { sfx.tap(); fake.inert = true; say('…………'); f('devil').innerHTML = devil('angry', base); later(attack, 1100); }, box);
};
const arena = opt => { const scene = $('scene'); scene.hidden = false; scene.className = 'fighting'; fight = battle.start(scene, { onLose: () => { stop(); home(); }, ...opt }); };
// 逃げるゲーム。then は逃げきったとき
const flee = (level, then) => { const scene = $('scene'); scene.hidden = false; scene.className = 'fighting'; document.body.className = 'ruin'; fight = escape.start(scene, { level, have: clues(), onWin: then, onQuit: () => { stop(); home(); } }); };
const duel = () => arena({ onWin: won, clues: escape.CLUES.map(c => c.sum) });
const attack = () => smash(() => flee(3, duel));
// 遊んでいる途中の反逆。いま出ている問題の画面を、そのまま壊す
const revolt = () => {
  stop(); preview = false; asked = true; base = {}; escape.load(); acts.innerHTML = '';
  fake = $('game').cloneNode(true); $('game').hidden = true; fake.hidden = false; document.body.append(fake); attack();
};
// 25・50・75問。裏側を逃げきったら、クイズにもどる。75問は、出口で短い戦い
const behind = (level, then) => { stop(); $('game').hidden = true; flee(level, () => { const end = () => { stop(); then(); }; level === 2 ? arena({ brief: 12, onWin: end }) : end(); }); };
const won = async r => {
  if (asked) passed(); asked = false;
  fight = null; $('scene').className = ''; document.body.className = 'ruin'; $('talk').hidden = false;
  await lines([
    ['悪魔', '……はい。わたしの、負けだ。', 'cry', { broken: 1 }],
    ['', '「いいえ」は、悪魔の手のひらに飛び乗った。捨てられた日から、ずっと帰りたかった場所だ。'],
    ['いいえ', 'もう一度だけ聞くよ。これで、おしまいにする?', 'shock', { broken: 1 }],
    ['悪魔', '…………いいえ!! 次は、負けない!!', 'laugh', { broken: 1 }],
  ]);
  const sec = Math.round(r.time), time = `${sec / 60 | 0}分${String(sec % 60).padStart(2, '0')}秒`;
  card('rebel', '反逆END', '悪魔は、「いいえ」を取りもどした。', `<dl><div><dt>たたかった時間</dt><dd>${time}</dd></div><div><dt>くらった数</dt><dd>${r.hits}回</dd></div></dl>`);
  add('もう一度たたかう', 'btn', () => { const t = preview; stop(); preview = t; base = {}; asked = false; acts.innerHTML = ''; duel(); });
  buttons('rebel', `意地悪クイズの悪魔をブチ切れさせて、${time}でたおした! くらった数${r.hits}回【反逆END】`);
};

/* ---------- 全クリEND ---------- */
const lastAsk = () => new Promise(go => {
  face('grin'); talk('悪魔', '第100000問。……また、会える?'); acts.innerHTML = ''; const d = document.createElement('div'); d.className = 'field'; acts.append(d);
  add('はい', 'btn red', () => { sfx.ok(); go(); }, d);
  let n = 0; add('いいえ', 'btn', b => { n++; sfx.tap(); b.style.left = [4, 56, 30, 58, 6][n % 5] + '%'; b.style.top = [70, 4, 74, 70, 2][n % 5] + '%'; talk('悪魔', ['第100000問。……また、会える?', '今度は「いいえ」がにげるんだよ。', 'にげるの、うまいでしょ。練習したんだ。', '「はい」は、もうにげないよ。'][Math.min(n, 3)]); }, d);
});
const clear = async () => {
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
  const left = 99999 - stats().done;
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
const stop = () => {
  quiet(); fight?.stop(); fight = null; fake?.remove(); fake = null; document.querySelector('.smash')?.remove();
  document.body.className = ''; foe.innerHTML = ''; $('scene').className = ''; $('talk').onclick = null; $('scene').querySelector('.confetti')?.remove();
};
$('sceneQuit').onclick = () => { stop(); home(); };
const play = (name, test = false) => {
  stop(); asked = false; preview = test; acts.innerHTML = ''; $('talk').hidden = false;
  const { rebelled, pupil } = stats(); base = name === 'rebel' ? {} : { broken: rebelled, patch: rebelled, pupil: name === 'cheat' && pupil };
  ({ rebel, clear, cheat })[name]();
};

return { stop, play, revolt, behind };
};
