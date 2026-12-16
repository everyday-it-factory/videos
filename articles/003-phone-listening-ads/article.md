# スマホは会話を盗み聞きしている？ 話しただけの商品が広告に出る理由を、4つの仕組みに分解してみた

<!-- 状態: 原稿完成 -->

![見出し画像](figs/00_header.png)

## はじめに

ある日、友達とゲーミングチェアの話をしました。その時持っていたiPhoneはスリープ状態だったにも関わらず、次の日からゲーミングチェアに関するポストがたまに流れてくるようになりました。みなさんもこれ、経験したことありませんか？

検索した覚えもないのに、話しただけの話題が投稿や広告になって出てくる。これ、マイクで聞かれているのでは？

同じことを疑う人は多く、検証した研究や、実際に「聞いています」と言って広告を売った会社まであります。調べてみると、話した商品が出てくる理由は、マイクの仕組み、広告の手がかり、おすすめの仕組み、人間の脳のクセの4つで説明できました。

私はビッグテックで働いているソフトウェアエンジニアです。このシリーズでは、ITに関する日常の疑問を調査・解説していきます。

## 第1章　スリープ中のスマホは、何を聞いているのか

### 「Hey Siri」を待つ小さな耳

スリープ中でも、スマホのマイクは完全には止まっていません。「Hey Siri」と呼びかけると反応するのは、マイクがその言葉を待っているからです。

Appleの技術ブログによると、マイクの音は1秒あたり16,000個の数値（波形のサンプル）になり、Always On Processor（AOP）という省電力の小さなプロセッサで常に解析されています。判定は2段構え。初期のバージョンでは、1段目の5層×32ユニットの小さなニューラルネットワークが「合言葉っぽい音か」だけを見て、反応したときだけ本体側の5層×192ユニットのネットワークが確かめ直していました。本体のCPUを一日中動かすと電池がもたないので、待つ係だけを小さなチップに任せているわけです。

![図1](figs/01_wakeword.png)

### 誤作動の録音はあった

ただし、合言葉ではない音を合言葉と聞き間違える「誤検知」は起きます。Appleは、Siriが意図せず起動して会話を記録したとする集団訴訟で、2025年1月に9,500万ドルで和解しました。Googleも同じ種類の訴訟で、2026年に6,800万ドルの和解に合意しています。どちらも違法行為は認めておらず、AppleはSiriのデータを広告のプロフィール作りに使ったことはないとの声明を出しました。問われたのは「聞き間違えて録音が送られた」ことで、「ずっと盗み聞きしていた」ことではありません。

### アプリがマイクを使えば、画面に出る

では普通のアプリは？ 今のスマホでは、アプリは「マイクへのアクセスを許可しますか？」と聞いて許可をもらわない限り、マイクに触れません。使用中は、iPhone（iOS 14以降）なら画面右上にオレンジの点、Android 12以降なら緑の表示が出ます。裏でマイクを使い続ければ、目に見える証拠が残るわけです。

では、実際に「聞いていないか」を確かめた人はいるのでしょうか。

## 第2章　「本当に聞いているのか」を確かめた人たち

### 1万7千個のアプリを調べた研究

米ノースイースタン大学の研究チームは2018年、「Panoptispy」という研究で、カメラかマイクの権限を求めるAndroidアプリ17,260個を自動で操作し、音声や画像が外部に送られていないかを観察しました。

音声をこっそり送るアプリは見つかりませんでした。代わりに見つかったのは、画面のスクリーンショットや録画を、ユーザーに知らせずに外部の会社へ送るアプリです。画面にはパスワードやカード番号も映りうるため、研究チームはこちらのほうが深刻になりうると指摘しています。ただし対象はAndroidだけで、研究者たちも「聞いていないと証明した」とは言っていません。

### ペットフードの音声を3日間聞かせた実験

2019年には、モバイルセキュリティ会社のWanderaが、ペットフードのCMを1日30分流す部屋と静かな部屋にスマホを置き、3日間比べました。ペットフードの広告は出ず、通信量と電池の減り方にもほとんど差がなかったそうです。

### 一日中送ったら何GBになるか

「通信量でばれる」という話は、計算すると実感がわきます。Siriの説明にあった1秒16,000サンプルで、1サンプルを2バイトとして出してみます。

```python
raw = 16_000 * 2              # 1秒あたり 32,000バイト（無圧縮）
print(raw * 60 * 60 * 24 / 1e9)    # → 2.7648 (GB/日)

opus = 16_000 / 8             # 音声用に圧縮して16kbpsにした場合 2,000バイト/秒
print(opus * 60 * 60 * 24 / 1e6)   # → 172.8 (MB/日)
```

