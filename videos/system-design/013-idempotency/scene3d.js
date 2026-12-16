// 動画013（冪等性）の3D場面。作り方の決まりは docs/3d-scenes.md
//
// - 見た目は「明るい背景の立体」。部品は共通の部品 tools/scene-parts/parts3d.js を使う（端末・サーバー・データベース）
// - 文字は3Dの中に描かず、scene.html 側のHTMLで重ねる。3Dの点の画面上の位置は toPanel() で求めて返す
// - 色の意味: 青 = ふつうの依頼、緑 = 成功の返事、金色 = 引かれたお金、オレンジ = 二重に引かれたお金
// - lost: 返事だけが途中で消え、送り直しで2枚目のお金が引かれる（セリフ52〜56）
// - race: 同じ名札の依頼が2つほぼ同時に届き、どちらも台帳で「なし」と言われて、2回引かれる（セリフ119〜122）
import * as THREE from 'three';
import { W, H, ACC, BLUE, isoStage, part, wire, packet } from '../../../tools/scene-parts/parts3d.js';

// ---------- 小道具 ----------
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const seg = (t, a, b) => ease((t - a) / (b - a));
const pulse = (t, at, w = .5) => Math.max(0, 1 - Math.abs(t - at) / w);   // at 秒の前後 w 秒だけ 0→1→0
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const GREEN = '#2E8B57', GOLD = '#E8B923';

// 硬貨（引かれたお金）。平たい円柱を、カメラのほうへ少し起こして置く
function coin(scene, color) {
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color, roughness: .5, metalness: 0, emissive: color, emissiveIntensity: .25 });
  const c = new THREE.Mesh(new THREE.CylinderGeometry(.7, .7, .18, 40), m); c.castShadow = true; g.add(c);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(.7, .05, 8, 40), new THREE.MeshStandardMaterial({ color: '#7C5A10', roughness: .6 }));
  rim.rotation.x = Math.PI / 2; g.add(rim);
  g.rotation.x = Math.PI / 2 - .35;   // 立てて、少し上を向ける（表が見える）
  g.visible = false; scene.add(g);
  return g;
}
// 放物線で飛ばす（from → to、高さ h）
const arc = (from, to, k, h = 1.6) => from.clone().lerp(to, k).setY(lerp(from.y, to.y, k) + 4 * h * k * (1 - k));
const lerp = (a, b, k) => a + (b - a) * k;

