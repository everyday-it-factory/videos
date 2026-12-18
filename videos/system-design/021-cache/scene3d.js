// 動画021（キャッシュ）の3D場面。作り方の決まりは docs/3d-scenes.md
//
// - 見た目は「明るい背景の立体」。部品は共通の部品 tools/scene-parts/parts3d.js を使う（端末・サーバー・キャッシュ・データベース）
// - 文字は3Dの中に描かず、scene.html 側のHTMLで重ねる。3Dの点の画面上の位置は toPanel() で求めて返す
// - 色の意味（2Dと同じ）: 青 = ふつうに動く粒、オレンジ = 詰まった・古い値、緑 = 新しい正しい値・選んだ直し方、灰色 = 消した・空っぽ
// - flood:    セールの山の1秒1万件が、ただ1つのデータベース（上限3,000件）に押し寄せて列になり、あふれる（セリフ33〜39）
// - stale:    遅れた入れ直しが、消したはずの古い値段（3,000円）を写しに戻す（セリフ96〜103）
// - stampede: 人気商品の写しの期限が切れた瞬間、外れた読み込みがキャッシュを素通りしてデータベースの前に群がる（セリフ154〜161）
// 動きはすべて t（秒）から計算する（Math.random は使わない。同じ t なら毎回同じ絵）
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
const GREEN = '#2E8B57', GRAY = '#9CA3AF';
const matOf = c => new THREE.MeshStandardMaterial({ color: c, roughness: .45 });
// 部品の本体の色をまとめて変える（k = 0 で元の色、1 で c）
function tintOf(g) {
  const ms = [];
  g.traverse(o => { if (o.isMesh) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if (!ms.includes(m)) ms.push(m); }); });
  const base = ms.map(m => m.color.clone());
  return (c, k) => ms.forEach((m, i) => m.color.copy(base[i]).lerp(new THREE.Color(c), clamp(k)));
}
// 放物線で飛ぶ（a から b へ、高さ h の山なり）
const arc = (a, b, k, h = 1.2) => a.clone().lerp(b, k).setY(lerp(a.y, b.y, k) + 4 * h * k * (1 - k));

