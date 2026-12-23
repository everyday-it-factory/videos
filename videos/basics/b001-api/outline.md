# 動画b001「APIとは？ お店のサイトに地図が出せるのはなぜ？」骨子

<!-- 状態: 動画は完成（2026-12-23 0:45 JST、15分17秒）。サムネイルはユーザーが別のサービスで作る。依頼（2026-12-22 ユーザー「一個試しで基礎シリーズを作って欲しいので、APIの回をキー2でつくってもらえる？前の動画があるけど忘れて、1から構成し直してください」）。基礎シリーズの試しの1本なので、台本の確認待ちで止めずに音声（キー2）→画面→書き出しまで進めた -->

- 形式: 解説役（先輩エンジニアの男性の声）と聞き役（後輩エンジニアの女性の声）の会話。キャラクターの絵・字幕なしで、映像を全画面で見せる
- シリーズ: 基礎（`videos/basics/`）。ジャンル（再生リスト）は「Webのしくみ」
- 元ネタ: Claude Doc「基礎シリーズ 題材リスト」の W1「APIとは？（作り直し）」。前に作ったAPIの回（旧リポジトリで書き出した「APIって何」）は、ユーザーの指示どおり参考にせず、一から組み立てた（台本のフォルダもどちらのリポジトリにも残っていない）
- 見る人: エンジニア初心者〜5、6年目。「APIという言葉は毎日聞くが、説明しろと言われると困る」人
- 答える問い: 「小さなお店のサイトに、動く地図が載っているのはなぜ？」→ 地図の会社のAPIに頼んで、返ってきた地図を出しているから
- 軸のたとえ: レストランの注文。お客さん＝使う側のプログラム、メニュー＝APIの仕様書、注文票＝リクエスト、料理＝レスポンス、厨房＝サーバーの中のプログラムとデータ。会員証＝APIキー（小さなたとえ）
- たとえが外れる所（第4章で言う）: お店の人は注文の書き間違いを察して聞き返してくれるが、APIは察さない。1文字違えば別のものを頼んだことになり、404 が返る
- 長さ: 決めていない（ユーザー「動画の長さの縛りはいらない」）。セリフ159個・約5,750字。キー2で作った音声は15分15秒（2026-12-22）

## 章立て（型との対応）

| 章 | 見出し（道しるべ） | 型の働き |
|---|---|---|
| 0 | つかみ | 身近な疑問から入る |
| 1 | プログラム同士の注文の約束（注文の約束） | ひとことで言うと＋軸のたとえ |
| 2 | 注文票はHTTPで書く（注文票） | 仕組み① リクエストの中身 |
| 3 | GETは見るだけ、POSTは変える（GETとPOST） | 仕組み② メソッドと冪等 |
| 4 | 返事は番号とJSON（返事） | 仕組み③ レスポンス。3Dの見せ場 |
| 5 | 厨房に入れないわけ（窓口） | なぜ要るか・限界（型の「仕組み」の続き） |
| 6 | 呼ぶ側にも作る側にもなる（実務） | 実務でどこに出てくるか |
| 7 | 401・回数・鍵の置き場（つまずき） | よくあるつまずき |
| 8 | 地図は頼んで借りていた（答え） | まとめ |

### 型から変えたところ

- 「仕組みを図で」を4章（2〜5）に分けた。APIは「リクエスト」「メソッド」「レスポンス」「なぜ窓口が要るか」の4つが揃わないと仕事で使える理解にならず、1章に詰めると1章が7分を超えるため
- 「なぜ要るか」（5章）を仕組みのあとに置いた。仕組みを見る前に「直接データベースを読めばいいのでは？」と聞かれても、窓口が何をしているか分からず答えが入らないため

## 出典と事実の扱い

- A. MDN Web Docs「API」（用語集）: https://developer.mozilla.org/en-US/docs/Glossary/API
- B. MDN Web Docs「HTTP request methods」: https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Methods
- C. MDN Web Docs「HTTP response status codes」: https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status
- D. MDN Web Docs「401 Unauthorized」「403 Forbidden」（どちらも RFC 9110 HTTP Semantics を仕様として挙げる）: https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/401 、 https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/403
- E. RFC 8259「The JavaScript Object Notation (JSON) Data Interchange Format」（2017年12月）: https://datatracker.ietf.org/doc/html/rfc8259
- F. GitHub Docs「Getting started with the REST API」: https://docs.github.com/en/rest/using-the-rest-api/getting-started-with-the-rest-api
- G. GitHub Docs「REST API endpoints for users」（Get a user）: https://docs.github.com/en/rest/users/users
- H. GitHub Docs「Rate limits for the REST API」: https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api
- I. GitHub Docs「About push protection」: https://docs.github.com/en/code-security/concepts/secret-security/about-push-protection
- J. GitHub Docs「Removing sensitive data from a repository」: https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository
- K. Stripe Docs「API keys」: https://docs.stripe.com/keys
- L. Stripe Docs「How API versioning works」: https://docs.stripe.com/api-versions
- M. Stripe API Reference「Idempotent requests」: https://docs.stripe.com/api/idempotent_requests
- N. Google Maps Platform「Google Maps Platform security guidance」: https://developers.google.com/maps/api-key-best-practices
- O. OpenAPI Specification v3.1.1: https://spec.openapis.org/oas/v3.1.1
- P. Roy T. Fielding「Architectural Styles and the Design of Network-based Software Architectures」第5章 REST（カリフォルニア大学アーバイン校 博士論文、2000年）: https://ics.uci.edu/~fielding/pubs/dissertation/rest_arch_style.htm

