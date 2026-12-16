"""記事003「スマホは会話を盗み聞きしている？」の図を作る。

使い方（リポジトリのルートで）:
    python articles/003-phone-listening-ads/make_figs.py
→ 同じフォルダの figs/ にPNGが書き出される。書き出したら全部開いて確認すること。
"""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1] / "tools"))
from figkit import INK, GRAY, LINE, ACC, ACC_T, BLUE, BLUE_T, ARROW_DEFS, sbox, render  # noqa: E402

figs = {}

# ---------------------------------------------------------------- 共通部品
def stage(name, desc, hl=False, badge=""):
    """縦に並べる箱（見出し＋説明）。"""
    border = f"3px solid {ACC}" if hl else f"2px solid {LINE}"
    bg = ACC_T if hl else "#fff"
    b = (f'<span style="background:{ACC};color:#fff;font-size:15px;font-weight:700;border-radius:999px;'
         f'padding:4px 14px;margin-left:12px;vertical-align:middle;">{badge}</span>') if badge else ""
    return f"""<div style="border:{border};background:{bg};border-radius:14px;padding:16px 22px;">
      <div style="font-size:21px;font-weight:700;margin-bottom:6px;">{name}{b}</div>
      <div style="font-size:17px;color:#4B5563;line-height:1.6;">{desc}</div></div>"""


def step(text, sub="", color=GRAY):
    """箱と箱のあいだの下向き矢印＋説明。"""
    s = f'<span style="color:{GRAY};">　{sub}</span>' if sub else ""
    return f"""<div style="display:flex;align-items:center;gap:16px;padding:8px 0 8px 40px;">
      <div style="font-size:30px;color:{color};line-height:1;">↓</div>
      <div style="font-size:18px;"><b style="color:{color};">{text}</b>{s}</div></div>"""


# ---------------------------------------------------------------- 見出し画像（1280x670）
bars = "".join(
    f'<div style="width:14px;height:{h}px;background:#F3D9CC;border-radius:7px;"></div>'
    for h in [40, 90, 150, 60, 210, 120, 260, 80, 180, 300, 140, 230, 70, 190, 110, 280, 50, 160,
              240, 90, 130, 270, 60, 200, 100, 250, 150, 40, 220, 120, 290, 70, 170, 210, 90, 140,
              260, 60, 190, 110, 230, 80, 160, 50, 120, 200, 70, 150, 240, 90, 180, 60, 130, 220, 100, 170, 50, 140, 90, 200]
)
figs["00_header"] = f"""
<div class="fig" style="width:1280px;height:670px;padding:0;position:relative;overflow:hidden;background:#FFF8F3;">
  <div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:space-between;padding:0 24px;">{bars}</div>
  <div style="position:absolute;left:90px;top:150px;width:1100px;background:#fff;border-radius:28px;padding:56px 64px;border:2px solid #F0C9B8;">
    <div style="font-size:26px;color:{ACC};font-weight:700;margin-bottom:14px;">IT 身近な疑問</div>
    <div style="font-size:54px;font-weight:700;line-height:1.4;">スマホは会話を盗み聞きしている？<br>話しただけの商品が広告に出る理由</div>
    <div style="font-size:28px;color:{GRAY};margin-top:22px;">マイク ・ 広告の手がかり ・ おすすめ ・ 脳のクセ</div>
  </div>
</div>"""

# ---------------------------------------------------------------- 図1 合言葉の2段構え
figs["01_wakeword"] = f"""
<div class="fig">
  <div class="title">スリープ中のマイクが待っているのは<br>「Hey Siri」の一言だけ</div>
  <div class="sub">合言葉の判定は2段構え。通ったときだけSiriが起動する</div>
  {stage("マイク", "音を1秒あたり16,000個の数値に変換する")}
  {step("流し続ける")}
  {stage("1段目：省電力の小さなチップ（AOP）", "5層×32ユニットの小さなネットワークで<br>「合言葉っぽい音か」だけを判定", True, "いつも動いている")}
  {step("「っぽい」と判断したときだけ", "", ACC)}
  {stage("2段目：本体のプロセッサ", "5層×192ユニットの大きなネットワークで確かめ直す")}
  {step("合言葉と確定")}
  {stage("Siriが起動", "ここで初めて、続く言葉を聞き取る")}
  <div class="note">※ ユニット数はAppleの技術ブログに書かれた初期のバージョンのもの</div>
</div>"""

