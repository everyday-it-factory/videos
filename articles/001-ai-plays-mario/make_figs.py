"""記事001「AIがマリオをプレイする動画の裏側」の図を作る。

使い方（リポジトリのルートで）:
    python articles/001-ai-plays-mario/make_figs.py
→ 同じフォルダの figs/ にPNGが書き出される
"""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1] / "tools"))
from figkit import INK, GRAY, LINE, ACC, ACC_T, BLUE, BLUE_T, ARROW_DEFS, sbox, render  # noqa: E402

figs = {}

# ---------------------------------------------------------------- 見出し画像
figs["00_header"] = f"""
<div class="fig" style="width:1280px;height:670px;padding:0;position:relative;overflow:hidden;background:#FFF8F3;">
  <div class="mono" style="position:absolute;inset:0;font-size:30px;line-height:1.9;color:#F3D9CC;letter-spacing:6px;padding:20px 30px;word-break:break-all;">
  00 C3 50 01 FA 6B D1 FE 05 38 0C 3E 01 E0 40 CD 7C 82 FE 82 87 A4 AB AB 00 C3 50 01 FA 6B D1 FE 05 38 0C 3E 01 E0 40 CD 7C 82 FE 82 87 A4 AB AB 00 C3 50 01 FA 6B D1 FE 05 38 0C 3E 01 E0 40 CD 7C 82 FE 82 87 A4 AB AB 00 C3 50 01 FA 6B D1 FE 05 38 0C 3E 01 E0 40 CD 7C 82 FE 82 87 A4 AB AB 00 C3 50 01 FA 6B D1 FE 05 38 0C 3E 01 E0 40 CD 7C 82 FE 82 87 A4 AB AB 00 C3 50 01 FA 6B D1 FE 05 38 0C 3E 01 E0 40 CD 7C 82 FE 82 87 A4 AB AB 00 C3 50 01 FA 6B D1 FE 05 38 0C
  </div>
  <div style="position:absolute;left:90px;top:150px;width:1100px;background:#fff;border-radius:28px;padding:56px 64px;border:2px solid #F0C9B8;">
    <div style="font-size:26px;color:{ACC};font-weight:700;margin-bottom:14px;">IT 身近な疑問</div>
    <div style="font-size:54px;font-weight:700;line-height:1.4;">AIがマリオをプレイする動画の裏側を<br>3つの技術に分解してみた</div>
    <div style="font-size:28px;color:{GRAY};margin-top:22px;">ROM ・ エミュレータ ・ AIの学習</div>
  </div>
</div>"""

# ---------------------------------------------------------------- 図1 ROMの中身
def seg(label, bytes_, kind):
    fill, edge, txt = (ACC_T, ACC, "#9A3412") if kind == "code" else (BLUE_T, BLUE, "#1E4E7E")
    return f"""<div style="flex:1;">
      <div class="mono" style="background:{fill};border:2px solid {edge};border-radius:10px;padding:16px 0;text-align:center;font-size:22px;letter-spacing:1px;color:{txt};font-weight:700;">{bytes_}</div>
      <div style="text-align:center;font-size:19px;margin-top:10px;font-weight:700;color:{txt};">{label}</div></div>"""

figs["01_rom_contents"] = f"""
<div class="fig">
  <div class="title">ROMの中身は、命令とデータが<br>区切りなしに並んだ数字の列</div>
  <div class="sub">カセットのチップを1バイトずつ読み出すと、こうなっている</div>
  <div style="display:flex;gap:12px;">
    {seg("命令", "00 C3 50 01", "code")}
    {seg("ドット絵", "7C 82 FE 82", "data")}
    {seg("テキスト", "87 A4 AB AB", "data")}
    {seg("命令", "FA 6B D1 FE", "code")}
  </div>
  <div style="margin-top:28px;background:#F9FAFB;border-radius:12px;padding:18px 22px;font-size:19px;line-height:1.7;">
    実際のROMには色も名前もついていません。<br>
    <b>どこからどこまでが命令なのか</b>も、解析して見分けるしかありません。
  </div>
  <div class="note">※ 数字は説明用の例です</div>
</div>"""

