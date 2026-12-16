# 動画011「Redisはなぜ1スレッドなのに速いのか？ 面接で聞かれる仕組みと使いどころ」骨子

<!-- 状態: 台本・画面・サムネイル案まで済み。音声は21個中16個（残りの作り方は下の「作業の状態」） -->

- 形式: 解説役（落ち着いた男性）と聞き役（明るい女性）の会話。キャラクターの絵・字幕なしで、映像を全画面で見せる
- 元ネタ: ユーザーが見た英語の解説動画（Hello Interview「Redis Deep Dive w/ a Ex-Meta Senior Manager」）。**構成の参考だけにする**。台本・図・たとえは使わず、説明は公式ドキュメントと一次情報で組み立てる。everyday-it-factory に同じ番号の記事はない（動画だけ）
- 長さ: 内容で決める。台本の初稿で約40分（1秒5字で概算）
- 答える問い: 「Redisは1つのスレッドで動くのに、なぜ速いのか？ そして、どこまで任せてよいのか？」
- 見る人: 技術面接（システムデザイン面接）の対策で来る人が中心。内部の仕組み（イベントループ、スロット、スキップリスト、近似LRU）まで踏み込む

## 出典と事実の扱い

- A. Redis 公式「Diagnosing latency issues」: https://redis.io/docs/latest/operate/oss_and_stack/management/optimization/latency/
- B. Redis 公式「KEYS」: https://redis.io/docs/latest/commands/keys/
- C. Redis 公式「Redis event library」（作者による初期の文書。最新の実装とは違う可能性があると明記されている）: https://redis.io/docs/latest/operate/oss_and_stack/reference/internals/internals-rediseventlib/
- D. Redis の設定ファイル redis.conf の THREADED I/O 節: https://github.com/redis/redis/blob/unstable/redis.conf
- E. Redis 6 の I/O スレッドを伝える記事（InfoWorld, 2020-04-30）: https://www.infoworld.com/article/2257643/redis-6-arrives-with-multithreading-for-faster-io.html
- F. Redis 公式「Redis cluster specification」: https://redis.io/docs/latest/operate/oss_and_stack/reference/cluster-spec/
- G. Redis 公式「Scale with Redis Cluster」: https://redis.io/docs/latest/operate/oss_and_stack/management/scaling/
- H. 作者 antirez の回答「why redis-cluster use 16384 slots?」: https://github.com/redis/redis/issues/2576
- I. Redis 公式「Redis persistence」: https://redis.io/docs/latest/operate/oss_and_stack/management/persistence/
- J. Redis 公式「Understand Redis data types」: https://redis.io/docs/latest/develop/data-types/
- K. Redis 公式「Redis sorted sets」と各コマンドの計算量（ZADD・ZRANK・ZSCORE）: https://redis.io/docs/latest/develop/data-types/sorted-sets/
- L. Redis のソースコード t_zset.c 冒頭のコメント: https://github.com/redis/redis/blob/unstable/src/t_zset.c
- M. Redis のソースコード server.h（ZSKIPLIST_MAXLEVEL・ZSKIPLIST_P）: https://github.com/redis/redis/blob/unstable/src/server.h
- N. 作者 antirez の Hacker News のコメント（スキップリストを選んだ理由）: https://news.ycombinator.com/item?id=1171423
- O. W. Pugh「Skip Lists: A Probabilistic Alternative to Balanced Trees」（Communications of the ACM, 1990）: https://www.cs.ucdavis.edu/~amenta/w04/skiplists.pdf
- P. Redis 公式「Key eviction」: https://redis.io/docs/latest/develop/reference/eviction/
- Q. Redis 公式「Distributed Locks with Redis」: https://redis.io/docs/latest/develop/clients/patterns/distributed-locks/
- R. Martin Kleppmann「How to do distributed locking」（2016-02-08）: https://martin.kleppmann.com/2016/02/08/how-to-do-distributed-locking.html
- S. Redis 公式「INCR」（Pattern: Rate limiter）: https://redis.io/docs/latest/commands/incr/
- T. Redis 公式「Scripting with Lua」: https://redis.io/docs/latest/develop/programmability/eval-intro/
- U. Redis 公式「GEOADD」: https://redis.io/docs/latest/commands/geoadd/
- V. Redis 公式「Redis Streams」: https://redis.io/docs/latest/develop/data-types/streams/
- W. Redis 公式「Redis Pub/Sub」: https://redis.io/docs/latest/develop/pubsub/
- X. Redis 公式「Redis CLI」（--hotkeys・--bigkeys）: https://redis.io/docs/latest/develop/tools/cli/
- Y. Redis 公式「Client-side caching reference」: https://redis.io/docs/latest/develop/reference/client-side-caching/
- Z. Redis 公式「READONLY」: https://redis.io/docs/latest/commands/readonly/
- AA. Redis 公式「UNLINK」: https://redis.io/docs/latest/commands/unlink/

