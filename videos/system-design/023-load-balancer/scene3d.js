// 動画023（ロードバランサー）の3D場面。作り方の決まりは docs/3d-scenes.md
//
// - 見た目は「明るい背景の立体」。部品は共通の部品 tools/scene-parts/parts3d.js を使う（端末・ロードバランサー・サーバー）
// - 文字は3Dの中に描かず、scene.html 側のHTMLで重ねる。3Dの点の画面上の位置は toPanel() で求めて返す
// - 色の意味（2Dと同じ）: 青 = ふつうに動くリクエストの粒、オレンジ = 詰まっている・遅い台、赤 = エラーではね返る粒、灰色 = 止まった台
// - 3つの場面は、どれも「左にスマホ、（配る係）、右にサーバー10台（5台ずつ2列）」の同じ並び（farm）
//   - one:    配る係なし。電話帳に載った1台目にだけ粒が押し寄せ、上に積み上がってあふれる。最後に1台目が止まる（セリフ30〜37）
//   - rr:     配る係が順番に配る。4号機だけ半分の速さになり、上に列が積み上がる（セリフ77〜85）
//   - broken: 7号機が止まり、そこへ行った粒だけ赤くはね返る。後半は「速く失敗する台」に2台選びで粒が吸い込まれる（セリフ129〜137）
// 動きはすべて t（秒）から計算する（Math.random は使わない。同じ t なら毎回同じ絵）
import * as THREE from 'three';
import { W, H, ACC, BLUE, isoStage, part, wire } from '../../../tools/scene-parts/parts3d.js';

