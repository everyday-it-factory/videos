// 動画020（ブルームフィルタ）の3D場面。作り方の決まりは docs/3d-scenes.md
//
// - 見た目は「明るい背景の立体」。部品は共通の部品 tools/scene-parts/parts3d.js を使う（端末・サーバー・データベース・ブルームフィルタ）
// - 文字は3Dの中に描かず、scene.html 側のHTMLで重ねる。3Dの点の画面上の位置は toPanel() で求めて返す
// - 色の意味（2Dと同じ）: 青 = ふつうに動く粒・1のビット、灰色 = 0のビット、オレンジ = 詰まった・まちがった答え、緑 = 登録（大事な仕事）
// - flood: 確かめの粒が、ただ1つのデータベースに押し寄せる。APIサーバーは1台から5台に増えるが、データベースは1つのまま（セリフ37〜47）
// - fill: 3年後。マスの長い帯に名前の粒が降り、点いたマスが増えていく。最後に「hana」の7本の光が、7本とも点いたマスに当たる（セリフ97〜100）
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
const GREEN = '#2E8B57';
function rng(seed) { return () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; }; }
const matOf = c => new THREE.MeshStandardMaterial({ color: c, roughness: .45 });
// 部品の本体の色をまとめて変える（k = 0 で元の色、1 で c）
function tintOf(g) {
  const ms = [];
  g.traverse(o => { if (o.isMesh) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if (!ms.includes(m)) ms.push(m); }); });
  const base = ms.map(m => m.color.clone());
  return (c, k) => ms.forEach((m, i) => m.color.copy(base[i]).lerp(new THREE.Color(c), clamp(k)));
}

