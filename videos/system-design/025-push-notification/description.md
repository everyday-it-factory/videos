# 動画025 投稿用テキスト

<!-- 状態: タイトル決定済み（2027-01-02、案1）。目次の時刻は、D組の声の音声（2027-01-02 align、15:00）に合わせた。サムネイルはKotaさんが別のサービスで作る（2026-12-23）。BGMはなし。YouTube のタイトルと概要欄には山かっこが使えないので、矢印は「→」で書く -->

## タイトル（Kotaさんが案1に決定、2027-01-02）

```
アプリを閉じていても、なぜ通知が届く？ プッシュ通知の設計（一斉送信・キュー・送り直し・二重通知）【システムデザイン面接】
```

（ほかの案：「1,000万人に一斉通知すると、発送のお知らせまで遅れる？ 列を分けて流すプッシュ通知の設計【システムデザイン面接】」「通知が2回鳴るのはなぜ？ 送り直しと目印で取りこぼしも二重も防ぐ、プッシュ通知の設計【システムデザイン面接】」）

## 概要欄

```
アプリを閉じて、スマホを机に置いておいても、「発送しました」の通知は届きます。誰が、スマホまで届けているのでしょうか？ そしてセールのお知らせは、なぜ友達と少しずれて鳴ることがあるのでしょうか？
この動画では、システムデザイン面接で設計を答える順番（要件と見積もり → 構成図 → 壊してみる → 直して、何を諦めたか言う）で、プッシュ通知の仕組みを組み立てます。
実際のお店の中は外から見えないので、「こう作れば同じ動きになる」という設計として説明します。
仮に利用者1,000万人・1人1日10通として、ふだんの量と、1,000万人への一斉の告知を見積もり、通知サービスの上限（既定で1分に60万通）で割ると約17分かかることを確かめます。
注文サーバーから通知サービスへ直接送る素朴な作りが、一斉の告知で発送の通知まで遅らせるところを見てから、「送る台を増やして直接送る」と「キューに積んで、急ぎと告知で列を分ける」を比べます。
後半は、返事が消えたときの二重通知と取りこぼし、みんなが一斉に送り直すと量がふくらむ問題を扱い、間を倍々にあけて送り直すやり方、同じ目印（collapse-id・tag）で二重をまとめるやり方、送り直さない返事と古い宛先の札の掃除まで、質問と答えの形で解説します。

▼ 目次
0:00 アプリを閉じていても、なぜ通知が届く？
0:45 1000万人に一斉に知らせる
2:28 サーバーがAppleとGoogleに頼む
3:47 一斉送信で発送の知らせが遅れる
5:36 列を分けて、ゆっくり流す
8:13 返事が消えると二重に鳴る
9:28 間をあけて、同じ目印で送り直す
13:01 発送の通知の設計を答える
14:23 分けて流し、目印で送り直す

▼ 参考
・Apple Developer Documentation「Sending notification requests to APNs」
  https://developer.apple.com/documentation/usernotifications/sending-notification-requests-to-apns
・Apple Developer Documentation「Handling notification responses from APNs」
  https://developer.apple.com/documentation/usernotifications/handling-notification-responses-from-apns
・Firebase「FCM architectural overview」
  https://firebase.google.com/docs/cloud-messaging/fcm-architecture
・Firebase「FCM Throttling and Quotas」
  https://firebase.google.com/docs/cloud-messaging/throttling-and-quotas
・Firebase「Best practices when sending FCM messages at scale」
  https://firebase.google.com/docs/cloud-messaging/scale-fcm
・Firebase「Best practices for FCM registration token management」
  https://firebase.google.com/docs/cloud-messaging/manage-tokens
・Firebase「Non-collapsible and collapsible messages」
  https://firebase.google.com/docs/cloud-messaging/customize-messages/collapsible-message-types
・Firebase Admin SDK（Node.js）リファレンス「AndroidNotification」
  https://firebase.google.com/docs/reference/admin/node/firebase-admin.messaging.androidnotification

▼ 関連する動画
・注文メールが少し遅れて届くのはなぜ？ システムデザイン面接で聞かれるメッセージキューと非同期処理の設計【図解】
・決済ボタンを2回押しても、なぜ2回引かれない？ システムデザイン面接で聞かれる冪等性と冪等キーの設計【図解】

#システムデザイン #システムデザイン面接 #プッシュ通知 #メッセージキュー #分散システム
```