# ---------------------------------------------------------------- 図2 コンパイルと逆アセンブル
def stage(name, code, hl=False, badge=""):
    border = f"3px solid {ACC}" if hl else f"2px solid {LINE}"
    bg = ACC_T if hl else "#fff"
    b = f'<span style="background:{ACC};color:#fff;font-size:15px;font-weight:700;border-radius:999px;padding:4px 14px;margin-left:12px;vertical-align:middle;">{badge}</span>' if badge else ""
    return f"""<div style="border:{border};background:{bg};border-radius:14px;padding:16px 22px;">
      <div style="font-size:21px;font-weight:700;margin-bottom:8px;">{name}{b}</div>
      <div class="mono" style="font-size:18px;line-height:1.6;color:#374151;white-space:pre;">{code}</div></div>"""

def step(text, sub, color=GRAY):
    return f"""<div style="display:flex;align-items:center;gap:16px;padding:8px 0 8px 40px;">
      <div style="font-size:30px;color:{color};line-height:1;">↓</div>
      <div style="font-size:18px;"><b style="color:{color};">{text}</b><span style="color:{GRAY};">　{sub}</span></div></div>"""

figs["02_compile_flow"] = f"""
<div class="fig">
  <div class="title">コンパイルで消えた名前やコメントは<br>ROMからは戻ってこない</div>
  <div class="sub">吸い出しで手に入るのは2段目。そこから先は人間の解析</div>
  {stage("① 開発者のソースコード", "// 手持ちのポケモンが5匹未満なら\nif (party_count &lt; 5) goto add;")}
  {step("コンパイル", "名前とコメントがここで消える", ACC)}
  {stage("② ROM（機械語）", "FA 6B D1 FE 05 38 0C", True, "吸い出しで手に入るのはここ")}
  {step("逆アセンブル", "命令表と照らし合わせる。機械的にできる")}
  {stage("③ アセンブリ", "LD A, [$D16B]   ; D16B番地を読む\nCP $05          ; 5と比べる")}
  {step("人間の解析", "D16B番地が何なのかを突き止める。何年もかかる")}
  {stage("④ 意味のある名前がついたソース", "party_count  ← D16B番地の正体")}
  <div class="note">※ ①のコードはイメージです</div>
</div>"""

# ---------------------------------------------------------------- 図3 マッチングデコンパイルのループ
figs["03_matching_loop"] = f"""
<div class="fig">
  <div class="title">マッチングデコンパイルは<br>「書く→比べる→直す」の繰り返し</div>
  <div class="sub">正解かどうかを一致率で自動判定できるので、AIに任せやすい</div>
  <svg width="712" height="404" viewBox="-4 -2 720 408">{ARROW_DEFS}
    {sbox(0, 20, 300, 110, "① Cを書く", "機械語から元の形を推測")}
    {sbox(412, 20, 300, 110, "② コンパイルする", "当時と同じコンパイラで")}
    {sbox(412, 270, 300, 110, "③ 元のROMと比べる", "1バイトずつ。一致率が出る")}
    {sbox(0, 270, 300, 110, "④ 差分を見て直す", "どこが違ったかを手がかりに")}
    <g fill="none" stroke="{GRAY}" stroke-width="2.5">
      <path d="M304 75H406" marker-end="url(#ah)"/>
      <path d="M562 134V264" marker-end="url(#ah)"/>
      <path d="M408 325H306" marker-end="url(#ah)"/>
      <path d="M150 266V136" marker-end="url(#ah)"/>
    </g>
    <rect x="236" y="172" width="240" height="56" rx="28" fill="{ACC}"/>
    <text x="356" y="208" text-anchor="middle" font-size="21" font-weight="700" fill="#fff">100%一致で完成</text>
  </svg>
</div>"""

