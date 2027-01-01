'use strict';
/* 反逆ENDのアクション。横幅360の世界を canvas に描く。
   指で動かしてよける。攻撃は自動。悪魔の体力が減ると3段階で激しくなり、最後は連打で押し返す。 */
var Battle = ({ audio }) => {
const W = 360, FONT = '"Dela Gothic One","Hiragino Kaku Gothic StdN",sans-serif', TAU = Math.PI * 2;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const R = (a, b) => a + Math.random() * (b - a);

/* ---------- 音 ---------- */
let noise;
const out = (ac, vol, len, t = ac.currentTime) => { const g = ac.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); g.connect(ac.destination); return g; };
const hiss = (vol, len, freq, t) => { const ac = audio(); if (!ac) return; if (!noise) { noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } const s = ac.createBufferSource(), f = ac.createBiquadFilter(); s.buffer = noise; f.type = 'lowpass'; f.frequency.value = freq; t ||= ac.currentTime; s.connect(f).connect(out(ac, vol, len, t)); s.start(t); s.stop(t + len); };
const tone = (type, a, b, vol, len, t) => { const ac = audio(); if (!ac) return; const o = ac.createOscillator(); t ||= ac.currentTime; o.type = type; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + len); o.connect(out(ac, vol, len, t)); o.start(t); o.stop(t + len); };
const boom = (v = 1) => { hiss(.55 * v, .5, 900); tone('sine', 130, 28, .6 * v, .55); };
const crash = () => { hiss(.35, .7, 7000); boom(1); };
const roar = () => { tone('sawtooth', 95, 38, .3, 1.3); tone('square', 71, 30, .16, 1.3); hiss(.3, 1.3, 1400); };

