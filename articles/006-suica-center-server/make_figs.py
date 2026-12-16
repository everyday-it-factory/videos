"""記事006「Suicaの改札は、運賃を自分で計算するのをやめた」の図を作る。

使い方（リポジトリのルートで）:
    python articles/006-suica-center-server/make_figs.py
→ 同じフォルダの figs/ にPNGが書き出される。書き出したら全部開いて確認すること。
"""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1] / "tools"))
from figkit import INK, GRAY, LINE, ACC, ACC_T, BLUE, BLUE_T, render  # noqa: E402

figs = {}


# ---------------------------------------------------------------- 共通部品
def box(title, sub="", kind="plain", w=None, pad="14px 16px"):
    """角丸の箱。kind: plain / acc / blue / dash"""
    styles = {
        "plain": f"border:2px solid {LINE};background:#fff;",
        "acc": f"border:3px solid {ACC};background:{ACC_T};",
        "blue": f"border:3px solid {BLUE};background:{BLUE_T};",
        "dash": f"border:2px dashed {LINE};background:#F9FAFB;",
    }
    width = f"width:{w}px;" if w else ""
    sub_html = f'<div style="font-size:15px;color:#4B5563;margin-top:4px;line-height:1.5;">{sub}</div>' if sub else ""
    return (f'<div style="{width}{styles[kind]}border-radius:12px;padding:{pad};text-align:center;">'
            f'<div style="font-size:19px;font-weight:700;line-height:1.4;">{title}</div>{sub_html}</div>')


def down(label="", color=GRAY):
    lab = f'<span style="font-size:15px;color:{color};font-weight:700;margin-left:8px;">{label}</span>' if label else ""
    return f'<div style="text-align:center;font-size:24px;color:{color};line-height:1.2;margin:4px 0;">↓{lab}</div>'


# ---------------------------------------------------------------- 見出し画像（1280x670）
pulses = "".join(
    f'<div style="position:absolute;left:{x}px;top:{y}px;width:14px;height:14px;border-radius:7px;background:{c};"></div>'
    for x, y, c in [(420, 545, ACC), (520, 545, "#F3C2B0"), (620, 545, ACC), (720, 545, "#F3C2B0"), (820, 545, ACC)]
)
figs["00_header"] = f"""
<div class="fig" style="width:1280px;height:670px;padding:0;position:relative;overflow:hidden;background:#FFF8F3;">
  <div style="position:absolute;left:90px;top:60px;width:1100px;background:#fff;border-radius:28px;padding:44px 64px;border:2px solid #F0C9B8;">
    <div style="font-size:26px;color:{ACC};font-weight:700;margin-bottom:14px;">IT 身近な疑問</div>
    <div style="font-size:50px;font-weight:700;line-height:1.4;">Suicaの改札は、<br>運賃を自分で計算するのをやめた</div>
    <div style="font-size:30px;color:{INK};margin-top:16px;font-weight:700;">0.2秒のタッチの裏側</div>
    <div style="font-size:25px;color:{GRAY};margin-top:12px;">自律分散 ・ エリアの壁 ・ 待ち時間の予算 ・ 冗長化</div>
  </div>
  <!-- 改札機（抽象化） -->
  <div style="position:absolute;left:150px;top:470px;width:70px;height:170px;background:#fff;border:4px solid {LINE};border-radius:12px 12px 0 0;"></div>
  <div style="position:absolute;left:290px;top:470px;width:70px;height:170px;background:#fff;border:4px solid {LINE};border-radius:12px 12px 0 0;"></div>
  <div style="position:absolute;left:226px;top:520px;width:58px;height:16px;background:{ACC};border-radius:8px;"></div>
  <div style="position:absolute;left:300px;top:490px;width:50px;height:28px;background:{ACC_T};border:3px solid {ACC};border-radius:6px;"></div>
  <!-- 光の線とサーバー -->
  <div style="position:absolute;left:370px;top:550px;width:560px;border-top:4px dashed #F0C9B8;"></div>
  {pulses}
  <div style="position:absolute;left:950px;top:480px;width:200px;height:150px;">
    <div style="height:42px;border:4px solid {ACC};background:#fff;border-radius:10px;margin-bottom:8px;"></div>
    <div style="height:42px;border:4px solid {ACC};background:#fff;border-radius:10px;margin-bottom:8px;"></div>
    <div style="height:42px;border:4px solid {LINE};background:#fff;border-radius:10px;"></div>
  </div>
</div>"""


# ---------------------------------------------------------------- 図1 タッチの0.2秒
SCALE = 800  # 1秒 = 800px


