# 動画004 投稿用テキスト

## タイトル案（どれか1つ）

1. AIは、間違いを指摘されても1ミリも反省していない。それでも「さっきの」が通じる理由【図解】
2. AIに「さっきの間違い直して」と送ったとき、裏で何が起きている？ステートレスとサーバーの振り分け【図解】
3. 「さっきの」を受け取ったのは別のサーバー!? ChatGPTの会話が続く仕組みを分解【図解】

## 概要欄

```
AIに間違いを指摘すると、「すみません」と謝って直してくれる。でも、そのAIは何も覚えていないし、反省もしていない。しかも指摘を受け取ったコンピューターは、さっき答えたコンピューターと同じとは限らない。
それなのに「さっきの」が通じるのはなぜか。ステートレス、毎回送られる会話の履歴、サーバーへの振り分け、計算の使い回し（KVキャッシュとプロンプトキャッシュ）の順に解説します。

▼ 目次
0:00 つかみ
0:55 AIの本体は「読んで、答えて、忘れる」
3:48 会話が続いて見えるのは、毎回「全部」送っているから
6:41 担当者が毎回ちがっても困らない理由
9:24 実は「できれば同じ担当者」に回している
12:15 AIの「記憶」は、すべて入力でできている
13:31 仕組みがわかると、頼み方が変わる
14:31 まとめ

▼ くわしい解説（note）
【要記入：note記事のURL】

▼ 参考
・Conversation state（OpenAI API docs）
  https://developers.openai.com/api/docs/guides/conversation-state
・Prompt caching（OpenAI API docs）
  https://developers.openai.com/api/docs/guides/prompt-caching
・Working with the Messages API（Claude Platform Docs）
  https://platform.claude.com/docs/en/build-with-claude/working-with-messages
・Prompt caching（Claude Platform Docs）
  https://platform.claude.com/docs/en/build-with-claude/prompt-caching
・Prompt caching（Microsoft Learn / Azure OpenAI）
  https://learn.microsoft.com/azure/foundry/openai/how-to/prompt-caching
・Efficient Memory Management for Large Language Model Serving with PagedAttention（Kwon et al., 2023）
  https://arxiv.org/abs/2309.06180
・Memory FAQ（OpenAI Help Center）
  https://help.openai.com/en/articles/8590148
・How your data is used to improve model performance（OpenAI Help Center）
  https://help.openai.com/en/articles/5722486
・Why does ChatGPT say "Context window full" or "Chat memory full"?（OpenAI Help Center）
  https://help.openai.com/en/articles/20001639
・ChatGPT Mobile App cannot edit message（OpenAI Developer Community）
  https://community.openai.com/t/chatgpt-mobile-app-cannot-edit-message/1315724
・RFC 9110 HTTP Semantics（IETF）
  https://www.rfc-editor.org/rfc/rfc9110.html
・ChatGPT reaches 900M weekly active users（TechCrunch, 2026年2月27日）
  https://techcrunch.com/2026/02/27/chatgpt-reaches-900m-weekly-active-users
※「2番目に高い山」のやりとり、1往復500トークンの計算、メモリの「枝豆が好き」は説明用の例です。
※ChatGPTのアプリの内部構成は公開されていません。サーバーへの振り分けは、公開されているAPIのドキュメントから言える範囲で説明しています。

▼ クレジット
BGM：「昼下がり気分」KK（OpenTracks / 旧DOVA-SYNDROME）

#AI #ChatGPT #生成AI #ステートレス
```

## 投稿前のチェック

- [ ] note記事のURLを入れる
- [ ] `audio/tts_check.txt` の★の行（014・058・076）を聴いて、読み間違い・切れ目のずれがないか確認する
- [x] サムネイル案（`thumb_draft/`）から1つ選ぶ → 案A（`thumbnail.png` に書き出し済み。作り直すときは `python thumb_draft/render_drafts.py` のあと `thumb_draft/a.png` をコピー）
- [ ] 字幕ファイル `audio/subtitles.srt` をYouTubeにアップロードする（動画に字幕を焼き込んでいないので、音を出さずに見る人向けにも必要）
- [ ] 台本の事実を、出典のページで最新の状態か確認する（利用者数・キャッシュの寿命や料金は変わりやすい）
- [ ] 「改変または合成されたコンテンツ」の開示: 実在の人物・出来事を本物らしく見せる映像ではないので、通常は不要（YouTubeの最新の基準を投稿画面で確認）。音声はAI（Gemini）の合成音声
- [ ] BGM（OpenTracks）は規約上クレジット不要だが、作曲者への感謝として記載。Content IDへの登録は禁止なので、自分の動画も含めて権利登録しない
- [ ] 他社のロゴ・アプリ画面は描いていない（チャット画面・サーバーは抽象化した図）
