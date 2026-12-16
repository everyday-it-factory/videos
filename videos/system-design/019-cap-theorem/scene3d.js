// 動画019（CAP定理と結果整合性）の3D場面。作り方の決まりは docs/3d-scenes.md
//
// - 見た目は「明るい背景の立体」。部品は共通の部品 tools/scene-parts/parts3d.js を使う（端末・サーバー・データベース）
// - 文字は3Dの中に描かず、scene.html 側のHTMLで重ねる。3Dの点の画面上の位置は toPanel() で求めて返す
// - 色の意味（2Dと同じ）: 青 = 読み込み（いいね数を見る）、オレンジ = いいね（書き込み）・詰まった・切れた
// - pile: 1秒290万回の読み込みが、ただ1つのデータベースに集まってあふれ、最後にデータベースが止まる（セリフ34〜41）
// - split: 東京と米国の回線が切れる。東京で押したいいねは米国に届かず、米国で数を聞かれたデータベースは「待つか、古い数を返すか」（セリフ83〜93）
import * as THREE from 'three';
import { W, H, ACC, BLUE, isoStage, part, wire, packet } from '../../../tools/scene-parts/parts3d.js';

// ---------- 小道具 ----------
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const seg = (t, a, b) => ease((t - a) / (b - a));
const lin = (t, a, b) => clamp((t - a) / (b - a));
const pulse = (t, at, w = .5) => Math.max(0, 1 - Math.abs(t - at) / w);
const lerp = (a, b, k) => a + (b - a) * k;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const GRAY = '#9CA3AF';
const matOf = c => new THREE.MeshStandardMaterial({ color: c, roughness: .45 });
// 部品の本体の色をまとめて変える（k = 0 で元の色、1 で c）
function tintOf(g) {
  const ms = [];
  g.traverse(o => { if (o.isMesh) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if (!ms.includes(m)) ms.push(m); }); });
  const base = ms.map(m => m.color.clone());
  return (c, k) => ms.forEach((m, i) => m.color.copy(base[i]).lerp(new THREE.Color(c), clamp(k)));
}

