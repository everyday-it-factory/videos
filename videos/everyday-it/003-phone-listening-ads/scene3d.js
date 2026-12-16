// 動画003の3D場面（three.js ＋ ブルーム）。作り方の決まりは docs/3d-glow-scenes.md。
//
// - 4つの場面を、それぞれ自分の <canvas> に描く
//     room  … つかみ／しめ: 暗い部屋の机の上のスマホ。声の波紋が届く（しめでは、広告が別の道から届く）
//     siri  … スマホの中: 小さなチップ（AOP）だけが起きていて、合言葉っぽい音だけが本体へ渡る
//     wifi  … 同じWi-Fiの家: 相手の検索が外の「広告の仕組み」へ行き、あなたのスマホに広告が戻る（推測）
//     ads   … 流れ去る広告: 何千枚も流れて消えていき、2枚だけが手前に残る
// - scene.html の画面（VIEWS）が canvas をパネルに入れ、setT から G3D.<場面>.draw(t, ctx) を呼ぶ
//   ctx = { L, E, P }（セリフの開始・終了・途中の時刻）。動きはすべて t から計算する（毎回同じ絵になる）
// - 色の意味（動画の中で変えない）: 青 = 音（声・マイクに入る音）、オレンジ = 広告と、広告につながる手がかり
// - 文字は3Dの中に描かず、scene.html 側のHTMLで重ねる。3Dの点の画面上の位置は toPanel() で求めて返す
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const W = 1920, H = 1080, BG = '#070d1c';   // パネルの大きさ＝画面全体（scene.html の .panel3d と同じにする）
const ACC = '#E4572E', BLUE = '#3b82d6';

// ---------- 小道具 ----------
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const seg = (t, a, b) => ease((t - a) / (b - a));
const lerp = (a, b, k) => a + (b - a) * k;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
function rng(seed) { return () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; }; }

// 光る材質（ブルームで光がにじむ）と、光らない材質
const glowMat = (color, k = 3) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: k, roughness: .4 });
const dimMat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: .85, metalness: .05, ...extra });

function stage(camPos, lookAt, fov = 38) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(W, H);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(BG);
  scene.fog = new THREE.Fog(BG, 24, 55);
  const cam = new THREE.PerspectiveCamera(fov, W / H, .1, 120);
  cam.position.set(...camPos); cam.lookAt(...lookAt);
  scene.add(new THREE.AmbientLight(0xffffff, .45));
  const sun = new THREE.DirectionalLight(0xbfd4ff, 1.1); sun.position.set(-6, 14, 8); scene.add(sun);
  const composer = new EffectComposer(renderer);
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
const box = (w, h, d, mat) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
const sphere = (r, mat) => new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), mat);

// 点の列をつなぐ道。at(u) で 0〜1 の位置、line で細い線（光らない）
function path(points, color = '#2b4f8c') {
  const curve = new THREE.CatmullRomCurve3(points, false, 'catmullrom', .2);
  const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(80)), new THREE.LineBasicMaterial({ color }));
  return { curve, line, at: u => curve.getPointAt(clamp(u)) };
}

// 寝かせたスマホ（本体の箱＋上面の画面）。screen.material の明るさで、画面が点く・消える
function makePhone(scale = 1) {
  const g = new THREE.Group();
  const body = edges(box(1.5 * scale, .14 * scale, 3 * scale, dimMat('#111b31')), '#5b7fbf');
  const scrMat = new THREE.MeshStandardMaterial({ color: '#0b1426', emissive: '#c9d8f2', emissiveIntensity: 0, roughness: .3 });
  const screen = box(1.32 * scale, .02, 2.7 * scale, scrMat);
  screen.position.y = .08 * scale;
  g.add(body, screen);
  return { g, screen, scrMat };
}

// オレンジの広告カード（チェアの形を小さな箱で描く）
function makeAdCard() {
  const g = new THREE.Group();
  const card = box(1.8, .1, 1.3, glowMat(ACC, 1.05));
  g.add(card);
  const chair = new THREE.Group();
  const white = new THREE.MeshStandardMaterial({ color: '#fff4ec', emissive: '#ffe3d6', emissiveIntensity: .7 });
  const back = box(.42, .55, .08, white); back.position.set(0, .4, -.18);
  const seat = box(.5, .08, .42, white); seat.position.set(0, .14, 0);
  const post = box(.07, .14, .07, white); post.position.set(0, .06, 0);
  chair.add(back, seat, post);
  g.add(chair);
  return g;
}