### 第1章で使う事実

- RDB: 決まった間隔でデータ全体のある時点の写真（スナップショット）を作る。親プロセスは fork するだけで、保存のためのディスクI/Oはしない。弱点は、ふつう5分以上の間隔なので障害時に数分ぶん失いうること、データが大きいと fork に時間がかかり、数ミリ秒〜（とても大きくCPUが遅いと）約1秒止まること … I
- 保存の条件の既定: 1時間に1件以上、5分に100件以上、60秒に1万件以上の変更 … D（台本では読み上げない。画面の補足に使ってよい）
- AOF: 書き込みの命令を全部追記し、起動時に読み直して組み立てる。fsync は always（とても遅い・とても安全）／everysec（既定・推奨。失うのは最大1秒分）／no（OS任せ。Linuxではふつう30秒ごと） … I・D
- AOF の書き換え: カウンターを100回増やすと100行だが、要るのは最後の値だけ。最小限の命令で新しいファイルを裏で作り、その間も古いほうに追記し、できたら切り替えるので止まらない … I
- 選び方: 数分の損失がよければ RDB だけ。PostgreSQL 並みの安全性が要るなら両方。AOF だけは勧めない（RDB はバックアップ・速い再起動・AOF のバグへの備えになる）。キャッシュ用途なら永続化を切ることもある … I
- 一般論として説明するもの: 「表とSQL」のデータベースとの違い、RDB という名前がリレーショナルデータベースと同じ略になっていること、写真と日記のたとえ、子プロセスの説明

### 第3章で使う事実

- データ型: String（バイト列・最も基本）、Hash（項目と値の組＝レコード）、List（入れた順）、Set（重複なし・順序なし）、Sorted Set（スコア順・重複なし）、Stream（追記専用のログ）、Geo（半径・範囲で位置を探す）。ほかに JSON、Bloom filter、ベクトルなども公式の一覧にある … J
- Sorted Set は「要素→スコア」のハッシュテーブルと、スコア順のスキップリストの2つに同じ要素を持たせ、挿入・削除を O(log N) にしている … L。ZADD・ZRANK は O(log N)、ZSCORE は O(1)。同点は辞書順 … K
- スキップリストの段: 4分の1の確率で1段上がる（ZSKIPLIST_P 0.25）、最大32段（ZSKIPLIST_MAXLEVEL） … M・L。Redis 版は同じスコアを許し、後ろ向きの矢印を1段目に持つ … L。矢印ごとに飛ばした数（span）を持ち、順位の計算に使う … L・N
- スキップリストを選んだ理由（作者）: メモリを少なくできる、ZRANGE のように連結リストとしてたどる使い方ではキャッシュの効き方がほかの木と同等以上、実装とデバッグが簡単（順位のための span の追加も少しの変更で済んだ） … N
- 規則でなく確率で段を決めるほうが、きっちりバランスを保つより簡単 … O
- 小さい Sorted Set は省メモリの形（listpack）。既定の上限は要素数128・1要素64バイト … D
- 一般論として説明するもの: 連結リスト、「急行」のたとえ、ランキングを文字列で持つと更新が消えうる例（取り出し→並べ替え→書き戻しの間の割り込み）
- 概算と明示するもの: 「100万個なら1つずつで最悪100万回、スキップリストなら数十回」（計算量からの概算。測った数字ではない）

### 第2章で使う事実