// =====================================================================
// lost: 返事だけが消える
// =====================================================================
const lost = (() => {
  const S = isoStage({ center: [0, .9, .6], halfWidth: 8.5 });
  const X = { dev: V3(-5, 0, 0), srv: V3(0, 0, 0), db: V3(5, 0, 0) };
  const P = { dev: part('device'), srv: part('server'), db: part('db') };
  for (const k in P) { P[k].g.position.copy(X[k]); S.scene.add(P[k].g); }
  S.scene.add(new THREE.AmbientLight('#ffffff', 1.5));   // 明るい背景に寄せる（共通の光だけだと床が灰色に沈む）
  const w1 = wire(S.scene, X.dev, X.srv), w2 = wire(S.scene, X.srv, X.db);
  const req = packet(S.scene, BLUE), res = packet(S.scene, GREEN);
  const c1 = coin(S.scene, GOLD), c2 = coin(S.scene, ACC);
  const C1 = V3(3.4, .8, 3.6), C2 = V3(5.4, .8, 3.6);   // 硬貨が落ち着く場所（データベースの手前）
  // 返事のかけら（消えるときに散る）
  const fm = new THREE.MeshStandardMaterial({ color: GREEN, roughness: .4, transparent: true });
  const frags = [...Array(8)].map((_, i) => { const s = new THREE.Mesh(new THREE.SphereGeometry(.11, 12, 8), fm); const a = i / 8 * Math.PI * 2; s.userData.d = V3(Math.cos(a), .6 + .5 * Math.sin(a * 3), Math.sin(a)).normalize(); S.scene.add(s); return s; });

  // 依頼が dev → srv → db と流れる道（a: 出発、m: サーバー、b: データベース）
  const route = (tt, a, m, b) => tt < m ? w1.at(seg(tt, a, m)).setY(.75) : w2.at(seg(tt, m + .1, b)).setY(.75);

  function draw(t, { L, P: Pt }) {
    // 1回目: 依頼 → 支払い → 1枚目
    const a1 = L(52) + .4, m1 = Pt(52, .3), b1 = Pt(52, .5);
    // 2回目（送り直し）: セリフ55の頭から、セリフ56の頭でデータベースに届く
    const a2 = L(55) + .2, b2 = Math.max(L(56) + .1, a2 + 1.4), m2 = (a2 + b2) / 2;
    const on1 = t > a1 - .05 && t < b1 + .1, on2 = t > a2 - .05 && t < b2 + .1;
    if (on2) req.place(i => route(t - i * .07, a2, m2, b2), true);
    else req.place(i => route(t - i * .07, a1, m1, b1), on1);
    w1.set((t > a1 && t < m1) || (t > a2 && t < m2) ? BLUE : null);
    w2.set((t > m1 && t < b1) || (t > m2 && t < b2) ? BLUE : null);
    P.srv.flash(Math.max(pulse(t, m1 + .1, .5), pulse(t, m2 + .1, .5)));
    P.db.flash(Math.max(pulse(t, b1 + .1, .6), pulse(t, b2 + .1, .6)));

    // 硬貨: データベースから飛び出して手前に落ちる
    const dbTop = X.db.clone().setY(P.db.top);
    const k1 = seg(t, b1 + .1, b1 + .8), k2 = seg(t, b2 + .1, b2 + .8);
    c1.visible = t > b1 + .1; c1.position.copy(arc(dbTop, C1, k1));
    c2.visible = t > b2 + .1; c2.position.copy(arc(dbTop, C2, k2));
    c2.scale.setScalar(1 + .25 * pulse(t, b2 + .9, .5));

    // 返事: サーバーを出て、途中で消える（かけらが散る）
    const r0 = Math.max(Pt(52, .8), b1 + .5), rMid = Math.max(L(53) + .25, r0 + .6);
    const back = k => w1.at(1 - k).setY(.75);
    res.place(i => back(.5 * seg(t - i * .07, r0, rMid)), t > r0 - .05 && t < rMid);
    const fk = seg(t, rMid, rMid + .9), mid = back(.5);
    fm.opacity = 1 - fk;
    frags.forEach(s => { s.visible = t > rMid && fk < 1; s.position.copy(mid.clone().add(s.userData.d.clone().multiplyScalar(.2 + 1.3 * fk))); });

    S.render();
    const lab = k => S.toPanel(X[k].clone().setY(P[k].top));
    return { dev: lab('dev'), srv: lab('srv'), db: lab('db'), c1: S.toPanel(C1), c2: S.toPanel(C2), k1: seg(t, b1 + .8, b1 + 1.1), k2: seg(t, b2 + .8, b2 + 1.1) };
  }
  return { canvas: S.canvas, draw };
})();

