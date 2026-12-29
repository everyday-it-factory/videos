// 3D場面（three.js）。作り方の決まりは docs/3d-scenes.md
//
// bits: 0.1 が入っている64ビットを、床の上にブロックとして並べる。
//   16個ずつ4段。左上から 符号1ビット（灰）・指数11ビット（青）・仮数52ビット（オレンジ）。1のビットは濃い色、0のビットはうすい色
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
  // 64個を 16個ずつ4段に並べる（1列だと細長くなりすぎて、ブロックが小さくしか写らないため）。
  // 左上から右へ読み、段の終わりで次の段へ。奥の段が先頭（符号・指数）、手前の段ほど後ろの桁
  const N = 64, C = 16, step = 1.3, rowGap = 1.9;
  const pos = i => new THREE.Vector3((i % C - (C - 1) / 2) * step, 0, (Math.floor(i / C) - 1.5) * rowGap);
  const S = isoStage({ center: [0, .6, 0], halfWidth: 15.5 });
  // 部品の辞書の部品を使うほかの回と同じく、全体を明るくする光を足す（ないと床もブロックも暗い灰色に写る）
  S.scene.add(new THREE.AmbientLight('#ffffff', 1.2));
  const blocks = [];
  for (let i = 0; i < N; i++) {
    const one = BITS[i] === '1';
    const m = new THREE.MeshStandardMaterial({ color: '#E5E7EB', roughness: .9, metalness: 0 });
    const b = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.4, 1.4), m);
    b.castShadow = true; b.position.copy(pos(i)).setY(.7);
    b.add(new THREE.LineSegments(new THREE.EdgesGeometry(b.geometry), new THREE.LineBasicMaterial({ color: INK, transparent: true, opacity: .6 })));
    S.scene.add(b);
    blocks.push({ b, m, one, s: SEG(i), lit: tone(COL[SEG(i)], one ? .5 : .86) });
  }
  const gray = new THREE.Color('#E5E7EB');
  const START = [0, .35, .65];

  function draw(t, { L, E, P }) {
    const lift = START.map(f => seg(t, P(59, f), P(59, f + .12)));
    blocks.forEach((o, i) => {
      // 現れる: セリフ57〜58で、左上から順に
      const k = seg(t, L(57) + .2 + i * .025, L(57) + .5 + i * .025);
      o.b.scale.set(1, Math.max(.001, k), 1);
      // 色が付く: 自分の部分の番が来たら
      o.m.color.copy(gray).lerp(o.lit, lift[o.s]);
      // 持ち上がる: いま話している部分だけ少し浮く（次の部分の番が来たら戻る）
      const end = o.s < 2 ? P(59, START[o.s + 1]) : E(59);
      const up = t > P(59, START[o.s]) && t < end ? seg(t, P(59, START[o.s]), P(59, START[o.s]) + .4) : 0;
      // セリフ58の間、左上から右下へ波が1回通る（64個を1つずつ数えるように）
      const wave = t > L(58) && t < E(58) ? Math.max(0, 1 - Math.abs(i - (t - L(58)) / Math.max(.1, E(58) - L(58)) * 70) / 3) : 0;
      o.b.position.y = .7 * k + up * .8 + wave * .5;
    });
    S.render();
    const top = (i, y = 2.4) => pos(i).setY(y);
    const midOf = (a, b, y) => top(a, y).add(top(b, y)).multiplyScalar(.5);
    return { s: S.toPanel(top(0, 2.6)), e: S.toPanel(midOf(1, 11, 2.6)), m: S.toPanel(midOf(48, 63, 0).add(new THREE.Vector3(0, 0, 1.4))) };
  }
  return { canvas: S.canvas, draw };
})();

window.G3D = { W, H, bits, ready: true };
