// 動画016（レートリミット）の3D場面。作り方の決まりは docs/3d-scenes.md
//
// - 見た目は「明るい背景の立体」。部品は共通の部品 tools/scene-parts/parts3d.js を使う
//   （サーバー・データベース・ロードバランサー・端末・レートリミッター＝門）
// - 文字は3Dの中に描かず、scene.html 側のHTMLで重ねる。3Dの点の画面上の位置は toPanel() で求めて返す
// - 色の意味（2Dと同じ）: 青 = 通ったリクエスト、オレンジ = 断られた・上限を超えた・あふれた、灰色 = 時間の窓
// - boundary: 固定ウィンドウの境目。0:59 に100回、1:00 に100回 → 2秒で200回（セリフ52〜62）
// - spread:   ロードバランサーが1人のリクエストを3台に散らし、台ごとの回数表が別々に増える → 合計300（セリフ128〜134）
// - swarm:    30万人が1人1秒1回ずつ。門は全員を通し、奥のデータベースの前であふれる（セリフ179〜181）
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
const GRAY = '#94A3B8';
// 決まった乱数（scene.html の rng と同じ式）
function rng(seed) { return () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; }; }
function addAll(S, ...gs) { gs.forEach(g => S.scene.add(g)); }
function ball(S, m, r) { const s = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), m); s.castShadow = true; s.visible = false; S.scene.add(s); return s; }

// =====================================================================
// boundary: 時間の板「0:00〜1:00」「1:00〜2:00」。境目の両側に100個ずつ積もる
//   板1枚 = 1分 = 8単位（1秒 ≒ 0.133単位）。境目は x = 0
// =====================================================================
const boundary = (() => {
  const S = isoStage({ center: [0, .9, 0], halfWidth: 9.0 });
  S.scene.add(new THREE.AmbientLight('#ffffff', 1.3));
  const PL = 8;
  const mk = (x, c) => { const b = new THREE.Mesh(new THREE.BoxGeometry(PL - .12, .24, 3.2), new THREE.MeshStandardMaterial({ color: c, roughness: .9 })); b.position.set(x, .12, 0); b.receiveShadow = true; b.castShadow = true; S.scene.add(b); return b; };
  mk(-PL / 2, '#CBD5E1'); mk(PL / 2, '#E2E8F0');
  // 1秒ごとの目盛り（板の手前の縁）。10秒ごとに少し長く
  const tick = new THREE.MeshStandardMaterial({ color: '#64748B' });
  for (let s = -60; s <= 60; s += 5) { const m = new THREE.Mesh(new THREE.BoxGeometry(.04, .03, s % 30 === 0 ? .7 : .35), tick); m.position.set(s * PL / 60, .26, 1.6 - (s % 30 === 0 ? .35 : .18)); S.scene.add(m); }
  // 境目の線（1:00）
  const wall = new THREE.Mesh(new THREE.BoxGeometry(.05, 3.4, 3.4), new THREE.MeshStandardMaterial({ color: '#475569', transparent: true, opacity: .35 }));
  wall.position.set(0, 1.7, 0); S.scene.add(wall);
  // 粒 100個 × 2。境目のすぐ左（0:59）と、すぐ右（1:00）に積もる
  const mB = matOf(BLUE), mA = matOf(ACC);
  const R = .13, N = 100;
  const slot = (side, i) => {   // 横2 × 奥5 を10段（100個の塔）。境目のすぐ左が 0:59、すぐ右が 1:00
    const L = Math.floor(i / 10), j = i % 10, cx = j % 2, cz = Math.floor(j / 2);
    const x0 = side < 0 ? -.42 : .16;
    return V3(x0 + cx * 2 * R, .24 + R + L * 2 * R * .95, -.55 + cz * 2 * R);
  };
  const piles = [-1, 1].map(side => [...Array(N)].map((_, i) => ({ s: ball(S, mB, R), p: slot(side, i) })));
  // 2秒の枠（オレンジの線の箱）
  const fr = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.3, 3.0, 1.7)), new THREE.LineBasicMaterial({ color: ACC, transparent: true }));
  fr.position.set(0, 1.62, -.03); S.scene.add(fr);
  const frFill = new THREE.Mesh(new THREE.BoxGeometry(1.3, 3.0, 1.7), new THREE.MeshBasicMaterial({ color: ACC, transparent: true, opacity: 0, depthWrite: false }));
  frFill.position.copy(fr.position); S.scene.add(frFill);

  function draw(t, { L, P }) {
    // 1つ目の山: セリフ54の途中で、上から次々に落ちる。2つ目: セリフ56の途中
    const drops = [[P(54, .25), P(54, .85)], [P(56, .35), P(56, .9)]];
    const red = seg(t, L(57) + .1, L(57) + .7);
    const counts = [0, 0];
    piles.forEach((pile, side) => {
      const [a, b] = drops[side];
      pile.forEach((o, i) => {
        const ta = lerp(a, b, i / N), k = lin(t, ta, ta + .35);
        o.s.visible = t > ta;
        if (t > ta + .35) counts[side]++;
        o.s.position.copy(o.p).setY(lerp(o.p.y + 2.5, o.p.y, k * k));
        o.s.material = red > .5 ? mA : mB;
      });
    });
    fr.material.opacity = red; fr.visible = red > .01;
    frFill.material.opacity = red * .1;
    S.render();
    const pt = (x, y, z) => S.toPanel(V3(x, y, z));
    return {
      counts, red,
      plateA: pt(-PL / 2, .3, 1.7), plateB: pt(PL / 2, .3, 1.7),
      pileA: pt(-.3, 3.0, -.1), pileB: pt(.3, 3.0, -.1),
      mark59: pt(-PL / 60, .3, 1.7), mark00: pt(0, .3, 1.7), frame: pt(0, 3.2, -.03), wallTop: pt(0, 3.4, -1.7),
    };
  }
  return { canvas: S.canvas, draw };
})();

