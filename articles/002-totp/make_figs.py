"""記事002「二段階認証の6桁は、なぜ通信なしでサーバーと一致するのか？」の図を作る。

使い方（リポジトリのルートで）:
    python articles/002-totp/make_figs.py
→ 同じフォルダの figs/ にPNGが書き出される。書き出したら全部開いて確認すること。
"""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1] / "tools"))
from figkit import INK, GRAY, LINE, ACC, ACC_T, BLUE, BLUE_T, ARROW_DEFS, sbox, render  # noqa: E402

figs = {}

# ---------------------------------------------------------------- 見出し画像（1280x670）
bg_codes = " ".join(["538569", "872921", "287082", "755224", "359152", "969429", "094287", "295205"] * 12)
figs["00_header"] = f"""
<div class="fig" style="width:1280px;height:670px;padding:0;position:relative;overflow:hidden;background:#FFF8F3;">
  <div class="mono" style="position:absolute;inset:0;font-size:34px;line-height:1.9;color:#F3D9CC;letter-spacing:8px;padding:20px 30px;word-break:break-all;">{bg_codes}</div>
  <div style="position:absolute;left:90px;top:140px;width:1100px;background:#fff;border-radius:28px;padding:56px 64px;border:2px solid #F0C9B8;">
    <div style="font-size:26px;color:{ACC};font-weight:700;margin-bottom:14px;">IT 身近な疑問</div>
    <div style="font-size:54px;font-weight:700;line-height:1.4;">二段階認証の6桁は、なぜ<br>通信なしでサーバーと一致するのか</div>
    <div style="font-size:28px;color:{GRAY};margin-top:22px;">秘密鍵 ・ 30秒ごとの番号 ・ HMAC</div>
  </div>
</div>"""


# ---------------------------------------------------------------- 図1 2種類の6桁
def actor(name, sub, hl=False):
    border = f"3px solid {ACC}" if hl else f"2px solid {LINE}"
    bg = ACC_T if hl else "#fff"
    return f"""<div style="width:190px;border:{border};background:{bg};border-radius:14px;padding:14px 10px;text-align:center;">
      <div style="font-size:22px;font-weight:700;">{name}</div>
      <div style="font-size:16px;color:{GRAY};margin-top:6px;line-height:1.5;">{sub}</div></div>"""


def link(label, color, dashed=False):
    line = f"border-top:3px {'dashed' if dashed else 'solid'} {color};"
    head = "" if dashed else f'<div style="position:absolute;right:-2px;top:-9px;width:0;height:0;border-left:14px solid {color};border-top:8px solid transparent;border-bottom:8px solid transparent;"></div>'
    return f"""<div style="flex:1;padding:0 12px;text-align:center;">
      <div style="font-size:17px;font-weight:700;color:{color};margin-bottom:10px;">{label}</div>
      <div style="position:relative;{line}">{head}</div></div>"""


def kind_panel(tag, tagc, left, mid, right, note):
    return f"""<div style="border:2px solid {LINE};border-radius:16px;padding:18px 22px 20px;margin-bottom:18px;">
      <div style="font-size:20px;font-weight:700;color:{tagc};margin-bottom:14px;">{tag}</div>
      <div style="display:flex;align-items:center;">{left}{mid}{right}</div>
      <div style="font-size:17px;color:#4B5563;margin-top:14px;line-height:1.6;">{note}</div></div>"""


figs["01_two_kinds"] = f"""
<div class="fig">
  <div class="title">同じ6桁でも、<br>「届くもの」と「作られるもの」がある</div>
  <div class="sub">「通信していない」が当てはまるのは、認証アプリのほうだけ</div>
  {kind_panel("SMS・メールの6桁", GRAY,
              actor("サーバー", "6桁を作って<br>記録しておく"),
              link("毎回、送信する", GRAY),
              actor("スマホ", "届いた6桁を<br>見るだけ"),
              "ログインのたびに、サーバーからスマホへ6桁が送られてくる")}
  {kind_panel("認証アプリの6桁", ACC,
              actor("サーバー", "自分でも<br>6桁を計算する", True),
              link("毎回の通信はなし", ACC, dashed=True),
              actor("スマホ", "アプリが<br>6桁を計算する", True),
              "スマホとサーバーが、それぞれ別々に同じ6桁を計算している")}
</div>"""