def tbar(label, sub, sec, kind):
    color, bg = (ACC, ACC) if kind == "acc" else ((BLUE, BLUE) if kind == "blue" else (GRAY, "#D1D5DB"))
    return f"""<div style="display:flex;align-items:center;margin-bottom:18px;">
      <div style="width:190px;"><div style="font-size:17px;font-weight:700;line-height:1.35;">{label}</div>
        <div style="font-size:14px;color:{GRAY};">{sub}</div></div>
      <div style="position:relative;width:520px;height:36px;">
        <div style="position:absolute;left:0;top:3px;height:30px;width:{sec * SCALE:.0f}px;background:{bg};border-radius:0 6px 6px 0;"></div>
        <div style="position:absolute;left:{sec * SCALE + 10:.0f}px;top:4px;font-size:19px;font-weight:700;color:{color};">{sub_sec(sec)}</div>
      </div></div>"""


def sub_sec(sec):
    return {0.1: "0.1秒以下", 0.2: "約0.2秒", 0.52: "約0.52秒"}[sec]


ticks = "".join(
    f'<div style="position:absolute;left:{190 + t * SCALE:.0f}px;top:0;bottom:0;border-left:1px dashed {LINE};"></div>'
    f'<div style="position:absolute;left:{190 + t * SCALE - 14:.0f}px;bottom:-26px;font-size:14px;color:{GRAY};">{t:.1f}秒</div>'
    for t in [0.1, 0.2, 0.3, 0.4, 0.5]
)
steps1 = "".join(
    f'<div style="flex:1;border:2px solid {ACC if i == 4 else LINE};background:{ACC_T if i == 4 else "#fff"};border-radius:8px;'
    f'padding:6px 0;text-align:center;font-size:15px;font-weight:700;">{s}</div>'
    for i, s in enumerate(["見つける", "本物か確認", "読む", "判定", "書き込む", "確かめる"])
)
figs["01_touch_window"] = f"""
<div class="fig">
  <div class="title">歩きながらのタッチは、短いと0.2秒。<br>改札機はその中で全部を終える</div>
  <div class="sub">利用者は秒速約1.2mで歩きながらカードをかざす</div>
  <div style="position:relative;">
    {ticks}
    {tbar("読める範囲にいる時間", "平均", 0.52, "gray")}
    {tbar("読める範囲にいる時間", "短い人", 0.2, "acc")}
    {tbar("改札機の中の処理", "論文の要件", 0.1, "blue")}
  </div>
  <div style="height:30px;"></div>
  <div style="font-size:16px;font-weight:700;color:{GRAY};margin:6px 0 8px;">改札機の中の処理の流れ</div>
  <div style="display:flex;gap:6px;">{steps1}</div>
  <div class="note">出典: 椎橋章夫「ICカード乗車券システムにおける自律分散高速処理技術とそのアプリケーション」（2005年）の実測と要件</div>
</div>"""


# ---------------------------------------------------------------- 図2 2001年の構成（自律分散）
gate = lambda n: box(f"改札機{n}", "運賃表を持ち<br>その場で判定", "acc", w=200)
figs["02_autonomous"] = f"""
<div class="fig">
  <div class="title">2001年の改札機は、その場で全部決め、<br>サーバーにはあとでまとめて報告する</div>
  <div class="sub">それぞれの機械が自分で判断する「自律分散」の作り</div>
  <div style="display:flex;gap:16px;justify-content:center;align-items:flex-start;">
    <div style="width:160px;">{box("カード", "入場駅と残高を<br>書いておく", "blue")}</div>
    <div style="font-size:24px;color:{BLUE};padding-top:30px;">⇄</div>
    <div style="display:flex;gap:12px;">{gate("A")}{gate("B")}</div>
  </div>
  {down("一定時間ごとにまとめて送る")}
  <div style="display:flex;justify-content:center;">{box("駅のサーバー", "", "plain", w=360, pad="10px 16px")}</div>
  {down("一定時間ごとにまとめて送る")}
  <div style="display:flex;justify-content:center;">{box("センター", "記録を26週間分ためる", "plain", w=360, pad="10px 16px")}</div>
  <div style="margin-top:20px;border-left:4px solid {ACC};padding-left:14px;font-size:17px;line-height:1.65;">
    改札機は記録を<span class="accent" style="font-weight:700;">3日分</span>ためておける。<br>
    上の回線が切れても3日間は普段どおり動き、戻ったらすぐ送り直す</div>
  <div class="note">出典: 椎橋章夫（2005年）。「一定時間」の具体的な長さは論文に書かれていない</div>
</div>"""


