"""記事004「AIは、間違いを指摘されても1ミリも反省していない」の図を作る。

使い方（リポジトリのルートで）:
    python articles/004-stateless-ai/make_figs.py
→ 同じフォルダの figs/ にPNGが書き出される。書き出したら全部開いて確認すること。
"""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1] / "tools"))
from figkit import INK, GRAY, LINE, ACC, ACC_T, BLUE, BLUE_T, ARROW_DEFS, sbox, render  # noqa: E402

figs = {}


# ---------------------------------------------------------------- 共通部品
def bubble(who, text, new=False):
    """会話の吹き出し1つ。new=True は「今回新しく足した分」として強調色にする。"""
    if who == "あなた":
        bg, border, align = ("#fff", ACC, "flex-end") if new else ("#F3F4F6", "#E5E7EB", "flex-end")
    else:
        bg, border, align = ("#fff", ACC, "flex-start") if new else ("#F3F4F6", "#E5E7EB", "flex-start")
    color = INK if new else "#6B7280"
    bw = 3 if new else 2
    return f"""<div style="display:flex;justify-content:{align};margin-bottom:8px;">
      <div style="max-width:190px;background:{bg};border:{bw}px solid {border};border-radius:12px;padding:7px 11px;">
        <div style="font-size:12px;font-weight:700;color:{GRAY};">{who}</div>
        <div style="font-size:15px;line-height:1.45;color:{color};">{text}</div></div></div>"""


def crow(label, left, right):
    """比較表の1行（表は note に貼れないので図にする）。"""
    return f"""<div style="display:grid;grid-template-columns:118px 1fr 1fr;gap:10px;margin-bottom:10px;">
      <div style="display:flex;align-items:center;font-size:18px;font-weight:700;color:{GRAY};line-height:1.4;">{label}</div>
      <div style="border:2px solid {LINE};background:#fff;border-radius:10px;padding:12px 14px;font-size:17px;line-height:1.55;">{left}</div>
      <div style="border:2px solid {ACC};background:{ACC_T};border-radius:10px;padding:12px 14px;font-size:17px;line-height:1.55;">{right}</div></div>"""


# ---------------------------------------------------------------- 見出し画像（1280x670）
bg_bubbles = ""
for i, (x, y, w) in enumerate([(40, 40, 260), (980, 60, 240), (60, 520, 300), (900, 540, 330),
                                (420, 20, 200), (700, 590, 220), (1100, 300, 150), (20, 280, 140)]):
    bg_bubbles += (f'<div style="position:absolute;left:{x}px;top:{y}px;width:{w}px;height:56px;'
                   f'background:#F7DCCF;border-radius:28px;"></div>')

figs["00_header"] = f"""
<div class="fig" style="width:1280px;height:670px;padding:0;position:relative;overflow:hidden;background:#FFF8F3;">
  {bg_bubbles}
  <div style="position:absolute;left:90px;top:130px;width:1100px;background:#fff;border-radius:28px;padding:52px 64px;border:2px solid #F0C9B8;">
    <div style="font-size:26px;color:{ACC};font-weight:700;margin-bottom:14px;">IT 身近な疑問</div>
    <div style="font-size:52px;font-weight:700;line-height:1.4;">AIは、間違いを指摘されても<br>1ミリも反省していない</div>
    <div style="font-size:30px;color:{INK};margin-top:18px;font-weight:700;">それでも「さっきの」が通じる仕組み</div>
    <div style="font-size:26px;color:{GRAY};margin-top:14px;">ステートレス ・ 会話の履歴 ・ 振り分け ・ キャッシュ</div>
  </div>
</div>"""

# ---------------------------------------------------------------- 図1 モデルは関数
def call_row(label, inp, out):
    return f"""
    <div style="display:flex;align-items:center;gap:12px;">
      <div style="width:70px;font-size:19px;font-weight:700;color:{GRAY};">{label}</div>
      <div style="flex:1.35;border:2px solid {LINE};border-radius:12px;padding:12px 14px;font-size:17px;line-height:1.5;">
        <div style="font-size:14px;color:{GRAY};font-weight:700;">入力</div>{inp}</div>
      <div style="font-size:28px;color:{GRAY};">→</div>
      <div style="width:150px;border:3px solid {ACC};background:{ACC_T};border-radius:12px;padding:12px;text-align:center;">
        <div style="font-size:20px;font-weight:700;">モデル</div>
        <div style="font-size:14px;color:#4B5563;">中身は変わらない</div></div>
      <div style="font-size:28px;color:{GRAY};">→</div>
      <div style="flex:0.9;border:2px solid {LINE};border-radius:12px;padding:12px 14px;font-size:17px;line-height:1.5;">
        <div style="font-size:14px;color:{GRAY};font-weight:700;">出力</div>{out}</div>
    </div>"""

