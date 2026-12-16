// 動画006の3D場面（three.js ＋ ブルーム）。作り方の決まりは docs/3d-glow-scenes.md。
//
// - trip: 改札機（左）からサーバー（右）へ、光の粒が行って帰ってくる（セリフ42〜45）
// - failover: サーバー3台のうち1台が止まり、別の1台が引き継ぐ。回線は2本（セリフ60〜64）
// 色の意味（台本と同じ）: オレンジ = 運賃の計算、青 = カード、灰色 = 通信
// 文字は3Dの中に描かず、scene.html 側のHTMLで重ねる。3Dの点の画面上の位置は toPanel() で返す
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const W = 1920, H = 1080, BG = '#070d1c';
const ACC = '#E4572E', BLUE = '#2F6FB0', CARD = '#4FA3FF', OK = '#3FD08A';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const seg = (t, a, b) => ease((t - a) / (b - a));

const glowMat = (color, k = 3) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: k, roughness: .4 });
const dimMat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: .85, metalness: .05, ...extra });

function stage(camPos, lookAt) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(W, H);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(BG);
  scene.fog = new THREE.Fog(BG, 24, 50);
  const cam = new THREE.PerspectiveCamera(38, W / H, .5, 100);
  cam.position.set(...camPos); cam.lookAt(...lookAt);
  scene.add(new THREE.AmbientLight(0xffffff, .45));
  const sun = new THREE.DirectionalLight(0xbfd4ff, 1.1); sun.position.set(-6, 14, 8); scene.add(sun);
  const grid = new THREE.GridHelper(60, 60, '#1d3a6b', '#12264a'); grid.position.y = .01; scene.add(grid);
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 8 }));
  composer.setSize(W, H);
  composer.addPass(new RenderPass(scene, cam));
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(W, H), .85, .55, 1.0));
  composer.addPass(new OutputPass());
  const toPanel = v => { const p = v.clone().project(cam); return { x: (p.x + 1) / 2 * W, y: (1 - p.y) / 2 * H }; };
  return { renderer, scene, cam, composer, toPanel, canvas: renderer.domElement };
}

function edges(mesh, color = '#4f74b3') {
  mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry), new THREE.LineBasicMaterial({ color })));
  return mesh;
}
function box(scene, size, pos, mat, edge = '#4f74b3') {
  const m = edges(new THREE.Mesh(new THREE.BoxGeometry(...size), mat), edge);
  m.position.set(...pos); scene.add(m); return m;
}
// 2点を結ぶ山なりの曲線
function arc(a, b, h) {
  const mid = a.clone().add(b).multiplyScalar(.5); mid.y += h;
  return new THREE.QuadraticBezierCurve3(a, mid, b);
}

// サーバー（ラックを3段重ねた箱）。lamps[i] の明るさを変えて「計算中」を表す
function server(scene, x, z) {
  const body = box(scene, [2.2, 3.6, 2.2], [x, 1.8, z], dimMat('#16264a'));
  const lamps = [0, 1, 2].map(i => {
    const m = glowMat(ACC, .15);
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(1.5, .14, .06), m);
    lamp.position.set(x, .8 + i * 1.05, z + 1.13); scene.add(lamp);
    return m;
  });
  return { body, lamps, top: new THREE.Vector3(x, 3.6, z) };
}

