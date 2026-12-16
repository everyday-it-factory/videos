# 動画005 投稿用テキスト

## タイトル（決定）

遠くの相手と対戦しても遅れない理由。ロールバックとラグ補償を分解してみた【図解】

- サムネイル（案A）が「相手の動き、実は予想で動いてる」「0.1秒の遅れを隠す」と答えの側を言っているので、タイトルは見る人が抱く疑問（遠いのに遅れない）と、検索されやすい技術名（ロールバック、ラグ補償）を受け持つ。同じ言葉をくり返さない
- 予備: オンライン対戦は、相手の動きを「予想」して進んでいる。0.1秒の遅れを隠す仕組み【図解】（note記事と同じ題。サムネイルと言葉が重なる）

## 概要欄

```
遠くの人とオンライン対戦しても、遅れはほとんど感じません。でも実は、遅れはなくなっていない。相手の動きを「予想」して、見えないように隠しているんです。
光の速さでも消せない遅れ、端末どうしを直接つなぐP2Pとホールパンチング、押したボタンだけを送り合う仕組み、相手の入力を予想して進めるロールバック、FPSのサーバーが行うクライアント側予測とラグ補償の順に、図で分解します。

▼ 目次
0:00 遅れは、なくなっていない
0:32 遅れは、光の速さでも消せない
1:55 マッチングサーバーは「仲人」、試合は端末どうしで
3:46 送り合うのは「押したボタン」だけ
5:08 待つか、予想して進めるか
6:47 FPSでは、サーバーが審判をする
8:32 まとめ

▼ くわしい解説（note）
【要記入：note記事のURL】

▼ 参考
・It's Time to Learn About Latency（TeleGeography）
  https://blog.telegeography.com/its-time-to-learn-about-latency
・格ゲーのオンライン対戦を快適にするロールバック方式と未来予測のからくり（Game*Spark）
  https://www.gamespark.jp/article/2022/05/23/118744.html
・Peeking into VALORANT's Netcode（Riot Games）
  https://www.riotgames.com/en/news/peeking-valorants-netcode
・VALORANT's 128-Tick Servers（Riot Games Technology）
  https://technology.riotgames.com/news/valorants-128-tick-servers
・GGPO ドキュメント（GitHub: pond3r/ggpo）
  https://github.com/pond3r/ggpo/blob/master/doc/README.md
・1500 Archers on a 28.8: Network Programming in Age of Empires and Beyond（Game Developer）
  https://www.gamedeveloper.com/programming/1500-archers-on-a-28-8-network-programming-in-age-of-empires-and-beyond
・RFC 8489: Session Traversal Utilities for NAT (STUN)
  https://www.rfc-editor.org/rfc/rfc8489
・RFC 8656: Traversal Using Relays around NAT (TURN)
  https://www.rfc-editor.org/rfc/rfc8656
・Peer-to-Peer Communication Across Network Address Translators（Bryan Ford ほか）
  https://bford.info/pub/net/p2pnat/
・Lag Compensation（Valve Developer Community）
  https://developer.valvesoftware.com/wiki/Lag_Compensation
・Latency Compensating Methods in Client/Server In-game Protocol Design and Optimization（Yahn W. Bernier, Valve, 2001）
  https://developer.valvesoftware.com/wiki/Latency_Compensating_Methods_in_Client/Server_In-game_Protocol_Design_and_Optimization
・Street Fighter 6 supports rollback netcode, cross-play（Gematsu）
  https://www.gematsu.com/2022/06/street-fighter-6-supports-rollback-netcode-cross-play
※東京からの往復時間は、直線距離と「1,000kmで往復およそ10ミリ秒」の目安から計算した下限です。
※ボタンの例と体力の数値、IPアドレスとポート番号は説明用の例です。
※ラグ補償の場面は、わかりやすいように遅れと動きを大きく、ゆっくりにしています。

▼ クレジット
BGM：「昼下がり気分」KK（OpenTracks / 旧DOVA-SYNDROME）

#オンライン対戦 #ロールバック #ネットコード #ゲーム開発
```

## 投稿前のチェック

- [ ] note記事のURLを入れる
- [ ] `audio/tts_check.txt` の★の行（037・050・052・059・070）を聴いて、読み間違い・切れ目のずれがないか確認する（4:02、5:32、5:47、6:30、7:44）
- [x] サムネイル案（`thumb_draft/`）から1つ選ぶ → 案A（`thumbnail.png` に書き出し済み。作り直すときは `python thumb_draft/render_drafts.py` のあと `thumb_draft/a.png` をコピー）
- [ ] 字幕ファイル `audio/subtitles.srt` をYouTubeにアップロードする（動画に字幕を焼き込んでいないので、音を出さずに見る人向けにも必要）
- [ ] 台本の事実を、出典のページで最新の状態か確認する（『VALORANT』のサーバーの仕様などは変わりうる）
- [ ] 「改変または合成されたコンテンツ」の開示: 実在の人物・出来事を本物らしく見せる映像ではないので、通常は不要（YouTubeの最新の基準を投稿画面で確認）。音声はAI（Gemini）の合成音声
- [ ] BGM（OpenTracks）は規約上クレジット不要だが、作曲者への感謝として記載。Content IDへの登録は禁止なので、自分の動画も含めて権利登録しない
- [ ] 他社のキャラクター・ゲーム画面は描いていない（プレイヤーや敵は丸と箱、コントローラーは図形で抽象化）
