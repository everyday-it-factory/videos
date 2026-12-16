"""記事005「オンライン対戦は、相手の動きを「予想」して進んでいる」の図を作る。

使い方（リポジトリのルートで）:
    python articles/005-online-battle/make_figs.py
→ 同じフォルダの figs/ にPNGが書き出される。書き出したら全部開いて確認すること。
"""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1] / "tools"))
from figkit import INK, GRAY, LINE, ACC, ACC_T, BLUE, BLUE_T, ARROW_DEFS, sbox, render  # noqa: E402

figs = {}


# ---------------------------------------------------------------- 共通部品
def device(label, hl=False, w=150):
    """ゲーム機（端末）を抽象化した箱。画面の四角＋名前。"""
    border, bg = (ACC, ACC_T) if hl else (LINE, "#fff")
    return f"""<div style="width:{w}px;border:3px solid {border};background:{bg};border-radius:16px;padding:10px;text-align:center;">
      <div style="height:48px;border-radius:8px;background:#E5E7EB;margin-bottom:8px;"></div>
      <div style="font-size:18px;font-weight:700;">{label}</div></div>"""


def cell(text, kind="plain", w=64):
    """タイムラインの1マス。kind: plain / acc / guess / ghost / empty"""
    styles = {
        "plain": f"border:2px solid {LINE};background:#fff;color:{INK};",
        "acc": f"border:3px solid {ACC};background:{ACC_T};color:{INK};",
        "guess": f"border:2px dashed {GRAY};background:#F9FAFB;color:{GRAY};",
        "ghost": f"border:2px dashed {ACC};background:#fff;color:{ACC};",
        "blue": f"border:3px solid {BLUE};background:{BLUE_T};color:{INK};",
        "empty": "border:2px solid transparent;background:transparent;color:transparent;",
    }
    return (f'<div style="width:{w}px;height:46px;border-radius:8px;display:flex;align-items:center;'
            f'justify-content:center;font-size:17px;font-weight:700;{styles[kind]}">{text}</div>')


def trow(label, cells, label_w=150):
    inner = "".join(cell(*c) if isinstance(c, tuple) else cell(c) for c in cells)
    return f"""<div style="display:flex;align-items:center;gap:6px;margin-bottom:8px;">
      <div style="width:{label_w}px;font-size:16px;font-weight:700;color:{GRAY};line-height:1.35;">{label}</div>{inner}</div>"""


def frame_axis(n, label_w=150, current=None):
    cells = ""
    for i in range(1, n + 1):
        color = ACC if i == current else GRAY
        cells += f'<div style="width:64px;text-align:center;font-size:15px;font-weight:700;color:{color};">F{i}</div>'
    return f"""<div style="display:flex;gap:6px;margin-bottom:6px;"><div style="width:{label_w}px;"></div>{cells}</div>"""


# ---------------------------------------------------------------- 見出し画像（1280x670）
dots = "".join(
    f'<div style="position:absolute;left:{x}px;top:{y}px;width:16px;height:16px;border-radius:8px;background:{c};"></div>'
    for x, y, c in [(330, 560, ACC), (420, 560, "#F3C2B0"), (510, 560, ACC), (770, 560, "#F3C2B0"),
                    (860, 560, ACC), (950, 560, "#F3C2B0")]
)
figs["00_header"] = f"""
<div class="fig" style="width:1280px;height:670px;padding:0;position:relative;overflow:hidden;background:#FFF8F3;">
  <div style="position:absolute;left:90px;top:70px;width:1100px;background:#fff;border-radius:28px;padding:46px 64px;border:2px solid #F0C9B8;">
    <div style="font-size:26px;color:{ACC};font-weight:700;margin-bottom:14px;">IT 身近な疑問</div>
    <div style="font-size:50px;font-weight:700;line-height:1.4;">オンライン対戦は、<br>相手の動きを「予想」して進んでいる</div>
    <div style="font-size:30px;color:{INK};margin-top:16px;font-weight:700;">0.1秒の遅れを隠す仕組み</div>
    <div style="font-size:25px;color:{GRAY};margin-top:12px;">P2P ・ 同じシミュレーション ・ ロールバック ・ サーバーの審判</div>
  </div>
  <div style="position:absolute;left:120px;top:520px;width:170px;height:100px;border:4px solid {ACC};background:#fff;border-radius:20px;">
    <div style="margin:14px;height:44px;border-radius:8px;background:#F3C2B0;"></div></div>
  <div style="position:absolute;left:990px;top:520px;width:170px;height:100px;border:4px solid {ACC};background:#fff;border-radius:20px;">
    <div style="margin:14px;height:44px;border-radius:8px;background:#F3C2B0;"></div></div>
  <div style="position:absolute;left:300px;top:567px;width:680px;border-top:4px dashed #F0C9B8;"></div>
  {dots}
</div>"""


