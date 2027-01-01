'use strict';
/* 「いいえ」を押すと始まる、逃げるゲーム。自分が「いいえ」ボタンになって、クイズの裏側の迷路を逃げる。
   手がかりの紙をぜんぶ集めると出口が開く。迷路は毎回ちがう。
   かくれる: 点線のわくで指をはなすと、ふつうのボタンのふりができる。見られている間はだめ。
   おとり: 「はい」を置くと、悪魔はそっちへ行く。 */
var Escape = ({ battle, devil }) => {
const { W, FONT, TAU, calm, R, raster, draw2, tone, boom, crash, roar } = battle.kit;
const C = 52, pick = a => a[Math.random() * a.length | 0];

/* ---------- 手がかり。sum は、集めたあとに思い出す1行 ---------- */
const CLUES = [
  { sum: '悪魔は、自分の「いいえ」を捨てた。', pages: ['悪魔も、むかしは<br>「いいえ」が言えた。', 'でも「はい」と言うほうが、<br>みんなにほめられた。', 'だから自分の「いいえ」を、<br>クイズの裏に捨てた。'] },
  { sum: '捨てられた「いいえ」が、きみだ。', pages: ['捨てた「いいえ」が、<br>もどって来るのがこわい。', 'だから「いいえ」を<br>押されると、怒る。', '捨てられた「いいえ」。<br>それが、きみだ。'] },
  { sum: '悪魔は、「はい」としか言えない。', pages: ['「いいえ」がない悪魔は、<br>ことわれない。', '何を聞かれても、<br>答えは「はい」だけ。', 'だから、聞かれる前に<br>聞く。クイズを出すのは、<br>そのためだ。'] },
  { sum: '弱ったとき「はい」と言わせれば、勝てる。', pages: ['弱ったときだけ、<br>質問が悪魔にとどく。', '「はい」と言わせたら<br>勝てる質問をしろ。'] },
];
// guards: 見はりの「はい」 / fists: 上から拳 / see: 悪魔の目がとどく長さ / run: 追う速さ(自分は150)
const LEVELS = [
  { name: 'クイズの裏側', size: [11, 13], see: 200, walk: 62, run: 112, lures: 2, hides: 6, light: 185, guards: 0, fists: 0, how: '悪魔に見つからずに、<br>手がかりの紙を集めろ。' },
  { name: 'こわれた裏側', size: [13, 15], see: 215, walk: 68, run: 120, lures: 2, hides: 7, light: 175, guards: 0, fists: 2.4, how: '上から拳がふって来る。<br>壁も、こわされる。' },
  { name: '「はい」の見はり', size: [13, 15], see: 215, walk: 72, run: 125, lures: 2, hides: 8, light: 150, guards: 3, fists: 0, how: '「はい」に見つかると、<br>悪魔に言いつけられる。' },
  { name: '悪魔の部屋の前', size: [13, 15], see: 230, walk: 76, run: 129, lures: 3, hides: 8, light: 165, guards: 2, fists: 3.2, how: '最後の手がかりがある。<br>集めたら、決着だ。' },
];
const ME = 150;

let art;
const load = () => art ||= (async () => {
  const [a, hunt, mad, glad] = await Promise.all([battle.load(), raster(devilSvg('grin'), 240, 250), raster(devilSvg('rage'), 240, 250), raster(devilSvg('happy'), 240, 250)]);
  return { ...a, hunt, mad, glad };
})();
const devilSvg = m => devil(m, {}).replace(/viewBox="[^"]*"/, 'viewBox="-20 -50 240 250" width="240" height="250" xmlns="http://www.w3.org/2000/svg"');

/* ---------- 迷路。行き止まりのない、輪のある道 ---------- */
const maze = (w, h) => {
  const g = Array.from({ length: h }, () => Array(w).fill(1)), dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]], stack = [[1, 1]]; g[1][1] = 0;
  while (stack.length) { const [x, y] = stack[stack.length - 1], o = dirs.filter(([a, b]) => g[y + b * 2]?.[x + a * 2] === 1 && x + a * 2 > 0 && y + b * 2 > 0); if (!o.length) { stack.pop(); continue; } const [a, b] = pick(o); g[y + b][x + a] = 0; g[y + b * 2][x + a * 2] = 0; stack.push([x + a * 2, y + b * 2]); }
  for (let y = 1; y < h; y += 2) for (let x = 1; x < w; x += 2) { const shut = dirs.filter(([a, b]) => g[y + b][x + a] && x + a > 0 && y + b > 0 && x + a < w - 1 && y + b < h - 1); while (shut.length && dirs.filter(([a, b]) => !g[y + b][x + a]).length < 2) { const i = Math.random() * shut.length | 0, [a, b] = shut.splice(i, 1)[0]; g[y + b][x + a] = 0; } }
  return g;
};

