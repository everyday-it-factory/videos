// 動画b001 APIとは？ の3D場面（three.js）。作り方の決まりは docs/3d-scenes.md
//
// rr: 「頼みごと（リクエスト）と返事（レスポンス）」の往復（第4章、セリフ69〜75）
//   使う側（ノートPC）→ APIのサーバー → データベース と、オレンジの粒（頼みごと）が行き、
//   青い粒（返事）が戻る。1回目はデータベースまで行って「200」、2回目は打ち間違いでサーバーが「404」を返す
import * as THREE from 'three';
import { W, H, ACC, BLUE, isoStage, part, wire, packet } from '../../../tools/scene-parts/parts3d.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const seg = (t, a, b) => ease((t - a) / (b - a));
const pulse = (t, at, w = .5) => Math.max(0, 1 - Math.abs(t - at) / w);

const rr = (() => {
  const S = isoStage({ center: [0, .8, 0], halfWidth: 8.6 });
  S.scene.add(new THREE.AmbientLight('#ffffff', 1.2));   // 床が暗く写るのを防ぐ（ほかの回の3Dと同じ明るさにそろえる）
  const X = { dev: new THREE.Vector3(-5.2, 0, 0), srv: new THREE.Vector3(0, 0, 0), db: new THREE.Vector3(5.2, 0, 0) };
  const P = { dev: part('device'), srv: part('server'), db: part('db') };
  for (const k in P) { P[k].g.position.copy(X[k]); S.scene.add(P[k].g); }
  const w1 = wire(S.scene, X.dev, X.srv), w2 = wire(S.scene, X.srv, X.db);
  const req = packet(S.scene, ACC), res = packet(S.scene, BLUE);
  // 行きは線の少し手前側（z+）、帰りは奥側（z-）を通して、行きと帰りが重ならないようにする
  const go = (w, k) => w.at(k).setY(.75).add(new THREE.Vector3(0, 0, .45));
  const back = (w, k) => w.at(k).setY(.75).add(new THREE.Vector3(0, 0, -.45));

  // 1往復の時刻表。full=true ならデータベースまで行く（200）、false ならサーバーで折り返す（404）
  function trip(a, full) {
    const d = 1.2;
    const s = { a, srvIn: a + d, dbIn: full ? a + 2 * d : null };
    s.backStart = full ? s.dbIn + .35 : s.srvIn + .45;
    s.srvBack = full ? s.backStart + d : null;
    s.devIn = (full ? s.srvBack : s.backStart) + d;
    return s;
  }
  function posReq(tt, s) {
    if (tt < s.srvIn) return go(w1, seg(tt, s.a, s.srvIn));
    if (s.dbIn) return go(w2, seg(tt, s.srvIn + .1, s.dbIn));
    return go(w1, 1);
  }
  function posRes(tt, s) {
    if (s.srvBack && tt < s.srvBack) return back(w2, 1 - seg(tt, s.backStart, s.srvBack));
    return back(w1, 1 - seg(tt, s.srvBack ? s.srvBack + .1 : s.backStart, s.devIn));
  }

  function draw(t, { L, P: Pt }) {
    const trips = [trip(L(70) + .6, true), trip(Pt(71, .25), true), trip(L(72) + .5, false)];
    // いま動いている往復（最後に始まったもの）
    let cur = null; for (const s of trips) if (t >= s.a - .05) cur = s;
    let tag = null;
    if (cur) {
      const reqEnd = cur.dbIn ?? cur.srvIn;
      req.place(i => posReq(t - i * .07, cur), t < reqEnd + .1);
      res.place(i => posRes(t - i * .07, cur), t > cur.backStart - .05 && t < cur.devIn + .9);
      w1.set(t < cur.srvIn ? ACC : (t > (cur.srvBack ?? cur.backStart) && t < cur.devIn ? BLUE : null));
      w2.set(cur.dbIn && t > cur.srvIn && t < cur.dbIn ? ACC : (cur.srvBack && t > cur.backStart && t < cur.srvBack ? BLUE : null));
      P.srv.flash(pulse(t, cur.srvIn + .1, .6));
      P.db.flash(cur.dbIn ? pulse(t, cur.dbIn + .1, .6) : 0);
      P.dev.flash(pulse(t, cur.devIn + .1, .6));
      // 返事の番号の札は、青い粒の真上について行き、使う側に届いたあとは次の往復までそこに残る
      if (t > cur.backStart - .05) tag = { pos: S.toPanel(posRes(Math.min(t, cur.devIn), cur).setY(2.4)), code: cur.dbIn ? 200 : 404, k: seg(t, cur.backStart, cur.backStart + .3) };
    } else { req.place(() => go(w1, 0), false); res.place(() => back(w1, 0), false); w1.set(null); w2.set(null); }
    S.render();
    const lab = k => S.toPanel(X[k].clone().setY(P[k].top));
    return { dev: lab('dev'), srv: lab('srv'), db: lab('db'), tag };
  }
  return { canvas: S.canvas, draw };
})();

window.G3D = { W, H, rr, ready: true };