// 声の波紋（青い輪）。from から to へ向かって広がりながら進み、u=1 で届く
function makeRipples(n) {
  return Array.from({ length: n }, () => {
    const m = new THREE.MeshStandardMaterial({ color: BLUE, emissive: BLUE, emissiveIntensity: 2.4, transparent: true, opacity: 1 });
    const r = new THREE.Mesh(new THREE.TorusGeometry(.5, .05, 8, 48), m);
    return r;
  });
}

// =====================================================================
// room: つかみ（声が届く → 次の日、広告が出る）と、しめ（声は使われず、広告は別の道から届く）
// =====================================================================
const room = (() => {
  const S = stage([0, 4.4, 8.6], [0, .9, -.6], 36);
  const desk = box(14, .3, 7, dimMat('#0f1a30')); desk.position.y = -.2; S.scene.add(edges(desk, '#23406f'));
  const me = makePhone(); me.g.position.set(0, .1, .6); S.scene.add(me.g);
  // 声の出どころ（人は描かない。光る小さな点だけ）
  const SRC = [V3(-4.8, 1.3, -1.2), V3(4.8, 1.3, -1.2)];
  const srcDots = SRC.map(p => { const d = sphere(.16, glowMat(BLUE, 2.2)); d.position.copy(p); S.scene.add(d); return d; });
  const rip = makeRipples(8); rip.forEach(r => S.scene.add(r));
  const ad = makeAdCard(); ad.position.set(0, 1.4, .6); S.scene.add(ad);
  // しめで使う: 相手のスマホとルーター、そこから届くオレンジの粒、画面の上で止まる指
  const friend = makePhone(.8); friend.g.position.set(-3.8, .1, -1.6); friend.g.rotation.y = .5; S.scene.add(friend.g);
  const router = new THREE.Group();
  const rbox = edges(box(1.4, .5, .9, dimMat('#16264a')), '#5b7fbf');
  const ant = box(.08, .9, .08, dimMat('#2a3f66')); ant.position.set(.45, .7, 0);
  const rlamp = box(.9, .06, .05, glowMat(ACC, .2)); rlamp.position.set(-.1, .1, .46);
  router.add(rbox, ant, rlamp); router.position.set(3.8, .35, -2); S.scene.add(router);
  const route = path([V3(-3.8, .5, -1.6), V3(-1.2, 2.4, -3), V3(3.8, 1.4, -2), V3(2.6, 2.2, -.2), V3(0, 1.6, .6)]);
  S.scene.add(route.line);
  const pk = sphere(.2, glowMat(ACC, 3.4)); S.scene.add(pk);
  const finger = new THREE.Mesh(new THREE.CapsuleGeometry(.22, 1.2, 6, 16), dimMat('#c99a7c'));
  finger.rotation.x = -.9; S.scene.add(finger);
  const touch = new THREE.Mesh(new THREE.RingGeometry(.25, .36, 32), glowMat(ACC, 2.6)); touch.rotation.x = -Math.PI / 2; S.scene.add(touch);

  // 声の波紋: 出どころから周期的に出て、u=1でスマホに届く。fade=1 なら届いたところで消える
  function ripples(t, t0, t1, absorb) {
    rip.forEach((r, i) => {
      const side = i % 2, per = 1.6, ph = (i >> 1) * per / 4;
      const age = t - t0 - ph, u = ((age % per) + per) % per / per;
      const live = age > 0 && t < t1 + per;
      const p = SRC[side].clone().lerp(V3(0, .5, .6), u);
      r.position.copy(p);
      r.lookAt(V3(0, .5, .6));
      r.scale.setScalar(lerp(.4, 1.6, u) * (absorb ? lerp(1, .2, seg(u, .8, 1)) : 1));
      r.material.opacity = live ? Math.sin(Math.PI * u) : 0;
      r.visible = live;
    });
  }

  function draw(t, { L, P, E }) {
    const ending = t > L(76) + 2;                  // しめの場面（台本の77行目から）
    const lit = ending ? 0 : seg(t, P(0, .7), P(0, .8));
    let adK;
    friend.g.visible = router.visible = route.line.visible = ending;
    if (!ending) {
      // つかみ: 声の波紋がスマホに届く → 次の日、画面が点いて広告が浮かぶ
      ripples(t, .3, P(0, .6), false);
      srcDots.forEach(d => d.material.emissiveIntensity = 2.2 * (1 - seg(t, P(0, .6), P(0, .7))));
      me.scrMat.emissiveIntensity = .22 * lit;
      adK = seg(t, P(0, .78), P(0, .9));
      pk.visible = finger.visible = touch.visible = false;
    } else {
      // しめ: 声は届いても消えるだけ。オレンジの粒は相手のスマホ → ルーター → あなたのスマホへ。指が画面の上で止まる
      const s = L(77);
      ripples(t, s - .8, P(77, .9), true);
      srcDots.forEach(d => d.material.emissiveIntensity = 2.2);
      const u = seg(t, P(78, .02), P(78, .35));
      pk.position.copy(route.at(u)); pk.visible = u > 0 && u < 1;
      friend.scrMat.emissiveIntensity = .9 * (1 - seg(t, P(78, .3), P(78, .4))) * seg(t, s - .5, s);
      rlamp.material.emissiveIntensity = .2 + 3 * Math.exp(-Math.pow((u - .55) * 8, 2));
      const fk = seg(t, P(78, .4), P(78, .6));
      finger.visible = touch.visible = fk > 0;
      finger.position.set(.5, lerp(3.2, 1.05, fk), lerp(2.2, 1.3, fk));
      touch.position.set(.2, .2, .75); touch.material.emissiveIntensity = 2.6 * seg(t, P(78, .55), P(78, .62));
      touch.scale.setScalar(1 + .25 * Math.sin(t * 5));
      me.scrMat.emissiveIntensity = .22 * seg(t, P(78, .3), P(78, .38));
      adK = seg(t, P(78, .7), P(78, .85));
    }
    ad.visible = adK > 0;
    ad.position.y = lerp(.6, 1.7, adK) + .08 * Math.sin(t * 1.6);
    ad.scale.setScalar(lerp(.4, 1, adK));
    ad.rotation.x = -.35;
    S.composer.render();
    return {
      me: S.toPanel(V3(0, .2, 2.3)), ad: S.toPanel(V3(0, 2.5, .6)), friend: S.toPanel(V3(-3.8, .6, -1.6)),
      router: S.toPanel(V3(3.8, 1.5, -2)), voiceL: S.toPanel(SRC[0].clone().add(V3(0, .6, 0))), voiceR: S.toPanel(SRC[1].clone().add(V3(0, .6, 0))),
      finger: S.toPanel(V3(1.4, 1.6, 1.4)),
    };
  }
  return { canvas: S.canvas, draw };
})();

