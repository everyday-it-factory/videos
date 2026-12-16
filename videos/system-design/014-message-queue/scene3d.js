// 動画014（メッセージキュー）の3D場面。作り方の決まりは docs/3d-scenes.md
//
// - 見た目は「明るい背景の立体」。部品は共通の部品 tools/scene-parts/parts3d.js を使う（端末・サーバー・データベース・外のサービス）
// - 文字は3Dの中に描かず、scene.html 側のHTMLで重ねる。3Dの点の画面上の位置は toPanel() で求めて返す
// - 色の意味（動画の中で変えない）: 青 = 普通に流れる注文・メール、オレンジ = 詰まる・はね返される
// - flood: 注文が100倍になり、メールの返事を待つ注文がサーバーの前に積み上がる。
//          メール送信サービスの門（1秒に200通まで）では、6つに1つだけが通り、残りははね返される（セリフ51〜65）
import * as THREE from 'three';
import { W, H, ACC, BLUE, isoStage, part, wire } from '../../../tools/scene-parts/parts3d.js';

// ---------- 小道具 ----------
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const seg = (t, a, b) => ease((t - a) / (b - a));
const pulse = (t, at, w = .5) => Math.max(0, 1 - Math.abs(t - at) / w);
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const lerp = (a, b, k) => a + (b - a) * k;
// 同じ番号には毎回同じ値を返す「でたらめ」（Math.random は使わない）
const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

// 粒（注文）をたくさん描くための入れ物。1つずつ位置・色・大きさを決めて描く
function pool(scene, n, r = .22) {
  const geo = new THREE.SphereGeometry(r, 16, 12);
  const items = [...Array(n)].map(() => {
    const m = new THREE.MeshStandardMaterial({ color: BLUE, roughness: .4 });
    const s = new THREE.Mesh(geo, m); s.castShadow = true; s.visible = false; scene.add(s); return s;
  });
  let used = 0;
  return {
    begin() { used = 0; },
    put(pos, color, scale = 1) { if (used >= n) return; const s = items[used++]; s.visible = scale > .02; s.position.copy(pos); s.material.color.set(color); s.scale.setScalar(scale); },
    end() { for (let i = used; i < n; i++) items[i].visible = false; },
  };
}