無圧縮なら1日に約2.8GB、音声用に強く圧縮しても約170MB。端末で文字に起こしてテキストだけ送る手もありますが、今度は音声認識を一日中動かすことになり、電池がもちません。通信量か電池のどちらかに跡が残るので、隠れて全部を聞くのは割に合わない。これが筆者の見立てです。

![図2](figs/02_audio_volume.png)

### 「聞いています」と売った会社の結末

逆に、「スマホで会話を聞いて広告に使えます」と宣伝した会社もあります。米メディア企業Cox Media Group（CMG）の「Active Listening」です。2024年に米メディアの404 Mediaが営業資料を報じると、GoogleはCMGを自社のパートナープログラムから外しました。

そして2026年5月、米連邦取引委員会（FTC）は、CMGと協力会社2社が顧客をだましていたとして、合計93万ドルで和解したと発表します。FTCの主張では、このサービスは会話を聞いておらず、実際にはほかのデータ業者から買ったメールアドレスのリストを高値で転売していただけでした。

![図3](figs/03_cmg_timeline.png)

「盗み聞きしている」と売られていたものが、盗み聞きしていなかった。では、話した商品の広告はなぜ出てくるのでしょうか。

## 第3章　マイクより安くて正確な手がかり

### 広告が選ばれるまで

SNSや検索サービスは、ユーザーごとに「キャンプに興味がありそう」といった興味のプロフィールを持っています。広告枠が空くと、一瞬のオークション（入札）で表示する広告が決まる仕組みです。カギは、プロフィールの材料になる「手がかり」のほうにあります。

![図4](figs/04_ad_pipeline.png)

いちばん大きいのは、アプリの中での自分の行動。検索した言葉、いいね、指を止めて眺めた秒数まで手がかりになります。

アプリの外の行動も届く。Instagramのヘルプによると、広告主はサイトの閲覧や購入をMetaに伝えられます。よく使われるのが「Meta Pixel」という小さなプログラムで、ネットショップのページに埋め込んでおくと、誰かがページを開いたり買い物をしたりするたびに、その情報がMetaへ送られる仕組みです。会話の前後に、その商品を一度ネットで調べていた。よくあるのは、そんなパターンだと思われます。

### 同じWi-Fiにいた相手の行動

「本当に何も調べていない」場合に出てくるのが、ネットワークの手がかりです。家のWi-Fiにつながる端末は、外から見るとどれも同じIPアドレス（インターネット上の住所のような番号）に見えます。FTCが2017年にまとめた報告書は、IPアドレスや位置情報から、別々の端末を同じ人や同じ家のものだと推測して結びつける技術を紹介しています。

![図5](figs/05_shared_wifi.png)

ここからは推測です。話した相手が会話のあとでその商品を検索し、2人が同じWi-Fiにいた。広告の仕組みが2人を「同じ家の人」として結びつけていれば、相手の興味があなたの広告に影響することはありえます。どの会社がどこまでやっているかは公開されていないので断定はできませんが、マイクを使わずに相手の行動が届く道はある、ということです。

### 自分から話しかけた言葉は使われる

最近の変化も1つ。Metaは2025年12月16日から、Meta AIとの会話（文字も音声も）を投稿や広告のおすすめに使い始めました。EU・英国・韓国は対象外で、Forbes JAPANによると、2025年10月時点ではMeta AIのアプリ自体が日本では使えませんでした。こっそり聞くのではなく、自分からAIに話した内容を告知のうえで使う。会話が広告の材料になる入り口は、むしろ正面にできていました。

広告ではない普通の投稿は、どう選ばれているのでしょうか。

## 第4章　フィードの投稿も、同じ考え方で選ばれている

### 反応を予測して並べる

Instagramは2023年に公式ブログで、表示する順番の決め方を4ステップで説明しています。候補を集め、数千種類のシグナル（判断材料）を集め、あなたの反応を予測し、並べる。予測するのは、その投稿で数秒手を止めるか、いいねするか、コメントするか、シェアするか、といった行動の確率です。

![図6](figs/06_feed_ranking.png)

### スコアは「確率×重み」の足し算

予測した確率の使い方をコードで書くと、こうなります（数字は説明用の例）。

```python
# ある投稿について「あなたがしそうな行動」の予測確率（例）
pred   = {"数秒見る": 0.60, "いいね": 0.08, "コメント": 0.01, "シェア": 0.02}
# 行動ごとの重み。重い行動ほど大きくする（例）
weight = {"数秒見る": 1,    "いいね": 5,    "コメント": 20,   "シェア": 30}

score = sum(pred[a] * weight[a] for a in pred)
print(score)   # → 1.8   この数字が大きい投稿から順に並べる
```