// =====================================================================
// spread: 1人の利用者 → ロードバランサー → 3台のサーバー（それぞれに回数表）
//   振り分けた数 n(t): セリフ129の終わり〜130はゆっくり1つずつ、セリフ132で一気に300まで
// =====================================================================
const spread = (() => {
  const S = isoStage({ center: [-.6, 1.4, .3], halfWidth: 9.2 });
  S.scene.add(new THREE.AmbientLight('#ffffff', 1.3));
  const X = { dev: V3(-9, 0, 0), lb: V3(-4, 0, 0), s: [V3(2.6, 0, -3.4), V3(2.6, 0, 0), V3(2.6, 0, 3.4)] };
  const dev = part('device'), lb = part('lb'), srv = X.s.map(() => part('server'));
  dev.g.position.copy(X.dev); lb.g.position.copy(X.lb); srv.forEach((s, i) => s.g.position.copy(X.s[i]));
  addAll(S, dev.g, lb.g, ...srv.map(s => s.g));
  // 通り道（細い管）
  const tube = (A, B) => { const c = new THREE.LineCurve3(A.clone().setY(.3), B.clone().setY(.3)); const m = new THREE.Mesh(new THREE.TubeGeometry(c, 4, .05, 8), new THREE.MeshStandardMaterial({ color: GRAY })); S.scene.add(m); };
  tube(V3(-7.9, 0, 0), V3(-4.9, 0, 0)); X.s.forEach(p => tube(V3(-3.1, 0, 0), p.clone().add(V3(-.9, 0, 0))));
  const mB = matOf(BLUE), POOL = 90;
  const balls = [...Array(POOL)].map(() => ball(S, mB, .22));
  const DUR = 1.4;
  // n 番目のリクエストが利用者を出る時刻
  function departs(L, E, P) {
    const out = [], a = E(129) - .6, b = E(130);
    for (let x = a; x < b && out.length < 9; x += .75) out.push(x);
    const c = P(132, .05), d = P(132, .6);
    while (out.length < 300) { const k = (out.length - 9) / 291; out.push(lerp(c, d, k)); }
    return out;
  }
  let key = null, dep = null;
  const pos = (n, k) => {   // 利用者 → LB（0〜.45）→ サーバー（.45〜1）
    const tgt = X.s[n % 3];
    if (k < .45) return V3(lerp(-7.9, -4.6, k / .45), .55, 0);
    const u = (k - .45) / .55;
    return V3(lerp(-3.4, tgt.x - .9, u), .55, lerp(0, tgt.z, u));
  };
  function draw(t, { L, E, P }) {
    const kk = L(129) + ':' + E(130) + ':' + L(132);
    if (kk !== key) { dep = departs(L, E, P); key = kk; }
    const counts = [0, 0, 0];
    balls.forEach(b => { b.visible = false; });
    dep.forEach((a, n) => {
      if (t >= a + DUR) { counts[n % 3]++; return; }
      if (t < a) return;
      const b = balls[n % POOL]; b.visible = true; b.position.copy(pos(n, (t - a) / DUR));
    });
    srv.forEach((s, i) => s.flash(dep.some((a, n) => n % 3 === i && Math.abs(t - a - DUR) < .25) ? .6 : 0));
    lb.flash(dep.some(a => Math.abs(t - a - DUR * .45) < .2) ? .5 : 0);
    S.render();
    return {
      counts, dev: S.toPanel(X.dev.clone().setY(dev.top)), lb: S.toPanel(X.lb.clone().setY(lb.top)),
      srv: X.s.map((p, i) => S.toPanel(p.clone().setY(srv[i].top))), srvR: X.s.map(p => S.toPanel(p.clone().add(V3(1.2, 1.3, 0)))),
    };
  }
  return { canvas: S.canvas, draw };
})();

