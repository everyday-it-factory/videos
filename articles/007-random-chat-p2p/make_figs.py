"""記事007「だれかとチャット」のサーバーは、会話を1文字も運んでいない」の図を作る。

使い方（リポジトリのルートで）:
    python articles/007-random-chat-p2p/make_figs.py
→ 同じフォルダの figs/ にPNGが書き出される。書き出したら全部開いて確認すること。
"""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1] / "tools"))
from figkit import INK, GRAY, LINE, ACC, ACC_T, BLUE, BLUE_T, ARROW_DEFS, render  # noqa: E402

BLUE_DEFS = f"""<defs><marker id="ahB" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="{BLUE}"/></marker>
<marker id="ahBig" viewBox="0 0 10 10" refX="9" refY="5" markerUnits="userSpaceOnUse" markerWidth="22" markerHeight="22" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="{ACC}"/></marker></defs>"""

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


def phone_svg(x, y, label, sub="", hl=False):
    """SVGのスマホ（角丸の縦長の箱）"""
    stroke = ACC if hl else INK
    return f"""<rect x="{x}" y="{y}" width="64" height="104" rx="12" fill="#fff" stroke="{stroke}" stroke-width="3"/>
    <rect x="{x + 8}" y="{y + 12}" width="48" height="72" rx="4" fill="{ACC_T if hl else '#F3F4F6'}"/>
    <text x="{x + 32}" y="{y + 130}" text-anchor="middle" font-size="19" font-weight="700" fill="{INK}">{label}</text>
    <text x="{x + 32}" y="{y + 154}" text-anchor="middle" font-size="15" fill="{GRAY}">{sub}</text>"""


def nat_svg(x, y, w=120, h=70, label="NAT", sub=""):
    return f"""<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="10" fill="{BLUE_T}" stroke="{BLUE}" stroke-width="3"/>
    <text x="{x + w/2}" y="{y + h/2 + (-4 if sub else 7)}" text-anchor="middle" font-size="20" font-weight="700" fill="{INK}">{label}</text>
    {f'<text x="{x + w/2}" y="{y + h/2 + 20}" text-anchor="middle" font-size="14" fill="{GRAY}">{sub}</text>' if sub else ''}"""


# ---------------------------------------------------------------- 見出し画像（1280x670）
figs["00_header"] = f"""
<div class="fig" style="width:1280px;height:670px;padding:0;position:relative;overflow:hidden;background:#FFF8F3;">
  <div style="position:absolute;left:90px;top:50px;width:1100px;background:#fff;border-radius:28px;padding:40px 64px;border:2px solid #F0C9B8;">
    <div style="font-size:26px;color:{ACC};font-weight:700;margin-bottom:12px;">IT 身近な疑問</div>
    <div style="font-size:48px;font-weight:700;line-height:1.4;">知らない誰かと、直接つながる。<br>サーバーは会話を運んでいない</div>
    <div style="font-size:25px;color:{GRAY};margin-top:14px;">マッチング ・ シグナリング ・ NATとSTUN ・ 中継を置かない設計</div>
  </div>
  <svg width="1280" height="670" style="position:absolute;left:0;top:0;">
    <!-- サーバー -->
    <rect x="565" y="395" width="150" height="60" rx="12" fill="#fff" stroke="{LINE}" stroke-width="4"/>
    <text x="640" y="433" text-anchor="middle" font-size="24" font-weight="700" fill="{GRAY}">紹介だけ</text>
    <line x1="560" y1="440" x2="330" y2="515" stroke="{LINE}" stroke-width="4" stroke-dasharray="4 8"/>
    <line x1="720" y1="440" x2="950" y2="515" stroke="{LINE}" stroke-width="4" stroke-dasharray="4 8"/>
    <!-- 2台のスマホと直通の管 -->
    <rect x="250" y="490" width="80" height="150" rx="16" fill="#fff" stroke="{INK}" stroke-width="4"/>
    <rect x="261" y="506" width="58" height="104" rx="5" fill="{ACC_T}"/>
    <rect x="950" y="490" width="80" height="150" rx="16" fill="#fff" stroke="{INK}" stroke-width="4"/>
    <rect x="961" y="506" width="58" height="104" rx="5" fill="{ACC_T}"/>
    <line x1="340" y1="565" x2="940" y2="565" stroke="{ACC}" stroke-width="8" stroke-linecap="round"/>
    <rect x="420" y="530" width="120" height="44" rx="22" fill="{ACC}"/>
    <rect x="740" y="556" width="120" height="44" rx="22" fill="#fff" stroke="{ACC}" stroke-width="4"/>
    <circle cx="462" cy="552" r="5" fill="#fff"/><circle cx="480" cy="552" r="5" fill="#fff"/><circle cx="498" cy="552" r="5" fill="#fff"/>
    <circle cx="782" cy="578" r="5" fill="{ACC}"/><circle cx="800" cy="578" r="5" fill="{ACC}"/><circle cx="818" cy="578" r="5" fill="{ACC}"/>
  </svg>
</div>"""


