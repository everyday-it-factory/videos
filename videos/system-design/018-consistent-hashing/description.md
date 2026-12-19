# 動画018 投稿用テキスト

<!-- 状態: タイトルとサムネイルは確定（2026-12-14 タイトル2とサムネイル案Cを選んだ）。目次の章名は2026-12-19に短い要約へ変えた。時刻は前の声の音声のもので、D組の声で作り直したあと align し直して合わせる。BGM はなし（シリーズの series.json が null）なので、クレジットに曲は書かない -->

## タイトル（決定）

```
キャッシュを1台足したら、サイトが遅くなった？ 割り算をやめて輪にする「一貫性ハッシュ」をシステムデザイン面接の順で図解
```

（2026-12-14 決定。つかみの「逆に遅くなった」の意外さを前に置いた。ほかの案：「キャッシュサーバーを1台足したら、データはどれだけ引っ越す？ システムデザイン面接で聞かれる一貫性ハッシュの仕組み【図解】」「一貫性ハッシュとは？ 輪・仮想ノード・ジャンプハッシュの違いと選び方【システムデザイン面接】」）

## サムネイル（決定：案C）

thumb_draft/c.html（オレンジに染まったデータベースと、あふれたゲージ「データベースへ 約90倍」）に「1台足したら 遅くなった？ キャッシュの増やし方」。左上にシリーズ名「システムデザイン」の札、左下に紺の「一貫性ハッシュ」の札。1280×720 の PNG。約90倍は、仮定の数（1秒に約1,000件 → 約9万件）から計算した倍率。
PNG は git に入れない（.gitignore 済み。HTML から作り直せるため）。コミットメッセージに [thumb] と書いて thumb_draft/ を push すると、preview-video が書き出して下書きリリース「video-018-consistent-hashing」に 018-consistent-hashing-thumb-c.png として添付する（これがそのまま確定版）。
選ばなかった案: A（キャッシュを1台足したら 9割引っ越し。第3章の見せ場の絵）、B（割り算をやめて輪にする 9割→1割。答えを先に見せる案）

## 概要欄

```
サイトが混んできたので、キャッシュサーバーを1台足した。すると、サイトが逆に遅くなった。なぜでしょうか？ そして、データはどれだけ引っ越したのでしょうか？
「キーをサーバーに割り振るとき、台数が変わったらどうする？」は、キャッシュや分散KVS（キーと値を保存する仕組み）のシステムデザイン面接でよく聞かれる形です。この動画では、面接で設計を答える順番（要件と見積もり → 構成図 → 困るところを見つける → 直して、何を諦めたか言う）で、キャッシュの置き場所の決め方を組み立てます。
「ハッシュの値を台数で割った余り」で決めると、10台を11台にしただけで約9割のキーの行き先が変わります。そこで、区画を決めておくやり方と一貫性ハッシュ（輪）を比べ、輪の上の偏りを仮想ノードとジャンプ一貫性ハッシュで直し、Amazon の Dynamo が最後に選んだ形、複製の置き場所、人気のキーが集中したときの対策（上限つきの一貫性ハッシュ）まで、質問と答えの形で解説します。

▼ 目次
0:00 キャッシュを1台足したら、逆に遅くなった？
0:37 1億件を10台で持つ
2:12 台数で割った余りで振り分ける
3:26 1台足すと9割が引っ越す
5:22 輪にすれば引っ越しは1割
9:26 輪だと受け持ちが偏る
11:02 仮想ノードで偏りをならす
15:32 30秒で答えるなら
16:59 動くのは隣の範囲だけ

▼ 参考
・D. Karger, E. Lehman, T. Leighton, M. Levine, D. Lewin, R. Panigrahy「Consistent Hashing and Random Trees: Distributed Caching Protocols for Relieving Hot Spots on the World Wide Web」（STOC 1997）
  https://cs.brown.edu/courses/csci2950-u/f09/papers/chash97stoc.pdf
・G. DeCandia ほか「Dynamo: Amazon's Highly Available Key-value Store」（SOSP 2007）
  https://www.cs.purdue.edu/homes/bb/cs590/papers/amazon-dynamo-sosp2007.pdf
・John Lamping, Eric Veach「A Fast, Minimal Memory, Consistent Hash Algorithm」（arXiv、2014）
  https://arxiv.org/pdf/1406.2294
・Google Research ブログ「Consistent Hashing with Bounded Loads」（2017-04-03）
  https://research.google/blog/consistent-hashing-with-bounded-loads/
・Vimeo Engineering Blog「Improving load balancing with a new consistent-hashing algorithm」
  https://medium.com/vimeo-engineering-blog/improving-load-balancing-with-a-new-consistent-hashing-algorithm-9f1bd75709ed
・Redis「Redis cluster specification」
  https://redis.io/docs/latest/operate/oss_and_stack/reference/cluster-spec/
※ キャッシュに入れるデータ1億件（100GB）、1台16GB、キャッシュ10台、1秒に10万件の読み込み、ヒット率99%、データベースが1秒にさばける読み込み2万件、などの数は説明のための仮定です。
※ 引っ越す割合（約91%・約90%・約9%）や、輪の上の受け持ちの偏り（1台1点で最大約28%・最小約1%、100点で約11.5%）は、20万個のキーで計算して確かめた数字です。
※ ジャンプ一貫性ハッシュのコードと均等さ・メモリの比較は Lamping・Veach の論文、Dynamo の戦略1〜3は Dynamo の論文の6.2節によります。

▼ 関連する回
10億人分のユーザー情報、どう分けて持つ？（シャーディング。「台数がしょっちゅう変わるなら？」の問いをこの回で受ける）
Redisはなぜ1スレッドなのに速い？（Redis Cluster の16384スロット）

▼ クレジット
音声：Gemini TTS による合成音声

#一貫性ハッシュ #システムデザイン #技術面接 #バックエンド #キャッシュ
```
