// 動画015（ニュースフィード配信）の3D場面。作り方の決まりは docs/3d-scenes.md
//
// - 見た目は「明るい背景の立体」。部品は共通の部品 tools/scene-parts/parts3d.js を使う（サーバー・データベース・キュー）
// - 文字は3Dの中に描かず、scene.html 側のHTMLで重ねる。3Dの点の画面上の位置は toPanel() で求めて返す
// - 色の意味（2Dと同じ）: 青 = 読み込み、灰色 = ふつうの人の投稿、紫 = フォロワーがとても多い人（有名人）の投稿、オレンジ = 詰まった・待たされた
// - pile: 読み込みの粒がどんどん速く届き、データベースの前の列があふれる（セリフ60〜64）
// - star: 有名人の1件を、1秒46万件の速さで1億人の箱へ配る。後ろのふつうの投稿が待たされる（セリフ141〜147）
import * as THREE from 'three';
import { W, H, ACC, BLUE, isoStage, part } from '../../../tools/scene-parts/parts3d.js';

// ---------- 小道具 ----------
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const seg = (t, a, b) => ease((t - a) / (b - a));
const lin = (t, a, b) => clamp((t - a) / (b - a));
const pulse = (t, at, w = .5) => Math.max(0, 1 - Math.abs(t - at) / w);
const lerp = (a, b, k) => a + (b - a) * k;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const PUR = '#7B3FC4', GRAY = '#6B7280';
const matOf = c => new THREE.MeshStandardMaterial({ color: c, roughness: .45 });

// =====================================================================
// pile: 読み込みの粒が、データベースの前にたまってあふれる
//   粒の動きは「決まった計算」で前もって全部求める（同じ t なら毎回同じ絵）
//   - 粒 i は a_i 秒にサーバーを出る。出る間隔は 0.6秒 × 0.92^i（だんだん速く、最短0.13秒）
//   - データベースは 1つ 0.5秒で片付ける。列に並べるのは13個まで。それ以上はあふれて落ちる
// =====================================================================
const pile = (() => {
  const S = isoStage({ center: [-.8, 2.4, .6], halfWidth: 8.6 });
  S.scene.add(new THREE.AmbientLight('#ffffff', 1.5));
  const X = { srv: V3(-6.5, 0, 0), db: V3(4.5, 0, 0) };
  const P = { srv: part('server'), db: part('db') };
  for (const k in P) { P[k].g.position.copy(X[k]); S.scene.add(P[k].g); }
  // 粒が並ぶ台（サーバーとデータベースの間の細い板）
  const plank = new THREE.Mesh(new THREE.BoxGeometry(8.6, .5, 1.1), new THREE.MeshStandardMaterial({ color: '#E2E8F0', roughness: .9 }));
  plank.position.set(-.85, .25, 0); plank.castShadow = true; plank.receiveShadow = true; S.scene.add(plank);
  const Y = .5 + .24;                     // 粒の高さ（板の上）
  const START = -5.4, FRONT = 3.25, GAP = .62, CAP = 13, SPEED = 7, DP = .5;
  const NMAX = 420;
  const mBlue = matOf(BLUE), mAcc = matOf(ACC);
  const balls = [...Array(NMAX)].map(() => { const s = new THREE.Mesh(new THREE.SphereGeometry(.24, 16, 12), mBlue); s.visible = false; S.scene.add(s); return s; });
  const dbBody = [];
  P.db.g.traverse(o => { if (o.isMesh && !Array.isArray(o.material)) dbBody.push(o.material); });

  let simKey = null, sim = null;
  function simulate(t0, t1) {
    const a = [];
    for (let i = 0, x = t0; x < t1 && i < NMAX; i++) { a.push(x); x += Math.max(.13, .6 * Math.pow(.92, i)); }
    const out = a.map(ai => ({ a: ai, arr: ai + (FRONT - CAP * GAP - START) / SPEED, over: false, c: Infinity }));
    const acc = [];
    let last = -Infinity;
    for (const o of out) {
      const inSys = acc.filter(p => p.c > o.arr).length;
      if (inSys >= CAP) { o.over = true; continue; }
      o.c = Math.max(o.a + (FRONT - inSys * GAP - START) / SPEED, last) + DP;   // 自分の場所に着き、前が片付いてから、自分の番
      last = o.c; acc.push(o);
    }
    return { out, acc };
  }

  function draw(t, { L, E }) {
    const t0 = L(60) + .6, t1 = E(64);
    const key = t0 + ':' + t1;
    if (key !== simKey) { sim = simulate(t0, t1); simKey = key; }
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
    const k = clamp(inSys / CAP);
    dbBody.forEach(m => { if (!m.userData.base) m.userData.base = m.color.clone(); m.color.copy(m.userData.base).lerp(new THREE.Color(ACC), k * .55); });
    P.srv.flash(.35 * pulse((t * 4) % 1, .5, .5) * (t > t0 ? 1 : 0));
    S.render();
    const lab = q => S.toPanel(X[q].clone().setY(P[q].top));
    return { srv: lab('srv'), db: lab('db'), k };
  }
  return { canvas: S.canvas, draw };
})();

