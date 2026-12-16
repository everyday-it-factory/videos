// 動画007の3D場面（three.js ＋ ブルーム）。作り方の決まりは docs/3d-glow-scenes.md。
//
// - kiosk : 番号札の窓口（第3章）。訪問者の粒が列になって窓口の前を通り、1人ずつ番号札を受け取る。
//           1,000,000番の札だけオレンジに光る
// - winner: 当選の表（第5章）。サーバーCが落ちても、サーバーBの1,000,003番が表の「1回目」の枠に入る。
//           あとから来たサーバーAの1,000,005番は、枠が埋まっているので弾かれる
// 色の意味（動画の中で変えない）: オレンジ = キリ番・当選、青 = 番号・カウンター、灰色 = ふつうの訪問者
// 動きはすべて t から計算する（同じ t なら毎回同じ絵）。文字は scene.html 側のHTMLで重ねる
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const W = 1920, H = 1080, BG = '#070d1c';
const ACC = '#E4572E', BLUE = '#2F6FB0', BLUE_L = '#5b9be0';

// ---------- 小道具 ----------
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const seg = (t, a, b) => ease((t - a) / (b - a));
const lerp = (a, b, k) => a + (b - a) * k;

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
  const cam = new THREE.PerspectiveCamera(38, W / H, 1, 100);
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

// =====================================================================
// kiosk: 番号札の窓口
// =====================================================================
// 訪問者 k（整数）は、時刻 tk = tHit + k / RATE に窓口の前（x=0）を通り、番号 1,000,000 + k の札を受け取る
const RATE = .75, SPEED = 2.2;   // 1秒に1.6人、歩く速さ（1秒あたりの3D単位）
const kiosk = (() => {
  const S = stage([0, 4.6, 10.5], [0, 1.5, 0]);
  const body = edges(new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.0, 1.8), dimMat('#16264a')));
  body.position.set(0, 1.5, -.6); S.scene.add(body);
  const lampMat = glowMat(BLUE_L, 1.2);
  const lamp = new THREE.Mesh(new THREE.BoxGeometry(2.0, .5, .1), lampMat);
  lamp.position.set(0, 2.4, .33); S.scene.add(lamp);
  const slotMat = glowMat(BLUE_L, .8);
  const slot = new THREE.Mesh(new THREE.BoxGeometry(1.2, .12, .2), slotMat);
  slot.position.set(0, 1.3, .35); S.scene.add(slot);
  // 通り道（窓口の前）
  const path = new THREE.Mesh(new THREE.PlaneGeometry(22, 1.2), new THREE.MeshBasicMaterial({ color: '#0f1f3d', polygonOffset: true, polygonOffsetFactor: 1 }));
  path.rotation.x = -Math.PI / 2; path.position.set(0, .005, 2.0); S.scene.add(path);

  const N = 24;   // 粒の使い回し
  const visGeo = new THREE.SphereGeometry(.34, 20, 14);
  const visMat = dimMat('#9aa7bd', { emissive: '#9aa7bd', emissiveIntensity: .25 });
  const tkGeo = new THREE.BoxGeometry(.62, .36, .08);
  const people = [...Array(N)].map(() => {
    const v = new THREE.Mesh(visGeo, visMat); S.scene.add(v);
    const tk = new THREE.Mesh(tkGeo, glowMat(BLUE_L, 2.2)); S.scene.add(tk);
    return { v, tk };
  });

  function draw(t, { tHit, t0 }) {
    // いま窓口の前にいる人の番号 k0（tk がいちばん近い人）
    const kNow = Math.floor((t - tHit) * RATE);
    people.forEach((p, j) => {
      const k = kNow - 12 + j;                       // 窓口の前後にいる人を順に割り当てる
      const tk = tHit + k / RATE;
      const x = (t - tk) * SPEED;                    // 窓口の前で x=0
      const vis = x > -11 && x < 11 && tk > t0 - 3;  // 場面の始まりより前に通った人は出さない
      p.v.visible = vis; p.tk.visible = vis && x > 0;
      const bob = Math.abs(Math.sin((t - tk) * 5)) * .12;
      p.v.position.set(x, .36 + bob, 2.0);
      // 札は窓口から出て、受け取った人の頭の上へ
      const g = seg(x, 0, .9);
      p.tk.position.set(lerp(0, x, g), lerp(1.3, 1.25 + bob, g), lerp(.4, 2.0, g));
      const isHit = k === 0;
      p.tk.material.color.set(isHit ? ACC : BLUE_L); p.tk.material.emissive.set(isHit ? ACC : BLUE_L);
      p.tk.material.emissiveIntensity = isHit ? 3.2 + 1.5 * Math.max(0, 1 - Math.abs(t - tHit) / 1.5) : 2.0;
      p.tk.scale.setScalar(isHit ? 1.35 : 1);
      p.k = k; p.x = x;
    });
    // 札を出す瞬間に窓口が光る
    const ph = ((t - tHit) * RATE) % 1, flash = Math.max(0, 1 - (ph < 0 ? ph + 1 : ph) * 3);
    lampMat.emissiveIntensity = 1.2 + 1.8 * flash;
    slotMat.emissiveIntensity = .8 + 2.5 * flash;
    const hitNear = Math.max(0, 1 - Math.abs(t - tHit) / 1.2);
    lampMat.emissive.set(hitNear > .2 ? ACC : BLUE_L); lampMat.color.set(hitNear > .2 ? ACC : BLUE_L);
    S.composer.render();
    // 札の上に番号を出す（窓口から右に出た人のうち、近い順に4人）
    const tags = people.filter(p => p.tk.visible && p.x < 7.5).sort((a, b) => a.x - b.x).slice(0, 3)
      .map(p => ({ n: 1000000 + p.k, hit: p.k === 0, pos: S.toPanel(p.tk.position.clone().add(new THREE.Vector3(0, .45, 0))) }));
    return { tags, kiosk: S.toPanel(new THREE.Vector3(0, 3.3, -.6)), n: 1000000 + kNow };
  }
  return { canvas: S.canvas, draw };
})();

