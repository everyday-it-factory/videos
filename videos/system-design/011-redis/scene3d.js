// 動画011の3D場面（three.js ＋ ブルーム）。作り方の決まりは docs/3d-glow-scenes.md。
//
// - lane: アプリから命令（光の粒）が1本のレーンを流れ、実行する場所（core）で1つずつ実行され、返事（緑の粒）が手前の道でアプリへ戻る。
//         KEYS の巨大な粒で後ろが詰まり、返事も止まる
// - skip: スキップリスト。連結リストの上に「急行」の段が立ち上がり、光の点が上の段から探していく
// - fail: マスターが「書けました」と返した直後に落ち、コピー途中の書き込みが消えて、レプリカが昇格する
// 色の意味（動画の中で変えない）: 青 = ふつうの命令・正常、緑 = 返事（レスポンス）、オレンジ = 詰まる・失われる・注目
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const W = 1920, H = 1080, BG = '#070d1c';
const ACC = new THREE.Color('#E4572E'), BLUE = new THREE.Color('#3f86d6'), GRAY = new THREE.Color('#3a4560'), GREEN = new THREE.Color('#3cc47e');

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const seg = (t, a, b) => ease((t - a) / (b - a));
const lerp = (a, b, k) => a + (b - a) * k;

const glowMat = (color, k = 3) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: k, roughness: .4 });
const dimMat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: .85, metalness: .05, ...extra });

function stage(camPos, lookAt, fov = 38) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(W, H);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(BG);
  scene.fog = new THREE.Fog(BG, 26, 52);
  const cam = new THREE.PerspectiveCamera(fov, W / H, .5, 100);
  cam.position.set(...camPos); cam.lookAt(...lookAt);
  scene.add(new THREE.AmbientLight(0xffffff, .45));
  const sun = new THREE.DirectionalLight(0xbfd4ff, 1.1); sun.position.set(-6, 14, 8); scene.add(sun);
  const grid = new THREE.GridHelper(70, 70, '#1d3a6b', '#12264a'); grid.position.y = -.02; scene.add(grid);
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

