"""scene.html を1コマずつ撮影して、音声つきのMP4にする。

使い方:
    python render.py preview 3.2 12 20.1      # 指定した秒のコマだけPNGで書き出す（確認用、preview/ に出る）
    python render.py full 0 23 scene0.mp4      # 0〜23秒を音声つきで書き出す
    python render.py sheet s.png 3 12 20       # 指定した秒のコマを縮小して1枚の一覧にする
    python render.py parts                     # 章ごとに parts/NN.mp4 を書き出す（python render.py parts 2 で章2だけ）
    python render.py join final.mp4 audio/bgm_ready.wav   # 章をつないで、セリフとBGMを重ねる（BGMは tools/prepare_bgm.py で下ごしらえ。曲はシリーズの series.json で決まる）

前準備（README の「動画の作り方」）:
    台本を push → GitHub Actions が音声を作る → python ../../../tools/gemini_tts/gemini_dialogue_audio.py align .
    （audio/dialogue.wav と audio/timeline.json ができる）
"""
import json
import os
import subprocess
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

HERE = Path(__file__).resolve().parent
FPS = 30
W, H = 1920, 1080
TAIL = 2.5  # 最後のセリフのあとに残す秒数
# 音量をYouTubeの基準近く（-15 LUFS）にそろえる。YouTubeは大きすぎる音は下げるが、小さい音は上げない
LOUD = "loudnorm=I=-15:TP=-1.5:LRA=11,aresample=48000"


def load_data():
    timeline = json.loads((HERE / "audio/timeline.json").read_text())
    speakers = json.loads((HERE / "voices.json").read_text(encoding="utf-8"))["speakers"]
    # 画面の切り替えはセリフの開始(L)・終了(E)時刻に合わせる（scene.html の L(i), E(i)）
    # 字幕には話者の名前（voices.json の name）を出す
    return {"texts": [t["text"] for t in timeline], "who": [t["who"] for t in timeline],
            "names": {k: v["name"] for k, v in speakers.items()},
            "L": [t["start"] for t in timeline], "E": [t["end"] for t in timeline]}


def open_page(p):
    # --allow-file-access-from-files: file:// で開いた scene.html から three.js（ESモジュール）を読み込むために必要
    browser = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--allow-file-access-from-files"])
    page = browser.new_page(viewport={"width": W, "height": H}, device_scale_factor=1)
    page.on("pageerror", lambda e: print("ページのエラー:", e))
    page.goto((HERE / "scene.html").as_uri())
    # 3Dの部分（type="module"）は読み込みが遅れるので、準備ができるまで待ってから init する
    page.wait_for_function("window.G3D && window.G3D.ready === true", timeout=30000)
    page.evaluate(f"init({json.dumps(load_data(), ensure_ascii=False)})")
    # 画面に画像を使っている場合に備えて、すべて読み込まれるまで待つ
    page.wait_for_function("[...document.images].every(i => i.complete && i.naturalWidth > 0)")
    page.wait_for_timeout(300)
    return browser, page


