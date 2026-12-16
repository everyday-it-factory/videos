"""note記事の図をHTMLで組み、Chromeで2倍解像度のPNGに書き出すための共通部品。

各記事の make_figs.py から次のように使う:

    from figkit import render, ACC, GRAY, ...
    figs = {"01_example": "<div class='fig'>...</div>"}
    render(figs, out_dir)

デザインの決まり:
- 本文用の図は幅800px（noteの本文幅 約620px で見ても文字が読める大きさ）
- 見出し画像は 1280x670（noteの推奨サイズ）
- 色は「強調1色（ACC）＋グレー」が基本。種類を分けたいときだけ BLUE を足す
"""
from pathlib import Path

from playwright.sync_api import sync_playwright

# 色
INK, GRAY, LINE = "#1F2937", "#6B7280", "#C9CED6"
ACC, ACC_T = "#E4572E", "#FDECE7"      # 強調色とその薄い版
BLUE, BLUE_T = "#2F6FB0", "#E8F0FA"    # 2種類目を区別したいとき

CSS = """
* { box-sizing: border-box; }
body { margin: 0; background: #fff; font-family: 'Noto Sans CJK JP', sans-serif; color: #1F2937; }
.fig { width: 800px; padding: 44px 44px 40px; background: #fff; }
.title { font-size: 30px; font-weight: 700; line-height: 1.45; margin: 0 0 8px; }
.sub { font-size: 18px; color: #6B7280; margin: 0 0 30px; line-height: 1.6; }
.note { font-size: 16px; color: #6B7280; margin-top: 22px; line-height: 1.6; }
.mono { font-family: 'Noto Sans Mono CJK JP', 'DejaVu Sans Mono', monospace; }
.accent { color: #E4572E; }
svg text { font-family: 'Noto Sans CJK JP', sans-serif; }
"""

# SVGの矢印（グレーと強調色）。<svg> の直後に入れて marker-end="url(#ah)" で使う
ARROW_DEFS = f"""<defs>
<marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="{GRAY}"/></marker>
<marker id="ahA" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="{ACC}"/></marker>
</defs>"""


def sbox(x, y, w, h, title, sub, hl=False):
    """SVG用の箱（見出し＋説明の2行）。hl=True で強調色になる。"""
    fill, stroke, sw = (ACC_T, ACC, 3) if hl else ("#fff", LINE, 2)
    cx = x + w / 2
    return f"""<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="14" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"/>
    <text x="{cx}" y="{y + h/2 - 6}" text-anchor="middle" font-size="23" font-weight="700" fill="{INK}">{title}</text>
    <text x="{cx}" y="{y + h/2 + 26}" text-anchor="middle" font-size="17" fill="{GRAY}">{sub}</text>"""


def render(figs: dict, out_dir: Path, chrome: str = "/usr/bin/google-chrome"):
    """figs = {ファイル名: HTML} を out_dir に PNG（2倍解像度）で書き出す。

    各HTMLの最初の .fig 要素だけを切り取って保存する。
    """
    out_dir = Path(out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=chrome)
        page = browser.new_page(device_scale_factor=2, viewport={"width": 1400, "height": 900})
        for name, body in figs.items():
            page.set_content(f"<html><head><meta charset='utf-8'><style>{CSS}</style></head><body>{body}</body></html>")
            page.wait_for_timeout(150)
            page.locator(".fig").first.screenshot(path=str(out_dir / f"{name}.png"))
            print("wrote", name)
        browser.close()
