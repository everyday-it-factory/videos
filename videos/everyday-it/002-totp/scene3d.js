// 動画002の3D場面（three.js ＋ ブルーム）。作り方の決まりは docs/3d-glow-scenes.md。
//
// - 3つの場面を、それぞれ自分の <canvas> に描く
//     pair  : 離れたスマホとサーバー（つかみ・合言葉の受け渡し・まとめ・6桁だけが流れる・偽サイトのリレー）
//     trunc : 動的切り詰め（20個の箱 → 最後の箱が位置を決める → 4個を抜き出す → 100万で割った余り）
//     field : 100万通りの平原と、100回だけ試した一角
// - scene.html の画面（VIEWS）が canvas をパネルに入れ、setT から G3D.<場面>.draw(t, ctx) を呼ぶ
//   ctx = { L, E, P, cue }。cue はその画面ごとの「いつ何が起きるか」の時刻。動きはすべて t から計算する
// - 色の意味: オレンジ = 合言葉（秘密鍵）、青 = 時刻の番号と6桁。1つの場面で光らせるのはこの2色だけ
// - 文字は3Dの中に描かず、scene.html 側のHTMLで重ねる。3Dの点の画面上の位置は toPanel() で求めて返す
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';

const W = 1920, H = 1080, BG = '#070d1c';   // パネル＝画面全体（scene.html の .panel3d と同じ）
const ACC = '#E4572E', BLUE = '#3b82d6';

// ---------- 小道具 ----------
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const seg = (t, a, b) => ease((t - a) / (b - a));
const lerp = (a, b, k) => a + (b - a) * k;
function rng(seed) { return () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; }; }

const glowMat = (color, k = 3) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: k, roughness: .4 });
const dimMat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: .85, metalness: .05, ...extra });

function stage(camPos, lookAt, { fog = true, far = 100, grid = true } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(W, H);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(BG);
  if (fog) scene.fog = new THREE.Fog(BG, 26, 52);
  const cam = new THREE.PerspectiveCamera(38, W / H, .1, far);
  cam.position.set(...camPos); cam.lookAt(...lookAt);
  scene.add(new THREE.AmbientLight(0xffffff, .45));
  const sun = new THREE.DirectionalLight(0xbfd4ff, 1.1); sun.position.set(-6, 14, 8); scene.add(sun);
  if (grid) scene.add(new THREE.GridHelper(80, 80, '#1d3a6b', '#12264a'));
  // ブルームの途中の画像にもMSAA（縁のギザギザを均す処理）をかける。かけないと、細い枠線が途切れ途切れになり、
  // カメラや物が少し動くたびに途切れる場所が変わって、白くチカチカして見える
  const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 8 });
  const composer = new EffectComposer(renderer, rt);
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
function box(w, h, d, mat) { return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); }

// 点と点を結ぶ管。draw(k) で 0〜1 の割合だけ描く
function tube(points, radius, mat, segs = 80) {
  const curve = new THREE.CatmullRomCurve3(points);
  const geo = new THREE.TubeGeometry(curve, segs, radius, 10, false);
  const mesh = new THREE.Mesh(geo, mat);
  const per = geo.index.count / segs;
  mesh.draw = k => geo.setDrawRange(0, Math.round(segs * clamp(k)) * per);
  mesh.curve = curve;
  return mesh;
}

// 鍵（輪＋軸＋歯）。光る材質を1つ共有して、明るさで出し入れする
function keyMesh(mat) {
  const g = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.32, .1, 10, 28), mat); ring.position.x = -.45; g.add(ring);
  const shaft = box(.9, .12, .12, mat); shaft.position.x = .25; g.add(shaft);
  const t1 = box(.1, .26, .12, mat); t1.position.set(.5, -.17, 0); g.add(t1);
  const t2 = box(.1, .18, .12, mat); t2.position.set(.66, -.13, 0); g.add(t2);
  return g;
}

