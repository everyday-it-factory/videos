# 動画013 投稿用テキスト

<!-- 状態: 確定（2026-12-13 Kotaさんがタイトル1とサムネイル案Aを選んだ。Aには「システムデザイン」の文字を足した）。目次は完成動画（21分34秒）に合わせてある -->

## タイトル（決定）

```
決済ボタンを2回押しても、なぜ2回引かれない？ システムデザイン面接で聞かれる冪等性と冪等キーの設計【図解】
```

（2026-12-13 決定。011 と同じ形で、動画の最初の問いをそのまま前に置いた。ほかの案：「「二重課金をどう防ぐ？」に答えられる？ 冪等キーの仕組みと設計をシステムデザイン面接の順で図解」「冪等性とは？ 決済APIの二重払いを防ぐ冪等キー・一意制約・送り直しの設計【システムデザイン面接】」）

## サムネイル（決定：案A）

thumb_draft/a.html（スマホの「支払う」ボタンを指の丸が2回たたく。冒頭の画面と同じ絵）に「決済ボタンを 2回押したら 2回引かれる？」。左上にシリーズ名「システムデザイン」の札（Kotaさんの希望。今後のシステムデザイン回も同じ）。1280×720 の PNG。
PNG は git に入れない（.gitignore 済み。HTML から作り直せるため）。コミットメッセージに [thumb] と書いて thumb_draft/ を push すると、preview-video が書き出して下書きリリース「video-013-idempotency」に 013-idempotency-thumb-a.png として添付する（これがそのまま確定版）。
選ばなかった案: B（1回しか押してないのに 2回引かれた？。意外さはあるが題名の問いと向きが逆）、C（二重課金、どう防ぐ？。面接対策の人には伝わるが身近さが弱い）

## 概要欄

```
決済ボタンを焦って2回押しても、たいていお金は1回しか引かれません。なぜでしょうか？
実は、ボタンを1回しか押していなくても、二重払いは起きます。支払いは成功したのに、返事だけが通信の途中で消え、アプリが送り直したときです。
この動画では、システムデザイン面接で設計を答える順番（要件と見積もり → 構成図 → 壊してみる → 直して、何を諦めたか言う）で、決済APIの二重払いを防ぐ仕組みを組み立てます。
冪等（何回送っても結果が1回分と同じになる性質）の意味、冪等キー（依頼に付ける名札）、同じキーが同時に来たときの守り方（Redisの鍵か、データベースの一意制約か）、キーをいつまで覚えるか、送り直しの間隔（指数バックオフとジッター）まで、質問と答えの形で解説します。

▼ 目次
0:00 決済ボタンを2回押したら、2回引かれる？
0:43 要件と見積もり（冪等とは）
2:35 構成図を描く（POST・PUT・DELETE と冪等）
4:33 壊してみる①：返事が消える
6:08 直す①：ボタンを止める／冪等キー／注文番号の一意制約
11:10 壊してみる②：同じキーが同時に来る・途中で落ちる
12:28 直す②：Redisの鍵か、データベースの一意制約か
16:31 深掘り：キーの保存期間・中身の違う送り直し・指数バックオフ
19:33 面接で答える
20:54 まとめ

▼ 参考
・RFC 9110「HTTP Semantics」
  https://www.rfc-editor.org/rfc/rfc9110.html
・MDN「Idempotent」
  https://developer.mozilla.org/en-US/docs/Glossary/Idempotent
・Stripe API リファレンス「Idempotent requests」
  https://docs.stripe.com/api/idempotent_requests
・Stripe ドキュメント「Advanced error handling」
  https://docs.stripe.com/error-low-level
・Brandur Leach「Designing robust and predictable APIs with idempotency」（Stripe ブログ、2017-02-22）
  https://stripe.com/gb/blog/idempotency
・Malcolm Featonby「Making retries safe with idempotent APIs」（Amazon Builders' Library）
  https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/
・IETF の草案「The Idempotency-Key HTTP Header Field」（標準にする作業中の文書で、RFC ではない）
  https://datatracker.ietf.org/doc/draft-ietf-httpapi-idempotency-key-header/
・PostgreSQL 公式「INSERT」（ON CONFLICT 句）
  https://www.postgresql.org/docs/current/sql-insert.html
・Redis 公式「SET」（NX・EX）
  https://redis.io/docs/latest/commands/set/
・RFC 9562「Universally Unique IDentifiers (UUIDs)」
  https://www.rfc-editor.org/rfc/rfc9562.html
・Redis 公式「Distributed Locks with Redis」
  https://redis.io/docs/latest/develop/clients/patterns/distributed-locks/
・Martin Kleppmann「How to do distributed locking」（2016-02-08）
  https://martin.kleppmann.com/2016/02/08/how-to-do-distributed-locking.html
※ 1日1,000万件の支払い、送り直しの割合、1個1KB、メモリ64GB などの数は、説明のための仮定です。
※ 「7f3a」などのキーや金額は、説明のための例です。
※ エレベーターの呼びボタン、名札などのたとえは、一般的な説明です。
※ Stripe・AWS の仕組みは、動画を作った時点の各社の公開文書によります。

▼ 関連する回
Redisはなぜ1スレッドなのに速い？（Streams の「少なくとも1回届く」と、受け取る側を冪等に作る話）

▼ クレジット
音声：Gemini TTS による合成音声

#冪等性 #システムデザイン #技術面接 #API設計 #バックエンド
```
