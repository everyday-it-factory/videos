# 動画015 投稿用テキスト

<!-- 状態: 確定（2026-12-14 Kotaさんがタイトル1とサムネイル案Aを選んだ）。目次は align した timeline.json（24分47秒の音声）に合わせてある。BGM はなし（シリーズの series.json が null）なので、クレジットに曲は書かない -->

## タイトル（決定）

```
フォロワー1億人の投稿はどうやって全員に届く？ システムデザイン面接で聞かれるニュースフィード配信の設計【図解】
```

（2026-12-14 決定。011・013・014 と同じ形で、動画の最初の問いをそのまま前に置いた。ほかの案：「「Twitterのタイムラインを設計して」に答えられる？ 書き込み時に配るか、読み込み時に集めるかをシステムデザイン面接の順で図解」「ニュースフィードの設計とは？ fan-out on write・fan-out on read・有名人だけ読むときに混ぜる作り【システムデザイン面接】」）

## サムネイル（決定：案A）

thumb_draft/a.html（星＝フォロワー1億人の人から扇のように線が広がり、たくさんの点に届く。冒頭の画面と同じ絵）に「フォロワー 1億人の投稿 どう届く？」。左上にシリーズ名「システムデザイン」の札。1280×720 の PNG。
PNG は git に入れない（.gitignore 済み。HTML から作り直せるため）。コミットメッセージに [thumb] と書いて thumb_draft/ を push すると、preview-video が書き出して下書きリリース「video-015-news-feed-fanout」に 015-news-feed-fanout-thumb-a.png として添付する（これがそのまま確定版）。
選ばなかった案: B（1億人に1件ずつ配ってる？。意外さはあるが題名の問いと向きが違う）、C（配る？集める？。比べ方は分かるが身近さが弱い）

## 概要欄

```
フォロワーが1億人いる人が投稿すると、1億人のタイムラインにその投稿が出てきます。あれは、どうやって全員に届けているのでしょうか？
「Twitter（X）のタイムラインを設計してください」は、システムデザイン面接の定番のお題です。この動画では、面接で設計を答える順番（要件と見積もり → 構成図 → 壊してみる → 直して、何を諦めたか言う）で、ニュースフィード（タイムライン）の配信を組み立てます。
読み込みが詰まったら？ フォロワー1億人の人が投稿したら？ と2回壊して、そのたびに案を比べて直します。
読むのと書くのの比（仮定の数では約5倍、2012年の Twitter では約60倍）、読み込み時に集める（fan-out on read）と書き込み時に配る（fan-out on write）、Redis のリストに置くタイムライン、フォロワー数の偏り、有名人の分だけ読むときに混ぜる作り、2010年の Yahoo の論文「Feeding Frenzy」の、組ごとに配るか集めるかを選ぶ考え方まで、質問と答えの形で解説します。

▼ 目次
0:00 フォロワー1億人の投稿は、どうやって全員に届く？
0:44 要件と見積もり（読み込みは投稿の何倍？）
3:46 全体の構成図を描く
5:37 壊してみる①：読み込みが詰まる
6:45 直す①：読み込み時に集めるか、書き込み時に配るか
14:42 壊してみる②：フォロワー1億人に配る
16:50 直す②：全員に配るか、有名人だけ読むときに集めるか
22:55 面接で答える
24:20 まとめ

▼ 参考
・Raffi Krikorian「Timelines at Scale」（QCon San Francisco 2012 の講演、InfoQ）
  https://www.infoq.com/presentations/Twitter-Timeline-Scalability
・同講演のスライド（Speaker Deck）
  https://speakerdeck.com/angelbotto/raffi-krikorian-twitter-timelines-at-scale
・High Scalability「The Architecture Twitter Uses To Deal With 150M Active Users, 300K QPS, A 22 MB/S Firehose, And Send Tweets In Under 5 Seconds」（上の講演をまとめた記事）
  https://highscalability.com/the-architecture-twitter-uses-to-deal-with-150m-active-users/
・Twitter 公式ブログ「New Tweets per second record, and how!」（2013-08）
  https://blog.twitter.com/2013/new-tweets-per-second-record-and-how
・A. Silberstein, J. Terrace, B. F. Cooper, R. Ramakrishnan「Feeding Frenzy: Selectively Materializing Users' Event Feeds」（SIGMOD 2010）
  https://sns.cs.princeton.edu/assets/papers/2010-sigmod-silberstein.pdf
・Redis「LTRIM」
  https://redis.io/docs/latest/commands/ltrim/
・Redis「Redis lists」
  https://redis.io/docs/latest/develop/data-types/lists/
※ 毎日使う人1億人、1人1日2件投稿、1日10回タイムラインを開く、平均200人をフォロー、フォロワー10万人超を「有名人」とする、などの数は説明のための仮定です。
※ タイムラインは最大800件、3つの写し、届くまで最大約5分、30日以内に使った人だけメモリに置く、などの数字は講演をまとめた記事によります。
※ Twitter の数字と作りは 2012〜2013 年の講演・ブログによるもので、今の X が同じ作りかどうかは確かめていません。

▼ 関連する回
Redisはなぜ1スレッドなのに速い？（タイムラインを置く Redis のリスト）
注文メールが少し遅れて届くのはなぜ？（メッセージキューと非同期処理。配る仕事を裏で処理する話）

▼ クレジット
音声：Gemini TTS による合成音声

#ニュースフィード #システムデザイン #技術面接 #バックエンド #Redis
```
