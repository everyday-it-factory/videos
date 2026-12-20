# 動画014 投稿用テキスト

<!-- 状態: 確定（2026-12-13 タイトル1とサムネイル案Aを選んだ）。目次の章名は2026-12-20に短い要約へ変えた。時刻はD組の声で作り直した音声（2026-12-20 align、22分42秒）に合わせた。BGM はなし（チャンネルの判断）なので、クレジットに曲は書かない -->

## タイトル（決定）

```
注文メールが少し遅れて届くのはなぜ？ システムデザイン面接で聞かれるメッセージキューと非同期処理の設計【図解】
```

（2026-12-13 決定。011・013 と同じ形で、動画の最初の問いをそのまま前に置いた。ほかの案：「「注文が100倍になったら？」に答えられる？ メッセージキューと非同期処理をシステムデザイン面接の順で図解」「メッセージキューとは？ 非同期処理・at-least-once・送信箱（Outbox）・SQSとKafkaの違い【システムデザイン面接】」）

## サムネイル（決定：案A）

thumb_draft/a.html（スマホに「ご注文ありがとうございます」がすぐ出て、封筒は時計のあと。冒頭の画面と同じ絵）に「注文メールが 少し遅れて 届くのは？」。左上にシリーズ名「システムデザイン」の札。1280×720 の PNG。
PNG は git に入れない（.gitignore 済み。HTML から作り直せるため）。コミットメッセージに [thumb] と書いて thumb_draft/ を push すると、preview-video が書き出して下書きリリース「video-014-message-queue」に 014-message-queue-thumb-a.png として添付する（これがそのまま確定版）。
選ばなかった案: B（注文が100倍 どうさばく？。面接の問いの形だが身近さが弱い）、C（注文はあるのに メールが来ない？。意外さはあるが題名の問いと向きが違う）

## 概要欄

```
ネットで注文すると、画面はすぐ「ご注文ありがとうございます」になるのに、確認メールは少し遅れて届きます。なぜでしょうか？
この動画では、システムデザイン面接で設計を答える順番に沿って、注文と確認メールの仕組みを組み立てます。
注文が100倍になったら？ メールを送る係が途中で落ちたら？ 注文の保存とキューに積む間で落ちたら？ の3つの場面で、それぞれ案を比べて直します。
同期と非同期、メッセージキューとワーカー、リトルの法則、at-most-once と at-least-once、冪等な受け手、可視性タイムアウト、デッドレターキュー、指数バックオフとジッター、送信箱（Transactional Outbox）、SQS のようなキューと Kafka のようなログの違いまで、質問と答えの形で解説します。

▼ 目次
0:00 注文メールが少し遅れて届くのはなぜ？
0:45 山の日は注文が100倍
3:03 注文のついでにメールも送る
4:08 メールの上限で注文まで止まる
5:46 キューで注文とメールを切り離す
10:12 送る途中で落ちるとメールが消える
11:03 送り終えてからメモを消す
15:15 保存と積むの間で落ちる
16:04 送信箱で保存と一緒に書く
18:54 消すキューと残すログ
20:45 注文確認メールの設計を答える
22:04 切り離して、必ず届ける

▼ 参考
・J. D. C. Little「A Proof for the Queuing Formula: L = λW」（Operations Research、1961）
  https://ideas.repec.org/a/inm/oropre/v9y1961i3p383-387.html
・Amazon SES「Managing your Amazon SES sending limits」
  https://docs.aws.amazon.com/ses/latest/dg/manage-sending-quotas.html
・Amazon SQS「Amazon SQS standard queues」
  https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/standard-queues.html
・Amazon SQS「Amazon SQS visibility timeout」
  https://docs.aws.amazon.com/en_us/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-visibility-timeout.html
・Amazon SQS「Using dead-letter queues in Amazon SQS」
  https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-dead-letter-queues.html
・Amazon SQS「Exactly-once processing in Amazon SQS」
  https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/FIFO-queues-exactly-once-processing.html
・Apache Kafka「Introduction」（4.4 と 2.4）
  https://kafka.apache.org/44/getting-started/introduction/
  https://kafka.apache.org/24/getting-started/introduction/
・Apache Kafka 3.9「Design」（Message Delivery Semantics）
  https://kafka.apache.org/39/design/design/
・microservices.io「Pattern: Transactional outbox」
  https://microservices.io/patterns/data/transactional-outbox.html
・microservices.io「Pattern: Polling publisher」
  https://microservices.io/patterns/data/polling-publisher.html
・microservices.io「Pattern: Transaction log tailing」
  https://microservices.io/patterns/data/transaction-log-tailing.html
・microservices.io「Pattern: Idempotent Consumer」
  https://microservices.io/patterns/communication-style/idempotent-consumer.html
・Marc Brooker「Timeouts, retries, and backoff with jitter」（Amazon Builders' Library、2019-12-05）
  https://builder.aws.com/content/3EumjoZascWd1oZiEgL8ORlv3qE/timeouts-retries-and-backoff-with-jitter
※ 1日100万件の注文、処理0.6秒、1台100件、メールは1秒に200通、セールで100倍、などの数は説明のための仮定です（Amazon SES の値ではありません）。
※ 実在の通販サイトが中でどう作っているかは、外からは分かりません。動画の設計は、すぐの返事と少し遅れるメールの両方に説明がつく作り方の一例です。
※ SQS・Kafka の仕組みは、動画を作った時点の公開文書によります。

▼ 関連する回
決済ボタンを2回押しても、なぜ2回引かれない？（冪等性と冪等キー。受け取る側を冪等に作る話）
Redisはなぜ1スレッドなのに速い？

▼ クレジット
音声：Gemini TTS による合成音声

#メッセージキュー #非同期処理 #システムデザイン #技術面接 #バックエンド
```
