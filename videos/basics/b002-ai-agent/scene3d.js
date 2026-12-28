// 動画b002 AIエージェントのつくりかた の3D場面（three.js）。作り方の決まりは docs/3d-scenes.md
//
// loop: 会話の履歴の束が、プログラムとAIのモデルの間を往復するたびに厚くなる（第3章、セリフ57〜59）
//   電話のたとえが外れるところ: モデルは前の頼みを覚えていないので、プログラムは毎回、
//   最初の質問から頼みごと・道具の結果まで全部を束にして送り直す。
//   束の紙の色: 質問 = 淡いオレンジ、AIの頼みごと = 淡い赤紫（モデルの色）、道具の結果 = 淡い緑（道具の色）
//   1往復: 束がモデルへ（オレンジの線）→ モデルが光る → 頼みごとの紙が1枚増えて戻る（青の線）→ 道具が光る → 結果の紙が1枚増える
import * as THREE from 'three';
import { W, H, ACC, BLUE, isoStage, part, wire } from '../../../tools/scene-parts/parts3d.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const seg = (t, a, b) => ease((t - a) / (b - a));
const pulse = (t, at, w = .5) => Math.max(0, 1 - Math.abs(t - at) / w);

const loop = (() => {
  const S = isoStage({ center: [0, .9, .6], halfWidth: 8.6 });
  S.scene.add(new THREE.AmbientLight('#ffffff', 1.2));
  const X = { p: new THREE.Vector3(-4.4, 0, 0), m: new THREE.Vector3(4.4, 0, 0), tl: new THREE.Vector3(-6.2, 0, 2.6) };
  const P = { p: part('server'), m: part('model'), tl: part('tool') };
  for (const k in P) { P[k].g.position.copy(X[k]); S.scene.add(P[k].g); }
  const w = wire(S.scene, X.p, X.m, { gap: 1.4 });
  wire(S.scene, X.p, X.tl, { gap: 1.2, arrow: false });

  // 紙の束（最大9枚）。紙は薄い板。色で中身の種類を見せる
  const COL = { q: '#FDECE7', r: '#FBE7F6', o: '#EEF2E1' };
  const ORDER = ['q', 'r', 'o', 'r', 'o', 'r', 'o', 'r', 'o'];
  const stack = new THREE.Group(); S.scene.add(stack);
  const sheets = ORDER.map((c, i) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(1.3, .1, .95), new THREE.MeshStandardMaterial({ color: COL[c], roughness: .9 }));
    m.add(new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry), new THREE.LineBasicMaterial({ color: '#1F2937', transparent: true, opacity: .6 })));
    m.position.y = .05 + i * .13; m.castShadow = true; stack.add(m); return m;
  });

  // 1往復の時刻表（a = 送り始め）
  const GO = 1.3, THINK = .5, BACK = 1.3, RUN = .6;
  function lap(a) { return { a, mIn: a + GO, mOut: a + GO + THINK, pIn: a + GO + THINK + BACK, done: a + GO + THINK + BACK + RUN }; }
  const posAt = k => w.at(k).setY(.35);

  function draw(t, { L, E }) {
    const t0 = L(57) + .4, step = Math.max(3.6, (E(59) - t0) / 3);
    const laps = [0, 1, 2].map(i => lap(t0 + i * step));
    let n = 1, pos = X.p.clone().add(new THREE.Vector3(1.2, 0, .9)), goingWire = null, mFlash = 0, tFlash = 0, pFlash = 0;
    for (let i = 0; i < laps.length; i++) {
      const s = laps[i];
      if (t < s.a) break;
      n = 1 + 2 * i;
      if (t < s.mIn) { pos = posAt(seg(t, s.a, s.mIn)); goingWire = ACC; }
      else if (t < s.mOut) { pos = posAt(1); mFlash = pulse(t, s.mIn + .25, .4); n = 2 + 2 * i; }
      else if (t < s.pIn) { pos = posAt(1 - seg(t, s.mOut, s.pIn)); goingWire = BLUE; n = 2 + 2 * i; }
      else { pos = X.p.clone().add(new THREE.Vector3(1.2, 0, .9)); n = 2 + 2 * i + (t > s.pIn + RUN * .5 ? 1 : 0); tFlash = pulse(t, s.pIn + .3, .4); pFlash = pulse(t, s.pIn + .1, .4); }
    }
    stack.position.copy(pos).setY(0);
    sheets.forEach((m, i) => { m.visible = i < n; });
    w.set(goingWire);
    P.m.flash(mFlash); P.tl.flash(tFlash); P.p.flash(pFlash);
    S.render();
    const lab = k => S.toPanel(X[k].clone().setY(P[k].top));
    return { p: lab('p'), m: lab('m'), tl: S.toPanel(X.tl.clone().setZ(X.tl.z + 1.1)), stack: S.toPanel(pos.clone().setY(.2 + n * .13 + .5)), n };
  }
  return { canvas: S.canvas, draw };
})();

window.G3D = { W, H, loop, ready: true };