// =====================================================================
// trip: 改札機 → サーバー → 改札機（行きと帰り）
// =====================================================================
const trip = (() => {
  const S = stage([0, 6.4, 17], [0, 3.0, 0]);
  const GX = -5.5, SX = 5.5;
  // 改札機（2本の柱。右の柱の上に読み取り部）
  box(S.scene, [.9, 2.2, 3], [GX - 1.1, 1.1, 0], dimMat('#16264a'));
  box(S.scene, [.9, 2.2, 3], [GX + 1.1, 1.1, 0], dimMat('#16264a'));
  const readerMat = glowMat(CARD, .3);
  const reader = new THREE.Mesh(new THREE.BoxGeometry(.8, .08, 1), readerMat);
  reader.position.set(GX + 1.1, 2.25, .6); S.scene.add(reader);
  // 改札機の中の計算ランプ（これまでの方式で光らせる場所。今回は暗いまま）
  const gateCalc = glowMat(ACC, .1);
  const gcl = new THREE.Mesh(new THREE.BoxGeometry(.06, .5, 1.6), gateCalc);
  gcl.position.set(GX + 1.56, 1.2, 0); S.scene.add(gcl);
  // カード
  const card = new THREE.Mesh(new THREE.BoxGeometry(.9, .05, .6), glowMat(CARD, 1.6));
  S.scene.add(card);
  // サーバー
  const srv = server(S.scene, SX, 0);
  // 通り道
  const curve = arc(new THREE.Vector3(GX + 1.1, 2.4, .6), new THREE.Vector3(SX, 3.7, 0), 2.6);
  S.scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(60)), new THREE.LineBasicMaterial({ color: '#2b4f8c' })));
  const pkt = new THREE.Mesh(new THREE.SphereGeometry(.24, 20, 14), glowMat('#cfd8e8', 1.6));
  S.scene.add(pkt);
  const ret = new THREE.Mesh(new THREE.SphereGeometry(.26, 20, 14), glowMat(ACC, 3.2));
  S.scene.add(ret);

  const CYCLE = 4.2;           // 1回の往復の長さ（秒）。行き1.2・計算0.5・帰り1.2・余白
  function draw(t, { L }) {
    const s0 = L(42) + .3;
    const u = t - s0;
    const n = Math.floor(Math.max(u, 0) / CYCLE), c = u - n * CYCLE;   // 何回目の往復か、その中の時刻
    // カード: 上から降りてきて読み取り部に触れ、少し離れる
    const tap = seg(c, 0, .35) * (1 - seg(c, 2.9, 3.4));
    card.position.set(GX + 1.1, 3.4 - 1.08 * tap, .6);
    card.visible = u > -.3;
    readerMat.emissiveIntensity = .3 + 2.4 * (seg(c, .3, .4) * (1 - seg(c, .55, .8)));
    // 行き（灰色の粒）→ サーバーで計算（オレンジに光る）→ 帰り（オレンジの粒）
    const go = clamp((c - .4) / 1.2), back = clamp((c - 2.1) / 1.2);
    pkt.position.copy(curve.getPoint(ease(go))); pkt.visible = u > 0 && go > 0 && go < 1;
    ret.position.copy(curve.getPoint(1 - ease(back))); ret.visible = u > 0 && back > 0 && back < 1;
    const calc = u > 0 ? seg(c, 1.6, 1.7) * (1 - seg(c, 2.0, 2.15)) : 0;
    srv.lamps.forEach((m, i) => { m.emissiveIntensity = .15 + 1.8 * calc * (i === 1 ? 1 : .7); });
    // 結果をカードに書けたら、読み取り部が緑に光る
    const done = u > 0 ? seg(c, 3.3, 3.4) * (1 - seg(c, 3.8, 4.1)) : 0;
    readerMat.color.set(done > .01 ? OK : CARD); readerMat.emissive.set(done > .01 ? OK : CARD);
    if (done > .01) readerMat.emissiveIntensity = .3 + 2.6 * done;
    S.composer.render();
    return {
      gate: S.toPanel(new THREE.Vector3(GX, 3.1, 0)),
      server: S.toPanel(srv.top.clone().add(new THREE.Vector3(0, .5, 0))),
      mid: S.toPanel(curve.getPoint(.5).add(new THREE.Vector3(0, .5, 0))),
      calc,
    };
  }
  return { canvas: S.canvas, draw };
})();

