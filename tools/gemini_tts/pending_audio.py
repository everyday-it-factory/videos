"""音声（Gemini TTS のチャンク）がまだそろっていない動画を探す。毎日の定期実行（.github/workflows/gemini-tts-daily.yml）で使う。

使い方:
  python tools/gemini_tts/pending_audio.py <リポジトリのフォルダ>
    → 音声が足りない動画を1行ずつ「videos/<シリーズ>/<動画> 足りない数 全部の数」で出す。そろっていれば何も出さない

しくみ:
  対象は voices.json が置いてある動画フォルダ（gemini-tts.yml と同じ決まり）。
  チャンクの分け方と名前は、渡したフォルダ（ブランチ）の中にある gemini_dialogue_audio.py に計算させる。
  ブランチによってツールの版が違っても、そのブランチで実際に作られる名前と同じになるようにするため
  （main の版で数えると、名前の付け方が変わったときに「足りない」と誤って数え、無料枠を無駄にしかねない）。
  Gemini には何も問い合わせない（無料枠を使わない）。標準ライブラリだけで動く。
"""
import importlib.util
import sys
from pathlib import Path


def load_tool(root: Path):
    path = root / "tools" / "gemini_tts" / "gemini_dialogue_audio.py"
    spec = importlib.util.spec_from_file_location("gemini_dialogue_audio_of_branch", path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def pending(root: Path):
    tool = load_tool(root)
    out = []
    for voices in sorted(root.glob("videos/*/*/voices.json")):
        folder = voices.parent
        if folder.name.startswith("_") or folder.parent.name.startswith("_"):   # 雛形は除く
            continue
        if hasattr(tool, "chunks_of"):
            # voices.json の chunk_chars（かたまりの大きさ）まで含めて、generate とまったく同じ分け方をする
            chunks = tool.chunks_of(folder)[3]
        else:   # chunk_chars を知らない古いブランチの道具
            speakers = tool.load_speakers(folder)
            items = tool.parse(folder / "script.md", speakers.keys())
            chunks = tool.make_chunks(items, speakers, tool.load_readings(folder / "readings.tsv"))
        store = folder / "audio" / "gemini"
        # generate は .flac と .json の両方があるチャンクだけを「作り終えた」とみなすので、同じ決まりで数える
        missing = [c for c in chunks
                   if not ((store / f"{c['key']}.flac").exists() and (store / f"{c['key']}.json").exists())]
        if missing:
            out.append((folder.relative_to(root).as_posix(), len(missing), len(chunks)))
    return out


if __name__ == "__main__":
    root = Path(sys.argv[1] if len(sys.argv) > 1 else ".").resolve()
    for folder, n, total in pending(root):
        print(folder, n, total)