// =====================================================================
// star: 有名人の投稿（紫の星）を、配る係が1億人の箱へ配る
//   箱が埋まる速さは実際の計算どおり（1秒46万件で1億件 → 約217秒）。だからこの場面の間には、ほんの少ししか埋まらない（箱1つ ＝ 約143万人）
// =====================================================================
const star = (() => {
  const S = isoStage({ center: [-1.4, 2.6, .3], halfWidth: 9.4 });
  S.scene.add(new THREE.AmbientLight('#ffffff', 1.5));
  const X = { q: V3(-7.2, 0, 0), w: V3(-2.8, 0, 0) };
  const Q = part('queue', { n: 3 }), Wk = part('server');
  Q.g.position.copy(X.q); Wk.g.position.copy(X.w); S.scene.add(Q.g, Wk.g);
  // フォロワーのタイムラインの箱（床一面。実際は1億個）
  const COLS = 10, ROWS = 7, NB = COLS * ROWS;
  const boxPos = i => V3(.6 + (i % COLS) * .78, 0, -2.6 + Math.floor(i / COLS) * .82);
  const mEmpty = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: .8 }), mFull = matOf(PUR);
  const boxes = [...Array(NB)].map((_, i) => { const b = new THREE.Mesh(new THREE.BoxGeometry(.6, .32, .6), mEmpty); b.position.copy(boxPos(i)).setY(.16); b.castShadow = true; b.receiveShadow = true; S.scene.add(b); return b; });
  // 星（有名人の投稿）
  const sh = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? .38 : .85; const x = r * Math.cos(a), y = r * Math.sin(a); i ? sh.lineTo(x, y) : sh.moveTo(x, y); }
  const starM = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: .28, bevelEnabled: true, bevelSize: .05, bevelThickness: .05, bevelSegments: 2 }), new THREE.MeshStandardMaterial({ color: PUR, roughness: .35, emissive: PUR, emissiveIntensity: .2 }));
  starM.geometry.center(); starM.castShadow = true; S.scene.add(starM);
  // 配る粒（星から箱へ飛ぶ小さな紫の粒）
  const NS = 30, mSpray = matOf(PUR);
  const spray = [...Array(NS)].map(() => { const s = new THREE.Mesh(new THREE.SphereGeometry(.12, 12, 8), mSpray); s.visible = false; S.scene.add(s); return s; });
  // 後ろに並ぶ、ふつうの人の投稿（灰色の玉）。しばらく待つとオレンジになる
  const NW = 8, mGray = matOf(GRAY), mWait = matOf(ACC);
  const waits = [...Array(NW)].map(() => { const s = new THREE.Mesh(new THREE.SphereGeometry(.3, 16, 12), mGray); s.visible = false; s.castShadow = true; S.scene.add(s); return s; });
  const arc = (A, B, k, h) => A.clone().lerp(B, k).setY(lerp(A.y, B.y, k) + 4 * h * k * (1 - k));

  function draw(t, { L, P: Pt }) {
    const t0 = L(141) + .2, ts = L(142) + .2;
    // 星: 上から落ちてキューの先頭に乗り、配る係の上へ移って回る
    const onQ = X.q.clone().add(V3(.9, 2.0, 0)), onW = X.w.clone().setY(Wk.top + 1.1);
    let sp;
    if (t < t0 + .8) sp = onQ.clone().setY(lerp(9, onQ.y, seg(t, t0, t0 + .8)));
    else if (t < ts) sp = onQ;
    else sp = arc(onQ, onW, seg(t, ts, ts + .9), 1.2);
    starM.visible = t > t0;
    starM.position.copy(sp);
    starM.rotation.set(-.25, t > ts + .9 ? (t - ts - .9) * 2.2 : 0, 0);
    starM.scale.setScalar(1 + .12 * pulse(t, t0 + .85, .3));
    Q.flash(pulse(t, t0 + .85, .5)); Wk.flash(t > ts + .9 ? .35 + .25 * Math.sin(t * 6) : 0);
    // 配り終わった割合（実際の速さ: 1億件 ÷ 1秒46万件 ≒ 217秒）。場面の間に埋まる箱は少しだけ
    const prog = clamp((t - ts - .9) / 217.4), filled = Math.floor(prog * NB);   // 箱1つ ＝ 1億人の70分の1（約143万人ぶん）
    boxes.forEach((b, i) => { b.material = i < filled ? mFull : mEmpty; });
    spray.forEach((s, i) => {
      const per = .9, tt = t - ts - .9 - i * per / NS;
      if (tt < 0) { s.visible = false; return; }
      const n = Math.floor(tt / per), k = (tt % per) / per;
      const target = boxPos((filled + (i % 6) + n) % NB).setY(.4);
      s.visible = true; s.position.copy(arc(onW, target, k, 1.6));
    });
    // ふつうの投稿: セリフ145から、キューの後ろに次々に並ぶ
    const tw = L(145) + .2;
    waits.forEach((s, j) => {
      const a = tw + j * .55;
      s.visible = t > a;
      const slot = X.q.clone().add(V3(-1.9 - j * .75, .3, 0));
      s.position.copy(V3(lerp(-14, slot.x, seg(t, a, a + .8)), .3, 0));
      s.material = t > a + 1.6 ? mWait : mGray;
    });
    S.render();
    return {
      q: S.toPanel(X.q.clone().setY(Q.top)), w: S.toPanel(X.w.clone().setY(Wk.top + .4)),
      grid: S.toPanel(boxPos(3).setY(.4)), wait: S.toPanel(X.q.clone()), ts: ts + .9,
    };
  }
  return { canvas: S.canvas, draw };
})();

window.G3D = { W, H, pile, star, ready: true };
