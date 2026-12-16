// 見た目の比較用：同じ構成（端末 → 振り分け役 → サーバー2台 → キャッシュ・データベース）を、見た目だけ変えて描く。
//   look = 'now'  … いまの動画の見た目（暗い床に、同じ形の暗い箱。上の板だけ光る）
//   look = 'glow' … 案A：暗い世界観はそのまま、部品ごとに形を変える（ラック、円柱、メモリ＋稲妻、ノートPC）
//   look = 'iso'  … 案B：明るい背景、斜め上から見た立体（アイソメトリック）。光のにじみ（ブルーム）は使わない
// 文字は3Dの中に描かず、draw(t) が返す画面上の位置に、呼び出し側がHTMLで重ねる（動画の scene3d.js と同じ決まり）
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

export const W = 1280, H = 720;
const ACC = '#E4572E', BLUE = '#2F6FB0';

// 部品の種類ごとの色（案A・Bで共通。色の意味は動画の中で変えない）
export const TYPE = {
  device: { name: '利用者の端末', c: '#6B7280' },
  lb:     { name: 'ロードバランサー', sub: '振り分け役', c: '#7C5CBF' },
  server: { name: 'アプリサーバー', c: BLUE },
  cache:  { name: 'キャッシュ', sub: 'Redis', c: '#D99A1E' },
  db:     { name: 'データベース', c: '#2E8B57' },
};

// ---------- 小道具 ----------
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const seg = (t, a, b) => ease((t - a) / (b - a));
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const pulse = (t, at, w = .5) => Math.max(0, 1 - Math.abs(t - at) / w);   // at 秒の前後 w 秒だけ 0→1→0

// ---------- 出来事の時刻（12秒で1周） ----------
// 依頼（オレンジの粒）: 端末 → 振り分け役 → サーバーA → キャッシュ（ない）→ データベース
// 返事（青の粒）    : データベース → サーバーA → キャッシュに覚えておく / 振り分け役 → 端末
export const LOOP = 12;
export const STEPS = [
  { a: .4,  b: 1.6,  edge: 'dev-lb',   dir: 1,  kind: 'req', n: 1, text: '① 端末からリクエストが届く' },
  { a: 1.9, b: 3.1,  edge: 'lb-s0',    dir: 1,  kind: 'req', n: 2, text: '② 振り分け役が、空いているサーバーAに回す' },
  { a: 3.4, b: 4.4,  edge: 's0-cache', dir: 1,  kind: 'req', n: 3, text: '③ まずキャッシュを見る → 入っていない' },
  { a: 5.0, b: 6.2,  edge: 's0-db',    dir: 1,  kind: 'req', n: 4, text: '④ データベースから読む' },
  { a: 6.5, b: 7.6,  edge: 's0-db',    dir: -1, kind: 'res', n: 5, text: '⑤ 結果をサーバーAへ返す' },
  { a: 7.8, b: 8.8,  edge: 's0-cache', dir: 1,  kind: 'res', n: 6, text: '⑥ 次のためにキャッシュに覚えておく' },
  { a: 9.0, b: 9.9,  edge: 'lb-s0',    dir: -1, kind: 'res', n: 7, text: '⑦ 振り分け役を通って…' },
  { a: 10.0, b: 11.0, edge: 'dev-lb',  dir: -1, kind: 'res', n: 7, text: '⑦ 端末に答えが届く' },
];
export function stepAt(t) { let s = STEPS[0]; for (const x of STEPS) if (t >= x.a - .2) s = x; return t > 11.4 ? null : s; }

// 配置（左から右へ流す）。y=0 が床
const POS = { dev: V3(-8.2, 0, .3), lb: V3(-4.6, 0, 0), s0: V3(-.8, 0, -1.9), s1: V3(-.8, 0, 1.9), cache: V3(3.6, 0, -2.2), db: V3(3.8, 0, 2.0) };
const EDGES = { 'dev-lb': ['dev', 'lb'], 'lb-s0': ['lb', 's0'], 'lb-s1': ['lb', 's1'], 's0-cache': ['s0', 'cache'], 's0-db': ['s0', 'db'], 's1-cache': ['s1', 'cache'], 's1-db': ['s1', 'db'] };