# ---------------------------------------------------------------- 図1 距離と遅れ
F = 16.667
rows1 = ""
for name, km, ms in [("大阪", "約400km", 4.0), ("シンガポール", "約5,300km", 53.2),
                     ("ロサンゼルス", "約8,800km", 88.1), ("サンパウロ", "約18,500km", 185.3)]:
    width = ms / 200 * 480
    rows1 += f"""<div style="display:flex;align-items:center;margin-bottom:16px;">
      <div style="width:150px;"><div style="font-size:19px;font-weight:700;">{name}</div>
        <div style="font-size:14px;color:{GRAY};">{km}</div></div>
      <div style="position:relative;width:480px;height:40px;">
        <div style="position:absolute;left:0;top:4px;height:32px;width:{max(width, 4):.0f}px;background:{ACC};border-radius:0 6px 6px 0;"></div>
      </div>
      <div style="width:100px;text-align:right;">
        <div style="font-size:19px;font-weight:700;">{ms:.0f}ミリ秒</div>
        <div style="font-size:15px;color:{ACC};font-weight:700;">{ms / F:.1f}フレーム</div></div>
    </div>"""
grid1 = "".join(
    f'<div style="position:absolute;left:{150 + i * F / 200 * 480:.0f}px;top:0;bottom:0;border-left:1px dashed {LINE};"></div>'
    for i in range(1, 12)
)
figs["01_latency_frames"] = f"""
<div class="fig">
  <div class="title">遠い相手ほど、光の速さでも<br>何フレームもずれる</div>
  <div class="sub">東京から各都市までの往復時間の下限。<br>直線距離で「1,000kmで往復10ミリ秒」として計算</div>
  <div style="position:relative;">
    {grid1}
    {rows1}
  </div>
  <div style="font-size:15px;color:{GRAY};margin-left:150px;">点線の間隔＝1フレーム（約16.7ミリ秒）</div>
  <div class="note">※ 実際の遅れは、ケーブルの回り道や途中の機器の処理、Wi-Fiなどで、これより大きくなる</div>
</div>"""


# ---------------------------------------------------------------- 図2 クライアント・サーバーとP2P
def dbox(x, y, w, h, label, hl=False):
    """SVG用の端末の箱（名前1行だけ）。"""
    fill, stroke, sw = (ACC_T, ACC, 3) if hl else ("#fff", LINE, 2)
    return f"""<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="14" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"/>
    <text x="{x + w/2}" y="{y + h/2 + 8}" text-anchor="middle" font-size="23" font-weight="700" fill="{INK}">{label}</text>"""


