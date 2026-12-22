# 動画021 投稿用テキスト

<!-- 状態: サムネイルは確定（2026-12-18 案Aを選んだ）。タイトルは案Aと組にして出したタイトル1で進める（違えば言ってもらう）。目次の章名は2026-12-22に短い要約へ変えた。時刻はD組の声で作り直した音声（2026-12-22 align、22分51秒）に合わせた。BGM はなし（シリーズの series.json が null）なので、クレジットに曲は書かない。YouTube のタイトルと概要欄には山かっこが使えないので、矢印は「→」で書く -->

## タイトル（決定）

```
値下げしたのに古い値段が出続けるのはなぜ？ キャッシュの置き方・消し方・殺到の防ぎ方【システムデザイン面接】
```

（2026-12-18 サムネイル案Aと組で決定。ほかの案：「キャッシュは「消し方」で壊れる 通販サイトの商品ページでキャッシュを設計する【システムデザイン面接】」「期限が切れた瞬間に400件が殺到 キャッシュのスタンピードとリースを図解【システムデザイン面接】」）

## サムネイル（決定：案A）

thumb_draft/a.html（冒頭と同じ商品ページで、値段の札がオレンジの「3,000円」、下に「本当は 2,000円」）に「値下げしたのに 古い値段が 出続ける？」。左上にシリーズ名「システムデザイン」の札、左下に「キャッシュの設計」の札。1280×720 の PNG。
PNG は git に入れない（.gitignore 済み。HTML から作り直せるため）。コミットメッセージに [thumb] と書いて thumb_draft/ を push すると、preview-video が書き出して下書きリリース「video-021-cache」に 021-cache-thumb-a.png として添付する（これがそのまま確定版）。
選ばなかった案: B（期限切れの写しの横を粒がデータベースへ流れ込む絵に「切れた瞬間 400件が 殺到する」）、C（「置く 簡単／消す 難しい／消えた瞬間 危ない」の札に「キャッシュは 消し方で 壊れる」）

## 概要欄

```
セールで値段を2,000円に下げたのに、商品ページには3,000円が出続ける。しかも1時ちょうどに、サイトが急に重くなる。速くするために置いたキャッシュが、古さと遅さの両方の原因になるのはなぜでしょうか？
この動画では、システムデザイン面接で設計を答える順番（要件と見積もり → 構成図 → 壊してみる → 直して、何を諦めたか言う）で、通販サイトの商品ページにキャッシュを組み立てます。
データベースが詰まる、消したはずの古い値が戻る、期限が切れた瞬間に殺到する、と3回壊して、そのたびに案を比べて直します。
キャッシュアサイド・リードスルー・ライトスルー・ライトビハインドの選び方、更新と削除の順番、ステイルセット、期限（TTL）、リース、スタンピード（サンダリング・ハード）、XFetch、期限のゆらぎ、キャッシュが止まったときの備え、ネガティブキャッシュまで、質問と答えの形で解説します。

▼ 目次
0:00 値下げしたのに、古い値段が出続ける
0:39 1秒に1万件、古さは数秒まで
2:11 サーバーとデータベースだけで作る
2:56 データベースに3倍以上が届く
3:34 読むときに写しを入れる
7:58 消したのに古い値段が戻る
10:36 リースの札で入れ直しを断る
14:12 期限が切れた瞬間に400件
16:02 1人だけ作り直し、期限をずらす
20:41 商品ページのキャッシュを答える
22:10 古さをどこまで許すか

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