// =====================================================================
// flood: 読み込みの粒が、ただ1つのデータベースの前にたまってあふれる
//   - セリフ33: 端末3台 → APIサーバー3台 → データベース1つ。粒（青）が流れ込み始める
//   - 粒の間隔はだんだん縮む（1秒1万件に向かう）。データベースは1つ0.45秒で片付ける（上限の見立て）。列は13個まで
//   - 列がいっぱいになると、あとの粒はオレンジになって手前に落ちる（あふれる）。データベースは列が埋まるほどオレンジに寄る
//   - セリフ39の後半: サーバーとデータベースの間の奥に、キャッシュ（基板と稲妻）が下から伸びて現れる
// =====================================================================
const flood = (() => {
  const S = isoStage({ center: [-2.4, 2.0, .2], halfWidth: 11.2 });
  S.scene.add(new THREE.AmbientLight('#ffffff', 1.5));
  const DBX = V3(5.2, 0, 0), MERGE = V3(-3.2, 0, 0);
  const db = part('db'); db.g.position.copy(DBX); S.scene.add(db.g);
  const SZ = [-3.0, 0, 3.0];
  const srvs = SZ.map(z => { const s = part('server'); s.g.position.set(-6.4, 0, z); S.scene.add(s.g); return s; });
  SZ.forEach(z => wire(S.scene, V3(-6.4, 0, z), MERGE, { gap: 1.0, arrow: false }));
  const DEV = [V3(-12, 0, -2.6), V3(-12, 0, 0), V3(-12, 0, 2.6)];
  const devs = DEV.map(p => { const d = part('device'); d.g.position.copy(p); S.scene.add(d.g); return d; });
  const devDots = [...Array(6)].map(() => packet(S.scene, BLUE, .18));
  const cache = part('cache'); cache.g.position.set(1.0, 0, -3.4); S.scene.add(cache.g);
  // 粒が並ぶ台（サーバーの合流点とデータベースの間の細い板）
  const plank = new THREE.Mesh(new THREE.BoxGeometry(8.4, .5, 1.1), new THREE.MeshStandardMaterial({ color: '#E2E8F0', roughness: .9 }));
  plank.position.set(.0, .25, 0); plank.castShadow = true; plank.receiveShadow = true; S.scene.add(plank);
  const Y = .5 + .24;
  const START = -4.0, FRONT = 3.95, GAP = .6, CAP = 13, SPEED = 7, DP = .45;
  const NMAX = 520;
  const mBlue = matOf(BLUE), mAcc = matOf(ACC);
  const balls = [...Array(NMAX)].map(() => { const s = new THREE.Mesh(new THREE.SphereGeometry(.24, 16, 12), mBlue); s.visible = false; S.scene.add(s); return s; });
  const dbTint = tintOf(db.g);

  let simKey = null, sim = null;
  function simulate(t0, tMid, tFull, t1) {
    const a = [];
    for (let i = 0, x = t0; x < t1 && i < NMAX; i++) {
      a.push(x);
      x += x < tMid ? lerp(.9, .5, lin(x, t0, tMid)) : x < tFull ? lerp(.5, .14, lin(x, tMid, tFull)) : .14;
    }
    const out = a.map(ai => ({ a: ai, arr: ai + (FRONT - CAP * GAP - START) / SPEED, over: false, c: Infinity }));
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

  function draw(t, { L, E, P }) {
    const t0 = L(33) + .6, tMid = L(34), tFull = L(36), t1 = E(39) + 1.5;
    const key = [t0, tMid, tFull, t1].join(':');
    if (key !== simKey) { sim = simulate(t0, tMid, tFull, t1); simKey = key; }
    let inSys = 0;
    sim.out.forEach((o, i) => {
      const s = balls[i];
      if (t < o.a) { s.visible = false; return; }
      s.visible = true; s.scale.setScalar(1);
      if (!o.over) {
        s.material = mBlue;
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
        if (t < ta) { s.material = mBlue; s.position.set(START + SPEED * (t - o.a), Y, 0); return; }
        const d = t - ta; s.material = mAcc;
        const z = Math.min(1.8, .55 + 2.2 * d), y = d < .25 ? Y : Math.max(.24, Y - 7 * (d - .25) * (d - .25));
        s.position.set(tail - .3 * ((i * 7) % 5) * Math.min(1, d), y, z + ((i * 13) % 7) * .12);
        s.scale.setScalar(1 - seg(t, ta + 1.4, ta + 2.2) * .999);
      }
    });
    // 端末からサーバーへの読み込み（だんだん速く）。3台に分かれる
    devDots.forEach((d, j) => {
      const per = t < tFull ? lerp(1.2, .42, lin(t, t0, tFull)) : .42, tt = t - t0 - j * per / devDots.length;
      if (tt < 0) { d.place(() => V3(), false); return; }
      const n = Math.floor(tt / per), k = (tt % per) / per;
      const from = DEV[(n + j) % 3], to = V3(-6.4 - .9, 0, SZ[(n * 2 + j) % 3]);
      d.place(i => from.clone().lerp(to, clamp(k - i * .05)).setY(.55), true);
    });
    const k = clamp(inSys / CAP);
    dbTint(ACC, k * .6);
    db.flash(.25 * k);
    srvs.forEach((s, i) => s.flash(.3 * pulse((t * 3 + i * .37) % 1, .5, .5) * (t > t0 ? 1 : 0)));
    // キャッシュはセリフ39の後半に、下から伸びて現れる
    const tc = P(39, .45), kc = seg(t, tc, tc + .8);
    cache.g.visible = kc > .01; cache.g.scale.set(1, Math.max(.01, kc), 1);
    cache.flash(.6 * pulse(t, tc + 1.0, .6));
    S.render();
    const top = (p, h) => S.toPanel(p.clone().setY(h));
    return {
      srv: top(V3(-6.4, 0, 0), srvs[0].top), srvs: SZ.map(z => top(V3(-6.4, 0, z), srvs[0].top)),
      db: top(DBX, db.top), devs: DEV.map((p, j) => top(p, devs[j].top)), queue: S.toPanel(V3(FRONT - 4, 1.2, 0)),
      floor: S.toPanel(V3(-.4, .3, 2.2)), cache: top(V3(1.0, 0, -3.4), cache.top), tCache: tc, k,
    };
  }
  return { canvas: S.canvas, draw };
})();

// =====================================================================
// stale: 遅れた入れ直しが、古い値段を写しに戻す（ステイルセット）
//   配置: 左奥にサーバーA（読む人）、左手前にサーバーB（管理者の変更）、中央奥にキャッシュ、右にデータベース
//   - セリフ98: A がキャッシュに聞く（外れ）→ データベースから 3,000円 の粒を受け取る。粒は A の頭上で止まり、ゆっくり揺れる（遅れ）
//   - セリフ100: B がデータベースへ 2,000円（緑の粒）を書く → データベースの値が変わる → B がキャッシュへ「消す」（灰色の粒）。写しはもともと空
//   - セリフ101: A の頭上の 3,000円 がキャッシュへ飛び、写しに入る。オレンジに変わる（古い値）
//   値段の文字は scene.html の側で、返す位置（ball・cacheVal・dbVal）に重ねる
// =====================================================================
const stale = (() => {
  const S = isoStage({ center: [0, 4.0, .5], halfWidth: 13.6 });   // 頭上の値札が上の見出しに重ならないよう、少し引いて下げる
  S.scene.add(new THREE.AmbientLight('#ffffff', 1.5));
  const PA = V3(-6.6, 0, -2.6), PB = V3(-6.6, 0, 2.8), PC = V3(0, 0, -2.6), PD = V3(6.0, 0, .2);
  const sA = part('server'); sA.g.position.copy(PA); S.scene.add(sA.g);
  const sB = part('server', { color: '#7B3FC4' }); sB.g.position.copy(PB); S.scene.add(sB.g);
  const cache = part('cache'); cache.g.position.copy(PC); S.scene.add(cache.g);
  const db = part('db'); db.g.position.copy(PD); S.scene.add(db.g);
  wire(S.scene, PA, PC, { arrow: false }); wire(S.scene, PA, PD, { arrow: false });
  wire(S.scene, PB, PD, { arrow: false }); wire(S.scene, PB, PC, { arrow: false });
  const ask = packet(S.scene, BLUE, .2);          // A がキャッシュに聞く
  const old = new THREE.Mesh(new THREE.SphereGeometry(.42, 24, 16), matOf(BLUE)); old.castShadow = true; S.scene.add(old);   // 3,000円
  const neu = new THREE.Mesh(new THREE.SphereGeometry(.42, 24, 16), matOf(GREEN)); neu.castShadow = true; S.scene.add(neu);  // 2,000円
  const del = packet(S.scene, GRAY, .22);         // 「消す」
  const cTint = tintOf(cache.g);
  const HOLD = V3(PA.x + .2, 3.7, PA.z);           // A の頭上（手に持った値）
  const CV = V3(PC.x, 3.9, PC.z);                  // 写しの値を置く場所（キャッシュの上）
  const DV = V3(PD.x, 3.3, PD.z);                  // データベースの値を置く場所

  function draw(t, { L, P }) {
    // セリフ98: 聞く → 外れ → データベースから受け取る
    const tAsk = P(98, .1), tMiss = tAsk + .7, tRead = P(98, .35), tGot = tRead + 1.1;
    const kAsk = lin(t, tAsk, tAsk + .7);
    ask.place(i => PA.clone().lerp(PC, clamp(kAsk - i * .05)).setY(.9), t > tAsk && t < tMiss + .2);
    // 3,000円の粒: データベース → A の頭上 → （遅れ）→ キャッシュへ
    const tPut = P(101, .12), tIn = tPut + 1.0;
    if (t < tRead) old.visible = false;
    else {
      old.visible = true;
      if (t < tGot) old.position.copy(arc(DV, HOLD, ease(lin(t, tRead, tGot)), 1.4));
      else if (t < tPut) { const w = t - tGot; old.position.copy(HOLD).add(V3(.12 * Math.sin(w * 2.2), .1 * Math.sin(w * 1.3), 0)); }
      else old.position.copy(arc(HOLD, CV, ease(lin(t, tPut, tIn)), 1.6));
    }
    const stale = seg(t, tIn - .1, tIn + .4);
    old.material.color.set(BLUE).lerp(new THREE.Color(ACC), stale);
    // セリフ100: 管理者が 2,000円 をデータベースへ → 写しを消す
    const tW = P(100, .05), tWin = P(100, .35), tDel = P(100, .5), tDelIn = tDel + .8;
    if (t < tW) neu.visible = false;
    else { neu.visible = true; neu.position.copy(arc(V3(PB.x, 3.2, PB.z), DV, ease(lin(t, tW, tWin)), 1.4)); }
    const kDel = lin(t, tDel, tDelIn);
    del.place(i => PB.clone().lerp(PC, clamp(kDel - i * .05)).setY(.9), t > tDel && t < tDelIn + .1);
    // 部品の光り方
    sA.flash(.5 * pulse(t, tAsk, .4) + .4 * (t > tGot && t < tPut ? .5 + .5 * Math.sin((t - tGot) * 4) : 0));
    sB.flash(.5 * pulse(t, tW, .4) + .5 * pulse(t, tDel, .4));
    db.flash(.5 * pulse(t, tRead, .4) + .5 * pulse(t, tWin, .4));
    cache.flash(.6 * pulse(t, tMiss, .4) + .5 * pulse(t, tDelIn, .4) + .7 * stale);
    cTint(ACC, .35 * stale);
    S.render();
    const top = (p, h) => S.toPanel(p.clone().setY(h));
    return {
      A: top(PA, sA.top), B: top(PB, sB.top), cache: top(PC, cache.top), db: top(PD, db.top),
      ball: S.toPanel(old.position.clone().add(V3(0, .55, 0))), cacheVal: S.toPanel(CV.clone().add(V3(0, .5, 0))), dbVal: S.toPanel(DV.clone().add(V3(0, .5, 0))),
      tMiss, tRead, tGot, tW, tWin, tDel, tDelIn, tPut, tIn,
    };
  }
  return { canvas: S.canvas, draw };
})();

// =====================================================================
// stampede: 期限が切れた瞬間、外れた読み込みがデータベースの前に群がる
//   配置: 左に端末、左寄りにAPIサーバー、中央にキャッシュ（人気商品の写し）、右にデータベース
//   - セリフ154〜155: 読み込みの粒が次々にキャッシュへ入る（当たり）。写しは元気に光る
//   - セリフ156の頭（tE）: 期限が切れる。キャッシュが灰色になり、以後の粒はキャッシュの手前を素通りしてデータベースの前に並ぶ
//   - 並ぶ粒は最大80個（1個 = 5件のつもり。数は scene.html の数字で400まで数える）。オレンジ
//   - セリフ160〜161: 群れが脈打ち、データベースがオレンジに寄る
// =====================================================================
const stampede = (() => {
  const S = isoStage({ center: [-.8, 1.8, .6], halfWidth: 11.0 });
  S.scene.add(new THREE.AmbientLight('#ffffff', 1.5));
  const PS = V3(-6.2, 0, 0), PC = V3(-.4, 0, -1.2), PD = V3(6.6, 0, -1.2);
  const DEV = [V3(-11.6, 0, -2.4), V3(-11.6, 0, .4), V3(-11.6, 0, 3.2)];
  DEV.forEach(p => { const d = part('device'); d.g.position.copy(p); S.scene.add(d.g); });
  const srv = part('server'); srv.g.position.copy(PS); S.scene.add(srv.g);
  const cache = part('cache'); cache.g.position.copy(PC); S.scene.add(cache.g);
  const db = part('db'); db.g.position.copy(PD); S.scene.add(db.g);
  wire(S.scene, PS, PC, { arrow: true }); wire(S.scene, PC, PD, { arrow: true });
  const devDots = [...Array(6)].map(() => packet(S.scene, BLUE, .17));
  const cTint = tintOf(cache.g), dTint = tintOf(db.g);
  const N = 120, COLS = 10, ROWS = 8, NC = COLS * ROWS;
  const mBlue = matOf(BLUE), mAcc = matOf(ACC);
  const balls = [...Array(N)].map(() => { const s = new THREE.Mesh(new THREE.SphereGeometry(.2, 14, 10), mBlue); s.castShadow = true; s.visible = false; S.scene.add(s); return s; });
  // 群れの置き場（データベースの左手前）
  const slot = i => V3(1.9 + (i % COLS) * .44, .2, .5 + Math.floor(i / COLS) * .44);
  const SRVOUT = V3(PS.x + 1.0, .75, PS.z);

  function draw(t, { L, P }) {
    const t0 = L(154) + .3, tE = L(156) + .25, tFill = P(159, .7);
    const per = .22;     // 粒が出る間隔（見た目。実際の1秒2,000件はもっと細かい）
    // 期限が切れる前の粒: キャッシュへ（当たり）。切れたあとの粒: 群れの次の場所へ
    const nPre = Math.max(0, Math.floor((tE - t0) / per));
    const fillPer = (tFill - tE) / NC;
    let crowd = 0;
    for (let i = 0; i < N; i++) {
      const s = balls[i];
      let a, hit;
      if (i < Math.min(nPre, 40)) { a = tE - (Math.min(nPre, 40) - i) * per; hit = true; }
      else { const j = i - Math.min(nPre, 40); if (j >= NC) { s.visible = false; continue; } a = tE + j * fillPer; hit = false; }
      if (t < a || a < t0) { s.visible = false; continue; }
      const d = t - a;
      if (hit) {
        // 当たり: サーバーからキャッシュへ（0.6秒）、吸い込まれる
        const k = lin(d, 0, .6); s.visible = k < 1; s.material = mBlue; s.scale.setScalar(1 - .5 * k);
        s.position.copy(SRVOUT.clone().lerp(V3(PC.x, 1.0, PC.z), k)); continue;
      }
      // 外れ: キャッシュの手前を通って、群れの自分の場所へ（1.3秒）
      const j = i - Math.min(nPre, 40), to = slot(j);
      const k = lin(d, 0, 1.3);
      const mid = V3(PC.x, .75, PC.z + 1.7);
      const p = k < .45 ? SRVOUT.clone().lerp(mid, k / .45) : arc(mid, to, (k - .45) / .55, .9);
      s.visible = true; s.scale.setScalar(1); s.position.copy(p);
      s.material = k > .9 ? mAcc : mBlue;
      if (k >= 1) { crowd++; s.position.y = .2 + .08 * Math.max(0, Math.sin((t - L(160)) * 6 + j * .7)) * (t > L(160) ? 1 : 0); }
    }
    // 端末からサーバーへ
    devDots.forEach((dd, j) => {
      const pp = .5, tt = t - t0 - j * pp / devDots.length;
      if (tt < 0) { dd.place(() => V3(), false); return; }
      const n = Math.floor(tt / pp), k = (tt % pp) / pp;
      dd.place(i => DEV[(n + j) % 3].clone().lerp(V3(PS.x - .9, 0, PS.z), clamp(k - i * .05)).setY(.55), true);
    });
    const gone = seg(t, tE, tE + .4);
    cTint('#CBD5E1', .75 * gone);
    cache.flash(.3 * (1 - gone) * pulse((t * 4) % 1, .5, .5) + .6 * pulse(t, tE, .3));
    const kc = clamp(crowd / NC);
    dTint(ACC, .6 * kc); db.flash(.3 * kc + .3 * pulse(t, tE + .9, .4));
    srv.flash(.25 * pulse((t * 3) % 1, .5, .5));
    S.render();
    const top = (p, h) => S.toPanel(p.clone().setY(h));
    return { srv: top(PS, srv.top), cache: top(PC, cache.top), db: top(PD, db.top), crowd: S.toPanel(V3(3.9, .6, 2.6)), tE, tFill, k: kc };
  }
  return { canvas: S.canvas, draw };
})();

window.G3D = { W, H, flood, stale, stampede, ready: true };
