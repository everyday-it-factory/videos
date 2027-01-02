# 動画b011 投稿用テキスト

<!-- 状態: タイトル未決定（案を3つ出した）。サムネイルはユーザーが別のサービスで作る。目次の時刻は 2027-01-02 の align（9分6秒）に合わせた。BGM はなし。山かっこは使わない -->

## タイトル案

1. `HTTPステータスコードは先頭の1桁で読む 401と403、502と504の違いを「宅配便の配達票」で図解【エンジニア基礎】`
2. `404や500は何を伝えている？ HTTPステータスコードの5つの組と、直すのは自分か相手か【エンジニア基礎】`
3. `401と403の違い、説明できる？ 301と308、502と504まで、よく出会うステータスコードを順番に【エンジニア基礎】`

## 概要欄

```
ページを開くと出てくる「404」。ほかにも200、301、500、503と番号はたくさんありますが、全部を覚える必要はありません。先頭の1桁を見るだけで、何が起きたか、そして「直すのは自分か、相手か」の見当が付くようにできています。

この動画では、HTTPステータスコードを「宅配便の配達票」にたとえて解説します。2で始まる番号は「届きました」、3は「転居先へ」、4は「送り主の書き方の問題」、5は「配達する側の問題」です。

200・201・204の違い、301・308と302・307（ずっとか、しばらくか、頼み方を変えてよいか）、304、400と422、401の返事に付く本人確認の行、403の代わりに404を返して隠すやり方、405、429、冗談から生まれた418を順に見ていきます。5で始まる番号は「その札を書いたのは中継のサーバーか、奥のアプリか」で見分けます（500・502・503・504）。後半は、開発者ツールやcurl、障害の見張りでの番号の読み方と、よくあるつまずき（失敗なのに200を返す、ずっと引っ越すのに302、入力ミスに500）です。

ドキュメントは 2027年1月に確認した内容です。

▼ 目次
0:00 404は何の番号？
0:38 荷物の配達票にたとえると
1:33 届いた・別の所へ
3:11 頼んだ側の問題
5:09 サーバー側の問題と、札を書いた人
6:30 画面とログで番号を読む
7:33 成功なのに失敗・転居の札の選び間違い・何でも500
8:41 先頭の1桁で、直す側が分かる

▼ 参考（ドキュメントは 2027年1月に確認）
・MDN「HTTP response status codes」と、番号ごとのページ
  https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status
・IANA「Hypertext Transfer Protocol (HTTP) Status Code Registry」
  https://www.iana.org/assignments/http-status-codes
・RFC 9110「HTTP Semantics」（2022年）
  https://www.rfc-editor.org/rfc/rfc9110.html
・RFC 6585「Additional HTTP Status Codes」（2012年）
  https://datatracker.ietf.org/doc/html/rfc6585
・Google 検索セントラル「How HTTP status codes, and network and DNS errors affect Google Search」
  https://developers.google.com/search/docs/crawling-indexing/http-network-errors
・Chrome for Developers「Network features reference」
  https://developer.chrome.com/docs/devtools/network/reference

▼ 関連する動画
・APIの回（レストランの注文票のたとえで、リクエストと返事を読む。投稿したタイトルに合わせて書き換える）
・URLを打ってから画面が出るまで、裏で何が起きている？ DNS・TCP・TLS・HTTP・描画を「電話でミールキット」で図解【エンジニア基礎】

ページの画面、URL（example.com）、JSONの中身、curlの出力、開発者ツールの行、見張りのグラフは、説明のために作った例です。

#Web #HTTP #ステータスコード #エンジニア
```