Instagramの説明でも、価値の高い行動ほど重く数えて並べるとされています。注目したいのは「数秒見る」が入っていること。会話で気になった商品の投稿がたまたま流れてきて、少し長く見ただけで、次から関連投稿が増えてもおかしくありません。ここでも手がかりは、マイクではなく自分の指の動きです。

それでも「話した直後に出た」という感覚は消えません。最後のピースは、人間の側にあります。

## 第5章　最後のピースは、人間の脳

### 気づいたものは、急に増えたように見える

買おうか迷っている車を、急に街で見かけるようになった。言語学者のアーノルド・ズウィッキー氏は2005年、これを「頻度錯覚（frequency illusion）」と名付けました。一度気づいた物事が、しょっちゅう起きているように感じる現象です。

仮に1日100件の広告を見ると、1か月で3,000件。その中に最近話した商品が1、2件まぎれ込むのは不思議ではありません。当たった広告は「聞かれてた！」という驚きと一緒に記憶に残り、残りの2,998件は思い出せない。これが「話したら出た」という感覚を強くしています。

![図7](figs/07_frequency_illusion.png)

### 会話と広告は、同じところから来ている

そもそも、なぜその話をしたのか。季節の商品や話題の新製品は会話のきっかけになりやすく、同時に、広告主が今まさに宣伝している商品でもあります。会話が広告を呼んだのではなく、流行という同じ原因が両方を生んでいる、という見方もできるでしょう。

## 第6章　「聞かなくても当たる」は、盗み聞きより怖いのか

ここまでの話を、盗み聞き説と並べてみます。

![図8](figs/08_compare.png)

並べてみると、盗み聞きは広告の手がかりとして割に合いません。通信量や電池、OSの表示に跡が残り、FTCの見解では、同意なくやれば違法です。しかも会話はあいまいで、「あのお店よかったね」では、どの店か、買う気があるのかまではわからない。検索や購入のほうが意図ははっきりしていて、すでにサービスの中に集まっています。わざわざマイクを使う理由がないのだと、筆者は考えています。

では安心かというと、むしろ逆かもしれません。検索、閲覧、位置、同じWi-Fiにいた人の行動、AIとの会話を組み合わせるだけで、聞かれたと錯覚するほど当たっているのですから。気にするべきなのはマイクよりも、それ以外に毎日渡している手がかりのほうでしょう。

## 自分でやってみたい人へ

広告の手がかりは、ある程度は自分で確認できます。

1. Googleの「マイアドセンター」（myadcenter.google.com）で、広告に使われている興味のカテゴリを見る
2. InstagramやFacebookの広告の右上メニューから「この広告が表示される理由」を開く
3. Metaのアカウントセンターの「他のビジネスからのアクティビティ」（Activity from other businesses）で、ほかのサイトでの行動を広告などに使うかどうかを選ぶ。ただし止められるのは「使うこと」で、企業からMetaへ情報が送られること自体は止まらない

プログラミングを少し触ったことがある人は、サイトが外に送っている通信も見てみてください。

1. パソコンのChromeでネットショップなどを開き、F12キー（MacはCommand+Option+I）で開発者ツールを開く
2. 「Network」タブを選んで、ページを再読み込みする
3. 一覧の上の検索欄に `facebook` や `google` と入れて、外部への通信を探す

日本では、2023年6月16日に施行された改正電気通信事業法の「外部送信規律」で、サイトやアプリの運営者は、利用者の情報を外部に送らせるとき、その内容などを通知・公表することになりました。「外部送信ポリシー」のようなページで送信先を公開しているサイトもあるので、実際の通信と見比べると面白いはずです。なお、筆者は法律の専門家ではありません。

マイクが気になる人は、iPhoneなら「設定」→「プライバシーとセキュリティ」→「マイク」で、マイクを使えるアプリの一覧を確認できます。

## おわりに

スマホは会話を盗み聞きしているのか。調べた範囲では、アプリがマイクで会話を聞き続けて広告に使っている証拠は見つかっていません。合言葉を待つ小さな耳や誤作動の録音はありましたが、それは盗み聞きとは別の話でした。それでも話した商品が出てくるのは、検索や閲覧、同じ場所にいた人の行動、指を止めた数秒といった、マイクよりはっきりした手がかりが集まっているから。そこに、当たった広告だけを覚えている脳のクセが重なって、「聞かれている」という感覚ができあがっていました。

