// 動画b005 AIはどうやって次の言葉を選ぶ？ の3D場面（three.js）。作り方の決まりは docs/3d-scenes.md
//
// bars: 次のトークンの確率を、床の上に並ぶ柱の高さで見せる（第3章、セリフ55〜56）
//   左にAIのモデル（部品の辞書の model）。右に5本の柱（候補のかけら）。
//   セリフ55: 「今日はいい」のあとの確率（天気が一番高い）で柱が伸びる → 一番高い「天気」が光って選ばれる
//   セリフ56: 文に「天気」が足されると、柱の高さがいっせいに変わる（「です」「ね」が高くなる）
//   柱は部品の辞書の「部品」（サーバーなど）ではなく、確率という数そのものなので、四角い柱で描く（b003 のビットのブロックと同じ考え方）
//   確率の数字は説明のために作った例（scene.html の画面に「例として作った数」と出す）
import * as THREE from 'three';
import { W, H, ACC, BLUE, isoStage, part, tone } from '../../../tools/scene-parts/parts3d.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const seg = (t, a, b) => ease((t - a) / (b - a));
const pulse = (t, at, w = .5) => Math.max(0, 1 - Math.abs(t - at) / w);

const D1 = [["天気", .62], ["日", .15], ["感じ", .08], ["天候", .05], ["ラーメン", .0001]];
const D2 = [["です", .45], ["ね", .30], ["だ", .12], ["でした", .08], ["ラーメン", .0001]];

const bars = (() => {
  const S = isoStage({ center: [-.6, 2.6, .2], halfWidth: 9.6 });
  S.scene.add(new THREE.AmbientLight('#ffffff', 1.0));
  const model = part('model'); model.g.position.set(-7.2, 0, 1.2); S.scene.add(model.g);
  const MAXH = 5.2, X0 = -3.2, DX = 2.1, Z = 0;
  const cols = D1.map((_, i) => {
    const m = new THREE.MeshStandardMaterial({ color: tone(BLUE, .62), roughness: .8 });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1, 1.2), m);
    mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry), new THREE.LineBasicMaterial({ color: '#1F2937', transparent: true, opacity: .55 })));
    mesh.castShadow = true; mesh.position.set(X0 + i * DX, .5, Z); S.scene.add(mesh);
    return { mesh, m };
  });
  // 台（柱が立つ板）
  const base = new THREE.Mesh(new THREE.BoxGeometry(DX * 5 + .6, .2, 2.2), new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 1 }));
  base.position.set(X0 + DX * 2, .1, Z); base.receiveShadow = true; S.scene.add(base);
  const accC = new THREE.Color(ACC), blueC = tone(BLUE, .62);

  function draw(t, { L, E, P }) {
    const grow = seg(t, L(55) + .2, P(55, .5));        // D1 の柱が伸びる
    const hiAt = P(55, .6), pick = P(55, .85);          // 「天気」が光る → 選ばれる
    const morph = seg(t, L(56) + .1, P(56, .45));       // D2 へ入れ替わる
    const tags = [];
    cols.forEach((c, i) => {
      const p1 = D1[i][1], p2 = D2[i][1];
      const p = (1 - morph) * p1 * grow + morph * p2;
      const h = Math.max(.12, p * MAXH);
      c.mesh.scale.y = h; c.mesh.position.y = .2 + h / 2;
      const lit = i === 0 && t > hiAt && morph < .5;
      c.m.color.copy(lit ? accC : blueC);
      const top = new THREE.Vector3(c.mesh.position.x, .2 + h + .15, Z);
      const label = morph < .5 ? D1[i][0] : D2[i][0];
      const val = morph < .5 ? p1 : p2;
      const op = morph > .35 && morph < .65 ? 0 : seg(t, L(55) + .3 + i * .12, L(55) + .7 + i * .12);
      tags.push({ pos: S.toPanel(top), label: `${label} ${val < .01 ? "0.0001" : val.toFixed(2)}`, op, hl: lit });
    });
    model.flash(pulse(t, L(55) + .3, .5) + pulse(t, L(56) + .3, .6));
    S.render();
    return { pick, tags };
  }
  return { canvas: S.canvas, draw };
})();

window.G3D = { W, H, bars, ready: true };
