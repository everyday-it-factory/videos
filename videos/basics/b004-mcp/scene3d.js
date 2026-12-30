// 動画b004 MCPとは？ の3D場面（three.js）。作り方の決まりは docs/3d-scenes.md
//
// court: AIのアプリ（MCPホスト、ノートPC）から3本の線が伸び、3つのMCPサーバーにつながる（第2章、セリフ37〜39）
//   手前の2つは同じパソコンの中（手元）、奥の1つはネットの向こう（雲の向こう）。
//   線の付け根には「係1〜3」（MCPクライアント。サーバー1つにつき1つ）の札を scene.html が重ねる。
//   動き: 係ごとに、自分のサーバーへ「メニューをください」（オレンジの粒）→ メニューが返る（青の粒）を、1本ずつ順に
import * as THREE from 'three';
import { W, H, ACC, BLUE, isoStage, part, wire, packet } from '../../../tools/scene-parts/parts3d.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const seg = (t, a, b) => ease((t - a) / (b - a));
const pulse = (t, at, w = .5) => Math.max(0, 1 - Math.abs(t - at) / w);

const court = (() => {
  const S = isoStage({ center: [-.1, .9, -1.9], halfWidth: 9.4 });
  S.scene.add(new THREE.AmbientLight('#ffffff', 1.0));
  const XH = new THREE.Vector3(-5.6, 0, .6);
  const XS = [new THREE.Vector3(1.6, 0, 3.8), new THREE.Vector3(4.2, 0, .8), new THREE.Vector3(1.2, 0, -5.2)];
  const host = part('device'); host.g.position.copy(XH); S.scene.add(host.g);
  const srv = XS.map(p => { const s = part('server'); s.g.position.copy(p); S.scene.add(s.g); return s; });
  const cloud = part('ext'); cloud.g.position.set(-2.2, 0, -3.6); cloud.g.scale.setScalar(.7); S.scene.add(cloud.g);
  const ws = XS.map(p => wire(S.scene, XH, p, { gap: 1.3 }));
  const dotA = packet(S.scene, ACC), dotB = packet(S.scene, BLUE);

  function draw(t, { L, E, P }) {
    const t0 = L(37) + .6, step = Math.max(2.4, (E(38) - t0) / 3);
    let aOn = false, bOn = false, posA = null, posB = null, lit = [-1, -1];
    ws.forEach(w => w.set(null));
    for (let i = 0; i < 3; i++) {
      const a = t0 + i * step, m = a + step * .45, b = a + step * .9;
      if (t >= a && t < m) { const k = seg(t, a, m); posA = j => ws[i].at(seg(t - j * .07, a, m)).setY(.75); aOn = true; ws[i].set(ACC); }
      else if (t >= m && t < b) { posB = j => ws[i].at(1 - seg(t - j * .07, m, b)).setY(.75); bOn = true; ws[i].set(BLUE); }
      srv[i].flash(pulse(t, m, .4));
    }
    dotA.place(posA || (() => XH.clone()), aOn); dotB.place(posB || (() => XH.clone()), bOn);
    // セリフ39: 手元の2つ → ネットの向こうの1つ、の順に光らせる
    const mid = P(39, .55);
    if (t > L(39) && t < mid) { srv[0].flash(.7); srv[1].flash(.7); } else if (t > mid) srv[2].flash(.7);
    host.flash(pulse(t, t0 - .2, .5));
    S.render();
    const lab = (p, top) => S.toPanel(p.clone().setY(top));
    return { h: lab(XH, host.top), s: XS.map((p, i) => lab(p, srv[i].top)), c: ws.map(w => S.toPanel(w.at(.18).setY(.9))) };
  }
  return { canvas: S.canvas, draw };
})();

window.G3D = { W, H, court, ready: true };
