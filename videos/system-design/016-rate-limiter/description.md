# 動画016 投稿用テキスト

<!-- 状態: 確定（2026-12-14 Kotaさんがタイトル3とサムネイル案Cを選んだ）。目次は完成動画（23分33秒）の timeline.json に合わせてある。BGM はなし（011・014・015 と同じ）なので、クレジットに曲は書かない -->

## タイトル（決定）

```
レートリミットとは？ トークンバケット・スライディングウィンドウ・Redis・待合室【システムデザイン面接】
```

（2026-12-14 決定。用語で探す人向けの形。ほかの案：「チケット発売の瞬間、サイトはどう耐える？ システムデザイン面接で聞かれるレートリミットの設計【図解】」「「1分100回まで」なのに200回通る？ レートリミットの4方式をシステムデザイン面接の順で図解」）

## サムネイル（決定：案C）

thumb_draft/c.html（門ではね返される人と、待合室に並ぶ人）に「30万人が来たら 断る？ 並ばせる？」。左上にシリーズ名「システムデザイン」の札。1280×720 の PNG。
PNG は git に入れない（.gitignore 済み。HTML から作り直せるため）。コミットメッセージに [thumb] と書いて thumb_draft/ を push すると、preview-video が書き出して下書きリリース「video-016-rate-limiter」に 016-rate-limiter-thumb-c.png として添付する（これがそのまま確定版）。
選ばなかった案: A（チケット発売の瞬間 サイトは どう耐える？。10:00:00 の時計と門に押し寄せる人）、B（1分100回まで なのに 200回通る？。境目の両側に100回ずつ積み上がる絵）

## 概要欄

```
人気のライブのチケットは、発売の瞬間に何十万人が一斉にボタンを押します。それでもサイトが全部は止まらないのは、なぜでしょうか？
この動画では、システムデザイン面接で設計を答える順番（要件と見積もり → 構成図 → 壊してみる → 直して、何を諦めたか言う）で、チケット販売サイトのレートリミッターを組み立てます。
窓の境目で上限の2倍通ったら？ サーバーを増やして回数表がばらばらになったら？ 1人ずつ守っても全体が多すぎたら？ と3回壊して、そのたびに案を比べて直します。
429 Too Many Requests と Retry-After、固定ウィンドウ、スライディングウィンドウ（ログ・カウンター）、トークンバケット、リーキーバケット、共有の Redis と Lua スクリプト、各台の粗い制限、fail open、503 と待合室、指数バックオフとジッターまで、質問と答えの形で解説します。

▼ 目次
0:00 チケット発売の瞬間、サイトはどう耐える？
0:38 要件と見積もり（誰ごとに・何回まで数えるか）
3:30 構成図を描く（サーバーのメモリで1分ごとに数える）
4:54 壊してみる①：窓の境目で上限の2倍
6:00 直す①：4つの方式を比べる（ログ・カウンター・トークンバケット・リーキーバケット）
12:40 壊してみる②：サーバーを増やすと回数表がばらばら
13:41 直す②：数をどこに置くか（共有の Redis・上限を割る・同じ台へ送る）
17:50 壊してみる③：1人ずつ守っても全体が多すぎる
18:54 直す③：断るか、待合室に並ばせるか
22:02 面接で答える
23:06 まとめ

▼ 参考
・Stripe「Scaling your API with rate limiters」
  https://stripe.com/blog/rate-limiters
・Cloudflare「Counting things, a lot of different things…」（2017-06-07）
  https://blog.cloudflare.com/counting-things-a-lot-of-different-things/
・Redis「Rate limiting」（チュートリアル）
  https://redis.io/tutorials/howtos/ratelimiting/
・Redis「INCR」（Pattern: Rate limiter）
  https://redis.io/docs/latest/commands/incr/
・nginx「Module ngx_http_limit_req_module」
  https://nginx.org/en/docs/http/ngx_http_limit_req_module.html
・Amazon API Gateway「Throttle requests to your HTTP APIs for better throughput in API Gateway」
  https://docs.aws.amazon.com/apigateway/latest/developerguide/http-api-throttling.html
・Envoy「Global rate limiting」
  https://www.envoyproxy.io/docs/envoy/latest/intro/arch_overview/other_features/global_rate_limiting
・RFC 6585「Additional HTTP Status Codes」4節 429 Too Many Requests
  https://www.rfc-editor.org/rfc/rfc6585#section-4
・RFC 9110「HTTP Semantics」10.2.3節 Retry-After
  https://httpwg.org/specs/rfc9110.html#field.retry-after
・IETF Internet-Draft「RateLimit header fields for HTTP」（draft-ietf-httpapi-ratelimit-headers-12。まだ RFC ではありません）
  https://datatracker.ietf.org/doc/html/draft-ietf-httpapi-ratelimit-headers
・Marc Brooker「Exponential Backoff And Jitter」（AWS Architecture Blog、2015-03-04）
  https://aws.amazon.com/blogs/architecture/exponential-backoff-and-jitter/
・Cloudflare Waiting Room「Queueing method」
  https://developers.cloudflare.com/waiting-room/reference/queueing-methods/
※ 1日864万件、発売の瞬間に30万人、1台1秒1万件、1人1分100回、などの数は説明のための仮定です。メモリの量（約240MB・約4.8MB）も、その仮定からのざっくりした計算で、測った値ではありません。
※ 実在のチケット販売サイトが中でどう作っているかは、外からは分かりません。動画の設計は、レートリミットの考え方を説明するための一例です。
※ Stripe・Cloudflare・Envoy などの仕組みは、動画を作った時点の公開文書によります。

▼ 関連する回
APIって何？ 郵便番号を入れると住所が出てくる「1往復」で、ゼロから分かる（APIキーと回数制限 429 を、呼ぶ側から見る話）
Redisはなぜ1スレッドなのに速い？（INCR と Lua スクリプト）

▼ クレジット
音声：Gemini TTS による合成音声

#レートリミット #システムデザイン #技術面接 #API設計 #バックエンド
```
