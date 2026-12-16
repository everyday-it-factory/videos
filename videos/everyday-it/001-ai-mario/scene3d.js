// 動画001の3D場面（three.js ＋ ブルーム）。作り方の決まりは docs/3d-glow-scenes.md。
// 時刻（どのセリフで何が起きるか）は scene.html から ctx.cue で渡す。ここにはセリフの番号を書かない（台本が変わっても3D側を直さずに済むように）
//
// - 4つの場面（open: 冒頭の丘 / obs: AIは画面を見ていない / reward: 点数のつけ方 / evo: 進化・ボム兵キング戦）を、それぞれ自分の <canvas> に描く
// - scene.html の画面（VIEWS）が canvas をパネルに入れ、setT から G3D.<場面>.draw(t, ctx) を呼ぶ
//   ctx = { L, E, P, cue }（セリフの時刻と、その場面で起きる出来事の時刻）。動きはすべて t から計算する（毎回同じ絵になる）
// - 色の意味: 青 = AI（走る丸）、オレンジ = 点数がもらえる物（旗・目印・スター・加点の輪）
// - 文字は3Dの中に描かず、scene.html 側のHTMLで重ねる。3Dの点の画面上の位置は toPanel() で求める
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const W = 1920, H = 1080, BG = '#070d1c';   // パネルの大きさ（scene.html の .panel3d と同じ）
const ACC = '#E4572E', BLUE = '#2F6FB0';

// ---------- 小道具 ----------
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const seg = (t, a, b) => ease((t - a) / (b - a));
const lerp = (a, b, k) => a + (b - a) * k;
function rng(seed) { return () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; }; }

// 光る物: 明るさを1より大きくすると、ブルームでにじむ（HDR）
const glowMat = (color, k = 3) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: k, roughness: .4 });
// 光らない物: 暗い空間でうっすら見える程度
const dimMat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: .85, metalness: .05, ...extra });

function stage(camPos, lookAt) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(W, H);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(BG);
  scene.fog = new THREE.Fog(BG, 22, 48);                       // 遠くを背景に溶かして奥行きを出す
  const cam = new THREE.PerspectiveCamera(40, W / H, .1, 100);
  cam.position.set(...camPos); cam.lookAt(...lookAt);
  const amb = new THREE.AmbientLight(0xffffff, .45); scene.add(amb);
  const sun = new THREE.DirectionalLight(0xbfd4ff, 1.1); sun.position.set(-6, 14, 8); scene.add(sun);
  const composer = new EffectComposer(renderer);
  composer.setSize(W, H);
  composer.addPass(new RenderPass(scene, cam));
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(W, H), .9, .6, 1.0));
  composer.addPass(new OutputPass());
  const toPanel = v => { const p = v.clone().project(cam); return { x: (p.x + 1) / 2 * W, y: (1 - p.y) / 2 * H }; };
  return { renderer, scene, cam, composer, amb, sun, toPanel, canvas: renderer.domElement };
}

// 箱などの輪郭に細い線を引く（暗い空間で形を見せるため。光らない明るさ）
function edges(mesh, color = '#4f74b3') {
  const l = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, 20), new THREE.LineBasicMaterial({ color }));
  mesh.add(l); return mesh;
}

function sphere(r, mat) { return new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), mat); }

// 点と点を結ぶ管。draw(k) で 0〜1 の割合だけ描く（線が伸びていくように見せる）
function tube(points, radius, mat, segs = 64) {
  const curve = points.length === 2 ? new THREE.LineCurve3(points[0], points[1]) : new THREE.CatmullRomCurve3(points);
  const geo = new THREE.TubeGeometry(curve, segs, radius, 10, false);
  const mesh = new THREE.Mesh(geo, mat);
  const n = geo.index.count, per = n / segs;
  mesh.draw = k => geo.setDrawRange(0, Math.round(segs * clamp(k)) * per);
  return mesh;
}

