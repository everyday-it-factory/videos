// 動画b006 AIはなぜ前の話を忘れる？ の3D場面（three.js）。作り方の決まりは docs/3d-scenes.md
//
// middle: 資料の束のどこに答えの手がかりを置くかで、当たりやすさが変わる（第4章、セリフ70〜73）
//   床の上に横長の台（ボード）。台の上に資料の束（白い板）が9枚立つ。オレンジの板＝答えの手がかりの入った資料。
//   セリフ71〜72: オレンジの板が左端から右端へ1枚ずつ動き、その位置の上に「当たりやすさ」の柱が伸びる。
//   柱は端で高く、真ん中で低い（Liu ほか「Lost in the Middle」の傾向）。高さは形のイメージで、論文の数字ではない
//   （scene.html の画面に「柱の形はイメージ」と出す）。左にAIのモデル（部品の辞書の model）
import * as THREE from 'three';
import { W, H, ACC, BLUE, isoStage, part, tone } from '../../../tools/scene-parts/parts3d.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const seg = (t, a, b) => ease((t - a) / (b - a));
const pulse = (t, at, w = .5) => Math.max(0, 1 - Math.abs(t - at) / w);

const N = 9;
const SHAPE = [1, .8, .64, .55, .52, .56, .66, .8, .95];   // 形のイメージ（端で高く、真ん中で低い）

const middle = (() => {
  const S = isoStage({ center: [-.4, 2.2, .3], halfWidth: 9.8 });
  S.scene.add(new THREE.AmbientLight('#ffffff', 1.0));
  const model = part('model'); model.g.position.set(-7.6, 0, 1.4); S.scene.add(model.g);
  const X0 = -4.2, DX = 1.15, Z = 1.2, MAXH = 4.2;
  const base = new THREE.Mesh(new THREE.BoxGeometry(DX * N + .6, .2, 1.4), new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 1 }));
  base.position.set(X0 + DX * (N - 1) / 2, .1, Z); base.receiveShadow = true; S.scene.add(base);
  const docM = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: .9 });
  const edge = g => new THREE.LineSegments(new THREE.EdgesGeometry(g), new THREE.LineBasicMaterial({ color: '#1F2937', transparent: true, opacity: .55 }));
  const docs = [...Array(N)].map((_, i) => {
    const g = new THREE.BoxGeometry(.22, 1.3, 1.0); const m = new THREE.Mesh(g, docM.clone()); m.add(edge(g));
    m.position.set(X0 + i * DX, .85, Z); m.castShadow = true; S.scene.add(m); return m;
  });
  const clueG = new THREE.BoxGeometry(.26, 1.36, 1.04);
  const clue = new THREE.Mesh(clueG, new THREE.MeshStandardMaterial({ color: ACC, roughness: .7 })); clue.add(edge(clueG)); S.scene.add(clue);
  const blueC = tone(BLUE, .62), accC = new THREE.Color(ACC);
  const cols = [...Array(N)].map((_, i) => {
    const g = new THREE.BoxGeometry(.8, 1, .8); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: blueC, roughness: .8 }));
    m.add(edge(g)); m.position.set(X0 + i * DX, 0, Z - 2.1); m.castShadow = true; S.scene.add(m); return m;
  });
  const floorG = new THREE.BoxGeometry(DX * N + .6, .12, 1.3);
  const floor2 = new THREE.Mesh(floorG, new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 1 }));
  floor2.position.set(X0 + DX * (N - 1) / 2, .06, Z - 2.1); floor2.receiveShadow = true; S.scene.add(floor2);

  function draw(t, { L, E, P }) {
    const appear = seg(t, L(70) + .1, L(70) + .6);
    const a = P(71, .35), b = P(72, .9);                 // 手がかりが左端 → 右端へ動く間
    const pos = clamp((t - a) / (b - a)) * (N - 1);       // 今いる位置（小数）
    const slot = Math.round(pos);
    docs.forEach((d, i) => { d.scale.y = appear; d.position.y = .2 + .65 * appear; d.visible = appear > .01 && Math.abs(i - pos) > .45; });
    clue.position.set(X0 + pos * DX, .2 + .68 * appear + .35 * Math.abs(Math.sin(pos * Math.PI)), Z); clue.visible = appear > .5;
    const tags = [], ends = [0, 4, 8];
    cols.forEach((c, i) => {
      const reach = t < a ? 0 : seg(t, a + (i / (N - 1)) * (b - a) - .1, a + (i / (N - 1)) * (b - a) + .5);
      const h = Math.max(.02, SHAPE[i] * MAXH * reach);
      c.scale.y = h; c.position.y = .12 + h / 2; c.visible = reach > .01;
      const done = t > b + .2;
      c.material.color.copy(done && (i === 0 || i === N - 1) ? accC : blueC);
    });
    ends.forEach((i, j) => {
      const h = SHAPE[i] * MAXH * (t < a ? 0 : seg(t, a + (i / (N - 1)) * (b - a) - .1, a + (i / (N - 1)) * (b - a) + .5));
      tags.push({ pos: S.toPanel(new THREE.Vector3(X0 + i * DX, .12 + h + .25, Z - 2.1)), op: seg(t, P(72, .1) + j * .2, P(72, .1) + j * .2 + .4) * (h > .1 ? 1 : 0), hl: j !== 1 && t > P(72, .2) });
    });
    model.flash(pulse(t, L(71) + .3, .6) + pulse(t, L(73) + .3, .6));
    S.render();
    return { tags, clue: { pos: S.toPanel(new THREE.Vector3(X0 + pos * DX, 1.9, Z)), op: appear * (1 - seg(t, b, b + .5)) * (clue.visible ? 1 : 0) } };
  }
  return { canvas: S.canvas, draw };
})();

window.G3D = { W, H, middle, ready: true };
