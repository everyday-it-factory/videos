// 動画008の3D場面（three.js ＋ ブルーム）。作り方の決まりは docs/3d-glow-scenes.md。
//
// 色の意味（動画全体で同じ）: 青 = 正常なサーバー、オレンジ = 過負荷・欠陥が出たサーバー、白っぽい灰色 = 通信の粒
//
// - fleet: 床にゲートウェイのサーバーが並ぶ。上から通信の粒が降ってくる。
//     mode "cascade"（第3章）: 1台が倒れ、その分の粒が隣へ回り、隣も倒れて……と波のように広がる。2割ほどが残る
//     mode "recover"（第6章）: ほとんど倒れた状態から、まとまりごとに一斉に青く戻る
// - herd: 倒れたサーバーの前に、待っていた通信の粒が雲のようにたまる。1台が戻ると粒が一斉に殺到して、また倒れる（第5章）
//
// 動きはすべて t（秒）とセリフの時刻（ctx.L / ctx.E / ctx.P）から計算する。乱数は種を決めた rng を使う
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const W = 1920, H = 1080, BG = '#070d1c';
const ACC = new THREE.Color('#E4572E'), BLUE = new THREE.Color('#3f86d6'), DEAD = new THREE.Color('#1a2338'), PKT = new THREE.Color('#dfe6f2');

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const seg = (t, a, b) => ease((t - a) / (b - a));
const lin = (t, a, b) => clamp((t - a) / (b - a));
function rng(seed) { return () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; }; }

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
  const cam = new THREE.PerspectiveCamera(fov, W / H, 1, 100);
  cam.position.set(...camPos); cam.lookAt(...lookAt);
  scene.add(new THREE.AmbientLight(0xffffff, .45));
  const sun = new THREE.DirectionalLight(0xbfd4ff, 1.1); sun.position.set(-6, 14, 8); scene.add(sun);
  const grid = new THREE.GridHelper(70, 70, '#1d3a6b', '#12264a'); grid.position.y = .01; scene.add(grid);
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
// サーバー1台: 暗い箱 ＋ 上面のランプ（色と明るさで状態を表す）
function server(scene, x, z, w = 1.3, h = 1.1) {
  const body = edges(new THREE.Mesh(new THREE.BoxGeometry(w, h, w), dimMat('#142341')));
  body.position.set(x, h / 2, z); scene.add(body);
  const lamp = glowMat(BLUE.clone(), 1.1);
  const top = new THREE.Mesh(new THREE.BoxGeometry(w * .8, .1, w * .8), lamp);
  top.position.set(x, h + .06, z); scene.add(top);
  return { x, z, y: h, body, top, lamp };
}
// 状態 → ランプの色と明るさ。s: 0=正常(青) 1=過負荷(オレンジ) 2=停止(暗い)
function setLamp(sv, color, k) { sv.lamp.color.copy(color); sv.lamp.emissive.copy(color); sv.lamp.emissiveIntensity = k; }

