# 動画023 投稿用テキスト

<!-- 状態: 下書き。目次の時刻は、D組の声の音声（2026-12-26 align、21:58）に合わせた。サムネイルはKotaさんが別のサービスで作る（2026-12-23）。BGMはなし。YouTube のタイトルと概要欄には山かっこが使えないので、矢印は「→」で書く -->

## タイトル案（Kotaさんが選ぶ）

```
URLは1つなのに、なぜ何十台にも分かれる？ ロードバランサーの配り方・偏り・壊れた台の外し方【システムデザイン面接】
```

ほかの案:

```
ロードバランサーは「どこで・どの台に・どう外す」で答える 出前アプリで設計する【システムデザイン面接】
```

```
空いている台を狙ったのに、逆に混む？ ロードバランサーの「2台選び」とヘルスチェックを図解【システムデザイン面接】
```

## 概要欄

```
大きなサービスは何十台ものサーバーで動いているのに、アプリが知っている行き先は名前1つだけ。押した注文は、どの1台に届くのでしょうか？ しかも、そのうち1台が壊れても、使っている側はまず気づきません。なぜでしょうか？
この動画では、システムデザイン面接で設計を答える順番（要件と見積もり → 構成図 → 壊してみる → 直して、何を諦めたか言う）で、出前アプリのAPIの入り口にロードバランサーを組み立てます。
1台に全部が押し寄せる、遅い1台に列が伸びる、壊れた1台に送り続ける、と3回壊して、そのたびに案を比べて直します。
DNSのラウンドロビン・4層と7層のロードバランサーの違い、ラウンドロビン・最少接続・2つの選択の力（P2C）、配る係が何台もあるときの群れ、スロースタート、ブラックホール、能動と受け身のヘルスチェック、深いチェックの落とし穴とフェイルオープン、ほかの台でやり直してよいリクエスト、ドレイン、ロードバランサー自体が壊れたとき（VRRP・ECMP）、スティッキーセッションまで、質問と答えの形で解説します。

▼ 目次
0:00 URLは1つなのに、なぜ何十台にも分かれる？
0:44 夕飯どきに1秒1万件
2:04 サーバー1台に名前を向ける
2:59 1台に8倍が押し寄せる
3:37 入り口で1件ずつ配る
7:44 遅い1台に列が伸びる
9:14 2台選んで空いている方へ
13:27 壊れた1台に送り続ける
14:35 見張って外し、やり直す
19:31 出前アプリの入り口を答える
21:18 名前は1つ、配るのは入り口

▼ 参考
・T. Brisco「RFC 1794: DNS Support for Load Balancing」（1995年）
  https://www.rfc-editor.org/rfc/rfc1794
・AWS「How Elastic Load Balancing works」
  https://docs.aws.amazon.com/elasticloadbalancing/latest/userguide/how-elastic-load-balancing-works.html
・AWS「What is a Network Load Balancer?」
  https://docs.aws.amazon.com/elasticloadbalancing/latest/network/introduction.html
・AWS「Health checks for Application Load Balancer target groups」
  https://docs.aws.amazon.com/elasticloadbalancing/latest/application/target-group-health-checks.html
・AWS「Edit target group attributes for your Application Load Balancer」
  https://docs.aws.amazon.com/elasticloadbalancing/latest/application/edit-target-group-attributes.html
・nginx「Module ngx_http_upstream_module」
  https://nginx.org/en/docs/http/ngx_http_upstream_module.html
・nginx「Module ngx_http_proxy_module」（proxy_next_upstream）
  https://nginx.org/en/docs/http/ngx_http_proxy_module.html#proxy_next_upstream
・Envoy「Supported load balancers」
  https://www.envoyproxy.io/docs/envoy/latest/intro/arch_overview/upstream/load_balancing/load_balancers
・Michael Mitzenmacher「The Power of Two Choices in Randomized Load Balancing」（IEEE TPDS、2001年）
  https://www.eecs.harvard.edu/~michaelm/abstracts/tpds2001.html
・Michael Mitzenmacher「How Useful Is Old Information?」（IEEE TPDS、2000年）
  https://www.eecs.harvard.edu/~michaelm/abstracts/tpds2000.html
・Owen Garrett「NGINX and the "Power of Two Choices" Load-Balancing Algorithm」（F5 のブログ、2018年）
  https://www.f5.com/company/blog/nginx/nginx-power-of-two-choices-load-balancing-algorithm
・David Yanacek「Implementing health checks」（Amazon Builders' Library、2019年）
  https://builder.aws.com/content/3Ev53O39izHCtWLzp4XU6t8PC1O/implementing-health-checks
・Daniel E. Eisenbud ほか「Maglev: A Fast and Reliable Software Network Load Balancer」（NSDI 2016）
  https://research.google/pubs/pub44824/
・「RFC 9568: Virtual Router Redundancy Protocol (VRRP) Version 3 for IPv4 and IPv6」（2024年）
  https://www.rfc-editor.org/rfc/rfc9568.html
※ 1日4,320万件、夕飯どきの山が平均の20倍（1秒1万件）、1台が1秒1,250件まで、遅くなった台が半分の速さ、などの数は説明のための仮定です。
※ 8倍、1分で22,500件、約2割、約6万件は、この仮定と出典の数字から計算したものです。

▼ 関連する回
・値下げしたのに古い値段が出続けるのはなぜ？ キャッシュの置き方・消し方・殺到の防ぎ方
・決済ボタンを2回押しても、なぜ2回引かれない？ 冪等性と冪等キーの設計
・レートリミットとは？ トークンバケット・スライディングウィンドウ・Redis・待合室
```