// =====================================================================
// winner: 当選の表
// =====================================================================
const winner = (() => {
  const S = stage([0, 10.5, 15], [-.5, .4, .4]);
  const SX = [-7, -3.8, -.6];   // サーバーは奥に横一列（A・B・C）
  const servers = SX.map(x => {
    const z = -2.5;
    const m = edges(new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.6, 1.8), dimMat('#16264a')));
    m.position.set(x, .8, z); S.scene.add(m);
    const lm = glowMat(BLUE_L, 1.4);
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(1.8, .1, 1.3), lm); lamp.position.set(x, 1.66, z); S.scene.add(lamp);
    return { m, lm, lamp };
  });
  // 当選の表: 3つの枠（1回目・2回目・3回目）
  const base = edges(new THREE.Mesh(new THREE.BoxGeometry(3.0, .3, 7.2), dimMat('#111d36')), '#3d5f99');
  base.position.set(5.5, .15, .6); S.scene.add(base);
  const slots = [-1.6, .6, 2.8].map(z => {
    const mat = dimMat('#1c2f55', { emissive: '#1c2f55', emissiveIntensity: .3 });
    const s = edges(new THREE.Mesh(new THREE.BoxGeometry(2.4, .2, 1.8), mat), '#5b7fbf');
    s.position.set(5.5, .42, z); S.scene.add(s);
    return { s, mat };
  });
  const dotGeo = new THREE.SphereGeometry(.36, 20, 14);
  const d1 = new THREE.Mesh(dotGeo, glowMat(BLUE_L, 3)); S.scene.add(d1);
  const d2 = new THREE.Mesh(dotGeo, glowMat(BLUE_L, 3)); S.scene.add(d2);
  const arc = (a, b, k, h) => new THREE.Vector3(lerp(a.x, b.x, k), lerp(a.y, b.y, k) + Math.sin(Math.PI * k) * h, lerp(a.z, b.z, k));

  // ev = { down, go1, hit1, go2, hit2 }（秒）
  function draw(t, ev) {
    // サーバーC（いちばん手前）が赤く光って消える
    const dn = seg(t, ev.down, ev.down + .6);
    const C = servers[2];
    C.lm.color.set(dn > .05 ? ACC : BLUE_L); C.lm.emissive.set(dn > .05 ? '#ff2a1a' : BLUE_L);
    C.lm.emissiveIntensity = dn < .05 ? 1.4 : (dn < 1 ? 3 * (1 - dn) + .1 : 0);
    C.m.material.opacity = 1 - .7 * dn; C.m.material.transparent = true;
    servers[0].lm.emissiveIntensity = 1.4 + 1.5 * Math.max(0, 1 - Math.abs(t - ev.go2) * 2);
    servers[1].lm.emissiveIntensity = 1.4 + 1.5 * Math.max(0, 1 - Math.abs(t - ev.go1) * 2);
    // 1,000,003番（サーバーB）→ 1回目の枠に入る
    const fromB = new THREE.Vector3(SX[1], 2.1, -2.5), fromA = new THREE.Vector3(SX[0], 2.1, -2.5), to = new THREE.Vector3(5.5, .9, -1.6);
    const k1 = seg(t, ev.go1, ev.hit1);
    d1.visible = t > ev.go1 - .05 && t < ev.hit1 + .25;
    d1.position.copy(arc(fromB, to, k1, 2.2));
    d1.scale.setScalar(t > ev.hit1 ? 1 - seg(t, ev.hit1, ev.hit1 + .25) : 1);
    const won = seg(t, ev.hit1, ev.hit1 + .4);
    const sl = slots[0];
    sl.mat.color.set(won > .01 ? ACC : '#1c2f55'); sl.mat.emissive.set(won > .01 ? ACC : '#1c2f55');
    sl.mat.emissiveIntensity = won > .01 ? .3 + 2.4 * won + 1.2 * Math.max(0, 1 - Math.abs(t - ev.hit2) * 2.5) : .3;
    // 1,000,005番（サーバーA）→ 枠に当たって弾かれ、灰色になって落ちる
    const k2 = seg(t, ev.go2, ev.hit2);
    d2.visible = t > ev.go2 - .05;
    if (t < ev.hit2) d2.position.copy(arc(fromA, to, k2, 2.6));
    else {
      const u = clamp((t - ev.hit2) / 1.4);
      d2.position.set(lerp(5.5, 2.6, u), .9 + Math.sin(Math.PI * Math.min(1, u * 1.2)) * 1.6 - u * .5, lerp(-1.6, .4, u));
    }
    const rej = seg(t, ev.hit2, ev.hit2 + .3);
    d2.material.color.set(rej > .01 ? '#6b7280' : BLUE_L); d2.material.emissive.set(rej > .01 ? '#6b7280' : BLUE_L);
    d2.material.emissiveIntensity = rej > .01 ? .25 : 3;
    S.composer.render();
    const P = v => S.toPanel(v);
    return {
      servers: SX.map(x => P(new THREE.Vector3(x, 2.0, -2.5))),
      slots: slots.map(s => P(s.s.position.clone().add(new THREE.Vector3(0, .3, 0)))),
      table: P(new THREE.Vector3(5.5, .2, 4.4)),
      d1: P(d1.position.clone().add(new THREE.Vector3(0, .55, 0))), d2: P(d2.position.clone().add(new THREE.Vector3(0, .55, 0))),
    };
  }
  return { canvas: S.canvas, draw };
})();

window.G3D = { W, H, kiosk, winner, ready: true };