// =====================================================================
// race: 同じ名札の依頼が2つ、ほぼ同時に届く
// =====================================================================
const race = (() => {
  const S = isoStage({ center: [0, .9, .8], halfWidth: 9 });
  const X = { dev: V3(-6, 0, 0), srv: V3(0, 0, 0), db: V3(6, 0, 0) };
  const P = { dev: part('device'), srv: part('server'), db: part('db') };
  for (const k in P) { P[k].g.position.copy(X[k]); S.scene.add(P[k].g); }
  S.scene.add(new THREE.AmbientLight('#ffffff', 1.5));   // 明るい背景に寄せる（共通の光だけだと床が灰色に沈む）
  const w1 = wire(S.scene, X.dev, X.srv), w2 = wire(S.scene, X.srv, X.db);
  // キーの台帳: サーバーの手前に置いた板（データ。部品の辞書の形ではない）。何も書かれていない
  const LED = V3(0, 0, 2.6);
  const led = new THREE.Group();
  const lm = new THREE.MeshStandardMaterial({ color: '#FFF7E0', roughness: .9 });
  const board = new THREE.Mesh(new THREE.BoxGeometry(2.4, .16, 1.5), lm); board.position.y = .08; board.castShadow = true; board.receiveShadow = true; led.add(board);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(2.56, .1, 1.66), new THREE.MeshStandardMaterial({ color: '#D99A1E', roughness: .8 })); frame.position.y = .03; led.add(frame);
  led.position.copy(LED); S.scene.add(led);
  const p1 = packet(S.scene, BLUE), p2 = packet(S.scene, BLUE);
  const c1 = coin(S.scene, GOLD), c2 = coin(S.scene, ACC);
  const C1 = V3(4.6, .8, 3.6), C2 = V3(6.6, .8, 3.6);
  const OFF = [V3(0, 0, -.35), V3(0, 0, .35)];   // 2本の依頼が重ならないよう、手前と奥に少しずらす

  // 1つの依頼の位置。d = 遅れ（秒）。台帳をのぞいてから、データベースへ
  function pos(tt, d, o, T) {
    const s = tt - d;
    if (s < T.m) return w1.at(seg(s, T.a, T.m)).setY(.75).add(o);
    const peek = LED.clone().setY(.9).add(V3(o.z * 2.2, 0, 0));          // 台帳の上（左右に並ぶ）
    const srvP = X.srv.clone().setY(.75).add(V3(.9, 0, 0)).add(o);
    if (s < T.p) return X.srv.clone().setY(.75).add(o).lerp(peek, seg(s, T.m, T.m + .4));
    if (s < T.g) return peek.clone().lerp(srvP, seg(s, T.p, T.p + .35));
    return w2.at(seg(s, T.g, T.b)).setY(.75).add(o);
  }

  function draw(t, { L, P: Pt }) {
    const T = { a: Pt(119, .4), m: Pt(119, .8), p: Pt(120, .65), g: Pt(120, .78), b: Math.max(L(121) + .1, Pt(120, .95)) };
    const d2 = .3;   // 2つ目は少し遅れて（実際は0.1秒差。見やすいように広げている）
    const vis = d => t > T.a + d - .05 && t < T.b + d + .1;
    p1.place(i => pos(t - i * .07, 0, OFF[0], T), vis(0));
    p2.place(i => pos(t - i * .07, d2, OFF[1], T), vis(d2));
    w1.set(t > T.a && t < T.m + d2 ? BLUE : null);
    w2.set(t > T.g && t < T.b + d2 ? BLUE : null);
    // 台帳をのぞく間、台帳を光らせる（「まだ空っぽ」）
    const look = Math.max(pulse(t, (T.m + T.p) / 2, (T.p - T.m) / 2 + .2), 0);
    lm.color.set('#FFF7E0').lerp(new THREE.Color('#FDE68A'), look);
    P.srv.flash(pulse(t, T.m + .1, .5));
    P.db.flash(Math.max(pulse(t, T.b + .1, .5), pulse(t, T.b + d2 + .1, .5)));

    const dbTop = X.db.clone().setY(P.db.top);
    const k1 = seg(t, T.b + .1, T.b + .8), k2 = seg(t, T.b + d2 + .1, T.b + d2 + .8);
    c1.visible = t > T.b + .1; c1.position.copy(arc(dbTop, C1, k1));
    c2.visible = t > T.b + d2 + .1; c2.position.copy(arc(dbTop, C2, k2));
    c2.scale.setScalar(1 + .25 * pulse(t, T.b + d2 + .9, .5));

    S.render();
    const lab = k => S.toPanel(X[k].clone().setY(P[k].top));
    const head = (pk, d) => S.toPanel(pos(t, d, OFF[pk === p1 ? 0 : 1], T).add(V3(0, .5, 0)));
    return {
      dev: lab('dev'), srv: lab('srv'), db: lab('db'), led: S.toPanel(LED.clone().setY(.2)),
      p1: head(p1, 0), p2: head(p2, d2), v1: vis(0) && t < T.g ? 1 : 0, v2: vis(d2) && t < T.g + d2 ? 1 : 0,
      c2: S.toPanel(C2), k2: seg(t, T.b + d2 + .8, T.b + d2 + 1.1),
    };
  }
  return { canvas: S.canvas, draw };
})();

window.G3D = { W, H, lost, race, ready: true };