少なくとも現時点では、「会話はスマホに聞かれている」というメモを相手に見せたりしなくて良さそうです。この先どうなるかわかんないですけどね～。

## 参考

- [Hey Siri: An On-device DNN-powered Voice Trigger for Apple's Personal Assistant（Apple Machine Learning Research）](https://machinelearning.apple.com/research/hey-siri)
- [Voice Trigger System for Siri（Apple Machine Learning Research）](https://machinelearning.apple.com/research/voice-trigger)
- [Our longstanding privacy commitment with Siri（Apple Newsroom, 2025年1月）](https://www.apple.com/newsroom/2025/01/our-longstanding-privacy-commitment-with-siri/)
- [Apple paying $95 million after lawsuit over 'unintended' use of Siri in devices（NBC Washington）](https://www.nbcwashington.com/news/tech/apple-settlement-95-million-payments/4064625/)
- [Google pays $68 million to settle claims its voice assistant spied on users（TechCrunch, 2026年1月）](https://techcrunch.com/2026/01/26/google-pays-68-million-to-settle-claims-its-voice-assistant-spied-on-users)
- [About the orange and green indicators in your iPhone status bar（Apple サポート）](https://support.apple.com/108331)
- [Privacy indicators（Android Open Source Project）](https://source.android.com/docs/core/permissions/privacy-indicators)
- [Panoptispy: Characterizing Audio and Video Exfiltration from Android Applications（Pan ほか, PETS 2018）](https://www.secpriv.tuwien.ac.at/fulltext/publik_278928.pdf)
- [Is your smartphone spying on you?（Northeastern Global News, 2018年7月）](https://news.northeastern.edu/2018/07/06/is-your-smartphone-spying-on-you/)
- [Is your smartphone secretly listening to you?（Help Net Security, 2019年9月 / Wanderaの実験）](https://www.helpnetsecurity.com/2019/09/09/smartphone-secretly-listening/)
- [Here's the Pitch Deck for 'Active Listening' Ad Targeting（404 Media）](https://404media.co/heres-the-pitch-deck-for-active-listening-ad-targeting/)
- [FTC to Require Cox Media Group, Two Other Firms to Pay Nearly $1 Million to Settle Charges They Deceived Customers About "Active Listening" AI-Powered Marketing Service（FTC, 2026年5月）](https://ftc.gov/news-events/news/press-releases/2026/05/ftc-require-cox-media-group-two-other-firms-pay-nearly-1-million-settle-charges-they-deceived)
- [In the Matter of CMG Media Corporation, Complaint（FTC）](https://www.ftc.gov/system/files/ftc_gov/pdf/2423029c4838cmgfinalcomplaint.pdf)
- [広告パートナーから受け取る情報について（Instagram ヘルプセンター）](https://help.instagram.com/544284327840525)
- [Cross-Device Tracking: An FTC Staff Report（FTC, 2017年1月）](https://www.ftc.gov/system/files/documents/reports/cross-device-tracking-federal-trade-commission-staff-report-january-2017/ftc_cross-device_tracking_report_1-23-17.pdf)
- [Improving Your Recommendations on Our Apps With AI at Meta（Meta, 2025年10月）](https://about.fb.com/news/2025/10/improving-your-recommendations-apps-ai-meta/)
- [Meta to use AI chats to personalize content and ads from December（Reuters / AOL）](https://www.aol.com/meta-ai-chats-personalize-content-211025597.html)
- [メタAI、ユーザーデータを広告に利用することを正式に認める（Forbes JAPAN, 2025年10月）](https://forbesjapan.com/articles/detail/83051)
- [Better Personalization and Changes to Controls for Your Activity From Other Businesses（Meta, 2026年6月）](https://about.fb.com/news/2026/06/better-personalization-and-changes-to-controls-for-your-activity-from-other-businesses/)
- [Meta Drops the Off-Platform Data Opt-Out: What Changes（Digital Applied, 2026年7月）](https://www.digitalapplied.com/blog/meta-off-platform-data-opt-out-removed-2026-advertiser-impact)
- [Instagram Ranking Explained（Instagram, 2023年5月）](https://about.instagram.com/blog/announcements/instagram-ranking-explained)
- ["Frequency illusion" in the OED（Language Log）](https://languagelog.ldc.upenn.edu/nll/?p=42180)
- [外部送信規律（総務省）](https://www.soumu.go.jp/main_sosiki/joho_tsusin/d_syohi/gaibusoushin_kiritsu.html)
