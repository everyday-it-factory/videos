// 動画b010（URLを打ってから画面が出るまで）の3D場面。作り方の決まりは docs/3d-scenes.md
//
// shake: 左にノートPC（ブラウザ）、右にラック（サーバー）。粒が行き来する（第3章、セリフ34〜46）
//   セリフ36: SYN（オレンジ、ブラウザ→サーバー）。38: SYN,ACK（青、サーバー→ブラウザ）、ACK（オレンジ）
//   セリフ43: TLSのあいさつ（オレンジ）。44: 証明書を持った返事（緑、サーバー→ブラウザ）
//   往復の数（SYN,ACK が届いて1、TLSの返事が届いて2）と、粒の画面上の位置を返す。文字は scene.html が重ねる
// 動きはすべて t（秒）から計算する（同じ t なら毎回同じ絵）
import * as THREE from 'three';
import { W, H, ACC, BLUE, isoStage, part, wire, packet } from '../../../tools/scene-parts/parts3d.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const seg = (t, a, b) => ease((t - a) / (b - a));
const lin = (t, a, b) => clamp((t - a) / (b - a));
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const GREEN = '#2E8B57';

const shake = (() => {
  const S = isoStage({ center: [0, 1.2, 0], halfWidth: 8.6 });
  S.scene.add(new THREE.AmbientLight('#ffffff', 1.0));
  const CL = V3(-4.6, 0, 0), SV = V3(4.6, 0, 0);
  const cli = part('device'); cli.g.position.copy(CL); S.scene.add(cli.g);
  const srv = part('server'); srv.g.position.copy(SV); S.scene.add(srv.g);
  const w = wire(S.scene, CL, SV, { gap: 1.3, arrow: false });
  const pk = [packet(S.scene, ACC, .45), packet(S.scene, BLUE, .45), packet(S.scene, ACC, .45), packet(S.scene, ACC, .45), packet(S.scene, GREEN, .5)];
  // [出発, 到着, 向き(1 = ブラウザ→サーバー)]
  const plan = P => [[P(36, .3), P(36, .8), 1], [P(38, .05), P(38, .35), -1], [P(38, .55), P(38, .85), 1], [P(43, .5), P(43, .9), 1], [P(44, .1), P(44, .5), -1]];
  function draw(t, { L, E, P }) {
    const pl = plan(P), msgs = [];
    const flying = pl.findIndex(([a, b]) => t > a && t < b);
    w.set(flying < 0 ? null : [ACC, BLUE, ACC, ACC, GREEN][flying]);   // 粒が通っている間、線をその色にする
    pl.forEach(([a, b, dir], i) => {
      const k = lin(t, a, b), on = t > a && t < b + .35;
      const pos = j => { const kk = clamp(lin(t - j * .05, a, b)); const p = w.at(dir > 0 ? kk : 1 - kk); return V3(p.x, p.y + .45, p.z); };
      pk[i].place(pos, on);
      const head = pos(0);
      if (i < 3) msgs.push({ op: on ? seg(t, a, a + .2) * (1 - seg(t, b + .1, b + .35)) : 0, pos: S.toPanel(head) });
      if (i === 4) cert = { op: on ? 1 - seg(t, b + .1, b + .35) : 0, pos: S.toPanel(head) };
    });
    cli.flash(Math.max(0, 1 - Math.abs(t - pl[1][1]) * 3) + Math.max(0, 1 - Math.abs(t - pl[4][1]) * 3));
    srv.flash(Math.max(0, 1 - Math.abs(t - pl[0][1]) * 3) + Math.max(0, 1 - Math.abs(t - pl[3][1]) * 3));
    const trips = (t > pl[1][1] ? 1 : 0) + (t > pl[4][1] ? 1 : 0);
    S.render();
    return { client: S.toPanel(V3(CL.x, cli.top, CL.z)), server: S.toPanel(V3(SV.x, srv.top, SV.z)), trips, msgs, cert };
  }
  let cert = { op: 0, pos: { x: 0, y: 0 } };
  return { canvas: S.canvas, draw };
})();

window.G3D = { W, H, shake, ready: true };