figs["02_cs_vs_p2p"] = f"""
<div class="fig">
  <div class="title">試合中のデータを<br>サーバーに通すか、端末どうしで直接送るか</div>
  <div class="sub">マッチングが終わったあとの、試合中の通り道</div>
  <svg width="712" height="310" viewBox="0 0 712 310">
    {ARROW_DEFS}
    <text x="168" y="22" text-anchor="middle" font-size="21" font-weight="700" fill="{INK}">クライアント・サーバー方式</text>
    {sbox(68, 44, 200, 84, "ゲームサーバー", "試合を計算する")}
    {dbox(0, 230, 130, 70, "端末A")}
    {dbox(206, 230, 130, 70, "端末B")}
    <line x1="65" y1="226" x2="118" y2="134" stroke="{GRAY}" stroke-width="3" marker-end="url(#ah)" marker-start="url(#ah)"/>
    <line x1="271" y1="226" x2="218" y2="134" stroke="{GRAY}" stroke-width="3" marker-end="url(#ah)" marker-start="url(#ah)"/>
    <text x="168" y="186" text-anchor="middle" font-size="15" fill="{GRAY}">必ずサーバー経由</text>

    <line x1="356" y1="10" x2="356" y2="300" stroke="{LINE}" stroke-width="2"/>

    <text x="544" y="22" text-anchor="middle" font-size="21" font-weight="700" fill="{INK}">P2P方式</text>
    <rect x="416" y="44" width="256" height="84" rx="14" fill="#fff" stroke="{LINE}" stroke-width="2" stroke-dasharray="7 6"/>
    <text x="544" y="80" text-anchor="middle" font-size="21" font-weight="700" fill="{GRAY}">マッチングサーバー</text>
    <text x="544" y="108" text-anchor="middle" font-size="15" fill="{GRAY}">相手探しと連絡先の交換だけ</text>
    {dbox(380, 230, 130, 70, "端末A", hl=True)}
    {dbox(578, 230, 130, 70, "端末B", hl=True)}
    <line x1="445" y1="226" x2="490" y2="134" stroke="{LINE}" stroke-width="2" stroke-dasharray="6 6"/>
    <line x1="643" y1="226" x2="598" y2="134" stroke="{LINE}" stroke-width="2" stroke-dasharray="6 6"/>
    <line x1="516" y1="265" x2="572" y2="265" stroke="{ACC}" stroke-width="4" marker-end="url(#ahA)" marker-start="url(#ahA)"/>
    <text x="544" y="200" text-anchor="middle" font-size="16" font-weight="700" fill="{ACC}">試合中は直接</text>
  </svg>
  <div class="note">※ 点線は最初だけの通信。P2Pでも、直接つながらないときは中継サーバーを通る（図3）</div>
</div>"""


# ---------------------------------------------------------------- 図3 ホールパンチング
def step(n, title, desc, hl=False):
    border, bg = (ACC, ACC_T) if hl else (LINE, "#fff")
    return f"""<div style="display:flex;gap:14px;align-items:flex-start;border:2px solid {border};background:{bg};border-radius:12px;padding:12px 16px;margin-bottom:10px;">
      <div style="flex:none;width:34px;height:34px;border-radius:17px;background:{ACC if hl else GRAY};color:#fff;font-size:18px;font-weight:700;display:flex;align-items:center;justify-content:center;">{n}</div>
      <div><div style="font-size:19px;font-weight:700;">{title}</div>
        <div style="font-size:16px;color:#4B5563;line-height:1.55;margin-top:2px;">{desc}</div></div></div>"""

