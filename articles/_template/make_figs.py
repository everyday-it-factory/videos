"""記事NNN「【タイトル】」の図を作る。

使い方（リポジトリのルートで）:
    python articles/NNN-slug/make_figs.py
→ 同じフォルダの figs/ にPNGが書き出される。書き出したら全部開いて確認すること。
"""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1] / "tools"))
from figkit import INK, GRAY, LINE, ACC, ACC_T, BLUE, BLUE_T, ARROW_DEFS, sbox, render  # noqa: E402

figs = {}

# ---------------------------------------------------------------- 見出し画像（1280x670）
figs["00_header"] = f"""
<div class="fig" style="width:1280px;height:670px;padding:0;position:relative;overflow:hidden;background:#FFF8F3;">
  <div style="position:absolute;left:90px;top:150px;width:1100px;background:#fff;border-radius:28px;padding:56px 64px;border:2px solid #F0C9B8;">
    <div style="font-size:26px;color:{ACC};font-weight:700;margin-bottom:14px;">IT 身近な疑問</div>
    <div style="font-size:54px;font-weight:700;line-height:1.4;">【タイトル1行目】<br>【タイトル2行目】</div>
    <div style="font-size:28px;color:{GRAY};margin-top:22px;">【キーワード ・ キーワード ・ キーワード】</div>
  </div>
</div>"""

# ---------------------------------------------------------------- 図1 【何の図か】
figs["01_example"] = f"""
<div class="fig">
  <div class="title">【図のタイトル：言いたいことを1文で】</div>
  <div class="sub">【補足】</div>
  <svg width="712" height="200" viewBox="-4 -2 720 204">{ARROW_DEFS}
    {sbox(0, 60, 220, 90, "入力", "例: 〇〇")}
    <path d="M 230 105 L 470 105" stroke="{GRAY}" stroke-width="3" marker-end="url(#ah)"/>
    {sbox(480, 60, 220, 90, "出力", "例: 〇〇", hl=True)}
  </svg>
</div>"""

if __name__ == "__main__":
    render(figs, HERE / "figs")
