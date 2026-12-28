// 動画の3D場面で使う共通の部品（three.js）。両シリーズで共有する。作り方の決まりは docs/3d-scenes.md
//
// 見た目は「明るい背景の立体（アイソメトリック）」（2026-12-11、ユーザーが比較ページで選んだ案B）
// - 斜め上から、遠近感のないカメラ（正投影）で見る。奥の物も手前の物も同じ大きさに写るので、部品を比べやすい
// - 面の明るさの違い（上が明るく、横が暗い）と、墨色の細い輪郭線で形を見せる。床に影を落とす
// - 光のにじみ（ブルーム）は使わない。明るい背景では効果がほとんど見えず、書き出しも遅くなるため
//
// 部品の形は「形の辞書」で決めてある（2Dのアイコン tools/scene-parts/icons2d.js と同じ形）。
//   サーバー = 前面に段が並ぶラック / データベース = 円柱の3段重ね / キャッシュ = メモリの基板と稲妻
//   利用者の端末 = ノートPCとスマホ / ロードバランサー = 1本が2本に分かれる矢印 / キュー = 箱が並んだ受け皿
//   外のサービス（カード会社など、自分たちの外にあるシステム） = 雲
//   レートリミッター（数えて、超えた分を止める係） = 門（2本の柱・上の梁に回数のランプ・柱の間の縞の遮断棒）。動画016で追加
//   ブルームフィルタ（「ない」を安く確かめる、0と1の列） = 低い台の上に小さなマスが横一列（0は灰色、1は青く点る）。動画020で追加
//   AIのモデル（LLM。文章を作るAI） = 角を落とした台の上に立てた板。板の前面に文字の行3本、上に4つの角の光の印。動画b002で追加
//   道具（AIに渡すツール） = 取っ手つきの道具箱と、上に載せたスパナ。動画b002で追加
// 新しい種類が要るときは、ここと icons2d.js の両方に足してから使う（同じ物を回ごとに違う形で描かない）
//
// 使い方（各回の scene3d.js から）:
//   import { isoStage, part, wire, packet } from '../../../tools/scene-parts/parts3d.js';
//   const S = isoStage({ center: [0, .6, 0], halfWidth: 9 });
//   const srv = part('server'); srv.g.position.set(0, 0, 0); S.scene.add(srv.g);
//   draw(t) の中で srv.flash(0〜1) → S.render() → S.toPanel(3Dの点) で名札の位置を返す
// 動きはすべて t（秒）から計算する。Math.random() や時計は使わない（同じ t なら毎回同じ絵）
import * as THREE from 'three';

export const W = 1920, H = 1080;   // パネルの大きさ（scene.html の .panel3d と同じ）
export const BG = '#EEF2F7';       // 背景。scene.html の .panel3d の background と同じにする
const INK = '#1F2937';
export const ACC = '#E4572E';      // 主役の色（依頼・強調）。scene.html の --acc と同じ
export const BLUE = '#2F6FB0';     // 返事・2つ目の色。scene.html の --blue と同じ

// 形の辞書：種類ごとの名前と色。色の意味は全部の回で変えない
export const TYPE = {
  device: { name: '利用者の端末', c: '#6B7280' },
  lb:     { name: 'ロードバランサー', c: '#7C5CBF' },
  server: { name: 'サーバー', c: BLUE },
  cache:  { name: 'キャッシュ', c: '#D99A1E' },
  db:     { name: 'データベース', c: '#2E8B57' },
  queue:  { name: 'キュー', c: '#0E7C86' },
  ext:    { name: '外のサービス', c: '#A0527A' },
  limiter:{ name: 'レートリミッター', c: '#8B5E3C' },
  bloom:  { name: 'ブルームフィルタ', c: '#4B4FA8' },
  dns:    { name: 'DNS', c: '#475569' },
  clock:  { name: '時計', c: '#B45309' },
  model:  { name: 'AIのモデル', c: '#B5179E' },
  tool:   { name: '道具', c: '#5B6B2F' },
};