# ---------------------------------------------------------------- 図1 待合室と、お互いの条件
def mark(ok):
    return (f'<span style="color:{ACC};font-weight:700;font-size:22px;">○</span>' if ok
            else f'<span style="color:{GRAY};font-weight:700;font-size:22px;">×</span>')


def wrow(name, me, want, a, b, hl=False):
    border, bg = (ACC, ACC_T) if hl else (LINE, "#fff")
    bw = 3 if hl else 2
    return f"""<div style="display:grid;grid-template-columns:100px 110px 150px 120px 120px;align-items:center;
      border:{bw}px solid {border};background:{bg};border-radius:10px;padding:10px 12px;margin-bottom:8px;font-size:18px;">
      <div style="font-weight:700;">{name}</div><div>{me}</div><div>{want}</div>
      <div style="text-align:center;">{mark(a)}</div><div style="text-align:center;">{mark(b)}</div></div>"""


hdr = f"""<div style="display:grid;grid-template-columns:100px 110px 150px 120px 120px;padding:0 15px 6px;
  font-size:14px;color:{GRAY};font-weight:700;line-height:1.4;">
  <div>待っている人</div><div>年代</div><div>話したい相手</div>
  <div style="text-align:center;">Xの希望に<br>合う？</div><div style="text-align:center;">Xが相手の<br>希望に合う？</div></div>"""

figs["01_waiting_room"] = f"""
<div class="fig">
  <div class="title">マッチングは「お互いに」条件が合う人どうし</div>
  <div class="sub">新しく来た X（20代・20代と話したい）を、待合室の前から順に当てはめる</div>
  <div style="display:flex;align-items:center;gap:12px;margin-bottom:16px;">
    {box("X が来た", "20代 ・ 20代と話したい", "blue", w=300, pad="10px 14px")}
    <div style="font-size:16px;color:{GRAY};">→ 待合室を前から見る</div>
  </div>
  {hdr}
  {wrow("Y1", "30代", "だれでも", False, True)}
  {wrow("Y2", "20代", "30代以上", True, False)}
  {wrow("Y3", "20代", "20代", True, True, hl=True)}
  {wrow("Y4", "20代", "だれでも", True, True)}
  <div style="margin-top:14px;border-left:4px solid {ACC};padding-left:14px;font-size:17px;line-height:1.65;">
    両方が<span class="accent" style="font-weight:700;">○</span>の最初の人（Y3）と組にして、Y3を待合室から出す。<br>
    片方だけ○のY1・Y2とは組まない</div>
  <div class="note">※ 説明のための例。このサービスが条件をどう使っているかの細部は公開されていない</div>
</div>"""


# ---------------------------------------------------------------- 図2 シグナリング（シーケンス図）
AX, SX, BX = 120, 356, 592  # 3者の縦線のx座標


