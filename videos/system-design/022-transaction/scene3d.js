// 動画022（トランザクションとACID・分離レベル）の3D場面。作り方の決まりは docs/3d-scenes.md
//
// - 見た目は「明るい背景の立体」。部品は共通の部品 tools/scene-parts/parts3d.js を使う（端末・サーバー・データベース）
// - 文字は3Dの中に描かず、scene.html 側のHTMLで重ねる。3Dの点の画面上の位置は toPanel() で求めて返す
// - 色の意味（2Dと同じ）: オレンジ = 書き込み（お金が動く）・壊れた、青 = 読み込み、緑 = 確定（COMMIT）、灰色 = 止まった
// - crash: 送る人から引いた直後に送金サーバーが落ち、受け取る人に足す手順が実行されない（セリフ35〜41）
// - race: 2つの送金が同じ口座を同時に読み、どちらも「足りる」と判断して0円を書く。2万円が出ていく（セリフ108〜114）
// - shards: 口座を10台に分けたデータベース。3台目で引いて確定したあと、7台目へ足す前に落ちる（セリフ228〜232）
import * as THREE from 'three';
import { W, H, ACC, BLUE, isoStage, part, wire, packet } from '../../../tools/scene-parts/parts3d.js';

// ---------- 小道具 ----------
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const seg = (t, a, b) => ease((t - a) / (b - a));
const pulse = (t, at, w = .5) => Math.max(0, 1 - Math.abs(t - at) / w);
const lerp = (a, b, k) => a + (b - a) * k;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const GRAY = '#9CA3AF', GREEN = '#2E8B57';
// 部品の本体の色をまとめて変える（k = 0 で元の色、1 で c）
function tintOf(g) {
  const ms = [];
  g.traverse(o => { if (o.isMesh) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if (!ms.includes(m)) ms.push(m); }); });
  const base = ms.map(m => m.color.clone());
  return (c, k) => ms.forEach((m, i) => m.color.copy(base[i]).lerp(new THREE.Color(c), clamp(k)));
}

// =====================================================================
// crash: スマホ → 送金サーバー → データベース
//   - セリフ36: ①の読み込み（青の粒）がデータベースへ行って戻る
//   - セリフ37: ③「引く」（オレンジの粒）がデータベースへ届く → 「送る人」の札が 10,000 → 0（札は scene.html）
//   - セリフ38: 送金サーバーが灰色になる（落ちた）。④の粒は出ない
// =====================================================================
const crash = (() => {
  const S = isoStage({ center: [-1.2, 1.4, .2], halfWidth: 10.2 });
  S.scene.add(new THREE.AmbientLight('#ffffff', 1.2));
  const X = { dev: V3(-8, 0, 0), srv: V3(-2.6, 0, 0), db: V3(3.4, 0, 0) };
  const P = { dev: part('device'), srv: part('server'), db: part('db') };
  for (const k in P) { P[k].g.position.copy(X[k]); S.scene.add(P[k].g); }
  const w1 = wire(S.scene, X.dev, X.srv), w2 = wire(S.scene, X.srv, X.db);
  const rd = packet(S.scene, BLUE), wr = packet(S.scene, ACC);
  const srvTint = tintOf(P.srv.g);

  function draw(t, { L }) {
    // ①読む: サーバー → データベース → サーバー
    const r0 = L(36) + .3, r1 = r0 + 1.1, r2 = r1 + 1.1;
    const rAt = tt => tt < r1 ? w2.at(seg(tt, r0, r1)) : w2.at(1 - seg(tt, r1 + .1, r2));
    rd.place(i => rAt(t - i * .07).setY(.75), t > r0 - .05 && t < r2 + .2);
    // ③引く: サーバー → データベース
    const a = L(37) + .3, b = a + 1.3;
    wr.place(i => w2.at(seg(t - i * .07, a, b)).setY(.75), t > a - .05 && t < b + .25);
    w2.set(t > a && t < b + .1 ? ACC : null);
    P.db.flash(pulse(t, b + .15, .6));
    // 落ちる
    const dead = seg(t, L(38) + .2, L(38) + 1);
    srvTint(GRAY, dead * .8);
    P.srv.g.rotation.z = -.05 * dead;
    S.render();
    const lab = k => S.toPanel(X[k].clone().setY(P[k].top));
    return { dev: lab('dev'), srv: lab('srv'), db: lab('db'), mid: S.toPanel(w2.at(.5).setY(.4)), tArrive: b, dead };
  }
  return { canvas: S.canvas, draw };
})();