// ---------- 小道具 ----------
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
// 種類の色から、同じ色合いで明るさだけ変えた色を作る（本体は淡く、目印は濃く）
export const tone = (c, l) => { const x = new THREE.Color(c); const h = {}; x.getHSL(h); x.setHSL(h.h, h.s * .9, clamp(l)); return x; };
const mat = c => new THREE.MeshStandardMaterial({ color: c, roughness: .9, metalness: 0 });
function box(w, h, d, m, x = 0, y = 0, z = 0) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); return b; }
// 墨色の細い輪郭線（イラストのように形をくっきりさせる）。角度25度より緩い辺は引かない（円柱の側面に線が並ばない）
function outline(mesh) {
  mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, 25), new THREE.LineBasicMaterial({ color: INK, transparent: true, opacity: .55 })));
  return mesh;
}

// =====================================================================
// 舞台：明るい床・光・正投影のカメラ
//   center   … カメラが見る点（画面の中央に来る3Dの点）
//   halfWidth… 画面の左右の端までの幅（3Dの単位）。小さくすると寄りになる
//   dir      … カメラを置く向き（center から見て）。既定は右手前の斜め上。左から右へ流れる構成図がそのまま左→右に見える
// =====================================================================
export function isoStage({ center = [0, .6, 0], halfWidth = 10, dir = [6, 10, 13] } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(W, H);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(BG);
  const hh = halfWidth * H / W;
  const cam = new THREE.OrthographicCamera(-halfWidth, halfWidth, hh, -hh, .1, 300);
  const c = V3(...center);
  cam.position.copy(c.clone().add(V3(...dir).normalize().multiplyScalar(60)));
  cam.lookAt(c);
  cam.updateMatrixWorld();   // toPanel を最初の描画より前に呼んでも正しい位置になるように
  // 光：空からのやわらかい光（上の面が明るく、横の面が少し暗くなる）＋ 影を落とす太陽の光
  scene.add(new THREE.HemisphereLight('#ffffff', '#cbd5e1', .65));
  const sun = new THREE.DirectionalLight('#ffffff', .9);
  sun.position.set(c.x - 6, 14, c.z + 9); sun.target.position.copy(c); scene.add(sun.target);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 6;
  Object.assign(sun.shadow.camera, { left: -halfWidth - 4, right: halfWidth + 4, top: halfWidth, bottom: -halfWidth });
  scene.add(sun);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ color: '#D9E0EA', roughness: 1 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const toPanel = v => { const p = v.clone().project(cam); return { x: (p.x + 1) / 2 * W, y: (1 - p.y) / 2 * H }; };
  return { renderer, scene, cam, toPanel, canvas: renderer.domElement, render: () => renderer.render(scene, cam) };
}