// =====================================================================
// siri: スマホの中。マイク → 小さなチップ（AOP、いつも起きている）→ 合言葉っぽいときだけ本体のプロセッサへ
// =====================================================================
const siri = (() => {
  const S = stage([0, 9.5, 9], [0, 0, -.4], 40);
  // スマホの外形（大きな枠）
  const frame = edges(box(13, .25, 6.6, dimMat('#0c162b')), '#2c4c86'); frame.position.y = -.25; S.scene.add(frame);
  const mic = new THREE.Mesh(new THREE.CylinderGeometry(.35, .35, .5, 24), dimMat('#2a3f66')); mic.position.set(-5.6, .25, 1.6); S.scene.add(edges(mic, '#7fa6e6'));
  const aop = edges(box(1.3, .45, 1.3, dimMat('#16264a')), '#7fa6e6'); aop.position.set(-2.4, .22, 1.2); S.scene.add(aop);
  const aopLamp = box(.9, .06, .9, glowMat(BLUE, .8)); aopLamp.position.set(-2.4, .48, 1.2); S.scene.add(aopLamp);
  const cpu = edges(box(3.2, .6, 3.2, dimMat('#16264a')), '#4f74b3'); cpu.position.set(3.2, .3, -.6); S.scene.add(cpu);
  const cpuLamp = box(2.6, .06, 2.6, new THREE.MeshStandardMaterial({ color: '#0d1a33', emissive: BLUE, emissiveIntensity: .05 })); cpuLamp.position.set(3.2, .63, -.6); S.scene.add(cpuLamp);
  // 小さなチップの中の「ネットワーク」（点の格子。いつも少し光っている）
  const grid = [];
  for (let i = 0; i < 9; i++) { const d = sphere(.06, glowMat(BLUE, 1.2)); d.position.set(-2.8 + (i % 3) * .4, .56, .8 + Math.floor(i / 3) * .4); S.scene.add(d); grid.push(d); }
  const p1 = path([V3(-5.6, .7, 1.6), V3(-4, .9, 1.4), V3(-2.4, .7, 1.2)]);
  const p2 = path([V3(-2.4, .9, 1.2), V3(0, 1.6, .4), V3(3.2, .9, -.6)]);
  S.scene.add(p1.line, p2.line);
  const N = 14;
  const dots = Array.from({ length: N }, () => { const d = sphere(.11, glowMat(BLUE, 2.4)); S.scene.add(d); return d; });
  const key = sphere(.2, glowMat('#9cc7ff', 4)); S.scene.add(key);

  function draw(t, { L, P }) {
    const s0 = L(8);
    // 音の粒: マイクからチップへ流れ続け、チップで消える
    dots.forEach((d, i) => {
      const u = ((t - s0) * .55 + i / N) % 1;
      d.position.copy(p1.at(u)); d.position.y += .12 * Math.sin(u * 12 + i);
      d.material.opacity = 1; d.visible = t > s0 - .2;
      d.scale.setScalar(u > .85 ? lerp(1, .1, (u - .85) / .15) : 1);   // チップに入ると小さくなって消える
    });
    aopLamp.material.emissiveIntensity = .7 + .3 * Math.sin(t * 4);
    grid.forEach((g, i) => g.material.emissiveIntensity = .8 + 1.4 * Math.max(0, Math.sin(t * 6 + i * 1.7)));
    // 合言葉っぽい粒だけが、チップを通り抜けて本体へ（台本の11行目）
    const u = seg(t, P(11, .15), P(11, .65));
    key.visible = u > 0 && u < 1;
    key.position.copy(p2.at(u));
    const on = seg(t, P(11, .6), P(11, .75));
    cpuLamp.material.emissiveIntensity = .05 + 2.6 * on * (1 - .5 * seg(t, L(13) + 2, L(13) + 3));
    S.composer.render();
    return { mic: S.toPanel(V3(-5.6, -.3, 2.4)), aop: S.toPanel(V3(-2.4, 1.3, 1.2)), cpu: S.toPanel(V3(3.2, 1.4, -.6)), flow: S.toPanel(V3(-3.6, -.3, 2.6)) };
  }
  return { canvas: S.canvas, draw };
})();

