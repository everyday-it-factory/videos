// 動画b007 AIはどうやって意味の近さを測る？ の3D場面（three.js）。作り方の決まりは docs/3d-scenes.md
//
// analogy: 単語の住所を、明るい床の上の空間に置いた点で見せる（第4章、セリフ52〜53）
//   4つの点（男・女・王・女王）。男 → 女 の矢印（青）と、王 → 女王 の矢印（オレンジ）が、ほぼ平行に伸びる。
//   本物の埋め込みは1024などの向きがあるので、これは3つの向きで描いたイメージ。点の位置は説明のために作ったもの
//   （scene.html の画面に注記を出す）。点は部品の辞書の「部品」ではなく、数の並び（住所）そのものなので、球で描く
import * as THREE from 'three';
import { W, H, ACC, BLUE, isoStage, tone } from '../../../tools/scene-parts/parts3d.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const seg = (t, a, b) => ease((t - a) / (b - a));

// 点の位置（例として作ったもの）。y は床からの高さ
const PTS = [[-4.2, 1.2, 2.4], [-1.2, 2.0, 2.6], [-3.4, 3.6, -1.6], [-.4, 4.4, -1.4]];   // 男・女・王・女王

const analogy = (() => {
  const S = isoStage({ center: [-1.8, 2.6, .4], halfWidth: 8.4 });
  S.scene.add(new THREE.AmbientLight('#ffffff', 1.0));
  const cols = [tone(BLUE, .55), tone(BLUE, .55), new THREE.Color(ACC), new THREE.Color(ACC)];
  const balls = PTS.map((p, i) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(.42, 28, 20), new THREE.MeshStandardMaterial({ color: cols[i], roughness: .45 }));
    m.position.set(...p); m.castShadow = true; S.scene.add(m);
    // 床までの細い柱（宙に浮いた点の位置が分かるように）
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, p[1], 8), new THREE.MeshStandardMaterial({ color: '#94A3B8' }));
    pole.position.set(p[0], p[1] / 2, p[2]); S.scene.add(pole);
    const shadow = new THREE.Mesh(new THREE.CircleGeometry(.3, 24), new THREE.MeshBasicMaterial({ color: '#CBD5E1' }));
    shadow.rotation.x = -Math.PI / 2; shadow.position.set(p[0], .01, p[2]); S.scene.add(shadow);
    return { m, pole, shadow };
  });
  function arrow(color) {
    const mat = new THREE.MeshStandardMaterial({ color, roughness: .5 });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, 1, 12), mat);
    const head = new THREE.Mesh(new THREE.ConeGeometry(.24, .55, 16), mat);
    S.scene.add(shaft); S.scene.add(head);
    return (a, b, k) => {
      const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), len = d.length();
      const dir = d.clone().normalize(), from = A.clone().add(dir.clone().multiplyScalar(.45));
      const L = Math.max(.001, (len - .45 - .45 - .5) * k);
      shaft.visible = head.visible = k > .01;
      shaft.scale.y = L; shaft.position.copy(from.clone().add(dir.clone().multiplyScalar(L / 2)));
      shaft.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      head.position.copy(from.clone().add(dir.clone().multiplyScalar(L + .27)));
      head.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    };
  }
  const a1 = arrow(tone(BLUE, .45)), a2 = arrow(ACC);

  function draw(t, { L, E, P }) {
    const tags = [];
    balls.forEach((b, i) => {
      const k = seg(t, L(52) + .1 + i * .15, L(52) + .5 + i * .15);
      b.m.scale.setScalar(Math.max(.001, k)); b.pole.visible = b.shadow.visible = k > .05;
      tags.push({ pos: S.toPanel(new THREE.Vector3(PTS[i][0], PTS[i][1] + .6, PTS[i][2])), op: k, hl: i === 3 && t > P(52, .7) });
    });
    a1(PTS[0], PTS[1], seg(t, P(52, .3), P(52, .5)));
    a2(PTS[2], PTS[3], seg(t, P(52, .55), P(52, .75)));
    S.render();
    return { tags };
  }
  return { canvas: S.canvas, draw };
})();

window.G3D = { W, H, analogy, ready: true };
