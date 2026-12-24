# 動画020 投稿用テキスト

<!-- 状態: タイトルとサムネイルは確定（2026-12-15 タイトル1とサムネイル案Aを選んだ）。目次の章名は2026-12-23に短い要約へ変えた。時刻はD組の声で作り直した音声（2026-12-23 align、16分55秒）に合わせた。BGM はなし（シリーズの series.json が null）なので、クレジットに曲は書かない -->

## タイトル（決定）

```
「このユーザー名はもう使われています」は10億人分をどう一瞬で調べる？ ブルームフィルタの仕組みと選び方【システムデザイン面接】
```

（2026-12-15 決定。ほかの案：「名前を持たずに「絶対ない」だけ分かる ブルームフィルタを、ユーザー名チェックの設計で図解【システムデザイン面接】」「メモリ30分の1で名前の重複を確かめる ブルームフィルタとカッコウフィルタの選び方【システムデザイン面接】」）

## サムネイル（決定：案A）

thumb_draft/a.html（冒頭と同じ登録画面。sakura と赤い「もう使われています」）に「10億人の名前 どう一瞬で調べる？」。左上にシリーズ名「システムデザイン」の札、左下に「ブルームフィルタ」の札。1280×720 の PNG。
PNG は git に入れない（.gitignore 済み。HTML から作り直せるため）。コミットメッセージに [thumb] と書いて thumb_draft/ を push すると、preview-video が書き出して下書きリリース「video-020-bloom-filter」に 020-bloom-filter-thumb-a.png として添付する（これがそのまま確定版）。
選ばなかった案: B（0と1のマスに「名前を持たずに「絶対ない」が分かる」）、C（約39GBと約1.2GBの棒に「メモリ30分の1」）

## 概要欄

```
新しいアカウントを作るとき、名前を打った瞬間に「このユーザー名はもう使われています」と出ます。仮に10億人が登録していても、すぐ分かるのはなぜでしょうか？
この動画では、システムデザイン面接で設計を答える順番（要件と見積もり → 構成図 → 壊してみる → 直して、何を諦めたか言う）で、ユーザー名が使えるかを確かめる仕組みを組み立てます。
確かめが100倍になったら？ 3年たって名前が想定の2倍になったら？ と2回壊して、そのたびに案を比べて直します。
データベースの一意制約、名前を全部メモリに持つ案とブルームフィルタの比べ方、ハッシュと「たぶんある／絶対ない」の2種類の答え、誤り率と大きさの計算、2段構え、名前を消せない問題、定期的な作り直しとカッコウフィルタ、カウンティング・ブルームフィルタ、Redis の自動の継ぎ足し、Bigtable や配信網での使われ方まで、質問と答えの形で解説します。

▼ 目次
0:00 名前を打った瞬間に「もう使われています」
0:39 確かめは登録の10倍
2:01 データベースに一意制約を付ける
3:19 データベースに12万件が集まる
4:21 「絶対ない」を手前で返す
8:58 消せない電球が増えていく
10:36 定期的に作り直す
13:57 辞書・Bigtable・配信網でも使う
15:18 ユーザー名の確かめを答える
16:23 「絶対ない」だけを確実に

▼ 参考
・Burton H. Bloom「Space/Time Trade-offs in Hash Coding with Allowable Errors」（Communications of the ACM、1970年）
  https://www.cs.princeton.edu/courses/archive/spr05/cos598E/bib/p422-bloom.pdf
・Redis 公式ドキュメント「Bloom filter」
  https://redis.io/docs/latest/develop/data-types/probabilistic/bloom-filter/
・Andrei Broder, Michael Mitzenmacher「Network Applications of Bloom Filters: A Survey」（Internet Mathematics）
  https://www.cs.rochester.edu/~stefanko/Teaching/13CS484/BM.pdf
・Bin Fan ほか「Cuckoo Filter: Practically Better Than Bloom」（CoNEXT 2014）
  https://www.cs.cmu.edu/~dga/papers/cuckoo-conext2014.pdf
・Fay Chang ほか「Bigtable: A Distributed Storage System for Structured Data」（OSDI '06）
  https://www.usenix.org/legacy/event/osdi06/tech/chang/chang_html/index.html
・Bruce M. Maggs, Ramesh K. Sitaraman「Algorithmic Nuggets in Content Delivery」（ACM SIGCOMM CCR、2015年）
  https://people.cs.umass.edu/~ramesh/Site/HOME_files/CCRpaper_1.pdf
・Adam Kirsch, Michael Mitzenmacher「Less Hashing, Same Performance: Building a Better Bloom Filter」（Random Structures & Algorithms、2008年）
  https://www.eecs.harvard.edu/~michaelm/postscripts/rsa2008.pdf
・PostgreSQL 18 公式ドキュメント「5.5. Constraints」
  https://www.postgresql.org/docs/18/ddl-constraints.html
※ 登録済み10億人、名前の平均15バイト、1日1,000万人が1人10回確かめる、データベース1台が1秒に1万件さばける、3年後に名前が想定の2倍、などの数は説明のための仮定です。
※ 約39GB・約1.2GB・誤り率の表は、Redis の公式ドキュメントとサーベイ論文の式に、この仮定を当てた計算です。

▼ 関連する回
Redisはなぜ1スレッドなのに速い？

▼ クレジット
音声：Gemini TTS による合成音声

#ブルームフィルタ #システムデザイン #技術面接 #データ構造 #Redis
```
