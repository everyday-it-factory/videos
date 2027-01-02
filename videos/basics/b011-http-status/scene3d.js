// 動画b011（HTTPステータスコード）の3D場面。作り方の決まりは docs/3d-scenes.md
//
// relay: 左にノートPC（ブラウザ）、真ん中に中継のサーバー（ロードバランサー）、右にアプリのサーバー（第4章、セリフ51〜61）
//   51: 依頼（オレンジ）がノートPC→中継→アプリへ
//   53: アプリが 500 を書き、返事（青）がアプリ→中継→ノートPC（中継は素通し）
//   55: 依頼が行き、アプリから崩れた返事（灰）が中継で止まる → 中継が 502 を書いてノートPCへ
//   56: 依頼が行き、アプリは返事をしない（砂時計は scene.html が重ねる）→ 中継が 504 を書いてノートPCへ
//   59: 依頼が行き、アプリが 503 を書いて返す
//   札を書いた部品を光らせ、粒の画面上の位置と、いま見せる札の番号を返す。文字は scene.html が重ねる
// 動きはすべて t（秒）から計算する（同じ t なら毎回同じ絵）
import * as THREE from 'three';
import { W, H, ACC, BLUE, isoStage, part, wire, packet } from '../../../tools/scene-parts/parts3d.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const lin = (t, a, b) => clamp((t - a) / (b - a));
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const GRAY = '#9CA3AF';

const relay = (() => {
  const S = isoStage({ center: [0, 1.2, 0], halfWidth: 10.5 });
  S.scene.add(new THREE.AmbientLight('#ffffff', 1.0));
  const POS = [V3(-7, 0, 0), V3(0, 0, 0), V3(7, 0, 0)];
  const parts = [part('device'), part('lb'), part('server')];
  parts.forEach((p, i) => { p.g.position.copy(POS[i]); S.scene.add(p.g); });
  const w1 = wire(S.scene, POS[0], POS[1], { gap: 1.4, arrow: false });
  const w2 = wire(S.scene, POS[1], POS[2], { gap: 1.4, arrow: false });
  const req = packet(S.scene, ACC, .45), ret = packet(S.scene, BLUE, .45), bad = packet(S.scene, GRAY, .45);
  // 0〜2 の位置 x（0=ノートPC、1=中継、2=アプリ）を、線の上の点にする
  const at = x => { const p = x <= 1 ? w1.at(x) : w2.at(x - 1); return V3(p.x, p.y + .45, p.z); };
  // 行き来の予定: [出発, 到着, 出発の位置, 到着の位置, 粒, 札の番号（なし＝""）, 札を書いた部品の番号]
  const plan = P => [
    [P(51, .15), P(51, .85), 0, 2, req, "", -1],
    [P(53, .35), P(53, .95), 2, 0, ret, "500", 2],
    [P(55, .0), P(55, .25), 0, 2, req, "", -1],
    [P(55, .3), P(55, .55), 2, 1, bad, "", -1],
    [P(55, .62), P(55, .95), 1, 0, ret, "502", 1],
    [P(56, .0), P(56, .25), 0, 2, req, "", -1],
    [P(56, .65), P(56, .95), 1, 0, ret, "504", 1],
    [P(59, .0), P(59, .25), 0, 2, req, "", -1],
    [P(59, .35), P(59, .9), 2, 0, ret, "503", 2],
  ];
  function draw(t, { L, E, P }) {
    const pl = plan(P), shown = new Set();
    let label = { op: 0, pos: { x: 0, y: 0 }, code: "" }, writer = -1, flying = null;
    pl.forEach(([a, b, from, to, pk, code, who]) => {
      const on = t > a && t < b + .25;
      if (!on) return;
      shown.add(pk);
      const x = j => from + (to - from) * ease(lin(t - j * .05, a, b));
      pk.place(j => at(x(j)), true);
      if (t < b) flying = pk === req ? ACC : pk === ret ? BLUE : GRAY;
      if (code) { label = { op: Math.min(1, (t - a) * 4) * (1 - clamp((t - b) * 4)), pos: S.toPanel(at(x(0))), code }; writer = who; }
    });
    [req, ret, bad].forEach(pk => { if (!shown.has(pk)) pk.place(() => V3(0, -5, 0), false); });
    w1.set(flying); w2.set(flying);
    // 札を書いた部品を、書いた瞬間の前後で光らせる
    const fl = [0, 0, 0];
    pl.forEach(([a, , , , , code, who]) => { if (code && who >= 0) fl[who] = Math.max(fl[who], 1 - Math.abs(t - a) * 2.5); });
    parts.forEach((p, i) => p.flash(Math.max(0, fl[i])));
    S.render();
    return { nodes: POS.map((p, i) => S.toPanel(V3(p.x, parts[i].top, p.z))), label, writer };
  }
  return { canvas: S.canvas, draw };
})();

window.G3D = { W, H, relay, ready: true };