// =====================================================================
// pile: 読み込みの粒が、ただ1つのデータベースの前にたまってあふれ、データベースが止まる
//   粒の動きは「決まった計算」で前もって全部求める（同じ t なら毎回同じ絵）
//   - 粒 i がサーバーを出る間隔は、セリフ34から40にかけて 0.9秒 → 0.2秒へ縮む（読み込みがどんどん増える）。そのあとは0.14秒
//   - データベースは 1つ 0.5秒で片付ける。列に並べるのは13個まで。それ以上はあふれて落ちる
//   - セリフ41の頭でデータベースが止まる（灰色）。片付かなくなるので、あとの粒は全部あふれる
// =====================================================================
const pile = (() => {
  const S = isoStage({ center: [-2.6, 2.2, .4], halfWidth: 10.6 });
  S.scene.add(new THREE.AmbientLight('#ffffff', 1.5));
  const X = { srv: V3(-6.5, 0, 0), db: V3(4.5, 0, 0) };
  const P = { srv: part('server'), db: part('db') };
  for (const k in P) { P[k].g.position.copy(X[k]); S.scene.add(P[k].g); }
  // 利用者の端末（左に3台。実際は世界中に何億台）
  const DEV = [V3(-11.6, 0, -2.6), V3(-11.6, 0, 0), V3(-11.6, 0, 2.6)];
  const devs = DEV.map(p => { const d = part('device'); d.g.position.copy(p); S.scene.add(d.g); return d; });
  const devWires = DEV.map(p => wire(S.scene, p, X.srv, { gap: 1.1 }));
  const devDots = DEV.map(() => packet(S.scene, BLUE, .2));
  // 粒が並ぶ台（サーバーとデータベースの間の細い板）
  const plank = new THREE.Mesh(new THREE.BoxGeometry(8.6, .5, 1.1), new THREE.MeshStandardMaterial({ color: '#E2E8F0', roughness: .9 }));
  plank.position.set(-.85, .25, 0); plank.castShadow = true; plank.receiveShadow = true; S.scene.add(plank);
  const Y = .5 + .24;
  const START = -5.4, FRONT = 3.25, GAP = .62, CAP = 13, SPEED = 7, DP = .5;
  const NMAX = 420;
  const mBlue = matOf(BLUE), mAcc = matOf(ACC);
  const balls = [...Array(NMAX)].map(() => { const s = new THREE.Mesh(new THREE.SphereGeometry(.24, 16, 12), mBlue); s.visible = false; S.scene.add(s); return s; });
  const dbTint = tintOf(P.db.g);

  let simKey = null, sim = null;
  function simulate(t0, tFull, t1, tDead) {
    const a = [];
    for (let i = 0, x = t0; x < t1 && i < NMAX; i++) { a.push(x); x += x < tFull ? lerp(.9, .2, lin(x, t0, tFull)) : .14; }
    const out = a.map(ai => ({ a: ai, arr: ai + (FRONT - CAP * GAP - START) / SPEED, over: false, c: Infinity }));
    const acc = [];
    let last = -Infinity;
    for (const o of out) {
      const inSys = acc.filter(p => p.c > o.arr).length;
      if (inSys >= CAP) { o.over = true; continue; }
      const c = Math.max(o.a + (FRONT - inSys * GAP - START) / SPEED, last) + DP;   // 自分の場所に着き、前が片付いてから、自分の番
      o.c = c > tDead ? Infinity : c;   // データベースが止まったあとは、片付かない
      last = o.c; acc.push(o);
    }
    return { out, acc };
  }

  function draw(t, { L, E }) {
    const t0 = L(34) + .6, tFull = L(40), tDead = L(41), t1 = E(41) + 1;
    const key = [t0, tFull, tDead, t1].join(':');
    if (key !== simKey) { sim = simulate(t0, tFull, t1, tDead); simKey = key; }
    let inSys = 0;
    sim.out.forEach((o, i) => {
      const s = balls[i];
      if (t < o.a) { s.visible = false; return; }
      s.visible = true; s.scale.setScalar(1);
      if (!o.over) {
        s.material = mBlue;
        if (t >= o.c) {   // 片付いた: データベースへ吸い込まれる
          const k = lin(t, o.c, o.c + .3); s.visible = k < 1;
          s.position.set(lerp(FRONT, X.db.x - .4, k), Y + .3 * k, 0); s.scale.setScalar(1 - .7 * k); return;
        }
        inSys++;
        const ahead = sim.acc.filter(p => p.a < o.a && p.c > t).length;   // 自分より前に、まだ片付いていない粒
        s.position.set(Math.min(START + SPEED * (t - o.a), FRONT - ahead * GAP), Y, 0);
      } else {
        // あふれた粒: 列の最後尾まで来て、手前に転げ落ちる（オレンジになる）
        const tail = FRONT - CAP * GAP, ta = o.a + (tail - START) / SPEED;
        if (t < ta) { s.material = mBlue; s.position.set(START + SPEED * (t - o.a), Y, 0); return; }
        const d = t - ta; s.material = mAcc;
        const z = Math.min(1.8, .55 + 2.2 * d), y = d < .25 ? Y : Math.max(.24, Y - 7 * (d - .25) * (d - .25));
        s.position.set(tail - .3 * ((i * 7) % 5) * Math.min(1, d), y, z + ((i * 13) % 7) * .12);
        s.scale.setScalar(1 - seg(t, ta + 1.4, ta + 2.2) * .999);
      }
    });
    // 端末からサーバーへの読み込み（だんだん速く）。データベースが止まったら、端末のところで止まる
    devDots.forEach((d, j) => {
      const per = t < tFull ? lerp(1.4, .5, lin(t, t0, tFull)) : .5, tt = t - t0 - j * .37;
      if (tt < 0 || t > tDead + .4) { d.place(() => V3(0, 0, 0), false); return; }
      const k = (tt % per) / per;
      d.place(i => devWires[j].at(clamp(k - i * .05)).setY(.5), true);
    });
    const dead = seg(t, tDead, tDead + .6);
    const k = clamp(inSys / CAP);
    dbTint(dead > 0 ? GRAY : ACC, dead > 0 ? .25 + .6 * dead : k * .55);
    P.srv.flash(.35 * pulse((t * 4) % 1, .5, .5) * (t > t0 && t < tDead ? 1 : 0));
    devs.forEach((d, j) => d.flash(t > tDead + .4 ? .5 + .3 * pulse((t * 2 + j * .3) % 1, .5, .5) : 0));
    S.render();
    const lab = q => S.toPanel(X[q].clone().setY(P[q].top));
    return { srv: lab('srv'), db: lab('db'), devs: DEV.map((p, j) => S.toPanel(p.clone().setY(devs[j].top))), k, dead };
  }
  return { canvas: S.canvas, draw };
})();