// =====================================================================
// fleet: サーバーの列（第3章の連鎖・第6章の復旧）
// =====================================================================
const fleet = (() => {
  const S = stage([0, 12.5, 14], [0, -1.2, -2.4], 40);
  const COLS = 9, ROWS = 4, GX = 2.3, GZ = 2.5;
  const svs = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++)
    svs.push(server(S.scene, (c - (COLS - 1) / 2) * GX, (r - (ROWS - 1) / 2) * GZ - 1));
  const N = svs.length;
  // 連鎖の順番: 手前の左寄りの1台から広がる。距離に少しゆらぎを足す。2割ほどは最後まで残る
  const R = rng(81);
  const origin = 28;                               // 最初に倒れる台（手前の列の左寄り）
  const dist = svs.map(s => Math.hypot(s.x - svs[origin].x, (s.z - svs[origin].z) * 1.1) + R() * 1.6);
  dist[origin] = 0;
  const maxD = Math.max(...dist);
  const R2 = rng(13);
  const survivor = svs.map((s, i) => i !== origin && R2() < .19);
  // 復旧のまとまり: 横に3つの地域（左・中・右）
  const zone = svs.map(s => s.x < -3.2 ? 0 : s.x < 3.2 ? 1 : 2);

  // 通信の粒（上から降ってきて、生きているサーバーに入る）
  const NP = 150;
  const pMat = glowMat(PKT.clone(), .75);
  const pGeo = new THREE.SphereGeometry(.07, 10, 8);
  const pkts = []; const R3 = rng(5);
  for (let i = 0; i < NP; i++) { const m = new THREE.Mesh(pGeo, pMat); S.scene.add(m); pkts.push({ m, home: Math.floor(R3() * N), ph: R3(), sp: .55 + R3() * .5, jx: (R3() - .5) * .5, jz: (R3() - .5) * .5 }); }

  // 倒れた台の通信を、生きている一番近い台へ回す
  function nearestAlive(i, alive) {
    let best = -1, bd = 1e9;
    for (let j = 0; j < N; j++) if (alive[j] && j !== i) { const d = Math.hypot(svs[j].x - svs[i].x, svs[j].z - svs[i].z); if (d < bd) { bd = d; best = j; } }
    return best;
  }

  function draw(t, { L, E, P }, mode = 'cascade') {
    // 各台の「倒れる時刻 td」と「戻る時刻 tr」
    let td, tr;
    if (mode === 'cascade') {
      const s0 = L(52) + .9, s1 = L(54) - .2;
      td = svs.map((s, i) => survivor[i] ? Infinity : s0 + (s1 - s0) * dist[i] / maxD);
      tr = svs.map(() => Infinity);
    } else {
      td = svs.map((s, i) => survivor[i] ? Infinity : -1e9);
      const batch = [L(121) + .3, P(121, .55), L(122) + .2];
      tr = svs.map((s, i) => batch[zone[i]] + (i % 3) * .08);
    }
    const alive = svs.map((s, i) => !(t >= td[i] && t < tr[i]));
    // 倒れる直前の過負荷（オレンジ）、倒れたあと（暗い）、戻った直後（明るい青）
    svs.forEach((s, i) => {
      const pre = td[i] - .9;
      if (t >= tr[i]) { const k = seg(t, tr[i], tr[i] + .5); setLamp(s, BLUE, 1.1 + 2 * (1 - lin(t, tr[i] + .3, tr[i] + 1.6))); s.top.scale.setScalar(.6 + .4 * k); }
      else if (t >= td[i]) { const k = lin(t, td[i], td[i] + .5); const c = ACC.clone().lerp(DEAD, k); setLamp(s, c, 2.6 * (1 - k) + .05); s.top.scale.setScalar(1); }
      else if (t >= pre) { const k = lin(t, pre, td[i]); const c = BLUE.clone().lerp(ACC, k); setLamp(s, c, 1.1 + 1.6 * k + .5 * Math.sin(t * 18) * k); s.top.scale.setScalar(1); }
      else { setLamp(s, BLUE, 1.1 + .2 * Math.sin(t * 2.2 + i)); s.top.scale.setScalar(1); }
    });
    // 粒: 上空から自分の台へ降りる。自分の台が倒れていたら、近くの生きている台へ横に流れていく
    pkts.forEach((p, k) => {
      const u = (t * p.sp * .7 + p.ph) % 1;
      let dst = p.home, moved = false;
      if (!alive[dst]) { const a = nearestAlive(dst, alive); if (a >= 0) { dst = a; moved = true; } else { p.m.visible = false; return; } }
      const from = svs[p.home], to = svs[dst];
      // 降りる途中で、倒れた台の上から生きている台へ寄っていく（流れ込む様子が見える）
      const side = moved ? ease(clamp(u * 1.6 - .2)) : 0;
      const x = from.x + (to.x - from.x) * side + p.jx * (1 - u), z = from.z + (to.z - from.z) * side + p.jz * (1 - u);
      p.m.position.set(x, 7.5 - 6.2 * u, z);
      p.m.visible = true;
      const s = .8 + .6 * (1 - u); p.m.scale.setScalar(s);
    });
    S.composer.render();
    return { alive: alive.filter(Boolean).length / N };
  }
  return { canvas: S.canvas, draw };
})();

