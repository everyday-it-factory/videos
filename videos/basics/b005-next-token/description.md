# 動画b005 投稿用テキスト

<!-- 状態: タイトル決定済み（2026-12-30、案1）。サムネイルはユーザーが別のサービスで作る。目次の時刻は 2026-12-30 の align（14分33秒）に合わせた。BGM はなし。山かっこは使わない -->

## タイトル（Kotaさんが案1に決定、2026-12-30）

```
同じ質問なのに、なぜAIの答えは毎回違う？ 次の言葉の選び方を福引のガラガラで図解【エンジニア基礎】
```

（ほかの案：「AIはどうやって次の言葉を選ぶ？ トークン・確率・温度を本物のAPIの答えで読む【エンジニア基礎】」「AIは文章を1かけらずつ「くじ」で書いている トークンと確率でわかる料金と温度のしくみ【エンジニア基礎】」）

## 概要欄

```
同じ質問をAIに2回すると、答えが少し違うことがあります。AIの調子が悪いのでしょうか？
答えは「壊れていない」です。AIは文章を、次に来るかけら（トークン）の確率を出して、そこから1つ選んで足す、を繰り返して書いています。1つ目のかけらが違えば、そのあとの確率も変わります。

この動画では、次の言葉の選び方を福引のガラガラにたとえて解説します。中の玉が次の言葉の候補、玉の数がその言葉の確率です。玉の数を毎回決めるのがAIのモデルで、ガラガラを回して1つ出すしかけが「選び方」です。ただし本物の福引と違って、AIのガラガラは1つ出るたびに、中の玉をまるごと入れ替えます。

トークンはなぜ単語でも文字でもないのか、確率はどこで出しているのか（ロジットとソフトマックス）、一番を取るか、くじで引くか（温度、top-k、top-p）、どこで書き終わるのか（stop_reason）を、論文と公式ドキュメントで確かめながら進めます。後半は、仕事で出会う場面（料金はトークンで数える、少しずつ表示する、温度のつまみの今）と、よくあるつまずき（途中で切れる、温度0でもそろわない、文字数で料金を見積もってずれる）です。

APIの使い方は変わるのが速いので、ドキュメントと料金表は 2026年12月に確認した内容です。

▼ 目次
0:00 同じ質問なのに、なぜ答えが違う？
0:32 次のかけらを当てて、足していく
2:54 言葉ではなく、かけら
4:26 玉の数は、毎回作り直す
6:17 一番を取るか、くじで引くか
8:40 書き終わりは3通り
9:51 料金・表示・つまみ
11:52 途中で切れる・そろわない・ずれる
13:52 1かけらずつ、くじで選んでいる

▼ 参考（ドキュメントと料金表は 2026年12月に確認）
・Anthropic「Glossary」
  https://platform.claude.com/docs/en/about-claude/glossary
・Anthropic「Create a Message」
  https://platform.claude.com/docs/en/api/messages/create
・Anthropic「Handling stop reasons」
  https://platform.claude.com/docs/en/build-with-claude/handling-stop-reasons
・Anthropic「Streaming messages」
  https://platform.claude.com/docs/en/build-with-claude/streaming
・Anthropic「Token counting」
  https://platform.claude.com/docs/en/build-with-claude/token-counting
・Anthropic「Pricing」
  https://platform.claude.com/docs/en/about-claude/pricing
・Anthropic「Configuration reference」（Sampling parameters）
  https://platform.claude.com/docs/en/build-with-claude/thinking/reference/configuration
・Anthropic「Claude Opus 5.6 migration guide」
  https://platform.claude.com/docs/en/models/opus-5-6/migration-guide
・Google Cloud「Content generation parameters」
  https://docs.cloud.google.com/vertex-ai/generative-ai/docs/multimodal/content-generation-parameters
・Vaswani ほか「Attention Is All You Need」（2017年）
  https://arxiv.org/abs/1706.03762
・Holtzman ほか「The Curious Case of Neural Text Degeneration」（ICLR 2020）
  https://arxiv.org/abs/1904.09751
・Sennrich ほか「Neural Machine Translation of Rare Words with Subword Units」（ACL 2016）
  https://aclanthology.org/P16-1162/
・Llama Team, AI @ Meta「The Llama 3 Herd of Models」（2024年）
  https://arxiv.org/abs/2407.21783
・Brown ほか「Language Models are Few-Shot Learners」（2020年）
  https://arxiv.org/abs/2005.14165

▼ 関連する動画
・AIは文章を書くだけなのに、なぜテストを流して直せる？ AIエージェントのしくみを電話サポートで図解【エンジニア基礎】
・AIのアプリの「つなぐ」は誰が作っている？ MCPのしくみをフードコートで図解【エンジニア基礎】

福引や商店街は、たとえのための架空のものです。画面の確率の数字とトークンの分け方は、説明のために作った例です。

#生成AI #LLM #トークン #エンジニア
```