注: RFC 9110 そのものは、作業環境から rfc-editor.org に届かず、本文の該当の節を読めなかった。ステータスコードとメソッドの説明は、RFC 9110 を仕様として挙げる MDN（B・C・D）の範囲で書いた

### 第0章（つかみ）

- 一般論として説明するもの: お店のサイトの地図は、地図のサービスのAPIに頼んで表示する。お店の名前「洋食 まるい」は架空
- A: 「Geolocation API で位置を取り、Google Maps APIs と組み合わせて、地図の上に利用者の位置や周りの観光地を出せる」という例が載っている（地図をAPIで借りて出す例）
- N: Google Maps Platform は、Webサイト用などのAPIキーの使い方を案内している（地図をAPIで提供している例）

### 第1章（ひとことで言うと）

- A: API は Application Programming Interface。ソフトウェアの中にある機能と決まりの集まりで、人向けの画面（ユーザーインターフェース）ではなく、ソフトウェアから使うためのもの。提供するアプリと、それを使うほかのソフトウェアなどとの間の、簡単な契約（インターフェース）と見ることができる
- A: Web開発でのAPIは、ブラウザの機能や、ほかのWebサイト・サービスとやり取りするための、メソッド・プロパティ・イベント・URLなどの集まり。例として getUserMedia API（カメラやマイクの映像・音声を受け取る）、Geolocation API（位置を調べる）が挙がっている
- 一般論として説明するもの: レストランのたとえ、人の窓口（画面）とプログラムの窓口（API）の対比

### 第2章（注文票＝リクエスト）

- F: リクエストには HTTP メソッドとパス（URL）が要り、エンドポイントによってヘッダー、認証のトークン、メディアタイプ、パラメーター（パス・クエリ・ボディ）が要る
- F: 例として `Accept: application/vnd.github+json` と `X-GitHub-Api-Version: 2022-11-28` のヘッダーを付ける。`X-GitHub-Api-Version` は使う REST API の版を指定するヘッダー
- G: `GET /users/{username}`（Get a user）は、公開されている情報だけなら認証なしで使える。ドキュメントの例のユーザーは octocat
- 画面の例は、G のエンドポイントに F のヘッダーを付けた形（「ドキュメントの書き方に沿った例」と言う）
- K: Stripe の API へのすべてのリクエストにキーが要る。秘密の鍵は `Authorization` ヘッダーの値として送る
- 一般論として説明するもの: HTTP はブラウザがWebページを取ってくるのと同じ決まり、版を決めて頼むと決まりが変わってもその版で答えてもらえる（L の「リクエストごとに版が決まり、その版で送れるパラメーターと返るオブジェクトが決まる」と同じ考え方）

### 第3章（メソッドと冪等）

- B: GET は指定したものの表現を求め、データを取り出すだけに使い、リクエストの中身（ボディ）を持たない。POST は指定したものに中身を送り、多くの場合サーバー側の状態の変化や副作用を起こす。PUT は中身でまるごと置き換え、PATCH は一部を直し、DELETE は消す
- B: 安全（safe）と冪等（idempotent）の表: GET は安全で冪等。POST は安全でも冪等でもない。PUT・DELETE は冪等（安全ではない）。PATCH は冪等ではない
- M: Stripe は冪等キーで、同じ操作を2回してしまう心配なく送り直せるようにしている。通信の失敗のあと、同じキーで送り直すと、2つ目のオブジェクトを作らない。API v1 では、同じキーの2回目以降には1回目の結果（ステータスコードと中身）をそのまま返す。キーの例 `KG5LxwFBepaKHyUD` はドキュメントの例。GET と DELETE はもともと冪等なので、キーを付けても意味がない
- 一般論として説明するもの: 「GETとPOSTの違いはURLに出るかどうか」という覚え方は、GET がボディを持たない決まりの結果として、条件をURLに付けることになるため（B の GET の説明から導いたもの）

### 第4章（レスポンス）