# ---------------------------------------------------------------- 図2 QRコードの中身
def uri_row(code, label, desc, hl=False):
    border = f"3px solid {ACC}" if hl else f"2px solid {LINE}"
    bg = ACC_T if hl else "#F9FAFB"
    color = "#9A3412" if hl else INK
    return f"""<div style="display:flex;align-items:center;gap:18px;margin-bottom:12px;">
      <div class="mono" style="width:390px;border:{border};background:{bg};border-radius:10px;padding:12px 16px;font-size:20px;font-weight:700;color:{color};word-break:break-all;">{code}</div>
      <div style="flex:1;"><div style="font-size:20px;font-weight:700;">{label}</div>
        <div style="font-size:16px;color:{GRAY};margin-top:2px;">{desc}</div></div></div>"""


figs["02_qr_contents"] = f"""
<div class="fig">
  <div class="title">QRコードの中身は、<br>秘密鍵が入った1行の文字列</div>
  <div class="sub">Googleの形式（Key Uri Format）の例を、部分ごとに分けたもの</div>
  {uri_row("otpauth://", "形式の名前", "認証アプリに渡す情報だという印")}
  {uri_row("totp", "方式", "時刻をもとにした使い捨てパスワード")}
  {uri_row("Example:alice@google.com", "どのアカウントか", "サービス名とアカウント名")}
  {uri_row("secret=JBSWY3DPEHPK3PXP", "秘密鍵（合言葉）", "スマホとサーバーだけが知る値", True)}
  {uri_row("issuer=Example", "サービス名", "アプリの一覧に表示される名前")}
  <div class="note">※ 実際には1行につながっています。秘密鍵の値は説明用の例です</div>
</div>"""

# ---------------------------------------------------------------- 図3 登録の1回と毎回
figs["03_setup_vs_every_time"] = f"""
<div class="fig">
  <div class="title">鍵を渡すのは最初の1回だけ。<br>あとはスマホとサーバーは連絡しない</div>
  <div class="sub">ログインのときにネットを流れるのは、人が打ち込んだ6桁だけ</div>
  <svg width="712" height="470" viewBox="-4 -2 720 474">{ARROW_DEFS}
    <text x="0" y="22" font-size="20" font-weight="700" fill="{ACC}">① 登録のとき（最初の1回だけ）</text>
    {sbox(0, 44, 250, 100, "サーバー", "秘密鍵を作って保存")}
    {sbox(462, 44, 250, 100, "スマホ", "秘密鍵を保存")}
    <path d="M254 94H456" fill="none" stroke="{ACC}" stroke-width="3" marker-end="url(#ahA)"/>
    <text x="355" y="82" text-anchor="middle" font-size="17" font-weight="700" fill="{ACC}">QRコードで渡す</text>

    <line x1="0" y1="190" x2="712" y2="190" stroke="{LINE}" stroke-width="2" stroke-dasharray="6 6"/>

    <text x="0" y="234" font-size="20" font-weight="700" fill="{INK}">② ログインのたび</text>
    {sbox(0, 256, 210, 100, "スマホ", "鍵＋時刻で6桁を計算", True)}
    {sbox(251, 256, 210, 100, "人", "6桁を見て打ち込む")}
    {sbox(502, 256, 210, 100, "サーバー", "同じ計算をして比べる", True)}
    <g fill="none" stroke="{GRAY}" stroke-width="2.5">
      <path d="M214 306H245" marker-end="url(#ah)"/>
      <path d="M465 306H496" marker-end="url(#ah)"/>
    </g>
    <path d="M105 360V420H607V360" fill="none" stroke="{GRAY}" stroke-width="2.5" stroke-dasharray="7 6"/>
    <rect x="196" y="401" width="320" height="40" rx="20" fill="#fff" stroke="{GRAY}" stroke-width="2"/>
    <text x="356" y="428" text-anchor="middle" font-size="18" font-weight="700" fill="{GRAY}">スマホ⇔サーバーの通信なし</text>
  </svg>
</div>"""


# ---------------------------------------------------------------- 図4 30秒ごとの番号
def step_cell(no, hl=False):
    border = f"3px solid {ACC}" if hl else f"2px solid {LINE}"
    bg = ACC_T if hl else "#fff"
    return f"""<div style="flex:1;border:{border};background:{bg};border-radius:10px;padding:14px 0;text-align:center;">
      <div style="font-size:15px;color:{GRAY};">番号</div>
      <div class="mono" style="font-size:21px;font-weight:700;color:{'#9A3412' if hl else INK};">{no}</div></div>"""


