# 動画b010「URLを打ってから画面が出るまで、裏で何が起きている？」骨子

<!-- 状態: 台本の初稿（台本PRで確認中）。voices.json・render.py・scene.html はマージ後に置く -->
<!-- BGM: なし（シリーズの設定） -->

- シリーズ: 基礎（ジャンル「Webのしくみ」）。2027-01-02 にKotaさんが決めた順番（Webのしくみを3本 → Gitの中身 → AIエージェントを作るシリーズ）の1本目
- 形式: 解説役と聞き役の会話。キャラクターの絵・字幕なしで、映像を全画面で見せる
- 長さ: 内容で決める。初稿は9章・109セリフ・約3,800字（1つ6〜7秒として約11〜13分の見込み）
- 答える問い（つかみ）: 「アドレスバーにURLを打ってEnterを押すと一瞬でページが出る。その一瞬に、何が起きている？」
- 見る人: エンジニア初心者〜5、6年目。毎日ブラウザを使っているが、DNS・TCP・TLS・HTTP・描画のつながりを説明できない人
- 軸のたとえ: 電話でミールキットを頼む（電話帳で番号を調べる＝DNS、もしもし・はい＝TCP、本物の店か確かめて合言葉を決める＝TLS、注文＝HTTP、届いた材料とレシピを台所で作る＝ブラウザの描画）
  - たとえが外れる所（5章）: ミールキットは1箱で全部届くが、ブラウザはHTMLを読みながら、CSS・画像・JavaScriptを別々に注文する
  - たとえが外れる所（2章）: 電話帳は1冊だが、DNSは1冊の電話帳ではなく、係を順にたどる
- ほかの回との分け方（重ならないようにする）:
  - APIの回で、HTTPのリクエストとレスポンス、GETとPOST、ステータスコードを扱った。この回はHTTPを「頼む」の1段として短く使い、ステータスコードには触れない（次の回がHTTPステータスコード）。APIの回はあらすじ1文で指す（4章）
  - ロードバランサーの回（システムデザイン）では、DNSで名前をロードバランサーに向ける話をした。この回はDNSの引き方そのもの（階層とキャッシュ）を扱う
  - ログインの仕組み（Cookie・セッション）は、Webのしくみの3本目で扱うので、この回では触れない

## 出典と事実の扱い

- A. MDN「Populating the page: how browsers work」（2026-11-16 更新）: https://developer.mozilla.org/en-US/docs/Web/Performance/Guides/How_browsers_work
- B. IANA「Root Servers」: https://www.iana.org/domains/root/servers
- C. P. Mockapetris「RFC 1034: Domain Names - Concepts and Facilities」（1987年11月）: https://www.rfc-editor.org/rfc/rfc1034.html
- D. W. Eddy 編「RFC 9293: Transmission Control Protocol (TCP)」（2022年8月）: https://www.rfc-editor.org/rfc/rfc9293.html
- E. E. Rescorla「RFC 8446: The Transport Layer Security (TLS) Protocol Version 1.3」（2018年8月）: https://www.rfc-editor.org/rfc/rfc8446.html
- F. R. Fielding ほか「RFC 9112: HTTP/1.1」（2022年6月）: https://www.rfc-editor.org/rfc/rfc9112.html
- G. Chrome for Developers「Network features reference」（Timing breakdown phases explained）: https://developer.chrome.com/docs/devtools/network/reference
- H. Everything curl「Available --write-out variables」: https://everything.curl.dev/usingcurl/verbose/all-variables.html
- I. CA/Browser Forum「Ballot SC081v3: Introduce Schedule of Reducing Validity and Data Reuse Periods」（2025-04-11）: https://cabforum.org/2025/04/11/ballot-sc081v3-introduce-schedule-of-reducing-validity-and-data-reuse-periods/

セリフでは出典の名前を言わない（`videos/basics/CLAUDE.md`「出典はセリフで言わない」）。出典は画面の小さな注記・この骨子・概要欄に置く。

### 仮定の数字・例（台本では「仮に」「例として作った」と言う）

- 1往復を50ミリ秒とする（3章）→ TCPとTLS 1.3で2往復なら100ミリ秒
- 例のURL「https://www.example.com」（説明用に予約された名前）、例の住所「203.0.113.10」（説明用に予約された範囲の住所）、例のTTL「3600秒」、例のHTML、curlの出力の数字は、どれも例として作ったもの（画面に「例」と出す）

### 各章で使う事実

- 2章（DNS）:
  - 一度引いた住所はキャッシュされることが多く、2回目からは名前のサーバーに聞かずに済む。ページが参照するホスト名ごとに引く … A
  - TTL は、その答えをキャッシュに置いてよい時間の上限 … C
  - 名前のサーバーは、その名前に近い係（ゾーン）の名前のサーバーを案内する（referral）。何も知らなければ、ルートから始める … C
  - 端末の側は、再帰の問い合わせを引き受けるサーバーに任せられる（stub resolver）… C
  - ルートは a〜m の13の名前で、12の組織が動かす（Verisign が a と j）。m は WIDE Project。世界の多くの国にある数百台のサーバーの網 … B
- 3章（TCP・TLS）:
  - TCP の3回の合図（three-way handshake）: SYN → SYN,ACK → ACK … D
  - TLS 1.3 のハンドシェイクは、頼む前に1往復。TLS 1.2 は2往復。新しいTCP接続と完全なTLSハンドシェイクで、1.3なら2往復、1.2なら3往復 … A
  - TLS が守るもの: サーバーは必ず認証される、中身は両端にしか見えない、途中で書き換えられたら気づける … E
  - ハンドシェイクで、版・暗号の方式を決め、相手を確かめ、共通の鍵を作る … E
