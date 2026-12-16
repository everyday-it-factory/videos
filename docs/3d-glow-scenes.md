# 動画に「3D＋グロー（ブルーム）」の場面を入れる方法

> **001〜008を作り直すとき専用の資料。** 2026-12-11から、新しい回の部品は明るい背景の立体＋アイコンの構成図で描く（`docs/3d-scenes.md`、`videos/CLAUDE.md`「部品の見た目」）。この資料の暗い空間・ブルームの書き方は、書き出し済みの回の `scene3d.js` を直すときだけ使う。

解説動画の見せ場に、暗い空間で光る部品が動く3Dの場面（CGで作った解説映像のような見た目）を入れるときのメモ。
別の作業（TCP 3ウェイハンドシェイクの試作動画）で、見た目を4段階で比べた結果をもとにしている。

## 採用した見た目：ブルームだけを足す

試作では、効果を1つずつ積み重ねて比べた。

1. オリジナル（3Dのみ）
2. ＋ブルーム（グロー） … **これを採用**
3. ＋環境光・反射する床・接地影
4. ＋被写界深度・色収差・フィルムグレイン

- ブルームを足すと、パケットやLEDが「光源」に見えるようになり、見た目の変化がいちばん大きかった
- 3は金属の質感が少し上がった。一方で床が明るくなってコントラストが下がり、床への映り込みが不具合のように見える場面もあった
- 4は、フルHDで見比べてやっと分かる程度の差だった。しかも図や文字をぼかすので、解説動画の読みやすさとぶつかる
- 後処理を入れると、1コマを描く時間が約2倍になった

## ブルームの仕組み

3Dを一度画像として描いたあと、**明るさが1.0を超えた画素だけ**を取り出す。それを何段階もぼかして、元の画像に足し戻す。こうすると、光がにじんで見える。

- 光らせたい物だけを、わざと1より明るくする（HDR）。例：`emissiveIntensity: 3`、`color.multiplyScalar(2)`
- それ以外の物（文字、普通の部品）は明るさ1以下のままなので、にじまない
- ブルームは「光を足す」処理なので、**白い背景では効果がほぼ見えない**。3Dの場面は暗い背景にする

## このリポジトリへの組み込み方

このリポジトリの動画は、`scene.html` を `setT(秒)` で1コマずつ描き、`render.py` がPlaywrightで撮影する仕組み。3Dの場面も同じ仕組みの中で描く。React／Remotionは使わない。

- `scene.html` の `VIEWS` の1つとして、**暗い3Dパネル**（`<canvas>` を入れた `div`）を置く。パネルは画面全体（1920x1080）。字幕は画面に出さないので、下を空ける必要はない
- 上のヘッダー（章タイトルと道しるべ）は3Dの上に重なる。3Dの上に置く文字は top:110px より下にし、3Dの見せたい物もヘッダーにかからない位置にカメラを合わせる（3Dの場面ではヘッダーの文字色が自動で明るくなる）
- 3Dは素のJavaScript版の three.js を使う。ブルームは three.js 付属の `EffectComposer` ＋ `UnrealBloomPass` ＋ `OutputPass` で掛ける
- `setT(t)` の中で「t から位置を計算 → `composer.render()`」を**同期で**呼ぶ。描き終わってから `setT` が戻り、そのあとに撮影されるので、描画前の画面が写ることはない
- 文字（ラベル、数値）は3Dの中に描かず、**HTMLで上に重ねる**。ブルームでにじまないし、ほかの画面と同じフォントで揃う

### 必ず要る設定（試作で動作を確認済み）

1. three.js を入れる：リポジトリ直下で `npm i three`（0.187.0 で確認）。`node_modules/` は `.gitignore` 済み
2. `scene.html` の `<head>` に importmap を書く（パスは scene.html から見た相対パス）

   ```html
   <script type="importmap">{"imports":{
     "three": "../../../node_modules/three/build/three.module.js",
     "three/addons/": "../../../node_modules/three/examples/jsm/"}}</script>
   ```

