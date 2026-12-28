# 動画024 投稿用テキスト

<!-- 状態: タイトル決定済み（2026-12-28、案1）。目次の時刻は、D組の声の音声（2026-12-27 align、18:54）に合わせた。サムネイルはKotaさんが別のサービスで作る（2026-12-23）。BGMはなし。YouTube のタイトルと概要欄には山かっこが使えないので、矢印は「→」で書く -->

## タイトル（Kotaさんが案1に決定、2026-12-28）

```
何百台が同時に番号を振っても、なぜかぶらない？ ID生成の設計（自動採番・UUID・Snowflake）【システムデザイン面接】
```

（ほかの案：「その注文番号、中に日付が入っている。重ならないIDの作り方と、時計が戻ったときの守り方【システムデザイン面接】」「分散システムで重ならないIDを作る：チケットサーバー・UUIDv4/v7・Snowflakeの64ビットを比べる【システムデザイン面接】」）

## 概要欄

```
ネットショップの注文番号は、何百台ものサーバーが同時に振っているのに、なぜかぶらないのでしょうか？ しかも作りによっては、番号を見るだけで、いつの注文か分かります。
この動画では、システムデザイン面接で設計を答える順番（要件と見積もり → 構成図 → 壊してみる → 直して、何を諦めたか言う）で、重ならないIDを作る仕組みを組み立てます。
データベースの自動採番から始め、データベースを4台に分けると番号がかぶるところを見てから、番号を配るデータベース2台（チケットサーバー）・UUIDv4・時刻＋台番号＋連番（Snowflake）の3つを比べます。
64ビットの中身（41ビットで約69年、起点の決め方、1ミリ秒に4,096件、会社ごとの配分）、番号から時刻を取り出す方法、JavaScriptで文字にして渡す理由、時計が戻ったときの「追いつくまで待つ」と「前の時刻を使い回す」の比べ方、台番号の配り方、UUIDv7、外に見せる番号の選び方まで、質問と答えの形で解説します。

▼ 目次
0:00 何百台が同時に番号を振っても、なぜかぶらない？
0:44 1秒1万件に番号を振る
2:49 データベースが1から数える
3:46 4台に分けると番号がかぶる
4:34 時刻と台番号と連番で作る
9:15 64ビットの中身を開ける
12:35 時計が戻ると同じIDが出る
13:44 追いつくまで待つか、前の時刻を使うか
17:10 30秒で答えるなら
18:22 番号の中に時刻が入っている

▼ 参考
・Twitter Engineering「Announcing Snowflake」（2010年）
  https://blog.x.com/engineering/en_us/a/2010/announcing-snowflake
・Snowflake の README（twitter-archive/snowflake のフォーク）
  https://github.com/evan/snowflake
・X Developer Platform「X IDs」
  https://docs.x.com/fundamentals/x-ids
・Kay Kremerskothen「Ticket Servers: Distributed Unique Primary Keys on the Cheap」（Flickr、2010年）
  https://code.flickr.net/2010/02/08/ticket-servers-distributed-unique-primary-keys-on-the-cheap/
・Instagram Engineering「Sharding & IDs at Instagram」
  https://instagram-engineering.com/1cf5a71e5a5c
・「RFC 9562: Universally Unique IDentifiers (UUIDs)」（2024年）
  https://www.rfc-editor.org/rfc/rfc9562.html
・MySQL 8.4 Reference Manual「Replication Source Options and Variables」
  https://dev.mysql.com/doc/refman/8.4/en/replication-options-source.html
・MySQL 8.4 Reference Manual「Clustered and Secondary Indexes」
  https://dev.mysql.com/doc/refman/8.4/en/innodb-index-types.html
・Discord Developer Docs「Reference」（Snowflakes）
  https://docs.discord.com/developers/reference

▼ 関連する動画
・シャーディングとは？ シャードキーの失敗例・範囲かハッシュか・増設の大引っ越しと論理シャード【システムデザイン面接】
・URLは1つなのに、なぜ何十台にも分かれる？ ロードバランサーの配り方・偏り・壊れた台の外し方【システムデザイン面接】

#システムデザイン #システムデザイン面接 #分散システム #UUID #Snowflake
```
