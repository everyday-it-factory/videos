# 動画017 投稿用テキスト

<!-- 状態: 確定（2026-12-14 タイトル3とサムネイル案Aを選んだ）。目次の章名は2026-12-19に短い要約へ変え、時刻はD組の声で作り直した音声（2026-12-19 align、26分15秒）に合わせた。BGM はなし（015以降の決まり）なので、クレジットに曲は書かない -->

## タイトル（決定）

```
シャーディングとは？ シャードキーの失敗例・範囲かハッシュか・増設の大引っ越しと論理シャード【システムデザイン面接】
```

（2026-12-14 決定。用語で検索する人に向けた形。011・013・014 の「最初の問いを前に置く形」とは違う。ほかの案：「10億人分のユーザー情報、1台に入る？ システムデザイン面接で聞かれるシャーディングの失敗例と選び方【図解】」「「10億人分をどう保存する？」に答えられる？ シャーディングのキー選び・範囲とハッシュ・論理シャードをシステムデザイン面接の順で図解」）

## サムネイル（決定：案A）

thumb_draft/a.html（大きな1台のデータベースからデータの粒があふれ、下に小さな10台。冒頭の問いと同じ向き）に「10億人分の データ、1台に 入る？」。左上にシリーズ名「システムデザイン」の札。1280×720 の PNG。
PNG は git に入れない（.gitignore 済み。HTML から作り直せるため）。コミットメッセージに [thumb] と書いて thumb_draft/ を push すると、preview-video が書き出して下書きリリース「video-017-sharding」に 017-sharding-thumb-a.png として添付する（これがそのまま確定版）。
選ばなかった案: B（分けたのに 1台だけ 悲鳴？。第5章の失敗例①が主役）、C（1台足したら 9割が 引っ越し？。第7章の数字が主役）

## 概要欄

```
SNSで自分のプロフィールを開くと、一瞬で出ます。では、10億人分のユーザー情報は1台のコンピューターに入っているのでしょうか？
答えは「何台ものデータベースに分けて持っている」です。これをシャーディングといいます。ただ、分け方を間違えると、10台に分けたのに1台だけが悲鳴を上げます。
この動画では、システムデザイン面接で設計を答える順番（要件と見積もり → 構成図 → 壊してみる → 直して、何を諦めたか言う）で、ユーザー情報の置き場所を組み立てます。
縦に分けるか横に分けるか、シャードキー選びの3つの失敗例（連番で区切る・種類の少ないキー・人気者への集中）、範囲で分けるかハッシュで分けるか、台数を増やしたときの大引っ越しと論理シャード・対応表、分けたあとのIDの作り方（Instagram の64ビットID）まで、質問と答えの形で解説します。

▼ 目次
0:00 10億人分が1台に入っている？
0:36 10億人分で10テラバイト
2:51 まずはデータベース1台で組む
4:10 書き込みと容量が1台からあふれる
5:47 ユーザーごとに横に切る
9:41 分けたのに1台に集中する
12:54 IDのハッシュで散らす
16:29 台を足すと大引っ越し
17:40 細かい区画で引っ越しを小さく
21:45 分けたあとのIDの作り方
24:11 面接での答え方
25:27 IDから置き場所を計算する

▼ 参考
・Garrett Fidalgo「Herding elephants: Lessons learned from sharding Postgres at Notion」（Notion ブログ、2021-10-06）
  https://www.notion.com/blog/sharding-postgres-at-notion
・Sammy Steele「How Figma's databases team lived to tell the scale」（Figma ブログ）
  https://www.figma.com/blog/how-figmas-databases-team-lived-to-tell-the-scale/
・Instagram Engineering「Sharding & IDs at Instagram」
  https://instagram-engineering.com/1cf5a71e5a5c
・MongoDB 公式「Choose a Shard Key」
  https://www.mongodb.com/docs/manual/core/sharding-choose-a-shard-key/
・MongoDB 公式「Hashed Sharding」
  https://www.mongodb.com/docs/manual/core/hashed-sharding/
・MongoDB 公式「Ranged Sharding」
  https://www.mongodb.com/docs/manual/core/ranged-sharding/
・MongoDB 公式「Config Servers」
  https://www.mongodb.com/docs/manual/core/sharded-cluster-config-servers/
・MongoDB 公式「Sharded Cluster Balancer」
  https://www.mongodb.com/docs/manual/core/sharding-balancer-administration/
・Amazon DynamoDB 開発者ガイド「Using write sharding to distribute workloads evenly」
  https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/bp-partition-key-sharding.html
・Bo Ingram「How Discord Stores Trillions of Messages」（Discord ブログ、2023-03-06）
  https://discord.com/blog/how-discord-stores-trillions-of-messages/
・Redis 公式「Redis cluster specification」
  https://redis.io/docs/latest/operate/oss_and_stack/reference/cluster-spec/
・David Karger ほか「Consistent Hashing and Random Trees」（STOC 1997）
  https://cs.brown.edu/courses/csci2950-u/f09/papers/chash97stoc.pdf
※ 10億人、1人10KB、1日2億人、1人1日に書き込み10回・読み込み100回、1台が1秒に1万件さばく、などの数は、説明のための仮定です。
※ 10台→11台で約91%が引っ越す、は「キーを台数で割った余り」で置き場所を決める方式での計算です。
※ Instagram の記事は「41ビットで41年分」と書いていますが、2の41乗ミリ秒を計算すると約69.7年なので、動画では「約69年分」と言っています。
※ 名簿を五十音で分ける・くじで分ける、などのたとえは、一般的な説明です。
※ 各社の仕組みは、動画を作った時点の各社の公開文書によります。

▼ 関連する回
Redisはなぜ1スレッドなのに速い？（台数で割ると大引っ越し・16384スロットに一言ずつ触れた回）
関連：一貫性ハッシュ（台数がしょっちゅう変わるときの分け方）

▼ クレジット
音声：Gemini TTS による合成音声

#シャーディング #システムデザイン #技術面接 #データベース #バックエンド
```