ticks = ["…820", "…850", "…880", "…910", "…940"]
figs["04_time_steps"] = f"""
<div class="fig">
  <div class="title">Unix時間を30で割って切り捨てると<br>30秒ごとに1つ進む「番号」になる</div>
  <div class="sub">時計が合っていれば、スマホでもサーバーでも同じ番号になる</div>
  <div style="position:relative;padding:0 0 0 0;">
    <div style="display:flex;gap:6px;">
      {"".join(f'<div class="mono" style="flex:1;font-size:15px;color:{GRAY};">{t}</div>' for t in ticks[:4])}
    </div>
    <div style="display:flex;gap:6px;margin-top:6px;">
      {step_cell("59865494")}{step_cell("59865495", True)}{step_cell("59865496")}{step_cell("59865497")}
    </div>
    <div style="position:absolute;left:{179.5 + 58 - 8}px;top:118px;font-size:18px;font-weight:700;color:{INK};">▲ 今（…860）</div>
  </div>
  <div style="margin-top:44px;background:#F9FAFB;border-radius:12px;padding:18px 22px;font-size:19px;line-height:1.8;">
    今のUnix時間 <span class="mono"><b>1795964860</b></span> 秒（2026年11月30日ごろ）<br>
    <span class="mono">1795964860 ÷ 30 = 59865495.33…</span> → 切り捨てて <b class="accent mono">59865495</b>
  </div>
  <div class="note">※ 上の目盛りは各番号が始まるUnix時間（下3桁だけ表示）。どの番号も30秒間続く</div>
</div>"""

# ---------------------------------------------------------------- 図5 HMACで混ぜて6桁へ
figs["05_hmac_pipeline"] = f"""
<div class="fig">
  <div class="title">秘密鍵と番号をHMACで混ぜ、<br>20バイトを6桁に縮める</div>
  <div class="sub">同じ材料なら、誰が計算しても同じ6桁になる</div>
  <svg width="712" height="520" viewBox="-4 -2 720 524">{ARROW_DEFS}
    {sbox(0, 0, 320, 100, "秘密鍵", "スマホとサーバーだけが知っている")}
    {sbox(392, 0, 320, 100, "30秒ごとの番号", "時計があれば誰でも計算できる")}
    <g fill="none" stroke="{GRAY}" stroke-width="2.5">
      <path d="M160 104V140H346V166" marker-end="url(#ah)"/>
      <path d="M552 104V140H366V166" marker-end="url(#ah)"/>
    </g>
    {sbox(196, 172, 320, 100, "HMAC-SHA1", "鍵つきのミキサー。元には戻せない", True)}
    <path d="M356 276V306" fill="none" stroke="{GRAY}" stroke-width="2.5" marker-end="url(#ah)"/>
    <text x="376" y="298" font-size="17" fill="{GRAY}">20バイトの結果</text>
    <rect x="46" y="312" width="620" height="64" rx="12" fill="#F9FAFB" stroke="{LINE}" stroke-width="2"/>
    <text x="356" y="352" text-anchor="middle" class="mono" font-family="'DejaVu Sans Mono', monospace" font-size="19" fill="{INK}">1f 86 98 69 0e 02 ca 16 61 85 50 ef 7f 19 … 5a</text>
    <path d="M356 380V410" fill="none" stroke="{GRAY}" stroke-width="2.5" marker-end="url(#ah)"/>
    <text x="376" y="402" font-size="17" fill="{GRAY}">動的切り詰め（図6）</text>
    <rect x="236" y="416" width="240" height="84" rx="14" fill="{ACC}"/>
    <text x="356" y="473" text-anchor="middle" font-family="'DejaVu Sans Mono', monospace" font-size="42" font-weight="700" fill="#fff" letter-spacing="4">872921</text>
  </svg>
  <div class="note">※ バイト列と6桁は RFC 4226 の計算例の値</div>
</div>"""

# ---------------------------------------------------------------- 図6 動的切り詰め
hmac_bytes = "1f 86 98 69 0e 02 ca 16 61 85 50 ef 7f 19 da 8e 94 5b 55 5a".split()


