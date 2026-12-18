# everyday-it-factory

noteのシリーズ「IT身近な疑問」の記事・図と、2つの解説動画シリーズ（「IT身近な疑問」「システムデザイン」）を管理するリポジトリ。

- note: https://note.com/baby_engineering
- 関連: noteの「面接キット」シリーズ（システムデザイン面接）

## 構成

3つの活動（note記事・2つの動画シリーズ）を、1つのリポジトリの中でフォルダに分けている。音声づくり・BGMの下ごしらえ・図の部品・GitHub Actions は全部で共有し、テイスト（対象・書き方・BGM・見た目）は活動ごとのフォルダで決める。

```
everyday-it-factory/
├── CLAUDE.md               全体の地図と共通の決まり（どの作業でどの CLAUDE.md を読むか）
├── articles/               note記事「IT身近な疑問」
│   ├── CLAUDE.md           記事を書くときの指示書（手順・ルール・チェックリスト）
│   ├── _template/          新しい記事のひな形（article.md と make_figs.py）
│   └── 001-ai-plays-mario/ …  記事ごとのフォルダ（article.md 原稿、make_figs.py、figs/ 図のPNG）
├── videos/
│   ├── CLAUDE.md           動画づくりの共通の指示書
│   ├── everyday-it/        動画シリーズ「IT身近な疑問」（マリオ、Suicaなど身近な題材。記事と同じテーマ・同じ番号）
│   │   ├── CLAUDE.md       このシリーズのテイスト
│   │   ├── series.json     このシリーズの設定（BGMの曲・音量・クレジット）
│   │   ├── _template/      新しい動画のひな形（声・画面の見た目もこのシリーズ用）
│   │   └── 001-ai-mario/ … 008-m365-outage/（007を除く）
│   └── system-design/      動画シリーズ「システムデザイン」（API、Redis、MapReduce、非同期処理など。面接対策のエンジニア向け）
│       ├── CLAUDE.md
│       ├── series.json     BGMは未定（曲を選んだらここに書く）
│       ├── _template/
│       └── 007-kiriban-counter/  011-redis/  012-mapreduce/（009・010は作りかけのブランチにある）
├── assets/
│   └── bgm/                BGMの曲ファイル（どのシリーズの曲もここ。どれを使うかは series.json）
├── tools/                  全活動で共有する仕組み（シリーズ固有の値は書かない）
│   ├── figkit.py           図の共通部品（色・フォント・書き出し処理）
│   ├── gemini_tts/         台本から会話の音声を作り、セリフごとに切り分ける（Gemini TTS＋音声認識）
│   ├── make_bgm.py         控えめなループBGMを自作する（素材がないとき用）
│   ├── scene-parts/        動画の部品の形（サーバー・データベースなど。icons2d.js＝構成図のアイコン、parts3d.js＝3Dの立体）
│   └── prepare_bgm.py      BGMのループ・音量合わせ・フェードアウト（曲はシリーズの series.json から）
├── ideas/proposals.md      テーマ案の記録（毎朝の定期タスクが書き込む）
├── docs/                   作り方の詳しい資料（部品の見た目と3Dの場面、見た目の比較ページなど）
├── .github/workflows/
│   ├── gemini-tts.yml      台本が push されたら音声を作る（GitHub Actions）
│   └── gemini-tts-daily.yml 毎日17:17に、作りかけの音声の続きを作る
└── README.md
```

動画のひな形（`_template/`）の中身:

- `script.md`: 台本（「解:」= 解説役、「聞:」= 聞き役。「聞(驚):」のように話し方も足せる）
- `voices.json`: 話者ごとの声・話し方・字幕の名前（Gemini TTS の設定）
- `readings.tsv`: 音声だけ読み方を変える語
- `scene.html`: 画面（setT(秒) でその瞬間の絵になる）
- `scene3d.js`: 見せ場の3Dの場面（three.js。部品は `tools/scene-parts/parts3d.js` から読み込む）
- `render.py`: 1コマずつ撮影して音声つきMP4にする（章ごと→連結）

動画ごとのフォルダには、ほかに `outline.md` 骨子・`description.md` 概要欄・`audio/` 音声とタイミング表ができる。

### gitに入れないもの

