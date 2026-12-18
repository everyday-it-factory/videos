# 動画022 投稿用テキスト

<!-- 状態: 案（2026-12-18）。タイトル案3つとサムネイル案3つから選んでもらう。目次の時刻は仮の時刻表から出したもので、音声をそろえて align したあとに入れ直す。BGM はなし（シリーズの series.json が null）なので、クレジットに曲は書かない -->

## タイトル案

1. 残高1万円で2万円送れてしまう？ トランザクション・ACID・分離レベルを送金で図解【システムデザイン面接】
2. 「分離レベルの違いを説明してください」に答えられる？ 送金の二重払いで学ぶトランザクションとACID【システムデザイン面接】
3. トランザクションで囲んでも防げない？ 残高マイナスが起きる理由と、2相コミット・サーガまで【システムデザイン面接】
4. トランザクションとは？ 残高1万円で2万円送れてしまう理由とACID・分離レベル【システムデザイン面接】（2026-12-18 追加。「トランザクション」を先頭に出す案）

## サムネイル案

- A（thumb_draft/a.html）: 冒頭の問いそのまま。「残高1万円で 2万円送れる？」と、残高1万円の箱から「−1万円」の矢印が2本出ていく絵。下に「トランザクションと分離レベル」
- B（thumb_draft/b.html）: 面接で聞かれる言葉を前に出す。大きな「ACID」と、分離レベル4段の箱。「分離レベルまで 面接で答えられる？」
- C（thumb_draft/c.html）: 第3章の怖さ。「途中で落ちたら 1万円が消える」と、送る人は −1万円・相手の +1万円は消し線の絵
- D（thumb_draft/d.html）: 2語を前面に（2026-12-18 の要望で追加）。上に大きな「システムデザイン」の帯、真ん中に特大の「トランザクション」、下に「残高1万円で2万円送れる？」
- E（thumb_draft/e.html）: 2語を前面に（同上）。大きな「システムデザイン」の札と特大の「トランザクション」、「2万円送れるバグを防ぐ」と BEGIN … COMMIT の箱
- F（thumb_draft/f.html）: 2語を大きく残し、引きと図を足した形（2026-12-18、D・Eが「微妙」で作り直し）。「残高1万円なのに 2万円送れた!?」と、残高1万円の箱から友だち2人へ「+1万円」の矢印が2本
- G（thumb_draft/g.html）: 同上。「送金の途中で落ちたら 1万円消えた!?」と、×のついたサーバー、送る人 −1万円・相手 +1万円に消し線
- H（thumb_draft/h.html）: 同上。面接の質問の吹き出し「分離レベルの違いは？」と「面接で言える？」、4段の階段

どの案も左上にシリーズ名「システムデザイン」の札。1280×720。PNG は git に入れない（HTML から作り直せるため）。コミットメッセージに [thumb] と書いて thumb_draft/ を push すると、preview-video が下書きリリース「video-022-transaction」に 022-transaction-thumb-a.png などとして添付する。

## 概要欄

```
残高1万円の口座から、スマホとタブレットで同時に1万円ずつ送金したら、2万円送れてしまうことはあるでしょうか？
「送金の仕組みを設計してください」のようなお題で必ず聞かれるのが、トランザクション、ACID、分離レベルです。この動画では、システムデザイン面接で設計を答える順番（要件と見積もり → 構成図 → 壊してみる → 直して、何を諦めたか言う）で、送金の仕組みを組み立てます。
途中でサーバーが落ちたら？ 同時に2つ来たら？ データベースが分かれたら？ と3回壊して、そのたびに案を比べて直します。
BEGIN と COMMIT、ACID の4つの性質、先に書く記録（WAL）と非同期コミット、更新の消失、4つの分離レベルと読み間違い、MVCC、書き込みスキュー、Serializable・先に鍵をかける・条件付きの1文の比べ方、デッドロック、2相コミットとサーガまで、質問と答えの形で解説します。

▼ 目次（仮。音声がそろったら入れ直す）
0:00 残高1万円で2万円送れる？
0:42 要件と見積もり
1:59 全体の構成図を描く
3:04 壊してみる①：途中で落ちる
4:15 直す①：手順をどうまとめるか
9:24 壊してみる②：同時に2つ来る
11:29 深掘り：分離レベルと読み間違い
16:16 直す②：割り込みをどう防ぐか
21:00 壊してみる③：データベースが分かれる
21:45 直す③：2相コミットか、サーガか
25:42 面接で答える
27:01 まとめ

▼ 参考
・PostgreSQL 公式ドキュメント「Transactions」（チュートリアル）
  https://www.postgresql.org/docs/18/tutorial-transactions.html
・PostgreSQL 公式ドキュメント「Transaction Isolation」
  https://www.postgresql.org/docs/current/transaction-iso.html
・PostgreSQL 公式ドキュメント「MVCC Introduction」
  https://www.postgresql.org/docs/18/mvcc-intro.html
・PostgreSQL 公式ドキュメント「Write-Ahead Logging (WAL)」
  https://www.postgresql.org/docs/18/wal-intro.html
・PostgreSQL 公式ドキュメント「Asynchronous Commit」
  https://www.postgresql.org/docs/current/wal-async-commit.html
・PostgreSQL 公式ドキュメント「Explicit Locking」
  https://www.postgresql.org/docs/current/explicit-locking.html
・PostgreSQL 公式ドキュメント「Constraints」
  https://www.postgresql.org/docs/18/ddl-constraints.html
・PostgreSQL 公式ドキュメント「Two-Phase Transactions」「PREPARE TRANSACTION」
  https://www.postgresql.org/docs/19/two-phase.html
  https://www.postgresql.org/docs/19/sql-prepare-transaction.html
・MySQL 8.4 Reference Manual「Transaction Isolation Levels」
  https://dev.mysql.com/doc/refman/8.4/en/innodb-transaction-isolation-levels.html
・Theo Haerder, Andreas Reuter「Principles of Transaction-Oriented Database Recovery」（ACM Computing Surveys、1983年）
  https://pages.cs.wisc.edu/~nil/764/Trans/17_p287-haerder.pdf
・Hal Berenson ほか「A Critique of ANSI SQL Isolation Levels」（SIGMOD 1995）
  https://arxiv.org/pdf/cs/0701157
・Dan R. K. Ports, Kevin Grittner「Serializable Snapshot Isolation in PostgreSQL」（VLDB 2012）
  https://arxiv.org/abs/1208.4179
・Jim Gray, Leslie Lamport「Consensus on Transaction Commit」（2004年）
  https://arxiv.org/abs/cs/0408036
・Hector Garcia-Molina, Kenneth Salem「Sagas」（1987年）
  https://www.cs.princeton.edu/research/techreps/598
・Microsoft Azure アーキテクチャ センター「Saga distributed transactions pattern」
  https://learn.microsoft.com/en-us/azure/architecture/patterns/saga
※ 送金1日2,000万件、混む時間は平均の5倍、1件の処理20ミリ秒、などの数は説明のための仮定です。
※ 「2万円送れてしまう」は、PostgreSQL の初期設定（Read Committed）で、アプリが読んだ残高から計算した値を書く作りの場合の話です。どの製品・どの作りでも同じとは限りません。
```