def msg(y, x1, x2, label, color=GRAY, mk="ah", lx=None):
    mk = "ahB" if color == BLUE else mk
    lx = lx if lx is not None else (x1 + x2) / 2
    return f"""<line x1="{x1}" y1="{y}" x2="{x2 - (8 if x2 > x1 else -8)}" y2="{y}" stroke="{color}" stroke-width="3" marker-end="url(#{mk})"/>
    <text x="{lx}" y="{y - 10}" text-anchor="middle" font-size="16" font-weight="700" fill="{color}">{label}</text>"""


def step(y, n):
    return f"""<circle cx="22" cy="{y}" r="15" fill="{INK}"/><text x="22" y="{y + 6}" text-anchor="middle" font-size="16" font-weight="700" fill="#fff">{n}</text>"""


seq = f"""<svg width="712" height="540">{ARROW_DEFS}{BLUE_DEFS}
  <rect x="{AX - 60}" y="0" width="120" height="44" rx="10" fill="#fff" stroke="{INK}" stroke-width="2"/>
  <text x="{AX}" y="29" text-anchor="middle" font-size="20" font-weight="700" fill="{INK}">Aさん</text>
  <rect x="{SX - 70}" y="0" width="140" height="44" rx="10" fill="#F3F4F6" stroke="{LINE}" stroke-width="2"/>
  <text x="{SX}" y="29" text-anchor="middle" font-size="20" font-weight="700" fill="{GRAY}">サーバー</text>
  <rect x="{BX - 60}" y="0" width="120" height="44" rx="10" fill="#fff" stroke="{INK}" stroke-width="2"/>
  <text x="{BX}" y="29" text-anchor="middle" font-size="20" font-weight="700" fill="{INK}">Bさん</text>
  <line x1="{AX}" y1="44" x2="{AX}" y2="530" stroke="{LINE}" stroke-width="2" stroke-dasharray="5 5"/>
  <line x1="{SX}" y1="44" x2="{SX}" y2="318" stroke="{LINE}" stroke-width="2" stroke-dasharray="5 5"/>
  <line x1="{BX}" y1="44" x2="{BX}" y2="530" stroke="{LINE}" stroke-width="2" stroke-dasharray="5 5"/>

  {step(95, 1)}
  {msg(95, AX, SX, "探しています")}
  {msg(95, BX, SX, "探しています")}
  {step(150, 2)}
  <rect x="{SX - 100}" y="128" width="200" height="40" rx="8" fill="#fff" stroke="{LINE}" stroke-width="2"/>
  <text x="{SX}" y="155" text-anchor="middle" font-size="16" font-weight="700" fill="{INK}">AとBを組にする</text>
  {step(225, 3)}
  {msg(225, AX, SX, "オファー", BLUE)}
  {msg(225, SX, BX, "そのまま渡す", BLUE)}
  {step(300, 4)}
  {msg(300, BX, SX, "アンサー", BLUE)}
  {msg(300, SX, AX, "そのまま渡す", BLUE)}
  <text x="{SX}" y="355" text-anchor="middle" font-size="15" fill="{GRAY}">紹介状の中身：通信の種類・暗号の確認用の情報・住所の候補</text>
  <text x="{SX}" y="390" text-anchor="middle" font-size="15" fill="{GRAY}">（住所の候補は見つかるたびに、同じようにサーバー経由で送る）</text>

  {step(470, 5)}
  <line x1="{AX + 8}" y1="470" x2="{BX - 10}" y2="470" stroke="{ACC}" stroke-width="5" marker-end="url(#ahBig)" marker-start="url(#ahBig)"/>
  <rect x="{SX - 120}" y="486" width="240" height="34" rx="17" fill="{ACC_T}"/>
  <text x="{SX}" y="509" text-anchor="middle" font-size="17" font-weight="700" fill="{ACC}">会話はAとBの間で直接</text>
  <text x="{SX}" y="448" text-anchor="middle" font-size="15" fill="{GRAY}">サーバーはここに関わらない</text>
</svg>"""