// =====================================================================
// split: 東京と米国の2区画。それぞれに 端末 → サーバー → データベース。2つのデータベースを回線が結ぶ
//   - セリフ84: 回線が切れる（2つに割れてオレンジになる）
//   - セリフ85: 東京でいいね（オレンジの粒）→ 東京のデータベースが101。米国へ伝えようとした粒は、切れ目で止まって消える
//   - セリフ88: 米国の端末から「いいね数は？」（青の粒）→ 米国のデータベースで止まる（待っている）
//   - セリフ93: 手元の100を返す（青の粒が端末へ戻る）
// =====================================================================
const split = (() => {
  const S = isoStage({ center: [.6, 1.4, -.2], halfWidth: 11.4 });
  S.scene.add(new THREE.AmbientLight('#ffffff', 1.3));
  const Z = { tk: -5.6, us: 5.6 };
  const POS = cx => ({ dev: V3(cx - 2.7, 0, 1.7), srv: V3(cx, 0, 1.7), db: V3(cx + 2.2, 0, -1.6) });
  const zone = {};
  for (const k of ['tk', 'us']) {
    const cx = Z[k], X = POS(cx);
    const plate = new THREE.Mesh(new THREE.BoxGeometry(8.6, .12, 7.4), new THREE.MeshStandardMaterial({ color: k === 'tk' ? '#DCE6F3' : '#E6E0F1', roughness: 1 }));
    plate.position.set(cx, .06, 0); plate.receiveShadow = true; S.scene.add(plate);
    const P = { dev: part('device'), srv: part('server'), db: part('db') };
    for (const n in P) { P[n].g.position.copy(X[n]).setY(.12); S.scene.add(P[n].g); }
    zone[k] = { X, P, w1: wire(S.scene, X.dev, X.srv, { y: .37 }), w2: wire(S.scene, X.srv, X.db, { y: .37 }) };
  }
  // 東京と米国を結ぶ回線（データベースどうし）。切れると、まん中で2つに割れて離れる
  const A = zone.tk.X.db.clone().add(V3(1.15, .6, 0)), B = zone.us.X.db.clone().add(V3(-1.15, .6, 0));
  const MID = A.clone().lerp(B, .5);
  const mLink = new THREE.MeshStandardMaterial({ color: '#64748B', roughness: .6 });
  const tube = (p, q) => { const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(p, q), 8, .09, 10, false), mLink); m.castShadow = true; S.scene.add(m); return m; };
  const halfA = tube(A, MID), halfB = tube(MID, B);
  const like = packet(S.scene, ACC), repl = packet(S.scene, ACC, .24), ask = packet(S.scene, BLUE);
  const along = (w, k) => w.at(k).setY(.85);

  function draw(t, { L }) {
    // 回線が切れる
    const tc = L(84) + .4, cut = seg(t, tc, tc + .8);
    halfA.position.set(-.6 * cut, 0, 0); halfB.position.set(.6 * cut, 0, 0);
    mLink.color.set(cut > .02 ? new THREE.Color('#64748B').lerp(new THREE.Color(ACC), cut) : '#64748B');
    // 東京でいいね: 端末 → サーバー → データベース
    const tl = L(85) + .3, tl1 = tl + 1.2, tl2 = tl1 + 1.2;
    const tk = zone.tk, us = zone.us;
    const likeAt = tt => tt < tl1 ? along(tk.w1, seg(tt, tl, tl1)) : along(tk.w2, seg(tt, tl1 + .1, tl2));
    like.place(i => likeAt(t - i * .07), t > tl - .05 && t < tl2 + .2);
    tk.P.db.flash(pulse(t, tl2 + .15, .6));
    // 米国へ伝えようとした粒: 切れ目で止まり、消える
    const tr = tl2 + .6, trEnd = tr + 1.4;
    const replAt = tt => A.clone().lerp(MID.clone().add(V3(-.7, 0, 0)), seg(tt, tr, trEnd));
    repl.place(i => replAt(t - i * .07), t > tr && t < trEnd + 1.2 && t > 0);
    repl.color(t > trEnd ? '#CBD5E1' : ACC);
    // 米国で「いいね数は？」: 端末 → サーバー → データベースで止まって待つ → 手元の100を返す
    const ta = L(88) + .3, ta1 = ta + 1.1, ta2 = ta1 + 1.1, tb = L(93) + .5, tb1 = tb + 1.1, tb2 = tb1 + 1.1;
    let askPos = null;
    if (t > ta - .05 && t < ta2) askPos = tt => tt < ta1 ? along(us.w1, seg(tt, ta, ta1)) : along(us.w2, seg(tt, ta1 + .1, ta2));
    else if (t >= ta2 && t < tb) askPos = () => us.X.db.clone().add(V3(-.6, 2.95 + .12 * Math.sin(t * 5), .6));
    else if (t >= tb && t < tb2 + .2) askPos = tt => tt < tb1 ? along(us.w2, 1 - seg(tt, tb, tb1)) : along(us.w1, 1 - seg(tt, tb1 + .1, tb2));
    ask.place(i => askPos ? askPos(t - i * .07) : V3(), !!askPos);
    us.P.db.flash(t >= ta2 && t < tb ? .45 + .35 * Math.sin(t * 5) : 0);
    S.render();
    const top = (z, n) => S.toPanel(z.X[n].clone().setY(z.P[n].top + .12));
    return {
      tkZone: S.toPanel(V3(Z.tk - 3.6, 0, 3.7)), usZone: S.toPanel(V3(Z.us - 3.6, 0, 3.7)),
      tkDb: top(tk, 'db'), usDb: top(us, 'db'), usDev: top(us, 'dev'), tkDev: top(tk, 'dev'),
      mid: S.toPanel(MID), tLike: tl2, tCut: tc, tAsk: ta2, tBack: tb2,
    };
  }
  return { canvas: S.canvas, draw };
})();

window.G3D = { W, H, pile, split, ready: true };
