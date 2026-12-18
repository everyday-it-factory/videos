"""声の聞き比べ用の見本を作る（試し。mainにはマージしない）。

1. Gemini の声の一覧（GET /v1beta/voices）を日本語の声と用意された声（prebuilt）で取り、voices-list.json に保存する
   一覧を読むだけなので、音声づくりの回数（無料枠）は使わない
2. combos.json に並べた組み合わせごとに、scene.md の掛け合いを 1 回ずつ作り、<名前>.mp3 にする
   セリフの並べ方・表情タグ・読み替えは、本番の tools/gemini_tts/gemini_dialogue_audio.py と同じ関数を使う
   （本番と同じ送り方で比べないと、聞き比べの結果が本番の音と違ってしまうため）

使い方: python experiments/voice-compare/compare.py <出力フォルダ>
"""
import json
import os
import subprocess
import sys
import urllib.parse
import urllib.request
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent.parent / "tools" / "gemini_tts"))
import gemini_dialogue_audio as g  # noqa: E402


def list_voices(key, params):
    voices, token = [], ""
    while True:
        q = dict(params, page_size="1000")
        if token:
            q["page_token"] = token
        url = "https://generativelanguage.googleapis.com/v1beta/voices?" + urllib.parse.urlencode(q, doseq=True)
        req = urllib.request.Request(url, headers={"x-goog-api-key": key})
        with urllib.request.urlopen(req, timeout=120) as res:
            d = json.loads(res.read())
        for v in d.get("voices", []):
            v.pop("sample_audio", None)   # 一覧には不要（大きい）
            voices.append(v)
        token = d.get("next_page_token") or d.get("nextPageToken") or ""
        if not token:
            return voices


def main():
    out = Path(sys.argv[1])
    out.mkdir(parents=True, exist_ok=True)
    key = os.environ.get("GEMINI_API_KEY") or sys.exit("GEMINI_API_KEY がありません")

    lists = {}
    for name, params in {"ja": {"language_code": ["ja-JP"]}, "prebuilt": {"type": ["prebuilt"]}}.items():
        try:
            lists[name] = list_voices(key, params)
            print(f"声の一覧（{name}）: {len(lists[name])}件")
        except Exception as e:   # 一覧が取れなくても、見本づくりは続ける
            lists[name] = {"error": str(e)[:500]}
            print(f"声の一覧（{name}）を取れませんでした: {e}", file=sys.stderr)
    (out / "voices-list.json").write_text(json.dumps(lists, ensure_ascii=False, indent=1), encoding="utf-8")

    combos = json.loads((HERE / "combos.json").read_text(encoding="utf-8"))["combos"]
    readings = g.load_readings(HERE / "readings.tsv")
    items = g.parse(HERE / "scene.md", ["解", "聞"])
    lines = [dict(it, spoken=g.spoken_text(it["text"], readings)) for it in items]
    for c in combos:
        mp3 = out / f"{c['file']}.mp3"
        speakers = {"解": {"name": "解説", "voice": c["解"]["voice"], "style": c["解"]["style"]},
                    "聞": {"name": "聞き手", "voice": c["聞"]["voice"], "style": c["聞"]["style"]}}
        print(f"作ります: {c['file']}（解={c['解']['voice']} / 聞={c['聞']['voice']}）", flush=True)
        try:
            wav = g.gemini_tts({"lines": lines}, speakers, key)
        except g.GeminiError as e:
            print(f"  失敗: {e}", file=sys.stderr)
            if e.daily:
                break
            continue
        tmp = out / f"{c['file']}.wav"
        tmp.write_bytes(wav)
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", str(tmp), "-b:a", "128k", str(mp3)], check=True)
        tmp.unlink()
        print(f"  できました: {mp3.name}")
    (out / "combos.json").write_text((HERE / "combos.json").read_text(encoding="utf-8"), encoding="utf-8")


if __name__ == "__main__":
    main()