// ---------- 材質 ----------
function mats(look) {
  if (look === 'iso') {
    // 明るい場面：光らせない。面の明るさの違い（上が明るく、横が少し暗い）と、細い墨色の輪郭線で形を見せる
    const m = c => new THREE.MeshStandardMaterial({ color: c, roughness: .9, metalness: 0 });
    return { body: m, face: m, glow: (c) => m(c), line: '#1F2937', lineOp: .55 };
  }
  // 暗い場面：本体は暗い色、光る所（ランプ、稲妻、帯）だけ明るさ1を超えさせてブルームでにじませる
  return {
    body: c => new THREE.MeshStandardMaterial({ color: c, roughness: .55, metalness: .25 }),
    face: c => new THREE.MeshStandardMaterial({ color: c, roughness: .7, metalness: .1 }),
    glow: (c, k = 2.5) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: k, roughness: .4 }),
    line: null, lineOp: 1,
  };
}
// 暗い色・明るい色を作る（種類の色から）
const tone = (c, k) => { const x = new THREE.Color(c); const hsl = {}; x.getHSL(hsl); x.setHSL(hsl.h, hsl.s * .9, clamp(k)); return x; };

function outline(mesh, color, op = 1) {
  const l = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, 25), new THREE.LineBasicMaterial({ color, transparent: op < 1, opacity: op }));
  mesh.add(l); return mesh;
}
function box(w, h, d, mat, x = 0, y = 0, z = 0) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); return m; }