// =====================================================================
// race: 奥にデータベース（口座）。手前に2本のレーン「送金1」「送金2」。時間は左から右へ進む
//   レーンの上の目印（小さな柱）が、手順の場所へ進む。
//   - セリフ109: ①読む。データベースから2つの青い粒が、同時にレーンへ「10,000」を持ち帰る
//   - セリフ110: ②足りる、と判断（緑の印は scene.html）
//   - セリフ112: 送金1が③で0円を書き（オレンジの粒）COMMIT。送金2は③で待ち、送金1のCOMMITのあとに0円を書く
//   - セリフ114: 友だち2人へ、1万円ずつ（オレンジの粒）
// =====================================================================
const race = (() => {
  const S = isoStage({ center: [.4, 1.2, .6], halfWidth: 11 });
  S.scene.add(new THREE.AmbientLight('#ffffff', 1.2));
  const DB = V3(-2, 0, -4.2), FR = [V3(6.5, 0, -5.4), V3(9.6, 0, -2.6)];
  const db = part('db'); db.g.position.copy(DB); S.scene.add(db.g);
  const fr = FR.map(p => { const d = part('device'); d.g.position.copy(p); S.scene.add(d.g); return d; });
  const LZ = [1.4, 4.2], X0 = -9, X1 = 7;
  const laneMat = new THREE.MeshStandardMaterial({ color: '#E2E8F0', roughness: .9 });
  LZ.forEach(z => { const m = new THREE.Mesh(new THREE.BoxGeometry(X1 - X0, .3, 1.3), laneMat); m.position.set((X0 + X1) / 2, .15, z); m.receiveShadow = true; m.castShadow = true; S.scene.add(m); });
  // レーンの目印（今どの手順にいるか）
  const mk = LZ.map((z, j) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(.32, .32, 1.2, 24), new THREE.MeshStandardMaterial({ color: j ? '#7B3FC4' : BLUE, roughness: .4 })); m.position.set(X0 + .6, .9, z); m.castShadow = true; S.scene.add(m); return m; });
  // 手順の場所（scene.html が名札を置く）
  const SX = { read: -5.6, check: -2.2, write: 1.6, commit1: 4.2, commit2: 5.9 };
  const rd = [packet(S.scene, BLUE, .26), packet(S.scene, BLUE, .26)], wr = [packet(S.scene, ACC, .26), packet(S.scene, ACC, .26)];
  const pay = [packet(S.scene, ACC, .26), packet(S.scene, ACC, .26)];
  const arc = (A, B, k, h = 1.6) => A.clone().lerp(B, k).setY(.9 + h * Math.sin(Math.PI * clamp(k)));
  const laneP = (j, x) => V3(x, .9, LZ[j]);
  const dbP = () => DB.clone().setY(1.6);

  function draw(t, { L, P }) {
    // 目印の位置: ①読む → ②確かめる → ③書く（送金2は待つ） → COMMIT
    const tr = L(109) + .2, tc = L(110) + .2, tw = L(112) + .2, tw1 = tw + 1.2, tc1 = tw1 + .6;   // 送金1
    const tw2 = Math.max(L(113) + .2, tc1 + .4), tc2 = tw2 + 1.8;                                // 送金2（送金1のCOMMITのあと）
    const xOf = (j, tt) => {
      let x = lerp(X0 + .6, SX.read, seg(tt, tr - .6, tr));
      x = lerp(x, SX.check, seg(tt, tc, tc + .6));
      x = lerp(x, SX.write, seg(tt, tw - .2, tw + .4));
      if (j === 0) x = lerp(x, SX.commit1, seg(tt, tw1, tc1));
      else x = lerp(x, SX.commit2, seg(tt, tc2 - .6, tc2));
      return x;
    };
    mk.forEach((m, j) => { m.position.x = xOf(j, t); });
    // ①読む: データベース → レーン（2つ同時）
    rd.forEach((p, j) => { const at = tt => arc(dbP(), laneP(j, SX.read), seg(tt, tr, tr + 1.1)); p.place(i => at(t - i * .07), t > tr - .05 && t < tr + 1.35); });
    // ③書く: 送金1はすぐ、送金2は送金1のCOMMITまで、データベースの横で待つ
    const at1 = tt => arc(laneP(0, SX.write), dbP(), seg(tt, tw, tw1));
    wr[0].place(i => at1(t - i * .07), t > tw - .05 && t < tw1 + .25);
    const wait = DB.clone().add(V3(1.9, 1.3 + .12 * Math.sin(t * 5), 1.2));
    const at2 = tt => tt < tw + 1.2 ? arc(laneP(1, SX.write), wait, seg(tt, tw, tw + 1.2), 1.2) : (tt < tw2 ? wait.clone() : wait.clone().lerp(dbP(), seg(tt, tw2, tw2 + .8)));
    wr[1].place(i => at2(t - i * .05), t > tw - .05 && t < tw2 + 1);
    db.flash(pulse(t, tw1 + .1, .6) + pulse(t, tw2 + .9, .6));
    // 友だちへ1万円ずつ
    const tp = L(114) + .2;
    pay.forEach((p, j) => { const at = tt => arc(dbP(), FR[j].clone().setY(1), seg(tt, tp + j * .35, tp + j * .35 + 1.3), 1.4); p.place(i => at(t - i * .07), t > tp + j * .35 - .05 && t < tp + j * .35 + 1.5); });
    fr.forEach((d, j) => d.flash(pulse(t, tp + j * .35 + 1.4, .6)));
    S.render();
    const top = (p, h = 0) => S.toPanel(p.clone().setY(h));
    return {
      db: top(DB, db.top), fr: FR.map((p, j) => top(p, fr[j].top)),
      lane: LZ.map(z => S.toPanel(V3(X0, .3, z))), mk: mk.map(m => S.toPanel(m.position.clone().setY(1.6))),
      step: k => LZ.map(z => S.toPanel(V3(SX[k], .3, z + .7))),
      tr, tc, tw, tw1, tc1, tw2, tc2, tp,
    };
  }
  return { canvas: S.canvas, draw };
})();