def byte_cell(i, b):
    if i == 19:
        style = f"border:3px solid {BLUE};background:{BLUE_T};color:#1E4E7E;"
    elif 10 <= i <= 13:
        style = f"border:3px solid {ACC};background:{ACC_T};color:#9A3412;"
    else:
        style = f"border:2px solid {LINE};background:#fff;color:{GRAY};"
    return f"""<div style="width:31px;text-align:center;">
      <div class="mono" style="{style}border-radius:6px;padding:8px 0;font-size:15px;font-weight:700;">{b}</div>
      <div class="mono" style="font-size:12px;color:{GRAY};margin-top:4px;">{i}</div></div>"""


def trunc_step(n, text, sub):
    return f"""<div style="display:flex;gap:14px;align-items:flex-start;margin-top:16px;">
      <div style="width:32px;height:32px;border-radius:50%;background:{INK};color:#fff;font-size:17px;font-weight:700;display:flex;align-items:center;justify-content:center;flex-shrink:0;">{n}</div>
      <div><div style="font-size:19px;font-weight:700;line-height:1.5;">{text}</div>
        <div style="font-size:16px;color:{GRAY};margin-top:2px;line-height:1.5;">{sub}</div></div></div>"""


figs["06_truncation"] = f"""
<div class="fig">
  <div class="title">取り出す場所は、<br>HMACの結果の「最後のバイト」が決める</div>
  <div class="sub">RFC 4226 の計算例で、20バイトから6桁を取り出す手順</div>
  <div style="display:flex;gap:2px;justify-content:space-between;">
    {"".join(byte_cell(i, b) for i, b in enumerate(hmac_bytes))}
  </div>
  <div style="font-size:14px;color:{GRAY};margin-top:6px;text-align:right;">下の数字は0から数えた位置</div>
  {trunc_step(1, "最後のバイト <span class='mono' style='color:#1E4E7E;'>5a</span> の下4ビットを見る", "16進数の a ＝ 10。これを「取り出し始める位置」に使う")}
  {trunc_step(2, "10番目から4バイト <span class='mono accent'>50 ef 7f 19</span> を取り出す", "1つの整数として読むと 1,357,872,921（先頭の1ビットは0にする）")}
  {trunc_step(3, "100万で割った余り → <span class='mono accent' style='font-size:24px;'>872921</span>", "10の6乗で割った余りなので、ちょうど6桁以内になる")}
</div>"""


# ---------------------------------------------------------------- 図7 許容ウィンドウ
def win_cell(label, state):
    if state == "now":
        style = f"border:3px solid {ACC};background:{ACC};color:#fff;"
    elif state == "ok":
        style = f"border:3px solid {ACC};background:{ACC_T};color:#9A3412;"
    else:
        style = f"border:2px dashed {LINE};background:#fff;color:#9CA3AF;"
    return f"""<div style="flex:1;{style}border-radius:12px;padding:16px 0;text-align:center;">
      <div style="font-size:21px;font-weight:700;">{label}</div></div>"""


figs["07_window"] = f"""
<div class="fig">
  <div class="title">サーバーは、前後の番号の6桁も<br>受け付けることがある</div>
  <div class="sub">時計のずれと通信の遅れを、30秒単位で大目に見る</div>
  <div style="display:flex;gap:10px;">
    {win_cell("2つ前", "ng")}{win_cell("1つ前", "ok")}{win_cell("今の番号", "now")}{win_cell("1つ後", "ok")}{win_cell("2つ後", "ng")}
  </div>
  <div style="display:flex;gap:10px;margin-top:10px;font-size:16px;text-align:center;">
    <div style="flex:1;color:#9CA3AF;">受け付けない</div>
    <div style="flex:3;color:{ACC};font-weight:700;border-top:3px solid {ACC};padding-top:8px;">この3つの番号の6桁なら通す（約90秒ぶん）</div>
    <div style="flex:1;color:#9CA3AF;">受け付けない</div>
  </div>
  <div style="margin-top:28px;background:#F9FAFB;border-radius:12px;padding:18px 22px;font-size:18px;line-height:1.7;">
    6桁が切り替わる直前に打ち込んでも、届いたときにサーバーの番号が<br>1つ進んでいれば「1つ前」として通る。一度通った6桁は二度と通さない。
  </div>
  <div class="note">※ RFC 6238 の推奨は「遅れとして前の番号を1つまで」。前後いくつ認めるかは実装次第</div>
</div>"""