// =====================================================================
// 部品をつくる。返す物: { g（グループ）, top（ラベルを出す高さ）, flash(k)（0〜1で光る・目立つ）, port（線をつなぐ点の高さ）}
// =====================================================================
export function makePart(type, look) {
  const M = mats(look), c = TYPE[type].c, g = new THREE.Group();
  const lineC = look === 'iso' ? M.line : '#' + tone(c, .55).getHexString();
  const lineOp = look === 'iso' ? M.lineOp : .9;
  const bodyC = look === 'iso' ? tone(c, .7) : tone(c, .14);       // 本体：明るい場面は淡い色、暗い場面は暗い色
  const faceC = look === 'iso' ? tone(c, .9) : tone(c, .22);
  const accC = look === 'iso' ? tone(c, .45) : tone(c, .6);          // 目印の色
  const accents = [];                                                 // flash で明るくする材質
  const add = (m, ol = true) => { if (ol) outline(m, lineC, lineOp); g.add(m); return m; };
  const glow = (k = 2.4) => { const m = M.glow(accC, k); accents.push({ m, k }); return m; };

  if (look === 'now') {
    // いまの動画：どの部品も同じ暗い箱。上の板だけ青く光る
    const b = outline(box(2.0, 1.5, 1.8, new THREE.MeshStandardMaterial({ color: '#16264a', roughness: .85, metalness: .05 }), 0, .75, 0), '#4f74b3');
    g.add(b);
    const lm = new THREE.MeshStandardMaterial({ color: '#5b9be0', emissive: '#5b9be0', emissiveIntensity: 1.3 });
    g.add(box(1.5, .1, 1.3, lm, 0, 1.55, 0));
    accents.push({ m: lm, k: 1.3 });
    return finish(g, accents, 2.0, .7, look);
  }

  if (type === 'server') {
    // ラック型サーバー：縦長の本体の前面に、引き出しのような段が4つ。各段に小さなランプと通気口
    const Wd = 1.5, Hh = 2.6, D = 1.3;
    add(box(Wd, Hh, D, M.body(bodyC), 0, Hh / 2, 0));
    for (let i = 0; i < 4; i++) {
      const y = .38 + i * .6;
      add(box(Wd - .18, .46, .06, M.face(faceC), 0, y, D / 2 + .03));
      for (let j = 0; j < 3; j++) g.add(box(.42, .04, .02, M.face(look === 'iso' ? tone(c, .55) : tone(c, .1)), -.3, y - .1 + j * .1, D / 2 + .07));
      const led = look === 'iso' ? new THREE.MeshStandardMaterial({ color: '#22c55e', roughness: .5 }) : M.glow('#34d399', 2.2);
      accents.push({ m: led, k: 2.2, green: true });
      g.add(box(.12, .12, .04, led, .42, y + .06, D / 2 + .07));
      g.add(box(.12, .12, .04, glow(1.6), .58, y + .06, D / 2 + .07));
    }
    return finish(g, accents, Hh + .3, 1.1, look);
  }
  if (type === 'db') {
    // データベース：円柱を3段重ねる（データベースを表す世界共通の記号）
    for (let i = 0; i < 3; i++) {
      const side = M.body(bodyC), top = M.face(look === 'iso' ? tone(c, .9) : tone(c, .25));
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, .62, 48), [side, top, top]);
      cyl.position.y = .34 + i * .72; add(cyl);
      if (i < 2) {   // 段の間の帯（暗い場面では光る）
        const ring = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 1.02, .1, 48, 1, true), look === 'iso' ? M.face(tone(c, .45)) : glow(2.2));
        ring.position.y = .7 + i * .72; g.add(ring);
      }
    }
    return finish(g, accents, 2.5, .9, look);
  }
  if (type === 'cache') {
    // キャッシュ：メモリ（基板の上に黒いチップ、下に金色の端子）＋上に稲妻（「速い記憶」の目印）
    const bw = 2.0, bh = .9;
    add(box(bw, bh, .1, M.body(look === 'iso' ? tone(c, .62) : tone(c, .18)), 0, .55 + bh / 2, 0));
    for (let i = 0; i < 4; i++) add(box(.36, .5, .08, M.face(look === 'iso' ? '#374151' : '#0b0f1a'), -.69 + i * .46, .55 + bh / 2 + .05, .08), false);
    for (let i = 0; i < 12; i++) g.add(box(.08, .14, .12, M.face(look === 'iso' ? '#B8860B' : tone(c, .4)), -.88 + i * .16, .55 + .08, 0));
    add(box(.5, .55, .5, M.body(bodyC), -.7, .27, 0)); add(box(.5, .55, .5, M.body(bodyC), .7, .27, 0));   // 足
    const s = new THREE.Shape();
    [[.18, 0], [-.22, -.62], [.02, -.62], [-.2, -1.25], [.32, -.42], [.06, -.42], [.3, 0]].forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y));
    const bolt = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: .14, bevelEnabled: false }), look === 'iso' ? M.face('#F5B700') : glow(3));
    if (look === 'iso') accents.push({ m: bolt.material, k: 0, bolt: true });
    bolt.position.set(-.05, 2.95, -.07); add(bolt);
    return finish(g, accents, 3.1, .9, look);
  }
  if (type === 'device') {
    // 利用者の端末：ノートPC（台と、少し後ろに倒した画面）＋スマホ
    add(box(1.7, .1, 1.15, M.body(bodyC), 0, .05, 0));
    const scr = new THREE.Group(); scr.position.set(0, .1, -.55); scr.rotation.x = -.22; g.add(scr);
    const lid = outline(box(1.7, 1.15, .07, M.body(bodyC), 0, .58, 0), lineC, lineOp); scr.add(lid);
    const screenMat = look === 'iso' ? M.face('#DBEAFE') : M.glow('#5b9be0', 1.1);
    accents.push({ m: screenMat, k: 1.1, screen: true });
    scr.add(box(1.5, .95, .02, screenMat, 0, .6, .045));
    for (let i = 0; i < 3; i++) scr.add(box(.9 - i * .2, .07, .01, M.face(look === 'iso' ? '#93C5FD' : '#1b3a6b'), -.2 + i * .1, .88 - i * .18, .06));
    const ph = outline(box(.5, .95, .08, M.body(look === 'iso' ? tone(c, .3) : tone(c, .12)), 1.25, .5, .25), lineC, lineOp); ph.rotation.y = -.35; g.add(ph);
    const phs = box(.42, .8, .01, look === 'iso' ? M.face('#DBEAFE') : M.glow('#5b9be0', .9), 0, 0, .045); ph.add(phs);
    return finish(g, accents, 1.75, .5, look);
  }
  if (type === 'lb') {
    // ロードバランサー：平たい箱の上に、1本が2本に分かれる矢印（振り分けの目印）
    add(box(1.7, .55, 1.7, M.body(bodyC), 0, .275, 0));
    const am = look === 'iso' ? M.face(tone(c, .45)) : glow(2.4);
    const y = .6;
    g.add(box(.7, .05, .18, am, -.42, y, 0));
    [-1, 1].forEach(sz => {
      const br = new THREE.Group(); br.position.set(-.08, y, 0); br.rotation.y = sz * -.62; g.add(br);   // 分かれ目から斜めに伸びる枝
      br.add(box(.55, .05, .18, am, .28, 0, 0));
      const head = new THREE.Mesh(new THREE.ConeGeometry(.17, .34, 3), am); head.rotation.z = -Math.PI / 2; head.position.x = .66; br.add(head);
    });
    return finish(g, accents, 1.0, .35, look);
  }
}
function finish(g, accents, top, port, look) {
  const base = accents.map(a => ({ ...a, e: a.m.emissive ? a.m.emissive.clone() : null, col: a.m.color.clone() }));
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  function flash(k) {
    base.forEach(a => {
      if (look === 'iso') { if (!a.green) a.m.color.copy(a.col).lerp(new THREE.Color(ACC), k * .85); }
      else a.m.emissiveIntensity = a.k * (1 + 1.4 * k);
    });
    if (look === 'iso') g.scale.setScalar(1 + .06 * k);
  }
  return { g, top, port, flash };
}