- 4章（HTTP）:
  - 最初のリクエストは、多くの場合HTMLを求める GET … A
  - HTTP/1.1 では、クライアントはすべてのリクエストに Host ヘッダーを付けなければならない。例「GET /pub/WWW/TheProject.html HTTP/1.1」「Host: www.example.org」… F
  - 最初に届くかたまりは、多くの場合14KB。描き始めに要る物を最初の14KBに入れるのが大事 … A
  - TCP のスロースタートでは、送る量は往復ごとにおよそ倍に増える（詰まるか、しきい値に達するまで）… A
- 5章（描画）:
  - 届いたデータを DOM と CSSOM に変える。どちらも木 … A
  - DOM と CSSOM を合わせて、見える要素だけのレンダーツリーを作る … A
  - 大きさと位置を初めて決めるのがレイアウト、再計算がリフロー。そのあとペイント、重なりがあれば合成 … A
  - プリロードスキャナは、CSS・JavaScript・フォントなど優先度の高い物を、本番の読み込みより先に頼む … A
  - async や defer のない script 要素は、描画を止め、HTMLの読み込みを止める … A
- 6章（実務）:
  - 開発者ツールのネットワークの時間の内訳: Queueing、Stalled、DNS lookup、Initial connection、Proxy negotiation、Request sent、ServiceWorker Preparation、Waiting for server response（TTFB）、Content download … G
  - curl の -w で出せる時間: time_namelookup（名前を引き終えるまで）、time_connect（TCPがつながるまで）、time_appconnect（TLSなどのハンドシェイクが終わるまで）、time_starttransfer（最初の1バイトまで）、time_total … H
- 7章（つまずき）:
  - TTL の間は、キャッシュの古い答えが返りうる … C
  - 証明書の最長の有効期間を、398日から段階的に47日へ短くする。2026年3月に始まり、2029年3月に終わる … I

### 一般論として説明するもの（出典の言葉そのままではない説明・たとえ）

- 1章のミールキットのたとえと、対応表
- 2章の「名前を後ろから区切って、係を順にたどる」（C の階層とreferralの説明を言い直したもの）
- 3章の「3回目の了解で、サーバーも自分の返事が届いたと分かる」（D の手順から言えること）
- 4章の「1台のサーバーがいくつものサイトを受け持つので、Host が要る」（Host ヘッダーが要る理由の一般的な説明）
- 6章の「どの帯が長いかで、調べる場所の当たりを付ける」（G の内訳の使い方の一般的な説明）
- 7章の「引っ越しの前にTTLを短くしておく」（C の TTL の意味から言える運用の定番）
- 7章の「証明書は自動で更新する仕組みが前提になってきている」（I の期間の短縮から言えること）
- 7章の「defer・async を付けると実行の順番やタイミングが変わるので確かめる」（一般的な注意）

### 言わないこと

- HTTP/2・HTTP/3（QUIC）の違い、0-RTT、キープアライブ、コネクションの使い回し
- DNS の細かい種類（Aレコード・CNAME・DNSSEC・DNS over HTTPS）
- 証明書の中身（認証局の鎖・OCSPなど）
- ステータスコード（次の回）・Cookie（3本目）
- ブラウザのキャッシュ（HTTPキャッシュ）、CDN
- 数字の細かい規則（期間の途中の段階の日付）は、I の「2026年3月に始まり、2029年3月に47日」だけ言う

## 画面の約束

- 道しるべ（画面右上）: 4つの段 → 住所を引く → つなぐ → 頼む → 組み立てる → 測る → つまずき。つかみ・まとめは道しるべなし
- 色の意味（動画の中で変えない）: オレンジ = 依頼（ブラウザから出る矢印・粒）、青 = 返事（サーバーから戻る矢印・粒）、緑 = 直したやり方、赤 = エラー・期限切れ
- 部品は形の辞書（`videos/CLAUDE.md`「部品の見た目」）。利用者の端末 = ノートPC、サーバー = ラック、DNS = 電話帳（閉じた本）
- ブラウザや開発者ツールの画面は、実物の写真・スクリーンショットを使わず、抽象化した窓と、自分で描き直した帯で見せる
- 3Dの見せ場（明るい床の上の立体）
  - 3章: ノートPCとサーバーの間を粒が行き来する。1往復目がTCP、2往復目がTLS。往復の数のカウンター

## 構成（初稿）

型（`videos/basics/CLAUDE.md`「1本の流れ」）の順。2「仕組みを図で」を、引く・つなぐ・頼む・組み立てるの4章に分けた。

- 0 つかみ: 一瞬でページが出る。その間に何往復？ 届くのは完成品ではない
- 1 電話で頼み、台所で組み立てる: 4段（探す・つなぐ・頼む・組み立てる）。ミールキットのたとえと対応表
- 2 名前から住所を引く: DNS。係を順にたどる（referral）。ルートの13の名前。キャッシュとTTL。任せるサーバー
- 3 つないで、本物か確かめる（★見せ場）: TCPの3回の合図、TLS（証明書・鍵）。1.3は1往復、1.2は2往復。仮に往復50ミリ秒で100ミリ秒
- 4 頼んで、少しずつ届く: GETとHost。最初は14KB、往復ごとにおよそ倍
- 5 届いた文字から画面を組み立てる: DOM、別々の注文（たとえが外れる所）、プリロードスキャナ、CSSOM・レンダーツリー・レイアウト・ペイント・合成、scriptで止まる
- 6 開発者ツールとcurlで測る: 新人が触る開発者ツールの内訳と、障害の調査で使うcurlの区切り
- 7 反映されない・急に見られない・真っ白: TTL、証明書の期限（47日へ）、defer・async
- 8 引いて、つないで、組み立てる: 全体の帯と要点3行