// =====================================================================
// flood: 確かめの粒が、ただ1つのデータベースの前にたまってあふれる
//   - セリフ37: APIサーバー1台・データベース1つ。左の端末から確かめの粒（青）が流れ込む
//   - セリフ40: APIサーバーが5台に増える（下から伸びて現れる）。粒は5台に分かれるが、全部同じデータベースへ集まる
//   - 粒が出る間隔は、だんだん縮む（確かめが100倍に向かって増える）。データベースは1つ0.5秒で片付ける。列は13個まで
//   - 7個に1個は登録の粒（緑）。確かめの粒と同じ列に並んで待たされる
//   - 列がいっぱいになると、あとの粒はオレンジになって手前に落ちる（あふれる）。データベースは列が埋まるほどオレンジに寄る
//   粒の動きは「決まった計算」で前もって全部求める（同じ t なら毎回同じ絵）
// =====================================================================
const flood = (() => {
  const S = isoStage({ center: [-2.4, 2.0, .2], halfWidth: 11.2 });
  S.scene.add(new THREE.AmbientLight('#ffffff', 1.5));
  const DBX = V3(5.2, 0, 0), MERGE = V3(-3.2, 0, 0);
  const db = part('db'); db.g.position.copy(DBX); S.scene.add(db.g);
  const SZ = [0, -4.4, -2.2, 2.2, 4.4];   // サーバーの奥行きの位置。最初は0番（まん中）だけ
  const srvs = SZ.map(z => { const s = part('server'); s.g.position.set(-6.4, 0, z); S.scene.add(s.g); return s; });
  const srvWires = SZ.map(z => wire(S.scene, V3(-6.4, 0, z), MERGE, { gap: 1.0, arrow: false }));
  const DEV = [V3(-12, 0, -2.6), V3(-12, 0, 0), V3(-12, 0, 2.6)];
  const devs = DEV.map(p => { const d = part('device'); d.g.position.copy(p); S.scene.add(d.g); return d; });
  const devDots = [...Array(6)].map(() => packet(S.scene, BLUE, .18));
  // 粒が並ぶ台（サーバーの合流点とデータベースの間の細い板）
  const plank = new THREE.Mesh(new THREE.BoxGeometry(8.4, .5, 1.1), new THREE.MeshStandardMaterial({ color: '#E2E8F0', roughness: .9 }));
  plank.position.set(.0, .25, 0); plank.castShadow = true; plank.receiveShadow = true; S.scene.add(plank);
  const Y = .5 + .24;
  const START = -4.0, FRONT = 3.95, GAP = .6, CAP = 13, SPEED = 7, DP = .5;
  const NMAX = 460;
  const mBlue = matOf(BLUE), mAcc = matOf(ACC), mGreen = matOf(GREEN);
  const balls = [...Array(NMAX)].map(() => { const s = new THREE.Mesh(new THREE.SphereGeometry(.24, 16, 12), mBlue); s.visible = false; S.scene.add(s); return s; });
  const dbTint = tintOf(db.g);

  let simKey = null, sim = null;
  function simulate(t0, tMid, tFull, t1) {
    const a = [];
    for (let i = 0, x = t0; x < t1 && i < NMAX; i++) {
      a.push(x);
      x += x < tMid ? lerp(1.0, .55, lin(x, t0, tMid)) : x < tFull ? lerp(.55, .16, lin(x, tMid, tFull)) : .16;
    }
    const out = a.map((ai, i) => ({ a: ai, arr: ai + (FRONT - CAP * GAP - START) / SPEED, over: false, c: Infinity, green: i % 7 === 4 }));
    const acc = [];
    let last = -Infinity;
    for (const o of out) {
      const inSys = acc.filter(p => p.c > o.arr).length;
      if (inSys >= CAP) { o.over = true; continue; }
      const c = Math.max(o.a + (FRONT - inSys * GAP - START) / SPEED, last) + DP;   // 自分の場所に着き、前が片付いてから、自分の番
      o.c = c; last = c; acc.push(o);
    }
    return { out, acc };
  }

  function draw(t, { L, E }) {
    const t0 = L(37) + .6, tMid = L(41), tFull = L(45), t1 = E(47) + 1.5;
    const tGrow = L(40) + .3;   // サーバーが5台に増える時刻
    const key = [t0, tMid, tFull, t1].join(':');
    if (key !== simKey) { sim = simulate(t0, tMid, tFull, t1); simKey = key; }
    // サーバー: 0番は最初から、ほかの4台はセリフ40で下から伸びて現れる
    const grow = seg(t, tGrow, tGrow + .9);
    srvs.forEach((s, i) => { const k = i === 0 ? 1 : seg(t, tGrow + (i - 1) * .12, tGrow + .6 + (i - 1) * .12); s.g.visible = k > .01; s.g.scale.set(1, Math.max(.01, k), 1); });
    srvWires.forEach((w, i) => w.set(i === 0 || grow > .5 ? null : '#EEF2F7'));
    let inSys = 0;
    sim.out.forEach((o, i) => {
      const s = balls[i];
      if (t < o.a) { s.visible = false; return; }
      s.visible = true; s.scale.setScalar(1);
      const base = o.green ? mGreen : mBlue;
      if (!o.over) {
        s.material = base;
        if (t >= o.c) {   // 片付いた: データベースへ吸い込まれる
          const k = lin(t, o.c, o.c + .3); s.visible = k < 1;
          s.position.set(lerp(FRONT, DBX.x - .4, k), Y + .3 * k, 0); s.scale.setScalar(1 - .7 * k); return;
        }
        inSys++;
        const ahead = sim.acc.filter(p => p.a < o.a && p.c > t).length;   // 自分より前に、まだ片付いていない粒
        s.position.set(Math.min(START + SPEED * (t - o.a), FRONT - ahead * GAP), Y, 0);
      } else {
        // あふれた粒: 列の最後尾まで来て、手前に転げ落ちる（オレンジになる）
        const tail = FRONT - CAP * GAP, ta = o.a + (tail - START) / SPEED;
        if (t < ta) { s.material = base; s.position.set(START + SPEED * (t - o.a), Y, 0); return; }
        const d = t - ta; s.material = mAcc;
        const z = Math.min(1.8, .55 + 2.2 * d), y = d < .25 ? Y : Math.max(.24, Y - 7 * (d - .25) * (d - .25));
        s.position.set(tail - .3 * ((i * 7) % 5) * Math.min(1, d), y, z + ((i * 13) % 7) * .12);
        s.scale.setScalar(1 - seg(t, ta + 1.4, ta + 2.2) * .999);
      }
    });
    // 端末からサーバーへの確かめ（だんだん速く）。サーバーが5台になったら、粒は5台に分かれる
    devDots.forEach((d, j) => {
      const per = t < tFull ? lerp(1.3, .45, lin(t, t0, tFull)) : .45, tt = t - t0 - j * per / devDots.length;
      if (tt < 0) { d.place(() => V3(), false); return; }
      const n = Math.floor(tt / per), k = (tt % per) / per;
      const from = DEV[(n + j) % 3];
      const si = t > tGrow + .6 ? (n * 3 + j) % 5 : 0;
      const to = V3(-6.4 - .9, 0, SZ[si]);
      d.place(i => from.clone().lerp(to, clamp(k - i * .05)).setY(.55), true);
    });
    // サーバーから合流点への粒（列に入る前の短い区間）は、列の粒そのもので見せる
    const k = clamp(inSys / CAP);
    dbTint(ACC, k * .6);
    db.flash(.25 * k);
    srvs.forEach((s, i) => s.flash(.3 * pulse((t * 3 + i * .37) % 1, .5, .5) * (t > t0 ? 1 : 0)));
    S.render();
    const top = (p, h) => S.toPanel(p.clone().setY(h));
    return {
      srv: top(V3(-6.4, 0, 0), srvs[0].top), srvs: SZ.map(z => top(V3(-6.4, 0, z), srvs[0].top)),
      db: top(DBX, db.top), devs: DEV.map((p, j) => top(p, devs[j].top)), queue: S.toPanel(V3(FRONT - 4, 1.2, 0)),
      floor: S.toPanel(V3(-.4, .3, 2.2)), k,
    };
  }
  return { canvas: S.canvas, draw };
})();

