# 動画011 投稿用テキスト

<!-- 状態: 確定（2026-12-13 サムネイル案Aとタイトル1を選んだ。2026-12-19 案Aに「システムデザイン」の札を右上に足した案Dへ替えた）。目次は完成動画（34分58秒）に合わせてある -->

## タイトル（決定）

```
Redisはなぜ1スレッドなのに速い？ システムデザイン面接で聞かれる仕組み・使いどころ・弱点【図解】
```

（2026-12-13 決定。検索されやすい「Redis」「1スレッド」「速い」を前半に、007 と同じく「システムデザイン」を入れた。後半は34分の中身（仕組み・使いどころ・弱点）を並べた。ほかの案：「Redisの中身、説明できる？ 1スレッド・16384スロット・スキップリストを図解【システムデザイン面接】」「【システムデザイン面接】Redisを仕組みから使いどころ・弱点まで図解」）

## サムネイル（決定：案D）

thumb_draft/d.html（案Aの右上に「システムデザイン」の札を足したもの。行きの青い命令と帰りの緑の返事、右の箱で1つずつ。冒頭の3Dと同じ絵）に「Redisはなぜ速い？ 1スレッドなのに…？」。1280×720 の PNG。
PNG は git に入れない（.gitignore 済み。HTML から作り直せるため）。コミットメッセージに [thumb] と書いて thumb_draft/ を push すると、preview-video が書き出して下書きリリース「video-011-redis」に 011-redis-thumb-d.png として添付する（これがそのまま確定版）。
選ばなかった案: B（なのに → だから。答えを見せる形で、問いの引きが弱い）、C（面接で聞かれる・スキップリストの段。絵が第3章の話で、冒頭と合わない）

## 概要欄

```
Redisは、命令を1つのスレッドで順番に処理します。それなのに、なぜ速いのでしょうか？
答えは「1スレッドなのに」ではなく「1スレッドだから」。メモリにデータを置くこと、多重化とイベントループ、ロックが要らない作りを、図と3Dで追いかけます。
そのうえで、データの保存（RDBとAOF）、データの形（Sorted Setの中のスキップリスト）、台数の増やし方（レプリカと16384スロットのシャーディング）、キャッシュ・分散ロック・レートリミットなどの使いどころ、ホットキーやビッグキーといった弱点まで、システムデザイン面接で深掘りされるところを、質問と答えの形で解説します。

▼ 目次
0:00 1スレッドなのに、なぜ速い？
0:35 Redisとは（RDBとAOF）
4:30 なぜ速いのか（イベントループと、詰まる命令）
8:37 データ構造（Sorted Setとスキップリスト）
13:53 台数を増やす（レプリカと16384スロット）
19:00 使いどころ（キャッシュ・分散ロック・レートリミット・ランキング・近くを探す・Streams/Pub/Sub）
29:59 弱点と使わない場面（ホットキー・ビッグキー）
33:10 面接で答える（模擬面接で振り返り）

▼ 参考
・Redis 公式「Diagnosing latency issues」
  https://redis.io/docs/latest/operate/oss_and_stack/management/optimization/latency/
・Redis 公式「KEYS」
  https://redis.io/docs/latest/commands/keys/
・Redis 公式「Redis event library」（作者による初期の文書。最新の実装とは違う可能性があると明記されている）
  https://redis.io/docs/latest/operate/oss_and_stack/reference/internals/internals-rediseventlib/
・Redis の設定ファイル redis.conf の THREADED I/O 節
  https://github.com/redis/redis/blob/unstable/redis.conf
・Redis 6 の I/O スレッドを伝える記事（InfoWorld, 2020-04-30）
  https://www.infoworld.com/article/2257643/redis-6-arrives-with-multithreading-for-faster-io.html
・Redis 公式「Redis cluster specification」
  https://redis.io/docs/latest/operate/oss_and_stack/reference/cluster-spec/
・Redis 公式「Scale with Redis Cluster」
  https://redis.io/docs/latest/operate/oss_and_stack/management/scaling/
・作者 antirez の回答「why redis-cluster use 16384 slots?」
  https://github.com/redis/redis/issues/2576
・Redis 公式「Redis persistence」
  https://redis.io/docs/latest/operate/oss_and_stack/management/persistence/
・Redis 公式「Understand Redis data types」
  https://redis.io/docs/latest/develop/data-types/
・Redis 公式「Redis sorted sets」と各コマンドの計算量（ZADD・ZRANK・ZSCORE）
  https://redis.io/docs/latest/develop/data-types/sorted-sets/
・Redis のソースコード t_zset.c 冒頭のコメント
  https://github.com/redis/redis/blob/unstable/src/t_zset.c
・Redis のソースコード server.h（ZSKIPLIST_MAXLEVEL・ZSKIPLIST_P）
  https://github.com/redis/redis/blob/unstable/src/server.h
・作者 antirez の Hacker News のコメント（スキップリストを選んだ理由）
  https://news.ycombinator.com/item?id=1171423
・W. Pugh「Skip Lists: A Probabilistic Alternative to Balanced Trees」（Communications of the ACM, 1990）
  https://www.cs.ucdavis.edu/~amenta/w04/skiplists.pdf
・Redis 公式「Key eviction」
  https://redis.io/docs/latest/develop/reference/eviction/
・Redis 公式「Distributed Locks with Redis」
  https://redis.io/docs/latest/develop/clients/patterns/distributed-locks/
・Martin Kleppmann「How to do distributed locking」（2016-02-08）
  https://martin.kleppmann.com/2016/02/08/how-to-do-distributed-locking.html
・Redis 公式「INCR」（Pattern: Rate limiter）
  https://redis.io/docs/latest/commands/incr/
・Redis 公式「Scripting with Lua」
  https://redis.io/docs/latest/develop/programmability/eval-intro/
・Redis 公式「GEOADD」
  https://redis.io/docs/latest/commands/geoadd/
・Redis 公式「Redis Streams」
  https://redis.io/docs/latest/develop/data-types/streams/
・Redis 公式「Redis Pub/Sub」
  https://redis.io/docs/latest/develop/pubsub/
・Redis 公式「Redis CLI」（--hotkeys・--bigkeys）
  https://redis.io/docs/latest/develop/tools/cli/
・Redis 公式「Client-side caching reference」
  https://redis.io/docs/latest/develop/reference/client-side-caching/
・Redis 公式「READONLY」
  https://redis.io/docs/latest/commands/readonly/
・Redis 公式「UNLINK」
  https://redis.io/docs/latest/commands/unlink/
※ 動画の中の数（キーの数・スコア・スロット番号・IDなど）は、説明のための例です。
※ 「100万個なら数十回」は計算量からの概算で、測った数字ではありません。
※ ディスク＝倉庫・メモリ＝机、急行の段、写真と日記などのたとえは、一般的な説明です。

▼ クレジット
音声：Gemini TTS による合成音声

#Redis #システムデザイン #技術面接 #バックエンド #図解
```
