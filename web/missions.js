// ミッションの部品。どの種類も run(m, box, done) で動き、done(クリア度0〜3, メモ) を1回だけ呼ぶ。
// 新しい種類は MISSIONS[type] を足すだけで陣に割り当てられる。
(function(){
const $ = (t, a = {}, ...kids) => { const e = document.createElement(t); for (const k in a) { if (k === 'on') for (const ev in a.on) e.addEventListener(ev, a.on[ev]); else if (k === 'text') e.textContent = a[k]; else e.setAttribute(k, a[k]); } kids.forEach(c => e.append(c)); return e; };
const norm = s => String(s).trim().normalize('NFKC').toLowerCase().replace(/[\s　。、！!？?]/g, '')
  .replace(/[ァ-ン]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60));
const lvByMin = (v, lv) => v >= lv[2] ? 3 : v >= lv[1] ? 2 : v >= lv[0] ? 1 : 0;   // 多いほど良い
const lvByMax = (v, lv) => v <= lv[2] ? 3 : v <= lv[1] ? 2 : v <= lv[0] ? 1 : 0;   // 小さいほど良い
const timer = (sec, el, end) => { const t0 = Date.now(); const id = setInterval(() => { const left = Math.max(0, sec - (Date.now() - t0) / 1000); el.textContent = '残り ' + left.toFixed(0) + '秒'; if (left <= 0) { clearInterval(id); end(); } }, 200); return () => clearInterval(id); };
const giveUp = (box, done, label = 'あきらめる（クリア度0）') => box.append($('button', { class: 'ghost', on: { click: () => done(0, 'あきらめ') } }, label));

const M = {};

// 謎解き・なぞなぞ・協力：答えを入れる。grade=hint ならヒントを使うほど下がる、time なら早いほど上
M.answer = (m, box, done) => {
  const t0 = Date.now(); let used = 0, miss = 0;
  const inp = $('input', { type: 'text', placeholder: '答え', autocomplete: 'off' });
  const msg = $('p', { class: 'msg' });
  const hints = $('div', { class: 'hints' });
  const check = () => {
    if (!inp.value.trim()) return;
    if (m.answers.some(a => norm(a) === norm(inp.value))) {
      const sec = (Date.now() - t0) / 1000;
      let lv = m.grade === 'time' ? lvByMax(sec, m.times.slice().reverse()) || 1 : Math.max(1, 3 - used);
      done(lv, m.grade === 'time' ? `${sec.toFixed(0)}秒で正解` : `ヒント${used}回で正解`);
    } else { miss++; msg.textContent = `ちがいます（${miss}回目）`; inp.select(); }
  };
  box.append($('form', { class: 'row', on: { submit: e => { e.preventDefault(); check(); } } }, inp, $('button', { class: 'go' }, '答える')), msg, hints);
  if (m.hints?.length) {
    const hb = $('button', { class: 'ghost', on: { click: () => { if (used >= m.hints.length) return; hints.append($('p', { class: 'hint' }, '💡 ' + m.hints[used++])); if (used >= m.hints.length) hb.disabled = true; } } }, 'ヒントを見る（1回ごとにクリア度 -1）');
    box.append(hb);
  }
  if (m.grade === 'time') box.append($('p', { class: 'small' }, `${m.times[0]}秒以内で3、${m.times[1]}秒以内で2、それ以降は1`));
  giveUp(box, done); setTimeout(() => inp.focus(), 50);
};

// 合言葉をいくつ集めたか（交渉）
M.keywords = (m, box, done) => {
  const got = new Set(); const list = $('p', { class: 'msg' }); const inp = $('input', { type: 'text', placeholder: '合言葉' });
  const upd = () => list.textContent = `集めた合言葉 ${got.size} / ${m.answers.length}： ${[...got].join('・')}`;
  box.append($('form', { class: 'row', on: { submit: e => { e.preventDefault(); const hit = m.answers.find(a => norm(a) === norm(inp.value)); if (hit) got.add(hit); else list.textContent = 'その合言葉はちがうみたい'; inp.value = ''; if (hit) upd(); } } }, inp, $('button', { class: 'go' }, '登録')), list,
    $('button', { class: 'go wide', on: { click: () => done(lvByMin(got.size, m.levels), `合言葉${got.size}個`) } }, 'これで決定'));
  upd();
};

// 10秒連打
M.tap = (m, box, done) => {
  let n = 0, on = false; const cnt = $('div', { class: 'big' }, '0'); const tm = $('p', { class: 'msg' }, `${m.levels[0]}回で1、${m.levels[1]}回で2、${m.levels[2]}回で3`);
  const pad = $('button', { class: 'pad' }, 'スタート');
  pad.addEventListener('pointerdown', e => {
    e.preventDefault();
    if (!on && n === 0) { on = true; pad.textContent = 'タップ！'; timer(m.seconds, tm, () => { on = false; pad.disabled = true; done(lvByMin(n, m.levels), `${n}回`); }); return; }
    if (on) { n++; cnt.textContent = n; }
  });
  box.append(cnt, pad, tm);
};

// ぴったりストップ
M.stop = (m, box, done) => {
  let t0 = 0, id = 0; const clock = $('div', { class: 'big' }, '0.00'); const b = $('button', { class: 'pad' }, 'スタート');
  b.addEventListener('click', () => {
    if (!t0) { t0 = performance.now(); b.textContent = 'ストップ！'; id = setInterval(() => { const s = (performance.now() - t0) / 1000; clock.textContent = s < 3 ? s.toFixed(2) : '?.??'; }, 30); return; }
    clearInterval(id); const s = (performance.now() - t0) / 1000, err = Math.abs(s - m.target); clock.textContent = s.toFixed(2); b.disabled = true;
    done(lvByMax(err, m.levels), `${s.toFixed(2)}秒（ずれ ${err.toFixed(2)}秒）`);
  });
  box.append(clock, b, $('p', { class: 'small' }, `ずれ ${m.levels[0]}秒以内で1、${m.levels[1]}で2、${m.levels[2]}で3`));
};

// 間違い探し：絵をその場で組み立てて、5か所だけ変える
M.diff = (m, box, done) => {
  const W = 300, H = 170;
  const base = [
    { k: 'sun', x: 250, y: 30, c: '#f4a300' }, { k: 'tree', x: 50, y: 110, c: '#2a9d4b' }, { k: 'tree', x: 95, y: 118, c: '#2a9d4b' },
    { k: 'house', x: 170, y: 100, c: '#c0504d' }, { k: 'cloud', x: 80, y: 35, c: '#ffffff' }, { k: 'bird', x: 150, y: 40, c: '#333' },
    { k: 'flower', x: 230, y: 150, c: '#e05297' }, { k: 'flower', x: 255, y: 150, c: '#e05297' }, { k: 'sign', x: 280, y: 120, c: '#1d7fe0' },
    { k: 'cat', x: 130, y: 150, c: '#555' }, { k: 'window', x: 170, y: 100, c: '#9fd3ff' }
  ];
  const changes = [
    i => ({ ...base[i], c: '#7b3fe4' }),           // 色が違う
    i => null,                                       // 消える
    i => ({ ...base[i], x: base[i].x + 18 }),        // ずれる
    i => ({ ...base[i], s: 1.5 }),                   // 大きい
  ];
  const pick = []; while (pick.length < 5) { const i = Math.floor(Math.random() * base.length); if (!pick.includes(i)) pick.push(i); }
  const alt = base.map((o, i) => pick.includes(i) ? changes[pick.indexOf(i) % changes.length](i) : o);
  const draw = o => {
    if (!o) return ''; const s = o.s || 1, t = `translate(${o.x} ${o.y}) scale(${s})`;
    const sh = {
      sun: `<circle r="16" fill="${o.c}"/>`, tree: `<rect x="-4" y="0" width="8" height="28" fill="#7a4b2a"/><circle cy="-6" r="18" fill="${o.c}"/>`,
      house: `<rect x="-30" y="-20" width="60" height="45" fill="${o.c}"/><path d="M-36 -20 L0 -48 L36 -20Z" fill="#6b3a2a"/>`,
      cloud: `<ellipse rx="26" ry="11" fill="${o.c}" stroke="#bbb"/><ellipse cx="14" cy="-7" rx="14" ry="9" fill="${o.c}"/>`,
      bird: `<path d="M-10 0 Q-5 -8 0 0 Q5 -8 10 0" fill="none" stroke="${o.c}" stroke-width="2.5"/>`,
      flower: `<circle r="6" fill="${o.c}"/><circle r="2.5" fill="#ffd400"/><rect x="-1" y="5" width="2" height="12" fill="#2a9d4b"/>`,
      sign: `<rect x="-2" y="0" width="4" height="30" fill="#888"/><rect x="-14" y="-14" width="28" height="16" fill="${o.c}"/>`,
      cat: `<ellipse rx="12" ry="8" fill="${o.c}"/><circle cx="12" cy="-6" r="6" fill="${o.c}"/><path d="M8 -11 L10 -16 L13 -11Z M13 -11 L16 -16 L17 -10Z" fill="${o.c}"/>`,
      window: `<rect x="-10" y="-8" width="20" height="16" fill="${o.c}" stroke="#fff"/>`
    }[o.k];
    return `<g transform="${t}">${sh}</g>`;
  };
  const svg = list => `<svg viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="#bfe6ff"/><rect y="135" width="${W}" height="35" fill="#9fd67c"/>${list.map(draw).join('')}</svg>`;
  const top = $('div', { class: 'pic' }); top.innerHTML = svg(base);
  const bot = $('div', { class: 'pic tap' }); bot.innerHTML = svg(alt);
  const found = new Set(); const tm = $('p', { class: 'msg' }); const st = $('p', { class: 'msg' }, '見つけた 0 / 5');
  let fin = false; const end = () => { if (fin) return; fin = true; stop(); done(lvByMin(found.size, m.levels), `${found.size}か所`); };
  bot.addEventListener('click', e => {
    const r = bot.querySelector('svg').getBoundingClientRect(); const x = (e.clientX - r.left) / r.width * W, y = (e.clientY - r.top) / r.height * H;
    pick.forEach(i => { const o = base[i]; if (Math.hypot(o.x - x, o.y - y) < 30 && !found.has(i)) { found.add(i); bot.querySelector('svg').insertAdjacentHTML('beforeend', `<circle cx="${o.x}" cy="${o.y}" r="24" fill="none" stroke="#e63946" stroke-width="4"/>`); } });
    st.textContent = `見つけた ${found.size} / 5`; if (found.size === 5) end();
  });
  box.append(top, bot, st, tm, $('button', { class: 'ghost', on: { click: end } }, 'ここで終わる'));
  const stop = timer(m.seconds, tm, end);
};

// 長さ推定
M.estimate = (m, box, done) => {
  const inp = $('input', { type: 'number', inputmode: 'decimal', step: 'any', placeholder: '何' + m.unit });
  box.append($('form', { class: 'row', on: { submit: e => { e.preventDefault(); const v = parseFloat(inp.value); if (!(v > 0)) return; const err = Math.abs(v - m.answer) / m.answer; done(lvByMax(err, m.levels), `答え ${v}${m.unit}／正解 ${m.answer}${m.unit}（ずれ ${(err * 100).toFixed(0)}%）`); } } }, inp, $('span', {}, m.unit), $('button', { class: 'go' }, 'これで勝負')),
    $('p', { class: 'small' }, `ずれ ${m.levels[2] * 100}%以内で3、${m.levels[1] * 100}%以内で2、${m.levels[0] * 100}%以内で1`));
};

// 運勝負
M.luck = (m, box, done) => {
  const face = $('div', { class: 'big' }, '🎲 🎲'); const b = $('button', { class: 'pad' }, 'ふる！');
  b.addEventListener('click', () => {
    b.disabled = true; let k = 0; const id = setInterval(() => {
      const a = 1 + Math.floor(Math.random() * 6), c = 1 + Math.floor(Math.random() * 6); face.textContent = `${'⚀⚁⚂⚃⚄⚅'[a - 1]} ${'⚀⚁⚂⚃⚄⚅'[c - 1]}`;
      if (++k > 14) { clearInterval(id); const s = a + c; done(s >= 10 ? 3 : s >= 7 ? 2 : 1, `合計 ${s}`); }
    }, 90);
  });
  box.append(face, b);
};

// 写真収集：カメラで撮ってチームで確認（判定は自己申告）
M.collect = (m, box, done) => {
  const got = {}; const tm = $('p', { class: 'msg' });
  const grid = $('div', { class: 'collect' });
  m.items.forEach((it, i) => {
    const img = $('img', { alt: '' }); const f = $('input', { type: 'file', accept: 'image/*', capture: 'environment' });
    f.addEventListener('change', () => { const file = f.files[0]; if (!file) return; img.src = URL.createObjectURL(file); got[i] = 1; cell.classList.add('ok'); });
    const cell = $('label', { class: 'cell' }, img, $('span', {}, it), f); grid.append(cell);
  });
  let fin = false; const end = () => { if (fin) return; fin = true; stop(); const n = Object.keys(got).length; done(lvByMin(n, m.levels), `${n}枚`); };
  box.append(grid, tm, $('button', { class: 'go wide', on: { click: end } }, '撮り終わった'));
  const stop = timer(m.seconds, tm, end);
};

// 記憶力
M.memory = (m, box, done) => {
  const pool = '🍎🍌🍇🍓🐶🐱🐸🐧🚗🚲✈️⛵🌸🌻⭐🌙🔑🎈📚🎸🍙🍣🦀🐙'.match(/\p{Extended_Pictographic}\uFE0F?/gu);
  const sh = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(v => v[1]);
  const all = sh(pool).slice(0, 16), ans = all.slice(0, m.count);
  const g = $('div', { class: 'emo' }); const msg = $('p', { class: 'msg' }, `${m.show}秒で覚えて！`);
  sh(ans).forEach(e => g.append($('span', {}, e))); box.append(g, msg);
  setTimeout(() => {
    g.innerHTML = ''; msg.textContent = '出てきたものを全部タップ'; const sel = new Set();
    sh(all).forEach(e => { const b = $('button', { class: 'emo-b', on: { click: () => { sel.has(e) ? sel.delete(e) : sel.add(e); b.classList.toggle('on'); } } }, e); g.append(b); });
    box.append($('button', { class: 'go wide', on: { click: () => { const hit = [...sel].filter(e => ans.includes(e)).length, bad = sel.size - hit, sc = Math.max(0, hit - bad); done(lvByMin(sc, m.levels), `正解${hit}・まちがい${bad}`); } } }, 'これで決定'));
  }, m.show * 1000);
};

// 自己判定（音声・協力など、その場で見て決める物）。録音付きにもできる
M.judge = (m, box, done) => {
  if (m.record) box.append($('p', { class: 'small' }, '録音は下のボタンでスマホの録音を使えます（試作では保存しません）'), $('input', { type: 'file', accept: 'audio/*', capture: '' }));
  box.append($('p', { class: 'msg' }, 'チームで聞き比べて、当てはまる物を選んでください'));
  m.rubric.forEach((r, i) => box.append($('button', { class: 'go wide', on: { click: () => done(i + 1, r) } }, `クリア度${i + 1}：${r}`)));
  giveUp(box, done);
};

// 写真から場所探し：目的地に立ったらクリア。早いほど上
M.place = (m, box, done, ctx) => {
  const t0 = Date.now(); const st = $('p', { class: 'msg' });
  if (m.photo) box.append($('img', { class: 'clue', src: m.photo, alt: '手がかりの写真' })); else box.append($('p', { class: 'clue-t' }, '手がかり：' + m.clue));
  box.append(st); let fin = false;
  const id = setInterval(() => {
    const d = ctx.distTo(m.target), sec = (Date.now() - t0) / 1000;
    st.textContent = `経過 ${sec.toFixed(0)}秒` + (d != null ? `／目的地までの距離はヒミツ` : '');
    if (d != null && d < m.radius + ctx.slack() && !fin) { fin = true; clearInterval(id); done(lvByMax(sec, m.times.slice().reverse()) || 1, `${sec.toFixed(0)}秒で到着`); }
  }, 1000);
  box.append($('p', { class: 'small' }, `${m.times[0] / 60}分以内で3、${m.times[1] / 60}分以内で2、それ以降は1。この画面のまま歩いてOK`));
  giveUp(box, (lv, n) => { clearInterval(id); done(lv, n); });
};

// 4択クイズ：全問を合計○秒で。調べるひまを与えず、得意な人が光る
M.quiz = (m, box, done) => {
  const qs = m.questions.map(q => ({ ...q, order: [0, 1, 2, 3].sort(() => Math.random() - .5) }));
  let i = 0, ok = 0, fin = false; const tm = $('p', { class: 'msg' }), area = $('div');
  const end = () => { if (fin) return; fin = true; stop(); done(lvByMin(ok, m.levels), `${qs.length}問中${ok}問正解`); };
  const show = () => {
    if (i >= qs.length) return end(); const q = qs[i]; area.innerHTML = '';
    area.append($('p', { class: 'small' }, `${i + 1} / ${qs.length}問`), $('p', { class: 'mtext' }, q.q));
    q.order.forEach(k => area.append($('button', { class: 'go wide', on: { click: () => { if (k === q.a) ok++; i++; show(); } } }, q.choices[k])));
  };
  box.append(tm, area, $('p', { class: 'small' }, `${m.levels[0]}問で1、${m.levels[1]}問で2、${m.levels[2]}問で3`)); show();
  const stop = timer(m.seconds, tm, end);
};

// 方角当て：スマホを目標（富士山など）に向けて「ここ！」。コンパスが無い端末はダイヤルで答える
M.compass = (m, box, done) => {
  let head = null; const big = $('div', { class: 'big' }, '--°'); const msg = $('p', { class: 'small' });
  const on = e => { const h = e.webkitCompassHeading != null ? e.webkitCompassHeading : (e.absolute || e.type === 'deviceorientationabsolute') && e.alpha != null ? 360 - e.alpha : null; if (h != null) { head = (h + 360) % 360; big.textContent = head.toFixed(0) + '°'; } };
  const start = async () => {
    try { if (window.DeviceOrientationEvent?.requestPermission) await DeviceOrientationEvent.requestPermission(); } catch (e) {}
    addEventListener('deviceorientationabsolute', on); addEventListener('deviceorientation', on);
    setTimeout(() => { if (head == null) { msg.textContent = 'コンパスが使えないので、下のダイヤルで方角を選んでね'; dial.style.display = 'block'; } }, 2500);
  };
  const dial = $('input', { type: 'range', min: 0, max: 359, value: 0, style: 'display:none;width:100%' });
  dial.addEventListener('input', () => { head = +dial.value; big.textContent = head + '°'; });
  const fin = () => { if (head == null) return; removeEventListener('deviceorientationabsolute', on); removeEventListener('deviceorientation', on);
    let err = Math.abs(((head - m.bearing) % 360 + 540) % 360 - 180); done(lvByMax(err, m.levels), `向けた方角 ${head.toFixed(0)}°（正解 ${m.bearing}°、ずれ ${err.toFixed(0)}°）`); };
  box.append(big, msg, dial, $('button', { class: 'go wide', on: { click: start } }, 'コンパスを使う'), $('button', { class: 'pad', on: { click: fin } }, 'ここ！'),
    $('p', { class: 'small' }, `ずれ ${m.levels[2]}°以内で3、${m.levels[1]}°以内で2、${m.levels[0]}°以内で1。北が0°、東が90°`));
};

window.MISSIONS = M;
window.MISSION_TYPES = { answer: '答えを入れる（謎解き・なぞなぞ・協力）', keywords: '合言葉を集める（交渉）', tap: '連打', stop: 'ぴったりストップ', diff: '間違い探し', estimate: '長さ推定', luck: '運勝負', collect: '写真収集', memory: '記憶力', judge: '自己判定（音声など）', place: '写真から場所探し', quiz: '4択クイズ（時間制限）', compass: '方角当て' };
})();
