# 動画021 投稿用テキスト

<!-- 状態: タイトルとサムネイルは未確定（案を3つずつ出して選んでもらう）。目次の時刻は文字数から見積もった仮の audio/timeline.json（約27分40秒）によるもので、音声がそろって align したら本物の時刻に直す。BGM はなし（シリーズの series.json が null）なので、クレジットに曲は書かない。YouTube のタイトルと概要欄には山かっこが使えないので、矢印は「→」で書く -->

## タイトル案

1. `値下げしたのに古い値段が出続けるのはなぜ？ キャッシュの置き方・消し方・殺到の防ぎ方【システムデザイン面接】`
2. `キャッシュは「消し方」で壊れる 通販サイトの商品ページでキャッシュを設計する【システムデザイン面接】`
3. `期限が切れた瞬間に400件が殺到 キャッシュのスタンピードとリースを図解【システムデザイン面接】`

## サムネイル案

- A: thumb_draft/a.html。冒頭と同じ商品ページで、値段の札がオレンジの「3,000円」（本当は2,000円に下げた）。文字は「値下げしたのに 古い値段が 出続ける？」、左下に「キャッシュの設計」
- B: thumb_draft/b.html。期限が切れた写し（灰色の箱）の横を、オレンジの粒がデータベースへ流れ込む。文字は「切れた瞬間 400件が 殺到する」、左下に「キャッシュのスタンピード」
- C: thumb_draft/c.html。「置く 簡単／消す 難しい／消えた瞬間 危ない」の3段の札。文字は「キャッシュは 消し方で 壊れる」、左下に「面接でよく聞かれる設計」

どれも左上にシリーズ名「システムデザイン」の札を入れた。1280×720 の PNG は git に入れない（コミットメッセージに [thumb] と書いて thumb_draft/ を push すると、preview-video が下書きリリース「video-021-cache」に 021-cache-thumb-a.png などとして添付する）。

## 概要欄

```
セールで値段を2,000円に下げたのに、商品ページには3,000円が出続ける。しかも1時ちょうどに、サイトが急に重くなる。速くするために置いたキャッシュが、古さと遅さの両方の原因になるのはなぜでしょうか？
この動画では、システムデザイン面接で設計を答える順番（要件と見積もり → 構成図 → 壊してみる → 直して、何を諦めたか言う）で、通販サイトの商品ページにキャッシュを組み立てます。
データベースが詰まる、消したはずの古い値が戻る、期限が切れた瞬間に殺到する、と3回壊して、そのたびに案を比べて直します。
キャッシュアサイド・リードスルー・ライトスルー・ライトビハインドの選び方、更新と削除の順番、ステイルセット、期限（TTL）、リース、スタンピード（サンダリング・ハード）、XFetch、期限のゆらぎ、キャッシュが止まったときの備え、ネガティブキャッシュまで、質問と答えの形で解説します。

▼ 目次
0:00 値下げしたのに、古い値段が出続ける
0:49 要件と見積もり（どこまでの古さを許す？）
2:40 全体の構成図を描く
3:32 壊してみる①：データベースに読み込みが押し寄せる
4:22 直す①：キャッシュをどう置くか
9:53 壊してみる②：消したのに古い値が戻る
12:54 直す②：古い値を防ぐ
17:01 壊してみる③：期限が切れた瞬間の殺到
19:17 直す③：殺到を防ぐ
25:01 面接で答える
26:49 まとめ

▼ 参考
・Rajesh Nishtala ほか「Scaling Memcache at Facebook」（NSDI 2013）
  https://www.usenix.org/conference/nsdi13/scaling-memcache-facebook
・Lu Pan「Cache made consistent」（Engineering at Meta、2022年）
  https://engineering.fb.com/2022/06/08/core-infra/cache-made-consistent/
・Microsoft Azure Architecture Center「Cache-Aside pattern」
  https://learn.microsoft.com/azure/architecture/patterns/cache-aside
・AWS「Caching strategies for Memcached」（Amazon ElastiCache のドキュメント）
  https://docs.aws.amazon.com/AmazonElastiCache/latest/mem-ug/Strategies.html
・Oracle Coherence「Caching Data Sources」
  https://docs.oracle.com/en/middleware/standalone/coherence/14.1.1.0/develop-applications/caching-data-sources.html
・Andrea Vattani, Flavio Chierichetti, Keegan Lowenstein「Optimal Probabilistic Cache Stampede Prevention」（PVLDB Vol.8 No.8、2015年）
  https://vldb.org/pvldb/vol8/p886-vattani.pdf
・Jas Chhabra「Caching challenges and strategies」（Amazon Builders' Library、2019年）
  https://builder.aws.com/content/3K9TeXp6strMiJ4vhakpRD7BQWO/caching-challenges-and-strategies
・James Tessier「How to tame the thundering herd problem」（Redis ブログ、2026年）
  https://redis.io/blog/how-to-tame-the-thundering-herd-problem/
※ 商品ページの表示が1日8,640万回、セールの山で1秒1万件、商品100万点・1件2KB、データベースが1秒3,000件まで、人気商品1つに1秒2,000件、作り直しに0.2秒、などの数は説明のための仮定です。
※ 400件、約13分の1、1秒に約1,700点は、この仮定と論文の数字から計算したものです。

▼ 関連する回
Redisはなぜ1スレッドなのに速い？
冪等性（同じ操作を何度やっても結果が同じ）
ブルームフィルタ（「このユーザー名はもう使われています」）

▼ クレジット
音声：Gemini TTS による合成音声

#キャッシュ #システムデザイン #技術面接 #Redis #Memcached
```
