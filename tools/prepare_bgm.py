"""BGMを動画の長さまでループさせ、声より指定dBだけ小さい音量にそろえる。

  python tools/prepare_bgm.py <動画フォルダ>                  # 曲・音量はシリーズの series.json から
  python tools/prepare_bgm.py <動画フォルダ> --song <曲.mp3>  # その動画だけ別の曲にする

  例: python tools/prepare_bgm.py videos/everyday-it/008-m365-outage

曲の決まり方:
  動画フォルダの1つ上（シリーズのフォルダ）にある series.json の "bgm" を読む。
  --song / --below / --xfade を付けたときは、そちらが優先される。
  曲名をこのコードに書かないのは、シリーズごとに曲を変えられるようにするため（曲を変えるときは series.json だけ直す）。

出力: <動画フォルダ>/audio/bgm_ready.wav（render.py join はこれをそのまま重ねる）

仕組み:
  1. 曲をつなげて動画より長くする。つなぎ目は前の曲の終わりと次の曲の頭を xfade 秒重ねる（クロスフェード）。
     ループ用に作られていない曲でも、終わりの和音がぶつっと切れずに次へ移る。
     2回目以降は曲の頭の無音を飛ばす（そのままだと、つなぎ目で音量が一瞬落ちる）
  2. 声(audio/dialogue.wav)と曲のラウドネス(LUFS)を測り、曲が「声 - below dB」になるよう音量を下げる
  3. 最後の2秒でフェードアウト
"""
import argparse
import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]   # リポジトリ直下（series.json の曲のパスはここから数える）


def lufs(path):
    out = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(path), "-af", "ebur128", "-f", "null", "-"],
                         capture_output=True, text=True).stderr
    return float(re.findall(r"I:\s+(-?[\d.]+) LUFS", out)[-1])


def lead_silence(path, th=-40):
    """曲の頭の、ほぼ無音の秒数を測る。"""
    out = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(path), "-t", "5",
                          "-af", f"silencedetect=n={th}dB:d=0.1", "-f", "null", "-"], capture_output=True, text=True).stderr
    m = re.search(r"silence_start: 0(?:\.0+)?\s.*?silence_end: ([\d.]+)", out, re.S)
    return float(m.group(1)) if m else 0.0


def duration(path):
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)],
                         capture_output=True, text=True).stdout
    return float(out)


def series_bgm(vdir):
    """動画フォルダの1つ上の series.json から BGM の設定を読む。なければ空の設定。"""
    cfg = vdir.resolve().parent / "series.json"
    if not cfg.exists():
        return cfg, {}
    return cfg, json.loads(cfg.read_text(encoding="utf-8")).get("bgm", {})


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("video_dir")
    ap.add_argument("--song", default=None, help="曲ファイル（省略時はシリーズの series.json の bgm.file）")
    ap.add_argument("--below", type=float, default=None, help="声より何dB小さくするか（省略時は series.json、なければ18）")
    ap.add_argument("--xfade", type=float, default=None, help="つなぎ目を重ねる秒数（省略時は series.json、なければ4）")
    ap.add_argument("--skip-head", type=float, default=None, help="2回目以降で飛ばす曲の頭の秒数（省略時は頭の無音を自動で測る）")
    a = ap.parse_args()

    vdir = Path(a.video_dir)
    cfg, bgm = series_bgm(vdir)
    if a.song is None:
        if not bgm.get("file"):
            sys.exit(f"曲が決まっていません。{cfg} の bgm.file に曲のパスを書くか、--song で曲を指定してください")
        a.song = str(ROOT / bgm["file"])
    a.below = a.below if a.below is not None else bgm.get("below", 18)
    a.xfade = a.xfade if a.xfade is not None else bgm.get("xfade", 4)
    if not Path(a.song).exists():
        sys.exit(f"曲ファイルが見つかりません: {a.song}")
    timeline = json.loads((vdir / "audio/timeline.json").read_text())
    need = timeline[-1]["end"] + 3.0                         # 動画の長さ（最後のセリフ + 余白）より少し長く
    song_len = duration(a.song)
    head = a.skip_head if a.skip_head is not None else lead_silence(a.song)
    copies = 1
    while song_len * copies - (a.xfade + head) * (copies - 1) < need:
        copies += 1

    voice, song = lufs(vdir / "audio/dialogue.wav"), lufs(a.song)
    gain = (voice - a.below) - song
    print(f"声 {voice:.1f} LUFS / 曲 {song:.1f} LUFS → 曲を {gain:+.1f} dB（声より {a.below:.0f} dB 小さく）、{copies}回つなぐ（頭の無音 {head:.2f}秒を飛ばす）")

    inputs = sum((["-i", a.song] for _ in range(copies)), [])
    # 2回目以降は頭の無音を飛ばす。重ね方は qsin（中間でも合計の音量が落ちにくい曲線）
    chain, last = [], "[0:a]"
    for i in range(1, copies):
        chain.append(f"[{i}:a]atrim=start={head:.2f},asetpts=PTS-STARTPTS[h{i}]")
        chain.append(f"{last}[h{i}]acrossfade=d={a.xfade}:c1=qsin:c2=qsin[x{i}]")
        last = f"[x{i}]"
    chain.append(f"{last}atrim=0:{need:.2f},volume={gain:.2f}dB,afade=t=out:st={need - 2:.2f}:d=2,aresample=48000[out]")
    out = vdir / "audio/bgm_ready.wav"
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", *inputs, "-filter_complex", ";".join(chain),
                    "-map", "[out]", "-ac", "2", str(out)], check=True)
    print("wrote", out, f"{duration(out):.1f}s", f"{lufs(out):.1f} LUFS")


if __name__ == "__main__":
    main()
