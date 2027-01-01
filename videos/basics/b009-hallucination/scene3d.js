// 動画b009 AIはなぜ、それらしい間違いを言う？ の3D場面（three.js）。作り方の決まりは docs/3d-scenes.md
//
// towers: 同じ問題集で2つのモデルを比べた結果を、積み上げた柱で見せる（第3章、セリフ34〜42）
//   左の柱＝分からないと言うモデル（gpt-5-thinking-mini）、右の柱＝ほぼ必ず答えるモデル（OpenAI o4-mini）。
//   下から 正解（青）→ 間違い（オレンジ）→ 分かりません（灰色）の順に積む。高さは割合に比例（100%＝6）。
//   セリフ35: 灰色（分かりません）が伸びる。37: 青（正解）が伸びる。39: オレンジ（間違い）が伸びる。41: 右の柱の正解に「1位」の光
//   数字は OpenAI「Why language models hallucinate」（2025年9月）の表（SimpleQA）。名札は scene.html が出す
import * as THREE from 'three';
import { W, H, ACC, BLUE, isoStage, tone } from '../../../tools/scene-parts/parts3d.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const seg = (t, a, b) => ease((t - a) / (b - a));

// [正解, 間違い, 分かりません]（%）
const DATA = { a: [22, 26, 52], b: [24, 75, 1] };
const NAME = ["正解", "間違い", "分かりません"];
const K = 4.2 / 100;   // 1% の高さ（100% で 4.2。名札が上の見出しにかからない高さ）

const towers = (() => {
  const S = isoStage({ center: [1.0, 3.6, 1.0], halfWidth: 9.6 });
  S.scene.add(new THREE.AmbientLight('#ffffff', 1.0));
  const cols = [tone(BLUE, .55), new THREE.Color(ACC), new THREE.Color('#CBD5E1')];
  const X = { a: -3.2, b: 3.2 };
  const base = {};
  const blocks = {};
  for (const m of ["a", "b"]) {
    const pl = new THREE.Mesh(new THREE.BoxGeometry(3.0, .16, 3.0), new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: .9 }));
    pl.position.set(X[m], .08, 0); pl.receiveShadow = true; S.scene.add(pl); base[m] = pl;
    blocks[m] = DATA[m].map((p, i) => {
      const b = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1, 2.2), new THREE.MeshStandardMaterial({ color: cols[i], roughness: .6 }));
      b.add(new THREE.LineSegments(new THREE.EdgesGeometry(b.geometry), new THREE.LineBasicMaterial({ color: '#1F2937', transparent: true, opacity: .55 })));
      b.castShadow = true; S.scene.add(b); return b;
    });
  }

  function draw(t, { L, E, P }) {
    const grow = [seg(t, L(37) + .1, P(37, .6)), seg(t, L(39) + .1, P(39, .6)), seg(t, L(35) + .1, P(35, .6))];   // 正解・間違い・分かりません
    const show = seg(t, L(34) + .1, L(34) + .6);
    const tags = [];
    for (const m of ["a", "b"]) {
      base[m].scale.setScalar(Math.max(.001, show));
      let y = .16;
      DATA[m].forEach((p, i) => {
        const h = Math.max(.001, p * K * grow[i]);
        const b = blocks[m][i];
        b.visible = grow[i] > .005; b.scale.y = h; b.position.set(X[m], y + h / 2, 0);
        tags.push({ k: m + i, text: `${NAME[i]} ${p}%`, pos: S.toPanel(new THREE.Vector3(X[m] + (m === "a" ? -1.2 : 1.2), y + h / 2 + .25 + (m === "b" && i === 2 ? .6 : 0), 1.1)), op: seg(grow[i], .6, 1), hl: (m === "b" && i === 0 && t > P(41, .45)) || (m === "b" && i === 1 && t > L(40) && t < L(41)) });
        y += h;
      });
      tags.push({ k: "n" + m, pos: S.toPanel(new THREE.Vector3(X[m], -1.1, 2.0)), op: show });   // 柱の手前の下（柱が伸びても見出しにかからない）
    }
    S.render();
    return { tags };
  }
  return { canvas: S.canvas, draw };
})();

window.G3D = { W, H, towers, ready: true };
