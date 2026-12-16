# 動画007 投稿用テキスト

## タイトル（決定）

1を足すだけなのに事故る。キリ番カウンターのシステムデザイン【図解】

（「システムデザイン」で検索する人を拾うため、検索語を入れた。ほかの案：「【システムデザイン】キリ番の「おめでとう」が2人に出る？ アクセスカウンターの設計」「システムデザイン入門：1を足すだけで事故るキリ番カウンター【図解】」）

## 概要欄

```
昔の個人サイトにあったアクセスカウンター。やっていることは、数字を1つ足すだけです。ところが1秒に1万回アクセスが来ると、キリ番の「おめでとう」が2人に出たり、誰にも出なかったりします。
100万番目を、ちょうど1人に当てるにはどうすればいいのか。素朴な作り方から始めて、割り込み、番号札（INCR）、アクセスが100倍になったときの分け方、そして最後に1人に決める仕組みの順に、穴を1つずつふさいでいきます。

▼ 目次
0:00 1を足すだけなのに、おめでとうが2人に？
0:46 作る前に決めること（正確さと規模）
2:14 割り込まれると、どうなるか
3:23 足すのをやめて、番号札を配る（INCR）
4:35 アクセスが100倍になったら
5:53 最後に1人に決めるのは、表の決まり
7:33 まとめ

▼ 参考
・INCR（Redis 公式ドキュメント）
  https://redis.io/docs/latest/commands/incr/
・Redis benchmark（Redis 公式ドキュメント。パイプラインなしの測定例）
  https://redis.io/docs/latest/operate/oss_and_stack/management/optimization/benchmarks/
・Redis persistence（Redis 公式ドキュメント。AOF と appendfsync everysec）
  https://redis.io/docs/latest/operate/oss_and_stack/management/persistence/
・INSERT（PostgreSQL 公式ドキュメント。ON CONFLICT と RETURNING）
  https://www.postgresql.org/docs/current/sql-insert.html
※「1秒に1万回」「100万番ごと」は、説明のために作った架空のサイトの設定です。
※Redis の速さは公式の測定例で、マシンや設定によって変わります。

▼ もっと読みたい人へ（note）
システムデザイン面接の形で、同じお題をもっとくわしく追った記事です。
https://note.com/baby_engineering/n/n566cdeb9adf3

▼ クレジット
BGM：「昼下がり気分」KK（OpenTracks / 旧DOVA-SYNDROME）

#システムデザイン #システム設計 #Redis #データベース #アクセスカウンター
```
