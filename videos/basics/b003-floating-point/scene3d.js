// 3D場面（three.js）。作り方の決まりは docs/3d-scenes.md
//
// bits: 0.1 が入っている64ビットを、床の上にブロックとして1列に並べる。
//   左から 符号1ビット（灰）・指数11ビット（青）・仮数52ビット（オレンジ）。1のビットは濃い色、0のビットはうすい色
//   セリフ58で64個が左から順に現れ、セリフ59で「符号 → 指数 → 仮数」の順に、その部分だけが持ち上がって光る
//   ビットは部品の辞書の「部品」（サーバーなど）ではなく、メモリの中の0と1そのものなので、四角いブロックで描く
import * as THREE from 'three';
import { W, H, isoStage, tone } from '../../../tools/scene-parts/parts3d.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const seg = (t, a, b) => ease((t - a) / (b - a));
const INK = '#1F2937';

// Python 3.13 で struct.pack('>d', 0.1) から取り出した並び（符号・指数・仮数）
const BITS = '0' + '01111111011' + '1001100110011001100110011001100110011001100110011010';
const SEG = i => i === 0 ? 0 : i <= 11 ? 1 : 2;
const COL = ['#6B7280', '#2F6FB0', '#E4572E'];

const bits = (() => {
  const N = 64, step = 1.18;
  const X0 = -(N - 1) * step / 2 - 1.2;   // 区切りのすき間（符号と指数の間、指数と仮数の間）の分だけ左へ
  const xOf = i => X0 + i * step + (i >= 1 ? 1.2 : 0) + (i >= 12 ? 1.2 : 0);
  const S = isoStage({ center: [0, 1.2, 0], halfWidth: 42, dir: [2, 6, 12] });
  const blocks = [];
  for (let i = 0; i < N; i++) {
    const one = BITS[i] === '1';
    const m = new THREE.MeshStandardMaterial({ color: '#E5E7EB', roughness: .9, metalness: 0 });
    const b = new THREE.Mesh(new THREE.BoxGeometry(1, 1.6, 1.6), m);
    b.castShadow = true; b.position.set(xOf(i), .8, 0);
    b.add(new THREE.LineSegments(new THREE.EdgesGeometry(b.geometry), new THREE.LineBasicMaterial({ color: INK, transparent: true, opacity: .6 })));
    S.scene.add(b);
    blocks.push({ b, m, one, s: SEG(i), lit: tone(COL[SEG(i)], one ? .5 : .86) });
  }
  const gray = new THREE.Color('#E5E7EB');

  function draw(t, { L, P }) {
    const lift = [seg(t, P(59, 0), P(59, .12)), seg(t, P(59, .35), P(59, .47)), seg(t, P(59, .65), P(59, .77))];
    blocks.forEach((o, i) => {
      // 現れる: セリフ58の前半で、左から順に
      const k = seg(t, L(57) + .2 + i * .02, L(57) + .5 + i * .02);
      o.b.scale.set(1, Math.max(.001, k), 1);
      // 色が付く: 自分の部分の番が来たら
      o.m.color.copy(gray).lerp(o.lit, lift[o.s]);
      // 持ち上がる: いま話している部分だけ少し浮く（話し終わったら戻る）
      const now = o.s === 0 ? (t > P(59, 0) && t < P(59, .35)) : o.s === 1 ? (t > P(59, .35) && t < P(59, .65)) : (t > P(59, .65) && t < P(59, 1));
      const up = now ? seg(t, P(59, [0, .35, .65][o.s]), P(59, [0, .35, .65][o.s]) + .4) : 0;
      o.b.position.y = .8 * k + up * .9;
    });
    S.render();
    const mid = (a, b) => new THREE.Vector3((xOf(a) + xOf(b)) / 2, 2.4, 0);
    return { s: S.toPanel(mid(0, 0)), e: S.toPanel(mid(1, 11)), m: S.toPanel(mid(12, 63)) };
  }
  return { canvas: S.canvas, draw };
})();

window.G3D = { W, H, bits, ready: true };
