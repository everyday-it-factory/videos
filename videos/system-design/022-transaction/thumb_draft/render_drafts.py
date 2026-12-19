"""サムネイル案（a/b/c.html）を PNG に書き出し、幅320pxの縮小版を並べた一覧（small.png）と、原寸を縦に並べた一覧（all.png）も作る。"""
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright

HERE = Path(__file__).resolve().parent
import sys
names = sys.argv[1:] or sorted(f.stem for f in HERE.glob("*.html"))
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome")
    page = b.new_page(viewport={"width": 1280, "height": 720})
    for n in names:
        page.goto((HERE / f"{n}.html").as_uri()); page.wait_for_timeout(400)
        page.screenshot(path=str(HERE / f"{n}.png"))
    b.close()
small = [Image.open(HERE / f"{n}.png").resize((320, 180)) for n in names]
sheet = Image.new("RGB", (330 * len(names) + 10, 180 + 20), "white")
for i, s in enumerate(small): sheet.paste(s, (10 + i * 330, 10))
sheet.save(HERE / "small.png")
big = Image.new("RGB", (1280, 720 * len(names)), "white")
for i, n in enumerate(names): big.paste(Image.open(HERE / f"{n}.png"), (0, i * 720))
big.resize((640, 360 * len(names))).save(HERE / "all.png")
print("wrote", [f"{n}.png" for n in names], "small.png", "all.png")