figs["01_function"] = f"""
<div class="fig">
  <div class="title">モデルは呼ばれるたびに<br>はじめから読んで、答えて、忘れる</div>
  <div class="sub">1回目と2回目の呼び出しは、モデルの中ではつながっていない</div>
  {call_row("1回目", "日本で一番高い山は？", "富士山です。")}
  <div style="display:flex;align-items:center;gap:14px;margin:14px 0 14px 82px;">
    <div style="flex:1;border-top:3px dashed {LINE};"></div>
    <div style="font-size:18px;font-weight:700;color:{ACC};">ここで覚えていることは何もない</div>
    <div style="flex:1;border-top:3px dashed {LINE};"></div>
  </div>
  {call_row("2回目", "じゃあ2番目は？", "<span style='color:" + ACC + ";font-weight:700;'>何の2番目？</span>")}
  <div class="note">※ 2回目に「じゃあ2番目は？」だけを渡すと、モデルには何の話かわからない</div>
</div>"""

# ---------------------------------------------------------------- 図2 雪だるま式の履歴
def req_col(title, items):
    inner = "".join(bubble(*it) for it in items)
    return f"""<div style="flex:1;border:2px solid {LINE};border-radius:14px;padding:12px 12px 6px;">
      <div style="font-size:18px;font-weight:700;margin-bottom:10px;text-align:center;">{title}</div>{inner}</div>"""

q1 = ("あなた", "日本で一番高い山は？")
a1 = ("AI", "富士山です。")
q2 = ("あなた", "じゃあ2番目は？")
a2 = ("AI", "槍ヶ岳です。")
q3 = ("あなた", "違うよ。北岳では？")
figs["02_snowball"] = f"""
<div class="fig">
  <div class="title">「さっきの」が通じるのは<br>毎回、会話を全部送り直しているから</div>
  <div class="sub">モデルに届く中身。<span class="accent">枠が色つき</span>が今回足した分、灰色は前に送った分</div>
  <div style="display:flex;gap:12px;align-items:flex-start;">
    {req_col("1回目に送る", [(*q1, True)])}
    {req_col("2回目に送る", [q1, a1, (*q2, True)])}
    {req_col("3回目に送る", [q1, a1, q2, a2, (*q3, True)])}
  </div>
  <div class="note">※ AIが自分で言った答えも、こちらから送り返している。<br>3回目の指摘は、この5つをまとめて読んでから答えが作られる</div>
</div>"""

# ---------------------------------------------------------------- 図3 読ませる量の増え方
bars3 = ""
for k in range(1, 11):
    h = 26 * k
    color = ACC if k == 10 else "#F3C2B0"
    bars3 += f"""<div style="display:flex;flex-direction:column;align-items:center;justify-content:flex-end;width:50px;">
      <div style="font-size:13px;color:{GRAY};margin-bottom:4px;">{500 * k:,}</div>
      <div style="width:40px;height:{h}px;background:{color};border-radius:6px 6px 0 0;"></div>
      <div style="font-size:15px;font-weight:700;margin-top:6px;">{k}</div></div>"""

figs["03_token_growth"] = f"""
<div class="fig">
  <div class="title">会話が長くなるほど<br>1回に読ませる量が増えていく</div>
  <div class="sub">1往復で500トークンずつ増えると仮定したときの、各回のリクエストの大きさ</div>
  <div style="display:flex;gap:16px;align-items:flex-end;">
    <div style="display:flex;gap:16px;align-items:flex-end;border-bottom:2px solid {LINE};padding-bottom:0;">{bars3}</div>
  </div>
  <div style="font-size:15px;color:{GRAY};margin-top:6px;">↑ 何回目のリクエストか（棒の上の数字はトークン数）</div>
  <div style="margin-top:20px;display:grid;grid-template-columns:1fr 1fr;gap:14px;">
    <div style="border:2px solid {LINE};border-radius:12px;padding:14px 18px;">
      <div style="font-size:16px;color:{GRAY};font-weight:700;">10往復した会話の長さ</div>
      <div style="font-size:30px;font-weight:700;">5,000 トークン</div></div>
    <div style="border:3px solid {ACC};background:{ACC_T};border-radius:12px;padding:14px 18px;">
      <div style="font-size:16px;color:{ACC};font-weight:700;">モデルが読んだ量の合計</div>
      <div style="font-size:30px;font-weight:700;">27,500 トークン</div></div>
  </div>
  <div class="note">※ 説明用の仮定。27,500 ＝ 500 ×（1＋2＋…＋10）</div>
</div>"""

