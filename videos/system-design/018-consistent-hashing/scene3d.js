// 動画018（一貫性ハッシュ）の3D場面。作り方の決まりは docs/3d-scenes.md
//
// - 見た目は「明るい背景の立体」。部品は共通の部品 tools/scene-parts/parts3d.js を使う（キャッシュ・データベース）
// - 文字は3Dの中に描かず、scene.html 側のHTMLで重ねる。3Dの点の画面上の位置は toPanel() で求めて返す
// - 色の意味（2Dと同じ）: 青 = ふつうのデータ・受け持ち、オレンジ = 引っ越す・詰まる、灰色 = 止まった台、緑 = 新しく足した台
// - flood: 11台目を置いた瞬間に、粒の約9割が居場所をなくして浮き、外れた読み込みがデータベースへ押し寄せる（セリフ38〜41）
// - bars: 輪の上の受け持ちの広さを柱の高さで見せる。偏り・1台止まる・11台目が0.3%しか持たない（セリフ94〜106）
// どちらも Math.random を使わず、動きは全部 t から計算する（同じ t なら毎回同じ絵）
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
const GREEN = '#2E8B57', LBLUE = '#8DB5E2', GRAY = '#9CA3AF';
const matOf = c => new THREE.MeshStandardMaterial({ color: c, roughness: .45 });
const arcPt = (A, B, k, h) => A.clone().lerp(B, k).setY(lerp(A.y, B.y, k) + 4 * h * k * (1 - k));
// 部品を大きさ s で置く（part の flash は部品自身の大きさを変えるので、外側の入れ物で大きさを決める）
function placed(scene, p, pos, s = 1, ry = 0) { const o = new THREE.Group(); o.add(p.g); o.position.copy(pos); o.scale.setScalar(s); o.rotation.y = ry; scene.add(o); return o; }

// =====================================================================
// flood: キャッシュ10台の前に、それぞれが持つデータの粒（5個ずつ）。
//   11台目を置くと、割る数が10→11に変わり、11個に1個（約9%）を残して粒がオレンジになって浮く（居場所をなくす）
//   セリフ41から、外れた読み込み（オレンジの粒）がキャッシュの前を通り抜けて、奥のデータベースへ次々に向かう
// =====================================================================
const flood = (() => {
  const S = isoStage({ center: [0, 1.2, -1.5], halfWidth: 15 });
  S.scene.add(new THREE.AmbientLight('#ffffff', 1.5));
  const bx = i => -12.5 + i * 2.5;
  const C = [...Array(11)].map((_, i) => { const p = part('cache', i === 10 ? { color: GREEN } : {}); const o = placed(S.scene, p, V3(bx(i), 0, 1.5)); return { p, o }; });
  const DB = part('db'); placed(S.scene, DB, V3(0, 0, -7), 1.6);
  const dbBody = [];
  DB.g.traverse(o => { if (o.isMesh) [].concat(o.material).forEach(m => { if (!dbBody.includes(m)) dbBody.push(m); }); });
  const mBlue = matOf(BLUE), mAcc = matOf(ACC);
  const dots = [];
  for (let i = 0; i < 10; i++) for (let j = 0; j < 5; j++) {
    const s = new THREE.Mesh(new THREE.SphereGeometry(.22, 16, 12), mBlue); s.castShadow = true; S.scene.add(s);
    dots.push({ s, home: V3(bx(i) + (j - 2) * .42, .22, 3.6), stay: (i * 5 + j) % 11 === 0, n: i * 5 + j });
  }
  // 外れた読み込み（キャッシュの前から、奥のデータベースへ）
  const NR = 36, reads = [...Array(NR)].map(() => { const s = new THREE.Mesh(new THREE.SphereGeometry(.2, 12, 8), mAcc); s.visible = false; S.scene.add(s); return s; });

  function draw(t, { L }) {
    const t11 = L(38) + .3;
    // 11台目: 上から落ちてくる
    const k11 = seg(t, t11, t11 + .7);
    C[10].o.visible = t > t11;
    C[10].o.position.y = lerp(8, 0, k11);
    C[10].p.flash(pulse(t, t11 + .75, .4));
    // データの粒: 約9割がオレンジになって浮く
    const tm = t11 + .8;
    dots.forEach(d => {
      if (d.stay) { d.s.material = mBlue; d.s.position.copy(d.home); return; }
      const a = tm + (d.n % 9) * .07, k = seg(t, a, a + .6);
      d.s.material = k > .1 ? mAcc : mBlue;
      d.s.position.copy(d.home).setY(.22 + k * (1.1 + (d.n % 4) * .25) + k * .12 * Math.sin(t * 2.6 + d.n));
    });
    // 外れた読み込みがデータベースへ
    const ts = L(41) + .3, PER = 1.5, dbP = V3(0, 2.4 * 1.6, -7);
    reads.forEach((s, i) => {
      const tt = t - ts - i * PER / NR;
      if (tt < 0) { s.visible = false; return; }
      const k = (tt % PER) / PER, n = Math.floor(tt / PER);
      const src = V3(bx((i * 7 + n * 3) % 10) + ((i % 3) - 1) * .5, .9, 2.6);
      s.visible = true; s.position.copy(arcPt(src, dbP, k, 2.6)); s.scale.setScalar(1 - .5 * k);
    });
    const kd = seg(t, ts + .4, ts + 2.4);
    dbBody.forEach(m => { if (!m.userData.base) m.userData.base = m.color.clone(); m.color.copy(m.userData.base).lerp(new THREE.Color(ACC), kd * .6); });
    DB.flash(t > ts ? .3 + .3 * Math.sin(t * 7) : 0);
    S.render();
    const top = i => S.toPanel(V3(bx(i), C[i].p.top + .2, 1.5));
    return { c0: top(0), c10: top(10), db: S.toPanel(V3(0, DB.top * 1.6 + .3, -7)), t11 };
  }
  return { canvas: S.canvas, draw };
})();