3. **`render.py` の起動オプションに `--allow-file-access-from-files` を足す**。scene.html は `file://` で開いているため、これがないとChromeがESモジュール（`import`）の読み込みを拒否し、3Dが一切表示されない

   ```python
   browser = p.chromium.launch(executable_path="/usr/bin/google-chrome",
                               args=["--allow-file-access-from-files"])
   ```

4. `new THREE.WebGLRenderer({antialias: true, preserveDrawingBuffer: true})`：`preserveDrawingBuffer` は、描いた画面を撮影まで残しておくための設定
5. 動きはすべて `t` から計算する。`Math.random()`、`THREE.Clock`、アニメーションライブラリの自動再生は使わない（同じ t で必ず同じ絵になるようにする）。乱数は scene.html の `rng(seed)` を使う
6. ブルームの初期値：`new UnrealBloomPass(new THREE.Vector2(幅, 高さ), 強さ0.8〜1.0, 広がり0.5〜0.75, しきい値1.0)`。強さを上げすぎると、光る物が白く飛んで色が分からなくなる

### 最小の例（試作で撮影まで確認したもの）

```html
<div id="v3d" style="position:absolute;left:200px;top:140px;width:1520px;height:700px;border-radius:24px;overflow:hidden;background:#070d1c"></div>
<script type="module">
import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';

const W = 1520, H = 700;
const renderer = new THREE.WebGLRenderer({antialias: true, preserveDrawingBuffer: true});
renderer.setSize(W, H);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
document.getElementById('v3d').appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color('#070d1c');
const cam = new THREE.PerspectiveCamera(40, W / H, 0.1, 100);
cam.position.set(0, 4, 13); cam.lookAt(0, 1, 0);
scene.add(new THREE.AmbientLight(0xffffff, 0.5));
scene.add(new THREE.GridHelper(40, 40, '#1d3a6b', '#12264a'));

// 光らせたい物だけ明るさを1より大きくする
const packet = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.45, 0.45),
  new THREE.MeshStandardMaterial({color: '#38bdf8', emissive: '#38bdf8', emissiveIntensity: 3}));
scene.add(packet);

// samples: 8 でブルームの途中の画像にもMSAAをかける（ないと細い線がちらつく。下の「ちらつき」参照）
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 8 }));
composer.addPass(new RenderPass(scene, cam));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(W, H), 0.9, 0.6, 1.0));
composer.addPass(new OutputPass()); // トーンマッピングと色空間の変換を最後にかける

// 既存の setT から呼ぶ。t は秒
window.draw3d = (t) => {
  const k = Math.min(1, Math.max(0, t / 3));
  packet.position.set(-4 + 8 * k, 1.2 + Math.sin(Math.PI * k) * 1.5, 0);
  composer.render();
};
</script>
```

既存の scene.html は普通の `<script>` で書かれている。3Dの部分だけを `type="module"` にして `window` に関数を出し、`setT` から呼ぶ。モジュールは読み込みが少し遅れるので、`render.py` の `open_page` で `page.wait_for_function("typeof window.draw3d === 'function'")` を待ってから撮影を始める。

## 見た目のルール

- 光らせる色はシリーズの色に合わせる（強調 `--acc:#E4572E`、`--blue:#2F6FB0`）。1つの場面で光らせる色は2色まで
- 光らせるのは「主役の物」だけ（動くパケット、状態が変わったランプなど）。全部を光らせると何も目立たない
- 3Dの場面は見せ場に絞る。1本の動画で数か所、1か所10〜20秒程度。図で説明できるところは、これまでどおりの2Dの図で描く
- 他社のロゴや製品の形は作らない。機器は箱や円柱を組み合わせて抽象化する

## 確認のしかた