// =====================================================================
// 部品。part(種類) → { g（グループ。位置は g.position で置く）, top（名札を出す高さ）, flash(k) }
//   flash(k): k = 0〜1。目印の部分が主役の色（オレンジ）に寄り、部品が少し大きくなる（「届いた」「いま話している」）
//   opts.color で、その部品だけ色を変えられる（例: 壊れたサーバーを灰色にする）
// =====================================================================
export function part(type, opts = {}) {
  if (!TYPE[type]) throw new Error('部品の種類がありません: ' + type + '（tools/scene-parts/parts3d.js の形の辞書に足してから使う）');
  const c = opts.color || TYPE[type].c, g = new THREE.Group();
  const bodyC = tone(c, .7), faceC = tone(c, .9), accC = tone(c, .45);
  const accents = [];
  const add = (m, ol = true) => { if (ol) outline(m); g.add(m); return m; };
  const acc = () => { const m = mat(accC); accents.push(m); return m; };
  let top = 2;

  if (type === 'server') {
    // ラック型：縦長の本体の前面に、引き出しのような段が4つ。各段に通気口の線と小さなランプ
    const Wd = 1.5, Hh = 2.6, D = 1.3;
    add(box(Wd, Hh, D, mat(bodyC), 0, Hh / 2, 0));
    const vent = mat(tone(c, .55)), led = mat('#22c55e');
    for (let i = 0; i < 4; i++) {
      const y = .38 + i * .6;
      add(box(Wd - .18, .46, .06, mat(faceC), 0, y, D / 2 + .03));
      for (let j = 0; j < 3; j++) g.add(box(.42, .04, .02, vent, -.3, y - .1 + j * .1, D / 2 + .07));
      g.add(box(.12, .12, .04, led, .42, y + .06, D / 2 + .07));
      g.add(box(.12, .12, .04, acc(), .58, y + .06, D / 2 + .07));
    }
    top = Hh + .3;
  } else if (type === 'db') {
    // 円柱の3段重ね（データベースを表す世界共通の記号）。段の間に濃い帯
    for (let i = 0; i < 3; i++) {
      const top_ = mat(tone(c, .9));
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, .62, 48), [mat(bodyC), top_, top_]);
      cyl.position.y = .34 + i * .72; add(cyl);
      if (i < 2) { const r = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 1.02, .1, 48, 1, true), acc()); r.position.y = .7 + i * .72; g.add(r); }
    }
    top = 2.5;
  } else if (type === 'cache') {
    // メモリの基板（黒いチップ、下に金色の端子）＋上に稲妻（「速い記憶」の目印）
    const bw = 2.0, bh = .9;
    add(box(bw, bh, .1, mat(tone(c, .62)), 0, .55 + bh / 2, 0));
    const chip = mat('#374151'), pin = mat('#B8860B');
    for (let i = 0; i < 4; i++) g.add(box(.36, .5, .08, chip, -.69 + i * .46, .55 + bh / 2 + .05, .08));
    for (let i = 0; i < 12; i++) g.add(box(.08, .14, .12, pin, -.88 + i * .16, .63, 0));
    add(box(.5, .55, .5, mat(bodyC), -.7, .275, 0)); add(box(.5, .55, .5, mat(bodyC), .7, .275, 0));   // 足
    const s = new THREE.Shape();
    [[.18, 0], [-.22, -.62], [.02, -.62], [-.2, -1.25], [.32, -.42], [.06, -.42], [.3, 0]].forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y));
    const bm = mat('#F5B700'); accents.push(bm);
    const bolt = add(new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: .14, bevelEnabled: false }), bm));
    bolt.position.set(-.05, 2.95, -.07);
    top = 3.1;
  } else if (type === 'device') {
    // ノートPC（台と、少し後ろに倒した画面）＋スマホ
    add(box(1.7, .1, 1.15, mat(bodyC), 0, .05, 0));
    const scr = new THREE.Group(); scr.position.set(0, .1, -.55); scr.rotation.x = -.22; g.add(scr);
    scr.add(outline(box(1.7, 1.15, .07, mat(bodyC), 0, .58, 0)));
    const screen = mat('#DBEAFE'); accents.push(screen);
    scr.add(box(1.5, .95, .02, screen, 0, .6, .045));
    const ui = mat('#93C5FD');
    for (let i = 0; i < 3; i++) scr.add(box(.9 - i * .2, .07, .01, ui, -.2 + i * .1, .88 - i * .18, .06));
    const ph = outline(box(.5, .95, .08, mat(tone(c, .3)), 1.25, .5, .25)); ph.rotation.y = -.35; g.add(ph);
    ph.add(box(.42, .8, .01, mat('#DBEAFE'), 0, 0, .045));
    top = 1.75;
  } else if (type === 'lb') {
    // 平たい箱の上に、1本が2本に分かれる矢印（振り分けの目印）
    add(box(1.7, .55, 1.7, mat(bodyC), 0, .275, 0));
    const am = acc(), y = .6;
    g.add(box(.7, .05, .18, am, -.42, y, 0));
    [-1, 1].forEach(sz => {
      const br = new THREE.Group(); br.position.set(-.08, y, 0); br.rotation.y = sz * -.62; g.add(br);
      br.add(box(.55, .05, .18, am, .28, 0, 0));
      const head = new THREE.Mesh(new THREE.ConeGeometry(.17, .34, 3), am); head.rotation.z = -Math.PI / 2; head.position.x = .66; br.add(head);
    });
    top = 1.0;
  } else if (type === 'queue') {
    // 受け皿に、仕事の箱が左から右へ並ぶ（順番待ちの列）。opts.n で箱の数（既定4）
    const n = opts.n ?? 4;
    add(box(3.0, .25, 1.2, mat(bodyC), 0, .125, 0));
    for (let i = 0; i < n; i++) add(box(.5, .5, .7, i === n - 1 ? acc() : mat(faceC), -1.1 + i * .62, .5, 0));
    top = 1.2;
  } else if (type === 'ext') {
    // 雲（自分たちの外にあるシステム）。低い台の上に、球を重ねた雲が浮かぶ
    add(box(1.8, .3, 1.2, mat(bodyC), 0, .15, 0));
    const cm = mat(faceC);
    [[-.55, 1.15, 0, .5], [0, 1.4, 0, .65], [.6, 1.15, 0, .48], [.25, .95, .2, .45], [-.3, .95, .2, .42]].forEach(([x, y, z, r]) => {
      const s = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), cm); s.position.set(x, y, z); g.add(s);
    });
    g.add(box(.12, .6, .12, acc(), 0, .55, 0));
    top = 2.2;
  } else if (type === 'limiter') {
    // 門：台の上に2本の柱と梁。梁の前面に回数のランプ4つ、柱の間に縞の遮断棒（粒は棒の下、柱の間を通れる）
    //   opts.bar = false で遮断棒を省く（粒がたくさん通り抜ける場面で、棒が粒を隠さないように）
    add(box(2.4, .12, 1.0, mat(bodyC), 0, .06, 0));
    [-.95, .95].forEach(x => add(box(.34, 2.1, .6, mat(bodyC), x, 1.17, 0)));
    add(box(2.5, .42, .8, mat(tone(c, .5)), 0, 2.4, 0));
    for (let i = 0; i < 4; i++) g.add(box(.26, .2, .04, i < 3 ? acc() : mat('#ffffff'), -.6 + i * .4, 2.4, .42));
    if (opts.bar !== false) for (let i = 0; i < 5; i++) add(box(.31, .16, .16, i % 2 ? mat('#ffffff') : acc(), -.62 + i * .31, 1.25, 0));
    top = 2.9;
  } else if (type === 'bloom') {
    // マスの帯：低い台の上に、小さなマス（ビット）が横一列。opts.n でマスの数（既定8）、opts.cell でマスの幅（既定.42）
    //   返り値の bits(on) で点け消しする。on(i) が 0〜1 を返す（1 = 点いている = 青、0 = 消えている = 灰色）
    //   opts.lit で最初から点いているマスの番号の配列（既定 [1, 3, 4, 6]）
    const n = opts.n ?? 8, cw = opts.cell ?? .42, gap = .08, len = n * cw + (n - 1) * gap;
    add(box(len + .5, .3, cw + .6, mat(bodyC), 0, .15, 0));
    add(box(len + .5, .08, .12, acc(), 0, .34, (cw + .6) / 2 - .06), false);   // 手前の縁に種類の色の帯（目印）
    const off = new THREE.Color('#E5E7EB'), on = new THREE.Color(BLUE);
    const cells = [];
    for (let i = 0; i < n; i++) {
      const m = mat(off.clone());
      const cell = add(box(cw, .18, cw, m, -len / 2 + cw / 2 + i * (cw + gap), .39, 0));
      cells.push({ m, mesh: cell, x: cell.position.x });
    }
    const lit0 = opts.lit ?? [1, 3, 4, 6];
    var bits = fn => cells.forEach((c, i) => { const k = clamp(fn(i)); c.m.color.copy(off).lerp(on, k); c.mesh.scale.y = 1 + 1.2 * k; c.mesh.position.y = .39 + .09 * 1.2 * k; });
    bits(i => lit0.includes(i) ? 1 : 0);
    var cellX = i => cells[i].x, cellTop = .55;
    top = .9;
  } else if (type === 'dns') {
    // 電話帳（名前から住所を引く DNS）：立てた本。濃い背表紙、白いページの小口、表紙に行の線、右に見出しの耳
    add(box(1.5, 1.9, .5, mat(bodyC), 0, .95, 0));
    add(box(.22, 1.92, .54, acc(), -.76, .96, 0));
    g.add(box(.06, 1.7, .42, mat('#ffffff'), .77, .95, 0));
    const ln = mat(tone(c, .4));
    for (let i = 0; i < 3; i++) { g.add(box(.3, .07, .02, ln, -.3, 1.45 - i * .42, .26)); g.add(box(.55, .07, .02, mat(tone(c, .55)), .2, 1.45 - i * .42, .26)); }
    g.add(box(.12, .28, .3, mat('#F5B700'), .82, 1.5, 0)); g.add(box(.12, .28, .3, mat('#93C5FD'), .82, 1.0, 0));
    top = 2.3;
  } else if (type === 'clock') {
    // 時計（サーバーの時刻）：小さな台の上に立てた丸い文字盤。12の目盛りと、長針・短針（種類の色）
    //   返り値の hands(ms) で針を回す。ms = 時計が指しているミリ秒（長針は1秒で1周する見せ方。戻せば逆に回る）
    add(box(.9, .2, .6, mat(bodyC), 0, .1, 0));
    add(box(.16, .5, .16, mat(bodyC), 0, .45, 0));
    const R = .95, cy = 1.55;
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(R, R, .2, 48), mat(tone(c, .55))); rim.rotation.x = Math.PI / 2; rim.position.set(0, cy, 0); add(rim);
    const face = new THREE.Mesh(new THREE.CylinderGeometry(R * .86, R * .86, .05, 48), mat('#ffffff')); face.rotation.x = Math.PI / 2; face.position.set(0, cy, .1); g.add(face);
    const tick = mat('#1F2937');
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, r0 = R * .7; const tk = box(i % 3 ? .05 : .09, i % 3 ? .12 : .2, .03, tick, Math.sin(a) * r0, cy + Math.cos(a) * r0, .14); tk.rotation.z = -a; g.add(tk); }
    const hm = acc();
    const mk = (len, wd) => { const pv = new THREE.Group(); pv.position.set(0, cy, .16); const h = box(wd, len, .04, hm, 0, len / 2 - .06, 0); pv.add(h); g.add(pv); return pv; };
    const long = mk(R * .72, .07), short = mk(R * .45, .1);
    g.add(box(.14, .14, .06, tick, 0, cy, .19));
    var hands = ms => { long.rotation.z = -ms / 1000 * Math.PI * 2; short.rotation.z = -ms / 12000 * Math.PI * 2; };
    hands(0);
    top = cy + R + .3;
  } else if (type === 'model') {
    // AIのモデル：低い台の上に立てた板（文章を書く頭）。前面に長さ違いの文字の行3本、板の上に4つの角の光の印（種類の色）
    add(box(2.0, .3, 1.2, mat(bodyC), 0, .15, 0));
    add(box(1.8, 1.7, .5, mat(faceC), 0, 1.15, 0));
    [[1.55, 1.2], [1.2, .95], [.85, .6]].forEach(([y, w]) => g.add(box(w, .12, .04, acc(), -.6 + w / 2, y, .27)));
    const star = new THREE.Group(); star.position.set(.65, 2.35, 0);
    // 4つの角の光の印（十字に見えないよう、細長いひし形を縦と横に重ねる）
    [[.16, .46], [.46, .16]].forEach(([sx, sy]) => { const o = new THREE.Mesh(new THREE.OctahedronGeometry(1, 0), acc()); o.scale.set(sx, sy, .12); outline(o); star.add(o); });
    g.add(star);
    top = 2.9;
  } else if (type === 'tool') {
    // 道具：取っ手つきの道具箱（ふたの帯は種類の色、前に白い留め金）。上にスパナを斜めに載せる
    add(box(1.9, .9, 1.0, mat(bodyC), 0, .45, 0));
    add(box(1.94, .26, 1.04, acc(), 0, .9, 0));
    g.add(box(.26, .26, .04, mat('#ffffff'), 0, .62, .52));
    [-.4, .4].forEach(x => add(box(.1, .4, .1, mat(tone(c, .4)), x, 1.2, 0)));
    add(box(.9, .1, .1, mat(tone(c, .4)), 0, 1.4, 0));
    const wr = box(1.2, .14, .14, mat('#9CA3AF'), .15, 1.15, .3); wr.rotation.z = .5; add(wr);
    top = 1.9;
  }

  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  const base = accents.map(m => m.color.clone()), hot = new THREE.Color(ACC);
  function flash(k) {
    accents.forEach((m, i) => m.color.copy(base[i]).lerp(hot, clamp(k) * .85));
    g.scale.setScalar(1 + .06 * clamp(k));
  }
  const r = { g, top, flash };
  if (type === 'bloom') Object.assign(r, { bits, cellX, cellTop });
  if (type === 'clock') Object.assign(r, { hands });
  return r;
}