// =====================================================================
// failover: サーバー3台。1台が止まると、別の1台が引き継ぐ
// =====================================================================
const failover = (() => {
  const S = stage([0, 7.5, 18], [.4, 2.8, 0]);
  const GX = -7.5, HX = -2.6;
  // 駅の改札機（箱2つ）
  box(S.scene, [1.6, 1.6, 1.6], [GX, .8, -1.2], dimMat('#16264a'));
  box(S.scene, [1.6, 1.6, 1.6], [GX, .8, 1.2], dimMat('#16264a'));
  // サーバー3台（奥から1, 2, 3）
  const SXS = [1.6, 4.6, 7.6];
  const srvs = SXS.map(x => server(S.scene, x, 0));
  // 回線2本（駅 → 振り分け点）と、振り分け点 → 各サーバー
  const lineA = arc(new THREE.Vector3(GX + .8, 1.4, -.5), new THREE.Vector3(HX, 1.6, -.5), .9);
  const lineB = arc(new THREE.Vector3(GX + .8, 1.4, .5), new THREE.Vector3(HX, 1.6, .5), .9);
  const lineMatA = new THREE.LineBasicMaterial({ color: '#2b4f8c' }), lineMatB = new THREE.LineBasicMaterial({ color: '#2b4f8c' });
  S.scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(lineA.getPoints(40)), lineMatA));
  S.scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(lineB.getPoints(40)), lineMatB));
  const toSrv = SXS.map(x => arc(new THREE.Vector3(HX, 1.6, 0), new THREE.Vector3(x, 3.7, 0), 1.4 + (x - SXS[0]) * .25));
  toSrv.forEach(c => S.scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(c.getPoints(30)), new THREE.LineBasicMaterial({ color: '#1f3b6b' }))));
  const hub = new THREE.Mesh(new THREE.SphereGeometry(.22, 16, 12), dimMat('#2b4f8c')); hub.position.set(HX, 1.6, 0); S.scene.add(hub);
  // 流れる粒（回線ごとに3つずつ）
  const dots = [0, 1, 2, 3, 4, 5].map(() => { const m = new THREE.Mesh(new THREE.SphereGeometry(.15, 14, 10), glowMat('#cfd8e8', 1.5)); S.scene.add(m); return m; });
  // 止まったサーバーの印（赤い板）
  const downMat = new THREE.MeshStandardMaterial({ color: '#2a0c0c', emissive: '#ff3b2f', emissiveIntensity: 0, roughness: .6, transparent: true, opacity: .55 });
  const downPlate = new THREE.Mesh(new THREE.BoxGeometry(2.3, 3.7, .05), downMat);
  downPlate.position.set(SXS[0], 1.8, 1.14); S.scene.add(downPlate);

  function draw(t, { L, P }) {
    const s0 = L(60), fail = L(61) + .3, dual = L(62) + .2;
    const failK = seg(t, fail, fail + .5);
    const active = t < fail + .9 ? 0 : 1;                       // 粒が向かうサーバー（止まると 0 → 1 へ）
    const dualK = seg(t, dual, dual + .6);
    // 粒: 回線A（いつも）と回線B（二重にした後）を流れ、振り分け点から動いているサーバーへ
    dots.forEach((m, i) => {
      const onB = i >= 3;
      const ph = ((t - s0) / 2.4 + (i % 3) / 3) % 1;
      const vis = t > s0 + .1 && (!onB || dualK > .5);
      m.visible = vis;
      if (!vis) return;
      if (ph < .55) m.position.copy((onB ? lineB : lineA).getPoint(ph / .55));
      else m.position.copy(toSrv[active].getPoint((ph - .55) / .45));
    });
    lineMatB.color.set(dualK > .5 ? '#4f86d9' : '#2b4f8c');
    lineMatA.color.set(dualK > .5 ? '#4f86d9' : '#2b4f8c');
    // ランプ: 動いているサーバーだけオレンジに光る。止まったサーバーは赤い印
    srvs.forEach((s, i) => {
      let k = 0;
      if (i === 0) k = 1 - failK;
      if (i === 1) k = seg(t, fail + .9, fail + 1.4);
      s.lamps.forEach((m, j) => { m.emissiveIntensity = .12 + 2.6 * k * (.75 + .25 * Math.sin(t * 6 + j)); });
    });
    downMat.emissiveIntensity = .45 * failK * (.8 + .2 * Math.sin(t * 5));
    downPlate.visible = failK > .01;
    S.composer.render();
    return {
      srv: srvs.map(s => S.toPanel(s.top.clone().add(new THREE.Vector3(0, .5, 0)))),
      station: S.toPanel(new THREE.Vector3(GX, 2.2, 0)),
      lines: S.toPanel(lineA.getPoint(.5).add(new THREE.Vector3(0, .9, 0))),
    };
  }
  return { canvas: S.canvas, draw };
})();

window.G3D = { W, H, trip, failover, ready: true };
