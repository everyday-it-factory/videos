// 動画004の3D場面（three.js ＋ ブルーム）。作り方の決まりは docs/3d-glow-scenes.md。パネルは画面全体（1920x1080）
//
// - 2つの場面を、それぞれ自分の <canvas> に描く
//     route: 受付 → ロードバランサー → GPUサーバー。毎回「履歴の束」を持ったリクエストが、空いているサーバーへ届く（第3章）
//     cache: 読んだ途中のメモ（KVキャッシュ）が残っているサーバーAへ回す。混むと、メモのないBへあふれる（第4章）
// - scene.html の画面（VIEWS）が canvas をパネルに入れ、setT から G3D.<場面>.draw(t, ctx) を呼ぶ
//   ctx = { L, E, P }（セリフの開始・終了・途中の時刻）。動きはすべて t から計算する（毎回同じ絵になる）
// - 色の意味: オレンジ = 人間の発言／メモ（KVキャッシュ）、青 = AIの返答、白っぽい青 = ほかの利用者のリクエスト
// - 文字は3Dの中に描かず、scene.html 側のHTMLで重ねる。3Dの点の画面上の位置は toPanel() で求めて返す
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const W = 1920, H = 1080, BG = '#070d1c';   // パネルの大きさ＝画面全体（scene.html の .panel3d と同じ）
const ACC = '#E4572E', BLUE = '#2F6FB0';

// ---------- 小道具 ----------
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const seg = (t, a, b) => ease((t - a) / (b - a));
const lerp = (a, b, k) => a + (b - a) * k;
function rng(seed) { return () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; }; }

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
  const cam = new THREE.PerspectiveCamera(38, W / H, .1, 100);
  cam.position.set(...camPos); cam.lookAt(...lookAt);
  scene.add(new THREE.AmbientLight(0xffffff, .45));
  const sun = new THREE.DirectionalLight(0xbfd4ff, 1.1); sun.position.set(-6, 14, 8); scene.add(sun);
  // 床の格子は少し下げる（箱の底の輪郭線と同じ高さに重なると、ちらつくため）
  const grid = new THREE.GridHelper(60, 60, '#1d3a6b', '#12264a'); grid.position.y = -.02; scene.add(grid);
  // ブルームの途中の画像にもMSAA（ないと細い枠線が途切れてちらつく。docs/3d-glow-scenes.md）
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 8 }));
  composer.setSize(W, H);
  composer.addPass(new RenderPass(scene, cam));
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(W, H), .85, .55, 1.0));
  composer.addPass(new OutputPass());
  const toPanel = v => { const p = v.clone().project(cam); return { x: (p.x + 1) / 2 * W, y: (1 - p.y) / 2 * H }; };
  return { renderer, scene, cam, composer, toPanel, canvas: renderer.domElement };
}

function edges(mesh, color = '#4f74b3') {
  mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, 20), new THREE.LineBasicMaterial({ color })));
  return mesh;
}

// ---------- 共通の舞台: 受付・ロードバランサー・サーバー ----------
// 位置（x が左から右へ流れる）
const RECEPT = new THREE.Vector3(-7.2, 0, 0);
const LB = new THREE.Vector3(-2.2, 1.1, 0);
const SERVER_Z = [-3.6, -1.2, 1.2, 3.6];
const SERVER_X = 4.6;

function buildRoom(S) {
  // 受付（アプリのサーバー）と、会話の台帳（円柱のデータベース）
  const desk = edges(new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.4, 2.2), dimMat('#16264a')));
  desk.position.set(RECEPT.x, .7, RECEPT.z); S.scene.add(desk);
  const db = edges(new THREE.Mesh(new THREE.CylinderGeometry(.75, .75, 1.3, 32), dimMat('#1b2f57')), '#5f86c9');
  db.position.set(RECEPT.x, .65, RECEPT.z + 2.4); S.scene.add(db);
  // ロードバランサー（交換機）: ゆっくり回る八面体
  const lb = new THREE.Mesh(new THREE.OctahedronGeometry(.75), glowMat(BLUE, 1.25));
  lb.position.copy(LB); S.scene.add(lb);
  const lbRing = new THREE.Mesh(new THREE.TorusGeometry(1.15, .04, 8, 64), glowMat('#7fb0ff', 1.3));
  lbRing.rotation.x = Math.PI / 2; lbRing.position.copy(LB); S.scene.add(lbRing);
  // GPUサーバー: 縦長の箱と、前面のランプ（LED）
  const servers = SERVER_Z.map((z, i) => {
    const g = new THREE.Group(); g.position.set(SERVER_X, 0, z);
    const body = edges(new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.6, 1.6), dimMat('#14223f')));
    body.position.y = 1.3; g.add(body);
    const leds = [];
    for (let k = 0; k < 5; k++) {
      const m = new THREE.MeshStandardMaterial({ color: '#7fb0ff', emissive: '#7fb0ff', emissiveIntensity: .2 });
      const led = new THREE.Mesh(new THREE.BoxGeometry(.08, .12, 1.2), m);
      led.position.set(-.78, .45 + k * .45, 0); g.add(led); leds.push(m);
    }
    S.scene.add(g);
    return { g, leds, top: new THREE.Vector3(SERVER_X, 2.6, z), port: new THREE.Vector3(SERVER_X - .85, 1.1, z) };
  });
  // 配線（うっすら光る線）
  const wireMat = new THREE.LineBasicMaterial({ color: '#2b4f8c' });
  const line = (a, b) => S.scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([a, b]), wireMat));
  line(new THREE.Vector3(RECEPT.x + 1.1, 1.1, 0), LB);
  servers.forEach(s => line(LB, s.port));
  return { lb, lbRing, servers, desk, db };
}