// ---------- 小道具 ----------
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const seg = (t, a, b) => ease((t - a) / (b - a));
const lin = (t, a, b) => clamp((t - a) / (b - a));
const lerp = (a, b, k) => a + (b - a) * k;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const RED = '#DC2626', GRAY = '#9CA3AF';
const matOf = c => new THREE.MeshStandardMaterial({ color: c, roughness: .45 });
// 部品の本体の色をまとめて変える（k = 0 で元の色、1 で c）
function tintOf(g) {
  const ms = [];
  g.traverse(o => { if (o.isMesh) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if (!ms.includes(m)) ms.push(m); }); });
  const base = ms.map(m => m.color.clone());
  return (c, k) => ms.forEach((m, i) => m.color.copy(base[i]).lerp(new THREE.Color(c), clamp(k)));
}
// 放物線で飛ぶ（a から b へ、高さ h の山なり）
const arc = (a, b, k, h = 1.2) => a.clone().lerp(b, k).setY(lerp(a.y, b.y, k) + 4 * h * k * (1 - k));
// 番号から決まる、でたらめに見える数（0〜1）。同じ番号なら毎回同じ
const hash = n => { let x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// =====================================================================
// farm: スマホ → （配る係）→ サーバー10台。粒の出し方と行き先は場面ごとに渡す
//   o.lb: 配る係を置くか
//   返り値の draw(t, cfg) に cfg = { t0, dt, until, dest(k) → 行き先の台, fate(k, t) → 'ok' / 'bounce' / 'queue', ... } を渡す
// =====================================================================
function farm({ lb = true } = {}) {
  const S = isoStage({ center: [.6, 2.3, -.6], halfWidth: 12.6 });
  S.scene.add(new THREE.AmbientLight('#ffffff', 1.3));
  const DEV = V3(-11.2, 0, 0), LB = V3(-5.8, 0, 0);
  const dev = part('device'); dev.g.position.copy(DEV); S.scene.add(dev.g);
  const R = [...Array(10)].map((_, i) => V3(-.6 + (i % 5) * 2.35, 0, i < 5 ? -2.3 : 2.3));
  const racks = R.map(p => { const s = part('server'); s.g.position.copy(p); S.scene.add(s.g); return s; });
  const tint = racks.map(r => tintOf(r.g));
  let lbp = null;
  const from = lb ? LB : DEV;
  if (lb) { lbp = part('lb'); lbp.g.position.copy(LB); S.scene.add(lbp.g); wire(S.scene, DEV, LB, { gap: 1.1 }); }
  const wires = R.map(p => wire(S.scene, from, p, { gap: lb ? 1.0 : 1.2, arrow: false }));
  // 粒（ふつう = 青、はね返り = 赤、あふれ = オレンジ）
  const mB = matOf(BLUE), mR = matOf(RED), mA = matOf(ACC);
  const NP = 90;
  const pool = [...Array(NP)].map(() => { const s = new THREE.Mesh(new THREE.SphereGeometry(.2, 16, 12), mB); s.castShadow = true; s.visible = false; S.scene.add(s); return s; });
  // 台の上に積み上がる列（最大10個）
  const NQ = 10, QS = .3;
  const tower = R.map(p => [...Array(NQ)].map((_, j) => { const s = new THREE.Mesh(new THREE.SphereGeometry(.2, 16, 12), mB); s.castShadow = true; s.visible = false; s.position.set(p.x, 3.15 + j * QS, p.z); S.scene.add(s); return s; }));
  const Y = .75, T1 = lb ? .55 : 0, T2 = lb ? .7 : 1.1;   // スマホ→配る係、配る係→台 にかかる秒数
  const top = i => R[i].clone().setY(2.7);
  const pathAt = (k, d) => {   // 出てから d 秒後の位置（行き先 k の台へ）
    if (lb && d < T1) return DEV.clone().lerp(LB, d / T1).setY(Y);
    const s = from.clone().setY(Y), e = R[k].clone().setY(Y);
    return s.lerp(e, clamp((d - T1) / T2));
  };

  function draw(t, cfg) {
    let n = 0;
    const kmin = Math.max(0, Math.floor((t - cfg.t0 - 3) / cfg.dt)), kmax = Math.floor((t - cfg.t0) / cfg.dt);
    for (let k = kmin; k <= kmax && n < NP; k++) {
      const e = cfg.t0 + k * cfg.dt;
      if (e > cfg.until) break;
      const d = t - e; if (d < 0) continue;
      const i = cfg.dest(k), fate = cfg.fate(k, e + T1 + T2, i);
      const s = pool[n++]; s.visible = true; s.scale.setScalar(1); s.material = mB;
      if (d < T1 + T2) { s.position.copy(pathAt(i, d)); continue; }
      const a = d - T1 - T2;
      if (fate === 'ok') { const k2 = lin(a, 0, .25); s.position.copy(R[i]).setY(Y + 1.2 * k2); s.scale.setScalar(1 - .8 * k2); s.visible = k2 < 1; }
      else if (fate === 'bounce') { s.material = mR; const k2 = lin(a, 0, .7); s.position.copy(arc(R[i].clone().setY(Y), from.clone().lerp(R[i], .45).setY(Y), k2, 1.6)); s.scale.setScalar(1 - .6 * k2); s.visible = k2 < 1; }
      else if (fate === 'queue') { const k2 = lin(a, 0, .45); s.position.copy(arc(R[i].clone().setY(Y), top(i).setY(3.15 + Math.min(NQ - 1, cfg.qlen(i, t)) * QS), k2, .8)); s.visible = k2 < 1; }
      else if (fate === 'over') { s.material = mA; const k2 = lin(a, 0, 1.0); const p0 = top(i).setY(3.15 + NQ * QS); const p1 = R[i].clone().add(V3(.9 + (k % 3) * .3, 0, 1.0 + (k % 4) * .25)).setY(.2); s.position.copy(arc(R[i].clone().setY(Y), p0, Math.min(1, k2 * 2), .6)); if (k2 > .5) s.position.copy(p0.clone().lerp(p1, (k2 - .5) * 2)); s.visible = a < 1.6; }
      else s.visible = false;
    }
    for (; n < NP; n++) pool[n].visible = false;
    // 台の上の列
    R.forEach((_, i) => { const q = cfg.qlen ? cfg.qlen(i, t) : 0; tower[i].forEach((s, j) => { s.visible = j < q; s.material = cfg.qover && cfg.qover(i, t) ? mA : mB; }); });
    // 台の色（遅い = オレンジ、止まった = 灰色）
    racks.forEach((r, i) => { const st = cfg.state ? cfg.state(i, t) : null; tint[i](st ? st[0] : GRAY, st ? st[1] : 0); });
    wires.forEach((w, i) => w.set(cfg.wire ? cfg.wire(i, t) : null));
    if (lbp) lbp.flash(cfg.lbFlash ? cfg.lbFlash(t) : 0);
    S.render();
    return { racks: R.map((p, i) => S.toPanel(p.clone().setY(racks[i].top))), dev: S.toPanel(DEV.clone().setY(dev.top)), lb: lb ? S.toPanel(LB.clone().setY(lbp.top)) : null,
             towerTop: R.map((p, i) => S.toPanel(p.clone().setY(3.15 + (cfg.qlen ? Math.min(NQ, cfg.qlen(i, t)) : 0) * QS + .3))) };
  }
  return { canvas: S.canvas, draw };
}

// =====================================================================
// one: 配る係なし。全部が1台目へ（セリフ30〜37）
//   セリフ30から粒がだんだん増え、1台目の上に積み上がる。セリフ33の途中で列がいっぱいになり、あとはオレンジであふれる
//   セリフ36の途中で1台目が止まり（灰色）、届いた粒は赤くはね返る
// =====================================================================
const one = (() => {
  const F = farm({ lb: false });
  function draw(t, { L, E, P }) {
    const t0 = L(30) + .4, tq = L(31), tFull = P(33, .5), tDown = P(36, .5);
    const qlen = (i, tt) => i !== 0 ? 0 : tt < tDown ? Math.floor(10 * lin(tt, tq, tFull)) : Math.max(0, Math.floor(10 * (1 - lin(tt, tDown, tDown + 1.2))));
    return F.draw(t, {
      t0, dt: .09, until: E(37) + 2,
      dest: () => 0,
      fate: (k, arr) => arr > tDown ? 'bounce' : arr > tFull ? 'over' : arr > tq ? 'queue' : 'ok',
      qlen, qover: (i, tt) => i === 0 && tt > tFull && tt < tDown,
      state: (i, tt) => i !== 0 ? null : tt > tDown ? [GRAY, seg(tt, tDown, tDown + .4)] : [ACC, .55 * seg(tt, tq, tFull)],
      wire: (i, tt) => i === 0 ? (tt > tDown ? RED : ACC) : null,
    });
  }
  return { canvas: F.canvas, draw };
})();

// =====================================================================
// rr: 配る係が順番に配る（セリフ77〜85）
//   セリフ80の後半から4号機（番号3）が半分の速さになる。4号機に行った粒は上の列に積まれ、列はだんだん伸びる
// =====================================================================
const rr = (() => {
  const F = farm({ lb: true });
  function draw(t, { L, E, P }) {
    const t0 = L(77) + .3, tSlow = P(80, .55), tEnd = E(85) + 2;
    const qlen = (i, tt) => i !== 3 ? 0 : Math.floor(10 * lin(tt, tSlow + .8, E(85)));
    return F.draw(t, {
      t0, dt: .11, until: tEnd,
      dest: k => k % 10,
      fate: (k, arr, i) => i === 3 && arr > tSlow ? 'queue' : 'ok',
      qlen,
      state: (i, tt) => i === 3 ? [ACC, .6 * seg(tt, tSlow, tSlow + .5)] : null,
      wire: (i, tt) => (tt > t0 && i === (Math.floor((tt - t0 - .55) / .11) % 10 + 10) % 10) ? BLUE : (i === 3 && tt > tSlow ? ACC : null),
      lbFlash: tt => tt > t0 ? .25 : 0,
    });
  }
  return { canvas: F.canvas, draw };
})();

// =====================================================================
// broken: 7号機（番号6）が止まる（セリフ129〜132）→ 速く失敗する台になる（セリフ133〜137）
//   前半: 順番に配る。7号機に行った粒だけ赤くはね返る（10個に1個）
//   後半: 2台選び。でたらめに選んだ2台に7号機が入れば、7号機が勝つ（処理中が0に見えるため）。約2割が赤くはね返る
// =====================================================================
const broken = (() => {
  const F = farm({ lb: true });
  // 2台選び: 番号 k のリクエストで、でたらめに選ぶ2台（違う台）
  const pick2 = k => { const a = Math.floor(hash(k) * 10); let b = Math.floor(hash(k + .5) * 9); if (b >= a) b++; return [a, b]; };
  function draw(t, { L, E, P }) {
    const t0 = L(129) + .2, tDown = L(129) + .1, tFast = P(134, .3);
    const destOf = k => {
      const e = t0 + k * .1;
      if (e < tFast) return k % 10;
      const [a, b] = pick2(k);
      return a === 6 || b === 6 ? 6 : (hash(k + .25) < .5 ? a : b);
    };
    return F.draw(t, {
      t0, dt: .1, until: E(137) + 2,
      dest: destOf,
      fate: (k, arr, i) => i === 6 ? 'bounce' : 'ok',
      state: (i, tt) => i === 6 ? (tt < tFast - .4 ? [GRAY, seg(tt, tDown, tDown + .4)] : [GRAY, 1 - seg(tt, tFast - .4, tFast)]) : null,
      wire: (i, tt) => i === 6 ? RED : null,
      lbFlash: () => .25,
    });
  }
  return { canvas: F.canvas, draw };
})();

window.G3D = { W, H, one, rr, broken, ready: true };