figs["02_signaling"] = f"""
<div class="fig">
  <div class="title">サーバーの仕事は、組にすることと<br>紹介状（SDP）を運ぶことだけ</div>
  <div class="sub">2人はまだ直接話せないので、最初の手紙はサーバーが運ぶ（シグナリング）</div>
  {seq}
  <div class="note">※ WebRTCを使っていると仮定した、一般的な流れ。このサービスの内部は公開されていない</div>
</div>"""


# ---------------------------------------------------------------- 図3 NATとSTUN
nat = f"""<svg width="712" height="330">{ARROW_DEFS}
  <rect x="0" y="10" width="300" height="300" rx="16" fill="#F9FAFB" stroke="{LINE}" stroke-width="2" stroke-dasharray="6 6"/>
  <text x="20" y="40" font-size="16" font-weight="700" fill="{GRAY}">内側（家・携帯会社の中）</text>
  {phone_svg(40, 100, "スマホA", "192.168.1.10")}
  {nat_svg(240, 135, 120, 70, "NAT", "住所を書き換え")}
  <text x="420" y="40" font-size="16" font-weight="700" fill="{GRAY}">外（インターネット）</text>
  <rect x="540" y="125" width="160" height="90" rx="14" fill="#fff" stroke="{INK}" stroke-width="2"/>
  <text x="620" y="165" text-anchor="middle" font-size="20" font-weight="700" fill="{INK}">STUN</text>
  <text x="620" y="192" text-anchor="middle" font-size="20" font-weight="700" fill="{INK}">サーバー</text>

  <line x1="110" y1="140" x2="232" y2="150" stroke="{GRAY}" stroke-width="3" marker-end="url(#ah)"/>
  <text x="170" y="104" text-anchor="middle" font-size="14" fill="{GRAY}">送り主</text>
  <text x="170" y="124" text-anchor="middle" font-size="14" fill="{GRAY}">192.168.1.10:5000</text>
  <line x1="368" y1="150" x2="532" y2="150" stroke="{GRAY}" stroke-width="3" marker-end="url(#ah)"/>
  <text x="450" y="118" text-anchor="middle" font-size="14" fill="{GRAY}">送り主が書き換わる</text>
  <text x="450" y="138" text-anchor="middle" font-size="15" font-weight="700" fill="{INK}">203.0.113.5:40001</text>

  <line x1="540" y1="195" x2="376" y2="195" stroke="{ACC}" stroke-width="3" marker-end="url(#ahA)"/>
  <line x1="240" y1="195" x2="118" y2="185" stroke="{ACC}" stroke-width="3" marker-end="url(#ahA)"/>
  <rect x="330" y="230" width="370" height="70" rx="12" fill="{ACC_T}" stroke="{ACC}" stroke-width="2"/>
  <text x="515" y="258" text-anchor="middle" font-size="16" fill="{INK}">「あなたは 203.0.113.5 の</text>
  <text x="515" y="284" text-anchor="middle" font-size="16" fill="{INK}">40001番から届きましたよ」</text>
</svg>"""

figs["03_nat_stun"] = f"""
<div class="fig">
  <div class="title">スマホは「外から見た自分の住所」を知らない。<br>STUNサーバーに教えてもらう</div>
  <div class="sub">NATが送り主の住所と番号を書き換えるので、外からは別の住所に見える</div>
  {nat}
  <div style="margin-top:10px;border-left:4px solid {ACC};padding-left:14px;font-size:17px;line-height:1.65;">
    教えてもらった住所（server reflexive）を、内側の住所（host）と一緒に<br>
    「住所の候補」として紹介状に書き、相手に渡す</div>
  <div class="note">※ 住所と番号は説明用の例</div>
</div>"""