// 履歴の束: 薄い板を積み重ねたもの。n枚まで表示（オレンジ=人間、青=AI）
function stack(S, max = 9) {
  const g = new THREE.Group(), plates = [];
  for (let k = 0; k < max; k++) {
    const m = glowMat(k % 2 === 0 ? ACC : BLUE, 2.4);
    const p = new THREE.Mesh(new THREE.BoxGeometry(.9, .09, .62), m);
    p.position.y = k * .14; g.add(p); plates.push(p);
  }
  g.setCount = n => plates.forEach((p, k) => p.visible = k < n);
  g.plates = plates;
  S.scene.add(g);
  return g;
}

// 受付 → LB → サーバー の道のり。u = 0〜1
function pathTo(server, u) {
  const a = new THREE.Vector3(RECEPT.x + 1.2, 1.25, 0), b = LB.clone().add(new THREE.Vector3(0, .1, 0)), c = server.port.clone().add(new THREE.Vector3(-.2, .1, 0));
  return u < .45 ? a.lerp(b, u / .45) : b.lerp(c, (u - .45) / .55);
}

// ほかの利用者のリクエスト（小さな光の粒）が、絶えずサーバーへ流れる
function ambient(S, servers, n = 26, seed = 11) {
  const r = rng(seed), dots = [];
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(.09, 10, 8), glowMat('#a9c8ff', 1.6));
    S.scene.add(m);
    dots.push({ m, s: servers[Math.floor(r() * servers.length)], ph: r(), sp: .35 + r() * .25, zoff: (r() - .5) * 1.2 });
  }
  return (t, k, alive = () => true) => dots.forEach(d => {
    const u = (t * d.sp + d.ph) % 1;
    const s = alive(d.s) ? d.s : servers[1];
    const p = pathTo(s, u); p.z += d.zoff * (1 - Math.abs(u - .45) * 2) * .5;
    d.m.position.copy(p); d.m.visible = k > .01; d.m.material.emissiveIntensity = 1.6 * k;
  });
}