// =====================================================================
// shards: 口座を10台のデータベースに分ける（奥の列に1〜5台目、手前の列に6〜10台目）。手前に送金サーバー
//   - セリフ230: 3台目へ「引く」（オレンジの粒）→ 3台目がCOMMIT（緑）。7台目へ向かう粒は途中で消え、サーバーが灰色になる
// =====================================================================
const shards = (() => {
  const S = isoStage({ center: [.4, 1.2, 1.4], halfWidth: 11.6 });
  S.scene.add(new THREE.AmbientLight('#ffffff', 1.2));
  const POS = [...Array(10)].map((_, i) => i < 5 ? V3(-8 + 4 * i, 0, -2.8) : V3(-8 + 4 * (i - 5), 0, 1.4));
  const dbs = POS.map(p => { const d = part('db'); d.g.position.copy(p); S.scene.add(d.g); return d; });
  const tints = dbs.map(d => tintOf(d.g));
  const SRV = V3(6.5, 0, 6.4);
  const srv = part('server'); srv.g.position.copy(SRV); S.scene.add(srv.g);
  const srvTint = tintOf(srv.g);
  const w3 = wire(S.scene, SRV, POS[2], { gap: 1.3 }), w7 = wire(S.scene, SRV, POS[6], { gap: 1.3 });
  const p3 = packet(S.scene, ACC), p7 = packet(S.scene, ACC);

  function draw(t, { L, P }) {
    // 送る人（3台目）と受け取る人（7台目）を目立たせる
    const sel = seg(t, L(228) + .2, L(228) + .8);
    dbs.forEach((d, i) => { if (i !== 2 && i !== 6) tints[i]('#CBD5E1', .45 * sel); });
    const a = L(230) + .3, b = a + 1.4;
    p3.place(i => w3.at(seg(t - i * .07, a, b)).setY(.75), t > a - .05 && t < b + .25);
    w3.set(t > a && t < b + .1 ? ACC : null);
    const ok = seg(t, b + .1, b + .6);
    tints[2](GREEN, ok * .55);
    dbs[2].flash(pulse(t, b + .2, .6));
    const c = b + .9, d = c + 1.6;
    const k7 = tt => .5 * seg(tt, c, c + .9);
    p7.place(i => w7.at(k7(t - i * .07)).setY(.75), t > c - .05 && t < d);
    p7.color(t > c + .95 ? '#CBD5E1' : ACC);
    const dead = seg(t, c + .9, c + 1.6);
    srvTint(GRAY, dead * .8);
    S.render();
    return {
      db: POS.map((p, i) => S.toPanel(p.clone().setY(dbs[i].top))), srv: S.toPanel(SRV.clone().setY(srv.top)),
      lost: S.toPanel(w7.at(.5).setY(.9)), tCommit: b, tLost: c + .9,
    };
  }
  return { canvas: S.canvas, draw };
})();

window.G3D = { W, H, crash, race, shards, ready: true };
