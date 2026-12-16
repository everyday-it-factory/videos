// 動画017（シャーディング）の3D場面。作り方の決まりは docs/3d-scenes.md
//
// - 見た目は「明るい背景の立体」。部品は共通の部品 tools/scene-parts/parts3d.js を使う（端末・サーバー・データベース）
// - 文字は3Dの中に描かず、scene.html 側のHTMLで重ねる。3Dの点の画面上の位置は toPanel() で求めて返す
// - 色の意味（2Dと同じ）: 青 = 読み込み・ふつうのリクエストやデータ、オレンジ = 書き込み・集中・あふれた・引っ越す
// - onebox:   1台のデータベースに、増やしたAPIサーバーから全部の粒が集まって詰まる。コピーを足しても書き込みは元の1台だけ（セリフ40〜54）
// - skew:     10本のシャードに新規登録の粒が降る。mode "range" は右端の1本に集中、"hash" は10本に均等（セリフ101〜109、136〜137）
// - move:     10本 → 11本。「台数で割った余り」だと約9割のデータが宙を舞って引っ越す（セリフ172〜176）
// - relocate: 論理シャード（小さな箱）を台に載せておき、11本目には箱ごと数個が移るだけ（セリフ184〜185）
// 動きはすべて t（秒）から計算する（同じ t なら毎回同じ絵）
import * as THREE from 'three';
import { W, H, ACC, BLUE, isoStage, part } from '../../../tools/scene-parts/parts3d.js';

// ---------- 小道具 ----------
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const seg = (t, a, b) => ease((t - a) / (b - a));
const lin = (t, a, b) => clamp((t - a) / (b - a));
const pulse = (t, at, w = .5) => Math.max(0, 1 - Math.abs(t - at) / w);
const lerp = (a, b, k) => a + (b - a) * k;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const matOf = c => new THREE.MeshStandardMaterial({ color: c, roughness: .45 });
// 決まった乱数（scene.html の rng と同じ式）
function rng(seed) { return () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; }; }
function addAll(S, ...gs) { gs.forEach(g => S.scene.add(g)); }
function ball(S, m, r) { const s = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), m); s.castShadow = true; s.visible = false; S.scene.add(s); return s; }
// 部品を出し入れする（大きさ0〜1。0なら見せない）
function popIn(g, k) { g.visible = k > .01; g.scale.setScalar(Math.max(.01, k)); }
// 放物線（a から b へ、高さ h の山なりに飛ぶ）
function arc(a, b, k, h) { return V3(lerp(a.x, b.x, k), lerp(a.y, b.y, k) + h * 4 * k * (1 - k), lerp(a.z, b.z, k)); }