# ---------------------------------------------------------------- 図2 通信量の試算
def hbar(label, value_txt, width_px, color, sub=""):
    s = f'<div style="font-size:15px;color:{GRAY};margin-top:4px;">{sub}</div>' if sub else ""
    return f"""<div style="margin-bottom:26px;">
      <div style="font-size:19px;font-weight:700;margin-bottom:8px;">{label}</div>
      <div style="display:flex;align-items:center;gap:14px;">
        <div style="width:{width_px}px;height:36px;background:{color};border-radius:8px;"></div>
        <div style="font-size:24px;font-weight:700;color:{INK};">{value_txt}</div>
      </div>{s}</div>"""

full = 520
figs["02_audio_volume"] = f"""
<div class="fig">
  <div class="title">会話を一日中送ると<br>1日に数百MB〜数GBの通信になる</div>
  <div class="sub">1秒16,000サンプル・1サンプル2バイトで計算した場合</div>
  {hbar("無圧縮のまま送る", "約2.8 GB", full, ACC)}
  {hbar("音声用に圧縮して送る（16kbps）", "約170 MB", round(full * 172.8 / 2764.8), ACC)}
  <div style="border:2px dashed {LINE};border-radius:12px;padding:16px 20px;font-size:18px;line-height:1.7;">
    <b>端末で文字に起こして送る場合</b><br>
    通信量は小さくなるが、音声認識を一日中動かすので<b>電池</b>に跡が残る
  </div>
  <div class="note">※ 筆者の試算。Wanderaの実験では、通信量にも電池にも目立つ差は出なかった</div>
</div>"""

# ---------------------------------------------------------------- 図3 CMG事件の時系列
def tl(date, text, hl=False):
    dot_c = ACC if hl else "#9CA3AF"
    box = (f"border:3px solid {ACC};background:{ACC_T};" if hl else f"border:2px solid {LINE};background:#fff;")
    return f"""<div style="display:flex;gap:18px;align-items:flex-start;margin-bottom:16px;">
      <div style="width:150px;flex:none;text-align:right;font-size:19px;font-weight:700;color:{dot_c};padding-top:16px;">{date}</div>
      <div style="width:18px;flex:none;display:flex;justify-content:center;padding-top:20px;">
        <div style="width:16px;height:16px;border-radius:50%;background:{dot_c};"></div></div>
      <div style="flex:1;{box}border-radius:12px;padding:14px 18px;font-size:18px;line-height:1.6;">{text}</div></div>"""

figs["03_cmg_timeline"] = f"""
<div class="fig">
  <div class="title">「会話を聞いて広告に使える」と<br>売られたサービスの結末</div>
  <div class="sub">米メディア企業CMGの「Active Listening」</div>
  {tl("2023年", "スマートデバイスの会話を聞いて広告に使える、と<br>小さな会社向けに売り込み始める")}
  {tl("2023年12月", "米メディアの404 Mediaが存在を報じる")}
  {tl("2024年8月", "営業資料が報じられる。GoogleはCMGを<br>パートナープログラムから外す")}
  {tl("2026年5月", "FTCと3社が合計93万ドルで和解<br><b>実際は音声を使わず、<br>買ったメールリストを転売していた</b>（FTCの主張）", True)}
  {tl("2026年8月", "FTCが命令を確定")}
</div>"""