- Redis は「ほぼ」シングルスレッド。1つのプロセスが多重化（multiplexing）で全クライアントをさばき、リクエストは1つずつ順番に処理される。ソケットの読み書きなどのシステムコールで止まらない作り … A
- Linux では epoll を使い、イベントループ（aeMain → aeProcessEvents）が「準備のできたファイルイベントの処理」と「時間イベント（serverCron の定期処理）」を繰り返す … C
- 1つのリクエストが遅いと、ほかのクライアントは全員待つ。GET・SET・LPUSH は一定の短い時間で終わるが、SORT・LREM・SUNION など多くの要素を扱うコマンドは時間がかかる。大きな集合どうしの共通部分も時間がかかる。計算量は公式に全コマンド書いてある … A
- KEYS は O(N)。本番で使うときは細心の注意、ふだんのアプリでは使わない。代わりに SCAN か Set … B。KEYS は遅延の非常によくある原因、SCAN 系は Redis 2.8 から … A
- Redis 2.4 から、ディスク関連の遅い I/O（AOF の fsync など）は別スレッドで行う。それでもリクエストは1つのスレッドで処理する … A
- io-threads でソケットの読み書き（と、有効にすれば読み取り・解析）を別スレッドにできる。既定は無効、1 = メインスレッドだけ。性能問題が実際にあるときだけ使うよう勧めている … D。Redis 6 で入った … E
- 一般論として説明するもの（出典にない言葉・たとえ）: 「コマンドを1つずつ実行するのでロックが要らない」、ディスク＝遠い倉庫・メモリ＝手元の机のたとえ、epoll の「届いた接続を教えてもらう」たとえと、見回り方式との違い
- 言わないこと: 「毎秒◯万件」などの具体的な性能の数字（環境で大きく変わり、一次情報で確かめていないため）

### 第4章で使う事実

- スロットは16384個。HASH_SLOT = CRC16(key) mod 16384 … F・G
- 3台なら、A が 0〜5500、B が 5501〜11000、C が 11001〜16383 のように分担。台を足すときは既存の台からスロットを新しい台へ移す … G
- ノードはリクエストを転送（プロキシ）しない。担当外のキーには「-MOVED 3999 127.0.0.1:6381」のように返し、クライアントが送り直す。クライアントはスロットとノードの対応を覚えて直接送る。MOVED を受けたら対応表をまるごと取り直すのが推奨 … F
- 複数のキーを扱うコマンドは、全部のキーが同じスロットにあるときだけ使える … F
- ハッシュタグ: キーに { } があると、中身だけでスロットを計算する。例 {user1000}.following と {user1000}.followers は同じスロット … F・G
- 非同期レプリケーション: マスターが書き込みを受けて返事をしたあと、レプリカに届く前に落ちてレプリカが昇格すると、その書き込みは失われる … F
- 理論上の上限は16384ノード、推奨はおよそ1000ノードまで … F
- 16384個の理由: ハートビートにスロットの担当表をビットマップのまま載せる。16384なら2KB、65536だと8KBで大きすぎる。マスターが1000台を超えることは考えにくく、1000台でも十分な数のスロットを配れる … H
- 一般論として説明するもの: 「キーを台数で割る方式」だと台数が変わったとき大半のキーの行き先が変わること、レプリカで読み取りを分担できること、消えて困るデータ（正本）はデータベースに置くこと
- 架空の例と明示するもの: なし（3台の分担は G の例をそのまま使う）

### 第5章で使う事実

- キャッシュ: maxmemory-policy の既定は noeviction（消さずに、データを足す命令をエラーにする） … D・P。アクセスが偏るなら allkeys-lru が無難 … P。LRU は近似で、少数のキーをランダムに選んで一番古いものを消す。サンプル数の既定は5、10にすると本物にかなり近い。本物のLRUはメモリを多く使う。近似でも実用上ほぼ同じ … P・D
- 分散ロック: SET キー ランダムな値 NX PX 30000。値は解放時に自分のものか確かめるため（期限切れ後に別のクライアントが取った鍵を消さない）。解放は Lua で「値が一致したら DEL」 … Q。Lua スクリプトは丸ごと一気に実行され、実行中はほかの処理がすべて止まる … T
- フェイルオーバーで鍵が二重になる流れ（非同期レプリケーション）、Redlock（独立した5台の過半数） … Q
- Kleppmann の批判: 効率目的と正しさ目的の区別、GC などの停止で2台が同時に書く例、フェンシングトークン、Redlock は番号を作る仕組みがない、効率目的なら単一の Redis で足りる、正しさが必要なら合意システムとフェンシングトークン … R
- レートリミット: INCR は O(1) のカウンター。最初の1回だけ EXPIRE を付ける形と、INCR と EXPIRE の間で止まるとキーが残る競合、Lua でまとめる解決 … S
- リーダーボード: ZINCRBY・ZREVRANK、同点は辞書順 … K
- 近傍検索: Geo の中身は Sorted Set。経度と緯度のビットを交互に並べて52ビットの数にする（Geohash）。範囲は1+8の区画で覆って外を捨てる。地球を球とみなすので最大0.5%ほどの誤差 … U
- Streams: ID は「ミリ秒-連番」。コンシューマグループで別々のメッセージを受け取る。未確認の保留リスト（PEL）と XACK、XCLAIM・XAUTOCLAIM で引き取り … V。Streams は at-least-once も選べる … W
- Pub/Sub: at-most-once。受け取れなかったメッセージは失われる。強い保証が要るなら Streams。Redis 7.0 からシャード版（SSUBSCRIBE・SPUBLISH）、シャードの中だけを流れるので水平に広げられる … W
- 一般論として説明するもの: キャッシュアサイド、更新時に写しを消す方法、期限を毎回付け直すと消えなくなる理由、固定ウィンドウの境目の問題と Sorted Set のスライディングウィンドウ（公式の INCR のページにはない。一般的な手法として説明）、同点で先着を上にする工夫、冪等の具体例（「残高に100足す」と「注文42を処理済みにする」）
- 言わないこと: Kafka との比較（一次情報で確かめた材料がないため。下の「構成案から変えたところ」）