// =====================================================================
// herd: 戻ったサーバーに、待っていた粒が一斉に殺到する（第5章）
// =====================================================================
const herd = (() => {
  const S = stage([0, 9.5, 14], [0, .6, -.6], 38);
  const XS = [-5, -2.5, 0, 2.5, 5];
  const svs = XS.map(x => server(S.scene, x, -3.2, 1.7, 1.5));
  const NP = 300;
  const pMat = glowMat(PKT.clone(), .7);
  const pGeo = new THREE.SphereGeometry(.075, 10, 8);
  const R = rng(29);
  const pk = [];
  for (let i = 0; i < NP; i++) {
    const m = new THREE.Mesh(pGeo, pMat); S.scene.add(m);
    // 雲の中の位置（サーバーの手前、横に広い楕円体）
    const a = R() * Math.PI * 2, rr = Math.sqrt(R()), h = R();
    pk.push({ m, cx: Math.cos(a) * rr * 7.5, cz: 3.2 + Math.sin(a) * rr * 1.8, cy: .35 + h * 1.3, ph: R() * 6.28, sp: .4 + R() * .6, born: R(), tgt: R() < .55 ? 2 : (R() < .5 ? 1 : 3) });
  }
  // 戻ろうとする台と時刻（セリフ78の頭と、79のあと）
  function draw(t, { L, E, P }) {
    const tries = [{ i: 2, t0: L(78) + .2 }, { i: 1, t0: L(79) + .4 }];
    svs.forEach(s => setLamp(s, DEAD, .05));
    // 雲は、セリフ77の間にだんだん濃くなる（待っている通信が増える）
    const grow = seg(t, L(77) + .2, E(77));
    let rush = [];
    tries.forEach(tr => {
      const on = t - tr.t0;
      const s = svs[tr.i];
      if (on >= 0 && on < .6) setLamp(s, BLUE, 1.6 + 3 * seg(on, 0, .3));
      else if (on >= .6 && on < 1.5) { const k = lin(on, .6, 1.5); setLamp(s, BLUE.clone().lerp(ACC, k), 3.2 + .8 * Math.sin(on * 30)); }
      else if (on >= 1.5 && on < 2.1) { const k = lin(on, 1.5, 2.1); setLamp(s, ACC.clone().lerp(DEAD, k), 3 * (1 - k) + .05); }
      rush.push({ s, k: on < .35 ? 0 : on < 1.3 ? ease((on - .35) / .95) : on < 2.4 ? 1 - ease((on - 1.3) / 1.1) : 0 });
    });
    pk.forEach((p, k) => {
      const vis = p.born < .35 + .65 * grow;
      p.m.visible = vis && t > L(77) - .2;
      if (!p.m.visible) return;
      // 雲の中でゆっくり揺れる
      let x = p.cx + Math.sin(t * p.sp + p.ph) * .35, y = p.cy + Math.sin(t * p.sp * 1.3 + p.ph) * .25, z = p.cz + Math.cos(t * p.sp + p.ph) * .3;
      // 殺到: いま戻ろうとしている台へ吸い寄せられる（ほぼ全部の粒）
      rush.forEach(r => {
        if (r.k <= 0) return;
        const kk = clamp(r.k * (1.15 - p.born * .3));
        const tx = r.s.x + Math.sin(p.ph * 3) * .45, ty = r.s.y + .3 + Math.cos(p.ph * 5) * .3, tz = r.s.z + .9 + Math.sin(p.ph) * .3;
        x += (tx - x) * kk; y += (ty - y) * kk; z += (tz - z) * kk;
      });
      p.m.position.set(x, y, z);
    });
    S.composer.render();
    return { srv: svs.map(s => S.toPanel(new THREE.Vector3(s.x, s.y + 1.2, s.z))) };
  }
  return { canvas: S.canvas, draw };
})();

window.G3D = { W, H, fleet, herd, ready: true };