figs["03_hole_punching"] = f"""
<div class="fig">
  <div class="title">家のルーターに「穴」をあけて<br>端末どうしを直接つなぐ</div>
  <div class="sub">ルーター（NAT）は、外から突然来た通信を捨てる。<br>自分から先に送れば、相手からの通信は「返事」として通る</div>
  <svg width="712" height="190" viewBox="0 0 712 190">
    {ARROW_DEFS}
    {dbox(0, 96, 110, 70, "端末A")}
    {sbox(140, 96, 120, 70, "ルーターA", "NAT")}
    {sbox(452, 96, 120, 70, "ルーターB", "NAT")}
    {dbox(602, 96, 110, 70, "端末B")}
    {dbox(246, 4, 220, 64, "STUN・マッチング")}
    <line x1="110" y1="131" x2="138" y2="131" stroke="{GRAY}" stroke-width="3"/>
    <line x1="572" y1="131" x2="600" y2="131" stroke="{GRAY}" stroke-width="3"/>
    <line x1="230" y1="94" x2="290" y2="70" stroke="{GRAY}" stroke-width="2" stroke-dasharray="6 6" marker-end="url(#ah)"/>
    <line x1="482" y1="94" x2="422" y2="70" stroke="{GRAY}" stroke-width="2" stroke-dasharray="6 6" marker-end="url(#ah)"/>
    <line x1="264" y1="138" x2="448" y2="138" stroke="{ACC}" stroke-width="4" marker-end="url(#ahA)" marker-start="url(#ahA)"/>
    <text x="356" y="126" text-anchor="middle" font-size="17" font-weight="700" fill="{ACC}">同時に送り合う</text>
  </svg>
  <div style="margin-top:8px;">
    {step(1, "外から見た自分の住所を知る", "サーバーに聞いて、ルーターの外側のIPアドレスとポート番号を知る（STUN）")}
    {step(2, "マッチングサーバー経由で住所を交換する", "お互いの「外から見た住所」を相手に伝えてもらう")}
    {step(3, "両方から同時に相手へ送る", "先に自分から送ったので、相手から来た通信をルーターが返事とみなして通す", hl=True)}
    {step(4, "それでもだめなら中継してもらう", "中継サーバーに送って相手へ回してもらう（TURN）。直接より少し遠回りになる")}
  </div>
</div>"""


# ---------------------------------------------------------------- 図4 同じシミュレーション
def sim_col(name):
    chips = "".join(
        f'<div style="border:2px solid {LINE};border-radius:8px;padding:4px 0;width:46px;text-align:center;font-size:17px;font-weight:700;">{b}</div>'
        for b in ["→", "→", "→", "A", "A"]
    )
    return f"""<div style="width:270px;border:3px solid {ACC};border-radius:16px;padding:14px;background:#fff;">
      <div style="font-size:20px;font-weight:700;text-align:center;margin-bottom:10px;">{name}</div>
      <div style="border:2px solid {LINE};border-radius:10px;padding:8px;text-align:center;font-size:16px;color:#4B5563;">試合開始の状態<br>（乱数の種もそろえる）</div>
      <div style="text-align:center;font-size:22px;color:{GRAY};">↓</div>
      <div style="font-size:14px;color:{GRAY};font-weight:700;margin-bottom:4px;">届いたボタン（フレーム順）</div>
      <div style="display:flex;gap:4px;justify-content:space-between;">{chips}</div>
      <div style="text-align:center;font-size:18px;color:{GRAY};margin:4px 0;">↓ 同じ計算</div>
      <div style="border:3px solid {ACC};background:{ACC_T};border-radius:10px;padding:8px;text-align:center;font-size:18px;font-weight:700;">位置 9・体力 78</div>
    </div>"""

figs["04_same_simulation"] = f"""
<div class="fig">
  <div class="title">送り合うのはボタンだけ。<br>2台が同じゲームを同時に計算する</div>
  <div class="sub">同じ状態から同じ入力を与えれば、どの端末でも同じ結果になる</div>
  <div style="display:flex;align-items:center;justify-content:space-between;">
    {sim_col("端末A")}
    <div style="width:140px;text-align:center;">
      <div style="font-size:30px;color:{ACC};font-weight:700;">⇄</div>
      <div style="font-size:17px;font-weight:700;color:{ACC};line-height:1.5;">押したボタン<br>だけを送る</div>
      <div style="font-size:14px;color:{GRAY};margin-top:6px;line-height:1.5;">1フレーム<br>2バイト程度</div>
    </div>
    {sim_col("端末B")}
  </div>
  <div style="margin-top:18px;border:2px dashed {LINE};border-radius:12px;padding:12px 16px;font-size:17px;color:#4B5563;line-height:1.6;">
    送らないもの：キャラクターの位置、体力、飛んでいる弾、画面そのもの<br>
    <span style="color:{GRAY};font-size:15px;">→ どれも、届いたボタンから自分で計算できる</span></div>
</div>"""