// =====================================================================
// 場面全体（舞台・部品・線・粒）
// =====================================================================
export function buildScene(look) {
  const dark = look !== 'iso';
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1));
  renderer.setSize(W, H, false);
  renderer.toneMapping = dark ? THREE.ACESFilmicToneMapping : THREE.NoToneMapping;
  const scene = new THREE.Scene();
  const BG = look === 'now' ? '#070d1c' : look === 'glow' ? '#0b1528' : '#EEF2F7';
  scene.background = new THREE.Color(BG);

  let cam;
  if (look === 'iso') {
    // 斜め上から、遠近感なし（正投影）で見る。遠くの物も同じ大きさなので、部品の大きさを比べやすい
    const hw = 9.6, hh = hw * H / W;
    cam = new THREE.OrthographicCamera(-hw, hw, hh, -hh, .1, 200);
    cam.position.copy(V3(-2.0, .6, 0).add(V3(6, 10, 13).normalize().multiplyScalar(40)));
    cam.lookAt(-2.0, .6, 0);
  } else {
    cam = new THREE.PerspectiveCamera(38, W / H, 1, 100);
    cam.position.set(-2.2, 9.5, 14.5); cam.lookAt(-2.2, .9, 0);
  }

  cam.updateMatrixWorld();   // 部品の画面上の位置（toPanel）を、最初の描画より前から正しく計算できるように

  if (look === 'iso') {
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    scene.add(new THREE.HemisphereLight('#ffffff', '#cbd5e1', .65));
    const sun = new THREE.DirectionalLight('#ffffff', .9); sun.position.set(-6, 14, 9); sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 10, bottom: -10 }); sun.shadow.radius = 6;
    scene.add(sun);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshStandardMaterial({ color: '#D9E0EA', roughness: 1 }));
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  } else {
    scene.fog = new THREE.Fog(BG, 26, 50);
    scene.add(new THREE.AmbientLight(0xffffff, look === 'now' ? .45 : .35));
    const sun = new THREE.DirectionalLight(0xbfd4ff, look === 'now' ? 1.1 : 1.3); sun.position.set(-6, 14, 8); scene.add(sun);
    if (look === 'glow') {   // 後ろからの光で、部品の輪郭（シルエット）を浮かび上がらせる
      const rim = new THREE.DirectionalLight('#7fb0ff', 1.4); rim.position.set(2, 6, -12); scene.add(rim);
    }
    const grid = new THREE.GridHelper(60, 60, '#1d3a6b', '#12264a'); grid.position.y = .01; scene.add(grid);
  }

  // 部品
  const kinds = { dev: 'device', lb: 'lb', s0: 'server', s1: 'server', cache: 'cache', db: 'db' };
  const P = {};
  for (const [k, type] of Object.entries(kinds)) {
    const p = makePart(type, look); p.g.position.copy(POS[k]);
    if (look === 'iso') p.g.rotation.y = 0;
    scene.add(p.g); P[k] = p;
  }

  // 線（部品と部品をつなぐ通り道）。途中に向きを示す小さな矢じり
  const pathOf = {};
  const lineMat = look === 'iso' ? new THREE.MeshStandardMaterial({ color: '#94A3B8', roughness: 1 }) : new THREE.MeshBasicMaterial({ color: look === 'now' ? '#2b4f8c' : '#33598f' });
  for (const [key, [a, b]] of Object.entries(EDGES)) {
    const A = POS[a].clone(), B = POS[b].clone();
    const y = .25;
    const dir = B.clone().sub(A).setY(0).normalize();
    const pa = A.clone().add(dir.clone().multiplyScalar(1.0)).setY(y), pb = B.clone().sub(dir.clone().multiplyScalar(1.1)).setY(y);
    const curve = new THREE.LineCurve3(pa, pb);
    pathOf[key] = curve;
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 8, look === 'now' ? .03 : .05, 8, false), lineMat);
    scene.add(tube);
    if (look !== 'now') {
      const head = new THREE.Mesh(new THREE.ConeGeometry(.16, .4, 12), lineMat);
      const mid = curve.getPoint(.55); head.position.copy(mid);
      head.quaternion.setFromUnitVectors(V3(0, 1, 0), pb.clone().sub(pa).normalize()); scene.add(head);
    }
  }

  // 粒（依頼＝オレンジ、返事＝青）。後ろに小さな残像を3つ
  const dotMat = { req: look === 'iso' ? new THREE.MeshStandardMaterial({ color: ACC, roughness: .4 }) : new THREE.MeshStandardMaterial({ color: ACC, emissive: ACC, emissiveIntensity: 3.2 }),
                   res: look === 'iso' ? new THREE.MeshStandardMaterial({ color: BLUE, roughness: .4 }) : new THREE.MeshStandardMaterial({ color: '#5b9be0', emissive: '#5b9be0', emissiveIntensity: 3.2 }) };
  const dots = [0, 1, 2, 3].map(i => { const m = new THREE.Mesh(new THREE.SphereGeometry(i ? .2 - i * .04 : .3, 20, 14), dotMat.req); m.castShadow = true; scene.add(m); return m; });

  let composer = null;
  if (dark) {
    composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 8 }));
    composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(W, H);
    composer.addPass(new RenderPass(scene, cam));
    composer.addPass(new UnrealBloomPass(new THREE.Vector2(W, H), .85, .55, 1.0));
    composer.addPass(new OutputPass());
  }
  const toPanel = v => { const p = v.clone().project(cam); return { x: (p.x + 1) / 2 * W, y: (1 - p.y) / 2 * H }; };
  const where = (s, t) => { const k = seg(t, s.a, s.b); const c = pathOf[s.edge]; return c.getPoint(s.dir > 0 ? k : 1 - k).clone().setY(.75); };

  function draw(t) {
    t = ((t % LOOP) + LOOP) % LOOP;
    // いま動いている粒
    const s = STEPS.find(x => t >= x.a - .05 && t <= x.b + .1);
    dots.forEach((d, i) => {
      d.visible = !!s;
      if (!s) return;
      d.material = dotMat[s.kind];
      d.position.copy(where(s, t - i * .07));
    });
    // 届いた部品が光る（目立つ）
    const hits = { dev: [STEPS[7].b], lb: [STEPS[0].b, STEPS[6].b], s0: [STEPS[1].b, STEPS[4].b], cache: [STEPS[2].b, STEPS[5].b], db: [STEPS[3].b], s1: [] };
    for (const [k, ts] of Object.entries(hits)) P[k].flash(Math.max(0, ...ts.map(x => pulse(t, x + .15, .55))));
    if (composer) composer.render(); else renderer.render(scene, cam);
    // 名札：奥の列は部品の上、手前の列（サーバーB・データベース）は部品の下に出す（上に出すと奥の部品に重なるため）
    const lab = {};
    for (const k of Object.keys(P)) {
      const below = k === 's1' || k === 'db';
      lab[k] = { ...toPanel(below ? POS[k].clone().add(V3(0, 0, 1.15)) : POS[k].clone().setY(P[k].top)), below };
    }
    const dot = s ? toPanel(dots[0].position.clone().setY(1.25)) : null;
    return { lab, dot, step: s, t, cache: toPanel(POS.cache.clone().add(V3(1.2, 1.5, 0))) };   // キャッシュの右横（「入っていない」などを出す）
  }
  return { canvas: renderer.domElement, draw };
}