# ---------------------------------------------------------------- 図4 広告が選ばれるまで
figs["04_ad_pipeline"] = f"""
<div class="fig">
  <div class="title">広告は「手がかり」から作った<br>興味のプロフィールで選ばれる</div>
  <div class="sub">手がかりの多くは、マイクではなく自分の行動</div>
  <svg width="712" height="150" viewBox="-4 -2 720 154">{ARROW_DEFS}
    {sbox(0, 20, 158, 110, "手がかり", "検索・閲覧・購入", True)}
    {sbox(184, 20, 158, 110, "プロフィール", "興味のタグ")}
    {sbox(368, 20, 158, 110, "オークション", "広告主が入札")}
    {sbox(552, 20, 158, 110, "表示", "一瞬で決まる")}
    <g fill="none" stroke="{GRAY}" stroke-width="2.5">
      <path d="M160 75H180" marker-end="url(#ah)"/>
      <path d="M344 75H364" marker-end="url(#ah)"/>
      <path d="M528 75H548" marker-end="url(#ah)"/>
    </g>
  </svg>
  <div style="margin-top:18px;display:grid;grid-template-columns:1fr 1fr;gap:12px;">
    <div style="border:2px solid {LINE};border-radius:12px;padding:12px 16px;font-size:17px;line-height:1.6;"><b>アプリの中</b><br>検索した言葉、いいね、何秒見たか</div>
    <div style="border:2px solid {LINE};border-radius:12px;padding:12px 16px;font-size:17px;line-height:1.6;"><b>ほかのサイト</b><br>Meta Pixelなどで届く閲覧・購入</div>
    <div style="border:2px solid {LINE};border-radius:12px;padding:12px 16px;font-size:17px;line-height:1.6;"><b>場所とネットワーク</b><br>IPアドレス、同じWi-Fiの端末</div>
    <div style="border:2px solid {LINE};border-radius:12px;padding:12px 16px;font-size:17px;line-height:1.6;"><b>AIとの会話</b><br>Meta AIは2025年12月から対象</div>
  </div>
</div>"""

# ---------------------------------------------------------------- 図5 同じWi-Fiの経路
figs["05_shared_wifi"] = f"""
<div class="fig">
  <div class="title">話した相手の検索が<br>自分の広告に届くかもしれない経路</div>
  <div class="sub">同じWi-Fiの端末は、外からは同じIPアドレスに見える</div>
  <svg width="712" height="380" viewBox="-4 -2 720 384">{ARROW_DEFS}
    <rect x="0" y="10" width="400" height="360" rx="18" fill="#F9FAFB" stroke="{LINE}" stroke-width="2" stroke-dasharray="8 6"/>
    <text x="24" y="46" font-size="19" font-weight="700" fill="{GRAY}">同じWi-Fi（同じIPアドレス）</text>
    {sbox(30, 76, 340, 110, "話した相手", "会話のあとで「〇〇」を検索")}
    {sbox(30, 236, 340, 110, "あなた", "何も調べていない")}
    {sbox(472, 76, 240, 110, "広告の仕組み", "同じ家の人かも？")}
    {sbox(472, 236, 240, 110, "あなたに", "〇〇の広告", True)}
    <g fill="none" stroke-width="2.5">
      <path d="M374 131H466" stroke="{GRAY}" marker-end="url(#ah)"/>
      <path d="M592 190V230" stroke="{ACC}" marker-end="url(#ahA)"/>
    </g>
  </svg>
  <div class="note">※ IPアドレスで端末を結びつける技術はある（FTC・2017年の報告書）。<br>どの会社がどこまで使っているかは非公開で、この経路は推測を含む</div>
</div>"""

# ---------------------------------------------------------------- 図6 フィードのランキング
figs["06_feed_ranking"] = f"""
<div class="fig">
  <div class="title">フィードのおすすめは<br>「反応の予測」で並べられている</div>
  <div class="sub">Instagramが公式ブログで説明している4ステップ</div>
  {stage("① 候補を集める", "フォローしている人の新しい投稿＋フォローしていない人のおすすめ")}
  {step("")}
  {stage("② シグナルを集める", "あなたの行動、投稿の人気、投稿者とのやりとりなど。数千種類")}
  {step("")}
  {stage("③ 反応を予測する", "数秒見る？　いいねする？　コメントする？　シェアする？", True)}
  {step("")}
  {stage("④ 並べる", "「予測した確率×行動ごとの重み」の合計が大きい順")}
</div>"""

