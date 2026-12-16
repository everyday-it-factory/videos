# 動画019 投稿用テキスト

<!-- 状態: 確定（2026-12-14 タイトル3とサムネイル案Cを選んだ）。目次は align した audio/timeline.json（19分00秒の音声）に合わせてある。BGM はなし（シリーズの series.json が null）なので、クレジットに曲は書かない -->

## タイトル（決定）

```
CAP定理は「3つから2つ」じゃない？ いいね数で学ぶ一貫性・可用性・結果整合性【システムデザイン面接】
```

（2026-12-14 決定。よくある誤解を前に置いた形。ほかの案：「いいね数がスマホとパソコンでずれるのはなぜ？ システムデザイン面接で聞かれるCAP定理と結果整合性【図解】」「「CAP定理を説明してください」に答えられる？ 回線が切れたら待つか古い数を返すかをシステムデザイン面接の順で図解」）

## サムネイル（決定：案C）

thumb_draft/c.html（C・A・P の3つの丸）に「CAP定理は「3つから2つ」じゃない」。下に「いいね数がずれる理由」。左上にシリーズ名「システムデザイン」の札。1280×720 の PNG。
PNG は git に入れない（.gitignore 済み。HTML から作り直せるため）。コミットメッセージに [thumb] と書いて thumb_draft/ を push すると、preview-video が書き出して下書きリリース「video-019-cap-theorem」に 019-cap-theorem-thumb-c.png として添付する（これがそのまま確定版）。
選ばなかった案: A（スマホ101とパソコン100の「≠」。冒頭と同じ絵だが、タイトルの誤解の話と向きが違う）、B（回線が切れたら待つ？古い数を返す？。CAP定理の場面そのものだが、タイトルとの重なりが弱い）

## 概要欄

```
同じ投稿なのに、スマホで見たいいね数は101、パソコンで見たら100。これはバグでしょうか？
「いいね数の仕組みを、世界中で使える形で設計してください」のようなお題で必ず出てくるのが、CAP定理と結果整合性です。この動画では、システムデザイン面接で設計を答える順番（要件と見積もり → 構成図 → 壊してみる → 直して、何を諦めたか言う）で、いいね数の仕組みを組み立てます。
1台に読み込みが集まったら？ 東京と米国の間の回線が切れたら？ と2回壊して、そのたびに案を比べて直します。
同期の複製と非同期の複製、結果整合性と「不整合の窓」、回線が切れたときに待つか古い数を返すか（CAP定理）、多数派の側だけ受け付ける作りと両側で受け付けてあとで合わせる作り、いいねが消えないように合わせる CRDT のカウンター、CAP の「3つから2つ」という誤解、PACELC、W と R の合計が N より大きいときの読み書き、自分のいいねを自分に見せる工夫まで、質問と答えの形で解説します。

▼ 目次
0:00 いいね数、端末ごとにちがう？
0:33 要件と見積もり（1秒に何回読まれる？）
2:10 全体の構成図を描く
3:09 壊してみる①：1台に読み込みが集まる
4:06 直す①：同期の複製か、非同期の複製か
8:08 壊してみる②：東京と米国の間の回線が切れる
10:11 直す②：止めるか、ずれを受け入れてあとで合わせるか
13:51 深掘り：CAP定理のよくある誤解
17:16 面接で答える
18:31 まとめ

▼ 参考
・Seth Gilbert, Nancy Lynch「Brewer's Conjecture and the Feasibility of Consistent, Available, Partition-Tolerant Web Services」（ACM SIGACT News、2002年）
  https://www.comp.nus.edu.sg/~gilbert/pubs/BrewersConjecture-SigAct.pdf
・Seth Gilbert, Nancy Lynch によるCAP定理の振り返り
  https://groups.csail.mit.edu/tds/papers/Gilbert/Brewer2.pdf
・Eric Brewer「CAP Twelve Years Later: How the "Rules" Have Changed」（2012年、InfoQ 転載版）
  https://www.infoq.com/articles/cap-twelve-years-later-How-the-Rules-Have-Changed
・Werner Vogels「Eventually Consistent - Revisited」（2008年）
  https://www.allthingsdistributed.com/2008/12/eventually_consistent.html
・Daniel J. Abadi「Consistency Tradeoffs in Modern Distributed Database System Design」（IEEE Computer、2012年）
  https://cs.umd.edu/~abadi/papers/abadi-pacelc.pdf
・Martin Kleppmann「Please stop calling databases CP or AP」（2015年）
  https://martin.kleppmann.com/2015/05/11/please-stop-calling-databases-cp-or-ap.html
・Amazon DynamoDB 開発者ガイド「DynamoDB read consistency」
  https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/HowItWorks.ReadConsistency.html
・Nathan Bronson ほか「TAO: Facebook's Distributed Data Store for the Social Graph」（USENIX ATC '13）
  https://www.usenix.org/conference/atc13/technical-sessions/presentation/bronson
・Marc Shapiro ほか「Conflict-free Replicated Data Types」（SSS 2011）
  https://www.cs.tufts.edu/~nr/cs257/archive/marc-shapiro/CRDTs_SSS-2011.pdf
※ 1日5億回のいいね、読み込みが書き込みの約500倍、データセンターは東京と米国の2か所、その間の往復100ミリ秒、などの数は説明のための仮定です。
※ 読み込み99.8%・書き込み0.2%、複製の遅れが計測した時間の85%で1秒未満、などの数字は2013年の TAO の論文によるもので、今の Facebook が同じ作りかどうかは確かめていません。

▼ 関連する回
Redisはなぜ1スレッドなのに速い？
フォロワー1億人の投稿はどうやって全員に届く？（ニュースフィード配信。読み込みの多さの話）

▼ クレジット
音声：Gemini TTS による合成音声

#CAP定理 #結果整合性 #システムデザイン #技術面接 #分散システム
```