# ---------------------------------------------------------------- 図3 駅の組み合わせの増え方
rows3 = ""
for n, label in [(100, "100駅"), (500, "500駅"), (1000, "1,000駅"), (1684, "1,684駅")]:
    pairs = n * (n - 1) // 2
    width = pairs / 1417086 * 470
    hl = n == 1684
    rows3 += f"""<div style="display:flex;align-items:center;margin-bottom:16px;">
      <div style="flex:none;width:140px;font-size:19px;font-weight:700;{'color:' + ACC if hl else ''}">{label}</div>
      <div style="flex:none;width:480px;"><div style="height:34px;width:{max(width, 4):.0f}px;background:{ACC if hl else '#D1D5DB'};border-radius:0 6px 6px 0;"></div></div>
      <div style="width:120px;text-align:right;font-size:19px;font-weight:700;{'color:' + ACC if hl else ''}">{pairs:,}</div>
    </div>"""
figs["03_fare_pairs"] = f"""
<div class="fig">
  <div class="title">駅が増えると、2駅の組み合わせは<br>掛け算で増える</div>
  <div class="sub">2駅の組み合わせの数 ＝ 駅数 ×（駅数 − 1）÷ 2</div>
  {rows3}
  <div style="margin-top:8px;border-left:4px solid {ACC};padding-left:14px;font-size:17px;line-height:1.65;">
    駅数を倍にすると、組み合わせはおよそ<span class="accent" style="font-weight:700;">4倍</span>。<br>
    実際の運賃計算では、定期券の区間や経路の選び方も加わる</div>
  <div class="note">※ 計算例。1,684駅はJR東日本の駅数（2026年7月1日時点、BRTを含む）。<br>改札機が実際に持つ運賃表の形や大きさは公開されていない</div>
</div>"""


# ---------------------------------------------------------------- 図4 役割分担の変化
def pill(text, kind):
    border, bg = {"acc": (ACC, ACC_T), "blue": (BLUE, BLUE_T), "plain": (LINE, "#fff")}[kind]
    return (f'<div style="border:2px solid {border};background:{bg};border-radius:8px;padding:8px 0;'
            f'text-align:center;font-size:17px;font-weight:700;">{text}</div>')


figs["04_roles"] = f"""
<div class="fig">
  <div class="title">センターサーバー方式で動いたのは<br>「運賃の計算」だけ</div>
  <div class="sub">カードの読み書きと、カードの中の残高はそのまま</div>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:28px;">
    <div>
      <div style="font-size:20px;font-weight:700;text-align:center;margin-bottom:10px;">これまで（2001年〜）</div>
      <div style="border:3px solid {LINE};border-radius:14px;padding:14px;">
        <div style="font-size:16px;font-weight:700;color:{GRAY};margin-bottom:8px;">改札機の中</div>
        <div style="display:flex;flex-direction:column;gap:6px;">
          {pill("カードを読む", "plain")}{pill("運賃を計算する", "acc")}{pill("カードに書く", "plain")}</div>
      </div>
      <div style="text-align:center;font-size:15px;color:{GRAY};margin-top:10px;line-height:1.5;">サーバーへは<br>あとでまとめて報告</div>
    </div>
    <div>
      <div style="font-size:20px;font-weight:700;text-align:center;margin-bottom:10px;">センターサーバー方式（2023年〜）</div>
      <div style="border:3px solid {LINE};border-radius:14px;padding:14px;">
        <div style="font-size:16px;font-weight:700;color:{GRAY};margin-bottom:8px;">改札機の中</div>
        <div style="display:flex;flex-direction:column;gap:6px;">
          {pill("カードを読む", "plain")}
          <div style="border:2px dashed {LINE};border-radius:8px;padding:8px 0;text-align:center;font-size:16px;color:{GRAY};">サーバーに問い合わせ ⇄</div>
          {pill("カードに書く", "plain")}</div>
      </div>
      <div style="text-align:center;font-size:24px;color:{ACC};margin:4px 0;">⇅</div>
      <div style="border:3px solid {ACC};background:{ACC_T};border-radius:14px;padding:12px;text-align:center;">
        <div style="font-size:16px;font-weight:700;color:{GRAY};">センターサーバー</div>
        <div style="font-size:18px;font-weight:700;margin-top:4px;">運賃を計算する</div></div>
    </div>
  </div>
  <div class="note">出典: JR東日本の発表（2023年4月4日）と広報の回答（Impress Watch、2023年4月14日）</div>
</div>"""