// =====================================================================
// wifi: 家の中に相手のスマホ・あなたのスマホ・ルーター。外に「広告の仕組み」
// =====================================================================
const wifi = (() => {
  const S = stage([.6, 6.2, 11.5], [.4, 1, -.4], 40);
  // 家（輪郭だけ）
  const house = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(8.5, 3.4, 5.5)), new THREE.LineBasicMaterial({ color: '#36588f' }));
  house.position.set(-2.2, 1.7, 0); S.scene.add(house);
  const roof = new THREE.Group();
  const fr = makePhone(1); fr.g.position.set(-4.6, .1, .9); S.scene.add(fr.g);
  const me = makePhone(1); me.g.position.set(-.9, .1, 1.3); S.scene.add(me.g);
  const router = edges(box(1.4, .5, .9, dimMat('#16264a')), '#5b7fbf'); router.position.set(.9, .3, -1.8); S.scene.add(router);
  const rlamp = box(.9, .06, .05, glowMat(ACC, .2)); rlamp.position.set(.9, .4, -1.34); S.scene.add(rlamp);
  // 外の「広告の仕組み」
  const srv = edges(box(2.2, 3, 2, dimMat('#16264a')), '#5b7fbf'); srv.position.set(6.2, 1.5, -1.2); S.scene.add(srv);
  const slamp = box(1.5, .08, .05, glowMat(ACC, .2)); slamp.position.set(6.2, 2.2, -.18); S.scene.add(slamp);
  // Wi-Fiのつながり（光らない線）と、家の出口（ルーター → 外）
  const lf = path([V3(-4.6, .4, .9), V3(-2, 1.3, -.8), V3(.9, .7, -1.8)]); S.scene.add(lf.line);
  const lm = path([V3(-.9, .4, 1.3), V3(.1, 1.1, -.4), V3(.9, .7, -1.8)]); S.scene.add(lm.line);
  const out = path([V3(.9, .8, -1.8), V3(3.4, 2.6, -2), V3(6.2, 2.2, -1.2)]); S.scene.add(out.line);
  // 「同じ家」と推測して2台を結ぶ輪
  const tie = new THREE.Mesh(new THREE.TorusGeometry(2.4, .04, 8, 80), glowMat('#9fb8e0', 1.3)); tie.rotation.x = Math.PI / 2; tie.scale.set(1, .5, 1);
  tie.position.set(-2.75, .25, 1.1); S.scene.add(tie);
  const pk = sphere(.3, glowMat(ACC, 3.4)); S.scene.add(pk);
  const pk2 = sphere(.3, glowMat(ACC, 3.4)); S.scene.add(pk2);

  function draw(t, { L, P }) {
    const k0 = seg(t, L(46) + .2, L(46) + 1.2);
    [lf.line, lm.line, out.line].forEach(o => { o.material.transparent = true; o.material.opacity = k0; });
    house.material.transparent = true; house.material.opacity = .5 * k0;
    const kS = seg(t, P(48, .1), P(48, .3)); srv.visible = slamp.visible = kS > 0; srv.scale.setScalar(lerp(.6, 1, kS));
    const kT = seg(t, P(48, .45), P(48, .7)); tie.visible = kT > 0; tie.material.emissiveIntensity = 1.3 * kT;
    // 推測の道: 相手の検索 → ルーター → 広告の仕組み（台本49行目の前半）→ 広告があなたへ（後半）
    const u1 = seg(t, P(49, .12), P(49, .45));
    const a = u1 < .5 ? lf.at(u1 * 2) : out.at((u1 - .5) * 2);
    pk.position.copy(a); pk.visible = u1 > 0 && u1 < 1;
    fr.scrMat.emissiveIntensity = .9 * seg(t, P(49, .05), P(49, .12)) * (1 - seg(t, P(49, .5), P(49, .6)));
    slamp.material.emissiveIntensity = .2 + 3 * seg(t, P(49, .44), P(49, .5));
    const u2 = seg(t, P(49, .6), P(49, .9));
    const b = u2 < .5 ? out.at(1 - u2 * 2) : lm.at(1 - (u2 - .5) * 2);
    pk2.position.copy(b); pk2.visible = u2 > 0 && u2 < 1;
    rlamp.material.emissiveIntensity = .2 + 3 * (Math.exp(-Math.pow((u1 - .5) * 10, 2)) + Math.exp(-Math.pow((u2 - .5) * 10, 2)));
    me.scrMat.emissiveIntensity = .2 + 2.2 * seg(t, P(49, .88), P(49, .95));
    me.scrMat.emissive.set(t > P(49, .88) ? ACC : '#c9d8f2');
    S.composer.render();
    return {
      fr: S.toPanel(V3(-4.6, .2, 2.6)), me: S.toPanel(V3(-.9, .2, 3)), router: S.toPanel(V3(.9, .9, -1.8)),
      srv: S.toPanel(V3(6.2, 3.2, -1.2)), exit: S.toPanel(V3(3.6, .5, -.8)),
    };
  }
  return { canvas: S.canvas, draw };
})();