# ---------------------------------------------------------------- 図4 ホールパンチング
def punch_panel(title, both):
    if both:
        arrows = f"""<line x1="176" y1="62" x2="534" y2="62" stroke="{ACC}" stroke-width="3" marker-end="url(#ahA)"/>
        <line x1="536" y1="92" x2="178" y2="92" stroke="{ACC}" stroke-width="3" marker-end="url(#ahA)"/>
        <text x="356" y="135" text-anchor="middle" font-size="15" font-weight="700" fill="{ACC}">お互いの返事が通る</text>"""
    else:
        arrows = f"""<line x1="176" y1="75" x2="470" y2="75" stroke="{GRAY}" stroke-width="3"/>
        <text x="500" y="89" text-anchor="middle" font-size="40" font-weight="700" fill="{ACC}">×</text>
        <text x="356" y="135" text-anchor="middle" font-size="15" fill="{GRAY}">Bの側のNATにとっては知らない相手なので、捨てる</text>"""
    doorB = "扉 開" if both else "閉じたまま"
    return f"""<div style="font-size:19px;font-weight:700;margin:6px 0 4px;">{title}</div>
    <svg width="712" height="150">{ARROW_DEFS}
      <rect x="0" y="40" width="70" height="70" rx="10" fill="#fff" stroke="{INK}" stroke-width="2"/>
      <text x="35" y="82" text-anchor="middle" font-size="18" font-weight="700" fill="{INK}">A</text>
      {nat_svg(80, 40, 90, 70, "NAT", "扉 開")}
      <rect x="642" y="40" width="70" height="70" rx="10" fill="#fff" stroke="{INK}" stroke-width="2"/>
      <text x="677" y="82" text-anchor="middle" font-size="18" font-weight="700" fill="{INK}">B</text>
      {nat_svg(542, 40, 90, 70, "NAT", doorB)}
      {arrows}
    </svg>"""


figs["04_hole_punching"] = f"""
<div class="fig">
  <div class="title">お互いに向けて送ると、<br>両方のNATに「通してよい」扉が開く</div>
  <div class="sub">NATは基本的に「内側から先に送った相手」からの返事しか通さない</div>
  {punch_panel("片方だけ送ると…", False)}
  <div style="border-top:2px dashed {LINE};margin:8px 0;"></div>
  {punch_panel("お互いに送ると（ホールパンチング）", True)}
  <div style="margin-top:6px;border-left:4px solid {ACC};padding-left:14px;font-size:17px;line-height:1.65;">
    Aが送るとAのNATは「Bからの返事は通す」と覚える。Bも同じことをする。<br>
    ICEでは、確認を受けた側がすぐ送り返すので、この形が自然にできる</div>
</div>"""


# ---------------------------------------------------------------- 図5 つながる・つながらない・中継する
def route(num, title, flow, verdict, kind):
    border, bg = {"acc": (ACC, ACC_T), "plain": (LINE, "#fff"), "blue": (BLUE, BLUE_T)}[kind]
    return f"""<div style="border:3px solid {border};background:{bg};border-radius:14px;padding:14px 18px;margin-bottom:12px;">
      <div style="display:flex;align-items:baseline;gap:10px;">
        <div style="font-size:20px;font-weight:700;">{num}　{title}</div></div>
      <div style="font-size:18px;margin:8px 0 6px;" class="mono">{flow}</div>
      <div style="font-size:16px;color:#4B5563;line-height:1.55;">{verdict}</div></div>"""