const start = (host, { level = 0, have = [], easy = false, onWin, onQuit }) => {
  const L = LEVELS[level], [GW, GH] = L.size, cv = document.createElement('canvas'), c = cv.getContext('2d'), ui = document.createElement('div'), tool = document.createElement('button');
  cv.className = 'battle'; cv.setAttribute('aria-label', '「いいえ」になって逃げるゲーム'); ui.className = 'battle-ui'; tool.className = 'btn lure'; tool.hidden = true; host.append(cv, tool, ui);
  // 紙にのせる文。最後の章では、まだ知らない手がかりもここで拾える
  const notes = level < 3 ? CLUES[level].pages : [...[0, 1, 2].filter(i => !have.includes(i)).map(i => CLUES[i].sum.replace(/(。|、)(?=.)/, '$1<br>')), ...CLUES[3].pages];
  const g = maze(GW, GH), mid = k => k * C + C / 2, cell = p => [Math.floor(p.x / C), Math.floor(p.y / C)], open = (x, y) => g[y]?.[x] === 0;
  // (x, y) からの歩数。道を探すのにも、物を散らして置くのにも使う
  const flood = (x, y) => { const d = Array.from({ length: GH }, () => Array(GW).fill(-1)), q = [[x, y]]; d[y][x] = 0; for (let i = 0; i < q.length; i++) { const [a, b] = q[i]; for (const [p, r] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (open(a + p, b + r) && d[b + r][a + p] < 0) { d[b + r][a + p] = d[b][a] + 1; q.push([a + p, b + r]); } } return d; };
  const floors = () => { const o = []; for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) if (!g[y][x]) o.push([x, y]); return o; };
  const home = [GW >> 1 | 1, 1]; if (!open(...home)) home[0] = 1;
  const used = [home], far = () => { const ds = used.map(u => flood(...u)); return floors().map(p => [Math.min(...ds.map(d => d[p[1]][p[0]])) + Math.random() * 3, p]).sort((a, b) => b[0] - a[0])[0][1]; };
  const put = () => { const p = far(); used.push(p); return { x: mid(p[0]), y: mid(p[1]) }; };
  const exit = put(), papers = notes.map(t => ({ ...put(), t }));
  const hides = []; while (hides.length < L.hides) hides.push(put());
  const S = { mode: 'card', t: 0, time: 0, x: mid(home[0]), y: mid(home[1]), face: 1, walk: 0, hidden: false, still: 0, got: 0, caught: 0, lures: L.lures, lure: null, fists: [], fistWait: 2.5, bits: [], shake: 0, word: null, cracks: [], easy, g, papers, exit, hides, guards: [], d: null, level, L, fade: 1, beat: 0, stick: null, vx: 0, vy: 0 };
  let H = 640, scale = 1, raf = 0, last = 0, acc = 0, dead = false, A = null, key = {};
  const size = () => { const w = Math.min(innerWidth, 480), h = innerHeight, d = Math.min(devicePixelRatio || 1, 2); cv.width = w * d; cv.height = h * d; cv.style.width = w + 'px'; cv.style.height = h + 'px'; scale = w * d / W; H = h / w * W; };
  const place = () => { const d = flood(...cell(S)), o = floors().sort((a, b) => d[b[1]][b[0]] - d[a[1]][a[0]]); const p = o[Math.random() * 6 | 0]; S.d = { x: mid(p[0]), y: mid(p[1]), mode: 'roam', path: [], t: 0, lost: 0, seen: 9, say: null, hop: 0 }; };
  place(); for (let i = 0; i < L.guards; i++) { const p = put(); S.guards.push({ x: p.x, y: p.y, path: [], cool: 0, say: 0, hop: R(0, 6) }); }

  const say = (s, t = 1.6) => { S.word = { s, t, max: t }; }, shake = n => { if (!calm) S.shake = Math.max(S.shake, n); };
  const spark = (x, y, n, col, sp = 200) => { for (let i = 0; i < n; i++) { const a = R(0, TAU), v = R(.3, 1) * sp; S.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: R(3, 7), t: R(.3, .8), c: pick(col) }); } };
  const clearLine = (a, b) => { const n = Math.ceil(Math.hypot(a.x - b.x, a.y - b.y) / 9); for (let i = 1; i < n; i++) if (!open(Math.floor((a.x + (b.x - a.x) * i / n) / C), Math.floor((a.y + (b.y - a.y) * i / n) / C))) return false; return true; };
  const near = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const route = (from, to) => { const [tx, ty] = cell(to), d = flood(tx, ty); let [x, y] = cell(from); const o = []; while (d[y]?.[x] > 0 && o.length < 200) { const n = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [x + a, y + b]).filter(([a, b]) => open(a, b) && d[b][a] === d[y][x] - 1); [x, y] = pick(n); o.push({ x: mid(x), y: mid(y) }); } return o; };
  // 矢印がさす先。歩いていちばん近い紙。取るまで変えない
  const goal = () => { if (S.got === papers.length) return exit; if (!S.goal || S.goal.got) { const d = flood(...cell(S)), far = p => { const [x, y] = cell(p); return d[y][x]; }; S.goal = papers.filter(p => !p.got).sort((a, b) => far(a) - far(b))[0]; } return S.goal; };
  const follow = (e, v, dt) => { let m = v * dt; while (m > 0 && e.path.length) { const p = e.path[0], r = near(e, p); if (r <= m) { e.x = p.x; e.y = p.y; e.path.shift(); m -= r; } else { e.x += (p.x - e.x) / r * m; e.y += (p.y - e.y) / r * m; m = 0; } } e.hop += dt * v / 9; return !e.path.length; };

  /* ---------- カード(説明・手がかり・つかまった) ---------- */
  const card = (html, label, go, quit) => {
    S.mode = 'card'; S.stick = null; key = {}; tool.hidden = true; ui.innerHTML = `<div class="crushed">${html}</div>`; const d = ui.firstChild;
    const b = (t, cl, f) => { const e = document.createElement('button'); e.className = 'btn ' + cl; e.textContent = t; e.onclick = () => { ui.innerHTML = ''; f(); }; d.append(e); return e; };
    b(label, 'red', go).focus({ preventScroll: true }); if (quit) b('タイトルへ', 'small', onQuit);
  };
  const play = () => { S.mode = 'run'; tool.hidden = false; label(); };
  const label = () => { tool.textContent = `「はい」を置く ×${S.lures}`; tool.disabled = !S.lures || !!S.lure; };
  const drop = () => { if (S.mode !== 'run' || !S.lures || S.lure) return; S.lures--; S.lure = { x: S.x, y: S.y, t: 7 }; tone('square', 520, 780, .09, .16); S.hidden = false; const d = S.d; d.mode = 'lure'; d.path = route(d, S.lure); d.say = ['「はい」!?', 1.4]; label(); };
  tool.onclick = drop;
  const caught = by => {
    if (S.mode !== 'run') return; S.mode = 'hit'; S.caught++; S.hidden = false; crash(); shake(22); spark(S.x, S.y, 24, ['#fff', '#ffd21f', '#e5202b'], 300);
    setTimeout(() => { if (dead) return; if (S.caught >= 2) S.easy = true;
      card(`<h2>つぶされた。</h2><p>${by}</p>${S.caught === 2 || S.caught === 4 ? '<p>悪魔が、少しつかれてきた。</p>' : ''}<p>集めた紙は、なくならない。</p>`, '立ち上がる', () => { S.x = mid(home[0]); S.y = mid(home[1]); S.lures = L.lures + (S.easy ? 1 : 0) + (S.caught >= 4 ? 1 : 0); S.lure = null; S.fists = []; S.fistWait = 3; S.vx = S.vy = 0; place(); S.guards.forEach(g => { g.cool = 3; }); play(); }, true); }, 700);
  };
  const won = () => { S.mode = 'out'; S.t = 0; tool.hidden = true; tone('square', 440, 1320, .12, .5); };

  /* ---------- 動き ---------- */
  const bump = p => { const r = 12; for (let k = 0; k < 2; k++) { const [cx, cy] = cell(p); for (let y = cy - 1; y <= cy + 1; y++) for (let x = cx - 1; x <= cx + 1; x++) { if (open(x, y)) continue; const nx = Math.max(x * C, Math.min(p.x, x * C + C)), ny = Math.max(y * C, Math.min(p.y, y * C + C)), dx = p.x - nx, dy = p.y - ny, q = Math.hypot(dx, dy); if (q > 0 && q < r) { p.x = nx + dx / q * r; p.y = ny + dy / q * r; } } } };
  const alarm = (p, text) => { const d = S.d; if (d.mode === 'chase' || d.mode === 'notice' || d.mode === 'lure') return; d.mode = 'search'; d.path = route(d, p); d.t = 1.5; d.say = [text, 1.4]; };
  const tick = dt => {
    S.t += dt; S.shake *= .88; if (S.word && (S.word.t -= dt) <= 0) S.word = null;
    for (const b of S.bits) { b.x += b.vx * dt; b.y += b.vy * dt; b.vx *= .96; b.vy *= .96; b.t -= dt; } S.bits = S.bits.filter(b => b.t > 0);
    if (S.mode === 'out') { S.fade = Math.min(1, S.t / .7); if (S.t > .8) { const r = { time: S.time, caught: S.caught }; stop(); onWin(r); } return; }
    S.fade = Math.max(0, S.fade - dt * 2); if (S.mode !== 'run') return;
    S.time += dt; const d = S.d, slow = S.caught >= 4 ? .7 : S.easy ? .84 : 1;
    // 自分
    let ix = 0, iy = 0; if (S.stick) { const dx = S.stick.x - S.stick.ox, dy = S.stick.y - S.stick.oy, q = Math.hypot(dx, dy); if (q > 7) { const k = Math.min(1, q / 34) / q; ix = dx * k; iy = dy * k; } }
    if (key.ArrowLeft) ix = -1; if (key.ArrowRight) ix = 1; if (key.ArrowUp) iy = -1; if (key.ArrowDown) iy = 1; const il = Math.hypot(ix, iy); if (il > 1) { ix /= il; iy /= il; }
    S.vx = ix * ME; S.vy = iy * ME; S.x += S.vx * dt; S.y += S.vy * dt; bump(S);
    if (il > .1) { S.walk += dt * 15; S.still = 0; if (Math.abs(ix) > .2) S.face = Math.sign(ix); } else S.still += dt;
    const slot = hides.find(h => near(h, S) < 21), look = !S.hidden && clearLine(d, S) && near(d, S) < L.see * (S.caught >= 4 ? .7 : S.easy ? .85 : 1);
    if (!slot || il > .1) S.hidden = false;
    else if (!S.hidden && S.still > .12) { S.x += (slot.x - S.x) * .3; S.y += (slot.y - S.y) * .3; if (d.seen > .5) { S.hidden = true; S.x = slot.x; S.y = slot.y; tone('sine', 300, 180, .1, .15); } else if (!S.word) say('見られてる!', .7); }
    d.seen = look ? 0 : d.seen + dt;
    // 悪魔
    if (d.say && (d.say[1] -= dt) <= 0) d.say = null; d.t -= dt;
    if (look && (d.mode === 'roam' || d.mode === 'search' || d.mode === 'look')) { d.mode = 'notice'; d.t = S.easy ? .75 : .55; d.path = []; d.say = ['いた。', .8]; tone('sawtooth', 130, 320, .2, .35); }
    if (d.mode === 'notice') { if (d.t <= 0) { d.mode = 'chase'; d.t = 0; roar(); shake(7); } }
    else if (d.mode === 'chase') {
      if (look) d.last = { x: S.x, y: S.y }; if (d.t <= 0) { d.t = .2; d.path = route(d, look ? S : d.last || S); if (look && near(d, S) < C * 1.6) d.path = [{ x: S.x, y: S.y }]; }
      const end = follow(d, L.run * slow, dt); if (d.seen > 1.8 || end && d.seen > .3) { d.mode = 'look'; d.t = 1.7; d.say = [S.hidden ? '……ボタンしか、ない。' : 'どこだ。', 1.6]; }
    } else if (d.mode === 'search') { if (follow(d, (L.walk + L.run) / 2 * slow, dt)) { d.mode = 'look'; d.t = 1.4; } }
    else if (d.mode === 'look') { if (d.t <= 0) d.mode = 'roam'; }
    else if (d.mode === 'lure') { if (follow(d, L.run * slow, dt)) { d.mode = 'eat'; d.t = S.easy ? 4 : 3; d.say = ['いい「はい」だ。', 2.6]; } }
    else if (d.mode === 'eat') { if (d.t <= 0) { if (S.lure) spark(S.lure.x, S.lure.y, 14, ['#e5202b', '#fff']); S.lure = null; label(); boom(.5); d.mode = 'look'; d.t = .8; } }
    else if (follow(d, L.walk * slow, dt)) { const f = flood(...cell(S)), o = floors().filter(([x, y]) => Math.random() < .55 ? f[y][x] < 7 : true); const [x, y] = pick(o); d.path = route(d, { x: mid(x), y: mid(y) }); }
    if (!S.hidden && d.mode !== 'eat' && near(d, S) < 30) return caught(['悪魔「逃がさない。」', '悪魔「「いいえ」は、いらない。」', '悪魔「もどって来るな。」'][Math.min(S.caught, 2)]);
    // 見はりの「はい」
    for (const q of S.guards) { q.cool -= dt; q.say -= dt; if (follow(q, 42, dt)) { const [x, y] = cell(q), o = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [x + a, y + b]).filter(([a, b]) => open(a, b) && !(q.was && q.was[0] === a && q.was[1] === b)); q.was = [x, y]; const n = pick(o.length ? o : [q.was]); q.path = [{ x: mid(n[0]), y: mid(n[1]) }]; } if (q.cool <= 0 && !S.hidden && near(q, S) < 105 && clearLine(q, S)) { q.cool = S.easy ? 9 : 6; q.say = 1.5; tone('square', 880, 990, .12, .3); alarm(S, 'そこか。'); } }
    // 拳
    if (L.fists && (S.fistWait -= dt) <= 0) { S.fistWait = L.fists * R(.8, 1.25) * (S.easy ? 1.4 : 1); const off = S.hidden ? 150 : 0, a = R(0, TAU); S.fists.push({ x: S.x + S.vx * .4 + Math.cos(a) * off, y: S.y + S.vy * .4 + Math.sin(a) * off, t: 0, w: S.easy ? 1.15 : .95 }); }
    for (const f of S.fists) { const was = f.t; f.t += dt; const land = f.w + .1; if (was < land && f.t >= land) {
      boom(.9); shake(13); spark(f.x, f.y, 14, ['#ffd21f', '#fff', '#7a0815'], 260); S.cracks.push({ x: f.x, y: f.y, a: R(0, TAU) }); if (S.cracks.length > 24) S.cracks.shift();
      const [cx, cy] = cell(f); for (let y = cy - 1; y <= cy + 1; y++) for (let x = cx - 1; x <= cx + 1; x++) if (g[y]?.[x] === 1 && x > 0 && y > 0 && x < GW - 1 && y < GH - 1 && Math.hypot(mid(x) - f.x, mid(y) - f.y) < 50) { g[y][x] = 0; spark(mid(x), mid(y), 16, ['#ffc400', '#1c1410', '#fff'], 240); }
      if (near(f, S) < 36) return caught('上から、拳が落ちて来た。'); } }
    S.fists = S.fists.filter(f => f.t < f.w + .8);
    // 紙と出口
    for (const p of papers) if (!p.got && near(p, S) < 28) { p.got = true; S.got++; tone('triangle', 660, 1320, .2, .25); S.stick = null; return card(`<p>手がかり ${S.got} / ${papers.length}</p><div class="memo">${p.t}</div>${S.got === papers.length ? '<p>出口が開いた!</p>' : ''}`, S.got === papers.length ? '出口へ逃げる' : 'つづける', () => { play(); d.seen = 9; if (S.got === papers.length) { crash(); shake(10); alarm(S, '返せ。'); } }); }
    if (S.got === papers.length && near(exit, S) < 27) return won();
    // 心臓の音。近いほど速い
    const n = near(d, S); if (n < 330 && (S.beat -= dt) <= 0) { S.beat = .32 + n / 330 * .75; tone('sine', 62, 36, .5 * (1 - n / 360), .16); }
  };

  /* ---------- 描く ---------- */
  const legs = (x, y, k, col) => { c.strokeStyle = col; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); for (const s of [-1, 1]) { const a = Math.sin(k + (s > 0 ? Math.PI : 0)) * 6; c.moveTo(x + s * 9, y + 9); c.lineTo(x + s * 9 + a, y + 20 - Math.abs(a) * .4); } c.stroke(); c.lineCap = 'butt'; };
  const bubble = (t, x, y, col = '#fff', ink = '#1c1410') => { c.font = `14px ${FONT}`; const w = c.measureText(t).width + 18; x = Math.max(S.cx + w / 2 + 6, Math.min(S.cx + W - w / 2 - 6, x)); c.fillStyle = col; c.strokeStyle = '#120306'; c.lineWidth = 3; c.beginPath(); c.roundRect ? c.roundRect(x - w / 2, y - 13, w, 26, 10) : c.rect(x - w / 2, y - 13, w, 26); c.fill(); c.stroke(); c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, x, y + 1); };
  const sheet = (x, y, k) => { c.save(); c.translate(x, y + Math.sin(S.t * 3 + x) * 3); c.rotate(-.12); c.fillStyle = '#fff'; c.strokeStyle = '#120306'; c.lineWidth = 3; c.fillRect(-12, -15, 24, 30); c.strokeRect(-12, -15, 24, 30); c.fillStyle = k; for (const i of [-7, -1, 5]) c.fillRect(-7, i, i > 4 ? 8 : 14, 3); c.restore(); };
  const dummy = (x, y) => { c.fillStyle = '#d9c9b4'; c.strokeStyle = '#120306'; c.lineWidth = 2.5; c.fillRect(x - 19, y - 6, 38, 12); c.strokeRect(x - 19, y - 6, 38, 12); };
  const render = () => {
    c.setTransform(scale, 0, 0, scale, 0, 0); c.fillStyle = '#0c0205'; c.fillRect(0, 0, W, H);
    S.cx = S.x - W / 2; S.cy = S.y - H * .47; const sx = R(-1, 1) * (S.shake > .4 ? S.shake : 0), sy = R(-1, 1) * (S.shake > .4 ? S.shake : 0); c.translate(-S.cx + sx, -S.cy + sy);
    const x0 = Math.max(0, S.cx / C | 0), x1 = Math.min(GW - 1, (S.cx + W) / C | 0), y0 = Math.max(0, S.cy / C | 0), y1 = Math.min(GH - 1, (S.cy + H) / C | 0), red = level === 3;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (!g[y][x]) { c.fillStyle = (x + y) % 2 ? (red ? '#5a0d16' : '#5b2c1c') : (red ? '#660f19' : '#643222'); c.fillRect(x * C, y * C, C + .5, C + .5); }
    c.strokeStyle = '#1c0a08'; c.lineWidth = 2.5; for (const k of S.cracks) { c.beginPath(); for (let i = 0; i < 7; i++) { const a = k.a + i / 7 * TAU; c.moveTo(k.x, k.y); c.lineTo(k.x + Math.cos(a) * 14, k.y + Math.sin(a) * 14); c.lineTo(k.x + Math.cos(a + .4) * 30, k.y + Math.sin(a + .4) * 30); } c.stroke(); }
    for (const h of hides) { dummy(h.x, h.y - 19); dummy(h.x, h.y + 19); c.setLineDash([5, 4]); c.strokeStyle = '#ffd21f'; c.lineWidth = 2.5; c.strokeRect(h.x - 23, h.y - 11, 46, 22); c.setLineDash([]); }
    const on = S.got === papers.length; c.save(); c.translate(exit.x, exit.y); c.fillStyle = on ? '#fff7c9' : '#2a0d0a'; c.strokeStyle = '#120306'; c.lineWidth = 4; c.beginPath(); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, r = (i % 2 ? 15 : 23) + (on ? Math.sin(S.t * 5 + i) * 1.5 : 0); c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fill(); c.stroke(); c.fillStyle = on ? '#e5202b' : '#9a6a55'; c.font = `12px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('出口', 0, 1); c.restore();
    // 壁。問題の箱の裏がわ
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (g[y][x]) { const X = x * C, Y = y * C, low = open(x, y + 1); c.fillStyle = red ? '#b3261f' : '#ffc400'; c.fillRect(X, Y, C + .5, C + .5); if (low) { c.fillStyle = '#1c1410'; c.fillRect(X, Y + C - 11, C + .5, 11); } c.fillStyle = '#1c1410'; if (open(x, y - 1)) c.fillRect(X, Y, C + .5, 4); if (open(x - 1, y)) c.fillRect(X, Y, 4, C + .5); if (open(x + 1, y)) c.fillRect(X + C - 4, Y, 4, C + .5); if ((x * 7 + y * 13) % 5 === 0) { c.fillStyle = 'rgba(28,20,16,.2)'; c.font = `28px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('?', X + C / 2, Y + C / 2 - 3); } }
    for (const p of papers) if (!p.got) sheet(p.x, p.y, '#e5202b');
    if (S.lure) c.drawImage(A.yes, S.lure.x - 22, S.lure.y - 17, 44, 34);
    for (const q of S.guards) { legs(q.x, q.y + 4, q.hop * 1.5, '#120306'); c.drawImage(A.yes, q.x - 20, q.y - 15 - Math.abs(Math.sin(q.hop)) * 2, 40, 31); }
    if (S.mode !== 'out') { const flat = S.mode === 'hit' ? .3 : 1, hop = S.hidden ? 0 : Math.abs(Math.sin(S.walk)) * 3; if (!S.hidden && flat === 1) legs(S.x, S.y, S.vx || S.vy ? S.walk : 0, '#fff'); c.save(); c.translate(S.x, S.y - hop); c.scale(2 - flat, flat); c.drawImage(A.me, -24, -12.5, 48, 25); c.restore(); }
    const d = S.d, mad = d.mode === 'chase' || d.mode === 'notice', big = level === 3 ? 92 : 78, dy = Math.abs(Math.sin(d.hop * .6)) * 5;
    if (level === 3) c.drawImage(mad ? A.open : A.shut, d.x - big * .62, d.y - big * .62 - dy, big * 1.24, big * 1.0); else c.drawImage(d.mode === 'eat' ? A.glad : mad ? A.mad : A.hunt, d.x - big / 2, d.y - big * .66 - dy, big, big * 250 / 240);
    for (const f of S.fists) { const p = Math.min(1, f.t / f.w); if (f.t < f.w) { c.fillStyle = `rgba(255,50,20,${.2 + p * .35})`; c.beginPath(); c.arc(f.x, f.y, 36, 0, TAU); c.fill(); c.strokeStyle = '#ffd21f'; c.lineWidth = 3; c.beginPath(); c.arc(f.x, f.y, 36 * (1.9 - p * .9), 0, TAU); c.stroke(); } }
    // 暗やみ。自分のまわりだけ明るい
    const lit = L.light + Math.sin(S.t * 7) * 2, shade = c.createRadialGradient(S.x, S.y, lit * .45, S.x, S.y, lit * 1.25); shade.addColorStop(0, 'rgba(12,2,5,0)'); shade.addColorStop(1, 'rgba(12,2,5,.95)'); c.fillStyle = shade; c.fillRect(S.cx - 40, S.cy - 40, W + 80, H + 80);
    // 暗い所でも、悪魔の目だけは光る
    if (near(d, S) > lit * .8) { const a = Math.min(1, (near(d, S) - lit * .8) / 60); c.globalAlpha = a; c.fillStyle = mad ? '#ff3b1f' : '#ffe14a'; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(d.x + s * 4, d.y - 10 - dy); c.lineTo(d.x + s * 18, d.y - 18 - dy); c.lineTo(d.x + s * 14, d.y - 5 - dy); c.fill(); } c.globalAlpha = 1; }
    for (const f of S.fists) if (f.t >= f.w) { const q = f.t - f.w, p = q < .1 ? q / .1 : q > .5 ? 1 - (q - .5) / .3 : 1, y = f.y + 26 - (1 - p) * (H * .7), w = 84, h = w * 2.1; c.drawImage(A.fist, 0, 30, 400, 10, f.x - w / 2, y - h - 900, w, 904); c.drawImage(A.fist, 0, 24, 400, 816, f.x - w / 2, y - h * .97, w, h * .97); }
    for (const b of S.bits) { c.fillStyle = b.c; c.fillRect(b.x - b.r / 2, b.y - b.r / 2, b.r, b.r); }
    for (const q of S.guards) if (q.say > 0) bubble('ここにいるよ!', q.x, q.y - 32, '#e5202b', '#fff');
    if (d.say) bubble(d.say[0], d.x, d.y - big * .66 - 16, '#1c1410', '#fff');
    // 次に行く方向の矢印
    if (S.mode === 'run') { const o = goal(), a = Math.atan2(o.y - S.y, o.x - S.x); if (near(o, S) > 70) { c.save(); c.translate(S.x + Math.cos(a) * 50, S.y + Math.sin(a) * 50); c.rotate(a); c.fillStyle = on ? '#fff7c9' : '#fff'; c.strokeStyle = '#120306'; c.lineWidth = 3; c.beginPath(); c.moveTo(11, 0); c.lineTo(-7, -9); c.lineTo(-2, 0); c.lineTo(-7, 9); c.closePath(); c.stroke(); c.fill(); c.restore(); } }
    c.setTransform(scale, 0, 0, scale, 0, 0); c.textBaseline = 'middle';
    if (mad && S.mode === 'run') { const v = c.createRadialGradient(W / 2, H / 2, H * .3, W / 2, H / 2, H * .62); v.addColorStop(0, 'rgba(229,32,43,0)'); v.addColorStop(1, 'rgba(229,32,43,.5)'); c.fillStyle = v; c.fillRect(0, 0, W, H); }
    if (S.mode === 'run') { for (let i = 0; i < papers.length; i++) { c.globalAlpha = i < S.got ? 1 : .3; c.fillStyle = '#fff'; c.fillRect(70 + i * 24, 16, 17, 22); c.fillStyle = '#e5202b'; for (const k of [5, 10, 15]) c.fillRect(73 + i * 24, 16 + k, 11, 2); } c.globalAlpha = 1;
      c.font = `15px ${FONT}`; c.textAlign = 'right'; c.fillStyle = '#fff'; c.fillText(S.hidden ? 'ボタンのふり中' : mad ? '逃げろ!' : on ? '出口へ!' : '', W - 14, 28);
      if (S.time < 5 && !S.stick) { c.textAlign = 'center'; c.font = `17px ${FONT}`; c.fillText('画面をなぞると走る', W / 2, H * .72); }
      if (S.stick) { const s = S.stick, k = W / cv.clientWidth, dx = (s.x - s.ox) * k, dy = (s.y - s.oy) * k, q = Math.hypot(dx, dy), m = Math.min(1, 34 / (q || 1)), r = cv.getBoundingClientRect(), ox = (s.ox - r.left) * k, oy = (s.oy - r.top) * k; c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 3; c.beginPath(); c.arc(ox, oy, 38, 0, TAU); c.stroke(); c.fillStyle = 'rgba(255,255,255,.45)'; c.beginPath(); c.arc(ox + dx * m, oy + dy * m, 17, 0, TAU); c.fill(); } }
    if (S.word) { c.textAlign = 'center'; c.font = `${Math.min(34, (W - 36) / S.word.s.length)}px ${FONT}`; c.lineWidth = 8; c.lineJoin = 'round'; c.strokeStyle = '#120306'; c.fillStyle = '#fff'; c.globalAlpha = Math.min(1, S.word.t * 4); c.strokeText(S.word.s, W / 2, H * .3); c.fillText(S.word.s, W / 2, H * .3); c.globalAlpha = 1; }
    if (S.fade > 0) { c.fillStyle = S.mode === 'out' ? `rgba(255,247,201,${S.fade})` : `rgba(12,2,5,${S.fade})`; c.fillRect(0, 0, W, H); }
  };

  const loop = now => { raf = requestAnimationFrame(loop); const d = Math.min(.1, (now - last) / 1000); last = now; acc += d; while (acc >= 1 / 60 && !dead) { acc -= 1 / 60; tick(1 / 60); } if (!dead) render(); };
  const down = e => { if (S.mode === 'run') S.stick = { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: e.clientX, y: e.clientY }; };
  // 指が遠くへ行ったら、中心もついて行く。すぐに向きを変えられる
  const move = e => { const s = S.stick; if (!s || s.id !== e.pointerId) return; s.x = e.clientX; s.y = e.clientY; const dx = s.x - s.ox, dy = s.y - s.oy, q = Math.hypot(dx, dy); if (q > 48) { s.ox = s.x - dx / q * 48; s.oy = s.y - dy / q * 48; } };
  const up = e => { if (S.stick?.id === e.pointerId) S.stick = null; }, no = e => e.preventDefault();
  const keys = e => { const on = e.type === 'keydown'; if (/^Arrow/.test(e.key)) { key[e.key] = on; if (S.mode === 'run') e.preventDefault(); } else if (on && !e.repeat && e.key === ' ' && S.mode === 'run') { e.preventDefault(); drop(); } };
  const away = () => { if (document.hidden) { S.stick = null; key = {}; } };
  cv.addEventListener('pointerdown', down); cv.addEventListener('touchstart', no, { passive: false }); cv.addEventListener('touchmove', no, { passive: false });
  addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up); addEventListener('keydown', keys); addEventListener('keyup', keys); addEventListener('resize', size); document.addEventListener('visibilitychange', away);
  const stop = () => { if (dead) return; dead = true; cancelAnimationFrame(raf); removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); removeEventListener('keydown', keys); removeEventListener('keyup', keys); removeEventListener('resize', size); document.removeEventListener('visibilitychange', away); cv.remove(); ui.remove(); tool.remove(); };
  size();
  load().then(a => {
    if (dead) return; A = a; last = performance.now(); raf = requestAnimationFrame(loop);
    const first = !have.length && level < 3;
    card(`<p>${first ? 'きみは、「いいえ」ボタンになった。' : 'また、裏側に落ちた。'}</p><h2 class="place">${L.name}</h2><p>${L.how}</p><ul class="rules"><li>点線のわくで止まると、<br>ふつうのボタンのふりができる</li><li>「はい」を置くと、<br>悪魔はそっちへ行く</li></ul>`, '逃げる', play);
  });
  return { S, tick, stop, drop, route, near, goal };
};
return { start, load, CLUES };
};