// =====================================================================
// lane: 1本のレーン（行きと帰り）
//   左のアプリから青い粒（命令＝リクエスト）が奥のレーンを進み、実行する場所（core）で1つずつ実行される。
//   実行された命令は緑の小さな粒（返事＝レスポンス）になり、手前の帰り道でアプリへ戻る。
//   Redis はアプリから命令を受け取り、実行して、返事を返す（リクエスト／レスポンス）ので、行きっぱなしにしない。
//   行きと帰りを同じ道にしないのは、すれ違う粒で「1列に並んで1つずつ」が見えにくくなるため。
//   o.mode: "flow"（流れるだけ）/ "keys"（tb に巨大な粒が実行場所に入り、後ろが詰まる。その間、返事も止まる）
//           / "scan"（小分けの粒がはさまる）
//   o.t0: 流れ始めの時刻、o.speed: 速さ
// =====================================================================
const lane = (() => {
  const S = stage([0, 6.2, 15], [0, 2.4, 0]);
  const APP = -7.3, XS = -6.4, CORE = 4.6, GAP = 1.4, Y = .45, RZ = 1.9, RY = .32;
  const strip = (x0, x1, z, color, emis) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, .06, 1.1), dimMat(color, { emissive: emis, emissiveIntensity: .6 }));
    m.position.set((x0 + x1) / 2, 0, z); S.scene.add(m);
    [-.58, .58].forEach(dz => { const l = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, .04, .05), glowMat(emis === '#0d2a5c' ? '#2a5ea8' : '#2a7a55', emis === '#0d2a5c' ? 1.4 : .9)); l.position.set((x0 + x1) / 2, .05, z + dz); S.scene.add(l); });
  };
  strip(XS, CORE, 0, '#13213f', '#0d2a5c');          // 行き（奥）
  strip(XS, CORE, RZ, '#0f2220', '#0a2e22');         // 帰り（手前）
  // アプリ: 左端の箱。行きと帰りの両方の道につながる
  const app = edges(new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.2, RZ + 2), dimMat('#1c2540', { transparent: true, opacity: .7 })), '#9aa8c8');
  app.position.set(APP, 1.1, RZ / 2); S.scene.add(app);
  // 実行する場所: 行きの道から命令を受け取り、帰りの道へ返事を出すので、2本の道にまたがる奥行きにする
  const core = edges(new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.8, RZ + 2.2), dimMat('#16264a', { transparent: true, opacity: .55 })), '#7fb0ff');
  core.position.set(CORE, .9, RZ / 2); S.scene.add(core);
  const coreLamp = glowMat(BLUE.clone(), .4);
  const lamp = new THREE.Mesh(new THREE.BoxGeometry(2.2, .1, RZ + 1.8), coreLamp); lamp.position.set(CORE, 1.85, RZ / 2); S.scene.add(lamp);
  const POOL = 48;
  const dots = Array.from({ length: POOL }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(.3, 20, 14), glowMat(BLUE.clone(), 2.6)); S.scene.add(m); return m; });
  const replies = Array.from({ length: POOL }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(.2, 16, 12), glowMat(GREEN.clone(), 1.5)); S.scene.add(m); return m; });
  const giant = new THREE.Mesh(new THREE.SphereGeometry(1.05, 36, 24), glowMat(ACC.clone(), 2.8)); giant.visible = false; S.scene.add(giant);

  function draw(t, ctx, o) {
    const sp = o.speed || 5, t0 = o.t0, PRE = 2 * (CORE - XS);   // 流れ始めの時点で、行きも帰りも粒で埋まっているようにする
    const base = i => XS + sp * (t - t0) + PRE - i * GAP;          // i 番目の粒の「詰まらなければ」の位置（CORE を過ぎたら実行済み）
    let use = 0, ruse = 0, gx = null, busy = 0;
    const iHi = Math.floor((sp * (t - t0) + PRE) / GAP) + 1;         // これより後ろの粒はまだアプリから出ていない
    // KEYS: tb の時点で実行場所にいる粒の代わりに、巨大な粒が入る。そのあとは実行場所の手前で詰まる
    let hideLo = -1, hideHi = -2, m = Infinity;
    if (o.mode === "keys") {
      hideLo = Math.ceil((XS + sp * (o.tb - t0) + PRE - (CORE + 1.3)) / GAP);
      hideHi = Math.floor((XS + sp * (o.tb - t0) + PRE - (CORE - 1.3)) / GAP);
      m = hideHi + 1;
      gx = t < o.tb ? CORE - sp * (o.tb - t) : CORE;
      giant.visible = gx > XS - .3; giant.position.set(gx, 1.15, 0);
      giant.rotation.y = t; giant.material.emissiveIntensity = 2.6 + .4 * Math.sin(t * 4);
      if (t >= o.tb && t < o.te) busy = 1;
    } else giant.visible = false;
    const gate = CORE - 1.7;
    for (let i = Math.max(0, iHi - 120); i <= iHi; i++) {
      if (i >= hideLo && i <= hideHi) continue;
      let x = base(i);
      if (o.mode === "keys" && t >= o.tb && i >= m) x = Math.min(x, gate - (i - m) * .85);
      if (x < XS) continue;
      if (x < CORE) {
        if (use >= POOL) continue;
        // 行き: 命令の粒
        const d = dots[use++];
        const delay = base(i) - x;
        d.visible = true;
        const scanChunk = o.mode === "scan" && i % 3 === 1;
        d.scale.setScalar(scanChunk ? 1.25 : 1);
        d.material.color.copy(scanChunk ? ACC : BLUE).lerp(ACC, clamp(delay / 1.5));
        d.material.emissive.copy(d.material.color);
        d.material.emissiveIntensity = Math.abs(x - CORE) < 1.1 ? 4.2 : 2.4;
        d.position.set(x, Y, 0);
      } else {
        // 帰り: 実行済みの命令は、返事の粒になって手前の道をアプリへ戻る（実行場所を出た地点から左へ）
        const rx = 2 * CORE - x;
        if (rx < XS || ruse >= POOL) continue;
        const r = replies[ruse++];
        r.visible = true;
        r.material.emissiveIntensity = Math.abs(rx - CORE) < 1.1 ? 2.6 : 1.5;
        r.position.set(rx, RY, RZ);
      }
    }
    for (let k = use; k < POOL; k++) dots[k].visible = false;
    for (let k = ruse; k < POOL; k++) replies[k].visible = false;
    // 実行場所のランプ：ふつうは粒が通るたびに光る。KEYS の間はオレンジで光り続ける
    const pass = o.mode === "keys" && t >= o.tb ? 0 : Math.max(0, 1 - Math.abs(((base(0) - CORE) % GAP + GAP) % GAP - GAP / 2) / (GAP / 2));
    coreLamp.color.copy(busy ? ACC : BLUE); coreLamp.emissive.copy(coreLamp.color);
    coreLamp.emissiveIntensity = busy ? 3.2 : .6 + 2.2 * (1 - pass);
    S.composer.render();
    return { core: S.toPanel(new THREE.Vector3(CORE, 2.4, RZ / 2)), giant: S.toPanel(new THREE.Vector3(gx ?? CORE, 2.4, 0)),
             app: S.toPanel(new THREE.Vector3(APP, 2.4, RZ / 2)),
             req: S.toPanel(new THREE.Vector3(-1.2, Y + .5, 0)), res: S.toPanel(new THREE.Vector3(-1.2, RY - .3, RZ)) };
  }
  return { canvas: S.canvas, draw };
})();