// =====================================================================
// onebox: 利用者 → APIサーバー（1台 → 5台）→ データベース1台。粒が全部データベースに集まり、手前に列ができてあふれる。
//   セリフ52〜54: データベースの横にコピーが2台。読み込み（青）は3台に分かれるが、書き込み（オレンジ）は元の1台だけ
// =====================================================================
const onebox = (() => {
  const S = isoStage({ center: [-1.2, 1.2, .6], halfWidth: 11.5 });
  S.scene.add(new THREE.AmbientLight('#ffffff', 1.25));
  const SZ = [0, -2.4, 2.4, -4.8, 4.8];            // サーバーの奥行きの位置（出る順）
  const X = { dev: V3(-12, 0, 0), srv: SZ.map(z => V3(-5.5, 0, z)), db: V3(4.2, 0, 0), rep: [V3(6.4, 0, -4.2), V3(6.4, 0, 4.2)] };
  const dev = part('device'), srv = X.srv.map(() => part('server')), db = part('db'), rep = X.rep.map(() => part('db'));
  dev.g.position.copy(X.dev); srv.forEach((s, i) => s.g.position.copy(X.srv[i])); db.g.position.copy(X.db); rep.forEach((r, i) => r.g.position.copy(X.rep[i]));
  addAll(S, dev.g, ...srv.map(s => s.g), db.g, ...rep.map(r => r.g));
  const mB = matOf(BLUE), mA = matOf(ACC);
  const POOL = 160, Q = 40, SPILL = 46, R = .2;
  const balls = [...Array(POOL)].map(() => ball(S, mB, R));
  const qballs = [...Array(Q)].map(() => ball(S, mB, R));
  const spill = [...Array(SPILL)].map(() => ball(S, mA, R * .9));
  const rr = rng(17), JZ = [...Array(5000)].map(() => rr());
  const spillPos = [...Array(SPILL)].map((_, i) => { const a = JZ[i * 3] * Math.PI * 2, d = 1.25 + JZ[i * 3 + 1] * 1.6; return V3(X.db.x + Math.cos(a) * d, R * .9, Math.sin(a) * d); });
  const SEG = [1.1, 1.0];   // 利用者→サーバー、サーバー→データベース の時間
  function draw(t, { L, E, P }) {
    const t0 = L(40) + .2;
    // サーバーの台数: セリフ41の後半から5台へ
    const nAt = tt => 1 + Math.floor(clamp((tt - P(41, .55)) / .35, 0, 4));
    srv.forEach((s, i) => popIn(s.g, i === 0 ? 1 : seg(t, P(41, .55) + (i - 1) * .35, P(41, .55) + (i - 1) * .35 + .4)));
    // コピー（レプリカ）: セリフ53の頭から
    const tRep = L(53) + .1, repK = seg(t, tRep, tRep + .6);
    rep.forEach(r => popIn(r.g, repK));
    // 読み込みと書き込みを色で分ける: セリフ53から
    const tSplit = L(53) + .6;
    const gap = .11;
    balls.forEach(b => { b.visible = false; });
    const nMax = Math.floor((t - t0) / gap);
    const TOT = SEG[0] + SEG[1];
    for (let n = Math.max(0, nMax - POOL + 1); n <= nMax; n++) {
      const a = t0 + n * gap, k = t - a;
      if (k < 0 || k >= TOT) continue;
      const si = n % nAt(a), sp = X.srv[si];
      const isW = a > tSplit && n % 3 === 0;           // 3つに1つが書き込み（色分けしてから）
      const tgt = a > tSplit && !isW ? [X.db, ...X.rep][n % 3 === 1 ? 1 : n % 3 === 2 ? 2 : 0] : X.db;
      let p;
      if (k < SEG[0]) { const u = k / SEG[0]; p = V3(lerp(-10.8, sp.x - 1.1, u), .5, lerp((JZ[n % 5000] - .5) * 1.2, sp.z, u)); }
      else { const u = (k - SEG[0]) / SEG[1]; p = V3(lerp(sp.x + 1.0, tgt.x - 1.25, u), .5, lerp(sp.z, tgt.z, u)); }
      const b = balls[n % POOL]; b.visible = true; b.position.copy(p); b.material = isW ? mA : mB;
    }
    // データベースの手前の列（セリフ44〜51でのびる。コピーを足したら消える）
    const qOn = 1 - seg(t, L(52), L(52) + .8);
    const qn = Math.floor(clamp((t - L(44) - .5) * 2.2, 0, Q) * qOn);
    qballs.forEach((b, i) => { b.visible = i < qn; if (i < qn) b.position.set(X.db.x - 1.45 - Math.floor(i / 2) * .44, R, (i % 2 ? .24 : -.24)); });
    // あふれ（セリフ48から）
    const sp0 = L(48) + .2, sn = Math.floor(clamp((t - sp0) * 9, 0, SPILL) * qOn);
    spill.forEach((s, i) => {
      s.visible = i < sn;
      if (i < sn) { const fall = lin(t, sp0 + i / 9, sp0 + i / 9 + .45); const top = V3(X.db.x, 2.7, 0); s.position.copy(arc(top, spillPos[i], fall, .8)); }
    });
    const over = seg(t, L(48), L(48) + .8) * qOn;
    const wHot = seg(t, L(54) + .2, L(54) + .8);
    db.flash(Math.max(over * (.7 + .3 * Math.sin(t * 6)), wHot * (.6 + .3 * Math.sin(t * 6)), seg(t, L(44), L(44) + .6) * .35));
    S.render();
    const top = (p, pt) => S.toPanel(p.clone().setY(pt.top));
    return { dev: top(X.dev, dev), srv: top(X.srv[0], srv[0]), srv4: top(X.srv[3], srv[3]), db: top(X.db, db), rep: X.rep.map((p, i) => top(p, rep[i])), dbSide: S.toPanel(X.db.clone().add(V3(1.2, 1.3, 0))), queue: S.toPanel(V3(X.db.x - 5, 0, 0)), repK };
  }
  return { canvas: S.canvas, draw };
})();

// =====================================================================
// 10本のシャードを横に並べる舞台（skew・move・relocate で共通）
//   n 本の円柱を x 方向に並べる。gap は間隔。i 番目の位置を X(i) で返す
// =====================================================================
function shardRow(S, n, gap = 2.7, x0 = null) {
  const start = x0 ?? -(n - 1) * gap / 2;
  const X = i => V3(start + i * gap, 0, 0);
  const dbs = [...Array(n)].map((_, i) => { const d = part('db'); d.g.position.copy(X(i)); S.scene.add(d.g); return d; });
  return { X, dbs };
}

