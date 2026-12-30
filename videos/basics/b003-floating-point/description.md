# 動画b003 投稿用テキスト

<!-- 状態: タイトル決定済み（2026-12-30、案3）。サムネイルはユーザーが別のサービスで作る。目次の時刻は 2026-12-29 の align（17分25秒）に合わせた。BGM はなし。山かっこは使わない -->

## タイトル（Kotaさんが案3に決定、2026-12-30）

```
0.1+0.2が0.3にならない理由 2進数・64ビット・お金の計算まで【エンジニア基礎】
```

（ほかの案：「0.1+0.2が0.30000000000000004になるのはなぜ？ 小数のずれを「分銅」で図解【エンジニア基礎】」「コンピュータは0.1を正確に持てない？ 浮動小数点数のしくみと、お金の計算で困る理由【エンジニア基礎】」）

## 概要欄

```
ブラウザのコンソールで 0.1 + 0.2 を計算すると、0.30000000000000004 と出ます。JavaScript でも Python でも同じです。コンピュータが足し算を間違えたのでしょうか？
答えは「足し算は間違えていない。足す前の 0.1 が、そもそも 0.1 ではない」です。0.1 は2進数では割り切れず、一番近い別の数で入っています。

この動画では、1g、0.5g、0.25g と半分ずつ軽くなる分銅でてんびんを使って量るたとえで、浮動小数点数のしくみを解説します。0.75g はぴったり量れるのに、0.1g はどう組み合わせても量れません。たとえで入ったあとは、0.1 を2進数に直す筆算、0.3 との目盛りの差、64ビットの中身（符号・指数・仮数）まで本物で見ます。

仕事で出会う場面（金額の計算・大きなID・表計算）と、よくあるつまずき（イコールで比べる、float から Decimal を作る、ずれがたまる）まで、質問と答えの形で進めます。

▼ 目次
0:00 0.1 + 0.2 は、なぜ 0.30000000000000004？
0:48 半分ずつの分銅で量る
3:41 0.1は2進数で割り切れない
6:43 64ビットと動く小数点
10:11 金額、ID、表計算
13:42 比べ方・作り方・積み重ね
16:42 近い数どうしの足し算

▼ 参考（公式ドキュメントは 2026年12月に確認）
・Python「Floating-Point Arithmetic: Issues and Limitations」
  https://docs.python.org/3/tutorial/floatingpoint.html
・Python「Built-in Functions」（round）
  https://docs.python.org/3/library/functions.html
・Python「decimal」
  https://docs.python.org/3/library/decimal.html
・Python「math」（isclose・fsum）
  https://docs.python.org/3/library/math.html
・MDN「Number」
  https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number
・MDN「Number.EPSILON」
  https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/EPSILON
・IEEE「754-2019 IEEE Standard for Floating-Point Arithmetic」
  https://standards.ieee.org/standard/754-2019/
・ACM「A.M. Turing Award: William Kahan」
  https://amturing.acm.org/award_recipient/kahan_1023746
・PostgreSQL「Numeric Types」
  https://www.postgresql.org/docs/18/datatype-numeric.html
・MySQL「Fixed-Point Types (Exact Value) - DECIMAL, NUMERIC」
  https://dev.mysql.com/doc/refman/8.4/en/fixed-point-types.html
・Stripe「Supported currencies」
  https://docs.stripe.com/currencies
・X「X IDs」
  https://docs.x.com/fundamentals/x-ids
・Microsoft「Floating-point arithmetic may give inaccurate results in Excel」
  https://learn.microsoft.com/en-us/troubleshoot/microsoft-365-apps/excel/floating-point-arithmetic-inaccurate-result
・米国会計検査院（GAO）「Patriot Missile Defense: Software Problem Led to System Failure at Dhahran, Saudi Arabia」（1992年）
  https://www.gao.gov/products/imtec-92-26

画面の計算結果は、Python 3.13 と Node.js 22 で実行して確かめたものです。90円の3割引きの例は、説明のために作った計算です。

#浮動小数点数 #プログラミング #エンジニア
```