/* ---------- 絵 ---------- */
const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`;
const tooth = (x, y, w, h) => `<path d="M${x} ${y}h${w}l${-w / 2} ${h}z" fill="#f3e6c4" stroke="#120306" stroke-width="3" stroke-linejoin="round"/>`;
const beastSvg = open => svg(420, 340, `
  <defs><linearGradient id="g" x1="0" y1="190" x2="0" y2="336" gradientUnits="userSpaceOnUse"><stop offset=".2" stop-color="#4a0610"/><stop offset="1" stop-color="#4a0610" stop-opacity="0"/></linearGradient></defs>
  <path d="M-6 340Q10 214 96 200H324Q410 214 426 340z" fill="url(#g)"/>
  <path d="M104 116Q20 104 8 4Q40 58 128 66zM316 116Q400 104 412 4Q380 58 292 66z" fill="#2b1714" stroke="#120306" stroke-width="8" stroke-linejoin="round"/>
  <path d="M22 44Q52 84 112 92M398 44Q368 84 308 92" fill="none" stroke="#8a5a43" stroke-width="7" stroke-linecap="round"/>
  <path d="M210 34Q318 34 340 130Q350 206 312 262Q276 ${open ? 326 : 300} 210 ${open ? 328 : 302}Q144 ${open ? 326 : 300} 108 262Q70 206 80 130Q102 34 210 34z" fill="#a30b1a" stroke="#120306" stroke-width="9"/>
  <path d="M210 38Q314 38 336 130Q346 206 310 260Q276 ${open ? 322 : 296} 214 ${open ? 324 : 298}Q300 236 270 132Q262 70 210 38z" fill="#5f0611"/>
  <path d="M96 118l70 44l-22 10l-50-16zM324 118l-70 44l22 10l50-16z" fill="#120306"/>
  <path d="M110 152Q132 196 184 178L170 160zM310 152Q288 196 236 178L250 160z" fill="#fff2a8" stroke="#ff7a00" stroke-width="5" stroke-linejoin="round"/>
  <path d="M150 162l4 21l5-20zM270 162l-4 21l-5-20z" fill="#120306"/>
  <path d="M84 100Q140 108 196 164Q210 174 224 164Q280 108 336 100Q300 62 210 128Q120 62 84 100z" fill="#7a0815" stroke="#120306" stroke-width="7" stroke-linejoin="round"/>
  <path d="M196 188l-8 14l12-3zM224 188l8 14l-12-3z" fill="#120306"/>
  <path d="M176 52l10 26l-12 14l14 22M262 66l-14 20l12 14M96 196l18 10l-4 18M326 190l-20 14l4 20" fill="none" stroke="#ff7a00" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
  ${open ? `<path d="M122 218Q210 206 298 218Q292 312 210 314Q128 312 122 218z" fill="#1b0206" stroke="#120306" stroke-width="7"/><path d="M160 292Q210 256 260 292Q240 310 210 310Q180 310 160 292z" fill="#c43a2a"/>${[128, 154, 180, 208, 236, 264].map((x, i) => tooth(x, 217 - (i % 2) * 2, 27, i % 5 ? 26 : 44)).join('')}${[150, 178, 206, 234].map(x => `<g transform="translate(0 ${2 * 303}) scale(1 -1)">${tooth(x, 303, 27, 24)}</g>`).join('')}`
    : `<path d="M126 222Q210 204 294 222L284 268Q210 286 136 268z" fill="#f3e6c4" stroke="#120306" stroke-width="7" stroke-linejoin="round"/><path d="M130 246Q210 236 290 246M154 218l3 52M182 214l1 62M210 212v65M238 214l-1 62M266 218l-3 52" fill="none" stroke="#120306" stroke-width="5"/>`}`);
const fistSvg = svg(200, 420, `
  <path d="M44 0H156L166 250H34z" fill="#7a0815" stroke="#120306" stroke-width="9"/><path d="M108 0H152L160 250H104z" fill="#4b0510"/>
  <path d="M14 262Q12 222 52 220H148Q188 222 186 262V340Q184 408 146 410H54Q16 408 14 340z" fill="#a30b1a" stroke="#120306" stroke-width="10"/>
  <path d="M116 224H148Q184 226 182 262V340Q180 404 146 406H118Q150 320 116 224z" fill="#5f0611"/>
  <path d="M57 304V404M100 300V408M143 304V404" stroke="#120306" stroke-width="8" stroke-linecap="round"/>
  <path d="M22 300Q36 282 54 300M62 298Q78 278 96 298M104 298Q122 278 138 298M146 300Q164 282 178 300" fill="none" stroke="#120306" stroke-width="7" stroke-linecap="round"/>
  <path d="M10 262Q0 330 44 334Q96 338 120 304Q126 280 100 278Q60 286 50 256z" fill="#c21a28" stroke="#120306" stroke-width="8" stroke-linejoin="round"/>
  <path d="M70 226l12 22l-8 12M140 236l-10 20l12 14" fill="none" stroke="#ff7a00" stroke-width="5" stroke-linecap="round"/>`);
const raster = (src, w, h, k = 2) => new Promise(done => { const im = new Image(), c = document.createElement('canvas'); c.width = w * k; c.height = h * k; im.onload = () => { c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); done(c); }; im.onerror = () => done(c); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(src); });
const draw2 = (w, h, f) => { const c = document.createElement('canvas'); c.width = w * 3; c.height = h * 3; const x = c.getContext('2d'); x.scale(3, 3); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; f(x); return c; };
const white = c => { const d = document.createElement('canvas'); d.width = c.width; d.height = c.height; const x = d.getContext('2d'); x.drawImage(c, 0, 0); x.globalCompositeOperation = 'source-atop'; x.fillStyle = '#ffd9c2'; x.fillRect(0, 0, d.width, d.height); return d; };
let art;
const load = () => art ||= (async () => {
  try { await Promise.race([document.fonts.load(`20px ${FONT}`, 'いいえはずれつぶすまだ立ってるのか消えろ連打'), new Promise(r => setTimeout(r, 1500))]); } catch {}
  const [shut, open, fist] = await Promise.all([raster(beastSvg(false), 420, 340), raster(beastSvg(true), 420, 340), raster(fistSvg, 200, 420)]);
  const plate = (w, h, text, bg, ink, line, size, round) => draw2(w, h, x => { x.beginPath(); round === 'o' ? x.arc(w / 2, h / 2, w / 2 - 2.5, 0, TAU) : x.rect(1.5, 1.5, w - 3, h - 3); x.fillStyle = bg; x.fill(); x.lineWidth = 3; x.strokeStyle = line; x.stroke(); x.fillStyle = ink; x.font = `${size}px ${FONT}`; x.fillText(text, w / 2, h / 2 + 1); });
  return { shut, open, fist, shutW: white(shut), openW: white(open), fistW: white(fist), stamp: plate(36, 36, 'はずれ', '#fff', '#e5202b', '#e5202b', 9, 'o'), paper: plate(26, 34, '?', '#fff', '#1c1410', '#1c1410', 18), yes: plate(44, 34, 'はい', '#e5202b', '#fff', '#120306', 15), me: plate(48, 25, 'いいえ', '#fff', '#1c1410', '#ffd21f', 13) };
})();

/* ---------- たたかい ---------- */
const start = (host, { easy = false, brief = 0, clues = [], onWin, onLose, onQuitLabel = 'タイトルへ' }) => {
  const cv = document.createElement('canvas'), c = cv.getContext('2d'), ui = document.createElement('div'); cv.className = 'battle'; cv.setAttribute('aria-label', '悪魔とのたたかい'); ui.className = 'battle-ui'; host.append(cv, ui);
  let H = 640, scale = 1, raf = 0, last = 0, acc = 0, dead = false, A = null, song = 0, beatN = 0, beatT = 0, losses = 0;
  const HP = 390, STEP = HP / 3;
  const S = { mode: 'intro', t: 0, phase: 0, hp: HP, x: W / 2, y: 520, inv: 0, heart: 5, shots: [], foes: [], bits: [], cracks: [], jobs: [], shake: 0, flash: 0, stop: 0, word: null, boss: { x: W / 2, y: -260, open: 0, hurt: 0, big: 1 }, wait: 1, fire: 0, hits: 0, time: 0, easy, push: .45, order: [], shards: [], asked: 0 };
  const size = () => { const w = Math.min(innerWidth, 480), h = innerHeight; const d = Math.min(devicePixelRatio || 1, 2); cv.width = w * d; cv.height = h * d; cv.style.width = w + 'px'; cv.style.height = h + 'px'; scale = w * d / W; H = h / w * W; S.y = Math.min(S.y, H - 40); };
  const floorTop = () => Math.min(H * .43, 285);
  for (let i = 0; i < 16; i++) S.shards.push({ x: R(0, W), y: R(0, 640), a: R(0, TAU), v: R(-.3, .3), s: R(10, 34), f: ['#ffd21f', '#ffc400', '#fff'][i % 3], p: [R(.6, 1), R(.5, 1), R(.6, 1), R(.4, 1)] });

  const at = (d, f) => S.jobs.push({ t: d, f });
  const shake = n => { if (!calm) S.shake = Math.max(S.shake, n); };
  const spark = (x, y, n, col, sp = 220) => { for (let i = 0; i < n && S.bits.length < 160; i++) { const a = R(0, TAU), v = R(.3, 1) * sp; S.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, r: R(2, 6), t: R(.3, .8), c: Array.isArray(col) ? col[i % col.length] : col }); } };
  const crack = (x, y, n = 7, len = 90) => { for (let i = 0; i < n; i++) { let a = i / n * TAU + R(-.3, .3), px = x, py = y; const l = [[x, y]]; for (let k = 0; k < 3; k++) { a += R(-.6, .6); px += Math.cos(a) * len / 3; py += Math.sin(a) * len / 3; l.push([px, py]); } S.cracks.push(l); } if (S.cracks.length > 90) S.cracks.splice(0, 20); };
  const say = (s, t = 1.4) => { S.word = { s, t, max: t }; };

  /* 攻撃。返り値は、次の攻撃までの秒数 */
  const warn = () => [.85, .7, .6][S.phase] * (S.easy ? 1.25 : 1);
  const fist = x => S.foes.push({ k: 'fist', x: Math.max(48, Math.min(W - 48, x)), w: warn(), t: 0 });
  const clap = y => S.foes.push({ k: 'clap', y: Math.max(floorTop() + 50, Math.min(H - 50, y)), w: warn() + .15, t: 0 });
  const ball = (k, x, y, a, v, r) => S.foes.push({ k, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r, t: 0, rot: R(-.4, .4) });
  const mouth = () => [S.boss.x, S.boss.y + 230 * S.boss.big * .8];
  const speed = () => S.easy ? .8 : 1;
  const fan = (n, wide = 1) => { const [x, y] = mouth(), a = Math.atan2(S.y - y, S.x - x); S.boss.open = .5; for (let i = 0; i < n; i++) ball('stamp', x, y, a + (i - (n - 1) / 2) * .27 * wide, (165 + S.phase * 22) * speed(), 14); tone('square', 210, 80, .1, .18); };
  const attacks = {
    slams(n = 3 + S.phase, gap = [.75, .62, .5][S.phase]) { for (let i = 0; i < n; i++) at(i * gap, () => fist(S.x + R(-14, 14))); return n * gap + 1; },
    fans() { for (let i = 0; i < 3; i++) at(i * .6, () => fan(3 + (S.phase + i) % 3 + S.phase)); return 2.6; },
    rain() { const n = 16 + S.phase * 7; for (let i = 0; i < n; i++) at(i * .11, () => ball('paper', R(14, W - 14), -20, Math.PI / 2 + R(-.12, .12), R(150, 250) * speed(), 13)); return n * .11 + 1; },
    walls() { let g = R(60, W - 60); const n = 2 + S.phase; for (let i = 0; i < n; i++) at(i * 1.05, () => { g = Math.max(52, Math.min(W - 52, g + R(-125, 125))); for (let x = 22; x < W + 20; x += 45) if (Math.abs(x - g) > 56) ball('yes', x, -20, Math.PI / 2, 205 * speed(), 19); tone('sawtooth', 120, 90, .08, .2); }); return n * 1.05 + 1.2; },
    claps() { const n = 1 + S.phase; for (let i = 0; i < n; i++) at(i * 1.15, () => clap(S.y)); at(.5, () => fan(3)); return n * 1.15 + .9; },
    cage() { at(0, () => { fist(58); fist(W - 58); }); at(warn() + .55, () => fist(W / 2)); at(warn() * 2 + .9, () => { const l = Math.random() < .5; fist(l ? 58 : W - 58); fist(W / 2); }); return warn() * 3 + 1.7; },
    spiral() { const a0 = R(0, TAU), d = Math.random() < .5 ? 1 : -1; roar(); for (let i = 0; i < 26; i++) at(i * .1, () => { S.boss.open = .3; const [x, y] = mouth(); for (const k of [0, TAU / 3, TAU / 3 * 2]) ball('stamp', x, y, a0 + d * i * .23 + k, 135 * speed(), 14); }); return 3.9; },
  };
  const LIST = [['slams', 'fans', 'slams', 'rain'], ['claps', 'walls', 'cage', 'slams', 'fans'], ['spiral', 'slams', 'claps', 'walls', 'cage', 'rain']];
  const attack = () => { if (!S.order.length) S.order = LIST[S.phase].map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]); return attacks[S.order.shift()](); };

  const clearFoes = () => { S.foes.forEach(f => { if (f.vx !== undefined) spark(f.x, f.y, 2, '#fff', 90); }); S.foes = []; S.jobs = []; };
  const hurtBoss = n => {
    if (brief) { S.boss.hurt = .07; return; }
    if (S.mode !== 'fight') return; S.hp -= n; S.boss.hurt = .07; const edge = HP - STEP * (S.phase + 1);
    if (S.hp > edge) return; S.hp = edge; clearFoes(); S.shots = []; S.order = []; S.stop = .25; S.flash = calm ? .2 : .75; crash();
    if (!brief) { S.mode = 'ask'; at(.5, ask); return; }
  };
  const fall = () => {
    if (S.phase < 2) { S.phase++; S.mode = 'shift'; S.t = 0; S.heart = Math.min(S.easy ? 7 : 5, S.heart + 1); at(.5, () => { roar(); shake(16); S.boss.open = 1.4; say(['', 'まだ立ってるのか。', '消えろ。'][S.phase], 1.6); for (let i = 0; i < 4; i++) crack(R(20, W - 20), R(40, H - 40), 8, 150); }); at(2, () => { S.mode = 'fight'; S.wait = .3; }); }
    else { S.mode = 'pre'; at(.4, () => { roar(); shake(18); S.boss.open = 2; say('言わせるな!!', 1.6); }); at(1.9, () => { S.mode = 'push'; S.push = .45; S.x = W / 2; S.y = H - 70; boom(1); shake(18); }); }
  };
  /* 弱った悪魔に質問する。悪魔は「はい」としか言えないので、「はい」で困る質問が正解 */
  const ASK = [
    ['もう、つかれた?', '……はい。', ['まだ、元気?', 'はい! 元気だ!'], ['わたしを、つぶす?', 'はい! つぶす!']],
    ['もう、なぐれない?', '……はい。……え?', ['まだ、なぐれる?', 'はい! なぐれる!'], ['もっと、怒る?', 'はい! もっと怒る!']],
    ['負けを、みとめる?', '…………は、い。', ['まだ、負けてない?', 'はい! 負けてない!'], ['負けるのは、いや?', 'はい! いやだ!']],
  ];
  const ask = () => {
    const [good, yes, ...bad] = ASK[S.phase], list = [[good, yes, 1], ...bad].map(o => [Math.random(), o]).sort((a, b) => a[0] - b[0]).map(o => o[1]);
    ui.innerHTML = `<div class="crushed ask"><h2>悪魔が弱った!</h2><p>質問して、「はい」と言わせろ。</p>${clues.length ? `<ul class="rules">${clues.map(t => `<li>${t}</li>`).join('')}</ul>` : ''}</div>`;
    for (const [q, a, ok] of list) { const e = document.createElement('button'); e.className = 'btn'; e.textContent = q; e.onclick = () => {
      ui.innerHTML = ''; S.boss.open = 1.6; say(a, 1.9);
      if (ok) { tone('triangle', 330, 1320, .25, .5); at(1.7, fall); return; }
      S.asked++; roar(); shake(12); at(1.7, () => { S.hp = HP - STEP * (S.phase + .45); S.mode = 'fight'; S.wait = .5; S.inv = 1; });
    }; ui.firstChild.append(e); }
  };
  const hit = () => {
    if (S.inv > 0 || S.mode !== 'fight') return; S.heart--; S.hits++; S.inv = 1.5; S.stop = .12; shake(14); S.flash = calm ? .1 : .3; boom(.9); spark(S.x, S.y, 16, ['#fff', '#ffd21f']); if (S.heart <= 0) lose();
  };
  const lose = () => {
    S.mode = 'dead'; losses++; S.jobs = []; crash(); shake(22); crack(S.x, S.y, 12, 200); const pushed = S.push <= 0;
    setTimeout(() => {
      if (dead) return; ui.innerHTML = `<div class="crushed"><h2>つぶされた。</h2><p>悪魔「${['次の問題だ。', '「はい」と言え。', 'まだやるのか。', '何度でも、つぶす。'][Math.min(losses - 1, 3)]}」</p></div>`; const d = ui.firstChild;
      const b = (t, cl, f) => { const e = document.createElement('button'); e.className = 'btn ' + cl; e.textContent = t; e.onclick = () => { ui.innerHTML = ''; f(); }; d.append(e); return e; };
      const again = () => { clearFoes(); S.shots = []; S.order = []; S.heart = S.easy ? 7 : 5; S.inv = 2; S.x = W / 2; S.y = H - 90; S.t = 0; if (pushed) { S.mode = 'push'; S.push = .55; return; } S.hp = HP - STEP * S.phase; S.mode = 'fight'; S.wait = 1; };
      b('立ち上がる', 'red', again).focus({ preventScroll: true }); if (losses > 1 && !S.easy) b('立ち上がる(少しやさしく)', '', () => { S.easy = true; again(); }); b(onQuitLabel, 'small', () => { onLose(); });
    }, 900);
  };
  const win = () => { S.mode = 'win'; S.t = 0; S.boss.open = 9; S.flash = calm ? .4 : 1; S.stop = .35; crash(); boom(1); shake(26); for (let i = 0; i < 4; i++) spark(R(60, 300), R(60, 300), 34, ['#a30b1a', '#ff7a00', '#ffd21f', '#fff'], 420); at(.6, () => { crash(); shake(20); spark(W / 2, 160, 50, ['#a30b1a', '#ff7a00', '#fff'], 460); }); at(1.9, () => { const r = { time: S.time, hits: S.hits, easy: S.easy }; stop(); onWin(r); }); };
  const punch = () => { if (S.mode !== 'push') return; S.push += S.easy ? .06 : .046; shake(5); tone('square', 160 + S.push * 240, 90, .1, .07); spark(S.x, S.y - 14, 4, ['#fff', '#ffd21f'], 180); if (S.push >= 1) win(); };

  const tick = dt => {
    if (S.stop > 0) { S.stop -= dt; return; }
    const due = []; S.jobs = S.jobs.filter(j => (j.t -= dt) > 0 || !due.push(j)); due.forEach(j => j.f());
    if (dead) return;
    S.t += dt; S.shake *= .88; S.flash = Math.max(0, S.flash - dt * 2.4); S.inv -= dt; const b = S.boss; b.hurt -= dt; b.open -= dt;
    b.big += ([1, 1.08, 1.2][S.phase] - b.big) * dt * 3; b.x = W / 2 + Math.sin(S.time * (.7 + S.phase * .25)) * 26; b.y += ((S.mode === 'win' ? 60 : -22) - b.y) * dt * 4;
    if (S.word && (S.word.t -= dt) <= 0) S.word = null;
    for (const p of S.bits) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt; p.t -= dt; } S.bits = S.bits.filter(p => p.t > 0);
    for (const s of S.shards) s.a += s.v * dt;
    if (S.mode === 'push') { S.time += dt; S.push -= dt * (S.easy ? .12 : .19); if (S.push <= 0) lose(); return; }
    if (S.mode !== 'fight') return;
    S.time += dt;
    // 短い戦い。時間いっぱい生きのこれば勝ち
    if (brief && S.time >= brief) { clearFoes(); S.shots = []; S.mode = 'shift'; roar(); shake(14); S.boss.open = 1.5; say('次は、つぶす。', 1.7); at(2, () => { const r = { time: S.time, hits: S.hits, easy: S.easy }; stop(); onWin(r); }); return; }
    if ((S.wait -= dt) <= 0) S.wait = attack() * (S.easy ? 1.15 : 1);
    if ((S.fire -= dt) <= 0) { S.fire = .14; S.shots.push({ x: S.x, y: S.y - 16 }); }
    const edge = b.y + 262 * b.big * .8;
    S.shots = S.shots.filter(s => {
      s.y -= 640 * dt; const f = S.foes.find(f => f.k === 'fist' && f.t > f.w && f.t < f.w + .75 && Math.abs(f.x - s.x) < 50);
      if (f) { f.hurt = .06; spark(s.x, s.y, 2, '#ff7a00', 120); hurtBoss(S.easy ? 1.5 : 1); return false; }
      if (s.y < edge && Math.abs(s.x - b.x) < 128 * b.big) { spark(s.x, s.y, 2, '#ffd21f', 120); hurtBoss(S.easy ? 1.5 : 1); return false; }
      return s.y > -10;
    });
    if (S.mode !== 'fight') { S.shots = []; return; }
    for (const f of S.foes) {
      const was = f.t; f.t += dt; if (f.hurt) f.hurt -= dt;
      if (f.k === 'fist' || f.k === 'clap') {
        const land = f.w + .11; if (was < land && f.t >= land) { boom(1); shake(f.k === 'fist' ? 15 : 18); const y = f.k === 'fist' ? H - 14 : f.y; f.k === 'fist' ? crack(f.x, H - 20, 7, 110) : crack(W / 2, f.y, 9, 130); spark(f.k === 'fist' ? f.x : W / 2, y, 14, ['#ffd21f', '#fff', '#7a0815'], 300); if (S.phase && f.k === 'fist') for (const s of [-1, 1]) ball('paper', f.x + s * 40, H - 30, -Math.PI / 2 + s * .75, 150 * speed(), 11); }
        if (f.t > f.w + .04 && f.t < f.w + .55 && (f.k === 'fist' ? Math.abs(S.x - f.x) < 53 : Math.abs(S.y - f.y) < 50)) hit();
      } else {
        f.x += f.vx * dt; f.y += f.vy * dt;
        if (f.k === 'yes' ? Math.abs(f.x - S.x) < 26 && Math.abs(f.y - S.y) < 21 : Math.hypot(f.x - S.x, f.y - S.y) < f.r + 6) hit();
      }
      if (S.mode !== 'fight') return;
    }
    S.foes = S.foes.filter(f => f.k === 'fist' || f.k === 'clap' ? f.t < f.w + .95 : f.y < H + 40 && f.y > -60 && f.x > -40 && f.x < W + 40);
  };

  /* ---------- 描く ---------- */
  const img = (i, x, y, w, h, a = 0) => { if (a) { c.save(); c.translate(x, y); c.rotate(a); c.drawImage(i, -w / 2, -h / 2, w, h); c.restore(); } else c.drawImage(i, x - w / 2, y - h / 2, w, h); };
  // 先端を (x, y) に置いて、腕を画面の外までのばす
  const arm = (x, y, w, a = 0, hurt = 0) => {
    const h = w * 2.1; c.save(); c.translate(x, y); c.rotate(a);
    for (const [im, al] of [[A.fist, 1], ...(hurt > 0 ? [[A.fistW, .25]] : [])]) { c.globalAlpha = al; c.drawImage(im, 0, 30, 400, 10, -w / 2, -1000 - h, w, 1002 + h * .03); c.drawImage(im, 0, 24, 400, 816, -w / 2, -h * .97, w, h * .97); }
    c.restore();
  };
  const render = () => {
    c.setTransform(scale, 0, 0, scale, 0, 0); c.fillStyle = ['#17050a', '#22040a', '#3b040b'][S.phase]; c.fillRect(0, 0, W, H);
    if (S.shake > .4) c.translate(R(-1, 1) * S.shake, R(-1, 1) * S.shake);
    for (const s of S.shards) { c.save(); c.translate(s.x, s.y % H); c.rotate(s.a); c.globalAlpha = .28; c.fillStyle = s.f; c.beginPath(); c.moveTo(s.s * s.p[0], 0); c.lineTo(0, s.s * s.p[1]); c.lineTo(-s.s * s.p[2], 0); c.lineTo(0, -s.s * s.p[3]); c.fill(); c.restore(); }
    c.strokeStyle = S.phase === 2 ? '#ff5a1f' : '#6d1a20'; c.lineWidth = S.phase === 2 ? 2.4 : 1.8; c.beginPath(); for (const l of S.cracks) l.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke();
    const b = S.boss, bw = 336 * b.big, bh = bw * 340 / 420, open = b.open > 0, j = S.phase * .8 + (S.mode === 'push' ? 2 : 0);
    const bx = b.x - bw / 2 + R(-j, j), by = b.y + R(-j, j), alive = S.mode === 'win' ? Math.max(0, 1 - S.t / 1.5) : 1;
    c.globalAlpha = alive; c.drawImage(open ? A.open : A.shut, bx, by, bw, bh);
    if (b.hurt > 0) { c.globalAlpha = .13 * alive; c.drawImage(open ? A.openW : A.shutW, bx, by, bw, bh); } c.globalAlpha = 1;
    for (const f of S.foes) if (f.t < f.w && (f.k === 'fist' || f.k === 'clap')) { const p = f.t / f.w; c.fillStyle = `rgba(255,60,30,${.12 + p * .3})`; f.k === 'fist' ? c.fillRect(f.x - 54, 0, 108, H) : c.fillRect(0, f.y - 50, W, 100); c.fillStyle = '#ff5a1f'; if (f.k === 'fist') { c.fillRect(f.x - 54 * p, H - 8, 108 * p, 8); } else { c.fillRect(0, f.y - 50 * p, 7, 100 * p); c.fillRect(W - 7, f.y - 50 * p, 7, 100 * p); } }
    for (const f of S.foes) { if (f.k === 'stamp') img(A.stamp, f.x, f.y, 34, 34, f.rot); else if (f.k === 'paper') img(A.paper, f.x, f.y, 24, 32, f.rot + f.t * 2); else if (f.k === 'yes') img(A.yes, f.x, f.y, 45, 35); }
    c.fillStyle = '#ffe98a'; for (const s of S.shots) { c.fillRect(s.x - 2, s.y - 8, 4, 15); }
    if (['fight', 'shift', 'ask', 'dead', 'pre', 'push', 'intro'].includes(S.mode) && !(S.inv > 0 && S.inv % .16 < .07 && S.mode === 'fight')) { const flat = S.mode === 'dead' ? .3 : 1; c.save(); c.translate(S.x, S.y); c.scale(2 - flat, flat); c.drawImage(A.me, -24, -12.5, 48, 25); c.restore(); if (S.mode === 'fight') { c.fillStyle = '#e5202b'; c.beginPath(); c.arc(S.x, S.y + 17, 2.5, 0, TAU); c.fill(); } }
    for (const f of S.foes) if (f.t >= f.w && (f.k === 'fist' || f.k === 'clap')) { const d = f.t - f.w, p = d < .11 ? d / .11 : d > .6 ? 1 - (d - .6) / .35 : 1; if (f.k === 'fist') arm(f.x, -40 + (H + 36) * p, 112, 0, f.hurt); else { arm(-30 + (W / 2 + 30) * p, f.y, 106, -Math.PI / 2); arm(W + 30 - (W / 2 + 30) * p, f.y, 106, Math.PI / 2); } }
    if (S.mode === 'push') { const y = H - 96 - (S.push - .1) * H * .42; arm(W / 2 + R(-3, 3), y + 8 + R(-2, 2), 300); c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = `38px ${FONT}`; c.fillText('連打!', W / 2, H - 112 + (S.t % .3 < .15 ? 0 : 3)); c.fillStyle = '#120306'; c.fillRect(40, H - 32, W - 80, 16); c.fillStyle = S.push < .3 ? '#ff5a1f' : '#ffd21f'; c.fillRect(43, H - 29, (W - 86) * Math.max(0, S.push), 10); }
    for (const p of S.bits) { c.fillStyle = p.c; c.fillRect(p.x - p.r / 2, p.y - p.r / 2, p.r, p.r); }
    c.setTransform(scale, 0, 0, scale, 0, 0);
    if (['fight', 'shift', 'ask', 'dead'].includes(S.mode)) { c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(66, 20, W - 82, 16); c.fillStyle = '#e5202b'; c.fillRect(69, 23, (W - 88) * Math.max(0, brief ? 1 - S.time / brief : S.hp / HP), 10); c.fillStyle = '#120306'; if (!brief) for (const k of [1, 2]) c.fillRect(69 + (W - 88) * k / 3 - 1, 23, 2, 10); c.textAlign = 'left'; c.font = '20px sans-serif'; c.fillStyle = '#fff'; c.fillText('♥'.repeat(Math.max(0, S.heart)), 12, H - 12); }
    if (S.word) { const k = Math.min(1, (S.word.max - S.word.t) * 8); c.textAlign = 'center'; c.font = `${Math.min(52, (W - 36) / S.word.s.length)}px ${FONT}`; c.lineWidth = 9; c.strokeStyle = '#120306'; c.fillStyle = '#fff'; c.globalAlpha = Math.min(1, S.word.t * 3) * k; c.strokeText(S.word.s, W / 2, H * .55); c.fillText(S.word.s, W / 2, H * .55); c.globalAlpha = 1; }
    if (S.mode === 'fight' && S.time < 4) { c.textAlign = 'center'; c.fillStyle = '#fff'; c.font = `17px ${FONT}`; c.fillText(brief ? `指で動かして、${brief}秒よけろ` : '指で動かしてよけろ。攻撃は自動', W / 2, H - 34); }
    if (S.flash > 0) { c.fillStyle = `rgba(255,240,225,${Math.min(.9, S.flash)})`; c.fillRect(0, 0, W, H); }
  };

  /* ---------- 曲。低い音をきざむだけ ---------- */
  const music = () => {
    const ac = audio(); if (!ac || document.hidden || !['fight', 'push'].includes(S.mode)) { beatT = 0; return; }
    const len = 60 / [148, 164, 184][S.phase] / 2; if (beatT < ac.currentTime) beatT = ac.currentTime + .03;
    while (beatT < ac.currentTime + .22) { const n = beatN++ % 16, f = [55, 55, 110, 55, 55, 65.4, 55, 98, 55, 55, 110, 55, 73.4, 65.4, 58.3, 51.9][n]; tone('sawtooth', f, f * .98, .1, len * .9, beatT); if (n % 4 === 0) tone('sine', 120, 40, .3, .14, beatT); if (n % 8 === 4) hiss(.12, .12, 5000, beatT); beatT += len; }
  };

  const loop = now => { raf = requestAnimationFrame(loop); const d = Math.min(.1, (now - last) / 1000); last = now; acc += d; while (acc >= 1 / 60 && !dead) { acc -= 1 / 60; tick(1 / 60); } if (!dead) render(); };
  let from = null; const down = e => { if (S.mode === 'push') punch(); from = [e.clientX, e.clientY]; };
  const move = e => { if (!from || !['fight', 'shift'].includes(S.mode)) return; const k = W / cv.clientWidth * 1.25; S.x = Math.max(16, Math.min(W - 16, S.x + (e.clientX - from[0]) * k)); S.y = Math.max(floorTop(), Math.min(H - 26, S.y + (e.clientY - from[1]) * k)); from = [e.clientX, e.clientY]; };
  const key = e => { const v = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (S.mode === 'push' && !e.repeat && (e.key === ' ' || e.key === 'Enter')) return punch(); if (!v || S.mode !== 'fight') return; e.preventDefault(); S.x = Math.max(16, Math.min(W - 16, S.x + v[0] * 16)); S.y = Math.max(floorTop(), Math.min(H - 26, S.y + v[1] * 16)); };
  const up = () => { from = null; }, no = e => e.preventDefault();
  cv.addEventListener('pointerdown', down); addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up); addEventListener('keydown', key); addEventListener('resize', size); cv.addEventListener('touchmove', no, { passive: false }); cv.addEventListener('touchstart', no, { passive: false });
  const stop = () => { if (dead) return; dead = true; cancelAnimationFrame(raf); clearInterval(song); removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); removeEventListener('keydown', key); removeEventListener('resize', size); cv.remove(); ui.remove(); };
  size(); S.y = H - 90;
  load().then(a => {
    if (dead) return; A = a; for (let i = 0; i < 5; i++) crack(R(30, W - 30), R(60, H - 60), 8, 160);
    at(.7, () => { roar(); shake(18); S.boss.open = 1.6; say(brief ? 'つぶす。' : 'だまれ。「いいえ」。', 1.5); }); at(2.3, () => { S.mode = 'fight'; S.wait = .4; if (S.easy) S.heart = 7; });
    last = performance.now(); raf = requestAnimationFrame(loop); song = setInterval(music, 90);
  });
  return { stop, S, tick, punch };
};
return { start, load, fistSvg, boom, crash, roar, kit: { W, FONT, TAU, calm, R, raster, draw2, tone, boom, crash, roar } };
};