# ---------------------------------------------------------------- 図4 振り分け
figs["04_load_balancer"] = f"""
<div class="fig">
  <div class="title">2通目を受け取るサーバーは<br>1通目と同じとは限らない</div>
  <div class="sub">受付が履歴を台帳から取り出し、空いているサーバーに回す</div>
  <svg width="712" height="400" viewBox="-4 -2 720 404">{ARROW_DEFS}
    {sbox(0, 140, 140, 110, "あなた", "メッセージ")}
    {sbox(176, 140, 170, 110, "受付", "履歴を付け足す")}
    <rect x="186" y="300" width="150" height="80" rx="12" fill="#F9FAFB" stroke="{LINE}" stroke-width="2"/>
    <text x="261" y="334" text-anchor="middle" font-size="19" font-weight="700" fill="{INK}">会話の台帳</text>
    <text x="261" y="362" text-anchor="middle" font-size="15" fill="{GRAY}">（データベース）</text>
    {sbox(382, 140, 140, 110, "振り分け", "空きを見る")}
    {sbox(572, 0, 140, 100, "サーバーA", "1通目を担当")}
    {sbox(572, 145, 140, 100, "サーバーB", "")}
    {sbox(572, 290, 140, 100, "サーバーC", "2通目を担当", True)}
    <g fill="none" stroke-width="2.5">
      <path d="M142 195H170" stroke="{GRAY}" marker-end="url(#ah)"/>
      <path d="M261 252V294" stroke="{GRAY}" marker-start="url(#ah)" marker-end="url(#ah)"/>
      <path d="M348 195H376" stroke="{GRAY}" marker-end="url(#ah)"/>
      <path d="M524 175H544V50H566" stroke="{GRAY}" stroke-dasharray="7 6" marker-end="url(#ah)"/>
      <path d="M524 215H544V340H566" stroke="{ACC}" marker-end="url(#ahA)"/>
    </g>
    <text x="534" y="118" text-anchor="end" font-size="17" fill="{GRAY}">1通目</text>
    <text x="534" y="285" text-anchor="end" font-size="17" font-weight="700" fill="{ACC}">2通目</text>
  </svg>
  <div class="note">※ ChatGPTの内部構成は公開されていない。公開APIのドキュメントをもとにした模式図</div>
</div>"""

# ---------------------------------------------------------------- 図5 ステートフルとステートレス
figs["05_stateful_vs_stateless"] = f"""
<div class="fig">
  <div class="title">履歴を毎回渡すから<br>担当者が誰でもかまわない</div>
  <div class="sub">コールセンターに置き換えると</div>
  <div style="display:grid;grid-template-columns:118px 1fr 1fr;gap:10px;margin-bottom:10px;">
    <div></div>
    <div style="text-align:center;font-size:19px;font-weight:700;color:{GRAY};line-height:1.4;">専属の担当者<br><span style="font-size:15px;">（ステートフル）</span></div>
    <div style="text-align:center;font-size:19px;font-weight:700;color:{ACC};line-height:1.4;">毎回、履歴を渡す<br><span style="font-size:15px;">（ステートレス）</span></div>
  </div>
  {crow("記録の<br>ありか", "担当者の頭の中", "台帳。毎回まるごと<br>担当者に渡す")}
  {crow("混んで<br>いたら", "その担当者が<br>空くまで待つ", "空いている人に回せる")}
  {crow("担当が<br>倒れたら", "それまでの話が消える", "別の人がすぐ続きを<br>引き受ける")}
  {crow("人を<br>増やすとき", "今のお客さんは<br>新人に移せない", "足せばすぐ戦力になる")}
  {crow("弱み", "担当者に頼りきり", "毎回、全部を<br>読み直すので重い")}
</div>"""

# ---------------------------------------------------------------- 図6 KVキャッシュの大きさ
def hbar(label, value_txt, width_px, color):
    return f"""<div style="margin-bottom:20px;">
      <div style="font-size:18px;font-weight:700;margin-bottom:6px;">{label}</div>
      <div style="display:flex;align-items:center;gap:14px;">
        <div style="width:{max(width_px, 4)}px;height:32px;background:{color};border-radius:6px;"></div>
        <div style="font-size:23px;font-weight:700;">{value_txt}</div></div></div>"""

