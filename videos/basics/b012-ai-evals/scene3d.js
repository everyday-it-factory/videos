// 動画b012 答えが毎回変わるAI、どうやってテストする？ の3D場面（three.js）。作り方の決まりは docs/3d-scenes.md
//
// trials: お題のカード10枚が横に並び、それぞれの手前に3回分の皿（1回目・2回目・3回目）。第4章、セリフ58〜62
//   セリフ58: カードと白い皿が出る。59: 左から順に、皿が採点されて色が付く（合格＝青、不合格＝オレンジ）。
//   4番目のお題（1回目は合格、2回目は不合格）を、59 の途中から光らせる。
//   61〜62: 合格した皿を数える（数は scene.html が出す）。
//   合否の並びは説明のために作った例（scene.html の注記に出す）。名札・数字は scene.html が出す
import * as THREE from 'three';
import { W, H, ACC, BLUE, isoStage, tone } from '../../../tools/scene-parts/parts3d.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const seg = (t, a, b) => ease((t - a) / (b - a));

// 1 = 合格、0 = 不合格（お題ごとに [1回目, 2回目, 3回目]）。合格は 23 / 30
export const PATTERN = [[1,1,1],[1,0,1],[1,1,1],[1,0,1],[1,1,1],[1,1,0],[0,0,0],[1,1,1],[0,1,1],[1,1,1]];
const N = PATTERN.length, GAP = 2.0;
const X = i => (i - (N - 1) / 2) * GAP;
const Z = j => 1.6 + j * 1.55;

const trials = (() => {
  const S = isoStage({ center: [0, .2, 3.0], halfWidth: 11.5 });
  S.scene.add(new THREE.AmbientLight('#ffffff', .8));
  const white = '#FFFFFF', gray = '#E5E7EB';
  const edge = m => { m.add(new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry), new THREE.LineBasicMaterial({ color: '#1F2937', transparent: true, opacity: .55 }))); return m; };
  const cards = [], plates = [];
  for (let i = 0; i < N; i++) {
    const c = edge(new THREE.Mesh(new THREE.BoxGeometry(1.5, .9, .12), new THREE.MeshStandardMaterial({ color: white, roughness: .8 })));
    c.position.set(X(i), .6, 0); c.castShadow = true; S.scene.add(c); cards.push(c);
    plates.push([0, 1, 2].map(j => {
      const p = edge(new THREE.Mesh(new THREE.CylinderGeometry(.62, .5, .16, 40), new THREE.MeshStandardMaterial({ color: gray, roughness: .6 })));
      p.position.set(X(i), .08, Z(j)); p.castShadow = true; p.receiveShadow = true; S.scene.add(p); return p;
    }));
  }
  const cPass = tone(BLUE, .55), cFail = new THREE.Color(ACC), cNone = new THREE.Color(gray);

  // 皿 (i, j) が採点される時刻。セリフ59の頭〜セリフ60の終わりで、左から順に
  const gradeAt = (i, j, L, E) => L(59) + .3 + (E(60) - L(59) - 1.2) * (i * 3 + j) / (N * 3 - 1);

  function draw(t, { L, E, P }) {
    const appear = seg(t, L(58) + .05, L(58) + .6);
    const hi = t > P(59, .35) && t < L(61);   // 4番目のお題（1回目は合格、2回目は不合格）
    for (let i = 0; i < N; i++) {
      const a = clamp(appear * 1.6 - i * .06);
      cards[i].scale.setScalar(Math.max(.001, a));
      cards[i].material.color.set(hi && i === 3 ? '#FDECE7' : white);
      for (let j = 0; j < 3; j++) {
        const p = plates[i][j];
        p.scale.setScalar(Math.max(.001, a));
        const g = seg(t, gradeAt(i, j, L, E), gradeAt(i, j, L, E) + .35);
        const to = PATTERN[i][j] ? cPass : cFail;
        p.material.color.copy(cNone).lerp(to, g);
        p.position.y = .08 + .35 * Math.sin(Math.PI * g);   // 採点のときに少し跳ねる
      }
    }
    S.render();
    const graded = [];
    for (let i = 0; i < N; i++) for (let j = 0; j < 3; j++) graded.push(t > gradeAt(i, j, L, E) + .2);
    return {
      appear,
      card: i => S.toPanel(new THREE.Vector3(X(i), 1.15, 0)),
      row: j => S.toPanel(new THREE.Vector3(X(0) - 1.0, .1, Z(j))),
      hi,
      passed: PATTERN.flat().filter((x, k) => x && graded[k]).length,
      done: graded.filter(Boolean).length,
    };
  }
  return { canvas: S.canvas, draw };
})();

window.G3D = { W, H, trials, ready: true };