完成動画（`*.mp4` など）と、書き出しの途中ファイル（`preview/`・`parts/`・`audio/lines/`・`audio/*.wav`）は `.gitignore` で除いている。台本と画面から作り直せるうえ、gitは一度入れたファイルを消しても履歴に残し続けるので、重いファイルを入れるとリポジトリがずっと重くなるため。Actions が作る `audio/gemini/` の音声（FLAC）だけは、作り直すと無料枠を使うのでコミットしている。

### 新しい動画シリーズを足すとき

1. `videos/<シリーズ名>/` を作り、既存シリーズの `_template/` をコピーして声・見た目を直す
2. `series.json`（BGMの設定）と `CLAUDE.md`（見る人・題材・書き方）を置く
3. ルートの `CLAUDE.md` の「作業を始める前に読むもの」に1行足す

ツール（`tools/`）と GitHub Actions は `videos/*/*/` の形を見ているので、直さなくてよい。

## 記事一覧

| No. | タイトル | 状態 |
| --- | --- | --- |
| 001 | [AIがマリオをプレイする動画の裏側を、3つの技術に分解してみた](articles/001-ai-plays-mario/article.md) | note投稿済み（投稿時に本人が追記。リポジトリの原稿とは差がある） |
| 002 | [二段階認証の6桁は、なぜ通信なしでサーバーと一致するのか？ 仕組みを分解してみた](articles/002-totp/article.md) | 原稿完成 |
| 003 | [スマホは会話を盗み聞きしている？ 話しただけの商品が広告に出る理由を、4つの仕組みに分解してみた](articles/003-phone-listening-ads/article.md) | 原稿完成 |
| 004 | [AIは、間違いを指摘されても1ミリも反省していない。それでも「さっきの」が通じる仕組みを分解してみた](articles/004-stateless-ai/article.md) | 原稿完成 |
| 005 | [オンライン対戦は、相手の動きを「予想」して進んでいる。0.1秒の遅れを隠す仕組みを分解してみた](articles/005-online-battle/article.md) | 原稿完成 |
| 006 | [Suicaの改札は、運賃を自分で計算するのをやめた。0.2秒のタッチの裏側を分解してみた](articles/006-suica-center-server/article.md) | 原稿完成 |
| 007 | [「だれかとチャット」のサーバーは、会話を1文字も運んでいない。知らない人と直接つながる仕組みを分解してみた](articles/007-random-chat-p2p/article.md) | 原稿完成 |
| 008 | [「このパスワードは漏洩しています」と教えてくれるのに、AppleもGoogleもあなたのパスワードを知らない。送らずに照合する仕組みを分解してみた](articles/008-password-breach-check/article.md) | 構成案 |

## 図の作り方

図はHTMLで組み、Chrome（Playwright経由）で2倍解像度のPNGに書き出している。noteはSVGを貼れないので、PNGにしている。

```bash
pip install playwright
python articles/001-ai-plays-mario/make_figs.py   # → articles/001-ai-plays-mario/figs/ に出力
```

- 日本語フォント（Noto Sans CJK JP）が入っている環境が前提
- Chromeの場所が違う環境では、`tools/figkit.py` の `render()` に `chrome=` でパスを渡す
- デザインの決まり（図の幅、色の使い方）は `tools/figkit.py` の先頭に書いてある

## 動画の作り方

動画は2つのシリーズ（`videos/everyday-it/`・`videos/system-design/`）に分かれているが、作り方は共通。**映像が主役、それに合わせた2人の会話**（落ち着いた男性の解説役と、明るい女性の聞き役）で説明する動画を作る。キャラクターの絵は出さない。

### 1. 台本と画面を作る

シリーズの `_template/` を `videos/<シリーズ>/NNN-<スラッグ>/` にコピーし（例: `cp -r videos/everyday-it/_template videos/everyday-it/009-xxx`）、`script.md`（台本）と `scene.html`（画面）を書く。

