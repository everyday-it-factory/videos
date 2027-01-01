// 動画b008 AIはどうやって社内の資料で答える？ の3D場面（three.js）。作り方の決まりは docs/3d-scenes.md
//
// fetch: 質問に近いかけらを取ってきて、AIのモデルの机に運ぶ（第3章、セリフ32〜35）
//   床の左に置き場（緑の平たい台）。台の上にかけら（白い板）が20枚、意味の位置に散らばって置いてある。
//   セリフ32: 上から質問（オレンジの板）が降りてきて、台の上に止まる。オレンジの輪が広がり、近い3枚が青く光って浮かぶ。
//   ほかのかけらは灰色に沈む。セリフ35: 浮かんだ3枚と質問が、右のAIのモデルの前へ運ばれ、モデルが光る。
//   かけらの位置は説明のために作ったもの（scene.html の画面に注記を出す）。本物は1024などの向きの中での近さ
import * as THREE from 'three';
import { W, H, ACC, BLUE, TYPE, isoStage, part, tone } from '../../../tools/scene-parts/parts3d.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const seg = (t, a, b) => ease((t - a) / (b - a));
const lerp = (a, b, k) => a + (b - a) * k;
function rng(seed) { return () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; }; }

const fetch_ = (() => {
  const S = isoStage({ center: [-1.2, 2.0, .3], halfWidth: 10.2 });
  // 置き場の台
  const PC = [-4.2, 0, .2], PW = 9.0, PD = 6.4;
  const plate = new THREE.Mesh(new THREE.BoxGeometry(PW, .2, PD), new THREE.MeshStandardMaterial({ color: tone(TYPE.db.c, .82), roughness: .9 }));
  plate.position.set(PC[0], .1, PC[2]); plate.receiveShadow = true; S.scene.add(plate);
  // かけら20枚（位置は例。質問の近くに3枚、ほかは散らばる）
  const Q = [-3.6, .2, .7];
  const r = rng(8);
  const pos = [[-3.0, 1.4], [-4.5, .2], [-2.6, -.3]];   // 近い3枚（質問からの相対位置ではなく、台の上の x, z）
  // 置ける場所がなくなっても止まらないように、試す回数に上限を付け、離す幅を少しずつ狭める
  for (let n = 0, gap = 1.2; pos.length < 20 && n < 20000; n++) {
    if (n % 2000 === 1999) gap *= .92;
    const x = PC[0] - PW / 2 + .7 + r() * (PW - 1.4), z = PC[2] - PD / 2 + .6 + r() * (PD - 1.2);
    if (Math.hypot(x - Q[0], z - Q[2]) < 2.3) continue;
    if (pos.some(([a, b]) => Math.hypot(a - x, b - z) < gap)) continue;
    pos.push([x, z]);
  }
  const white = new THREE.Color('#ffffff'), gray = new THREE.Color('#CBD5E1'), blue = tone(BLUE, .62);
  const tiles = pos.map(([x, z], i) => {
    const m = new THREE.MeshStandardMaterial({ color: white.clone(), roughness: .6 });
    const b = new THREE.Mesh(new THREE.BoxGeometry(.9, .1, .62), m);
    b.add(new THREE.LineSegments(new THREE.EdgesGeometry(b.geometry), new THREE.LineBasicMaterial({ color: '#1F2937', transparent: true, opacity: .6 })));
    b.position.set(x, .26, z); b.rotation.y = (r() - .5) * .6; b.castShadow = true; S.scene.add(b);
    return { b, m, x, z, near: i < 3 };
  });
  // 質問（オレンジの板）と、広がる輪
  const qm = new THREE.Mesh(new THREE.BoxGeometry(1.0, .14, .7), new THREE.MeshStandardMaterial({ color: ACC, roughness: .5 }));
  qm.castShadow = true; S.scene.add(qm);
  const ring = new THREE.Mesh(new THREE.RingGeometry(.92, 1, 64), new THREE.MeshBasicMaterial({ color: ACC, transparent: true, side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2; ring.position.set(Q[0], .22, Q[2]); S.scene.add(ring);
  // AIのモデルと机
  const M = part('model'); M.g.position.set(5.2, 0, -.6); S.scene.add(M.g);
  const desk = new THREE.Mesh(new THREE.BoxGeometry(3.6, .5, 1.5), new THREE.MeshStandardMaterial({ color: '#FDF3DC', roughness: .9 }));
  desk.position.set(4.8, .25, 1.5); desk.castShadow = desk.receiveShadow = true; S.scene.add(desk);
  const slot = i => [3.4 + i * .95, .6, 1.5];   // 机の上の置き場所（3枚＋質問）
  S.scene.add(new THREE.AmbientLight('#ffffff', 1.0));   // b007 と同じ明るさ（床と背景が灰色に沈まないように）

  function draw(t, { L, E, P }) {
    const fly = seg(t, L(35) + .2, P(35, .6));
    const pick = seg(t, P(32, .6), P(32, .85));
    tiles.forEach((o, i) => {
      const k = seg(t, L(32) + .1 + i * .03, L(32) + .4 + i * .03);
      o.b.scale.setScalar(Math.max(.001, k));
      if (o.near) {
        const n = tiles.filter(x => x.near).indexOf(o), s = slot(n);
        const up = lerp(.26, 1.5, pick);
        o.b.position.set(lerp(o.x, s[0], fly), lerp(up, s[1], fly) + Math.sin(fly * Math.PI) * 1.6, lerp(o.z, s[2], fly));
        o.m.color.copy(white).lerp(blue, pick);
      } else {
        o.m.color.copy(white).lerp(gray, pick);
      }
    });
    const drop = seg(t, P(32, .18), P(32, .36)), s3 = slot(3);
    qm.visible = drop > .01;
    qm.position.set(lerp(Q[0], s3[0], fly), lerp(6, .32, drop) + (lerp(0, s3[1] - .32, fly)) + Math.sin(fly * Math.PI) * 1.6, lerp(Q[2], s3[2], fly));
    const rk = seg(t, P(32, .4), P(32, .75));
    ring.visible = rk > .01 && fly < .2;
    ring.scale.setScalar(Math.max(.01, rk * 2.4)); ring.material.opacity = .9 * (1 - fly * 5);
    const mf = seg(t, P(35, .55), P(35, .75));
    M.flash(mf);
    S.render();
    const Pp = S.toPanel(qm.position.clone().add(new THREE.Vector3(0, .5, 0)));
    return { tags: [
      { pos: Pp, op: drop },
      { pos: S.toPanel(new THREE.Vector3(PC[0] - 2.4, .3, PC[2] + PD / 2)), op: seg(t, L(32) + .3, L(32) + .7) },
      { pos: S.toPanel(new THREE.Vector3(5.2, M.top + .2, -.6)), op: seg(t, L(32) + .5, L(32) + .9), hl: mf > .5 },
    ] };
  }
  return { canvas: S.canvas, draw };
})();

window.G3D = { W, H, fetch: fetch_, ready: true };