// =====================================================================
// skew: 10本のシャードに、新規登録の粒が上から降ってくる
//   mode "range": ユーザーIDの順に区切っている → 全部が右端（10番）へ。右端の上に粒がたまり、こぼれる
//   mode "hash" : ハッシュで分けている → 10本に順番に散る
//   from = 降り始めのセリフ番号、hot = あふれ始めの時刻（range のとき）
// =====================================================================
const skew = (() => {
  const S = isoStage({ center: [0, 2.0, 0], halfWidth: 15.5 });
  S.scene.add(new THREE.AmbientLight('#ffffff', 1.25));
  const N = 10, row = shardRow(S, N, 2.8);
  const mB = matOf(BLUE), mA = matOf(ACC);
  const POOL = 60, HEAP = 70, R = .22;
  const balls = [...Array(POOL)].map(() => ball(S, mB, R));
  const heap = [...Array(HEAP)].map(() => ball(S, mA, R));
  const rr = rng(23), J = [...Array(4000)].map(() => rr());
  const order = [7, 2, 9, 4, 0, 6, 1, 8, 3, 5];   // hash のときの落ちる先（ばらばらに見えるように）
  const heapPos = i => { const ring = Math.floor(i / 12), a = (i % 12) / 12 * Math.PI * 2 + ring * .4, d = 1.25 + ring * .38; return V3(row.X(N - 1).x + Math.cos(a) * d, R + (ring % 2) * .1, Math.sin(a) * d * .9); };
  function draw(t, ctx, o) {
    const { L, P } = ctx;
    const t0 = L(o.from) + .3, gap = .16, FALL = .8, hash = o.mode === 'hash';
    const counts = Array(N).fill(0);
    balls.forEach(b => { b.visible = false; });
    const nMax = Math.floor((t - t0) / gap);
    for (let n = 0; n <= nMax; n++) {
      const a = t0 + n * gap, k = (t - a) / FALL;
      const tgt = hash ? order[n % N] : N - 1;
      if (k >= 1) { counts[tgt]++; continue; }
      if (k < 0) continue;
      const x = row.X(tgt).x + (J[n % 4000] - .5) * .6, z = (J[(n * 7) % 4000] - .5) * .6;
      const b = balls[n % POOL]; b.visible = true; b.position.set(x, lerp(5.5, 2.6, k * k), z);
    }
    // range: 右端の上からこぼれる粒（あふれ始めから）
    const hot = !hash && o.hot !== undefined ? o.hot : Infinity;
    const hn = Math.floor(clamp((t - hot) * 6, 0, HEAP));
    heap.forEach((s, i) => { s.visible = i < hn; if (i < hn) { const tt = hot + i / 6; s.position.copy(arc(V3(row.X(N - 1).x, 2.7, 0), heapPos(i), lin(t, tt, tt + .5), .7)); } });
    row.dbs.forEach((d, i) => {
      if (hash) d.flash(t > t0 ? .15 : 0);
      else d.flash(i === N - 1 ? seg(t, t0 + 1, t0 + 2.5) * (.55 + .35 * Math.sin(t * 6) * seg(t, hot, hot + 1)) : 0);
    });
    S.render();
    return { counts, top: row.dbs.map((d, i) => S.toPanel(row.X(i).clone().setY(d.top))), base: row.dbs.map((d, i) => S.toPanel(row.X(i).clone().add(V3(0, 0, 1.4)))) };
  }
  return { canvas: S.canvas, draw };
})();

// =====================================================================
// move: 10本のシャードに、データ（粒）が上に積まれている。11本目が置かれると、
//   「ハッシュの値を台数で割った余り」が変わったデータ（約9割）がオレンジになって、別の台へ飛ぶ
// =====================================================================
const move = (() => {
  const S = isoStage({ center: [.9, 2.4, 0], halfWidth: 16.5 });
  S.scene.add(new THREE.AmbientLight('#ffffff', 1.25));
  const N = 11, row = shardRow(S, N, 2.75);
  const mB = matOf(BLUE), mA = matOf(ACC);
  const R = .19, ITEMS = 154;
  const rr = rng(41);
  const hv = [...Array(ITEMS)].map(() => Math.floor(rr() * 100000));
  // 各台の上の格子（3 × 4 を段に積む）。i 番目の台の slot 番目
  const slot = (shard, s) => { const lay = Math.floor(s / 9), j = s % 9; return V3(row.X(shard).x + (j % 3 - 1) * .44, 2.75 + lay * .42, (Math.floor(j / 3) - 1) * .44); };
  const place = mod => { const cnt = Array(N).fill(0); return hv.map(h => { const sh = h % mod; return slot(sh, cnt[sh]++); }); };
  const before = place(10), after = place(11);
  const moves = hv.map(h => h % 10 !== h % 11);
  const items = hv.map(() => ball(S, mB, R));
  const nMoved = moves.filter(x => x).length;
  function draw(t, { L, P }) {
    const t11 = L(o11()) + .1;        // 11本目が置かれる時刻
    const tGo = P(172, .35);           // 飛び始め
    let moved = 0;
    items.forEach((s, i) => {
      s.visible = true;
      if (!moves[i]) { s.position.copy(t < tGo ? before[i] : after[i]); s.material = mB; return; }
      const a = tGo + (i % 40) * .06, k = lin(t, a, a + 1.6);
      if (k >= 1) moved++;
      s.position.copy(arc(before[i], after[i], ease(k), 3.5));
      s.material = t > tGo - .4 ? mA : mB;   // 引っ越したデータは、最後までオレンジのまま
    });
    // 引っ越しの最中（セリフ174〜176）は、全部の台が少し光る
    const busy = seg(t, L(174), L(174) + .5);
    row.dbs.forEach((d, i) => d.flash(i < N - 1 ? busy * (.3 + .2 * Math.sin(t * 5 + i)) : 0));
    popIn(row.dbs[N - 1].g, seg(t, t11, t11 + .6));   // flash は大きさを1に戻すので、そのあとで出し入れする
    S.render();
    return { moved, nMoved, total: ITEMS, top: row.dbs.map((d, i) => S.toPanel(row.X(i).clone().setY(4.3))), last: S.toPanel(row.X(N - 1).clone().setY(4.3)) };
  }
  const o11 = () => 172;
  return { canvas: S.canvas, draw };
})();