# ---------------------------------------------------------------- 図5 待ち時間の予算
def seg(text, flex, kind):
    border, bg, color = {
        "plain": (LINE, "#fff", INK), "acc": (ACC, ACC_T, INK), "blue": (BLUE, BLUE_T, INK), "net": (GRAY, "#F3F4F6", GRAY),
    }[kind]
    return (f'<div style="flex:{flex};border:2px solid {border};background:{bg};color:{color};border-radius:8px;height:58px;'
            f'display:flex;align-items:center;justify-content:center;text-align:center;font-size:16px;font-weight:700;line-height:1.3;">{text}</div>')


figs["05_time_budget"] = f"""
<div class="fig">
  <div class="title">往復の通信が増えたぶん、<br>計算が速くなって埋め合わせる</div>
  <div class="sub">タッチしてから処理が終わるまでの時間は「今とほぼ同じ」（JR東日本の説明）</div>
  <div style="font-size:18px;font-weight:700;margin-bottom:8px;">これまで：全部を改札機で</div>
  <div style="display:flex;gap:4px;width:640px;">
    {seg("読む", 2, "plain")}{seg("改札機で<br>運賃を計算", 5.2, "acc")}{seg("書く", 2, "plain")}
  </div>
  <div style="font-size:18px;font-weight:700;margin:22px 0 8px;">センターサーバー方式：計算だけサーバーで</div>
  <div style="display:flex;gap:4px;width:640px;">
    {seg("読む", 2, "plain")}{seg("行き", 1.5, "net")}{seg("サーバーで<br>計算", 2, "blue")}{seg("帰り", 1.5, "net")}{seg("書く", 2, "plain")}
  </div>
  <div style="position:relative;width:640px;height:40px;margin-top:6px;">
    <div style="position:absolute;left:0;right:0;top:12px;border-top:3px solid {INK};"></div>
    <div style="position:absolute;left:0;top:2px;height:22px;border-left:3px solid {INK};"></div>
    <div style="position:absolute;right:0;top:2px;height:22px;border-left:3px solid {INK};"></div>
    <div style="position:absolute;left:0;right:0;top:18px;text-align:center;font-size:15px;color:{GRAY};">この中に収める（カードが範囲にいる最短は約0.2秒）</div>
  </div>
  <div class="note">※ 箱の長さは説明のためのイメージで、実測値ではない。各段階の時間は公開されていない</div>
</div>"""


# ---------------------------------------------------------------- 図6 止まらない工夫
def srv(label, kind):
    border, bg = {"acc": (ACC, "#fff"), "down": (LINE, "#F3F4F6"), "plain": (LINE, "#fff")}[kind]
    mark = f'<span style="color:{ACC};font-size:24px;font-weight:700;margin-right:8px;">×</span>' if kind == "down" else ""
    return (f'<div style="border:3px solid {border};background:{bg};border-radius:10px;padding:10px;text-align:center;'
            f'font-size:17px;font-weight:700;color:{GRAY if kind == "down" else INK};">{mark}{label}</div>')


figs["06_redundancy"] = f"""
<div class="fig">
  <div class="title">サーバーを1台にしない。<br>止まったら別の1台が引き継ぐ</div>
  <div class="sub">1か所に集めると、そこが止まれば全体が止まる（単一障害点）。<br>だから同じ役目のものを余分に用意しておく（冗長化）</div>
  <div style="display:grid;grid-template-columns:200px 150px 1fr;align-items:center;gap:10px;">
    <div style="display:flex;flex-direction:column;gap:8px;">
      {box("駅の改札機", "", "plain", pad="12px")}
    </div>
    <div style="text-align:center;">
      <div style="border-top:4px solid {ACC};margin:10px 0;"></div>
      <div style="border-top:4px solid {ACC};margin:10px 0;"></div>
      <div style="font-size:15px;font-weight:700;color:{ACC};line-height:1.4;">回線も二重に<br><span style="font-weight:400;color:{GRAY};font-size:13px;">駅の規模に応じて</span></div>
    </div>
    <div style="border:2px dashed {LINE};border-radius:14px;padding:14px;">
      <div style="font-size:16px;font-weight:700;color:{GRAY};margin-bottom:8px;">センターサーバー（複数台）</div>
      <div style="display:flex;flex-direction:column;gap:8px;">
        {srv("サーバー1　故障", "down")}
        <div style="text-align:center;font-size:16px;font-weight:700;color:{ACC};">↓ 自動で切り替え（フェイルオーバー）</div>
        {srv("サーバー2　引き継いで動く", "acc")}
        {srv("サーバー3", "plain")}
      </div>
    </div>
  </div>
  <div style="margin-top:20px;display:flex;gap:12px;">
    <div style="flex:1;">{box("24時間365日<br>システムを監視", "", "dash", pad="10px")}</div>
    <div style="flex:1;">{box("移行中は、改札機だけで<br>処理できる機種も残す", "", "dash", pad="10px")}</div>
  </div>
  <div class="note">出典: JR東日本広報の回答（Impress Watch、2023年4月14日）。サーバーの台数は説明のための例</div>
</div>"""