// =====================================================================
// ① 冒頭: 何十個もの光る丸が、少しずつ違う方向にふらつきながら丘の上の旗を目指す。最後に先頭がゴール
// =====================================================================
const open = (() => {
  const S = stage([0, 8, 16], [0, 1.5, -2]);
  const hgt = (x, z) => 4.4 * Math.exp(-(x * x + (z + 6) * (z + 6)) / 32) + .18 * Math.sin(x * .9) * Math.cos(z * .7);
  const geo = new THREE.PlaneGeometry(40, 40, 140, 140); geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setY(i, hgt(pos.getX(i), pos.getZ(i)));
  geo.computeVertexNormals();
  S.scene.add(new THREE.Mesh(geo, dimMat('#13233f', { flatShading: true })));
  S.scene.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: '#2a4f8f', wireframe: true, transparent: true, opacity: .22 })));

  const goal = new THREE.Vector3(0, hgt(0, -6), -6);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, 2.4, 8), dimMat('#9aa7bd'));
  pole.position.set(goal.x + .5, goal.y + 1.2, goal.z); S.scene.add(pole);
  const flagMat = glowMat(ACC, 1.4);
  const flagShape = new THREE.Shape(); flagShape.moveTo(0, 0); flagShape.lineTo(1.1, -.35); flagShape.lineTo(0, -.7);
  const flag = new THREE.Mesh(new THREE.ShapeGeometry(flagShape), flagMat);
  flag.material.side = THREE.DoubleSide;
  flag.position.set(goal.x + .55, goal.y + 2.35, goal.z); S.scene.add(flag);
  const burstMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(ACC).multiplyScalar(3), transparent: true });
  const burst = new THREE.Mesh(new THREE.TorusGeometry(1, .06, 8, 64), burstMat);
  burst.rotation.x = Math.PI / 2; burst.position.copy(goal).add(new THREE.Vector3(0, .25, 0)); S.scene.add(burst);

  const r = rng(3), agents = [];
  for (let i = 0; i < 48; i++) {
    const leader = i === 0;
    const m = sphere(.22, glowMat(leader ? ACC : BLUE, leader ? 3.2 : 1.7));
    S.scene.add(m);
    agents.push({ m, leader,
      start: new THREE.Vector3(leader ? 0 : (r() - .5) * 11, 0, 7 + r() * 2.5),
      cap: leader ? .72 : .4 + r() * .38,          // どこまで進めるか（ゴール手前で頭打ち）
      tau: 3.5 + r() * 7, delay: r() * 1.2,         // 進む速さ、スタートのばらつき
      drift: (r() - .5) * 7,                        // 進むほど広がる、その子なりのずれ
      amp: .3 + r() * .7, w: .7 + r() * 1.3, ph: r() * 6.28 });
  }

  function draw(t, { cue }) {
    const end = cue.end, goalStart = end - 1.6, goalAt = end - .6;   // cue.end: 場面の終わり。その0.6秒前に先頭がゴール
    for (const a of agents) {
      const tt = Math.max(0, t - a.delay);
      let p = a.cap * (1 - Math.exp(-tt / a.tau));
      let side = a.drift * p + a.amp * Math.sin(a.w * tt + a.ph) * clamp(tt / 1.5);
      if (a.leader) { const k = seg(t, goalStart, goalAt); p = lerp(p, 1, k); side = lerp(side, 0, k); }
      const dir = goal.clone().sub(a.start); dir.y = 0; dir.normalize();
      const x = lerp(a.start.x, goal.x, p) - dir.z * side, z = lerp(a.start.z, goal.z, p) + dir.x * side;
      const hop = Math.abs(Math.sin(tt * 7 + a.ph)) * .25 * (p < .999 ? 1 : 0);   // 走っている感じの小さな跳ね
      a.m.position.set(x, hgt(x, z) + .22 + hop, z);
      a.m.visible = tt > 0;
    }
    const hit = t - goalAt;                                    // ゴールの瞬間: 旗が強く光り、輪が広がる
    flagMat.emissiveIntensity = hit > 0 ? 1.4 + 3 * Math.exp(-hit * 2) : 1.4;
    flag.rotation.y = hit > 0 ? Math.sin(hit * 14) * .35 * Math.exp(-hit * 2) : 0;
    burst.scale.setScalar(hit > 0 ? 1 + hit * 7 : .01);
    burstMat.opacity = hit > 0 ? clamp(1 - hit * 1.4) : 0;
    const a = lerp(-.42, .22, clamp(t / 19)), R = 16.5;       // カメラはゆっくり回り込む
    S.cam.position.set(Math.sin(a) * R, 6.2 - t * .04, Math.cos(a) * R - 1);
    S.cam.lookAt(0, 3.0, -4.5);
    S.composer.render();
  }
  return { canvas: S.canvas, draw };
})();