// =====================================================================
// fill: 3年後。マスの長い帯（ブルームフィルタ）に名前の粒が降り、点いたマスが増える
//   - 帯は48マス。1つの名前は7か所を点ける（ハッシュ7個）。セリフ97の頭で、もう半分ほど点いている（想定どおりの件数）
//   - セリフ97〜99: 名前が1つずつ降ってくる（7つの粒が7か所へ落ちる）。落ちたマスが青く点る
//   - セリフ100: 上の「hana」から7本の光。7本とも点いたマスに当たり、光がオレンジになる（たぶんある）
// =====================================================================
const fill = (() => {
  const N = 48, K = 7;
  const S = isoStage({ center: [0, 1.6, 0], halfWidth: 12.4, dir: [3, 10, 13] });
  S.scene.add(new THREE.AmbientLight('#ffffff', 1.3));
  const strip = part('bloom', { n: N, cell: .36, lit: [] });
  S.scene.add(strip.g);
  // 名前ごとの7か所（決まった乱数）。最初の5つは、場面の頭ですでに入っている
  const r = rng(20);
  const names = [...Array(11)].map(() => { const s = new Set(); while (s.size < K) s.add(Math.floor(r() * N)); return [...s]; });
  const PRE = 5;
  const dropBalls = [...Array(K)].map(() => { const s = new THREE.Mesh(new THREE.SphereGeometry(.16, 14, 10), matOf(BLUE)); s.castShadow = true; s.visible = false; S.scene.add(s); return s; });
  const SKY = V3(0, 5.2, -1.2);   // 名前の粒が出てくる点（帯のまん中の上）
  // hana の7本の光（細い管）
  const mBeam = new THREE.MeshStandardMaterial({ color: BLUE, roughness: .5, transparent: true, opacity: .95 });
  const HANA = V3(0, 5.6, 1.4);
  let beams = [], beamTo = [];

  function times(L) {
    const a = L(97) + .6, b = L(100) - .4;   // この間に、残りの名前を等間隔で降らせる
    const n = names.length - PRE;
    return names.map((_, i) => i < PRE ? -Infinity : lerp(a, b, (i - PRE) / n));
  }
  function draw(t, { L }) {
    const T = times(L), FALL = .7;
    // 時刻 t で点いているマス
    const lit = new Set();
    names.forEach((cs, i) => { if (t >= T[i] + FALL) cs.forEach(c => lit.add(c)); });
    // 落ちた直後のマスは、少し強く光る
    strip.bits(i => lit.has(i) ? 1 : 0);
    // いま降っている名前の粒
    const cur = names.findIndex((_, i) => t >= T[i] && t < T[i] + FALL);
    dropBalls.forEach((b, j) => {
      if (cur < 0) { b.visible = false; return; }
      const k = lin(t, T[cur] + j * .03, T[cur] + FALL);
      const to = V3(strip.cellX(names[cur][j]), strip.cellTop + .1, 0);
      b.visible = k < 1; b.position.copy(SKY.clone().lerp(to, ease(k)));
    });
    // hana の7本の光。当てる7か所は、セリフ100の頭で点いているマスから選ぶ（全部当たる＝たぶんある）
    const tb = L(100) + .4;
    if (!beams.length || beamTo.key !== tb) {
      beams.forEach(m => S.scene.remove(m)); beams = [];
      const litAt = new Set(); names.forEach((cs, i) => { if (tb >= T[i] + FALL) cs.forEach(c => litAt.add(c)); });
      const pool = [...litAt].sort((x, y) => x - y), rr = rng(7), pick = new Set();
      while (pick.size < Math.min(K, pool.length)) pick.add(pool[Math.floor(rr() * pool.length)]);
      beamTo = [...pick]; beamTo.key = tb;
      beams = beamTo.map(c => {
        const to = V3(strip.cellX(c), strip.cellTop + .05, 0);
        const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(HANA, to), 6, .045, 8, false), mBeam);
        S.scene.add(m); return m;
      });
    }
    const shoot = seg(t, tb, tb + .8), hot = seg(t, tb + 1.0, tb + 1.5);
    beams.forEach((m, j) => { const k = clamp(shoot * 1.3 - j * .05); m.visible = k > .02; m.scale.setScalar(1); m.geometry.setDrawRange(0, Math.floor(m.geometry.index.count * k / 3) * 3); });
    mBeam.color.set(BLUE).lerp(new THREE.Color(ACC), hot);
    strip.flash(.2 * hot);
    S.render();
    return {
      hana: S.toPanel(HANA), sky: S.toPanel(SKY), lit: lit.size, n: N,
      left: S.toPanel(V3(strip.cellX(0) - .3, .5, .5)), right: S.toPanel(V3(strip.cellX(N - 1) + .3, .5, .5)),
      tBeam: tb, tHot: tb + 1.0,
    };
  }
  return { canvas: S.canvas, draw };
})();

window.G3D = { W, H, flood, fill, ready: true };