### 第6章で使う事実

- redis-cli の --hotkeys はホットキーを探す。maxmemory-policy が LFU のときだけ動く。--bigkeys は SCAN を使うので混んだサーバーにも影響なく使える … X
- クライアント側キャッシュ: アプリのメモリに写しを持つ。Redis 6 の tracking で、キーが変わるとサーバーが無効化を知らせる。知らせを取りこぼすと古いデータが残る。接続が切れたら写しを捨てるなどの備え … Y
- レプリカからの読み取り: READONLY。古いデータを読む可能性を受け入れる … Z
- UNLINK: キーをすぐ外し、メモリの解放は別スレッド。Redis 4.0 から … AA
- 一般論として説明するもの: ホットキーを複数のキーにコピーして散らす方法（読むときはランダムに1つ、書くときは全部）、使わない場面の3つ（正本、メモリに収まらない量、条件を組み合わせる検索）

### 第0章・第7章

- 新しい事実は足さない。第1〜6章で出た事実の言い直しだけ
- 「1スレッドだから速い」は、第2章の「1つずつ実行するのでロックが要らない」（一般論）を受けた言い方

## 画面の約束

- 道しるべ（画面右上）は7つ: Redisとは → なぜ速い → データ構造 → 台数を増やす → 使いどころ → 弱点 → 面接で答える。つかみは道しるべなし
- 色の意味（動画の中で変えない）: 青 = 普通に処理されるコマンド・正常なサーバー、オレンジ = 詰まっている・失われる、グレー = データの粒、緑 = 解決策
- 他社のロゴ・アプリ画面は描かない。サーバーは箱、コマンドは光の粒で抽象化する
- 3Dの見せ場: 第2章の「1本のレーン」（光るコマンドが1列に並んで処理され、KEYS の巨大な粒で後ろが詰まってオレンジになる）、第4章の「スロットの帯と箱」（16384の帯が色分けされ、4台目が加わると一部の帯だけが移る）

## 構成（初稿で約40分）

- 0 つかみ（約1分）: 「Redisって1スレッドなんでしょ？ それで速いの？」→ 見終わったら面接で仕組みを説明できる、を約束

- 1 Redisとは（約3分）
  - メモリ上で動く「データ構造サーバー」。普通のRDBとの違い
  - 質問「電源が落ちたら消える？」→ 永続化の2方式（RDB＝スナップショット、AOF＝書き込みのログ）

- 2 なぜ速いのか（約4分）★見せ場
  - メモリにある／多重化とイベントループ（epoll）／1つずつ実行するのでロックが要らない
  - 弱点: 重いコマンドで全員待ち。KEYS と SCAN
  - 「ほぼ」1スレッド: ディスクの完了待ち（2.4〜）と通信の読み書き（6〜、既定オフ）は別スレッド。実行はメインのまま

- 3 データ構造（約3分）
  - String / Hash / List / Set / Sorted Set / Stream / Geo を1行ずつ
  - 質問「Sorted Set はどうやってすぐ順位を出す？」→ スキップリスト