// =====================================================================
// pair: 手前のスマホと、奥のサーバー
// =====================================================================
const pair = (() => {
  const S = stage([0, 5.2, 15], [0, 1.2, -3]);
  const PH = new THREE.Vector3(-4.6, 0, 3.5), SV = new THREE.Vector3(5.5, 0, -9);

  // スマホ（立てた薄い板）と、6桁を表す光る画面
  // サムネイル用の太い枠線。ふつうの線（LineSegments）は1ピクセル固定で、サムネイルに縮めると消えてしまうので、
  // 太さをピクセルで指定できる LineSegments2 で同じ辺をなぞる。動画では使わず、setThumb(true) のときだけ出す
  const thick = [];
  function thickEdges(mesh, color, px) {
    const geo = new LineSegmentsGeometry().fromEdgesGeometry(new THREE.EdgesGeometry(mesh.geometry, 20));
    const l = new LineSegments2(geo, new LineMaterial({ color, linewidth: px, resolution: new THREE.Vector2(W, H) }));
    l.visible = false; mesh.add(l); thick.push(l);
  }
  const phone = edges(box(1.7, 3.2, .22, dimMat('#16264a')));
  phone.position.set(PH.x, 1.7, PH.z); phone.rotation.y = .35; S.scene.add(phone);
  const phScrMat = glowMat(BLUE, .3);
  const phScr = box(1.3, .55, .05, phScrMat); phScr.position.set(0, .35, .14); phone.add(phScr);
  // サーバー（棚に積んだ箱）と、6桁を表す光る帯
  const server = edges(box(2.6, 4.4, 2.6, dimMat('#16264a')));
  server.position.set(SV.x, 2.2, SV.z); server.rotation.y = -.3; S.scene.add(server);
  for (let i = 0; i < 3; i++) { const s = edges(box(2.3, .06, .02, dimMat('#223a66')), '#2c4a80'); s.position.set(0, -1.2 + i * .9, 1.31); server.add(s); }
  const svScrMat = glowMat(BLUE, .3);
  const svScr = box(1.8, .5, .05, svScrMat); svScr.position.set(0, 1.55, 1.32); server.add(svScr);

  // 合言葉（オレンジの鍵）: サーバーの上、スマホの上、飛んでいく1本
  const keyMatS = glowMat(ACC, 2.6), keyMatP = glowMat(ACC, 2.6), keyMatF = glowMat(ACC, 3.2);
  const keyS = keyMesh(keyMatS); keyS.position.set(SV.x + 2.6, 3.0, SV.z + .8); keyS.scale.setScalar(1.3); S.scene.add(keyS);
  const keyP = keyMesh(keyMatP); keyP.position.set(PH.x + 1.9, 2.2, PH.z); keyP.scale.setScalar(1.1); S.scene.add(keyP);
  const keyF = keyMesh(keyMatF); S.scene.add(keyF);
  // 受け渡しの通り道（QRコードの板を途中に置く）
  const qrPos = new THREE.Vector3(-.5, 3.6, -2.5);
  const qrTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 84; const g = c.getContext('2d');
    g.fillStyle = '#d9dee8'; g.fillRect(0, 0, 84, 84); g.fillStyle = '#0b1324'; const r = rng(5);
    for (let i = 0; i < 21; i++) for (let j = 0; j < 21; j++) {
      const f = [[0, 0], [0, 14], [14, 0]].some(([a, b]) => i >= a && i < a + 7 && j >= b && j < b + 7);
      const on = f ? ([[0, 0], [0, 14], [14, 0]].some(([a, b]) => { const u = i - a, w = j - b; return u >= 0 && u < 7 && w >= 0 && w < 7 && (u === 0 || u === 6 || w === 0 || w === 6 || (u > 1 && u < 5 && w > 1 && w < 5)); })) : r() < .45;
      if (on) g.fillRect(j * 4, i * 4, 4, 4);
    }
    const tx = new THREE.CanvasTexture(c); tx.magFilter = THREE.NearestFilter; tx.colorSpace = THREE.SRGBColorSpace; return tx;
  })();
  const qrMat = new THREE.MeshBasicMaterial({ map: qrTex, transparent: true, side: THREE.DoubleSide });
  const qr = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.6), qrMat); qr.position.copy(qrPos); qr.rotation.y = -.15; S.scene.add(qr);
  const keyPath = new THREE.CatmullRomCurve3([keyS.position.clone(), new THREE.Vector3(4, 5.2, -6), qrPos.clone(), new THREE.Vector3(-1.6, 3.4, 1.5), keyP.position.clone()]);

  // テレパシー？の波（白っぽく、光らせない）
  const wavePts = []; for (let i = 0; i <= 60; i++) { const k = i / 60; const p = PH.clone().lerp(SV, k); p.y = 2.4 + Math.sin(k * Math.PI * 9) * .35 + k * .5; wavePts.push(p); }
  const waveMat = new THREE.MeshBasicMaterial({ color: '#c8b6ff', transparent: true, opacity: 0 });
  const wave = tube(wavePts, .05, waveMat, 160); S.scene.add(wave);

  // 青い6桁が飛ぶ道（まっすぐ / 偽サイトと犯人を経由）
  const FAKE = new THREE.Vector3(-.2, 0, -1.2), BAD = new THREE.Vector3(2.8, 0, -4.8);
  const fake = edges(box(1.9, 2.4, 1.9, dimMat('#2a1a1a')), '#a0463a'); fake.position.set(FAKE.x, 1.2, FAKE.z); S.scene.add(fake);
  const bad = edges(box(1.5, 2.0, 1.5, dimMat('#1b1b22')), '#6b6b80'); bad.position.set(BAD.x, 1.0, BAD.z); S.scene.add(bad);
  const pktMat = glowMat(BLUE, 3.4);
  const pkt = box(.7, .32, .32, pktMat); S.scene.add(pkt);
  const direct = new THREE.CatmullRomCurve3([PH.clone().setY(2.4), new THREE.Vector3(0, 3.2, -2), SV.clone().setY(3.4)]);
  const relay = new THREE.CatmullRomCurve3([PH.clone().setY(2.4), FAKE.clone().setY(3.0), BAD.clone().setY(2.7), new THREE.Vector3(4.2, 3.4, -6.5), SV.clone().setY(3.4)]);
  const trailMat = glowMat(BLUE, 1.6);
  const trailD = tube(direct.points, .035, trailMat), trailR = tube(relay.points, .035, trailMat);
  S.scene.add(trailD, trailR);

  // 6桁が入れ替わる瞬間（cue.ticks の時刻）に、2台の画面が同時に強く光る
  function flash(t, ticks) { let k = 0; for (const x of ticks || []) if (t >= x) k = Math.max(k, Math.exp(-(t - x) * 2.2)); return k; }

  function draw(t, { cue }) {
    const f = flash(t, cue.ticks);
    phScrMat.emissiveIntensity = svScrMat.emissiveIntensity = 1.2 + 2.6 * f;
    // 鍵
    const keyOn = cue.keys === 'always' ? 1 : cue.keys === 'share' ? 1 : 0;
    const kBorn = cue.keys === 'share' ? seg(t, cue.keyBorn, cue.keyBorn + .6) : keyOn;
    const u = cue.keys === 'share' ? clamp((t - cue.keyFly) / 3.2) : 0;
    keyS.visible = keyOn > 0 && kBorn > .01; keyS.scale.setScalar(1.3 * Math.max(.01, kBorn));
    keyF.visible = cue.keys === 'share' && u > 0 && u < 1;
    if (keyF.visible) { keyF.position.copy(keyPath.getPoint(ease(u))); keyF.rotation.y = u * 6; }
    keyP.visible = cue.keys === 'always' || (cue.keys === 'share' && u >= 1);
    keyMatS.emissiveIntensity = keyMatP.emissiveIntensity = 2.2 + .6 * Math.sin(t * 2.5) ** 2;
    keyS.rotation.y = keyP.rotation.y = t * .5;
    qr.visible = cue.keys === 'share'; qrMat.opacity = cue.keys === 'share' ? seg(t, cue.keyFly - .6, cue.keyFly) * (1 - seg(t, cue.keyFly + 3.6, cue.keyFly + 4.4)) : 0;
    // テレパシーの波
    const wk = cue.wave ? seg(t, cue.wave[0], cue.wave[0] + 1.2) : 0, wo = cue.wave ? 1 - seg(t, cue.wave[1], cue.wave[1] + .8) : 0;
    wave.draw(wk); waveMat.opacity = .85 * wo; wave.visible = wk > 0 && wo > 0;
    // 偽サイト・犯人
    const rv = cue.relay ? seg(t, cue.relay.show, cue.relay.show + .8) : 0;
    fake.visible = bad.visible = rv > 0; fake.scale.setScalar(Math.max(.01, rv)); bad.scale.setScalar(Math.max(.01, rv));
    // 青い6桁が飛ぶ
    let pv = false;
    trailD.visible = trailR.visible = false;
    if (cue.send) {
      const k = clamp((t - cue.send) / 2.6);
      if (k > 0) { pv = k < 1; pkt.position.copy(direct.getPoint(ease(k))); trailD.visible = true; trailD.draw(ease(k)); }
    }
    if (cue.relay && cue.relay.go) {
      const k = clamp((t - cue.relay.go) / 5.5);
      if (k > 0) { pv = k < 1; pkt.position.copy(relay.getPoint(ease(k))); trailR.visible = true; trailR.draw(ease(k)); }
    }
    pkt.visible = pv; pkt.rotation.y = t * 3;
    // カメラはゆっくり左右に揺れる
    const a = 0;   // カメラは止める（揺らすと細い線がちらついて見えるため）
    S.cam.position.set(Math.sin(a) * 15 + .4, 3.4, Math.cos(a) * 15); S.cam.lookAt(.4, 3.1, -2.5);   // 全画面（16:9）で2台が画面の中ほどに来る向き
    S.composer.render();
    const at = (obj, dy) => S.toPanel(obj.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, dy, 0)));
    return { phone: at(phone, 2.0), server: at(server, 3.6), keyS: at(keyS, .7), keyP: at(keyP, .7), mid: S.toPanel(new THREE.Vector3(0, 3.0, -2)),
             fake: at(fake, 1.8), bad: at(bad, 1.6), pkt: S.toPanel(pkt.position.clone().add(new THREE.Vector3(0, .5, 0))), flash: f };
  }
  thickEdges(phone, '#9cc3ff', 6); thickEdges(server, '#9cc3ff', 6);
  server.children.filter(c => c.geometry?.type === 'BoxGeometry' && c !== svScr).forEach(c => thickEdges(c, '#6f95d6', 4));
  function setThumb(on) { thick.forEach(l => l.visible = on); }
  return { canvas: S.canvas, draw, setThumb };
})();

