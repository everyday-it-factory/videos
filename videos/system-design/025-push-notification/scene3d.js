// 動画025（プッシュ通知）の3D場面。作り方の決まりは docs/3d-scenes.md
//
// - 見た目は「明るい背景の立体」。部品は共通の部品 tools/scene-parts/parts3d.js を使う（サーバー・外のサービス）
// - 文字（名札など）は3Dの中に描かず、scene.html 側のHTMLで重ねる。3Dの点の画面上の位置は toPanel() で求めて返す
// - 色の意味（2Dと同じ）: 青 = ふつうの通知の封筒、オレンジ = 急ぎの通知・詰まっている部品
//   - jam: 注文サーバーの前に告知の封筒の山。封筒が1通ずつ通知サービスへ出ていく。
//          セリフ44で、山の後ろにオレンジの「発送しました」の封筒が並び、動かない。セリフ47でサーバーがオレンジに寄る
// 動きはすべて t（秒）から計算する（Math.random は使わない。同じ t なら毎回同じ絵）
import * as THREE from 'three';
import { W, H, ACC, BLUE, isoStage, part, wire } from '../../../tools/scene-parts/parts3d.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const seg = (t, a, b) => ease((t - a) / (b - a));
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

// 部品の本体の色をまとめて変える（k = 0 で元の色、1 で c）
function tintOf(g) {
  const ms = [];
  g.traverse(o => { if (o.isMesh) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if (!ms.includes(m)) ms.push(m); }); });
  const base = ms.map(m => m.color.clone());
  return (c, k) => ms.forEach((m, i) => m.color.copy(base[i]).lerp(new THREE.Color(c), clamp(k)));
}
// 封筒（白い薄い箱に、色の枠）
function envelope(color) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(.9, .14, .62), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .8 }));
  body.castShadow = body.receiveShadow = true; g.add(body);
  const edge = new THREE.LineSegments(new THREE.EdgesGeometry(body.geometry), new THREE.LineBasicMaterial({ color }));
  g.add(edge);
  const flap = new THREE.Mesh(new THREE.BoxGeometry(.86, .02, .2), new THREE.MeshStandardMaterial({ color }));
  flap.position.set(0, .08, -.18); g.add(flap);
  return g;
}

// =====================================================================
// jam: 注文サーバーと通知サービス（セリフ38〜47）
// =====================================================================
const jam = (() => {
  const S = isoStage({ center: [0, 1.0, .8], halfWidth: 9.2 });
  S.scene.add(new THREE.AmbientLight('#ffffff', 1.0));
  const SRV = V3(-4.6, 0, -.6), EXT = V3(4.6, 0, -.6);
  const srv = part('server'); srv.g.position.copy(SRV); S.scene.add(srv.g);
  const ext = part('ext'); ext.g.position.copy(EXT); S.scene.add(ext.g);
  const w = wire(S.scene, SRV, EXT, { gap: 1.2 });
  const tintS = tintOf(srv.g);
  // 告知の山（封筒を 4列 × 3行 × 3段 に積む）。サーバーの手前
  const PILE = V3(-4.6, 0, 2.6);
  for (let i = 0; i < 36; i++) {
    const e = envelope(BLUE), c = i % 4, r = Math.floor(i / 4) % 3, h = Math.floor(i / 12);
    e.position.set(PILE.x - 1.4 + c * .95, .07 + h * .16, PILE.z - .7 + r * .7); S.scene.add(e);
  }
  // 出ていく1通（線の上を動く）
  const mover = envelope(BLUE); S.scene.add(mover);
  // 山の後ろに並ぶオレンジの封筒
  const ORG = V3(-1.2, .07, 2.6);
  const org = envelope(ACC); org.position.copy(ORG); org.scale.setScalar(1.25); S.scene.add(org);
  function draw(t, { L, P }) {
    // 1通ずつ出ていく: セリフ38の頭から、1.6秒に1通
    const on = t > L(38) + .6;
    const ph = on ? ((t - L(38) - .6) / 1.6) % 1 : 0;
    mover.visible = on;
    if (on) { const p = w.at(ph); mover.position.set(p.x, p.y + .25, p.z); }
    w.set(on ? BLUE : null);
    ext.flash(on ? Math.max(0, 1 - Math.abs(ph - .98) * 12) : 0);
    // オレンジの封筒: セリフ44の途中で現れる（上から落ちる）
    const k = seg(t, P(44, .2), P(44, .45));
    org.visible = k > 0.001;
    org.position.set(ORG.x, ORG.y + (1 - k) * 2.2, ORG.z);
    tintS(ACC, .45 * seg(t, P(47, .2), P(47, .5)));
    S.render();
    return { srv: S.toPanel(V3(SRV.x, srv.top, SRV.z)), ext: S.toPanel(V3(EXT.x, ext.top, EXT.z)), pile: S.toPanel(V3(PILE.x, .8, PILE.z + 1.2)), orange: S.toPanel(V3(ORG.x, .4, ORG.z)) };
  }
  return { canvas: S.canvas, draw };
})();

window.G3D = { W, H, jam, ready: true };