// =====================================================================
// ② AIは画面を見ていない: 周りが暗くなり、AIに渡される「目印の向きと距離」だけが光る
// =====================================================================
const obs = (() => {
  const S = stage([-10, 8, 10], [0, 0, -1]);
  const grid = new THREE.GridHelper(40, 40, '#1d3a6b', '#12264a'); S.scene.add(grid);
  // ゲームの世界（地形・物・敵）。途中で暗くして「見えていない」ことを表す
  const world = new THREE.Group(); S.scene.add(world);
  const worldMats = [];
  const r = rng(11);
  const blocks = [[-7, -5, 3, 1.2, 2], [6, -7, 2.5, 2.5, 2.5], [8, 3, 2, 1, 4], [-1, -8, 5, 3, 1.5], [-8, 4, 1.5, 2, 1.5], [2, 5, 1.5, .8, 1.5]];
  for (const [x, z, w, h, d] of blocks) {
    const m = dimMat('#3a5687'); worldMats.push(m);
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, h / 2, z); world.add(b);
  }
  for (let i = 0; i < 7; i++) {                                // 木のような円柱
    const m = dimMat('#2f6b5a'); worldMats.push(m);
    const c = new THREE.Mesh(new THREE.CylinderGeometry(.35, .5, 1.6 + r(), 10), m);
    c.position.set((r() - .5) * 26, .9, (r() - .5) * 20); world.add(c);
  }
  for (let i = 0; i < 3; i++) {                                // 敵のような小さな箱
    const m = dimMat('#7a4a6a'); worldMats.push(m);
    const e = new THREE.Mesh(new THREE.BoxGeometry(.8, .8, .8), m);
    e.position.set(-2 + i * 3.5, .4, 4.5 - i * 1.2); e.rotation.y = i; world.add(e);
  }

  const A = new THREE.Vector3(-3.5, .45, 2);                  // AI
  const ang = 32 * Math.PI / 180, dist = 8.4;
  const fwd = new THREE.Vector3(1, 0, 0);                     // AIの向いている方向
  const toW = new THREE.Vector3(Math.cos(ang), 0, -Math.sin(ang));
  const Wp = A.clone().addScaledVector(toW, dist);             // 次の目印
  const ai = sphere(.45, glowMat(BLUE, 3)); ai.position.copy(A); S.scene.add(ai);
  // 向き（光らない白い矢印）
  const arrowMat = new THREE.MeshStandardMaterial({ color: '#c9d4e6', emissive: '#c9d4e6', emissiveIntensity: .6 });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, 2.2, 8), arrowMat);
  shaft.rotation.z = -Math.PI / 2; shaft.position.copy(A).add(new THREE.Vector3(1.55, 0, 0)); S.scene.add(shaft);
  const head = new THREE.Mesh(new THREE.ConeGeometry(.16, .4, 12), arrowMat);
  head.rotation.z = -Math.PI / 2; head.position.copy(A).add(new THREE.Vector3(2.8, 0, 0)); S.scene.add(head);
  // 目印: 地面の輪と光の柱
  const beacon = new THREE.Group(); beacon.position.copy(Wp); S.scene.add(beacon);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.7, .07, 10, 48), glowMat(ACC, 3)); ring.rotation.x = Math.PI / 2; ring.position.y = -.4; beacon.add(ring);
  const pillarMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(ACC).multiplyScalar(1.6), transparent: true, opacity: .55 });
  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(.12, .12, 3.2, 12), pillarMat); pillar.position.y = 1.2; beacon.add(pillar);
  // AIに渡される情報: 目印までの線と、向きとのあいだの角度の弧
  const line = tube([A.clone(), Wp.clone()], .06, glowMat(ACC, 2.2)); S.scene.add(line);
  const arcPts = []; for (let i = 0; i <= 24; i++) { const a = ang * i / 24; arcPts.push(A.clone().add(new THREE.Vector3(Math.cos(a), 0, -Math.sin(a)).multiplyScalar(1.9))); }
  const arc = tube(arcPts, .045, glowMat(ACC, 2.2), 48); S.scene.add(arc);

  function draw(t, { cue }) {
    const { t0, dark: dk, info: inf } = cue;                  // 場面の開始・暗くなる時刻・線が伸び始める時刻
    const dark = seg(t, dk, dk + .7);                         // 「画面は見ていない」で周りを暗く
    for (const m of worldMats) { m.opacity = 1 - .85 * dark; m.transparent = true; }
    grid.material.opacity = 1 - .7 * dark; grid.material.transparent = true;
    S.amb.intensity = lerp(.45, .12, dark); S.sun.intensity = lerp(1.1, .25, dark);
    const info = seg(t, inf, inf + .9);                       // 「渡されているのは…数字だけ」で線と弧が伸びる
    line.draw(info); arc.draw(seg(t, inf + .4, inf + 1.3));
    line.visible = arc.visible = info > 0;
    ring.scale.setScalar(1 + .12 * Math.sin(t * 4));
    const a = .12 * Math.sin((t - t0) * .25);               // カメラはわずかに揺らす
    S.cam.position.set(-10 + a * 6, 8, 10 - a * 3); S.cam.lookAt(0, 0, -1);
    S.composer.render();
    // ラベルを置く位置（パネル内のピクセル座標）
    const mid = A.clone().add(Wp).multiplyScalar(.5);
    const arcMid = A.clone().add(new THREE.Vector3(Math.cos(ang / 2), 0, -Math.sin(ang / 2)).multiplyScalar(2.6));
    return { dist: S.toPanel(mid), ang: S.toPanel(arcMid), ai: S.toPanel(A), beacon: S.toPanel(Wp.clone().add(new THREE.Vector3(0, 3, 0))), info };
  }
  return { canvas: S.canvas, draw };
})();