// =====================================================================
// trunc: 動的切り詰め（RFC 4226 の計算例）
// =====================================================================
const BYTES = "1f 86 98 69 0e 02 ca 16 61 85 50 ef 7f 19 da 8e 94 5b 55 5a".split(" ");
const trunc = (() => {
  const S = stage([0, 6.5, 17], [0, .8, 0]);
  const X = i => -9.5 + i;                 // 20個の箱を x=-9.5〜9.5 に並べる
  const cubes = BYTES.map((_, i) => {
    const m = glowMat(BLUE, .35);
    const c = edges(box(.78, .78, .78, m), '#5a86c8'); c.position.set(X(i), .45, 0); S.scene.add(c);
    return { c, m };
  });
  const beamMat = glowMat(ACC, 3);
  const beam = tube([new THREE.Vector3(X(19), 1.0, 0), new THREE.Vector3(X(14.5), 4.2, 0), new THREE.Vector3(X(10), 1.0, 0)], .06, beamMat);
  S.scene.add(beam);
  // 4個がつながってできる棒（1つの整数）と、切り落とされる部分
  const barMat = glowMat(BLUE, 2.4);
  const bar = box(1, .8, .8, barMat); S.scene.add(bar);
  const cutMat = new THREE.MeshStandardMaterial({ color: '#2a3c5e', transparent: true, opacity: 1, roughness: .8 });
  const cut = box(1, .8, .8, cutMat); S.scene.add(cut);
  const ansMat = glowMat(BLUE, 3.2);
  const ans = box(1, .9, .9, ansMat); S.scene.add(ans);

  function draw(t, { cue }) {
    // cue: last（最後の箱が光る）, beam（10番目へ）, lift（4個を抜き出す）, join（1本の棒に）, mod（余りを取る）
    cubes.forEach(({ c, m }, i) => {
      const pick = i >= 10 && i <= 13, j = i - 10;
      let y = .45, x = X(i), s = 1;
      const kl = seg(t, cue.lift + j * .15, cue.lift + .9 + j * .15);
      if (pick) { y = lerp(.45, 3.2, kl); x = lerp(X(i), -1.2 + j * .8, seg(t, cue.join - .6, cue.join)); }
      const out = seg(t, cue.join, cue.join + .5);
      c.visible = !(pick && t > cue.join + .05);
      if (!pick) { m.emissiveIntensity = lerp(.35, .1, seg(t, cue.lift, cue.lift + 1)); s = 1; }
      else m.emissiveIntensity = .35 + 1.3 * kl;
      if (i === 19) { const k = seg(t, cue.last, cue.last + .4); m.color.set(k > .5 ? ACC : BLUE); m.emissive.set(k > .5 ? ACC : BLUE); m.emissiveIntensity = k > .5 ? 2.6 : m.emissiveIntensity; }
      c.position.set(x, y, 0); c.scale.setScalar(s);
    });
    beam.draw(seg(t, cue.beam, cue.beam + 1)); beam.visible = t > cue.beam && t < cue.lift + 1.2;
    beamMat.emissiveIntensity = 3 * (1 - seg(t, cue.lift + .4, cue.lift + 1.2)) + .01;
    // 棒（長さ3.2）→ 余りを取ると、左側（13億…の上の桁）が切り落とされて、右の6桁ぶんが残る
    const jk = seg(t, cue.join, cue.join + .5);
    bar.visible = jk > 0 && t < cue.mod + .4;
    bar.scale.set(3.2, 1, 1); bar.position.set(.0, 3.2, 0); barMat.emissiveIntensity = 1.5 * jk;
    const mk = seg(t, cue.mod, cue.mod + 1.4);
    cut.visible = t > cue.mod && mk < 1;
    cut.scale.set(1.1, 1, 1); cut.position.set(-1.05 - mk * .6, 3.2 - mk * 3.5, mk * 1.5); cut.rotation.z = mk * .9; cutMat.opacity = 1 - mk;
    ans.visible = t > cue.mod;
    ans.scale.set(2.1, 1, 1); ans.position.set(.55, 3.2, 0); ansMat.emissiveIntensity = 1.2 + 1.4 * Math.exp(-Math.max(0, t - cue.mod - .6) * 1.5);
    const a = 0;   // カメラは止める（揺らすと細い線がちらついて見えるため）
    S.cam.position.set(Math.sin(a) * 17.5, 6.2, Math.cos(a) * 17.5); S.cam.lookAt(0, 1.6, 0);
    S.composer.render();
    return { cubes: cubes.map(({ c }) => S.toPanel(c.position.clone().add(new THREE.Vector3(0, -.85, 0)))),
             bar: S.toPanel(new THREE.Vector3(0, 4.0, 0)), ans: S.toPanel(new THREE.Vector3(.55, 4.0, 0)) };
  }
  return { canvas: S.canvas, draw };
})();