- C: ステータスコードは5つの種類に分かれる: 1xx 情報、2xx 成功、3xx リダイレクト、4xx クライアントのエラー、5xx サーバーのエラー。200 は成功、201 は成功して新しいものが作られた、400 は頼んだ側の誤りと見なしたもの、404 は求めたものが見つからない、429 は一定時間に頼みすぎ（レート制限）、500 はサーバーが扱い方の分からない状況になった、503 はサーバーが受け付けられる状態にない
- F: レスポンスには、ステータスコード、ヘッダー（レート制限の残りなど）、ボディ（たいていJSON）がある。値のない項目は省かず `null` で入る
- G: ドキュメントの例の返事: `"login": "octocat"`、`"id": 1`、`"name": "monalisa octocat"`、`"public_repos": 2`、`"followers": 20`（例の値で、実際のアカウントの今の値ではない）
- E: JSON は軽い、文字ベースの、言語に依存しないデータ交換の形。4つの基本の型（文字列・数・真偽・null）と2つのまとまりの型（オブジェクト・配列）を表せる。閉じた仕組みの外でやり取りする JSON は UTF-8 で書く
- 一般論として説明するもの: 503 は少し待って頼み直す場面（C の「受け付けられる状態にない」から）、レストランの言い換え（404＝その料理はない、500＝厨房で何か起きた）

### 第5章（なぜ窓口が要るか）

- P: REST は Fielding が2000年の博士論文で名付けた、ネットワーク越しのハイパーメディアの仕組みのための設計の考え方。部品の間の「そろった窓口（uniform interface）」を重んじ、やり取りする対象（リソース）を識別子で指す。作りを、それが提供するサービスから切り離すことで、別々に進化できるようにする
- 一般論として説明するもの: データベースには外に見せない項目もあり、窓口で返す項目を選べる。窓口で会員証や回数を確かめられる。窓口を作る・仕様書を書く・約束を守り続ける手間がかかる

### 第6章（実務）

- K: 公開用の鍵（`pk_`）は画面の側のコードに置いてよく、できる操作が限られている。秘密の鍵（`sk_` または `rk_`）はサーバーの側で使い、秘密にしなければならない。秘密の鍵をコードに直接書いたり、ブラウザやスマホアプリの側のコードで使ったりしない。権限によっては、お金を外に動かす操作もできる
- O: OpenAPI Specification は、HTTP の API の、言語に依存しない標準の書き方を決めている。ソースコードや通信の中身を見なくても、人とコンピューターの両方がサービスにできることを知り、理解できるようにする
- L: Stripe は 2024-09-30.acacia から、毎月の版は壊す変更なしで出し、年に2回の大きな版で壊す変更を入れる。互換性のある変更の例: 新しい API の追加、新しい省略できるパラメーターの追加、レスポンスへの新しい項目の追加、レスポンスの項目の順番の変更など。使う側は、知らない項目やイベントの種類を無視するように作る。大きな版では、項目の名前の変更やパラメーターの削除などの壊す変更がありうる。版は `Stripe-Version` ヘッダーで指定できる
- 一般論として説明するもの: 画面とサーバーの間のAPI、仕様の読み違いで動かないこと

### 第7章（つまずき）

- D: 401 は、求めたものに対する有効な認証情報がないため成功しなかった、という返事（`WWW-Authenticate` ヘッダーで期待する認証の方式を伝える）。403 は、サーバーが理解したうえで処理を断った返事で、認証し直しても変わらない。権限が足りないなど、アプリの側の理由による
- H: GitHub の REST API の主な制限: 認証なしは1時間に60回（送り元のIPアドレスごと）、個人のアクセストークンで認証すると1時間に5,000回。超えると 403 か 429 が返り、`x-ratelimit-remaining` が0になる。`x-ratelimit-limit`・`x-ratelimit-remaining`・`x-ratelimit-reset` のヘッダーで残りと戻る時刻が分かる。主な制限では、`x-ratelimit-reset` の時刻まで送り直さない。制限中に送り続けると、連携が使えなくされることがある
- N: APIキーは、使える場所（アプリの種類やIPアドレス）と使えるAPIを制限する。制限していないキーの悪用で生じた料金は、持ち主の負担になる。キーはソースコードの外に置く（GitHub のような公開の場所を使うときは特に）
- K: 秘密の鍵は、ホスティングの秘密の保管庫か、環境変数で渡す。バージョン管理に入れるファイルに書かない。キーには必要な権限だけを付ける。キーが漏れたら作り直し（ローテーション）、古いキーを止める
- J: 秘密の情報をコミットしてしまったら、まずその秘密を無効にするか作り直す。履歴を書き換えても、ほかの人のクローンやフォークなどに残りうる
- I: プッシュ保護は、秘密の情報を含む push を、リポジトリに届く前に止める。ユーザーのプッシュ保護は初めから有効で、公開リポジトリへの push を止める
