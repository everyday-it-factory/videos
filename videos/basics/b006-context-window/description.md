# 動画b006 投稿用テキスト

<!-- 状態: タイトル決定済み（2026-12-31、案1）。サムネイルはユーザーが別のサービスで作る。目次の時刻は 2026-12-30 の align（11分34秒）に合わせた。BGM はなし。山かっこは使わない -->

## タイトル（Kotaさんが案1に決定、2026-12-31）

```
最初に頼んだのに、なぜAIは途中から守らない？ コンテキストのしくみをホワイトボードで図解【エンジニア基礎】
```

（ほかの案：「AIはなぜ前の話を忘れる？ コンテキストウィンドウ・要約・読み落としを公式ドキュメントで読む【エンジニア基礎】」「AIは会話を覚えていない 毎回「ボード」を読み直すしくみと、長い会話で精度が落ちる理由【エンジニア基礎】」）

## 概要欄

```
AIと長くやりとりしていると、最初に「答えは3行で」と頼んだのに、途中から守られなくなることがあります。AIが話を忘れたのでしょうか？
答えは「忘れたのではなく、ボードにない」です。AIには会話を覚えておく場所がなく、毎回コンテキスト（読める範囲）に書いてある分だけを読んで答えています。

この動画では、コンテキストを会議室のホワイトボードにたとえて解説します。答える人がAIのモデル、ボードがコンテキストウィンドウ、毎回ノートからボードを書き直す書記が、チャットの画面や自分で書くプログラムです。ただし会議の人と違って、AIはボードを上から順に読むのではなく、全部のトークン同士の関係を一度に見ています。

ボードに何が載るのか（答えも道具の結果も同じボード）、広さの上限とあふれたときの2通り、上限に近づくとアプリが古い部分を要約すること、そしてボードに載っていても量が増えるほど読み取りが落ちること（context rot、Lost in the Middle）を、公式ドキュメントと論文で確かめながら進めます。後半は、仕事で出会う場面（長い資料の置き方、料金、AIエージェントの片づけ方）と、よくあるつまずき（ルールが消える、詰め込みすぎ、エラーの読み違い）です。

ドキュメントは 2026年12月に確認した内容です。

▼ 目次
0:00 最初に頼んだのに、途中から守られない
0:42 ボードに書いてある分しか読めない
2:26 答えも、道具の結果も、ボードに載る
3:59 広さには上限があり、近づくと要約される
6:00 載っていても、量が増えると見落とす
7:47 置き方・数え方・片づけ方
9:31 ルールが消える・詰め込む・エラーを読み違える
10:57 忘れたのではなく、ボードにない

▼ 参考（ドキュメントは 2026年12月に確認）
・Anthropic「Context windows」
  https://platform.claude.com/docs/en/build-with-claude/context-windows
・Anthropic「Working with messages」
  https://platform.claude.com/docs/en/build-with-claude/working-with-messages
・Anthropic「Long context prompting tips」
  https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/long-context-tips
・Anthropic「Compaction overview」
  https://platform.claude.com/docs/en/build-with-claude/compaction
・Anthropic「Effective context engineering for AI agents」（2025年9月）
  https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents
・Claude Code「Explore the context window」
  https://code.claude.com/docs/en/context-window
・Claude ヘルプセンター「How do usage and length limits work?」
  https://support.claude.com/en/articles/11647753
・Liu ほか「Lost in the Middle: How Language Models Use Long Contexts」（TACL 2024）
  https://aclanthology.org/2024.tacl-1.9/

▼ 関連する動画
・同じ質問なのに、なぜAIの答えは毎回違う？ 次の言葉の選び方を福引のガラガラで図解【エンジニア基礎】
・AIは文章を書くだけなのに、なぜテストを流して直せる？ AIエージェントのしくみを電話サポートで図解【エンジニア基礎】

チャットのやりとりと要約の中身は、説明のために作った例です。Claude Code のトークン数はドキュメントに載っている例の数です。3Dの柱の形はイメージで、論文の図そのものではありません。

#生成AI #LLM #コンテキスト #エンジニア
```