// =====================================================================
// skip: スキップリスト
//   o.tb: 上の段が立ち上がり始める時刻、o.ts〜o.te: 48 を探す動き
// =====================================================================
const skip = (() => {
  const S = stage([-1.2, 5.4, 17], [-1.2, 2.3, 0]);
  const VALS = [3, 7, 12, 19, 21, 26, 30, 37, 42, 48, 55, 61];
  const LV = [1, 2, 1, 3, 1, 1, 2, 1, 4, 1, 2, 1];
  const GAPX = 1.45, X0 = -8.6, HEADX = X0 - 1.6, DY = 1.15, TOP = 4;
  const X = VALS.map((_, i) => X0 + i * GAPX);
  const nodes = [];   // { mesh, lv, i }
  const addNode = (x, lv, i, color = '#1c3466') => {
    const m = edges(new THREE.Mesh(new THREE.BoxGeometry(.9, .55, .9), dimMat(color)), lv === 1 ? '#7fb0ff' : '#ff9a7a');
    m.position.set(x, .35 + (lv - 1) * DY, 0); S.scene.add(m); nodes.push({ m, lv, i }); return m;
  };
  for (let l = 1; l <= TOP; l++) addNode(HEADX, l, -1, '#26324d');
  VALS.forEach((_, i) => { for (let l = 1; l <= LV[i]; l++) addNode(X[i], l, i); });
  // 段ごとのつなぎ（次に同じ段以上を持つ要素へ）
  const links = [];
  for (let l = 1; l <= TOP; l++) {
    const xs = [HEADX, ...X.filter((_, i) => LV[i] >= l)];
    for (let k = 0; k + 1 < xs.length; k++) {
      const len = xs[k + 1] - xs[k] - .9;
      const bar = new THREE.Mesh(new THREE.BoxGeometry(len, .06, .06), glowMat(l === 1 ? BLUE.clone() : ACC.clone(), l === 1 ? .9 : 1.2));
      bar.position.set((xs[k] + xs[k + 1]) / 2, .35 + (l - 1) * DY, 0); S.scene.add(bar); links.push({ bar, l });
    }
  }
  const ball = new THREE.Mesh(new THREE.SphereGeometry(.34, 24, 16), glowMat(ACC.clone(), 3.6)); S.scene.add(ball);
  // 48 を探す道すじ（上の段から：右へ進めるなら進む、行き過ぎるなら1段下りる）
  const TARGET = 48, path = [[HEADX, TOP]];
  let cur = -1;
  for (let l = TOP; l >= 1; l--) {
    for (;;) {
      const nx = VALS.findIndex((v, i) => i > cur && LV[i] >= l);
      if (nx >= 0 && VALS[nx] <= TARGET) { cur = nx; path.push([X[cur], l]); } else break;
    }
    if (l > 1) path.push([cur < 0 ? HEADX : X[cur], l - 1]);
  }
  const seqSteps = VALS.indexOf(TARGET) + 1;
  const targetNode = nodes.find(nd => nd.i === VALS.indexOf(TARGET) && nd.lv === 1).m;
  const targetMat = targetNode.material, foundMat = glowMat(ACC.clone(), 2.2);

  function draw(t, ctx, o) {
    // 上の段の立ち上がり（下の段から順に）
    nodes.forEach(n => { const k = n.lv === 1 ? 1 : seg(t, o.tb + (n.lv - 2) * .5, o.tb + (n.lv - 2) * .5 + .7); n.m.scale.set(1, Math.max(.001, k), 1); n.m.visible = k > .01; n.m.position.y = .35 + (n.lv - 1) * DY * k; });
    links.forEach(L => { const k = L.l === 1 ? 1 : seg(t, o.tb + (L.l - 2) * .5 + .4, o.tb + (L.l - 2) * .5 + .9); L.bar.visible = k > .01; L.bar.scale.set(Math.max(.001, k), 1, 1); });
    // 探す点
    const n = path.length - 1, u = clamp((t - o.ts) / (o.te - o.ts)) * n;
    const s = Math.min(n - 1, Math.floor(u)), f = ease(u - s);
    const a = path[s], b = path[Math.min(n, s + 1)];
    ball.visible = t > o.ts - .2;
    ball.position.set(lerp(a[0], b[0], f), .35 + (lerp(a[1], b[1], f) - 1) * DY + .55, 0);
    const steps = t < o.ts ? 0 : Math.min(n, Math.floor(u + (f > .98 ? 1 : 0)));
    const found = o.te;
    // 見つけた要素を光らせる
    targetNode.material = t > found ? foundMat : targetMat;
    S.composer.render();
    return { steps, seqSteps, vals: VALS, found, labels: X.map(x => S.toPanel(new THREE.Vector3(x, -.35, 0))) };
  }
  return { canvas: S.canvas, draw };
})();