- 4 台数を増やす（約5分）★見せ場
  - レプリカ（コピー）とシャーディング（分担）の違い。非同期なので確認済みの書き込みも消えうる
  - 16384スロット、台数で割る方式との違い、MOVED、なぜ16384個か、推奨約1000台
  - 複数キーのコマンドは同じスロットだけ → ハッシュタグ →「キー設計が増やし方を決める」
  - 1つのキーへの集中は台数を増やしても解けない → 第6章へ

- 5 使いどころ（約11分）: 各テーマで構成図（クライアント → APIサーバー → Redis → DB）を先に出してから説明
  - キャッシュ（キャッシュアサイド、TTL、追い出しルールと近似LRU）
  - 分散ロック（SET NX PX と Lua、フェンシングトークン、厳密さが要るならDB）
  - レートリミット（INCR＋EXPIRE を Lua で／Sorted Set のスライディングウィンドウ）
  - リーダーボード（ZADD・ZREVRANK）
  - 近傍検索（GEOSEARCH と geohash）
  - Streams と Pub/Sub（少なくとも1回届く・冪等性／その場にいないと届かない）

- 6 弱点と使わない場面（約3分）
  - ホットキーと3つの対策、ビッグキー、RAMに収まらないデータ、正本には向かない

- 7 面接で答える（約2分）
  - 聞き役が面接官になって質問し、解説役が30秒で答える模擬面接で締める
  - つかみの回収:「1スレッドなのに」ではなく「1スレッドだから」速い

## 構成案から変えたところ

- 第5章の Streams のところで予定していた「Kafka との使い分け」は入れなかった。長さの都合ではなく、一次情報で確かめた材料がないため（台本の事実は出典の範囲にする決まり）
- 長さは構成案の約30分から約40分に伸びた。内容を薄くしない決まりに合わせて、用語を「何か → なぜ要るか → どう動くか → 限界」まで説明したため

## 作業の状態（2026-12-12 4時）

次にこの動画を進める人（Claude）は、ここから続ける。

- **音声（2026-12-12 22時台）**: 21個すべてそろった。align 済み（全318行、約34.9分）。ユーザーが聴いて、203行（21:50）だけ聞き役の声になっていた → そのチャンクを読み直して直した（211Hz→143Hz）。205行・239行は問題なし
- **書き出し**: `render-video.yml`（Actions）で書き出す。BGMなし版を先に作った（シリーズの曲が未定のため）
- **レーンの3D（2026-12-12 23時台）**: ユーザーの指摘で、命令が実行場所を通り抜けて右へ消える描き方をやめ、行き（青い命令）と帰り（緑の返事）を2本の道に分けた。Redis はアプリから命令を受け取り、実行して返事を返す（リクエスト／レスポンス）ため。KEYS の場面では、詰まっている間は返事が1つも戻らない。0:00・4:30・6:38・7:06の4場面が対象
- **前半の点検（済み）**: 16個の音声だけで一時的に切り分け、第0〜4章と第5章の途中（0〜242行、約26分）を本物のタイミングで点検した。結果は下の「点検の結果」
- **画面**: scene.html（約100画面）・scene3d.js（レーン・スキップリスト・マスターの障害）はできている。セリフ番号で出し入れしているので、音声を作り直しても図はずれない
- **BGM**: このシリーズの曲は未定（`videos/system-design/series.json`）。曲が決まるまで書き出しの最後（join）と概要欄のクレジットは保留。最後の画面のクレジットも外してある
- **サムネイル**: 案A（2本のレーンと「Redisはなぜ速い？」）に決定（2026-12-13）。thumb_draft/a.html から作る
- **タイトル・概要欄**: description.md に確定版。BGMなしで公開するため、クレジットは合成音声の1行だけ。目次は完成動画（34分58秒）の章の時刻

### 点検の結果（前半 0〜242行、2026-12-12 4時）

- 真っ白: 240行の画面だけ約21秒。原因は、点検用の時刻表が242行で終わっていて、次の画面（243行）の時刻がなかったため。全部そろえば起きない（そろったら `render.py check` で0か所を確かめる）
- 8秒以上止まったまま: 18か所。長いものに動きを足した（39〜40行の締めの帯と次章の札、143行のスロットの目印、193〜197行の「全部を見比べる」光と10個に増やす動き、65行の「待っている命令」の数え上げ）。残りは8〜9秒で、図をじっくり見せる場面なので、そのままにした
- 読み上げの自動チェック（★13行）: ほとんどは音声認識の聞き取りの違い（epoll → ePool、キャッシュ → Cache など）。声の取り違えは14番目のファイル（上の「音声」）