# ---------------------------------------------------------------- 図4 エミュレータでできること
def card(t, d):
    return f"""<div style="border:2px solid {LINE};border-radius:14px;padding:18px 20px;">
      <div style="font-size:21px;font-weight:700;margin-bottom:8px;">{t}</div>
      <div style="font-size:17px;color:#4B5563;line-height:1.6;">{d}</div></div>"""

figs["04_emulator"] = f"""
<div class="fig">
  <div class="title">エミュレータにはできて<br>本物のゲーム機にはできないこと</div>
  <div class="sub">どれも、AIに何百万回も練習させるために欠かせない</div>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;">
    {card("速度制限なしで動かす", "1時間で何百時間分も<br>練習できる")}
    {card("メモリ（RAM）を読む", "マリオの座標や敵の体力を<br>数字として取り出せる")}
    {card("セーブステート", "ボスの手前から、何千回でも<br>一瞬でやり直せる")}
    {card("ボタンをプログラムで押す", "AIが決めた操作を<br>そのまま入力できる")}
    <div style="grid-column:1 / span 2;">{card("何個も同時に起動する", "数十人ぶんの練習を、並べて同時に回せる")}</div>
  </div>
</div>"""

# ---------------------------------------------------------------- 図5 学習ループ
figs["05_learning_loop"] = f"""
<div class="fig">
  <div class="title">AIの学習は、この輪を<br>何百万回も回すだけ</div>
  <div class="sub">人間が設計するのは「観測」「行動」「報酬（点数）」の3つ</div>
  <svg width="712" height="394" viewBox="-4 -2 720 398">{ARROW_DEFS}
    {sbox(0, 30, 270, 110, "AI（頭脳）", "数字を見てボタンを決める")}
    {sbox(442, 30, 270, 110, "ゲーム", "エミュレータで高速実行")}
    {sbox(221, 260, 270, 110, "学習", "点数の高い頭脳を残して直す", True)}
    <g fill="none" stroke="{GRAY}" stroke-width="2.5">
      <path d="M274 85H436" marker-end="url(#ah)"/>
      <path d="M577 144V315H497" marker-end="url(#ah)"/>
      <path d="M217 315H135V146" marker-end="url(#ah)"/>
    </g>
    <text x="356" y="70" text-anchor="middle" font-size="18" font-weight="700" fill="{INK}">ボタンを押す</text>
    <text x="592" y="236" font-size="18" font-weight="700" fill="{INK}">観測と点数</text>
    <text x="120" y="236" text-anchor="end" font-size="18" font-weight="700" fill="{INK}">頭脳を直す</text>
  </svg>
</div>"""

# ---------------------------------------------------------------- 図6 進化
def dots(highlight=None, tint=False, n=64, cols=8):
    cells = []
    for i in range(n):
        if highlight is not None and i in highlight:
            c = ACC
        elif tint:
            c = "#F4A68C"
        else:
            c = "#D1D5DB"
        cells.append(f'<div style="width:18px;height:18px;border-radius:50%;background:{c};"></div>')
    return f'<div style="display:grid;grid-template-columns:repeat({cols},18px);gap:7px;justify-content:center;">{"".join(cells)}</div>'

def col(inner, cap, sub):
    return f"""<div style="flex:1;text-align:center;">
      <div style="height:200px;display:flex;align-items:center;justify-content:center;">{inner}</div>
      <div style="font-size:20px;font-weight:700;margin-top:6px;">{cap}</div>
      <div style="font-size:16px;color:{GRAY};margin-top:4px;line-height:1.5;">{sub}</div></div>"""

