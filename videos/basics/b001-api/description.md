# 動画b001 投稿用テキスト

<!-- 状態: 案（2026-12-22）。タイトルとサムネイルはユーザーに選んでもらう。目次の時刻はキー2で作った音声（2026-12-22 align、15分15秒）に合わせた。BGM はなし（シリーズの series.json が null）なので、クレジットに曲は書かない。山かっこは使わない -->

## タイトル案

1. `APIとは？ お店のサイトに地図が出せるのはなぜ？ レストランの注文票で分かるAPIのしくみ`
2. `APIって結局なに？ リクエスト・ステータスコード・JSONを「注文票」で図解【エンジニア基礎】`
3. `APIを説明できる？ GETとPOSTの違い、401と403、APIキーの置き場まで【エンジニア基礎】`

## サムネイル案

- A（thumb_draft/a.html）: 特大の「APIとは？」と、冒頭の問い「お店のサイトに地図が出せるのはなぜ？」。右にお店のサイトと地図、地図の会社から地図が届く矢印。タイトル1と合う
- B（thumb_draft/b.html）: 「APIって結局なに？」と「レストランの注文票で分かる」。本物のリクエスト（GET /users/octocat）を書いた注文票が厨房のドアへ向かう。タイトル2と合う
- C（thumb_draft/c.html）: 「APIを説明できる？ なんとなく使っている人へ」。GET・POST・200・404・JSON の札が散らばる。タイトル3と合う
- どの案も左上に緑の札「Webのしくみ」（基礎シリーズのジャンル名）

## 概要欄

```
小さなお店のホームページにも、ちゃんと動く地図が載っています。お店の人が地図を作ったのでしょうか？
答えは「地図の会社に頼んで、返ってきた地図を表示している」です。その頼み方の約束ごとが API です。

この動画では、レストランの注文にたとえて API のしくみを解説します。メニューが仕様書、注文票がリクエスト、運ばれてくる料理がレスポンス。たとえで入ったあとは、GitHub の公式ドキュメントに沿った本物のリクエストと返事を1行ずつ読みます。

GET と POST の本当の違い、送り直して大丈夫かを決める「冪等」、ステータスコードの読み方、JSON、なぜデータベースを直接読ませないのか、仕事で API に出会う場面（画面とサーバーの間、決済や地図、仕様書と版）、よくあるつまずき（401と403、回数の制限、APIキーの置き場）まで、質問と答えの形で進めます。

▼ 目次
0:00 お店のサイトに、なぜ地図が出せる？
0:44 プログラム同士の注文の約束
2:38 注文票はHTTPで書く
4:28 GETは見るだけ、POSTは変える
6:29 返事は番号とJSON
8:31 厨房に入れないわけ
10:07 呼ぶ側にも作る側にもなる
12:11 401・回数・鍵の置き場
14:40 地図は頼んで借りていた

▼ 参考
・MDN Web Docs「API」
  https://developer.mozilla.org/en-US/docs/Glossary/API
・MDN Web Docs「HTTP request methods」
  https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Methods
・MDN Web Docs「HTTP response status codes」
  https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status
・MDN Web Docs「401 Unauthorized」「403 Forbidden」
  https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/401
  https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/403
・RFC 8259「The JavaScript Object Notation (JSON) Data Interchange Format」
  https://datatracker.ietf.org/doc/html/rfc8259
・GitHub Docs「Getting started with the REST API」
  https://docs.github.com/en/rest/using-the-rest-api/getting-started-with-the-rest-api
・GitHub Docs「REST API endpoints for users」
  https://docs.github.com/en/rest/users/users
・GitHub Docs「Rate limits for the REST API」
  https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api
・GitHub Docs「About push protection」
  https://docs.github.com/en/code-security/concepts/secret-security/about-push-protection
・GitHub Docs「Removing sensitive data from a repository」
  https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository
・Stripe Docs「API keys」
  https://docs.stripe.com/keys
・Stripe Docs「How API versioning works」
  https://docs.stripe.com/api-versions
・Stripe API Reference「Idempotent requests」
  https://docs.stripe.com/api/idempotent_requests
・Google Maps Platform「security guidance」
  https://developers.google.com/maps/api-key-best-practices
・OpenAPI Specification v3.1.1
  https://spec.openapis.org/oas/v3.1.1
・Roy T. Fielding「Architectural Styles and the Design of Network-based Software Architectures」第5章（2000年）
  https://ics.uci.edu/~fielding/pubs/dissertation/rest_arch_style.htm

お店「洋食 まるい」は説明のための架空のお店です。

#API #プログラミング初心者 #エンジニア
```