# ---------------------------------------------------------------- 図7 端で決めるか、真ん中で決めるか（表の代わり）
def crow(label, left, right, head=False):
    if head:
        return f"""<div style="display:grid;grid-template-columns:170px 1fr 1fr;gap:10px;margin-bottom:10px;">
          <div></div>
          <div style="text-align:center;font-size:19px;font-weight:700;color:{ACC};">エッジ（端）で決める</div>
          <div style="text-align:center;font-size:19px;font-weight:700;color:{BLUE};">真ん中（サーバー）で決める</div></div>"""
    return f"""<div style="display:grid;grid-template-columns:170px 1fr 1fr;gap:10px;margin-bottom:10px;">
      <div style="display:flex;align-items:center;font-size:17px;font-weight:700;color:{GRAY};line-height:1.4;">{label}</div>
      <div style="border:2px solid {ACC};background:{ACC_T};border-radius:10px;padding:11px 14px;font-size:16px;line-height:1.55;display:flex;align-items:center;">{left}</div>
      <div style="border:2px solid {BLUE};background:{BLUE_T};border-radius:10px;padding:11px 14px;font-size:16px;line-height:1.55;display:flex;align-items:center;">{right}</div></div>"""


figs["07_edge_or_center"] = f"""
<div class="fig">
  <div class="title">端で決めるか、真ん中で決めるか。<br>決め手は3つの物差し</div>
  <div class="sub">待てる時間・止まったときの被害・変更の頻度。<br>2001年と今で答えが変わったのは、通信とサーバーが速くなったから</div>
  {crow("", "", "", head=True)}
  {crow("待てる時間", "返事を待てないもの", "往復しても間に合うもの")}
  {crow("止まったとき", "止まると困るもの<br>（手元だけで動けるように）", "複数台で備えられるもの")}
  {crow("変更の頻度", "めったに変わらないもの", "よく変わるもの<br>（1か所直せば済む）")}
  <div style="border-top:2px solid {LINE};margin:16px 0 12px;"></div>
  {crow("今のSuica", "カードへの読み書き<br>カードの中の残高", "運賃の計算<br>運賃表")}
</div>"""


# ---------------------------------------------------------------- 図8 これからの年表
def tl(year, text, kind="plain"):
    color = ACC if kind == "acc" else (BLUE if kind == "blue" else GRAY)
    dot_bg = color if kind != "plain" else "#fff"
    return f"""<div style="display:flex;align-items:flex-start;margin-bottom:16px;">
      <div style="width:150px;text-align:right;font-size:18px;font-weight:700;color:{color};padding-top:2px;line-height:1.35;">{year}</div>
      <div style="width:60px;display:flex;justify-content:center;padding-top:5px;">
        <div style="width:18px;height:18px;border-radius:9px;border:3px solid {color};background:{dot_bg};"></div></div>
      <div style="flex:1;font-size:17px;line-height:1.55;">{text}</div></div>"""


figs["08_timeline"] = f"""
<div class="fig">
  <div class="title">計算を真ん中に集めて、次の改札へ</div>
  <div class="sub">JR東日本の発表をもとに作成（2026年以降は予定・目標）</div>
  <div style="position:relative;">
    <div style="position:absolute;left:179px;top:10px;bottom:20px;border-left:3px solid {LINE};"></div>
    {tl("2001年11月", "首都圏424駅でSuicaが使えるようになる<br><span style='color:#6B7280;font-size:15px;'>改札機がその場で全部決める作り</span>")}
    {tl("2023年5月", "センターサーバー方式の改札機が<br>青森・盛岡・秋田の45駅で始まる", "acc")}
    {tl("2026年度末", "新しい改札システムへの切り替えが終わり、<b>6つのエリアが1つに</b><br><span style='color:#6B7280;font-size:15px;'>Suicaが使える駅は約60%</span>", "acc")}
    {tl("2028年春", "山手線の全駅など40駅に<b>ウォークスルー改札</b><br><span style='color:#6B7280;font-size:15px;'>スマホを取り出さずに通れる</span>", "blue")}
    {tl("2030年代初め", "「どこでも改札（仮称）」で<b>全駅でSuica</b>を目指す<br><span style='color:#6B7280;font-size:15px;'>タブレットなどの汎用の端末で改札をする</span>", "blue")}
  </div>
</div>"""


if __name__ == "__main__":
    render(figs, HERE / "figs")