# ---------------------------------------------------------------- 図5 ディレイ方式
figs["05_delay_based"] = f"""
<div class="fig">
  <div class="title">ディレイ方式：相手のボタンが届くまで待つ</div>
  <div class="sub">相手の入力が届くまで3フレームかかる場合。<br>F1に押したパンチは、F4になってやっと画面に出る</div>
  {frame_axis(8)}
  {trow("自分の入力", [("A", "acc"), "", "", "", "", "", "", ""])}
  {trow("相手のF1の入力", [("", "empty"), ("送信中", "guess"), ("送信中", "guess"), ("到着", "blue"), ("", "empty"), ("", "empty"), ("", "empty"), ("", "empty")])}
  {trow("画面に出る<br>フレーム", [("待つ", "guess"), ("待つ", "guess"), ("待つ", "guess"), ("F1", "acc"), "F2", "F3", "F4", "F5"])}
  <div style="margin:16px 0 0 156px;border-left:4px solid {ACC};padding-left:14px;font-size:18px;line-height:1.6;">
    押してから動くまで<span class="accent" style="font-weight:700;">3フレーム（約50ミリ秒）</span>遅れる。<br>
    <span style="font-size:16px;color:{GRAY};">回線が遅いほど、待つフレームが増える</span></div>
  <div class="note">※ ふつうの回線の5〜150ミリ秒は、1秒60フレームなら1〜9フレームにあたる（GGPOの説明より）</div>
</div>"""


# ---------------------------------------------------------------- 図6 ロールバック方式
figs["06_rollback"] = f"""
<div class="fig">
  <div class="title">ロールバック方式：予想で進めて<br>外れたら戻ってやり直す</div>
  <div class="sub">相手は「前と同じ入力を続ける」と予想して、待たずに進める</div>

  <div style="font-size:18px;font-weight:700;margin:4px 0 8px;">① 予想で進める（F2〜F4は「↓」が続くと予想）</div>
  {frame_axis(6, current=4)}
  {trow("相手の入力", [("↓", "plain"), ("↓?", "guess"), ("↓?", "guess"), ("↓?", "guess"), ("", "empty"), ("", "empty")])}

  <div style="font-size:18px;font-weight:700;margin:16px 0 8px;">② F4に本物が届く：F2は「A」だった</div>
  {trow("相手の入力", [("↓", "plain"), ("A", "blue"), ("↓", "plain"), ("↓", "plain"), ("", "empty"), ("", "empty")])}

  <div style="font-size:18px;font-weight:700;margin:16px 0 8px;">③ F4の1フレームの間に、F2の直前に戻って計算し直す</div>
  <div style="display:flex;align-items:center;gap:8px;margin-left:156px;">
    {cell("F2", "ghost", 86)}<div style="font-size:20px;color:{GRAY};">→</div>
    {cell("F3", "ghost", 86)}<div style="font-size:20px;color:{GRAY};">→</div>
    {cell("F4を描く", "acc", 120)}</div>
  <div style="margin:10px 0 0 156px;font-size:16px;color:#4B5563;line-height:1.6;">
    点線のF2・F3は、本物の入力で計算し直すだけで画面には描かない。<br>プレイヤーには、相手が少しワープしたように見えるだけ</div>
  <div class="note">※ 戻れるように、各フレームの状態を保存しておく。自分の入力はいつも押した瞬間に画面に出る</div>
</div>"""


# ---------------------------------------------------------------- 図7 方式の比較（表は note に貼れないので図にする）
def crow3(label, left, right):
    return f"""<div style="display:grid;grid-template-columns:130px 1fr 1fr;gap:10px;margin-bottom:10px;">
      <div style="display:flex;align-items:center;font-size:17px;font-weight:700;color:{GRAY};line-height:1.4;">{label}</div>
      <div style="border:2px solid {ACC};background:{ACC_T};border-radius:10px;padding:11px 14px;font-size:16px;line-height:1.55;">{left}</div>
      <div style="border:2px solid {BLUE};background:{BLUE_T};border-radius:10px;padding:11px 14px;font-size:16px;line-height:1.55;">{right}</div></div>"""