arrow_h = f'<div style="font-size:34px;color:{GRAY};padding-top:80px;">→</div>'
top = {3, 10, 22, 29, 37, 44, 51, 60}
figs["06_evolution"] = f"""
<div class="fig">
  <div class="title">動画の学習法は「進化」<br>よかった頭脳を残して、少しずつ変える</div>
  <div class="sub">ボム兵キング戦だけで、これを370世代くり返した</div>
  <div style="display:flex;align-items:flex-start;gap:6px;">
    {col(dots(), "64人で遊ぶ", "全員少しずつ<br>違う頭脳")}
    {arrow_h}
    {col(dots(highlight=top), "上位8人を残す", "点数の高い<br>頭脳だけ")}
    {arrow_h}
    {col(dots(tint=True), "少し変えて64人に", "数字に小さな<br>乱数を足す")}
  </div>
  <div style="margin-top:26px;text-align:center;font-size:20px;font-weight:700;color:{ACC};">↻ 次の世代へ（これを370回）</div>
  <div class="note">※ 残す人数（8人）は説明用の例です</div>
</div>"""

# ---------------------------------------------------------------- 図7 報酬の失敗談
def rrow(tag, tagc, reward, result, hl=False):
    border = f"3px solid {ACC}" if hl else f"2px solid {LINE}"
    bg = ACC_T if hl else "#fff"
    return f"""<div style="display:flex;align-items:stretch;gap:14px;margin-bottom:16px;">
      <div style="width:96px;display:flex;align-items:center;justify-content:center;font-size:20px;font-weight:700;color:#fff;background:{tagc};border-radius:12px;">{tag}</div>
      <div style="flex:1;border:2px solid {LINE};border-radius:12px;padding:14px 18px;">
        <div style="font-size:15px;color:{GRAY};">点数のつけ方</div>
        <div style="font-size:20px;font-weight:700;margin-top:4px;line-height:1.5;">{reward}</div></div>
      <div style="display:flex;align-items:center;font-size:30px;color:{GRAY};">→</div>
      <div style="flex:1;border:{border};background:{bg};border-radius:12px;padding:14px 18px;">
        <div style="font-size:15px;color:{GRAY};">AIの行動</div>
        <div style="font-size:20px;font-weight:700;margin-top:4px;line-height:1.5;">{result}</div></div></div>"""

figs["07_reward"] = f"""
<div class="fig">
  <div class="title">点数のつけ方を変えると<br>AIの行動がまるごと変わる</div>
  <div class="sub">動画の「大砲で飛んでスターを取る」場面の例</div>
  {rrow("最初", "#9CA3AF", "大砲で直接スターを<br>狙わせる", "何世代やっても<br>うまくいかない")}
  {rrow("変更後", ACC, "くぼみの口を<br>通ったら加点", "人間が想定していない<br>登り方を自分で発見", True)}
  <div style="margin-top:14px;background:#F9FAFB;border-radius:12px;padding:18px 22px;font-size:19px;line-height:1.7;">
    AIは「人間が想定した正しいやり方」ではなく、<b>点数が取れるやり方</b>を探す。
  </div>
</div>"""

# ---------------------------------------------------------------- 図8 2つのループ
def cell(text, hl=False):
    border = f"3px solid {ACC}" if hl else f"2px solid {LINE}"
    bg = ACC_T if hl else "#fff"
    return f'<div style="border:{border};background:{bg};border-radius:12px;padding:14px 10px;text-align:center;font-size:20px;font-weight:700;">{text}</div>'

def rowlab(t):
    return f'<div style="display:flex;align-items:center;font-size:18px;font-weight:700;color:{GRAY};">{t}</div>'

down = f'<div></div><div style="text-align:center;font-size:24px;color:{GRAY};line-height:1;">↓</div><div style="text-align:center;font-size:24px;color:{GRAY};line-height:1;">↓</div>'
figs["08_two_loops"] = f"""
<div class="fig">
  <div class="title">デコンパイルもマリオの学習も<br>同じ形のループ</div>
  <div class="sub">共通点は、採点が自動でできること</div>
  <div style="display:grid;grid-template-columns:120px 1fr 1fr;gap:10px 16px;">
    <div></div>
    <div style="text-align:center;font-size:21px;font-weight:700;">デコンパイル</div>
    <div style="text-align:center;font-size:21px;font-weight:700;">マリオの学習</div>
    {rowlab("試す")}{cell("Cを書く")}{cell("ボタンを押す")}
    {down}
    {rowlab("採点（自動）")}{cell("一致率", True)}{cell("点数", True)}
    {down}
    {rowlab("直す")}{cell("書き直す")}{cell("頭脳を直す")}
  </div>
  <div style="margin-top:22px;text-align:center;font-size:20px;font-weight:700;color:{ACC};">↻ 人間が見ていなくても、何万回でも回せる</div>
</div>"""