figs["06_kv_cache_size"] = f"""
<div class="fig">
  <div class="title">読んだ途中のメモ（KVキャッシュ）は<br>1トークンで約800KB</div>
  <div class="sub">130億パラメータのモデル（OPT-13B）の場合</div>
  <div style="border:2px solid {LINE};border-radius:12px;padding:16px 20px;margin-bottom:26px;">
    <div style="font-size:16px;color:{GRAY};font-weight:700;margin-bottom:8px;">1トークンあたりの大きさ</div>
    <div style="font-size:20px;line-height:1.9;">
      <b>2</b> <span style="color:{GRAY};font-size:16px;">（KとVの2種類）</span> ×
      <b>5,120</b> <span style="color:{GRAY};font-size:16px;">（1トークンを表す数値の個数）</span><br>
      × <b>40</b> <span style="color:{GRAY};font-size:16px;">（層の数）</span> ×
      <b>2バイト</b> <span style="color:{GRAY};font-size:16px;">（数値1個の大きさ）</span>
      ＝ <b class="accent">819,200バイト ≒ 800KB</b>
    </div>
  </div>
  {hbar("1トークン", "約800KB", 4, "#F3C2B0")}
  {hbar("1,000トークン", "約800MB", round(520 * 1000 / 2048), "#F3C2B0")}
  {hbar("2,048トークン（このモデルが扱える最大の長さ）", "約1.6GB", 520, ACC)}
  <div class="note">※ vLLMの論文（2023年）の計算。大きさはモデルの作りによって変わる</div>
</div>"""

# ---------------------------------------------------------------- 図7 キャッシュを狙った振り分け
def case(title, server, memo, result, hl):
    border = f"3px solid {ACC}" if hl else f"2px solid {LINE}"
    bg = ACC_T if hl else "#fff"
    return f"""<div style="flex:1;border:2px solid {LINE};border-radius:14px;padding:16px;">
      <div style="font-size:19px;font-weight:700;margin-bottom:12px;">{title}</div>
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:14px;">
        <div style="border:2px solid {LINE};border-radius:10px;padding:8px 10px;font-size:16px;">2通目</div>
        <div style="font-size:24px;color:{ACC if hl else GRAY};">→</div>
        <div style="flex:1;border:{border};background:{bg};border-radius:10px;padding:8px 12px;">
          <div style="font-size:17px;font-weight:700;">{server}</div>
          <div style="font-size:15px;color:#4B5563;">{memo}</div></div>
      </div>
      <div style="font-size:16px;line-height:1.65;">{result}</div></div>"""

figs["07_cache_routing"] = f"""
<div class="fig">
  <div class="title">前回のメモが残っているサーバーに<br>なるべく回している</div>
  <div class="sub">会話の2通目は、先頭が1通目とまったく同じ</div>
  <div style="display:flex;gap:14px;">
    {case("空いているとき", "サーバーA", "1通目のメモあり", "1通目の部分は読み直さない<br><b>新しい分だけ計算する</b><br>→ 速くて安い", True)}
    {case("混んでいるとき", "サーバーB", "メモなし", "最初から全部読み直す<br><b>答えの中身は同じ</b><br>→ 少し遅く、料金も通常どおり", False)}
  </div>
  <div class="note">※ OpenAIの説明では、同じ書き出しのリクエストが1分あたり約15件を超えると<br>別のマシンにあふれることがある。Anthropic（Claude）のメモの寿命は標準で5分</div>
</div>"""

# ---------------------------------------------------------------- 図8 記憶はすべて入力
def src(title, desc):
    return f"""<div style="border:2px solid {LINE};border-radius:12px;padding:12px 14px;">
      <div style="font-size:18px;font-weight:700;">{title}</div>
      <div style="font-size:15px;color:#4B5563;line-height:1.5;">{desc}</div></div>"""

figs["08_three_layers"] = f"""
<div class="fig">
  <div class="title">AIの記憶は、すべて「入力」でできている</div>
  <div class="sub">覚えているように見える仕組みは、どれもモデルの外側にある</div>
  <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px;">
    {src("会話の履歴", "受付が台帳から取り出し<br>毎回まるごと入れる")}
    {src("メモリ", "名前や好みのメモを<br>必要なときに差し込む")}
    {src("キャッシュ", "同じ書き出しを読んだ<br>途中のメモ（数分で消える）")}
  </div>
  <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px;text-align:center;font-size:30px;color:{GRAY};margin:6px 0;"><div>↓</div><div>↓</div><div>↓</div></div>
  <div style="border:3px solid {ACC};background:{ACC_T};border-radius:14px;padding:16px 20px;text-align:center;">
    <div style="font-size:22px;font-weight:700;">今回の入力</div>
    <div style="font-size:16px;color:#4B5563;">履歴＋メモリ＋新しいメッセージ（キャッシュは、このうち読み済みの部分の計算を省く）</div></div>
  <div style="text-align:center;font-size:30px;color:{GRAY};margin:6px 0;">↓</div>
  <div style="border:2px solid {LINE};border-radius:14px;padding:16px 20px;text-align:center;">
    <div style="font-size:22px;font-weight:700;">モデル</div>
    <div style="font-size:16px;color:#4B5563;">読んで、続きを書いて、忘れる。中身は何も変わらない</div></div>
</div>"""

if __name__ == "__main__":
    render(figs, HERE / "figs")