- いつもどおり `python render.py sheet check.png 秒 秒 秒` で、3Dの場面の最初・途中・最後のコマを並べて見る
- **ちらつき**：枠線（EdgesGeometry）や GridHelper の細い線は、そのままだとギザギザで途切れ、物やカメラが少し動くたびにチカチカする。対策は3つ
  - EffectComposer に `samples: 8` の WebGLRenderTarget を渡す（`renderer` の `antialias: true` は、ブルームを通すと効かない）
  - 見せる物が動かない場面では、カメラを揺らさず止める
  - 床の板と線を同じ高さに置かない（線を少し浮かせ、板の材質に `polygonOffset` を付ける）。遠くまで写すときはカメラの `near` を大きくする
  - 確かめ方：続く数コマ（1/30秒ずつ）を `render.py preview` で書き出し、コマ間で大きく変わる画素の割合を見る。止まっている場面なら0%に近いはず
- 見るところ：光が強すぎて白く飛んでいないか、HTMLのラベルが3Dの物と重なっていないか、3Dの物が画面の端やヘッダーで切れていないか（カメラの位置は、three.js の `project()` で物の四隅が画面のどこに来るかを計算してから決めると早い）
- 描画時間の目安は、ブルームありの3Dパネル（1520x700）で1コマ約0.2秒。3Dのない場面の約5倍かかるので、確認は sheet で済ませ、parts は最後に1回だけ書き出す

## 見本：videos/everyday-it/_template/scene3d.js

新しい動画の雛形に、部品（箱）の上を光の粒が流れ、届いた部品が光る場面 `demo` が入っている。新しく作るときはこれを書き換える。
過去の動画（001のAIマリオの丘・004のサーバーへの振り分けなど）の3D場面は、git の履歴（コミット c0405cc）に残っている。複雑な動きの書き方を見たいときは `git show c0405cc:videos/001-ai-mario/scene3d.js` で取り出す。

- **3Dは別ファイル（`scene3d.js`）にまとめる**。場面ごとに自分の `<canvas>` とブルームを持ち、`window.G3D = { demo, ready: true }` のように出す。`scene.html` の画面（VIEWS）は canvas をパネル（`.panel3d`、画面全体の1920x1080。大きさは `scene3d.js` の W, H と同じ）に入れ、`setT` から `G3D.<場面>.draw(t, {L, E, P})` を呼ぶ
- `render.py` は `window.G3D.ready` を待ってから `init` する（3Dの画面は init のときに canvas をパネルへ入れるため）。`page.on("pageerror")` でエラーを表示しておくと、3Dが出ないときに原因がすぐ分かる
- **色の意味を固定する**（例: 青 = AI、オレンジ = 主役の物）。1つの動画の中で意味を変えない。色だけで、物が移ったことを追えるようにする
- 3Dの物に添える文字は、`toPanel()`（3Dの点 → パネル上のピクセル座標）で毎コマ位置を計算してHTMLを置く
- 暗い物は形が分からなくなるので、箱には `EdgesGeometry` で細い輪郭線を引く。手前の物が奥の動きを隠すときは、手前を半透明にする。動く物の通り道は、箱の中を通らない高さにする（箱の中に隠れて見えなくなる）
- 動く物の軌跡は、残像（小さい球を少し前の時刻の位置に並べる）や、通った道に伸びていく光る線（`TubeGeometry` ＋ `setDrawRange`）で見せる

### つまずいた点

- 「まだ起きていない出来事の時刻」を `Infinity` にすると、`seg(t, Infinity, Infinity + .5)` が NaN になり、不透明度の指定が無視されて**最初から表示されてしまう**。時刻はセリフの時刻から計算で決める
- 文字の一部に色を付けた `<span>` を、`display:flex` の中央寄せ（`.center`）の中に置くと、文中で折れて縦に崩れる。文章は `text-align:center` で中央に寄せる
- 書き出しの時間の実績：3Dの場面を含む章（約3分）で約11分。3Dのない章はそのまま使い回し、3Dを入れた章だけ `render.py parts 0 3 4` のように書き出し直す