figs["05_three_routes"] = f"""
<div class="fig">
  <div class="title">直接つながる・つながらない・中継する。<br>このサービスは中継を置いていない（推測）</div>
  <div class="sub">NATの番号の割り当て方しだいで、STUNで調べた住所が使えないことがある</div>
  {route("①", "直接つながる", "A ─── NAT ─── NAT ─── B",
         "STUNで調べた番号が、相手から送っても使える。このサービスで会話できるのはこの場合", "acc")}
  {route("②", "直接つながらない", "A ─── NAT ─✕─ NAT ─── B",
         "相手ごとに番号を変えるNAT（RFC 4787の3つめ）や、NATが2段重なる回線。<br>このサービスでは「次の相手を探すか、別の回線で」", "plain")}
  {route("③", "中継サーバー（TURN）を通す", "A ─── NAT ─── TURN ─── NAT ─── B",
         "多くのサービスは②のときにこれを使う。<br>つながるが、データがサーバーを通り、通信費がかかる。<br>集計例では22%の会議で中継が必要だった（callstats.io、2016年公開）", "blue")}
  <div class="note">出典: RFC 4787、RFC 7021、webrtcHacks（2016年）、サービスの「使い方とルール」</div>
</div>"""


# ---------------------------------------------------------------- 図6 再読み込みからの復元
figs["06_reconnect"] = f"""
<div class="fig">
  <div class="title">再読み込みで管は切れる。<br>紹介からやり直して、会話を戻す</div>
  <div class="sub">「同じタブで再読み込みして、つながり直せたら会話を復元」の流れ（推測）</div>
  <div style="display:grid;grid-template-columns:1fr 250px;gap:22px;align-items:start;">
    <div>
      {box("同じタブで再読み込み", "", "plain", pad="10px 14px")}
      {down()}
      {box("直通の管が切れる", "管はページの中のJavaScriptが持っているので、<br>ページと一緒に消える", "plain", pad="10px 14px")}
      {down()}
      {box("サーバーに「さっきの相手と、つなぎ直したい」", "", "plain", pad="10px 14px")}
      {down()}
      {box("紹介状と住所の候補を、交換し直す", "第2章・第3章の手順をもう一度", "plain", pad="10px 14px")}
      {down("つながった", ACC)}
      {box("保存しておいた会話を画面に戻す", "", "acc", pad="10px 14px")}
    </div>
    <div style="padding-top:4px;">
      {box("sessionStorage", "タブごとの保存場所。<br>再読み込みでは残り、<br>タブを閉じると消える", "blue", pad="12px 12px")}
      <div style="text-align:center;font-size:15px;color:{BLUE};font-weight:700;margin:6px 0 18px;">ここに会話を入れておく</div>
      {box("つながり直せないとき", "相手がもういない<br>回線の組み合わせが悪い<br>（第4章）<br>→ 復元できない", "dash", pad="12px 12px")}
    </div>
  </div>
  <div class="note">※ 内部は公開されていない。「使い方とルール」の説明とブラウザの仕組みからの推測</div>
</div>"""


# ---------------------------------------------------------------- 図7 荒らし対策の置き場所
def side(title, what, good, bad, kind):
    border, bg = {"acc": (ACC, ACC_T), "blue": (BLUE, BLUE_T)}[kind]
    return f"""<div style="border:3px solid {border};border-radius:14px;overflow:hidden;">
      <div style="background:{bg};padding:12px 14px;font-size:20px;font-weight:700;text-align:center;">{title}</div>
      <div style="padding:14px 16px;font-size:16px;line-height:1.6;">
        <div style="font-weight:700;margin-bottom:4px;">数えるもの</div><div style="margin-bottom:12px;">{what}</div>
        <div style="font-weight:700;margin-bottom:4px;">よいところ</div><div style="margin-bottom:12px;">{good}</div>
        <div style="font-weight:700;margin-bottom:4px;color:{ACC};">限界</div><div>{bad}</div>
      </div></div>"""