// =====================================================================
// flood: 注文が100倍
// =====================================================================
const flood = (() => {
  const S = isoStage({ center: [0, .9, 1.2], halfWidth: 10.5 });
  S.scene.add(new THREE.AmbientLight('#ffffff', 1.5));   // 明るい背景に寄せる（共通の光だけだと床が灰色に沈む）
  const X = { dev: V3(-8.5, 0, 0), srv: V3(-3, 0, 0), db: V3(-3, 0, 4.4), ext: V3(7.5, 0, 0) };
  const P = { dev: part('device'), srv: part('server'), db: part('db'), ext: part('ext') };
  for (const k in P) { P[k].g.position.copy(X[k]); S.scene.add(P[k].g); }
  const w1 = wire(S.scene, X.dev, X.srv), w2 = wire(S.scene, X.srv, X.db), w3 = wire(S.scene, X.srv, X.ext, { arrow: false });
  // 門（メール送信サービスの手前）: 2本の柱と横木。横木は、はね返すときにオレンジに光る
  const GX = 4.6;
  const gm = new THREE.MeshStandardMaterial({ color: '#94A3B8', roughness: .8 });
  const bar = new THREE.MeshStandardMaterial({ color: '#A0527A', roughness: .7 });
  [-1.3, 1.3].forEach(z => { const p = new THREE.Mesh(new THREE.BoxGeometry(.3, 2.2, .3), gm); p.position.set(GX, 1.1, z); p.castShadow = true; S.scene.add(p); });
  const beam = new THREE.Mesh(new THREE.BoxGeometry(.34, .3, 2.9), bar); beam.position.set(GX, 2.2, 0); beam.castShadow = true; S.scene.add(beam);
  const dots = pool(S.scene, 140);
  const ORANGE = new THREE.Color(ACC), BL = new THREE.Color(BLUE);

  // 待ちの列（サーバーの右から門まで）。i 番目の粒の場所。3列に並べ、奥から手前へ詰める
  const lineX0 = X.srv.x + 1.4, lineX1 = GX - .5;
  const slot = i => { const col = Math.floor(i / 3), row = i % 3; return V3(lineX0 + col * .5, .45 + (col % 2) * .02, (row - 1) * .52); };
  const SLOTS = Math.floor((lineX1 - lineX0) / .5 + 1) * 3;

  function draw(t, { L, P: Pt }) {
    dots.begin();
    const t0 = L(51) + .3, tBig = L(53), tPile = L(54), tGate = L(61);
    // ① 端末 → サーバーへ流れ込む注文。100倍になると間隔が短くなる
    const flow = t > t0;
    if (flow) {
      const dt = t < tBig ? .7 : .11, travel = 1.1;
      const base = t < tBig ? t0 : tBig;
      const last = Math.floor((t - base) / dt);
      for (let j = 0; j < 14; j++) {
        const k = last - j; if (k < 0) break;
        const s = base + k * dt, u = (t - s) / travel;
        if (u < 0 || u > 1) continue;
        const p = w1.at(u).setY(.7 + .15 * Math.sin(k)).add(V3(0, 0, (hash(k) - .5) * .9));
        dots.put(p, BL, 1);
      }
      // t < tBig のときは、ふつうの流れ: 少しだけ門を通ってメールへ
    }
    w1.set(flow ? BLUE : null);
    // ② データベースへはときどき1つだけ（保存は速いので、前はすいている）
    for (let j = 0; j < 3; j++) {
      const s = t0 + .4 + j * 2.6 + Math.floor(Math.max(0, t - t0) / 7.8) * 7.8, u = (t - s) / .8;
      if (flow && u > 0 && u < 1) dots.put(w2.at(u).setY(.6), BL, .9);
    }
    // ③ 待ちの列: 100倍になると積み上がり、オレンジに変わる
    const n = Math.floor(clamp((t - tPile) / 6) * SLOTS);
    const hot = seg(t, Pt(54, .5), Pt(54, .9));
    for (let i = 0; i < n; i++) {
      const p = slot(i); p.y += .05 * Math.sin(t * 3 + i);
      dots.put(p, BL.clone().lerp(ORANGE, hot), 1);
    }
    // 列の上にさらに積み上がる（「1台100件を大きく超える」）
    const over = Math.floor(clamp((t - Pt(54, .3)) / 5) * 24);
    for (let i = 0; i < over; i++) { const p = slot(i * 2 % SLOTS); p.y += .48 + Math.floor(i / 12) * .46; dots.put(p, BL.clone().lerp(ORANGE, hot), 1); }
    P.srv.flash(Math.max(hot * .8, pulse(t, tPile + .3, .6)));
    w3.set(n > 0 ? ACC : null);
    // ④ 門: 6つに1つだけ通り（青）、残りははね返されて消える（オレンジ）
    if (t > tGate) {
      const dt = .14, last = Math.floor((t - tGate) / dt);
      for (let j = 0; j < 12; j++) {
        const k = last - j; if (k < 0) break;
        const s = tGate + k * dt, u = (t - s) / 1.0;
        if (u < 0 || u > 1) continue;
        const z = (hash(k + 7) - .5) * 1.6;
        const start = V3(lineX1, .6, z), gate = V3(GX - .3, .8, z);
        if (k % 6 === 0) {   // 通る
          const end = X.ext.clone().setY(1.1).add(V3(-1.2, 0, z * .5));
          const p = u < .4 ? start.clone().lerp(gate, u / .4) : gate.clone().lerp(end, (u - .4) / .6);
          dots.put(p, BL, 1 - .6 * clamp((u - .85) / .15));
        } else {             // はね返される
          const back = V3(GX - 2.2 - hash(k) * 1.2, 2.6 + hash(k + 3) * 1.2, z * 1.4);
          const p = u < .4 ? start.clone().lerp(gate, u / .4) : gate.clone().lerp(back, (u - .4) / .6);
          dots.put(p, u < .4 ? BL.clone().lerp(ORANGE, hot) : ORANGE, u < .4 ? 1 : 1 - clamp((u - .55) / .45));
        }
      }
    }
    const kick = t > tGate ? .5 + .5 * Math.sin((t - tGate) * 22) : 0;
    bar.color.set('#A0527A').lerp(ORANGE, t > tGate ? .4 + .4 * kick : 0);
    P.ext.flash(t > tGate ? .25 : 0);
    dots.end();

    S.render();
    const lab = k => S.toPanel(X[k].clone().setY(P[k].top));
    return { dev: lab('dev'), srv: lab('srv'), db: lab('db'), ext: lab('ext'), gate: S.toPanel(V3(GX, 2.5, 0)), pile: S.toPanel(V3((lineX0 + lineX1) / 2, 1.6, 0)) };
  }
  return { canvas: S.canvas, draw };
})();

window.G3D = { W, H, flood, ready: true };
