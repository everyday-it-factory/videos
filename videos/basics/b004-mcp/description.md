# 動画b004 投稿用テキスト

<!-- 状態: タイトル決定済み（2026-12-30、案1）。サムネイルはユーザーが別のサービスで作る。目次の時刻は 2026-12-30 の align（17分20秒）に合わせた。BGM はなし。山かっこは使わない -->

## タイトル（Kotaさんが案1に決定、2026-12-30）

```
AIのアプリの「つなぐ」は誰が作っている？ MCPのしくみをフードコートで図解【エンジニア基礎】
```

（ほかの案：「MCPとは？ AIに道具をつなぐ共通の決まりを、本物のJSONで読む【エンジニア基礎】」「MCPサーバーって結局なに？ メニューと注文票でわかるAIの道具のつなぎ方【エンジニア基礎】」）

## 概要欄

```
AIのアプリの設定には、カレンダーやチャットを「つなぐ」ボタンが並んでいます。あれは、AIの会社が世の中のサービス1つずつに合わせて作っているのでしょうか？
答えは「全部を自分で作らなくていい」です。つなぎ方に MCP（Model Context Protocol）という共通の決まりがあるので、決まりどおりのサーバーを1つ作れば、決まりを守るどのAIのアプリからも使えます。

この動画では、MCPをフードコートにたとえて解説します。どの店もメニューの書き方と注文票がそろっているので、客はどの店でも同じやり方で頼めます。店がMCPサーバー、客の一行がAIのアプリ（ホスト）、店ごとに並ぶ係がクライアント、何を食べるか決める人がAIのモデルです。たとえで入ったあとは、公式の仕様に載っている本物の tools/list と tools/call を読みます。

3つの役、道具・資料・ひな形、つなぎ方（stdio と Streamable HTTP）、2026年7月28日版で変わったところ、仕事で出会う場面（サーバーをつなぐ側、社内の仕組みをサーバーにする側）、よくあるつまずき（print で壊れる、つなぎすぎる、知らないサーバーを入れる）まで、質問と答えの形で進めます。

MCPの仕様は変わるのが速いので、仕様と公式ドキュメントは 2026年12月に確認した内容です（いまの版は 2026-07-28）。

▼ 目次
0:00 この「つなぐ」は、誰が作っている？
0:54 どの店でも同じ頼み方ができる
2:51 店ごとに並ぶ係と、店
5:39 メニューを聞いて、注文票を出す
8:37 単品・成分表・セット
10:10 館内の店か、出前か
11:30 つなぐ側と、店を出す側
13:12 print・つなぎすぎ・知らないサーバー
16:31 頼み方がそろっているから、店を足せる

▼ 参考（仕様と公式ドキュメントは 2026年12月に確認）
・Model Context Protocol「What is the Model Context Protocol (MCP)?」
  https://modelcontextprotocol.io/docs/getting-started/intro
・Model Context Protocol「Architecture overview」（2026-07-28版）
  https://modelcontextprotocol.io/docs/2026-07-28/learn/architecture
・MCP仕様「Specification」（2026-07-28版）
  https://modelcontextprotocol.io/specification/2026-07-28
・MCP仕様「Tools」（2026-07-28版）
  https://modelcontextprotocol.io/specification/2026-07-28/server/tools
・Model Context Protocol「Understanding MCP servers」（2026-07-28版）
  https://modelcontextprotocol.io/docs/2026-07-28/learn/server-concepts
・MCP仕様「Transports」「stdio」（2026-07-28版）
  https://modelcontextprotocol.io/specification/2026-07-28/basic/transports
  https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/stdio
・Model Context Protocol「Versioning」
  https://modelcontextprotocol.io/docs/learn/versioning
・MCP公式ブログ「The 2026-07-28 Specification」（2026年7月28日）
  https://blog.modelcontextprotocol.io/posts/2026-07-28/
・Model Context Protocol「Connect to local MCP servers」
  https://modelcontextprotocol.io/docs/2026-07-28/develop/connect-local-servers
・Model Context Protocol「Build an MCP server」
  https://modelcontextprotocol.io/docs/2026-07-28/develop/build-server
・Model Context Protocol「Security Best Practices」
  https://modelcontextprotocol.io/docs/2026-07-28/tutorials/security/security_best_practices
・Anthropic「Introducing the Model Context Protocol」（2024年11月）
  https://www.anthropic.com/news/model-context-protocol
・Anthropic「Donating the Model Context Protocol and establishing the Agentic AI Foundation」（2025年12月）
  https://www.anthropic.com/news/donating-the-model-context-protocol-and-establishing-of-the-agentic-ai-foundation
・Anthropic「Introducing advanced tool use on the Claude Developer Platform」（2025年11月）
  https://www.anthropic.com/engineering/advanced-tool-use
・Anthropic「Code execution with MCP」（2025年11月）
  https://www.anthropic.com/engineering/code-execution-with-mcp
・Anthropic「Writing effective tools for agents — with agents」（2025年9月）
  https://www.anthropic.com/engineering/writing-tools-for-agents

▼ 関連する動画
・AIは文章を書くだけなのに、なぜテストを流して直せる？ AIエージェントのしくみを電話サポートで図解【エンジニア基礎】

フードコートや店は、たとえのための架空のものです。画面のPythonのコードは、公式の手引きの書き方をもとに説明のために短くした例です（動く完全なプログラムではありません）。

#MCP #AIエージェント #生成AI #エンジニア
```