// =====================================================================
// ads: 広告のカードが次々と流れてきて、暗闇に消える。オレンジの2枚だけが手前に残る
// =====================================================================
const ads = (() => {
  const S = stage([0, 1.2, 10], [0, .6, 0], 44);
  S.scene.fog = new THREE.Fog(BG, 8, 34);
  const r = rng(7);
  const N = 90, LEN = 40;
  const cards = Array.from({ length: N }, (_, i) => {
    const m = new THREE.MeshStandardMaterial({ color: '#22355c', emissive: '#4a6aa8', emissiveIntensity: .35, transparent: true, roughness: .6 });
    const c = edges(box(.9, .62, .04, m), '#4f74b3');
    c.userData = { x: (r() - .5) * 16, y: (r() - .5) * 7 + .8, off: r() * LEN, spin: (r() - .5) * .6 };
    S.scene.add(c); return c;
  });
  // 残る2枚（チェアの広告カード）
  const keep = [makeAdCard(), makeAdCard()];
  keep.forEach(k => { k.rotation.x = Math.PI / 2; S.scene.add(k); });
  const STOP = [V3(-2.4, 1.2, 4), V3(2.5, .1, 4.2)];

  function draw(t, { L, P }) {
    const s0 = L(67), forget = seg(t, P(68, .45), P(68, .7));
    cards.forEach(c => {
      const d = c.userData;
      const z = -34 + ((t - s0) * 9 + d.off) % LEN;      // 奥から手前へ流れる
      c.position.set(d.x, d.y, z);
      c.rotation.y = d.spin;
      // 手前を通り過ぎると消える。「思い出せない」で全体が暗くなる
      c.material.opacity = clamp((4 - z) / 3) * seg(t, s0 - .3, s0 + .5) * (1 - .8 * forget);
      c.visible = z < 4;
    });
    keep.forEach((k, i) => {
      const at = P(67, .55 + i * .15);
      const u = seg(t, at, at + 1.4);
      k.visible = t > at - .1;
      k.position.copy(V3(STOP[i].x, STOP[i].y, -22).lerp(STOP[i], u));
      k.rotation.set(Math.PI / 2 - .2 + .05 * Math.sin(t * 1.5 + i), 0, .1 * (i ? -1 : 1));
      k.scale.setScalar(.85 + .1 * seg(t, P(68, .1), P(68, .3)));
    });
    S.composer.render();
    return { keep: STOP.map(p => S.toPanel(p.clone().add(V3(0, 1, 0)))) };
  }
  return { canvas: S.canvas, draw };
})();

window.G3D = { W, H, room, siri, wifi, ads, ready: true };