// =====================================================================
// bars: 輪（床の上の円）に10台を置き、受け持ちの広さ（%）を柱の高さにする
//   位置（時計回り、上が0）: 2D と同じ POS。受け持ちは 9, 28, 1, 6, 14, 12, 8, 4, 15, 3 %
//   セリフ99: いちばん高い柱（2台目、28%）がオレンジになり、上からあふれる
//   セリフ101: 5台目（14%）が止まる → 受け持ちが全部、時計回りの隣の6台目（12%）に乗り 26%（約2倍）
//   セリフ105: 元に戻し、11台目（緑）を 2台目と3台目の間に置く → 受け持ち 0.3%
// =====================================================================
const bars = (() => {
  const S = isoStage({ center: [0, 2.2, .6], halfWidth: 12.5 });
  S.scene.add(new THREE.AmbientLight('#ffffff', 1.5));
  const R = 7, TAU = Math.PI * 2;
  const at = (p, r = R, y = 0) => V3(r * Math.sin(TAU * p), y, -r * Math.cos(TAU * p));
  const POS = [.14, .42, .43, .49, .63, .75, .83, .87, .02, .05];
  const SH = [9, 28, 1, 6, 14, 12, 8, 4, 15, 3];
  const SHOW = [.14, .405, .447, .495, .63, .75, .83, .875, .012, .062];   // 見せる位置（近すぎる台を少し離す）
  const P11 = .423, SHOW11 = .425, R11 = R - 4.2;   // 11台目は輪の内側に置き、輪の上の本当の位置と線でつなぐ（手前は説明の文字と重なるため）
  // 輪
  const ring = new THREE.Mesh(new THREE.RingGeometry(R - .12, R + .12, 128), new THREE.MeshStandardMaterial({ color: '#CBD5E1', side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = .02; S.scene.add(ring);
  // 受け持ちの弧（輪の上の色の帯）
  function arcMesh(p0, p1, c) {
    while (p1 <= p0) p1 += 1;
    const pts = [...Array(33)].map((_, i) => at(lerp(p0 + .002, p1 - .002, i / 32), R, .08));
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, .16, 8), matOf(c)); S.scene.add(m); return m;
  }
  const sorted = [...POS.keys()].sort((a, b) => POS[a] - POS[b]);
  const prevOf = i => { const k = sorted.indexOf(i); return POS[sorted[(k + 9) % 10]]; };
  const arcs = POS.map((p, i) => arcMesh(prevOf(i), p, i % 2 ? LBLUE : BLUE));
  const arcMerged = arcMesh(prevOf(4), POS[5], ACC); arcMerged.visible = false;
  const arc11 = arcMesh(POS[1], P11, GREEN); arc11.visible = false;
  // 台（キャッシュ）と、輪の上の本当の位置の印、そこから台への細い線
  const ry = Math.atan2(6, 13);
  const B = POS.map((p, i) => {
    const pos = at(SHOW[i], R + .2);
    const pN = part('cache'), pG = part('cache', { color: GRAY });
    const oN = placed(S.scene, pN, pos, .62, ry), oG = placed(S.scene, pG, pos, .62, ry); oG.visible = false;
    const mk = new THREE.Mesh(new THREE.CylinderGeometry(.22, .22, .1, 20), matOf('#1F2937')); mk.position.copy(at(p, R, .1)); S.scene.add(mk);
    return { pN, oN, oG, pos };
  });
  const n11 = part('cache', { color: GREEN }); const o11 = placed(S.scene, n11, at(SHOW11, R11), .62, ry); o11.visible = false;
  const mk11 = new THREE.Mesh(new THREE.CylinderGeometry(.22, .22, .1, 20), matOf(GREEN)); mk11.position.copy(at(P11, R, .1)); mk11.visible = false; S.scene.add(mk11);
  const lead = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, 1, 8), matOf(GREEN)); lead.visible = false; S.scene.add(lead);
  { const a = at(P11, R, .1), b = at(SHOW11, R11, .1), d = b.clone().sub(a); lead.position.copy(a.clone().add(b).multiplyScalar(.5)); lead.scale.y = d.length(); lead.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); }
  // 柱（受け持ちの%）
  const HK = .22, BR = R - 1.7;
  const mkBar = (p, c) => { const m = new THREE.Mesh(new THREE.BoxGeometry(.75, 1, .75), matOf(c)); m.castShadow = true; const q = at(p, BR); m.position.set(q.x, 0, q.z); S.scene.add(m); return m; };
  const barC = POS.map((_, i) => i % 2 ? LBLUE : BLUE);
  const bar = POS.map((p, i) => mkBar(SHOW[i], barC[i]));
  const bar11 = mkBar(SHOW11, GREEN); { const q = at(SHOW11 + .03, R11); bar11.position.set(q.x, 0, q.z); } bar11.visible = false;
  const setBar = (m, pct) => { const h = Math.max(.001, pct * HK); m.scale.y = h; m.position.y = h / 2; m.visible = pct > .001; };
  // あふれる粒（いちばん高い柱の上から、こぼれる）
  const NS = 14, mAcc = matOf(ACC), spill = [...Array(NS)].map(() => { const s = new THREE.Mesh(new THREE.SphereGeometry(.18, 12, 8), mAcc); s.visible = false; S.scene.add(s); return s; });
  // 止まった台から隣へ移る粒
  const NM = 10, mv = [...Array(NM)].map(() => { const s = new THREE.Mesh(new THREE.SphereGeometry(.2, 12, 8), mAcc); s.visible = false; S.scene.add(s); return s; });

  function draw(t, { L }) {
    const tg = L(95), to = L(99), tf = L(101) + .3, tr = L(105) + .1, t11 = tr + .9;
    const grow = i => seg(t, tg + i * .12, tg + i * .12 + 1.2);
    const kf = seg(t, tf, tf + 1.4) * (1 - seg(t, tr, tr + .8));   // 止まっている度合い
    const down = t > tf && t < tr + .4;
    const share = POS.map((_, i) => SH[i] * grow(i));
    share[4] *= 1 - kf;
    share[5] += SH[4] * kf;
    share.forEach((v, i) => setBar(bar[i], v));
    // 色
    const over = t > to && t < tf;
    bar.forEach((m, i) => { m.material.color.set(i === 1 && over ? ACC : i === 5 && kf > .2 ? ACC : barC[i]); });
    B.forEach((b, i) => { b.oN.visible = !(i === 4 && down); b.oG.visible = i === 4 && down; });
    arcs[4].visible = !(kf > .5); arcs[5].visible = !(kf > .5); arcMerged.visible = kf > .5;
    B[5].pN.flash(t > L(103) && t < tr ? .5 + .5 * Math.sin(t * 8) : pulse(t, tf + 1.5, .6));
    // あふれ
    const topY = SH[1] * HK, bp = at(SHOW[1], BR);
    spill.forEach((s, i) => {
      const tt = t - to - .3 - i * .12; const per = 1.6;
      if (!over || tt < 0) { s.visible = false; return; }
      const k = (tt % per) / per, dir = (i % 2 ? 1 : -1) * (.6 + (i % 3) * .3);
      s.visible = true; s.position.set(bp.x + dir * k * 1.2, Math.max(.2, topY + .3 + 1.2 * k - 7 * k * k), bp.z + ((i % 4) - 1.5) * .3 * k);
    });
    // 止まった台の受け持ちが、隣へ移る
    const A = at(SHOW[4], BR, SH[4] * HK), Bp = at(SHOW[5], BR, (SH[5] + SH[4]) * HK);
    mv.forEach((s, i) => { const a = tf + i * .1, k = lin(t, a, a + .9); s.visible = k > 0 && k < 1; s.position.copy(arcPt(A, Bp, k, 1.2)); });
    // 11台目
    const k11 = seg(t, t11, t11 + .7);
    o11.visible = t > t11; o11.position.y = lerp(6, 0, k11); n11.flash(pulse(t, t11 + .75, .4));
    mk11.visible = lead.visible = arc11.visible = t > t11 + .7;
    const h11 = .12 * seg(t, t11 + .9, t11 + 1.4);   // 0.3% は本当の高さだと見えないので、見える最小の高さにする
    bar11.visible = h11 > .001; bar11.scale.y = Math.max(h11, .001); bar11.position.y = h11 / 2;
    S.render();
    const barTop = i => S.toPanel(at(SHOW[i], BR, share[i] * HK + .6));
    return { max: barTop(1), min: barTop(2), nb: barTop(5), n11: S.toPanel(at(SHOW11, R11, n11.top * .62 + .4)), tf, t11 };
  }
  return { canvas: S.canvas, draw };
})();

window.G3D = { W, H, flood, bars, ready: true };