def preview(times, sheet=None):
    """指定した秒のコマを書き出す。sheet を渡すと、縮小して1枚の一覧画像にまとめる。"""
    from io import BytesIO
    from PIL import Image, ImageDraw
    out = HERE / "preview"
    out.mkdir(exist_ok=True)
    shots = []
    with sync_playwright() as p:
        browser, page = open_page(p)
        for t in times:
            page.evaluate(f"setT({t})")
            png = page.screenshot()
            if sheet:
                shots.append((t, Image.open(BytesIO(png)).convert("RGB")))
            else:
                (out / f"t{t:06.2f}.png").write_bytes(png)
        browser.close()
    if sheet:
        cols, w, h = 3, 640, 360
        img = Image.new("RGB", (cols * w, -(-len(shots) // cols) * h), "white")
        for i, (t, s) in enumerate(shots):
            img.paste(s.resize((w, h)), ((i % cols) * w, (i // cols) * h))
            ImageDraw.Draw(img).rectangle(((i % cols) * w, (i // cols) * h, (i % cols) * w + 90, (i // cols) * h + 26), fill="black")
            ImageDraw.Draw(img).text(((i % cols) * w + 6, (i // cols) * h + 5), f"{t:.1f}s", fill="white")
        img.save(out / sheet)
    print("preview done", len(times))


def full(start, end, name):
    final = HERE / name
    silent = HERE / (final.stem + ".video.tmp.mp4")
    tmp = HERE / (final.stem + ".tmp.mp4")
    ff = subprocess.Popen(
        ["ffmpeg", "-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", str(FPS), "-i", "-",
         "-c:v", "libx264", "-crf", "18", "-preset", "veryfast", "-pix_fmt", "yuv420p", str(silent)],
        stdin=subprocess.PIPE)
    with sync_playwright() as p:
        browser, page = open_page(p)
        f0, f1 = round(start * FPS), round(end * FPS)
        for f in range(f0, f1):
            page.evaluate(f"setT({f / FPS})")
            ff.stdin.write(page.screenshot(type="jpeg", quality=92))
            if (f - f0) % 150 == 0:
                print(f"frame {f - f0}/{f1 - f0}", flush=True)
        browser.close()
    ff.stdin.close()
    if ff.wait() != 0:
        sys.exit("ffmpeg (video) failed")
    # 映像はそのままコピーし、同じ区間の音声を重ねる
    r = subprocess.run(
        ["ffmpeg", "-y", "-loglevel", "error", "-i", str(silent),
         "-ss", str(start), "-t", str(end - start), "-i", str(HERE / "audio/dialogue.wav"),
         "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k",
         "-movflags", "+faststart", "-shortest", str(tmp)])
    silent.unlink(missing_ok=True)
    if r.returncode != 0:
        sys.exit("ffmpeg (audio) failed")
    os.replace(tmp, final)  # 成功したときだけ完成品の名前にする
    print("done", final)


def render_video(f0, f1, out_path, page):
    """f0〜f1コマを撮影して、音声なしのMP4にする（一時ファイルに書いて、成功したら改名）。"""
    tmp = out_path.with_suffix(".tmp.mp4")
    ff = subprocess.Popen(
        ["ffmpeg", "-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", str(FPS), "-i", "-",
         "-c:v", "libx264", "-crf", "18", "-preset", "veryfast", "-pix_fmt", "yuv420p", str(tmp)],
        stdin=subprocess.PIPE)
    for f in range(f0, f1):
        page.evaluate(f"setT({f / FPS})")
        ff.stdin.write(page.screenshot(type="jpeg", quality=92))
    ff.stdin.close()
    if ff.wait() != 0:
        sys.exit("ffmpeg failed")
    os.replace(tmp, out_path)


def chapter_bounds():
    """章の切れ目（コマ番号）。最後のセリフのあと TAIL 秒で終わる。"""
    timeline = json.loads((HERE / "audio/timeline.json").read_text())
    starts, prev = [], None
    for t in timeline:
        if t["scene"] != prev:
            starts.append(round(t["start"] * FPS)); prev = t["scene"]
    starts[0] = 0
    end = round((timeline[-1]["end"] + TAIL) * FPS)
    return list(zip(starts, starts[1:] + [end]))


def parts(only=None):
    """章ごとに parts/NN.mp4 を書き出す。only を渡すとその章だけ。"""
    d = HERE / "parts"
    d.mkdir(exist_ok=True)
    with sync_playwright() as p:
        browser, page = open_page(p)
        for i, (f0, f1) in enumerate(chapter_bounds()):
            if only is not None and i not in only:
                continue
            render_video(f0, f1, d / f"{i:02d}.mp4", page)
            print(f"part {i}: {f0 / FPS:.1f}-{f1 / FPS:.1f}s", flush=True)
        browser.close()


def join(name, bgm=None):
    """章ごとのMP4を -c copy でつなぎ、セリフ音声（とBGM）を重ねる。"""
    d = HERE / "parts"
    n = len(chapter_bounds())
    (d / "list.txt").write_text("".join(f"file '{i:02d}.mp4'\n" for i in range(n)))
    video = d / "joined.mp4"
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", str(d / "list.txt"),
                    "-c", "copy", str(video)], check=True)
    final, tmp = HERE / name, HERE / (Path(name).stem + ".tmp.mp4")
    cmd = ["ffmpeg", "-y", "-loglevel", "error", "-i", str(video), "-i", str(HERE / "audio/dialogue.wav")]
    if bgm:
        # BGMは tools/prepare_bgm.py でループ・音量調整・フェードアウト済みのものを、そのまま重ねる
        cmd += ["-i", str(bgm), "-filter_complex",
                f"[1:a]apad[v];[v][2:a]amix=inputs=2:duration=shortest:normalize=0,{LOUD}[a]",
                "-map", "0:v", "-map", "[a]"]
    else:
        cmd += ["-filter_complex", f"[1:a]apad,{LOUD}[a]", "-map", "0:v", "-map", "[a]"]
    cmd += ["-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", str(tmp)]
    subprocess.run(cmd, check=True)
    os.replace(tmp, final)
    print("done", final)


if __name__ == "__main__":
    cmd = sys.argv[1]
    if cmd == "preview":
        preview([float(x) for x in sys.argv[2:]])
    elif cmd == "sheet":                     # python render.py sheet out.png 3 12 20 ...
        preview([float(x) for x in sys.argv[3:]], sheet=sys.argv[2])
    elif cmd == "parts":                     # python render.py parts [章番号...]
        parts({int(x) for x in sys.argv[2:]} or None)
    elif cmd == "join":                      # python render.py join final.mp4 [bgm.wav]
        join(sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else None)
    else:
        full(float(sys.argv[2]), float(sys.argv[3]), sys.argv[4])
