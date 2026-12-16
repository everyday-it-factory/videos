// 3D場面（three.js ＋ ブルーム）の見本。作り方の決まりは docs/3d-glow-scenes.md。
//
// - 場面ごとに自分の <canvas> とブルームを持ち、window.G3D = { demo, ..., ready: true } として出す
// - scene.html の画面（VIEWS）が canvas をパネル（.panel3d）に入れ、setT から G3D.<場面>.draw(t, ctx) を呼ぶ
//   ctx = { L, E, P }（セリフの開始・終了・途中の時刻）。動きはすべて t から計算する（毎回同じ絵になる）
// - 文字は3Dの中に描かず、scene.html 側のHTMLで重ねる。3Dの点の画面上の位置は toPanel() で求めて返す
// - 見本の demo: 暗い床の上に部品（箱）が3つ並び、光の粒が左から右へ流れて、届いた部品が光る
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const W = 1920, H = 1080, BG = '#070d1c';   // パネルの大きさ＝画面全体（scene.html の .panel3d と同じにする）
const ACC = '#E4572E', BLUE = '#2F6FB0';

// ---------- 小道具 ----------
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const seg = (t, a, b) => ease((t - a) / (b - a));

// 光る材質（ブルームで光がにじむ）と、光らない材質
const glowMat = (color, k = 3) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: k, roughness: .4 });
const dimMat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: .85, metalness: .05, ...extra });

// 舞台: レンダラー・カメラ・ライト・床のグリッド・ブルーム
function stage(camPos, lookAt) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(W, H);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(BG);
  scene.fog = new THREE.Fog(BG, 24, 50);
  const cam = new THREE.PerspectiveCamera(38, W / H, .1, 100);
  cam.position.set(...camPos); cam.lookAt(...lookAt);
  scene.add(new THREE.AmbientLight(0xffffff, .45));
  const sun = new THREE.DirectionalLight(0xbfd4ff, 1.1); sun.position.set(-6, 14, 8); scene.add(sun);
  scene.add(new THREE.GridHelper(60, 60, '#1d3a6b', '#12264a'));
  // ブルームの途中の画像にもMSAA（縁のギザギザを均す処理）をかける。かけないと細い枠線が途切れ途切れになり、
  // 物やカメラが少し動くたびに途切れる場所が変わって、白くチカチカして見える
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 8 }));
  composer.setSize(W, H);
  composer.addPass(new RenderPass(scene, cam));
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(W, H), .85, .55, 1.0));   // 強さ・広がり・光り始める明るさ
  composer.addPass(new OutputPass());
  const toPanel = v => { const p = v.clone().project(cam); return { x: (p.x + 1) / 2 * W, y: (1 - p.y) / 2 * H }; };
  return { renderer, scene, cam, composer, toPanel, canvas: renderer.domElement };
}

// 箱の輪郭線（暗い箱でも形がわかるように）
function edges(mesh, color = '#4f74b3') {
  mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry), new THREE.LineBasicMaterial({ color })));
  return mesh;
}

// =====================================================================
// demo: 部品A → B → C へ、光の粒が流れる（セリフ from の開始から動き出す）
// =====================================================================
const demo = (() => {
  const S = stage([0, 9, 13], [0, .6, 0]);
  const X = [-5, 0, 5];
  const parts = X.map(x => {
    const body = edges(new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.6, 2.2), dimMat('#16264a')));
    body.position.set(x, .8, 0); S.scene.add(body);
    const lamp = glowMat(BLUE, .2);
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.6, .12, 1.6), lamp);
    top.position.set(x, 1.7, 0); S.scene.add(top);
    return { body, lamp, top };
  });
  const wire = new THREE.LineBasicMaterial({ color: '#2b4f8c' });
  // 粒の通り道（部品の上を通す。箱と同じ高さだと粒が箱の中に隠れる）
  S.scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(X[0], 2.4, 0), new THREE.Vector3(X[2], 2.4, 0)]), wire));
  const dot = new THREE.Mesh(new THREE.SphereGeometry(.28, 20, 14), glowMat(ACC, 3.2));
  S.scene.add(dot);

  function draw(t, { L, P }) {
    const s0 = L(3) + .3;              // 動き出す時刻（見本: セリフ3の開始の少しあと）
    const u = clamp((t - s0) / 4);     // 4秒で A → C
    const x = X[0] + (X[2] - X[0]) * ease(u);
    dot.position.set(x, 2.4 + Math.abs(Math.sin(u * Math.PI * 2)) * .5, 0);
    dot.visible = t > s0 - .1;
    parts.forEach((p, i) => {
      const hit = Math.abs(x - X[i]) < .9 ? 1 : 0;                 // 粒が通っている部品が光る
      p.lamp.emissiveIntensity = .2 + 3 * hit + .4 * Math.sin(t * 3 + i) ** 2;
    });
    S.composer.render();
    return { parts: parts.map(p => S.toPanel(p.top.position.clone().add(new THREE.Vector3(0, 1.9, 0)))) };
  }
  return { canvas: S.canvas, draw };
})();

window.G3D = { W, H, demo, ready: true };