- 画面は `scene.html` の `VIEWS` に「何番目のセリフから出すか」と描き方を並べる。時刻はセリフの開始・終了から計算するので、音声を作り直しても図がずれない
- サーバー・データベースなどの部品は、種類ごとに決まった形で描く（形の辞書。`videos/CLAUDE.md`「部品の見た目」）。構成図は `tools/scene-parts/icons2d.js` のアイコンのカード、見せ場の3D（明るい床の上の立体）は `scene3d.js` と `tools/scene-parts/parts3d.js`。作り方は `docs/3d-scenes.md`
- 字幕は画面に出さず、映像を全画面で見せる。図は x120〜1800・y100〜860 に描けば、`fitView()` が場面ごとに「実際に見えている範囲」を測って画面いっぱいに拡大する（上限1.45倍）。3Dのパネルは画面全体（1920x1080）で、上のヘッダーが重なるので、3Dの上の文字は top:110px より下に置く
- `audio/subtitles.srt` はYouTubeの字幕（CC）としてアップロードする。音を出さずに見る人向け
- 見ている人を離さないための決まり（くわしくは雛形の `script.md` と `scene.html` の冒頭のコメント）
  - 画面を真っ白にしない。画面が切り替わったら、見出しか主役の部品を0.5秒以内に出す（`L(from)+0.1〜0.5`）。001〜004では、中身をセリフの途中から出していたため、1本で最大約40秒、セリフの最中に何も映っていない時間があった
  - 5〜8秒に1回は画面のどこかを変える。1つのセリフは12秒（約60字）まで
  - 「今日の順番」（章の一覧）は1画面・セリフ1つ・5秒前後まで。章の位置は右上の道しるべが示す
  - 長さは内容で決める（決まった分数はない）。字数合わせのように話を足して伸ばしたり、理解に必要な説明を削って縮めたりしない
  - 長くなってもよいので、内容を薄くしない。記事の話を「尺の都合」で省かない（くわしくは `videos/CLAUDE.md`）
- 会話は質問と回答を多めにする（見に来る人の多くは技術面接の対策や勉強が目的のため）。解説役のセリフは3行まで続けてよく、その後は聞き役の質問をはさむ。章の頭は聞き役の質問から入る。質問には「なぜ」「ほかのやり方は」「壊れたら」「増えたら」「どれくらい」を混ぜ、答えは結論から言う（くわしくは `videos/CLAUDE.md`）
- システムデザインのシリーズでは、要件・見積もりの後、深掘りの前に「構成図をつくる」章を入れる。部品を1つずつ置き、主な流れを通し、深掘りの章ではこの図のどの部品の話かを示す（くわしくは `videos/system-design/CLAUDE.md`）

### 2. 音声を作る（Gemini TTS）

Gemini は章の会話をまとめて読むので、受け答えの間や温度感が自然になる。そのかわりセリフごとの時刻が返ってこないので、音声認識（Whisper）で聞き取った文字と台本を突き合わせて、セリフごとに切り分ける。

1. 台本を push する → GitHub Actions（`.github/workflows/gemini-tts.yml`）が、章ごとに音声を作って文字起こしし、`audio/gemini/` にコミットして戻す（数分）。台本を変えていない章は作り直さない。長い章は約700字ごとに分けて作る
2. 手元で取り込んで切り分ける
   ```bash
   git pull
   pip install pykakasi soundfile numpy scipy sherpa-onnx
   python tools/gemini_tts/gemini_dialogue_audio.py align videos/<シリーズ>/NNN-<スラッグ>
   ```
   `audio/dialogue.wav`（つないだ音声）、`audio/lines/`（セリフごと）、`audio/timeline.json`（各セリフの開始・終了秒）、`audio/subtitles.srt`（YouTube用字幕）ができる
3. `audio/tts_check.txt` の ★ の行を聴いて確認する（台本と聞き取り結果の一致度が低い行・切れ目が怪しい行・声の取り違えの疑いがある行）。声の取り違え（解説役のセリフを聞き役の声で読むなど）は、音声を作った直後に自動で調べ、疑いのあるチャンクは1回だけ作り直している（作り直しても残った疑いは、Actions の実行結果のページ「Summary」に出る）。読みを直すときは `readings.tsv` に書いて push する（字幕は台本のまま）