// =====================================================================
// ③ 点数のつけ方を変えた話
//   前半: 台の上のスター（オレンジ）を大砲から直接ねらう → 台の壁にはね返されて落ちる
//   後半: 台の手前のくぼみ（細いすき間）の入り口に加点の輪（オレンジ）→ 輪を通り、すき間を左右に蹴って登り、スターに届く
// =====================================================================
const reward = (() => {
  const S = stage([-9, 7, 19], [-1.2, 3, 0]);
  const add = (w, h, d, x, y, z, mat) => { const b = edges(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat)); b.position.set(x, y, z); S.scene.add(b); return b; };
  const ground = dimMat('#16294a'), wall = dimMat('#2b4675');
  // くぼみの手前の壁は半透明にして、すき間を登る様子が透けて見えるようにする
  const wall2 = dimMat('#3a5a92', { transparent: true, opacity: .28, depthWrite: false });
  add(30, .4, 8, 0, -.2, 0, ground);                           // 地面
  add(4, 6, 4, 6, 3, 0, wall);                                  // 台（上にスター）
  add(.4, 6, 4, 3.4, 3, 0, wall2);                              // くぼみの手前の壁（台とのあいだが細いすき間になる）
  S.scene.add(new THREE.GridHelper(30, 30, '#1d3a6b', '#12264a'));
  // 大砲
  const cannon = new THREE.Mesh(new THREE.CylinderGeometry(.55, .7, 2.2, 20), dimMat('#5a6b88', { metalness: .5 }));
  edges(cannon, '#8aa0c8'); cannon.position.set(-9, 1.1, 0); cannon.rotation.z = -Math.PI / 4; S.scene.add(cannon);
  const muzzle = new THREE.Vector3(-8.2, 1.9, 0);
  // スター
  const star = new THREE.Mesh(new THREE.OctahedronGeometry(.6), glowMat(ACC, 3)); star.position.set(6, 6.9, 0); S.scene.add(star);
  const burstMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(ACC).multiplyScalar(3), transparent: true });
  const burst = new THREE.Mesh(new THREE.TorusGeometry(1, .06, 8, 64), burstMat); burst.position.copy(star.position); S.scene.add(burst);
  // 加点の輪（くぼみの入り口。横から通り抜ける向き）
  const ringMat = glowMat(ACC, 3);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.95, .08, 12, 48), ringMat);
  ring.rotation.y = Math.PI / 2; ring.position.set(3.0, 1.0, 0); S.scene.add(ring);

  // 前半の弾: 大砲から放物線で台へ。台の壁(x=4)に当たってはね返り、落ちる
  const shots = [];
  for (let i = 0; i < 7; i++) {
    const m = sphere(.25, glowMat(BLUE, 2.6)); S.scene.add(m);
    const trail = Array.from({ length: 8 }, (_, j) => { const g = sphere(.13, glowMat(BLUE, 1.6 - j * .15)); S.scene.add(g); return g; });   // 残像
    shots.push({ m, trail, hitY: 2.2 + (i * 1.37 % 3.3), z: ((i * .37) % 1 - .5) * 2.4 });
  }
  function shotPos(k, s) {                                      // k: 0〜1（発射〜着地）
    const hitX = 3.2;                                           // 手前の壁にぶつかる
    if (k < .6) { const u = k / .6; return new THREE.Vector3(lerp(muzzle.x, hitX, u), lerp(muzzle.y, s.hitY, u) + Math.sin(Math.PI * u) * 3.2, s.z * u); }
    const u = (k - .6) / .4;                                    // はね返って落ちる
    return new THREE.Vector3(hitX - 1.6 * u, s.hitY * (1 - u * u) + .25 * u * u, s.z);
  }
  // 後半の挑戦者: 地面を走る → 輪を通る → すき間を左右に蹴って登る → 台の上を走ってスターへ
  const climbers = [];
  for (let i = 0; i < 5; i++) { const m = sphere(.25, glowMat(BLUE, 2.6)); S.scene.add(m); climbers.push({ m, delay: i * 1.1, z: (i - 2) * .35 }); }
  const zig = [];                                               // すき間（x=3.6〜4.0）を左右に蹴りながら上がる点
  for (let j = 0; j <= 8; j++) zig.push(new THREE.Vector3(j % 2 ? 3.85 : 3.72, 1.0 + j * .66, 0));
  const route = new THREE.CatmullRomCurve3([new THREE.Vector3(-6, .25, 0), new THREE.Vector3(0, .25, 0), new THREE.Vector3(3.0, 1.0, 0), ...zig,
    new THREE.Vector3(4.3, 6.4, 0), new THREE.Vector3(5.4, 6.25, 0), new THREE.Vector3(5.9, 6.4, 0)], false, 'catmullrom', .2);
  const passK = .24;                                            // ルート上で輪を通る位置（割合）
  const routePts = route.getSpacedPoints(160);
  const path = tube(routePts, .05, glowMat(BLUE, 1.3), 320); S.scene.add(path);   // 見つけた登り方の道すじ

  function draw(t, { cue }) {
    // 前半: 場面の始まり 〜 cue.stopShots まで、弾を順に撃つ
    const t0 = cue.t0 + .4, gap = .85, fly = 1.6, stopShots = cue.stopShots;
    shots.forEach((s, i) => {
      const st = t0 + i * gap, k = (t - st) / fly;
      s.m.visible = k > 0 && k < 1 && st < stopShots;
      if (s.m.visible) s.m.position.copy(shotPos(k, s));
      s.trail.forEach((g, j) => { const kk = k - (j + 1) * .035; g.visible = s.m.visible && kk > 0; if (g.visible) g.position.copy(shotPos(kk, s)); });
    });
    // 後半: cue.ringAt で輪が現れ、cue.climbAt から挑戦者が走り出す
    const ringIn = seg(t, cue.ringAt, cue.ringAt + .6);
    ring.visible = ringIn > 0; ring.scale.setScalar(.2 + .8 * ringIn);
    let flash = 0;
    const dur = 3.4, firstArrive = cue.climbAt + dur;                 // 最初の挑戦者（delay 0）がスターに届く時刻
    climbers.forEach(c => {
      const st = cue.climbAt + c.delay, k = (t - st) / dur;
      c.m.visible = k > 0;
      if (!c.m.visible) return;
      const u = Math.min(1, k), p = route.getPointAt(u);
      c.m.position.set(p.x, p.y, c.z * (1 - seg(u, .2, .3)) + c.z * .3);
      if (Math.abs(u - passK) < .04) flash = Math.max(flash, 1 - Math.abs(u - passK) / .04);
    });
    path.draw((t - cue.climbAt) / dur); path.visible = t > cue.climbAt;
    ringMat.emissiveIntensity = 3 + 4 * flash;                  // 輪を通った瞬間に強く光る（加点）
    const hit = t - firstArrive;                                // 最初の挑戦者がスターに届いた瞬間
    burst.scale.setScalar(hit > 0 ? 1 + hit * 5 : .01); burstMat.opacity = hit > 0 ? clamp(1 - hit * 1.3) : 0;
    star.rotation.y = t * 1.2; star.material.emissiveIntensity = hit > 0 ? 3 + 3 * Math.exp(-hit * 2) : 3;
    const a = .1 * Math.sin((t - cue.t0) * .2);
    S.cam.position.set(-9 + a * 8, 7, 19); S.cam.lookAt(-1.2, 3, 0);
    S.composer.render();
    return { arrive: firstArrive, label: S.toPanel(new THREE.Vector3(1.6, 2.4, 0)) };
  }
  return { canvas: S.canvas, draw };
})();


