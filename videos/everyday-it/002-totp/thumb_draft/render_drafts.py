"""サムネイル案（a/b/c.html）を PNG に書き出し、幅320pxの縮小版を並べた一覧（small.png）と、原寸を縦に並べた一覧（all.png）も作る。
案Aの背景（pair_bg.png）は、動画冒頭の3D（離れたスマホとサーバー）を、6桁が光った瞬間に、説明の文字を隠して撮ったもの。"""
import json
import sys
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright

HERE = Path(__file__).resolve().parent
VIDEO = HERE.parent
sys.path.insert(0, str(VIDEO))
import render  # noqa: E402

names = ["a", "b", "c"]
with sync_playwright() as p:
    b, page = render.open_page(p)                      # 動画の画面を開く（3Dの準備待ちも含む）
    page.evaluate("G3D.pair.setThumb(true); setT(P(2, .7) + .25)")   # 枠線を太く（サムネイルに縮めても見えるように）
    # 2台の6桁は「同じ数字」が一目でわかるよう、白く大きくする
    page.evaluate("""document.querySelectorAll('[data-k=tp],[data-k=ts]').forEach(e => {
        e.style.opacity = 1; e.style.color = '#fff'; e.style.fontSize = '58px'; e.style.borderWidth = '4px';
        e.style.boxShadow = '0 0 36px rgba(59,130,214,.9)'; })""")
    page.evaluate("document.querySelectorAll('.p3cap, .stamp, #sub, #chapter, #crumb').forEach(e => e.style.visibility = 'hidden')")
    page.screenshot(path=str(HERE / "pair_bg.png"), clip={"x": 0, "y": 0, "width": 1920, "height": 1080})
    b.close()
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome")
    page = b.new_page(viewport={"width": 1280, "height": 720})
    for n in names:
        page.goto((HERE / f"{n}.html").as_uri()); page.wait_for_timeout(400)
        page.screenshot(path=str(HERE / f"{n}.png"))
    b.close()
small = [Image.open(HERE / f"{n}.png").resize((320, 180)) for n in names]
sheet = Image.new("RGB", (320 * 3 + 40, 180 + 20), "white")
for i, s in enumerate(small): sheet.paste(s, (10 + i * 330, 10))
sheet.save(HERE / "small.png")
big = Image.new("RGB", (1280, 720 * 3), "white")
for i, n in enumerate(names): big.paste(Image.open(HERE / f"{n}.png"), (0, i * 720))
big.resize((640, 1080)).save(HERE / "all.png")
print("wrote", [f"{n}.png" for n in names], "small.png", "all.png")