# ---------------------------------------------------------------- 図7 頻度錯覚
cells = []
hits = {1234, 2718}
for i in range(3000):
    if i in hits:
        cells.append(f'<div style="width:9px;height:9px;border-radius:50%;background:{ACC};margin:-2px;"></div>')
    else:
        cells.append('<div style="width:5px;height:5px;border-radius:50%;background:#D1D5DB;"></div>')
grid = (f'<div style="display:grid;grid-template-columns:repeat(100,5px);gap:2px;justify-items:center;'
        f'align-items:center;">{"".join(cells)}</div>')
figs["07_frequency_illusion"] = f"""
<div class="fig">
  <div class="title">覚えているのは、当たった広告だけ</div>
  <div class="sub">仮に1日100件の広告を見ると、1か月で3,000件。点1つが広告1件</div>
  <div style="display:flex;justify-content:center;">{grid}</div>
  <div style="margin-top:24px;display:grid;grid-template-columns:1fr 1fr;gap:14px;">
    <div style="border:3px solid {ACC};background:{ACC_T};border-radius:12px;padding:14px 18px;">
      <div style="font-size:20px;font-weight:700;color:{ACC};">話題にした商品の広告：2件</div>
      <div style="font-size:17px;margin-top:6px;line-height:1.6;">「聞かれてた！」と驚くので<br>強く記憶に残る</div></div>
    <div style="border:2px solid {LINE};border-radius:12px;padding:14px 18px;">
      <div style="font-size:20px;font-weight:700;color:{GRAY};">それ以外：2,998件</div>
      <div style="font-size:17px;margin-top:6px;line-height:1.6;color:#4B5563;">見た瞬間に忘れるので<br>思い出せない</div></div>
  </div>
  <div class="note">※ 件数は説明用の例です</div>
</div>"""

# ---------------------------------------------------------------- 図8 比較
def crow(label, left, right):
    return f"""<div style="display:grid;grid-template-columns:120px 1fr 1fr;gap:10px;margin-bottom:10px;">
      <div style="display:flex;align-items:center;font-size:18px;font-weight:700;color:{GRAY};">{label}</div>
      <div style="border:2px solid {LINE};background:#fff;border-radius:10px;padding:12px 14px;font-size:17px;line-height:1.55;">{left}</div>
      <div style="border:2px solid {ACC};background:{ACC_T};border-radius:10px;padding:12px 14px;font-size:17px;line-height:1.55;">{right}</div></div>"""

figs["08_compare"] = f"""
<div class="fig">
  <div class="title">盗み聞きは、広告の手がかりとして<br>割に合わない</div>
  <div class="sub">ここまで見てきたことを並べると</div>
  <div style="display:grid;grid-template-columns:120px 1fr 1fr;gap:10px;margin-bottom:10px;">
    <div></div>
    <div style="text-align:center;font-size:20px;font-weight:700;color:{GRAY};">盗み聞き説</div>
    <div style="text-align:center;font-size:20px;font-weight:700;color:{ACC};">実際の仕組み</div>
  </div>
  {crow("必要なこと", "マイクを使い続け、音声を<br>送るか文字に起こす", "サービスの中にすでにある<br>行動データを使う")}
  {crow("跡", "通信量・電池・<br>OSの表示に出る", "ふだんの利用の中で集まる")}
  {crow("手がかりの<br>確かさ", "会話はあいまい<br>（どの店？　買う気は？）", "検索・購入は<br>意図がはっきりしている")}
  {crow("調べた結果", "研究・実験では見つからず<br>売った会社もしていなかった", "ヘルプやブログで<br>使い方が公開されている")}
  <div class="note">※ 筆者の整理。「売った会社もしていなかった」はFTCの主張による</div>
</div>"""

if __name__ == "__main__":
    render(figs, HERE / "figs")