# ---------------------------------------------------------------- 図8 同じ計算を2か所で
def calc_col(name):
    def row(t, s, hl=False):
        border = f"3px solid {ACC}" if hl else f"2px solid {LINE}"
        bg = ACC_T if hl else "#fff"
        return f"""<div style="border:{border};background:{bg};border-radius:12px;padding:10px 14px;text-align:center;">
          <div style="font-size:19px;font-weight:700;">{t}</div><div style="font-size:15px;color:{GRAY};margin-top:2px;">{s}</div></div>"""
    down = f'<div style="text-align:center;font-size:22px;color:{GRAY};line-height:1.3;">↓</div>'
    return f"""<div style="width:280px;">
      <div style="font-size:24px;font-weight:700;text-align:center;margin-bottom:12px;">{name}</div>
      {row("秘密鍵", "登録のときに分け合ったもの")}
      <div style="text-align:center;font-size:20px;color:{GRAY};line-height:1.4;">＋</div>
      {row("今の30秒番号", "自分の時計から計算")}
      {down}{row("HMAC → 切り詰め", "第4章の10行のコード")}
      {down}
      <div class="mono" style="background:{ACC};color:#fff;border-radius:12px;padding:10px 0;text-align:center;font-size:32px;font-weight:700;letter-spacing:4px;">538569</div>
    </div>"""


figs["08_same_calculation"] = f"""
<div class="fig">
  <div class="title">TOTPの正体は、<br>離れた2か所で同じ計算をしているだけ</div>
  <div class="sub">材料とレシピが同じだから、連絡しなくても同じ6桁になる</div>
  <div style="display:flex;justify-content:space-between;align-items:stretch;">
    {calc_col("スマホ")}
    <div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;">
      <div style="height:220px;border-left:3px dashed {LINE};"></div>
      <div style="font-size:17px;font-weight:700;color:{GRAY};margin:10px 0;text-align:center;line-height:1.5;">通信<br>なし</div>
      <div style="height:120px;border-left:3px dashed {LINE};"></div>
    </div>
    {calc_col("サーバー")}
  </div>
  <div style="margin-top:20px;text-align:center;font-size:20px;font-weight:700;">人が打ち込んだ6桁と、サーバーの6桁が同じなら<span class="accent">ログイン成功</span></div>
  <div class="note">※ 6桁の数字は説明用の例です</div>
</div>"""

# ---------------------------------------------------------------- 図9 リアルタイムフィッシング
figs["09_relay_phishing"] = f"""
<div class="fig">
  <div class="title">6桁は、打ち込む先が本物かどうかを<br>確かめてくれない</div>
  <div class="sub">偽サイトに入れた6桁を、犯人が30秒以内に本物へ打ち込む</div>
  <svg width="712" height="300" viewBox="-4 -2 720 304">{ARROW_DEFS}
    {sbox(0, 90, 200, 110, "利用者", "偽物と気づかない")}
    {sbox(256, 90, 200, 110, "偽サイト", "犯人が用意した画面", True)}
    {sbox(512, 90, 200, 110, "本物のサイト", "6桁は正しいので通す")}
    <path d="M204 145H250" fill="none" stroke="{GRAY}" stroke-width="2.5" marker-end="url(#ah)"/>
    <path d="M460 145H506" fill="none" stroke="{ACC}" stroke-width="3" marker-end="url(#ahA)"/>
    <text x="100" y="40" text-anchor="middle" font-size="18" font-weight="700" fill="{INK}">① ID・パスワード・</text>
    <text x="100" y="66" text-anchor="middle" font-size="18" font-weight="700" fill="{INK}">6桁を入力</text>
    <text x="484" y="40" text-anchor="middle" font-size="18" font-weight="700" fill="{ACC}">② すぐに同じものを</text>
    <text x="484" y="66" text-anchor="middle" font-size="18" font-weight="700" fill="{ACC}">本物に入力</text>
    <text x="612" y="242" text-anchor="middle" font-size="18" font-weight="700" fill="{ACC}">③ 犯人がログイン</text>
  </svg>
  <div style="background:#F9FAFB;border-radius:12px;padding:18px 22px;font-size:18px;line-height:1.7;">
    スマホは通信していないので、利用者がどの画面を見ているかを知らない。<br>
    6桁が正しいかどうかしか、サーバーにはわからない。
  </div>
</div>"""

if __name__ == "__main__":
    render(figs, HERE / "figs")
