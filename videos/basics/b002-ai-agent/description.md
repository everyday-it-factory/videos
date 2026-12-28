# 動画b002 投稿用テキスト

<!-- 状態: タイトル決定済み（2026-12-29、案1）。サムネイルはユーザーが別のサービスで作る。目次の時刻は 2026-12-29 の align（16分34秒）に合わせた。BGM はなし。山かっこは使わない -->

## タイトル（Kotaさんが案1に決定、2026-12-29）

```
AIは文章を書くだけなのに、なぜテストを流して直せる？ AIエージェントのしくみを電話サポートで図解【エンジニア基礎】
```

（ほかの案：「AIエージェントのつくりかた 道具の渡し方・tool_use・whileループを本物のJSONで読む【エンジニア基礎】」「AIエージェントって結局なに？「考える→道具を使う→結果を見る」の中身と3つの落とし穴【エンジニア基礎】」）

## 概要欄

```
AIのコーディング支援は、テストを流して、落ちたら直して、また流してくれます。でもAIは、文章を作るだけのはずです。どうやってコマンドを打っているのでしょうか？
答えは「AIはコマンドを1つも実行していない」です。AIは「これを実行して」という頼みごとを書くだけで、隣のプログラムが実行して結果を返しています。その往復を、仕事が終わるまで繰り返させる仕組みが AIエージェントです。

この動画では、電話のサポートにたとえて AIエージェントのしくみを解説します。サポートの人がAIのモデル、電話のこちらで手を動かす人がプログラム、家の機器が道具（ツール）です。たとえで入ったあとは、公式ドキュメントに載っている本物の道具の定義と、tool_use・tool_result の1往復を読み、ループのコードまで見ます。

道具の渡し方（名前・説明・引数の形）、モデルが前の話を覚えていないこと、止まる条件、ワークフローとの使い分け、仕事で出会う場面（コーディング支援・問い合わせ対応・道具をつなぐ共通の決まり）、よくあるつまずき（止まらない・お金が膨らむ、道具を取り違える、読んだ文章に乗っ取られる）まで、質問と答えの形で進めます。

AIの仕組みは変わるのが速いので、公式ドキュメントは 2026年12月に確認した内容です。

▼ 目次
0:00 AIは、どうやってテストを流している？
0:52 頭と手を分けて往復させる
2:39 道具は名前と説明で渡す
4:26 頼みと結果の1往復
6:45 芯はwhileのループ
8:37 決まった手順か、任せるか
9:51 コーディング支援と問い合わせ対応
12:20 止まらない・取り違える・乗っ取られる
15:53 AIは書くだけ、動かすのはプログラム

▼ 参考（公式ドキュメントは 2026年12月に確認）
・Anthropic「How tool use works」
  https://platform.claude.com/docs/en/agents-and-tools/tool-use/how-tool-use-works
・Anthropic「Handle tool calls」
  https://platform.claude.com/docs/en/agents-and-tools/tool-use/handle-tool-calls
・Anthropic「Define tools」
  https://platform.claude.com/docs/en/agents-and-tools/tool-use/define-tools
・Anthropic「Working with the Messages API」
  https://platform.claude.com/docs/en/build-with-claude/working-with-messages
・Anthropic「Pricing」
  https://platform.claude.com/docs/en/about-claude/pricing
・OpenAI「Function calling」
  https://developers.openai.com/api/docs/guides/function-calling
・Google「Function calling with the Gemini API」
  https://ai.google.dev/gemini-api/docs/function-calling
・Anthropic「Building effective agents」（2024年12月）
  https://www.anthropic.com/research/building-effective-agents
・Anthropic「Raising the bar on SWE-bench Verified with Claude 3.5 Sonnet」（2025年1月）
  https://www.anthropic.com/news/swe-bench-sonnet
・Anthropic「Writing effective tools for agents — with agents」（2025年9月）
  https://www.anthropic.com/engineering/writing-tools-for-agents
・Shunyu Yao ほか「ReAct: Synergizing Reasoning and Acting in Language Models」（2022年）
  https://arxiv.org/abs/2210.03629
・OWASP「LLM01:2025 Prompt Injection」
  https://genai.owasp.org/llmrisk/llm01-prompt-injection/
・OWASP「LLM06:2025 Excessive Agency」
  https://genai.owasp.org/llmrisk/llm062025-excessive-agency/
・Model Context Protocol「What is the Model Context Protocol (MCP)?」
  https://modelcontextprotocol.io/docs/getting-started/intro

画面のループのコードは、説明のために作った例です（本物の開発キットの書き方ではありません）。

#AIエージェント #生成AI #エンジニア
```