// =====================================================================
// ① route: 1通目・2通目・3通目が、それぞれ別のサーバーへ。どれも履歴を全部持っている
// =====================================================================
const route = (() => {
  const S = stage([-.2, 13, 12.5], [.2, .3, -1.9]);
  const R = buildRoom(S);
  const amb = ambient(S, R.servers);
  const pk = stack(S), reply = stack(S, 1);
  reply.plates[0].material = glowMat(BLUE, 2.6);
  pk.scale.setScalar(1.5); reply.scale.setScalar(1.5);
  const ledger = stack(S, 9);                                     // 受付にたまっていく会話の記録
  ledger.position.set(RECEPT.x, 1.45, RECEPT.z);
  // 新しく足すサーバー（最後に床から上がってくる）
  const extra = edges(new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.6, 1.6), dimMat('#14223f')));
  const extraLed = new THREE.MeshStandardMaterial({ color: '#7fb0ff', emissive: '#7fb0ff', emissiveIntensity: 1.6 });
  for (let k = 0; k < 5; k++) { const l = new THREE.Mesh(new THREE.BoxGeometry(.08, .12, 1.2), extraLed); l.position.set(-.78, -.85 + k * .45, 0); extra.add(l); }
  S.scene.add(extra);
  const xMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(ACC).multiplyScalar(2.5), transparent: true });
  const xMark = new THREE.Group();
  [1, -1].forEach(s => { const b = new THREE.Mesh(new THREE.BoxGeometry(1.5, .14, .14), xMat); b.rotation.z = s * Math.PI / 4; xMark.add(b); });
  xMark.position.set(SERVER_X - .9, 1.4, SERVER_Z[3]); xMark.lookAt(S.cam.position); S.scene.add(xMark);

  const ORDER = [0, 2, 1, 1];                                     // 1通目→A, 2通目→C, 3通目→B, 故障後の4通目→B
  const GO = 1.25, BACK = .85, WORK = .45;

  function rounds(ctx) {
    const r1 = ctx.L(50) + .1, r2 = r1 + 2.4, r3 = r2 + 2.4;   // セリフ50「1通目はA、2通目はC、3通目はB」に合わせる
    return [r1, r2, r3, Math.max(r3 + 2.7, ctx.P(52, .3))];
  }

  function draw(t, ctx) {
    const { L, P } = ctx;
    const appear = seg(t, L(47) - .2, L(47) + .6);
    const rs = rounds(ctx), fail = P(52, .12), add = P(52, .62);
    amb(t, appear * .9, s => !(s === R.servers[3] && t > fail));
    R.lb.rotation.y = t * .6; R.lbRing.material.emissiveIntensity = 1.3;
    // サーバーのランプ: ふだんはちらちら（ほかの人の処理）、自分のリクエストを受けると明るく光る
    const r = rng(5);
    R.servers.forEach((s, i) => s.leds.forEach((m, k) => {
      const flick = .35 + .35 * Math.max(0, Math.sin(t * (2 + r() * 3) + r() * 6));
      let hit = 0;
      rs.forEach((st, j) => { const at = st + GO; if (ORDER[j] === i && t > at && t < at + WORK + .4) hit = Math.max(hit, 1 - (t - at) / (WORK + .4)); });
      const dead = i === 3 && t > fail;
      m.color.set(dead ? '#ff6b4a' : '#7fb0ff'); m.emissive.set(dead ? '#ff6b4a' : '#7fb0ff');
      m.emissiveIntensity = dead ? (t < fail + .6 ? 2.5 * (1 - (t - fail) / .6) : .05) : flick + 3.2 * hit;
    }));
    xMat.opacity = seg(t, fail + .2, fail + .6); xMark.visible = t > fail + .2;
    // 自分のリクエスト: j通目は 2j+1 枚の束（それまでの全部＋新しい質問）
    let pkVis = false, rpVis = false, led = 0;
    rs.forEach((st, j) => {
      const n = 2 * j + 1, s = R.servers[ORDER[j]];
      if (t >= st - .3) led = n;                                  // 送る直前に、台帳に新しい質問が足される
      if (t >= st && t < st + GO) { pkVis = true; pk.setCount(n); pk.position.copy(pathTo(s, ease((t - st) / GO))); pk.position.y -= n * .07; }
      const bs = st + GO + WORK;
      if (t >= bs && t < bs + BACK) { rpVis = true; const p = pathTo(s, 1 - ease((t - bs) / BACK)); reply.position.copy(p); }
      if (t >= bs + BACK) led = n + 1;                            // 返事が台帳に足される
    });
    pk.visible = pkVis; reply.visible = rpVis;
    ledger.setCount(Math.min(9, led)); ledger.visible = appear > .5;
    // サーバーを足す
    const ka = seg(t, add, add + 1.2);
    extra.position.set(SERVER_X + 2.6, -1.3 + 2.6 * ka, 0); extra.visible = ka > 0;
    S.composer.render();
    const lab = v => S.toPanel(v);
    return {
      recept: lab(new THREE.Vector3(RECEPT.x, 0, RECEPT.z + 1.3)), lb: lab(LB.clone().add(new THREE.Vector3(0, 1.3, 0))),
      servers: R.servers.map(s => lab(s.top.clone().add(new THREE.Vector3(0, .45, 0)))),
      extra: lab(new THREE.Vector3(SERVER_X + 2.6, 2.9, 0)), rounds: rs, fail, add,
    };
  }
  return { canvas: S.canvas, draw };
})();