// =====================================================================
// swarm: 小さな粒の大群 → 3つの門（全員通す）→ 3台のサーバー → データベース。
//   セリフ181から、データベースの前に粒がたまり、オレンジになってあふれる
// =====================================================================
const swarm = (() => {
  const S = isoStage({ center: [-2.4, 2.6, 1.0], halfWidth: 11.2 });
  S.scene.add(new THREE.AmbientLight('#ffffff', 1.3));
  const ZS = [-3.3, 0, 3.3];
  const X = { devs: [V3(-11.5, 0, -2.4), V3(-11.5, 0, 2.4)], gate: ZS.map(z => V3(-5.6, 0, z)), srv: ZS.map(z => V3(-.6, 0, z)), db: V3(6, 0, 0) };
  const devs = X.devs.map(p => { const d = part('device'); d.g.position.copy(p); return d; });
  const gates = X.gate.map(p => { const g = part('limiter', { bar: false }); g.g.position.copy(p); g.g.rotation.y = Math.PI / 2; return g; });
  const srv = X.srv.map(p => { const s = part('server'); s.g.position.copy(p); return s; });
  const db = part('db'); db.g.position.copy(X.db);
  addAll(S, ...devs.map(d => d.g), ...gates.map(g => g.g), ...srv.map(s => s.g), db.g);
  const mB = matOf(BLUE), mA = matOf(ACC);
  const POOL = 180, HEAP = 160, R = .12;
  const balls = [...Array(POOL)].map(() => ball(S, mB, R));
  const heap = [...Array(HEAP)].map(() => ball(S, mA, R));
  const r = rng(16);
  const ZJ = [...Array(4000)].map(() => r());   // 粒ごとの横のずれ
  // 山の形（データベースの手前に、半円に積む）
  const heapPos = i => {
    const layer = Math.floor(Math.sqrt(i / 9)), j = i - 9 * layer * layer, ring = 9 * (2 * layer + 1);
    const a = (j / ring) * Math.PI - Math.PI / 2, rad = 1.55 + (i % 3) * .28;
    return V3(X.db.x - rad * Math.cos(a) * 1.15, R + layer * 2 * R * .9 + ((i * 7) % 5) * .03, rad * Math.sin(a) * 1.4);
  };
  const SEG = [.9, .8, 1.0];   // 利用者→門、門→サーバー、サーバー→データベース の時間
  const path = (n, k) => {     // k は 0〜sum(SEG)
    const g = n % 3, z0 = (ZJ[n % 4000] - .5) * 7, dz = (ZJ[(n * 7) % 4000] - .5) * .8;
    if (k < SEG[0]) { const u = k / SEG[0]; return V3(lerp(-10.2, -6.2, u), .45, lerp(z0, ZS[g] + dz, u)); }
    k -= SEG[0];
    if (k < SEG[1]) { const u = k / SEG[1]; return V3(lerp(-5.0, -1.6, u), .45, ZS[g] + dz); }
    k -= SEG[1];
    const u = k / SEG[2]; return V3(lerp(.4, X.db.x - 1.3, u), .45, lerp(ZS[g] + dz, dz * .6, u));
  };
  const TOT = SEG[0] + SEG[1] + SEG[2];
  function draw(t, { L, E }) {
    const t0 = L(179) + .3, tOver = L(181) + .3, tEnd = E(181) + 6;
    const gap = .045;                       // 1秒に約22粒（実際は1秒30万件の、ごく一部を描いている）
    balls.forEach(b => { b.visible = false; });
    let h = 0;
    const nMax = Math.max(0, Math.floor((Math.min(t, tEnd) - t0) / gap));
    for (let n = Math.max(0, nMax - POOL); n <= nMax; n++) {
      const a = t0 + n * gap, k = t - a;
      if (k < 0) continue;
      const arrive = a + TOT;
      if (k >= TOT) continue;
      // あふれ始めたあとにデータベースへ着く粒は、山に回る（下で数える）
      if (arrive > tOver && k > SEG[0] + SEG[1] + SEG[2] * .8) continue;
      const b = balls[n % POOL]; b.visible = true; b.position.copy(path(n, k));
    }
    // 山: tOver 以降に着いた粒の数
    const firstOver = Math.max(0, Math.ceil((tOver - TOT - t0) / gap));
    const lastArr = Math.floor((t - TOT * .97 - t0) / gap);
    h = clamp(lastArr - firstOver + 1, 0, HEAP);
    heap.forEach((s, i) => { s.visible = i < h; if (i < h) s.position.copy(heapPos(i)); });
    const over = seg(t, tOver, tOver + 2);
    db.flash(over * (.6 + .4 * Math.sin(t * 7) * .5));
    srv.forEach(s => s.flash(over * .35));
    S.render();
    return {
      over, devs: S.toPanel(V3(-11.5, 1.9, 0)), gate: X.gate.map((p, i) => S.toPanel(p.clone().setY(gates[i].top))),
      srv: S.toPanel(X.srv[0].clone().setY(srv[0].top)), db: S.toPanel(X.db.clone().setY(db.top)), heap: S.toPanel(V3(X.db.x - 1.6, .3, 2.2)),
    };
  }
  return { canvas: S.canvas, draw };
})();

window.G3D = { W, H, boundary, spread, swarm, ready: true };
