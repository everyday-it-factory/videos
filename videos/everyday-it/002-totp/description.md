# 動画002 投稿用テキスト

## タイトル案（どれか1つ）

1. 通信していないのに、なぜ一致する？二段階認証の6桁のしくみを3Dで解説
2. 認証アプリの6桁は、どこから来る？合言葉・30秒の番号・HMACで分解
3. 「認証の6桁って通信してないらしいよ」は本当？TOTPのしくみと弱点

## 概要欄

```
認証アプリに出る6桁は、30秒ごとに変わるのに、なぜサーバーと同じ数字になるのか？
「通信して答え合わせしていない」といううわさを確かめながら、QRコードの中の合言葉、30秒ごとの番号、HMACで混ぜて6桁に縮める計算、サーバーの答え合わせ、そしてこの仕組みの強さと弱さを順番に見ていきます。

▼ 目次
0:00 つかみ
0:58 6桁には2種類ある
2:18 最初の1回で、合言葉を受け取っている
4:25 時刻を30秒ごとの番号に変える
6:13 合言葉と番号を混ぜて、6桁に縮める
8:22 サーバーはどう答え合わせしているか
10:03 通信しないから強く、通信しないから弱い
11:58 まとめ

▼ 文章でじっくり読みたい方へ（note）
【要記入：note記事のURL】

▼ 参考
・RFC 6238: TOTP: Time-Based One-Time Password Algorithm（RFC Editor）
  https://www.rfc-editor.org/rfc/rfc6238
・RFC 4226: HOTP: An HMAC-Based One-Time Password Algorithm（RFC Editor）
  https://www.rfc-editor.org/rfc/rfc4226
・NIST SP 800-63B-4: Digital Identity Guidelines — Authentication and Authenticator Management（NIST）
  https://pages.nist.gov/800-63-4/sp800-63b.html
・Key Uri Format（google/google-authenticator Wiki）
  https://github.com/google/google-authenticator/wiki/Key-Uri-Format
・インターネットバンキングによる預金の不正送金被害が急増しています（金融庁）
  https://www.fsa.go.jp/ordinary/internet-bank_2.html
※動画内のアプリに出る6桁と、Unix時間のカウンターの数字は説明用です。
※HMACの20バイトから 872921 を取り出す計算は、RFC 4226 に載っている計算例です。
※QRコードの中身（JBSWY3DPEHPK3PXP）は説明用の例です。画面のQRコードの模様は図形で、読み取っても何も出ません。
※本物のQRコードや「secret=」の文字列は、人に見せないでください。

▼ クレジット
BGM：「昼下がり気分」KK（OpenTracks / 旧DOVA-SYNDROME）
音声：Gemini TTS による合成音声

#二段階認証 #ワンタイムパスワード #セキュリティ #TOTP #プログラミング
```

## 投稿前のチェック

- [ ] note記事のURLを入れる
- [ ] `audio/tts_check.txt` の★の行を聴いて、読み間違い・切れ目のずれがないか確認する
- [x] サムネイル案（`thumb_draft/`）から1つ選ぶ → 案A（`thumbnail.png` に書き出し済み。枠線を太くして撮っている。作り直すときは `thumb_draft/render_drafts.py` を動かして `thumb_draft/a.png` をコピー）
- [ ] 字幕ファイル `audio/subtitles.srt` をYouTubeにアップロードする（自動字幕より正確）
- [ ] 台本の事実を、出典のページで最新の状態か確認する（NISTのガイドラインは改訂されることがある）
- [ ] 「改変または合成されたコンテンツ」の開示: 実在の人物・出来事を本物らしく見せる映像ではないので、通常は不要（YouTubeの最新の基準を投稿画面で確認）。音声はAI（Gemini）の合成音声
- [ ] BGM（OpenTracks）は規約上クレジット不要だが、作曲者への感謝として記載。Content IDへの登録は禁止なので、自分の動画も含めて権利登録しない
- [ ] 他社のロゴ・アプリ画面は描いていない（認証アプリ・サーバー・QRコードは図形で抽象化）
