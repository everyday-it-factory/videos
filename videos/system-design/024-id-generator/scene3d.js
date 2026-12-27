// 動画024（ID生成）の3D場面。作り方の決まりは docs/3d-scenes.md
//
// - 見た目は「明るい背景の立体」。部品は共通の部品 tools/scene-parts/parts3d.js を使う（データベース・サーバー・時計）
// - 文字（IDの札など）は3Dの中に描かず、scene.html 側のHTMLで重ねる。3Dの点の画面上の位置は toPanel() で求めて返す
// - 色の意味（2Dと同じ）: 青 = ふつうに動く部品・IDの札、オレンジ = 危ない部品、赤 = かぶったID
//   - dup:   データベース4台が並ぶ。それぞれの上に「1001」の札が浮かび、前の注文一覧へ集まって重なる（セリフ36〜39）
//   - clock: サーバー1台と、その時計。針が進み、途中で少し戻る。同じIDの札が2枚出て重なる（セリフ122〜129）
// 動きはすべて t（秒）から計算する（Math.random は使わない。同じ t なら毎回同じ絵）
import * as THREE from 'three';
import { W, H, ACC, isoStage, part } from '../../../tools/scene-parts/parts3d.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const seg = (t, a, b) => ease((t - a) / (b - a));
const lin = (t, a, b) => clamp((t - a) / (b - a));
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

// 部品の本体の色をまとめて変える（k = 0 で元の色、1 で c）
function tintOf(g) {
  const ms = [];
  g.traverse(o => { if (o.isMesh) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if (!ms.includes(m)) ms.push(m); }); });
  const base = ms.map(m => m.color.clone());
  return (c, k) => ms.forEach((m, i) => m.color.copy(base[i]).lerp(new THREE.Color(c), clamp(k)));
}

// =====================================================================
// dup: データベース4台（セリフ36〜39）
//   セリフ36の途中から、4台が順に光る（それぞれが自分で数えて1001を出す）。セリフ38で4台ともオレンジに寄る
// =====================================================================
const dup = (() => {
  const S = isoStage({ center: [0, 1.6, .6], halfWidth: 9.4 });
  S.scene.add(new THREE.AmbientLight('#ffffff', 1.2));
  const P = [-4.5, -1.5, 1.5, 4.5].map(x => V3(x, 0, -1.2));
  const dbs = P.map(p => { const d = part('db'); d.g.position.copy(p); S.scene.add(d.g); return d; });
  const tint = dbs.map(d => tintOf(d.g));
  // 手前の「注文一覧」の台（白い板）。札が集まる場所
  const board = new THREE.Mesh(new THREE.BoxGeometry(5.4, .16, 1.6), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .9 }));
  board.position.set(0, .08, 3.4); board.castShadow = board.receiveShadow = true; S.scene.add(board);
  const edge = new THREE.LineSegments(new THREE.EdgesGeometry(board.geometry), new THREE.LineBasicMaterial({ color: '#1F2937', transparent: true, opacity: .5 }));
  board.add(edge);
  function draw(t, { L, P: PP }) {
    dbs.forEach((d, i) => d.flash(.6 * Math.max(0, 1 - Math.abs(t - PP(37, .15 + i * .15)) * 2.5)));
    tint.forEach(f => f(ACC, .4 * seg(t, L(38), L(38) + .5)));
    S.render();
    return { db: P.map((p, i) => S.toPanel(p.clone().setY(dbs[i].top + .1))), board: S.toPanel(V3(0, .5, 3.4)) };
  }
  return { canvas: S.canvas, draw };
})();

// =====================================================================
// clock: サーバー1台と時計（セリフ122〜129）
//   針はずっと少しずつ進む。セリフ123の途中で少し戻る（戻る様子が見えるように、針は大きめに動かす）
//   セリフ128〜129で、うるう秒の揺れ（針が行ったり来たり）
// =====================================================================
const clock = (() => {
  const S = isoStage({ center: [.2, 1.6, 0], halfWidth: 7.2 });
  S.scene.add(new THREE.AmbientLight('#ffffff', 1.2));
  const srv = part('server'); srv.g.position.set(-2.4, 0, 0); S.scene.add(srv.g);
  const clk = part('clock'); clk.g.position.set(.6, 0, .4); S.scene.add(clk.g);
  const tintS = tintOf(srv.g);
  function draw(t, { L, P }) {
    const tBack = P(123, .35);
    // 見せ方の時刻（ミリ秒）: 1秒に250ミリ秒ぶん進む。セリフ123の途中で、0.6秒かけて180ミリ秒ぶん戻る
    let ms = (t - L(122)) * 250;
    ms -= 180 * seg(t, tBack, tBack + .6);
    // うるう秒の揺れ
    if (t > L(129)) ms += 120 * Math.sin((t - L(129)) * 5) * (1 - lin(t, L(129) + 2.4, L(129) + 3.2));
    clk.hands(ms);
    clk.flash(seg(t, tBack - .2, tBack) * (1 - seg(t, tBack + 1.5, tBack + 2.2)) + (t > L(129) && t < L(129) + 3 ? .5 : 0));
    tintS(ACC, .35 * seg(t, L(126), L(126) + .5));
    S.render();
    return { srv: S.toPanel(V3(-2.4, srv.top, 0)), clock: S.toPanel(V3(.6, clk.top, .4)), out: S.toPanel(V3(-2.4, 1.6, .8)) };
  }
  return { canvas: S.canvas, draw };
})();

window.G3D = { W, H, dup, clock, ready: true };
