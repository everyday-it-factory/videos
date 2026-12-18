"""台本のセリフに、回をまたいだ決まり文句がないかを調べる。

使い方:
    python tools/check_stock_phrases.py videos/system-design/018-consistent-hashing [ほかの動画 ...]
    python tools/check_stock_phrases.py --all          # 全部の動画をまとめて調べる

知らせるのは2種類:
  1. 使わない決まり文句（下の STOCK）。何本もの回で同じ言い方が出て「AIが作った台本」に聞こえたもの。
     見つかったら終了コード1。その場の話に合わせて言い直す
  2. ほかの回のセリフと、句読点を除いて MIN_SHARED 字以上そっくり同じ部分（要確認）。
     技術用語の説明が同じになるのは自然なこともあるので、終了コードは変えない。
     聞き役の質問や前置きが同じなら言い直す

なぜ要るか: 2026-12-19、ユーザーの指摘（videos/system-design/CLAUDE.md「台本の言い回し」）。
決まりやひな形に例文があると、それを写した回が増えていく。書いた本人は1本ずつしか見ないので気づきにくい。
"""
import argparse
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LINE_RE = re.compile(r"^(解|聞)(?:\((.+?)\))?[:：]\s*(.*)$")
DROP = re.compile(r"[\s、。，．,.？?！!「」『』（）()…・：:―ー〜~]")
MIN_SHARED = 14  # これより短い一致は、ふつうの言い回しや用語の重なりとして見逃す

# 使わない決まり文句。句読点と空白を除いた形で、セリフに含まれていたら知らせる
STOCK = [
    ("すぐ図を描かないんですか", "要件の章の入り方。つかみの話を受けた質問にする"),
    ("すぐ図を書かないんですか", "同上"),
    ("最初に図を描かないんですか", "同上"),
    ("最初に図を書かないんですか", "同上"),
    ("描く前に何をどこまでできればいいかを決めます", "要件の章の答え。その回の題材に合わせて言う"),
    ("いちばん単純に作るならどうなりますか", "構成図の章の入り方"),
    ("どう直すんですか", "困った状況を受けた言葉で聞く"),
    ("直し方は2つです", "案の出し方。その場の流れで言う"),
    ("直し方は2つあります", "同上"),
    ("どうやって比べるんですか", "比べ方の聞き方。どこで違いが出るかを具体的に聞く"),
    ("どうやって選ぶんですか", "同上"),
    ("比べる軸を先に決めます", "軸の決め方は、要件のどれに効くかで言う"),
    ("あなたならどちらを選びますか", "表がそろったときの問い。その回の決め手に合わせる"),
    ("どっちが正解なんですか", "結論の聞き方"),
    ("どれが正解なんですか", "同上"),
    ("結局どっちなんですか", "同上"),
    ("要件次第です", "結論は決め手の条件を具体的に言って始める"),
    ("のほうがいい場面は", "選ばなかった案の利点は、素直な疑問や反論で引き出す"),
    ("の弱点はないんですか", "弱みは、選んだ案への疑問や反論で引き出す"),
    ("少し止めて考えてみてください", "一時停止の問いの締め。何を予想してほしいかを具体的に言う"),
    ("少し止めて考えて", "同上"),
    ("私が面接官をやってみます", "面接の章の入り方。「面接でこう聞かれたら？」をその回の言葉で"),
    ("次に聞かれそうな質問", "重ねて聞かれる質問の出し方"),
    ("壊しながら直していきましょう", "つかみの締め。章の型を口にしない"),
    ("どれくらいの量を考えればいいですか", "見積もりの入り方"),
    ("最初の疑問に戻りましょう", "まとめの入り方"),
]


def norm(text: str) -> str:
    return DROP.sub("", text)


def lines_of(script: Path):
    out = []
    for no, raw in enumerate(script.read_text(encoding="utf-8").splitlines(), 1):
        m = LINE_RE.match(raw.strip())
        if m:
            out.append((no, m.group(1), m.group(3).strip()))
    return out


def all_scripts():
    return sorted(p for p in (ROOT / "videos").glob("*/*/script.md") if "_template" not in p.parts)


def grams(text: str, n: int):
    return {text[i:i + n] for i in range(len(text) - n + 1)}


def longest_shared(a: str, b: str) -> str:
    best = ""
    # 短いほうの部分文字列を長い順に探す（セリフは60字程度なので素朴な方法で足りる）
    s, t = (a, b) if len(a) <= len(b) else (b, a)
    for i in range(len(s)):
        for j in range(len(s), i + len(best), -1):
            if s[i:j] in t:
                best = s[i:j]
                break
    return best


def check(video: Path, others):
    script = video / "script.md" if video.is_dir() else video
    rel = script.relative_to(ROOT)
    mine = lines_of(script)
    bad = 0
    # 1. 決まり文句
    for no, who, text in mine:
        n = norm(text)
        for phrase, hint in STOCK:
            if norm(phrase) in n:
                print(f"{rel}:{no}: 決まり文句「{phrase}」 {who}: {text}\n    → {hint}")
                bad += 1
    # 2. ほかの回とそっくりの部分
    index = []
    for other in others:
        if other.resolve() == script.resolve():
            continue
        for no, who, text in lines_of(other):
            n = norm(text)
            if len(n) >= MIN_SHARED:
                index.append((other, no, who, text, n, grams(n, MIN_SHARED)))
    for no, who, text in mine:
        n = norm(text)
        if len(n) < MIN_SHARED:
            continue
        g = grams(n, MIN_SHARED)
        hits = [(o, ono, owho, otext) for o, ono, owho, otext, on, og in index if g & og]
        for o, ono, owho, otext in hits[:3]:
            shared = longest_shared(n, norm(otext))
            print(f"{rel}:{no}: 要確認 ほかの回と同じ「{shared}」\n    この回 {who}: {text}\n    {o.parent.name}:{ono} {owho}: {otext}")
    return bad


def main():
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("videos", nargs="*", help="動画のフォルダ（または script.md）")
    ap.add_argument("--all", action="store_true", help="全部の動画を調べる")
    a = ap.parse_args()
    others = all_scripts()
    targets = [p.parent for p in others] if a.all else [Path(v).resolve() for v in a.videos]
    if not targets:
        ap.error("動画のフォルダを1つ以上指定するか、--all を付ける")
    bad = sum(check(t, others) for t in targets)
    print(f"決まり文句: {bad} か所" + ("（言い直してください）" if bad else "（なし）"))
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
