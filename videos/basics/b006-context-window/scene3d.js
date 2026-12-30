// 3D場面（three.js）の見本。作り方の決まりは docs/3d-scenes.md
//
// - 見た目は「明るい背景の立体」。部品は共通の部品 tools/scene-parts/parts3d.js を使う（形の辞書: サーバー = ラック、
//   データベース = 円柱、キャッシュ = メモリと稲妻、利用者の端末 = ノートPC など）。回ごとに部品を作り直さない
// - 場面ごとに自分の <canvas> を持ち、window.G3D = { demo, ..., ready: true } として出す
// - scene.html の画面（VIEWS）が canvas をパネル（.panel3d）に入れ、setT から G3D.<場面>.draw(t, ctx) を呼ぶ
//   ctx = { L, E, P }（セリフの開始・終了・途中の時刻）。動きはすべて t から計算する（毎回同じ絵になる）
// - 文字は3Dの中に描かず、scene.html 側のHTMLで重ねる。3Dの点の画面上の位置は toPanel() で求めて返す
// - 見本の demo: 端末 → サーバー → データベースと、依頼の粒（オレンジ）が流れ、届いた部品が目立つ
import * as THREE from 'three';
import { W, H, ACC, isoStage, part, wire, packet } from '../../../tools/scene-parts/parts3d.js';

// ---------- 小道具 ----------
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const seg = (t, a, b) => ease((t - a) / (b - a));
const pulse = (t, at, w = .5) => Math.max(0, 1 - Math.abs(t - at) / w);   // at 秒の前後 w 秒だけ 0→1→0

// =====================================================================
// demo: 端末 → サーバー → データベースへ、依頼の粒が流れる（セリフ3の開始から動き出す）
// =====================================================================
const demo = (() => {
  // 構成図と同じく左から右へ並べる。center はカメラが見る点（部品の並びの中央）、halfWidth は画面の半分の幅
  const S = isoStage({ center: [0, .8, 0], halfWidth: 8 });
  const X = { dev: new THREE.Vector3(-5, 0, 0), srv: new THREE.Vector3(0, 0, 0), db: new THREE.Vector3(5, 0, 0) };
  const P = { dev: part('device'), srv: part('server'), db: part('db') };
  for (const k in P) { P[k].g.position.copy(X[k]); S.scene.add(P[k].g); }
  const w1 = wire(S.scene, X.dev, X.srv), w2 = wire(S.scene, X.srv, X.db);
  const dot = packet(S.scene, ACC);

  function draw(t, { L }) {
    const a = L(3) + .3, m = a + 1.6, b = m + 1.6;   // 端末を出る → サーバーに届く → データベースに届く
    const at = tt => tt < m ? w1.at(seg(tt, a, m)) : w2.at(seg(tt, m + .2, b));
    dot.place(i => at(t - i * .07).setY(.75), t > a - .05 && t < b + .3);
    w1.set(t > a && t < m + .1 ? ACC : null); w2.set(t > m + .1 && t < b + .1 ? ACC : null);   // いま粒が通る線に色を付ける
    P.srv.flash(pulse(t, m + .15, .6)); P.db.flash(pulse(t, b + .15, .6));
    S.render();
    const lab = k => S.toPanel(X[k].clone().setY(P[k].top));
    return { dev: lab('dev'), srv: lab('srv'), db: lab('db') };
  }
  return { canvas: S.canvas, draw };
})();

window.G3D = { W, H, demo, ready: true };