# ---------------------------------------------------------------- 図9 法律の整理
def lrow(mark, markc, title, desc):
    return f"""<div style="display:flex;gap:18px;align-items:center;border:2px solid {LINE};border-radius:14px;padding:16px 20px;margin-bottom:14px;">
      <div style="width:64px;height:64px;flex:none;border-radius:50%;background:{markc};color:#fff;font-size:30px;font-weight:700;display:flex;align-items:center;justify-content:center;">{mark}</div>
      <div><div style="font-size:21px;font-weight:700;">{title}</div>
      <div style="font-size:17px;color:#4B5563;margin-top:6px;line-height:1.6;">{desc}</div></div></div>"""

figs["09_legal"] = f"""
<div class="fig">
  <div class="title">問題になるのはエミュレータより<br>ROMの手に入れ方</div>
  <div class="sub">漫画でたとえると、エミュレータはビューアアプリ、ROMは漫画の中身</div>
  {lrow("✕", "#DC2626", "ネットの違法ROMをダウンロード", "違法アップロードと知りながらのダウンロードは違法。<br>2021年1月から、プログラムも対象になった")}
  {lrow("△", "#D97706", "自分のカセットから吸い出す", "自分で使うだけなら原則OK。ただしコピーガードを破った複製はNG")}
  {lrow("？", "#6B7280", "エミュレータ本体", "それ自体が直ちに違法とは言えないが、裁判所の判断はまだ出ていない")}
  <div class="note">※ 日本の法律の一般的な整理です。具体的な判断は専門家に確認してください</div>
</div>"""



# ---------------------------------------------------------------- 図10 進化的な方法と強化学習の比較（noteは表に対応していないため画像にする）
def crow(label, a, b, last=False):
    bb = "" if last else f"border-bottom:2px solid {LINE};"
    return f"""<div style="display:grid;grid-template-columns:150px 1fr 1fr;{bb}">
      <div style="padding:18px 16px;font-size:19px;font-weight:700;color:{GRAY};display:flex;align-items:center;">{label}</div>
      <div style="padding:18px 20px;font-size:19px;line-height:1.6;background:{ACC_T};">{a}</div>
      <div style="padding:18px 20px;font-size:19px;line-height:1.6;">{b}</div></div>"""

figs["10_evolution_vs_rl"] = f"""
<div class="fig">
  <div class="title">AIの練習方法は大きく2つ</div>
  <div class="sub">動画で使われているのは、左の「進化的な方法」</div>
  <div style="border:2px solid {LINE};border-radius:14px;overflow:hidden;">
    <div style="display:grid;grid-template-columns:150px 1fr 1fr;border-bottom:2px solid {LINE};">
      <div></div>
      <div style="padding:16px 20px;font-size:21px;font-weight:700;background:{ACC_T};color:#9A3412;">進化的な方法<br><span style="font-size:15px;color:{ACC};">動画はこちら</span></div>
      <div style="padding:16px 20px;font-size:21px;font-weight:700;display:flex;align-items:center;">強化学習</div>
    </div>
    {crow("やり方", "大勢に遊ばせて、<br>よかった個体を残す", "1回ごとに、どの行動が<br>点数につながったかを<br>計算して頭脳を直す")}
    {crow("よいところ", "仕組みが単純。<br>並列に回しやすい", "少ない試行回数で<br>賢くなりやすい")}
    {crow("大変なところ", "とにかく試行回数がいる", "理論も調整も難しい", last=True)}
  </div>
</div>"""

if __name__ == "__main__":
    render(figs, HERE / "figs")