// =====================================================================
// ② cache: 読んだ途中のメモ（KVキャッシュ）が残るサーバーAへ回す。同じ書き出しが混むと、Bへあふれる
// =====================================================================
const cache = (() => {
  const S = stage([-.2, 13, 12.5], [.2, .3, -1.9]);
  const R = buildRoom(S);
  const amb = ambient(S, R.servers, 18, 23);
  // サーバーAの上に浮かぶメモ（オレンジに光る薄い板の束）
  const memo = new THREE.Group(), memoMat = glowMat(ACC, 2.2);
  for (let k = 0; k < 4; k++) { const p = new THREE.Mesh(new THREE.BoxGeometry(1.1, .08, .8), memoMat); p.position.y = k * .13; memo.add(p); }
  memo.position.copy(R.servers[0].top).add(new THREE.Vector3(0, .55, 0)); S.scene.add(memo);
  // Bで「最初から読み直す」ときの白い光（ゆっくり満ちる）
  const reread = new THREE.Mesh(new THREE.BoxGeometry(1.1, .08, .8), new THREE.MeshBasicMaterial({ color: new THREE.Color('#dfe8ff').multiplyScalar(1.25), transparent: true }));
  S.scene.add(reread);
  const pk = stack(S, 5);
  // 混んだときの、同じ書き出しのリクエスト（小さな束）
  const N = 14, burst = Array.from({ length: N }, () => { const g = stack(S, 3); g.scale.setScalar(.7); return g; });

  function draw(t, ctx) {
    const { L, P } = ctx;
    const appear = seg(t, L(69) - .2, L(69) + .6);
    amb(t, appear * .6);
    R.lb.rotation.y = t * .6;
    // 2通目: 先頭（前のやりとり）はメモと同じ。Aへ回り、メモが光って一気に読み終わる
    const st = P(70, .25), at = st + 1.3;
    pk.visible = t > st && t < at; pk.setCount(3);
    if (pk.visible) { pk.position.copy(pathTo(R.servers[0], ease((t - st) / 1.3))); pk.position.y -= .2; }
    const prefixGlow = .5 + .5 * Math.sin(t * 6);
    pk.plates.forEach((p, k) => p.material.emissiveIntensity = k < 2 ? 2.4 + 1.6 * prefixGlow * seg(t, L(69) + .5, L(69) + 1) : 2.4);
    // 混雑: 同じ書き出しが続々と届く。最初の数件はA、あふれた分はBへ
    const b0 = P(73, .15), cap = 8;
    const hitA = [], hitB = [];
    burst.forEach((g, i) => {
      const s0 = b0 + i * .22, toA = i < cap, s = R.servers[toA ? 0 : 1];
      const u = (t - s0) / 1.2;
      g.visible = u > 0 && u < 1;
      if (g.visible) { g.position.copy(pathTo(s, ease(u))); g.position.y -= .15; }
      if (u >= 1) (toA ? hitA : hitB).push(t - (s0 + 1.2));
    });
    const lastA = hitA.length ? Math.min(...hitA) : 9, lastB = hitB.length ? Math.min(...hitB) : 9;
    const flashA = (t > at && t < at + .8 ? 1 - (t - at) / .8 : 0) + (lastA < .4 ? 1 - lastA / .4 : 0);
    memoMat.emissiveIntensity = (2.2 + 1.6 * flashA) * seg(t, L(69) - .1, L(69) + .7);
    memo.visible = appear > .05;
    memo.rotation.y = Math.sin(t * .8) * .15;
    // Bはメモがないので、白い光がゆっくり満ちる（最初から読み直している）
    const rr = hitB.length ? clamp(Math.max(...hitB) / 3) : 0;
    reread.position.copy(R.servers[1].top).add(new THREE.Vector3(0, .55, 0));
    reread.scale.set(1, 1 + rr * 3, 1); reread.position.y += rr * .12; reread.visible = hitB.length > 0;
    reread.material.opacity = .45 + .4 * Math.sin(t * 5) ** 2;
    R.servers.forEach((s, i) => s.leds.forEach((m, k) => {
      let v = .3 + .3 * Math.max(0, Math.sin(t * (2.5 + k) + i * 2));
      if (i === 0) v += 1.4 * flashA;
      if (i === 1 && hitB.length) v += 1.2 + .8 * Math.sin(t * 9 + k);
      m.emissiveIntensity = v;
    }));
    S.composer.render();
    const lab = v => S.toPanel(v);
    return {
      recept: lab(new THREE.Vector3(RECEPT.x, 0, RECEPT.z + 1.3)), lb: lab(LB.clone().add(new THREE.Vector3(0, 1.3, 0))),
      servers: R.servers.map(s => lab(s.top.clone().add(new THREE.Vector3(0, .45, 0)))),
      memo: lab(memo.position.clone().add(new THREE.Vector3(0, .9, 0))), burst: b0, arrive: at,
    };
  }
  return { canvas: S.canvas, draw };
})();

window.G3D = { W, H, route, cache, ready: true };