// =====================================================================
// ④ 進化（ボム兵キング戦）: 64体が左のスタートから右へ走る → 遠くまで行けた上位8体が光る →
//    8体がスタートに戻り、そこから次の64体が広がる。世代が進むほど、全体が遠くまで届くようになる
//    ctx = { gen, ph, cycle, fast }: gen = 世代の数字、ph = 1世代の中の進み具合（0〜1）、
//    cycle = 点数の乱数の種（同じ世代番号でも、くり返しの段階では毎周ちがう結果にする）、fast = くり返しの段階か
const evo = (() => {
  const S = stage([-.6, 12.4, 13.2], [-.6, 0, -2.1]);
  S.cam.fov = 32; S.cam.updateProjectionMatrix();
  const RUN = '#4F8FE0';                                      // 走る体の青（暗い床の上で見えるよう明るめ）
  const N = 64, TOP = 8, LANES = 16, START_X = -5.2, TRACK = 10;
  // スタート位置: 奥行き16レーン × 4列（左がスタート、右へ行くほど遠い＝点数が高い）
  const slot = i => new THREE.Vector3(START_X - Math.floor(i / LANES) * .4, 0, ((i % LANES) - (LANES - 1) / 2) * .36);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), dimMat('#0d1a36'));
  floor.rotation.x = -Math.PI / 2; S.scene.add(floor);
  const grid = new THREE.GridHelper(80, 80, '#24406e', '#172d52'); grid.position.y = .005; S.scene.add(grid);
  const hdr = (c, k) => new THREE.Color(c).multiplyScalar(k);  // 1より明るい色だけがブルームでにじむ
  const line = new THREE.Mesh(new THREE.BoxGeometry(.08, .04, 6.4), new THREE.MeshBasicMaterial({ color: hdr(RUN, 1.6), toneMapped: false }));
  line.position.set(START_X + .4, .03, 0); S.scene.add(line);  // スタートライン
  for (let k = 1; k <= 4; k++) {                               // 距離の目盛り
    const m = new THREE.Mesh(new THREE.BoxGeometry(.04, .02, 6.4), new THREE.MeshBasicMaterial({ color: '#2a4a7a' }));
    m.position.set(START_X + .4 + k * TRACK / 4, .02, 0); S.scene.add(m);
  }
  // 64体: カプセルに抽象化（キャラクターは描かない）
  const geo = new THREE.CapsuleGeometry(.16, .24, 6, 14), agents = [], beams = [];
  for (let i = 0; i < N; i++) {
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: RUN, emissive: RUN, emissiveIntensity: .6, roughness: .35, metalness: .2, transparent: true }));
    S.scene.add(m); agents.push(m);
  }
  for (let k = 0; k < TOP; k++) {                              // 上位8体に立つ光の柱
    const b = new THREE.Mesh(new THREE.CylinderGeometry(.045, .045, 2.4, 10), new THREE.MeshBasicMaterial({ color: hdr(ACC, 2.2), toneMapped: false, transparent: true }));
    S.scene.add(b); beams.push(b);
  }
  // 世代 g の64体の点数（0〜1）。世代が進むほど全体が少しずつ伸びる
  function scores(g, cycle) {
    const r = rng(cycle * 97 + 1), base = .3 + .45 * (1 - Math.exp(-g / 60));
    return Array.from({ length: N }, () => clamp(base + r() * .4 - .1, .05, .98));
  }
  const ranking = s => s.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]).map(x => x[1]);
  const runPos = (i, s) => { const p = slot(i); p.x += s * TRACK; return p; };
  const winnersHome = Array.from({ length: TOP }, (_, k) => new THREE.Vector3(START_X + 1.4, 0, (k - (TOP - 1) / 2) * .7));

  function draw(t, { gen, ph, cycle, fast }) {
    // コース全体（スタートの後ろの列〜ゴール側の目盛り）が画面に収まり、上の文字と柱が重ならない位置。ゆっくり横に揺らす
    S.cam.position.set(-.6 + Math.sin(t * .25) * .4, 12.4, 13.2);
    S.cam.lookAt(-.6, 0, -2.1);
    const s = scores(gen, cycle), top = ranking(s).slice(0, TOP), isTop = new Set(top);
    const kRun = seg(ph, 0, .33), kSel = seg(ph, .35, .45), kBack = seg(ph, .7, .82), kSpawn = seg(ph, .82, .98);
    agents.forEach((m, i) => {
      let p = slot(i).lerp(runPos(i, s[i]), kRun);
      const hop = ph < .35 ? Math.abs(Math.sin(t * (fast ? 22 : 11) + i * 1.7)) * .28 * (1 - kRun * .7) : 0;
      let color = new THREE.Color(RUN), glow = .6, op = 1, scale = 1;
      if (isTop.has(i)) {                                     // 上位: オレンジに光る → スタートに戻る → 青に戻りながら次の世代へ
        const k = top.indexOf(i), kc = seg(kSpawn, .5, 1);
        color.lerp(new THREE.Color(ACC), kSel); glow = lerp(.6, 3.2, kSel); scale = 1 + kSel * .35;
        p = p.clone().lerp(winnersHome[k], kBack);
        color.lerp(new THREE.Color(RUN), kc); glow = lerp(glow, .6, kc); scale = lerp(scale, 1, kSpawn);
        if (kSpawn > 0) p = winnersHome[k].clone().lerp(slot(i), kSpawn);
      } else {                                                // ほか: 暗くなって消える → 親（上位のどれか）の位置から生まれて広がる
        op = lerp(1, .22, kSel); glow = lerp(.6, .1, kSel);
        if (ph >= .7) op = lerp(op, 0, kBack);
        if (kSpawn > 0) {
          p = winnersHome[i % TOP].clone().lerp(slot(i), kSpawn);
          const kc = seg(kSpawn, .5, 1);
          op = clamp(kSpawn * 3); glow = lerp(2, .6, kc); color = new THREE.Color(ACC).lerp(new THREE.Color(RUN), kc);
        }
      }
      m.position.set(p.x, .32 + hop, p.z); m.scale.setScalar(scale);
      m.material.color.copy(color); m.material.emissive.copy(color); m.material.emissiveIntensity = glow; m.material.opacity = op;
    });
    beams.forEach((b, k) => {
      const a = agents[top[k]];
      b.position.set(a.position.x, 1.45, a.position.z);
      b.material.opacity = kSel * (1 - kBack); b.visible = b.material.opacity > .01;
    });
    S.composer.render();
  }
  return { canvas: S.canvas, draw };
})();

window.G3D = { W, H, open, obs, reward, evo, ready: true };