// =====================================================================
// 通り道（部品と部品をつなぐ線）。床から少し浮いた細い管と、向きを示す矢じり
//   wire(scene, A, B) … A・B は部品の位置（床の上の点）。部品の中心から gap だけ離して線を引く
//   返り値: { at(k)（線の上の点。k=0 が A 側、1 が B 側）, set(色 or null)（いま通っている線に色を付ける）}
// =====================================================================
export function wire(scene, A, B, { gap = 1.05, y = .25, arrow = true } = {}) {
  const d = B.clone().sub(A).setY(0).normalize();
  const pa = A.clone().add(d.clone().multiplyScalar(gap)).setY(y), pb = B.clone().sub(d.clone().multiplyScalar(gap)).setY(y);
  const m = mat('#94A3B8');
  const curve = new THREE.LineCurve3(pa, pb);
  const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 8, .05, 8, false), m); scene.add(tube);
  if (arrow) {
    const head = new THREE.Mesh(new THREE.ConeGeometry(.16, .4, 12), m);
    head.position.copy(curve.getPoint(.55)); head.quaternion.setFromUnitVectors(V3(0, 1, 0), pb.clone().sub(pa).normalize()); scene.add(head);
  }
  const base = m.color.clone();
  return { at: k => curve.getPoint(clamp(k)), set: col => m.color.copy(col ? new THREE.Color(col) : base) };
}

// =====================================================================
// 粒（依頼・データなど、動く物）。後ろに小さな残像を3つ並べて、動いた向きが分かるようにする
//   const p = packet(scene, ACC); p.place(i => 位置(t - i * .07), 見せるか)
// =====================================================================
export function packet(scene, color = ACC, size = .3) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: .4 });
  const dots = [0, 1, 2, 3].map(i => { const s = new THREE.Mesh(new THREE.SphereGeometry(i ? size * (.68 - i * .13) : size, 20, 14), m); s.castShadow = true; scene.add(s); return s; });
  return {
    color: c => m.color.set(c),
    // posOf(i) は「i 番目の粒（0 が先頭）の位置」を返す関数。残像は少し前の時刻の位置を渡す
    place(posOf, visible = true) { dots.forEach((s, i) => { s.visible = visible; if (visible) s.position.copy(posOf(i)); }); },
    head: () => dots[0].position.clone(),
  };
}