- push のときに作るのは、その push で台本・読み・声の設定が変わった動画だけ（ほかの動画の作りかけが無料枠を先に使わないように）。ツールだけを変えた push では何も作らない
- 作りかけの動画を続きから作るとき（1日の無料枠を使い切って止まったあとなど）は、手動で動かす: `gh workflow run gemini-tts.yml -f videos=003-phone-listening-ads`（動画の名前だけでよく、シリーズはActionsが探す。`everyday-it/003-phone-listening-ads` とシリーズ付きでも可。空白区切りで複数可。空なら全部）。フォルダを動かしただけの push では作り直さない。1日の無料枠は日本時間17時（太平洋時間0時）に戻る
- 続きは手で動かさなくても、`gemini-tts-daily.yml` が毎日 日本時間17:17（UTC 8:17）に自動で作る。対象は「開いている PR のブランチ（古い PR から順）と main」にある、`voices.json` が置いてあってチャンクが足りない動画。足りない動画がなければ Gemini に問い合わせずに終わる。1日の上限で止まったら、その日はそこまで（実行は緑のまま）。GitHub が混んでいると数分〜数十分遅れることがある
- 対象になるのは `videos/<シリーズ>/<動画>/` のうち `voices.json` がある動画フォルダ（名前が `_` で始まる雛形は除く）。声はシリーズの `_template/voices.json` で決める（「IT身近な疑問」は 解説 = Sadaltager、聞き手 = Laomedeia。「システムデザイン」は 解説 = ja-jp-podcaster-8、聞き手 = ja-jp-training-6）
- 前提: リポジトリの Secrets に `GEMINI_API_KEY`。無料枠で動く（無料枠では送った台本が Google の製品改善に使われる。公開する台本なので問題ない前提）
- 作業環境（Claude）からは Gemini の API に直接つながらないため、生成だけ Actions で行う

### 3. 書き出す

```bash
npm install                                                  # three.js（3Dの場面で使う）
pip install playwright
python tools/prepare_bgm.py videos/<シリーズ>/NNN-<スラッグ>   # シリーズの series.json の曲をループし、声より18dB小さくそろえる
cd videos/<シリーズ>/NNN-<スラッグ>
python render.py sheet check.png 3 12 30                     # 確認用: 指定した秒のコマを一覧に
python render.py check                                       # 点検: 真っ白な時間（不具合）と、8秒以上止まった時間（注意）を探す
python render.py parts                                       # 章ごとに書き出す（章番号を付けるとその章だけ）
python render.py join final.mp4 audio/bgm_ready.wav          # 章をつなぎ、声とBGMを重ねて音量をそろえる
```

- `check` は0.5秒ごとに撮影して、背景以外の色がほとんどないコマ（真っ白）と、前のコマから変わっていないコマ（止まったまま）を数える。真っ白が1秒以上続く場所があると終了コード1で終わり、場所とそのときのセリフを表示する。見つかった場所のコマは `preview/check.png` に並ぶ。15分の動画で5分ほどかかる。真っ白は0か所にしてから書き出す。止まったままは、図をじっくり見せたい場面もあるので、一覧を見て判断する
- 音量は -15 LUFS にそろえる（YouTubeは小さい音を大きくしないため）
- BGMはシリーズの `series.json` の `bgm.file` で決まる（IT身近な疑問 = 「昼下がり気分」（KK、OpenTracks）、システムデザイン = 未定）。曲ファイルは `assets/bgm/` に置く。その動画だけ別の曲にするときは `--song <曲>` を付ける（`make_bgm.py` の自作BGMは曲が用意できないときの代わり）
- 動画の終わりは「詳しくはnoteで」で終わらせず、動画の中で完結させる（つかみの伏線回収や、ひとことでまとめる締めなど）。noteへの案内は概要欄に書く
- 完成動画・サムネイルのPNGはgitに入れない（作り直せるため）。投稿用テキストは `description.md`
- サムネイルは、テーマの物を主役にした案を2〜3個作って選ぶ（くわしくは `videos/CLAUDE.md` の「サムネイルのルール」）
- **BGMの曲ファイルはgitに入れない**（このリポジトリは公開する予定で、素材の規約で再配布が禁止されているため。`.gitignore` 済み）。曲を使う動画を書き出すときは、曲ファイルをどう渡すかを先に決める

## 新しい記事を追加するとき

手順・文章のルール・図のルール・noteの制約・公開前チェックリストは **`articles/CLAUDE.md`** にまとめてある（ルートの `CLAUDE.md` が、作業前にこれを読むよう案内している）。

1. `articles/_template/` を `articles/NNN-<短い英語のスラッグ>/` にコピーする
2. 構成案（章立て・図の一覧）を作って確認してから、`article.md` に本文を書く
3. `make_figs.py` で図を作り、書き出したPNGを全部確認する
4. 上の記事一覧に1行足す