// =====================================================================
// field: 1000×1000 = 100万通りの平原。手前の一角（10×10 = 100個）だけを試す
// =====================================================================
const field = (() => {
  const S = stage([0, 10, 10], [0, 0, 0], { fog: false, far: 6000, grid: false });
  S.cam.near = 1; S.cam.updateProjectionMatrix();   // 遠くまで写すので、手前の切り捨て距離を広げて奥行きの精度を上げる
  const N = 1000;
  // 平原: 1マス = 1通り。1000×1000の画素にうっすら明暗をつけた板
  const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d');
  const img = g.createImageData(N, N); const r = rng(11);
  // マスごとの明暗の差は小さく（大きいと、カメラが動くときに細かくきらつく）
  for (let i = 0; i < N * N; i++) { const v = 32 + Math.floor(r() * 14); img.data[i * 4] = v * .55; img.data[i * 4 + 1] = v * .75; img.data[i * 4 + 2] = v * 1.35; img.data[i * 4 + 3] = 255; }
  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c); tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  // 板を少し奥へずらして描く（区切り線と同じ高さで重なると、線が途切れてちらつく）
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(N, N), new THREE.MeshBasicMaterial({ map: tex, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2 }));
  plane.rotation.x = -Math.PI / 2; S.scene.add(plane);
  // 100×100マスごとの区切り線（遠くから見たときに、広さの目安になる）
  const grid = new THREE.GridHelper(N, 10, '#3d5f99', '#3d5f99'); grid.position.y = .3; S.scene.add(grid);
  // 100個の箱（左上の角 x,z = -500〜-490）
  const X0 = -N / 2 + .5, Z0 = N / 2 - 9.5;   // 手前の左の角
  const tries = [];
  for (let i = 0; i < 100; i++) {
    const m = new THREE.MeshStandardMaterial({ color: '#1b2c4d', emissive: BLUE, emissiveIntensity: 0, roughness: .6 });
    const b = edges(box(.86, .3, .86, m), '#4f74b3'); b.position.set(X0 + (i % 10), .15, Z0 + Math.floor(i / 10)); S.scene.add(b);
    tries.push({ b, m });
  }
  const CORNER = new THREE.Vector3(X0 + 4.5, 0, Z0 + 4.5);
  function draw(t, { cue }) {
    // cue.go: 試し始める, cue.stop: 100回で止まる, cue.pull: カメラが引き始める
    tries.forEach(({ b, m }, i) => {
      const on = t > cue.go + i * (cue.stop - cue.go) / 100;
      m.emissiveIntensity = on ? 1.5 : 0; b.scale.y = on ? 1 : .4;
    });
    // カメラ: 角の100個を斜め上から → 真上の高いところまで引いて、平原全体を見せる
    const k = seg(t, cue.pull, cue.pull + 6);
    const kk = k * k * (3 - 2 * k);
    const near = CORNER.clone().add(new THREE.Vector3(8, 10, 14));
    const farP = new THREE.Vector3(0, 1250, 900);
    const pos = new THREE.Vector3(
      lerp(near.x, farP.x, kk), Math.exp(lerp(Math.log(near.y), Math.log(farP.y), k)), lerp(near.z, farP.z, kk));
    const look = CORNER.clone().lerp(new THREE.Vector3(0, 0, 0), kk);
    S.cam.position.copy(pos); S.cam.lookAt(look);
    S.composer.render();
    return { corner: S.toPanel(CORNER.clone().add(new THREE.Vector3(0, 1, 0))), pulled: k };
  }
  return { canvas: S.canvas, draw };
})();

window.G3D = { W, H, pair, trunc, field, ready: true };
