"""ほかの回を「番号」や「前の回」のような前後関係で指していないかを探す。

なぜ要るか（2026-12-18、ユーザーの希望）:
  YouTube で動画を見る人は、1本だけ検索で見つけて見ることが多い。「前の回（017）」と言われても、
  017 がどの動画かは分からないし、前の回を見ていない人は話についていけない。
  ほかの回に触れるときは「シャーディングの回でも出ましたが、〜」のようにテーマの名前で呼び、
  その回を見ていない人にも分かるように中身のあらすじを言う（くわしくは videos/CLAUDE.md）。

何を見るか（見る人に届くところだけ）:
  - script.md の「解:」「聞:」のセリフ（音声になる）。「[画面]」の行は見る人には出ないので「参考」として出す
  - scene.html・scene3d.js の文字列（画面に出る文字）。// や /* */ や <!-- --> のコメントは見ない
  - description.md の ``` で囲んだところ（YouTube のタイトル・概要欄に貼る文字）
何を探すか:
  - 3桁の回の番号（011、017 など。0 から始まる3桁の数）
  - 「前の回」「前回」「次の回」「次回」「前の動画」「次の動画」「前編」「後編」「第N回」など、前後関係で指す言い方
  「前回のリクエスト」のように、ほかの回のことでない言い方も見つかる。見つかった行を読んで、直すか判断する。

使い方:
  python tools/check_episode_refs.py videos/system-design/018-consistent-hashing [ほかの動画フォルダ ...]
  見つからなければ何も出さずに終わる（終了コード 0）。見つかれば行を出して終了コード 1
"""
import re
import sys
from pathlib import Path

NUM = re.compile(r"(?<![0-9０-９#.,:/_\-A-Za-z])0[0-9]{2}(?![0-9A-Za-z])")
WORDS = re.compile(r"前の回|前回|次の回|次回|前の動画|次の動画|前編|後編|第[0-9０-９一二三四五六七八九十]+回|この前の回|以前の回")
SPEECH = re.compile(r"^(解|聞)(\([^)]*\))?:")
STRING = re.compile(r"`(?:\\.|[^`\\])*`|\"(?:\\.|[^\"\\\n])*\"|'(?:\\.|[^'\\\n])*'")


def hits(text):
    return [m.group(0) for m in NUM.finditer(text)] + [m.group(0) for m in WORDS.finditer(text)]


def strip_comments(src):
    keep_lines = lambda m: "\n" * m.group(0).count("\n")   # noqa: E731  行番号がずれないよう、改行だけ残す
    src = re.sub(r"<!--.*?-->", keep_lines, src, flags=re.S)
    src = re.sub(r"/\*.*?\*/", keep_lines, src, flags=re.S)
    return re.sub(r"(?<![:\"'])//[^\n]*", "", src)   # https:// のような文字列の中の // は消さない


def check_script(path):
    found, notes = [], []
    for n, line in enumerate(path.read_text(encoding="utf-8").splitlines(), 1):
        if SPEECH.match(line) and hits(line):
            found.append((n, "セリフ", line))
        elif line.startswith("[画面]") and hits(line):
            notes.append((n, "[画面]のメモ", line))
    return found, notes


def check_scene(path):
    found = []
    lines = strip_comments(path.read_text(encoding="utf-8")).splitlines()
    for n, line in enumerate(lines, 1):
        for m in STRING.finditer(line):
            text = re.sub(r"<[^>]*>|\$\{[^}]*\}", " ", m.group(0))
            if hits(text):
                found.append((n, "画面の文字", line.strip()))
                break
    return found


def check_description(path):
    found, inside = [], False
    for n, line in enumerate(path.read_text(encoding="utf-8").splitlines(), 1):
        if line.startswith("```"):
            inside = not inside
            continue
        if inside and hits(line):
            found.append((n, "タイトル・概要欄", line))
    return found


def main(folders):
    bad = False
    for f in map(Path, folders):
        found, notes = [], []
        if (f / "script.md").exists():
            found, notes = check_script(f / "script.md")
        for name in ("scene.html", "scene3d.js"):
            if (f / name).exists():
                found += [(n, f"{k}（{name}）", s) for n, k, s in check_scene(f / name)]
        if (f / "description.md").exists():
            found += check_description(f / "description.md")
        if found or notes:
            print(f"== {f}")
        for n, kind, line in found:
            print(f"  {kind} {n}行目: {line[:120]}")
        for n, kind, line in notes:
            print(f"  （参考・見る人には出ない）{kind} {n}行目: {line[:120]}")
        bad = bad or bool(found)
    if bad:
        print("ほかの回を番号や前後関係で指している所があります。テーマの名前とあらすじで言い直すか、ほかの回のことでなければそのままにします（videos/CLAUDE.md）")
    return 1 if bad else 0


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print(__doc__)
        sys.exit(2)
    sys.exit(main(sys.argv[1:]))