cgn = f"""<svg width="712" height="120">{ARROW_DEFS}
  {''.join(f'<rect x="{20 + i * 62}" y="22" width="44" height="70" rx="8" fill="#fff" stroke="{ACC if i == 0 else INK}" stroke-width="2"/>' for i in range(5))}
  <text x="40" y="112" text-anchor="middle" font-size="13" fill="{ACC}" font-weight="700">連打する人</text>
  <line x1="330" y1="57" x2="398" y2="57" stroke="{GRAY}" stroke-width="3" marker-end="url(#ah)"/>
  {nat_svg(406, 22, 130, 70, "携帯会社の", "NAT（CGN）")}
  <line x1="540" y1="57" x2="590" y2="57" stroke="{GRAY}" stroke-width="3" marker-end="url(#ah)"/>
  <text x="652" y="50" text-anchor="middle" font-size="15" font-weight="700" fill="{INK}">外からは</text>
  <text x="652" y="72" text-anchor="middle" font-size="15" font-weight="700" fill="{INK}">同じ住所1つ</text>
</svg>"""

figs["07_moderation"] = f"""
<div class="fig">
  <div class="title">会話を見ないサーバーは、<br>「出入りの仕方」で荒らしを止める</div>
  <div class="sub">「使い方とルール」に書かれた2つの制限と、その置き場所</div>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:18px;">
    {side("ブラウザの中で数える", "短時間の相手替えが、<br>特定の性別に偏っていないか<br>→ 24時間「次の相手を探す」を制限",
          "サーバーに記録を残さずに済む", "本人がブラウザのデータを消すと、<br>数え直しになる", "blue")}
    {side("サーバーで数える", "短時間の再検索の回数<br>→ 接続元のIPアドレスからの<br>アクセスを制限",
          "本人には消せない", "大勢で1つの住所を共有する回線では、<br>巻き添えが起こりうる（下）", "acc")}
  </div>
  <div style="font-size:16px;font-weight:700;color:{GRAY};margin:18px 0 0;">巻き添えが起こる理由：キャリアグレードNAT</div>
  {cgn}
  <div class="note">出典: サービスの「使い方とルール」、総務省の手順書（IPv4アドレス枯渇時の諸課題）</div>
</div>"""


# ---------------------------------------------------------------- 図8 サーバー中継型と紹介だけ型
def crow(label, a, b, hl=False):
    return f"""<div style="display:grid;grid-template-columns:170px 1fr 1fr;border-top:2px solid {LINE};">
      <div style="padding:12px 10px;font-size:17px;font-weight:700;">{label}</div>
      <div style="padding:12px 10px;font-size:16px;line-height:1.5;">{a}</div>
      <div style="padding:12px 10px;font-size:16px;line-height:1.5;background:{ACC_T};{'font-weight:700;' if hl else ''}">{b}</div></div>"""


figs["08_compare"] = f"""
<div class="fig">
  <div class="title">会話をサーバーが運ぶか、紹介だけするか。<br>何を優先した設計かの違い</div>
  <div class="sub">右が、このサービスの作り（説明からの推測を含む）</div>
  <div style="border:2px solid {LINE};border-radius:12px;overflow:hidden;">
    <div style="display:grid;grid-template-columns:170px 1fr 1fr;">
      <div></div>
      <div style="padding:12px 10px;font-size:18px;font-weight:700;text-align:center;">サーバーが運ぶ<br><span style="font-size:14px;color:{GRAY};font-weight:400;">一般的なチャット</span></div>
      <div style="padding:12px 10px;font-size:18px;font-weight:700;text-align:center;background:{ACC_T};color:{ACC};">紹介だけする<br><span style="font-size:14px;color:{GRAY};font-weight:400;">だれかとチャット</span></div>
    </div>
    {crow("会話の通り道", "利用者 → サーバー → 相手", "利用者 → 相手（直接）", True)}
    {crow("サーバーの通信量", "会話の分だけ増える", "紹介状の分だけ")}
    {crow("つながりやすさ", "サーバーに届けばつながる", "つながらない回線がある")}
    {crow("相手に見える住所", "見えない（サーバーの住所だけ）", "外から見た住所が届く")}
    {crow("荒らし対策の材料", "会話の中身も、出入りも", "出入りの仕方だけ")}
  </div>
</div>"""


if __name__ == "__main__":
    render(figs, HERE / "figs")