// =====================================================================
// relocate: 論理シャード（小さな箱）。10本の台に4つずつ箱が載っている。11本目が置かれると、
//   4つの台から1箱ずつが、箱ごと11本目へ移る。箱の中のデータは動かない（青いまま）
// =====================================================================
const relocate = (() => {
  const S = isoStage({ center: [.9, 2.4, 0], halfWidth: 16.5 });
  S.scene.add(new THREE.AmbientLight('#ffffff', 1.25));
  const N = 11, row = shardRow(S, N, 2.75);
  const boxM = new THREE.MeshStandardMaterial({ color: '#DBEAFE', roughness: .8, transparent: true, opacity: .85 });
  const edgeM = new THREE.LineBasicMaterial({ color: '#1F2937', transparent: true, opacity: .6 });
  const mB = matOf(BLUE), mA = matOf(ACC);
  const BOX = .9;
  // 4つの区画を2 × 2で台の上に置く
  const spot = (shard, j) => V3(row.X(shard).x + (j % 2 - .5) * (BOX + .08), 2.6 + BOX / 2, (Math.floor(j / 2) - .5) * (BOX + .08));
  const boxes = [];
  for (let sh = 0; sh < 10; sh++) for (let j = 0; j < 4; j++) {
    const g = new THREE.Group();
    const m = new THREE.Mesh(new THREE.BoxGeometry(BOX, BOX, BOX), boxM); m.castShadow = true; g.add(m);
    g.add(new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry), edgeM));
    for (let d = 0; d < 4; d++) { const b = new THREE.Mesh(new THREE.SphereGeometry(.14, 12, 8), mB); b.position.set((d % 2 - .5) * .36, -.18 + Math.floor(d / 2) * .34, 0); g.add(b); }
    S.scene.add(g);
    boxes.push({ g, from: spot(sh, j), sh, j, edge: g.children[1] });
  }
  // 引っ越す箱: 台 1, 3, 6, 8 の4つ目の箱 → 11本目の4か所
  const MOVE = [[1, 3, 0], [3, 3, 1], [6, 3, 2], [8, 3, 3]];
  MOVE.forEach(([sh, j, to], n) => { const b = boxes.find(x => x.sh === sh && x.j === j); b.to = spot(10, to); b.order = n; });
  function draw(t, { L, P }) {
    const t11 = L(184) + .2, tGo = L(185) + .3;
    let moved = 0;
    boxes.forEach(b => {
      if (!b.to) { b.g.position.copy(b.from); b.edge.material = edgeM; return; }
      const a = tGo + b.order * .5, k = lin(t, a, a + 1.4);
      if (k >= 1) moved++;
      b.g.position.copy(arc(b.from, b.to, ease(k), 2.8));
    });
    row.dbs.forEach((d, i) => d.flash(i === N - 1 ? pulse(t, tGo + 3.6, 1) * .6 : 0));
    popIn(row.dbs[N - 1].g, seg(t, t11, t11 + .6));   // flash は大きさを1に戻すので、そのあとで出し入れする
    S.render();
    return { moved, top: row.dbs.map((d, i) => S.toPanel(row.X(i).clone().setY(4.4))), last: S.toPanel(row.X(N - 1).clone().setY(4.4)) };
  }
  return { canvas: S.canvas, draw };
})();

window.G3D = { W, H, onebox, skew, move, relocate, ready: true };
