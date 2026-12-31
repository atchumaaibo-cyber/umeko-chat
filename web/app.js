// 街中リアル陣取り 試作 v1 ― 1台のスマホ（またはPC）で動く版。
// 対戦相手との同期はまだ無い（チーム切り替えで1台で回す）。同期は v2 で付ける。
(function(){
const KEY = 'jintori_v1';
const el = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ITEMS = {
  expand: { name: '拡張', icon: '➕', text: '次にとった陣の塗りが1周広がる' },
  barrier: { name: 'バリア', icon: '🛡', text: '自分の陣1つを10分間守る（挑戦できなくなる）' },
  fort: { name: '要塞化', icon: '🏯', text: '自分の陣1つの奪取に必要なクリア度を+1' },
  weaken: { name: '弱体化', icon: '🔻', text: '敵の陣1つの奪取に必要なクリア度を-1' },
  scout: { name: '偵察', icon: '🔭', text: '好きな陣のミッションを先に見る' },
  swap: { name: '交換券', icon: '🔄', text: '挑戦中のミッションを別のものに変える' },
  chest: { name: '宝箱', icon: '🎁', text: '開けると何かのアイテムに変わる' }
};

// ---------- 状態 ----------
let cfg, st;
function fresh() { return { spots: {}, inv: {}, team: cfg.teams[0].id, startAt: 0, log: [], expand: {}, cool: {} }; }
function load() {
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s?.cfg) { cfg = s.cfg; st = s.st; return; } } catch (e) {}
  cfg = JSON.parse(JSON.stringify(window.JINTORI_DEFAULT)); st = fresh();
}
function save() { try { localStorage.setItem(KEY, JSON.stringify({ cfg, st })); } catch (e) {} }
const team = id => cfg.teams.find(t => t.id === id);
const spot = id => cfg.spots.find(s => s.id === id);
const mission = id => cfg.missions.find(m => m.id === id);
const log = t => { st.log.unshift(new Date().toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' }) + ' ' + t); st.log = st.log.slice(0, 200); };

// ---------- 座標と六角マス ----------
const R3 = Math.sqrt(3);
let lat0, lng0, kx, ky;
function setOrigin() { [lat0, lng0] = cfg.center; ky = 110540; kx = 111320 * Math.cos(lat0 * Math.PI / 180); }
const toXY = (lat, lng) => [(lng - lng0) * kx, (lat - lat0) * ky];
const toLL = (x, y) => [lat0 + y / ky, lng0 + x / kx];
function dist(a, b) { const R = 6371e3, t = Math.PI / 180, dLa = (b[0] - a[0]) * t, dLo = (b[1] - a[1]) * t; const x = Math.sin(dLa / 2) ** 2 + Math.cos(a[0] * t) * Math.cos(b[0] * t) * Math.sin(dLo / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); }
function hexOf(lat, lng) {
  const [x, y] = toXY(lat, lng), s = cfg.hexSize;
  let q = (R3 / 3 * x - y / 3) / s, r = (2 / 3 * y) / s, z = -q - r;
  let rq = Math.round(q), rr = Math.round(r), rz = Math.round(z);
  const dq = Math.abs(rq - q), dr = Math.abs(rr - r), dz = Math.abs(rz - z);
  if (dq > dr && dq > dz) rq = -rr - rz; else if (dr > dz) rr = -rq - rz;
  return [rq, rr];
}
const hexDist = (a, b) => (Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[0] + a[1] - b[0] - b[1])) / 2;
function hexPoly(q, r) {
  const s = cfg.hexSize, cx = s * R3 * (q + r / 2), cy = s * 1.5 * r, pts = [];
  for (let i = 0; i < 6; i++) { const a = Math.PI / 180 * (60 * i + 30); pts.push(toLL(cx + s * Math.cos(a), cy + s * Math.sin(a))); }
  return pts;
}

// ---------- 塗り計算 ----------
function zoneOwner(zid) {
  const ss = cfg.spots.filter(s => s.zone === zid); if (!ss.length) return null;
  const o = st.spots[ss[0].id]?.team; return o && ss.every(s => st.spots[s.id]?.team === o) ? o : null;
}
function rings(s) {
  const o = st.spots[s.id]; if (!o) return -1;
  return cfg.paintRings[o.level] + (o.bonus || 0) + (zoneOwner(s.zone) === o.team ? cfg.zoneBonus : 0);
}
function paint() {
  const cells = new Map();
  for (const s of cfg.spots) {
    const o = st.spots[s.id]; if (!o) continue; const n = rings(s), c = hexOf(s.lat, s.lng);
    for (let dq = -n; dq <= n; dq++) for (let dr = Math.max(-n, -dq - n); dr <= Math.min(n, -dq + n); dr++) {
      const k = (c[0] + dq) + ',' + (c[1] + dr), d = hexDist([0, 0], [dq, dr]), cur = cells.get(k);
      if (!cur || d < cur.d || (d === cur.d && o.at > cur.at)) cells.set(k, { team: o.team, d, at: o.at });
    }
  }
  return cells;
}

// ---------- 地図 ----------
let map, hexLayer, spotLayer, meMarker, accCircle;
const pos = { ll: null, acc: 0, sim: false, last: null, fast: 0 };
function initMap() {
  map = L.map('map', { zoomControl: false, attributionControl: true }).setView(cfg.center, 16);
  L.tileLayer('https://cyberjapandata.gsi.go.jp/xyz/pale/{z}/{x}/{y}.png', { maxZoom: 19, maxNativeZoom: 18, attribution: '地理院タイル' }).addTo(map);
  hexLayer = new InkLayer().addTo(map); spotLayer = L.layerGroup().addTo(map);
  map.on('click', e => { if (adminAdd) return addSpotAt(e.latlng); if (pos.sim) setPos([e.latlng.lat, e.latlng.lng], 5); });
}
// インクで塗る層：同じチームのしぶきを1枚の絵にまとめてから半透明で重ねる（重なりが濃くならない）
const InkLayer = L.Layer.extend({
  onAdd(m) { this.c = L.DomUtil.create('canvas', 'ink'); m.getPanes().overlayPane.appendChild(this.c); m.on('moveend zoomend resize viewreset', this.draw, this); m.on('zoomstart', () => this.c.style.opacity = 0); this.draw(); },
  set(cells) { this.cells = cells; this.draw(); },
  draw() {
    const m = this._map; if (!m || !this.cells) return; const sz = m.getSize(), c = this.c, dpr = window.devicePixelRatio || 1;
    c.width = sz.x * dpr; c.height = sz.y * dpr; c.style.width = sz.x + 'px'; c.style.height = sz.y + 'px'; c.style.opacity = 1;
    L.DomUtil.setPosition(c, m.containerPointToLayerPoint([0, 0]));
    const ctx = c.getContext('2d'); ctx.scale(dpr, dpr);
    const p0 = m.latLngToContainerPoint(cfg.center), p1 = m.latLngToContainerPoint(toLL(cfg.hexSize, 0)), px = Math.abs(p1.x - p0.x);
    const off = document.createElement('canvas'); off.width = c.width; off.height = c.height; const o = off.getContext('2d'); o.scale(dpr, dpr);
    for (const t of cfg.teams) {
      o.clearRect(0, 0, sz.x, sz.y); o.fillStyle = t.color; let any = false;
      for (const [k, v] of this.cells) {
        if (v.team !== t.id) continue; any = true; const [q, r] = k.split(',').map(Number);
        const pt = m.latLngToContainerPoint(toLL(cfg.hexSize * R3 * (q + r / 2), cfg.hexSize * 1.5 * r));
        let h = 0; for (const ch of k + t.id) h = (h * 31 + ch.charCodeAt(0)) >>> 0; const rnd = () => (h = (h * 1103515245 + 12345) >>> 0) / 4294967296;
        o.beginPath(); o.arc(pt.x + (rnd() - .5) * px * .3, pt.y + (rnd() - .5) * px * .3, px * (1.05 + rnd() * .15), 0, 7); o.fill();
        for (let i = 0; i < 3; i++) { const a = rnd() * 6.28, d = px * (1.1 + rnd() * .6); o.beginPath(); o.arc(pt.x + Math.cos(a) * d, pt.y + Math.sin(a) * d, px * (.12 + rnd() * .22), 0, 7); o.fill(); }
      }
      if (any) { ctx.globalAlpha = .78; ctx.drawImage(off, 0, 0, sz.x, sz.y); }
    }
  }
});
function drawMap() {
  spotLayer.clearLayers();
  const cells = paint(); hexLayer.set(cells);
  const near = nearSpot();
  cfg.spots.forEach((s, i) => {
    const o = st.spots[s.id], col = o ? team(o.team).color : '#fff';
    const badge = o ? '★'.repeat(o.level) : (i + 1);
    const ic = L.divIcon({ className: '', iconSize: [34, 34], iconAnchor: [17, 17], html: `<div class="spot-ic${near?.id === s.id ? ' near' : ''}" style="background:${col}"><b>${badge}</b></div>` });
    L.marker([s.lat, s.lng], { icon: ic }).addTo(spotLayer).on('click', () => spotInfo(s));
    L.circle([s.lat, s.lng], { radius: cfg.arriveRadius, color: '#fff', weight: 1.5, dashArray: '3 6', fill: false, interactive: false }).addTo(spotLayer);
  });
  return cells;
}

// ---------- 位置 ----------
const slack = () => Math.min(pos.acc || 0, cfg.gpsSlack);
function setPos(ll, acc) {
  const now = Date.now();
  if (pos.last && !pos.sim) { const v = dist(pos.last.ll, ll) / ((now - pos.last.t) / 1000); pos.fast = v > 3.2 ? pos.fast + 1 : 0; el('warn').style.display = pos.fast >= 3 ? 'block' : 'none'; }
  pos.last = { ll, t: now }; pos.ll = ll; pos.acc = acc;
  if (!meMarker) { meMarker = L.marker(ll, { icon: L.divIcon({ className: '', html: '<div class="me-ic"></div>', iconSize: [18, 18], iconAnchor: [9, 9] }), zIndexOffset: 1000 }).addTo(map); accCircle = L.circle(ll, { radius: acc, weight: 0, fillOpacity: .12 }).addTo(map); }
  meMarker.setLatLng(ll); accCircle.setLatLng(ll).setRadius(acc || 1);
  render();
}
function startGeo() {
  if (!navigator.geolocation) return;
  navigator.geolocation.watchPosition(p => { if (!pos.sim) setPos([p.coords.latitude, p.coords.longitude], p.coords.accuracy); }, () => {}, { enableHighAccuracy: true, maximumAge: 5000 });
}
function nearSpot() {
  if (!pos.ll) return null; let best = null, bd = 1e9;
  for (const s of cfg.spots) { const d = dist(pos.ll, [s.lat, s.lng]); if (d < cfg.arriveRadius + slack() && d < bd) { bd = d; best = s; } }
  return best;
}

// ---------- 画面 ----------
function timeLeft() { if (!st.startAt) return null; return cfg.minutes * 60 - (Date.now() - st.startAt) / 1000; }
function render() {
  const cells = drawMap();
  el('teams').innerHTML = cfg.teams.map(t => `<button data-t="${t.id}" class="${t.id === st.team ? 'on' : ''}" style="background:${t.color}">${esc(t.name)}</button>`).join('');
  const cnt = {}; for (const v of cells.values()) cnt[v.team] = (cnt[v.team] || 0) + 1; const tot = Object.values(cnt).reduce((a, b) => a + b, 0);
  const area = n => Math.round(n * 1.5 * R3 * cfg.hexSize ** 2);
  el('score').innerHTML = tot ? cfg.teams.filter(t => cnt[t.id]).map(t => `<div style="width:${cnt[t.id] / tot * 100}%;background:${t.color}">${esc(t.name.replace('チーム', ''))} ${(area(cnt[t.id]) / 10000).toFixed(2)}ha</div>`).join('') : '<div style="width:100%;color:#555">まだどこも塗られていません</div>';
  const s = nearSpot(), me = st.team, o = s && st.spots[s.id];
  let msg, btn = '';
  if (!pos.ll) msg = pos.sim ? '地図をタップすると、そこへ移動します（机上テスト）' : '位置を探しています…（メニュー →「机上テスト」で地図タップ移動）';
  else if (!s) { const n = nearest(); msg = n ? `いちばん近い陣：<b>${esc(n.s.name)}</b>（約${Math.round(n.d)}m）` : '陣がありません'; }
  else {
    const cd = (st.cool[me + s.id] || 0) - Date.now();
    if (cd > 0) msg = `<b>${esc(s.name)}</b> に到着。再挑戦まであと ${Math.ceil(cd / 1000)}秒`;
    else if (!o) { msg = `<b>${esc(s.name)}</b> に到着！ だれの陣でもありません`; btn = 'ミッションに挑戦'; }
    else if (o.team === me) { msg = `<b>${esc(s.name)}</b> は自分たちの陣（クリア度${o.level}）`; if (o.level < 3) btn = 'もう一度挑戦して広げる'; }
    else if (o.barrier > Date.now()) msg = `<b>${esc(s.name)}</b> は${esc(team(o.team).name)}のバリア中（あと${Math.ceil((o.barrier - Date.now()) / 60000)}分）`;
    else { msg = `<b>${esc(s.name)}</b> は${esc(team(o.team).name)}の陣。奪うにはクリア度${needSteal(o)}以上`; btn = '奪いに挑戦'; }
  }
  const tl = timeLeft(); if (tl != null && tl <= 0) { btn = ''; msg = 'しゅうりょう！ メニュー →「結果」'; }
  el('status').innerHTML = msg;
  el('act').innerHTML = btn && st.startAt ? `<button class="go" id="challenge">${btn}</button>` : (!st.startAt ? '<button class="go" id="startBtn">ゲーム開始</button>' : '');
  const inv = st.inv[me] || [];
  el('items').innerHTML = inv.length ? inv.map((k, i) => `<button data-i="${i}">${ITEMS[k].icon} ${ITEMS[k].name}</button>`).join('') : '<span class="small">アイテムなし（クリア度3で必ず、2で時々もらえる）</span>';
  document.documentElement.style.setProperty('--panel', el('panel').offsetHeight + 'px');
  save();
}
function nearest() { let b = null; for (const s of cfg.spots) { const d = dist(pos.ll, [s.lat, s.lng]); if (!b || d < b.d) b = { s, d }; } return b; }
const needSteal = o => Math.max(1, Math.min(3, cfg.stealNeed + (o.fort ? 1 : 0) - (o.weak ? 1 : 0)));
function tick() {
  const tl = timeLeft();
  el('clock').textContent = tl == null ? '開始前' : tl <= 0 ? '終了' : `のこり ${Math.floor(tl / 60)}:${String(Math.floor(tl % 60)).padStart(2, '0')}`;
  if (tl != null && tl <= 0 && !st.ended) { st.ended = true; render(); showResult(); }
}

// ---------- シート（ポップアップ） ----------
const sheet = (html, keep) => { el('sheetBody').innerHTML = html; el('sheet').classList.add('on'); el('sheet').dataset.keep = keep ? 1 : ''; return el('sheetBody'); };
const close = () => { el('sheet').classList.remove('on'); render(); };
el('sheet').addEventListener('click', e => { if (e.target.id === 'sheet' && !el('sheet').dataset.keep) close(); });

function spotInfo(s) {
  const o = st.spots[s.id], m = mission(s.mission), zo = zoneOwner(s.zone), z = cfg.zones.find(z => z.id === s.zone);
  sheet(`<h2>${esc(s.name)}</h2><p>${o ? `${esc(team(o.team).name)}の陣・クリア度${o.level}・塗り${rings(s)}周${o.fort ? '・要塞' : ''}${o.weak ? '・弱体化' : ''}${o.barrier > Date.now() ? '・バリア中' : ''}` : 'だれの陣でもない'}</p>
  <p class="small">${esc(z?.name || '')}${zo ? `：${esc(team(zo).name)}が独占中（塗り+${cfg.zoneBonus}周）` : ''}</p>
  <p>ミッション：<span class="kind">${esc(m?.kind || '?')}</span> （内容は着いてからのお楽しみ。偵察で先に見られる）</p>
  ${pos.sim ? `<button class="go" id="jump" data-s="${s.id}">ここへ移動（机上テスト）</button> ` : ''}<button class="ghost" id="x">閉じる</button>`);
}

function startMission(s, forced) {
  const o = st.spots[s.id], me = st.team;
  const mode = !o ? 'new' : o.team === me ? 'up' : 'steal';
  const m = forced || mission(s.mission);
  const need = mode === 'steal' ? needSteal(o) : 1;
  const b = sheet(`<span class="kind">${esc(m.kind)}</span><h2>${esc(m.title)}</h2>
    <p class="small">${mode === 'steal' ? `奪取：クリア度${need}以上で${esc(team(o.team).name)}から奪える` : mode === 'up' ? `今のクリア度${o.level}より上なら塗りが広がる` : 'クリア度1〜3で塗れる広さが変わる'}</p>
    <div class="mtext">${esc(m.text)}</div><div id="mbox"></div>
    ${(st.inv[me] || []).includes('swap') && !forced ? '<button class="ghost" id="useSwap">🔄 交換券で別のミッションにする</button>' : ''}`, true);
  let finished = false;
  const done = (lv, note) => { if (finished) return; finished = true; finish(s, m, mode, need, lv, note); };
  window.MISSIONS[m.type](m, el('mbox'), done, { distTo: t => pos.ll ? dist(pos.ll, t) : null, slack });
  const sw = el('useSwap'); if (sw) sw.onclick = () => { if (finished) return; finished = true; useItem('swap'); const pool = cfg.missions.filter(x => x.id !== m.id); startMission(s, pool[Math.floor(Math.random() * pool.length)]); };
}

function finish(s, m, mode, need, lv, note) {
  const me = st.team, o = st.spots[s.id];
  let res;
  if (lv <= 0) res = 'ざんねん…陣はとれませんでした';
  else if (mode === 'steal' && lv < need) res = `クリア度${lv}。奪うにはあと少し（${need}が必要）`;
  else if (mode === 'up' && lv <= o.level) res = `クリア度${lv}。今の${o.level}を超えられず、そのまま`;
  else {
    const bonus = st.expand[me] ? 1 : 0; if (bonus) delete st.expand[me];
    st.spots[s.id] = { team: me, level: lv, at: Date.now(), bonus: (mode === 'up' ? o.bonus || 0 : 0) + bonus };
    res = mode === 'steal' ? `奪取成功！ ${esc(team(o.team).name)}から${esc(s.name)}を奪った` : `${esc(s.name)}を${mode === 'up' ? '広げた' : 'とった'}！ 塗り${rings(s)}周`;
    if (bonus) res += '（拡張つき）';
    const z = zoneOwner(s.zone); if (z === me) res += `<br>🎉 ${esc(cfg.zones.find(x => x.id === s.zone).name)}を独占！ 塗りが大きく広がる`;
  }
  const ok = lv > 0 && !(mode === 'steal' && lv < need) && !(mode === 'up' && lv <= o.level);
  if (!ok) st.cool[me + s.id] = Date.now() + 120000;
  let gift = '';
  if (lv >= 3 || (lv === 2 && Math.random() < .4)) { const k = randItem(); (st.inv[me] = st.inv[me] || []).push(k); gift = `<p>アイテムゲット：${ITEMS[k].icon} <b>${ITEMS[k].name}</b>（${ITEMS[k].text}）</p>`; }
  log(`${team(me).name} ${s.name}「${m.title}」クリア度${lv}（${note || ''}）${ok ? '→成功' : ''}`);
  sheet(`<div class="result">${ok ? splatSvg(team(me).color) : ''}<p class="kind">${esc(m.kind)}・${esc(m.title)}</p><div class="stars">${'★'.repeat(lv)}${'☆'.repeat(3 - lv)}</div><p class="small">${esc(note || '')}</p><h2>${res}</h2>${gift}<button class="go wide" id="x">地図にもどる</button></div>`);
}
function splatSvg(col) {
  let d = ''; const n = 14; for (let i = 0; i < n; i++) { const a = i / n * 6.283, r = 60 + Math.random() * 35, x = 150 + Math.cos(a) * r, y = 110 + Math.sin(a) * r * .7; d += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(18 + Math.random() * 16).toFixed(0)}"/>`; const r2 = r + 30 + Math.random() * 40; d += `<circle cx="${(150 + Math.cos(a) * r2).toFixed(0)}" cy="${(110 + Math.sin(a) * r2 * .7).toFixed(0)}" r="${(4 + Math.random() * 8).toFixed(0)}"/>`; }
  return `<svg class="splat" viewBox="0 0 300 220" preserveAspectRatio="xMidYMid meet" fill="${col}"><ellipse cx="150" cy="110" rx="80" ry="58"/>${d}</svg>`;
}
const randItem = () => { const ks = Object.keys(ITEMS); return ks[Math.floor(Math.random() * ks.length)]; };

// ---------- アイテム ----------
function useItem(k) { const inv = st.inv[st.team]; inv.splice(inv.indexOf(k), 1); log(`${team(st.team).name} ${ITEMS[k].name}を使った`); }
function itemMenu(i) {
  const k = st.inv[st.team][i], it = ITEMS[k], me = st.team;
  const mine = cfg.spots.filter(s => st.spots[s.id]?.team === me), enemy = cfg.spots.filter(s => st.spots[s.id] && st.spots[s.id].team !== me);
  const pickList = (arr, act) => arr.length ? `<ul class="list">${arr.map(s => `<li><span>${esc(s.name)}</span><button class="go" data-use="${k}" data-s="${s.id}" data-a="${act}">これに使う</button></li>`).join('')}</ul>` : '<p class="small">使える陣がありません</p>';
  let body = '';
  if (k === 'expand') body = '<button class="go wide" data-use="expand">使う（次にとる陣が広くなる）</button>';
  if (k === 'barrier' || k === 'fort') body = pickList(mine, k);
  if (k === 'weaken') body = pickList(enemy, k);
  if (k === 'scout') body = pickList(cfg.spots, k);
  if (k === 'swap') body = '<p class="small">ミッションの画面で使えます</p>';
  if (k === 'chest') body = '<button class="go wide" data-use="chest">開ける！</button>';
  sheet(`<h2>${it.icon} ${it.name}</h2><p>${it.text}</p>${body}<button class="ghost wide" id="x">閉じる</button>`);
}
function applyItem(k, sid) {
  const o = sid && st.spots[sid];
  if (k === 'chest') { useItem('chest'); const n = randItem(); st.inv[st.team].push(n); return sheet(`<div class="result"><div class="stars">🎁</div><h2>${ITEMS[n].icon} ${ITEMS[n].name}が出た！</h2><p>${ITEMS[n].text}</p><button class="go wide" id="x">OK</button></div>`); }
  if (k === 'scout') { const s = spot(sid), m = mission(s.mission); useItem(k); return sheet(`<h2>🔭 ${esc(s.name)}のミッション</h2><span class="kind">${esc(m.kind)}</span><h2>${esc(m.title)}</h2><div class="mtext">${esc(m.text)}</div><p class="small">チームで作戦を立てて、得意な人を送り込もう</p><button class="go wide" id="x">閉じる</button>`); }
  useItem(k);
  if (k === 'expand') st.expand[st.team] = 1;
  if (k === 'barrier') o.barrier = Date.now() + 600000;
  if (k === 'fort') { o.fort = true; o.weak = false; }
  if (k === 'weaken') { if (o.fort) o.fort = false; else o.weak = true; }
  close();
}

// ---------- メニュー・管理 ----------
let adminAdd = false;
function menu() {
  sheet(`<h2>メニュー</h2>
  <ul class="list">
   <li><span>机上テスト（地図タップで移動）</span><button class="go" id="simT">${pos.sim ? 'やめる（GPSにもどす）' : 'はじめる'}</button></li>
   <li><span>戦況と記録</span><button class="go" id="logB">見る</button></li>
   <li><span>結果</span><button class="go" id="resB">見る</button></li>
   <li><span>管理画面（陣・ミッション・ルールの数字）</span><button class="go" id="admB">開く</button></li>
   <li><span>ゲームをリセット（塗り・アイテムを消す）</span><button class="ghost" id="rstB">リセット</button></li>
  </ul><button class="ghost wide" id="x">閉じる</button>`);
}
function showLog() {
  const own = cfg.teams.map(t => `<li><span style="color:${t.color};font-weight:700">${esc(t.name)}</span><span>陣 ${cfg.spots.filter(s => st.spots[s.id]?.team === t.id).length}・アイテム ${(st.inv[t.id] || []).map(k => ITEMS[k].icon).join('') || 'なし'}</span></li>`).join('');
  sheet(`<h2>戦況</h2><ul class="list">${own}</ul><h2>記録</h2><div class="log">${st.log.map(esc).join('<br>') || 'まだありません'}</div><button class="ghost wide" id="x">閉じる</button>`);
}
function showResult() {
  const cells = paint(), cnt = {}; for (const v of cells.values()) cnt[v.team] = (cnt[v.team] || 0) + 1;
  const rank = cfg.teams.map(t => ({ t, n: cnt[t.id] || 0 })).sort((a, b) => b.n - a.n);
  sheet(`<div class="result"><h2>${rank[0].n ? esc(rank[0].t.name) + ' の勝ち！' : 'まだ決着なし'}</h2>${rank.map((r, i) => `<p style="font-size:20px"><b style="color:${r.t.color}">${i + 1}位 ${esc(r.t.name)}</b>　${r.n}マス（${(r.n * 1.5 * R3 * cfg.hexSize ** 2 / 10000).toFixed(2)}ha）</p>`).join('')}<button class="go wide" id="x">閉じる</button></div>`);
}
function admin(tab = 'spots') {
  const tabs = `<div class="tabs">${[['spots', '陣'], ['missions', 'ミッション'], ['rules', 'ルール'], ['json', 'まるごと']].map(([k, n]) => `<button data-tab="${k}" class="${k === tab ? 'on' : ''}">${n}</button>`).join('')}</div>`;
  let body = '';
  if (tab === 'spots') body = `<button class="go wide" id="addSpot">${adminAdd ? '追加をやめる' : '地図をタップして陣を追加'}</button><ul class="list">${cfg.spots.map(s => `<li><span>${esc(s.name)}<br><span class="small">${esc(cfg.zones.find(z => z.id === s.zone)?.name || '')}</span></span>
    <select data-ms="${s.id}">${cfg.missions.map(m => `<option value="${m.id}" ${m.id === s.mission ? 'selected' : ''}>${esc(m.kind)}：${esc(m.title)}</option>`).join('')}</select>
    <select data-zs="${s.id}">${cfg.zones.map(z => `<option value="${z.id}" ${z.id === s.zone ? 'selected' : ''}>${esc(z.name)}</option>`).join('')}</select>
    <button class="ghost" data-ren="${s.id}">名前</button><button class="ghost" data-del="${s.id}">消す</button></li>`).join('')}</ul>`;
  if (tab === 'missions') body = `<p class="small">種類：${Object.entries(window.MISSION_TYPES).map(([k, v]) => `<b>${k}</b>=${esc(v)}`).join('／')}</p><p class="small">1つのミッション＝1つの { }。type を選ぶだけで動きます。保存すると陣の割り当てに出ます。</p><textarea id="mjson">${esc(JSON.stringify(cfg.missions, null, 1))}</textarea><button class="go wide" id="saveM">ミッションを保存</button><p class="msg" id="merr"></p>`;
  if (tab === 'rules') body = `<ul class="list">${[['minutes', '制限時間（分）'], ['hexSize', '塗りマスの大きさ（m）'], ['arriveRadius', '到着判定の半径（m）'], ['gpsSlack', 'GPS誤差の上乗せ上限（m）'], ['zoneBonus', '独占ボーナス（+何周）'], ['stealNeed', '奪取に必要なクリア度']].map(([k, n]) => `<li><span>${n}</span><input type="number" data-rule="${k}" value="${cfg[k]}" style="width:90px"></li>`).join('')}
    <li><span>クリア度1/2/3で塗る周の数</span><input type="text" id="rings" value="${cfg.paintRings.slice(1).join(',')}" style="width:90px"></li></ul>
    <h2>チーム</h2><ul class="list">${cfg.teams.map((t, i) => `<li><input type="text" data-tn="${i}" value="${esc(t.name)}"><input type="color" data-tc="${i}" value="${t.color}"></li>`).join('')}</ul>
    <button class="ghost" id="addTeam">チームを足す</button> <button class="ghost" id="delTeam">最後のチームを消す</button><button class="go wide" id="saveR">ルールを保存</button>`;
  if (tab === 'json') body = `<p class="small">設定まるごと（陣・ミッション・ルール）。コピーして控えにしたり、別の開催場所の設定を貼りつけて使う。</p><textarea id="ajson">${esc(JSON.stringify(cfg, null, 1))}</textarea><button class="go" id="copyA">コピー</button> <button class="go" id="saveA">貼りつけた内容で保存</button> <button class="ghost" id="defA">最初の見本にもどす</button><p class="msg" id="aerr"></p>`;
  sheet(`<h2>管理画面</h2>${tabs}${body}<button class="ghost wide" id="x">閉じる</button>`, true);
  el('sheetBody').dataset.tab = tab;
}
function addSpotAt(ll) {
  const n = cfg.spots.length + 1;
  cfg.spots.push({ id: 's' + Date.now().toString(36), name: `陣${n}`, lat: +ll.lat.toFixed(6), lng: +ll.lng.toFixed(6), zone: cfg.zones[0].id, mission: cfg.missions[0].id });
  adminAdd = false; render(); admin('spots');
}

// ---------- ボタンをまとめて受ける ----------
document.addEventListener('click', e => {
  const t = e.target.closest('button'); if (!t) return; const d = t.dataset;
  if (t.id === 'x') return close();
  if (d.t) { st.team = d.t; return render(); }
  if (d.i != null && t.parentElement.id === 'items') return itemMenu(+d.i);
  if (d.use) return applyItem(d.use, d.s);
  if (t.id === 'menuBtn') return menu();
  if (t.id === 'startBtn') { st.startAt = Date.now(); st.ended = false; log('ゲーム開始'); return render(); }
  if (t.id === 'challenge') return startMission(nearSpot());
  if (t.id === 'jump') { const s = spot(d.s); setPos([s.lat, s.lng], 5); return close(); }
  if (t.id === 'simT') { pos.sim = !pos.sim; if (pos.sim && !pos.ll) setPos(cfg.center, 5); return close(); }
  if (t.id === 'logB') return showLog();
  if (t.id === 'resB') return showResult();
  if (t.id === 'admB') return admin();
  if (t.id === 'rstB') { if (t.dataset.sure) { st = fresh(); log('リセット'); return close(); } t.dataset.sure = 1; t.textContent = 'もう一度押すと消えます'; return; }
  if (d.tab) return admin(d.tab);
  if (t.id === 'addSpot') { adminAdd = !adminAdd; if (adminAdd) { el('sheet').classList.remove('on'); el('status').textContent = '陣を置きたい場所をタップ'; } else admin('spots'); return; }
  if (d.del) { if (t.dataset.sure) { cfg.spots = cfg.spots.filter(s => s.id !== d.del); delete st.spots[d.del]; render(); return admin('spots'); } t.dataset.sure = 1; t.textContent = '本当に？'; return; }
  if (d.ren) { const li = t.closest('li'); const s = spot(d.ren); li.innerHTML = `<input type="text" id="renI" value="${esc(s.name)}"><button class="go" data-renok="${s.id}">決定</button>`; return; }
  if (d.renok) { spot(d.renok).name = el('renI').value.trim() || spot(d.renok).name; render(); return admin('spots'); }
  if (t.id === 'saveM') { try { const a = JSON.parse(el('mjson').value); if (!Array.isArray(a)) throw Error('[ ] で囲んでください'); const bad = a.find(m => !m.id || !window.MISSIONS[m.type]); if (bad) throw Error(`id か type がおかしい：${bad.id || bad.title}`); cfg.missions = a; cfg.spots.forEach(s => { if (!mission(s.mission)) s.mission = a[0].id; }); save(); el('merr').textContent = '保存しました'; } catch (er) { el('merr').textContent = 'エラー：' + er.message; } return; }
  if (t.id === 'saveR') {
    document.querySelectorAll('[data-rule]').forEach(i => cfg[i.dataset.rule] = +i.value || cfg[i.dataset.rule]);
    const r = el('rings').value.split(/[,、 ]+/).map(Number); if (r.length === 3 && r.every(n => n >= 0)) cfg.paintRings = [0, ...r];
    document.querySelectorAll('[data-tn]').forEach(i => cfg.teams[i.dataset.tn].name = i.value); document.querySelectorAll('[data-tc]').forEach(i => cfg.teams[i.dataset.tc].color = i.value);
    render(); return admin('rules');
  }
  if (t.id === 'addTeam') { const cols = ['#2a9d4b', '#f4a300', '#7b3fe4', '#e05297']; const n = cfg.teams.length; cfg.teams.push({ id: 't' + Date.now().toString(36), name: `チーム${n + 1}`, color: cols[n % 4] }); render(); return admin('rules'); }
  if (t.id === 'delTeam') { if (cfg.teams.length > 2) { const g = cfg.teams.pop(); for (const k in st.spots) if (st.spots[k].team === g.id) delete st.spots[k]; if (st.team === g.id) st.team = cfg.teams[0].id; } render(); return admin('rules'); }
  if (t.id === 'copyA') { navigator.clipboard?.writeText(el('ajson').value).then(() => el('aerr').textContent = 'コピーしました', () => el('aerr').textContent = 'コピーできませんでした（手で選んでコピーしてください）'); return; }
  if (t.id === 'saveA') { try { const c = JSON.parse(el('ajson').value); if (!c.spots || !c.missions || !c.teams) throw Error('spots / missions / teams が必要'); cfg = c; setOrigin(); st = fresh(); map.setView(cfg.center, 16); render(); admin('json'); el('aerr').textContent = '保存しました（ゲームはリセット）'; } catch (er) { el('aerr').textContent = 'エラー：' + er.message; } return; }
  if (t.id === 'defA') { cfg = JSON.parse(JSON.stringify(window.JINTORI_DEFAULT)); setOrigin(); st = fresh(); map.setView(cfg.center, 16); render(); return admin('json'); }
});
document.addEventListener('change', e => {
  const d = e.target.dataset;
  if (d.ms) { spot(d.ms).mission = e.target.value; save(); }
  if (d.zs) { spot(d.zs).zone = e.target.value; render(); }
});

// ---------- 起動 ----------
load(); setOrigin(); initMap();
if (/[?&]sim\b/.test(location.search)) { pos.sim = true; setPos(cfg.center, 5); }
startGeo(); render(); setInterval(tick, 1000); setInterval(() => { if (!el('sheet').classList.contains('on')) render(); }, 15000); tick();
window.JT = { st: () => st, cfg: () => cfg, map: () => map, setPos, render };
})();