figs["07_genre_compare"] = f"""
<div class="fig">
  <div class="title">少人数の格闘はP2P、多人数のFPSはサーバー</div>
  <div class="sub">どちらも遅れは消せない。隠し方と、正解を決める役が違う</div>
  <div style="display:grid;grid-template-columns:130px 1fr 1fr;gap:10px;margin-bottom:10px;">
    <div></div>
    <div style="font-size:19px;font-weight:700;text-align:center;color:{ACC};">P2P＋ロールバック</div>
    <div style="font-size:19px;font-weight:700;text-align:center;color:{BLUE};">サーバー方式</div></div>
  {crow3("向いている<br>ゲーム", "格闘ゲームなど、少人数の対戦", "FPSなど、多人数の対戦")}
  {crow3("試合を<br>計算するのは", "両方の端末（同じ計算）", "サーバー（端末は予想を表示）")}
  {crow3("正解を<br>決めるのは", "全員が同じ計算で一致するはず", "サーバー。端末を信用しない")}
  {crow3("遅れの<br>隠し方", "相手の入力を予想して進め、<br>外れたら巻き戻す", "自分の動きは手元で先に動かす<br>当たり判定はサーバーが<br>時間を戻して行う")}
  {crow3("弱み", "同期ずれが起きうる<br>ズルを防ぎにくい<br>相手にIPアドレスが見えやすい", "サーバーの費用がかかる")}
</div>"""


# ---------------------------------------------------------------- 図8 3つとも同じ形
def shape_row(name, a, b, c):
    def box(t, hl=False):
        border, bg = (ACC, ACC_T) if hl else (LINE, "#fff")
        return f'<div style="flex:1;border:2px solid {border};background:{bg};border-radius:10px;padding:10px 12px;font-size:16px;line-height:1.5;min-height:74px;display:flex;align-items:center;">{t}</div>'
    arrow = f'<div style="flex:none;font-size:22px;color:{GRAY};">→</div>'
    return f"""<div style="margin-bottom:14px;">
      <div style="font-size:18px;font-weight:700;margin-bottom:6px;">{name}</div>
      <div style="display:flex;gap:8px;align-items:center;">{box(a)}{arrow}{box(b)}{arrow}{box(c, hl=True)}</div></div>"""

figs["08_same_shape"] = f"""
<div class="fig">
  <div class="title">名前は違っても<br>どれも「先に進めて、あとで答え合わせ」</div>
  <div class="sub">未来は予想で埋め、正解が届いたら過去に戻って直す</div>
  <div style="display:flex;gap:8px;margin-bottom:10px;font-size:16px;font-weight:700;color:{GRAY};">
    <div style="flex:1;text-align:center;">予想で先に進める</div><div style="width:22px;"></div>
    <div style="flex:1;text-align:center;">正解が届く</div><div style="width:22px;"></div>
    <div style="flex:1;text-align:center;color:{ACC};">過去に戻って直す</div></div>
  {shape_row("ロールバック（格闘ゲーム）", "相手の入力を予想して<br>先に進める", "相手の本物の入力が届く", "外れたフレームまで<br>戻って計算し直す")}
  {shape_row("クライアント側予測（FPSの自分の動き）", "自分の動きを手元で<br>先に計算して表示", "サーバーの結果が届く", "食い違っていたら<br>正解の位置に直す")}
  {shape_row("ラグ補償（FPSの当たり判定）", "撃った人は、<br>少し前の世界を見て撃つ", "撃った知らせが<br>サーバーに届く", "サーバーが撃った瞬間に<br>戻して判定")}
</div>"""


if __name__ == "__main__":
    render(figs, HERE / "figs")
