# 動画b010 投稿用テキスト

<!-- 状態: タイトル決定済み（2027-01-02、案1）。サムネイルはユーザーが別のサービスで作る。目次の時刻は 2027-01-02 の align（10分17秒）に合わせた。BGM はなし。山かっこは使わない -->

## タイトル（Kotaさんが案1に決定、2027-01-02）

```
URLを打ってから画面が出るまで、裏で何が起きている？ DNS・TCP・TLS・HTTP・描画を「電話でミールキット」で図解【エンジニア基礎】
```

（ほかの案：「ブラウザは一瞬で何往復している？ URLから画面が出るまでの4つの段と、開発者ツール・curlでの測り方【エンジニア基礎】」「「URLを入力してから表示されるまで」を説明できる？ 名前解決・3回の合図・証明書・DOMまで順番に【エンジニア基礎】」）

## 概要欄

```
アドレスバーにURLを打ってEnterを押すと、一瞬でページが出ます。その一瞬に、ブラウザとサーバーは何回もやりとりしています。「ください」と頼む前に、相手の住所を調べて、道をつないで、本物か確かめているからです。しかも届くのは完成した画面ではなく、ブラウザが自分で組み立てています。

この動画では、その流れを「電話でミールキットを頼む」にたとえて解説します。電話帳で番号を調べる＝DNS、「もしもし」「はい」＝TCP、本物の店か確かめて合言葉を決める＝TLS、注文＝HTTP、届いた材料とレシピを台所で作る＝ブラウザの組み立て、です。

DNSが係を順にたどって住所を引く仕組みとTTL、TCPの3回の合図がなぜ3回なのか、TLS 1.3とTLS 1.2の往復の数、返事が少しずつ増えながら届く話、HTMLからDOMを作って画面に描くまでを順に見ていきます。後半は、開発者ツールのネットワークの画面とcurlで段ごとの時間を測る方法と、よくあるつまずき（引っ越したのに古いサーバーを見ている人がいる、証明書の期限切れで急に見られない、開くとしばらく真っ白）です。

ドキュメントは 2027年1月に確認した内容です。

▼ 目次
0:00 URLを打ったら、何が起きている？
0:36 電話で頼み、台所で組み立てる
1:37 名前から住所を引く
3:13 つないで、本物か確かめる
4:51 頼んで、少しずつ届く
5:49 届いた文字から画面を組み立てる
7:25 開発者ツールとcurlで測る
8:25 反映されない・急に見られない・真っ白
9:49 引いて、つないで、組み立てる

▼ 参考（ドキュメントは 2027年1月に確認）
・MDN「Populating the page: how browsers work」
  https://developer.mozilla.org/en-US/docs/Web/Performance/Guides/How_browsers_work
・IANA「Root Servers」
  https://www.iana.org/domains/root/servers
・RFC 1034「Domain Names - Concepts and Facilities」（1987年）
  https://www.rfc-editor.org/rfc/rfc1034.html
・RFC 9293「Transmission Control Protocol (TCP)」（2022年）
  https://www.rfc-editor.org/rfc/rfc9293.html
・RFC 8446「The Transport Layer Security (TLS) Protocol Version 1.3」（2018年）
  https://www.rfc-editor.org/rfc/rfc8446.html
・RFC 9112「HTTP/1.1」（2022年）
  https://www.rfc-editor.org/rfc/rfc9112.html
・Chrome for Developers「Network features reference」
  https://developer.chrome.com/docs/devtools/network/reference
・Everything curl「Available --write-out variables」
  https://everything.curl.dev/usingcurl/verbose/all-variables.html
・CA/Browser Forum「Ballot SC081v3: Introduce Schedule of Reducing Validity and Data Reuse Periods」（2025年4月）
  https://cabforum.org/2025/04/11/ballot-sc081v3-introduce-schedule-of-reducing-validity-and-data-reuse-periods/

▼ 関連する動画
・URLは1つなのに、なぜ何十台にも分かれる？ ロードバランサーの配り方・偏り・壊れた台の外し方【システムデザイン面接】

URLの www.example.com、住所の 203.0.113.10（説明用に取っておかれた名前と住所）、TTLの3600秒、HTMLの例、curlの出力の数字、開発者ツールの帯の長さは、説明のために作った例です。往復の時間（50ミリ秒）も仮の値です。

#Web #ネットワーク #DNS #エンジニア
```