// =====================================================================
// fail: マスターが落ちて、コピー途中の書き込みが消える
//   o.tw: 書き込みが出る、o.tok: 「書けました」、o.tc: マスターが落ちる、o.tp: レプリカが昇格
// =====================================================================
const fail = (() => {
  const S = stage([0, 10, 21], [0, 1.2, 0]);
  const box = (x, z, c = '#16264a') => { const m = edges(new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.8, 2.2), dimMat(c)), '#7fb0ff'); m.position.set(x, .9, z); S.scene.add(m); return m; };
  const client = box(-8, 0, '#1a2440');
  const master = box(-1.5, 0);
  const r1 = box(5.5, -2.6), r2 = box(5.5, 2.6);
  const lampOf = b => { const mat = glowMat(BLUE.clone(), .5); const l = new THREE.Mesh(new THREE.BoxGeometry(2.2, .1, 1.8), mat); l.position.set(b.position.x, 1.85, b.position.z); S.scene.add(l); return { l, mat }; };
  const mL = lampOf(master), r1L = lampOf(r1), r2L = lampOf(r2);
  const wdot = new THREE.Mesh(new THREE.SphereGeometry(.32, 20, 14), glowMat(BLUE.clone(), 3)); S.scene.add(wdot);
  const cdot = new THREE.Mesh(new THREE.SphereGeometry(.32, 20, 14), glowMat(BLUE.clone(), 3)); S.scene.add(cdot);

  function draw(t, ctx, o) {
    // 書き込み：クライアント → マスター
    const kw = seg(t, o.tw, o.tw + 1.1);
    wdot.visible = t > o.tw - .1 && t < o.tw + 1.25;
    wdot.position.set(lerp(-6.6, -2.9, kw), 2.4 - Math.sin(kw * Math.PI) * -.6, 0);
    // コピー：マスター → レプリカ1（ゆっくり。途中でマスターが落ちる）
    const kc = clamp((t - (o.tok + .2)) / 3.2);
    const stopAt = clamp((o.tc - (o.tok + .2)) / 3.2);
    const kk = t < o.tc ? kc : stopAt;
    cdot.visible = t > o.tok + .1 && t < o.tc + 1.1;
    cdot.position.set(lerp(-.2, 4.2, kk), 2.0 + Math.sin(kk * Math.PI) * .5, lerp(0, -2.6, kk));
    const lost = seg(t, o.tc, o.tc + .9);
    cdot.material.color.copy(BLUE).lerp(ACC, clamp(lost * 3)); cdot.material.emissive.copy(cdot.material.color);
    cdot.scale.setScalar(1 - lost * .9);
    // マスターのランプ：書き込みを受けて光る → 落ちると暗くオレンジ
    const down = t > o.tc;
    mL.mat.color.copy(down ? ACC : BLUE); mL.mat.emissive.copy(mL.mat.color);
    mL.mat.emissiveIntensity = down ? .3 + .5 * Math.max(0, Math.sin(t * 9)) * (1 - seg(t, o.tc, o.tc + 1.5)) : .5 + 2.5 * seg(t, o.tw + 1, o.tw + 1.3);
    master.material.color.set(down ? '#2a1712' : '#16264a');
    // レプリカ1の昇格：少し持ち上がって強く光る
    const up = seg(t, o.tp, o.tp + 1);
    r1.position.y = .9 + .5 * up; r1L.l.position.y = 1.85 + .5 * up;
    r1L.mat.emissiveIntensity = .5 + 3 * up;
    r2L.mat.emissiveIntensity = .5;
    S.composer.render();
    return {
      ok: S.toPanel(new THREE.Vector3(-1.5, 3.2, 0)), copy: S.toPanel(cdot.position.clone().add(new THREE.Vector3(0, .9, 0))),
      r1: S.toPanel(new THREE.Vector3(5.5, 3.4 + .5 * up, -2.6)),
      bc: S.toPanel(new THREE.Vector3(-8, -.2, 1.3)), bm: S.toPanel(new THREE.Vector3(-1.5, -.2, 1.3)), br1: S.toPanel(new THREE.Vector3(5.5, -.2, -1.3)), br2: S.toPanel(new THREE.Vector3(5.5, -.2, 3.9)),
    };
  }
  return { canvas: S.canvas, draw };
})();

window.G3D = { W, H, lane, skip, fail, ready: true };
