"""Gemini TTS（複数話者モード）で、解説役と聞き役の会話の音声を作り、セリフごとに切り分ける。

しくみ:
  Gemini は章の会話をまとめて読むので、受け答えの間や温度感が自然になる（1行ずつ読む方式より会話らしい）。
  そのかわり「どのセリフが何秒目か」が返ってこない。
  そこで、音声認識（Whisper）で聞き取った文字と台本を突き合わせて、セリフの切れ目を後から求める。

2段階に分かれている:
  generate  … Gemini で音声を作り、Whisper で文字起こしする。ネット接続と GEMINI_API_KEY が要るので
               GitHub Actions で動かす（.github/workflows/gemini-tts.yml）。
               結果は videos/<シリーズ>/NNN/audio/gemini/ に「台本の内容から作った名前」で保存してコミットする。
               台本が変わっていない部分は作り直さない（保存済みのものを使う）。
  align     … 保存済みの音声と文字起こしから、セリフごとに切り分ける。ネット不要。
               audio/ に書き出したタイミング表（timeline.json）を、render.py が画面の切り替えに使う。

使い方:
  python tools/gemini_tts/gemini_dialogue_audio.py generate --all      # voices.json がある動画を全部（Actions用）
  python tools/gemini_tts/gemini_dialogue_audio.py align videos/everyday-it/NNN    # 手元で切り分け
  python tools/gemini_tts/gemini_dialogue_audio.py voicecheck videos/everyday-it/NNN   # 保存済みの音声で、声の取り違えの判定だけ試す（Gemini は使わない）
  python tools/gemini_tts/gemini_dialogue_audio.py voiceprint videos/system-design/NNN ...   # 保存済みの音声から、声ごとの声紋の手本（voiceprints.json）を作る

対象にする動画は、フォルダに voices.json を置いて指定する（シリーズの _template/ をコピーすると入っている）。
動画フォルダは videos/<シリーズ>/<動画>/ の2段。名前が _ で始まるフォルダ（雛形）は対象にしない。

声の取り違えを防ぐ3つのしくみ（generate）:
  1. 同じ人が続けて話す行は、1つのセリフにつないで Gemini に送る。
     Gemini は「次に話すのはどちらか」も予想しながら音声を作るので、会話では交互に話すことが多いぶん、
     同じ人の2行目を相方の声で読んでしまうことがあった（011 で見つかった取り違えの多くがこの形）。
     つなぐのは送るときだけで、台本・チャンクの名前・切り分け（align）はセリフ単位のまま。
  2. 作った直後に、セリフごとに「声紋」を測って、誰の声かを確かめる（声紋の検査）。
     声紋 = 話者埋め込み。声の特徴（声の質・響き・話し方のくせ）を256個の数字にまとめたもので、顔認証の声版にあたる。
     同じ人の声どうしは近い数字に、別の人の声は離れた数字になるよう学習したモデル（WeSpeaker）で作る。
     セリフの声紋が、本来の話し手の手本（voiceprints.json）より相方の手本に近ければ、取り違えの疑いとする。
     疑いがあれば、そのチャンクだけ1回作り直し、怪しい行が少ないほうを残す。
     作り直しは無料枠を1回ずつ使うので、1回の実行で MAX_RETRY 回まで。
     測った結果は audio/gemini/<キー>.json の voice_check に残る。
     以前は声の高さ（Hz）で判定していた。声の高さはチャンクごとに2人そろって2割ほど上下することがあり、
     驚いた行なども相方寄りに出るので、正しい行と取り違えた行の差が小さい（011・013 で、正しい行のばらつきの約2.4倍）。
     声紋では差が約8.6倍あり、線引きに余裕がある（voicecheck で両方の判定を並べて見られる）。
     声紋のモデルを使えないとき（読み込みに失敗したなど）は、声の高さの判定に戻る。
  3. 疑いのある行は、まずその行だけを作り直して差し込む（行の差し込み）。チャンク丸ごとの作り直し（しくみ2）は、
     差し込みでも直らなかったときだけ。
     - 作り直しは単一話者モード（声を1つしか設定しない）で頼むので、相方の声で読まれることは起きない
     - 元の音声の、その行の区間（前後のセリフの間の無音の中で切る）を、作り直した音声に入れ替える。
       音量は同じ人のほかの行にそろえ、文字起こしの時刻もずらして合わせる（チャンク全体を文字起こしし直さない）
     - 差し込んだあとにもう一度検査し、声紋・一致度（読み飛ばし）・話す速さ（途中で切れた音声）のどれかが
       おかしければ使わない（patch_ok）。1つの行につき2回まで、1回の実行で MAX_PATCH 回まで
     - 1回のリクエストは1行分なので小さく、ほかの行（うまくいっている行）はそのまま残る。
       チャンクを大きくしても、ミス1つを直すコストが大きくならない
     - どの行をどうしたかは audio/gemini/<キー>.json の patches に残る
     そのかわり、作り直した行は掛け合いの流れを聞かずに読むので、前後とのつながり（間や温度感）が
     少し変わることがある。気になる行は聴いて確かめる

台本の数行だけを直したとき（しくみ4。2026-12-18、018 の「前の回」を言い直したときに足した）:
  チャンクの名前は台本の内容から決まるので、1行でも直すと、そのチャンク（約6分）が丸ごと作り直しになる。
  そこで、名前のないチャンクを作る前に、保存済みのチャンクの中から「行の数・話し手・並びが同じで、
  数行（EDIT_MAX_LINES まで）だけセリフが違うもの」を探す。見つかれば、違う行だけを単一話者モードで作り、
  しくみ3と同じ差し込み（splice）で入れ替えて、新しい名前で保存する（元のチャンクのファイルは消さない）。
  差し込んだ行は、一致度（読み飛ばし）・声紋（取り違え）・話す速さを確かめ、だめなら2回まで作り直す。
  それでもだめな行が残れば、そのチャンクはいつもどおり丸ごと作る。どの行を差し替えたかは json の edits に残る。
  そのかわり、差し替えた行は前後の掛け合いを聞かずに読むので、つながり（間や温度感）が少し変わることがある。
  差し替えた行は、聴いて確かめる

かたまり（チャンク）の大きさ:
  voices.json に chunk_chars がない動画は、章ごと・700字ごと（今までどおり）。チャンクの名前も変わらないので作り直されない。
  chunk_chars を書いた動画（_template/ は 2000）は、章をまたいで 2000字（約6分）まで詰めて1回で頼む。
  Gemini の出力の上限は 16,384トークン（音声は1秒32トークン）≈ 8.5分なので、上限は MAX_CHUNK_CHARS_LIMIT（約7.5分）に置く。
  無料枠は1日10回なので、1回に詰める量が増えるほど1日に作れる動画が増える（013 なら 14回 → 5回）。
  そのかわり1回の失敗の影響が大きくなるので、声の取り違えは行の差し込み（しくみ3）で直し、
  チャンク丸ごとの作り直しはなるべく使わない。

出力（align）:
  audio/lines/NNN.wav, audio/dialogue.wav, audio/timeline.json, audio/subtitles.srt,
  audio/kana.txt（音声認識が聞き取った文。読み間違いの確認用）
  audio/tts_check.txt（セリフごとの一致度・声の高さ。怪しい行に印を付ける）
"""
import argparse
import base64
import hashlib
import json
import os
import re
import sys
import time
import unicodedata
import urllib.error
import urllib.request
from difflib import SequenceMatcher
from pathlib import Path

MODEL = "gemini-3.8-flash-tts"
ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/interactions"
WHISPER_MODEL = "medium"   # 文字起こしのモデル。small は速いが日本語の聞き取りが粗い
RATE = 24000               # Gemini の出力は 24kHz・モノラル・16bit
GAP_SCENE = 0.8            # 章と章の間の無音（秒）
GAP_CHUNK = 0.3            # 1つの章を分けて作ったときの、つなぎ目の無音
MAX_CHUNK_CHARS = 700      # 1回のリクエストに入れるセリフの文字数の上限（約2分）。voices.json に chunk_chars がない動画の分け方
# voices.json の chunk_chars で大きくするときの上限。Gemini 3.8 Flash TTS の1回の出力の上限は 16,384 トークンで、
# 音声1秒 = 32 トークンなので最大約8.5分。話す速さは約5.8字/秒なので、2600字（約7.5分・約14,300トークン）までにとどめる
MAX_CHUNK_CHARS_LIMIT = 2600
# 1回のリクエストに送る文字（セリフ＋行ごとの話し方の指示）の上限の目安。入力の上限は 8,192 トークンで、
# 日本語はおおむね1字1トークン前後なので、余裕を見てこの字数で止める
MAX_REQUEST_CHARS = 5500
MATCH_WARN = 0.9           # 台本と聞き取り結果の一致度がこれ未満の行に印を付ける（同音の書き分けや認識の誤りでも少し下がる）
# 声の取り違えの判定。行の声の高さが、自分の声から相方の声までの道のりの何割まで寄っているか（音の高さは比で比べる）。
# 0 = 自分の声の高さ、1 = 相方の声の高さ。驚いたり笑ったりした行は 0.7 前後まで上がることがあるので、それより上で線を引く
SWAP_AT = 0.85
MIN_VOICED = 6             # 声の高さを測れた区間（60ミリ秒ごと）がこれ未満の短い行は、判定しない（「はい」など）
MAX_RETRY = int(os.environ.get("GEMINI_MAX_RETRY", "2"))   # 1回の実行で、取り違えの疑いで作り直す回数の上限
# 声の取り違えの疑いがある行だけを作り直して差し込む（しくみ3）。1回の実行でこの回数まで（無料枠を1回ずつ使う）
MAX_PATCH = int(os.environ.get("GEMINI_MAX_PATCH", "4"))
# 台本の数行だけを直したとき、その行だけを作り直して、前に作った音声に差し込む（しくみ4）。1回の実行でこの回数まで
MAX_EDIT = int(os.environ.get("GEMINI_MAX_EDIT", "10"))
EDIT_MAX_LINES = 8         # 1つのチャンクで、この行数より多く変わっていたら差し込みにせず、チャンクごと作り直す
PATCH_MATCH = 0.75         # 作り直した行の一致度（台本と聞き取り）がこれ未満なら、読み間違い・読み飛ばしとみなして使わない
REQUEST_FORMAT = "merge-same-speaker"   # Gemini への送り方。音声の json に記録する（あとで、どちらの方式で作ったか分かるように）
# 声の名前 → 声の高さの目安（Hz）。チャンクの中にその人の行が少なく、チャンクの中だけでは目安を出せないときに使う。
# 値は、これまでに作った動画のセリフの声の高さの中央値（tts_check.txt）から
# ja-jp-podcaster-8・ja-jp-training-6 は、声の聞き比べの見本（021のつかみ6行、各3行）の中央値。この声で1本作ったら作り直すとよい
VOICE_F0 = {"Sadaltager": 112, "Laomedeia": 206, "ja-jp-podcaster-8": 136, "ja-jp-training-6": 242}

# 声紋（話者埋め込み）の検査。モデルは WeSpeaker の ResNet34（VoxCeleb で学習。ライセンスは CC BY 4.0）を、
# sherpa-onnx（音声モデルを動かす部品）が ONNX 形式に変換して GitHub で配っているものを使う。
# 初めて使うときに1回だけダウンロードし、中身が想定どおりか SHA-256 で確かめてから使う（Actions ではキャッシュする）
SPK_MODEL_NAME = "wespeaker_en_voxceleb_resnet34"
SPK_MODEL_URL = ("https://github.com/k2-fsa/sherpa-onnx/releases/download/speaker-recongition-models/"
                 "wespeaker_en_voxceleb_resnet34.onnx")
SPK_MODEL_SHA256 = "6928c40c3b5c695352998c261cb6f2250c4e52a991e324c0f63c2e10fe7c31f8"
SPK_MODEL_DIR = Path(os.environ.get("VOICEPRINT_MODEL_DIR", Path.home() / ".cache" / "everyday-it-factory"))
VOICEPRINTS = Path(__file__).with_name("voiceprints.json")   # 声ごとの声紋の手本
# 判定の線引き。「本来の話し手の手本との近さ − 相方の手本との近さ」（近さ = コサイン類似度）がこれ未満なら疑い。
# 011・013 の 364行（正しい声）では最小 +0.16・中央値 +0.5、取り違えた 011 の203行目は −0.46 だった
SWAP_MARGIN = 0.1
MIN_SPK_SEC = 0.8          # これより短い行は声紋が安定しないので判定しない

# 話者の記号 → 声・話し方。動画フォルダの voices.json で上書きする
DEFAULT_SPEAKERS = {
    "解": {"name": "解説", "voice": "Sadaltager",
           "style": "落ち着いた低めの声の解説者。穏やかで知的、ゆったりと丁寧に説明する"},
    "聞": {"name": "聞き手", "voice": "Laomedeia",
           "style": "明るく好奇心いっぱいの聞き役。リアクションが大きく、テンポよく話す"},
}
FACES = {"笑": "happy", "驚": "surprised", "困": "troubled", "説": "explain"}
# 台本の表情タグを、そのセリフだけの話し方の指示に足す
FACE_STYLE = {"happy": "楽しそうに、笑みを含んだ声で", "surprised": "驚いて、思わず声が大きくなる感じで",
              "troubled": "困ったように、考え込みながら", "explain": "", "normal": ""}


# ---------------------------------------------------------------- 台本を読む

def load_speakers(folder: Path):
    cfg = folder / "voices.json"
    speakers = json.loads(cfg.read_text(encoding="utf-8"))["speakers"] if cfg.exists() else DEFAULT_SPEAKERS
    if len(speakers) != 2:
        sys.exit("voices.json の話者は2人にしてください（Gemini の複数話者モードは2人まで）")
    return speakers


def parse(script_path: Path, tags):
    """台本を読み、セリフのリストを返す。

    「解(驚): ……」のように、話者のあとの( )で話し方を足せる（笑・驚・困）。
    セリフの直前の [画面] 指示と章の名前も一緒に持たせる（timeline.json に入り、画面づくりの手がかりになる）。
    """
    line_re = re.compile(r"^(" + "|".join(map(re.escape, tags)) + r")(?:\((.+?)\))?[:：]\s*(.*)$")
    items, scene, screen = [], "", ""
    for raw in script_path.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        m = line_re.match(line)
        if line.startswith("## "):
            scene, screen = line[3:], ""
        elif line.startswith("[画面]"):
            screen = line[len("[画面]"):].strip()
        elif m:
            face = FACES[m.group(2)] if m.group(2) else "normal"
            items.append({"who": m.group(1), "text": m.group(3).strip(), "face": face,
                          "scene": scene, "screen": screen})
            screen = ""
    return items


def load_readings(path: Path):
    pairs = []
    if path.exists():
        for raw in path.read_text(encoding="utf-8").splitlines():
            if raw.strip() and not raw.startswith("#"):
                src, dst = raw.split("\t")
                pairs.append((src, dst))
    return sorted(pairs, key=lambda p: -len(p[0]))


def spoken_text(text, readings):
    for src, dst in readings:
        text = text.replace(src, dst)
    return text


def chunks_in(chunks, scene):
    return [c for c in chunks if c["scene"] == scene]


def make_chunks(items, speakers, readings, max_chars=None):
    """台本を、Gemini への1リクエスト分ずつ（チャンク）に分ける。

    max_chars なし（今までの分け方）: 章ごとに分け、長い章はさらに MAX_CHUNK_CHARS（700字）ごとに分ける。
    max_chars あり（voices.json の chunk_chars）: 上の分け方で作ったかたまりを、章をまたいで前から順に
      max_chars 字まで詰める。章は700字前後のものが多いので、章の中で大きくするだけではほとんど減らない
      （013 なら 14 → 10）。章をまたいで詰めると 14 → 5 になる。章の切れ目の間は align で入れる。
      Gemini に送る文字（セリフ＋話し方の指示）が MAX_REQUEST_CHARS を超えないようにも止める（入力の上限のため）。
    """
    scenes = []
    for idx, it in enumerate(items):
        if not scenes or it["scene"] != scenes[-1][0]:
            scenes.append((it["scene"], []))
        scenes[-1][1].append({"idx": idx, "who": it["who"], "spoken": spoken_text(it["text"], readings),
                              "face": it["face"]})
    chunks = []
    for scene, lines in scenes:
        # 長い章は、なるべく同じ長さになるように n 個に分ける（13行＋5行のような偏りを避ける）
        total = sum(len(ln["spoken"]) for ln in lines)
        n = max(1, -(-total // MAX_CHUNK_CHARS))
        target, cur, acc = total / n, None, 0
        for ln in lines:
            if cur is None or (acc >= target * len(chunks_in(chunks, scene)) and len(chunks_in(chunks, scene)) < n):
                cur = {"scene": scene, "chars": 0, "lines": []}
                chunks.append(cur)
            cur["lines"].append(ln)
            cur["chars"] += len(ln["spoken"])
            acc += len(ln["spoken"])
    if max_chars:
        chunks = pack_chunks(chunks, speakers, max_chars)
    for c in chunks:
        # 内容（声・話し方・セリフ）が同じなら同じ名前になる → 台本を直していない章は作り直さない
        used = sorted({ln["who"] for ln in c["lines"]})
        sig = {"model": MODEL, "speakers": {t: speakers[t] for t in used},
               "lines": [[ln["who"], ln["spoken"], ln["face"]] for ln in c["lines"]]}
        c["key"] = hashlib.sha1(json.dumps(sig, ensure_ascii=False, sort_keys=True).encode()).hexdigest()[:16]
    return chunks


def request_chars(lines, speakers):
    """Gemini に送る文字数（セリフ＋行ごとの話し方の指示）。入力の上限を超えないかの目安"""
    return sum(len(tn["text"]) + len(tn["style"]) for tn in request_turns({"lines": lines}, speakers))


def pack_chunks(chunks, speakers, max_chars):
    """かたまりを、章をまたいで前から順に max_chars 字まで詰める（1つのかたまりは分けない）"""
    max_chars = min(max_chars, MAX_CHUNK_CHARS_LIMIT)
    out = []
    for c in chunks:
        last = out[-1] if out else None
        if (last and last["chars"] + c["chars"] <= max_chars
                and request_chars(last["lines"] + c["lines"], speakers) <= MAX_REQUEST_CHARS):
            last["lines"] += c["lines"]
            last["chars"] += c["chars"]
            if c["scene"] not in last["scenes"]:
                last["scenes"].append(c["scene"])
            last["scene"] = " / ".join(last["scenes"])
        else:
            out.append({"scene": c["scene"], "scenes": [c["scene"]], "chars": c["chars"], "lines": list(c["lines"])})
    return out


def load_chunk_chars(folder: Path):
    """voices.json の chunk_chars（1リクエストに詰める字数）。書いていなければ None（今までの分け方）。
    書いていない動画（作り済みの動画）は、分け方もチャンクの名前も今までと同じなので、作り直されない"""
    cfg = folder / "voices.json"
    return json.loads(cfg.read_text(encoding="utf-8")).get("chunk_chars") if cfg.exists() else None


def chunks_of(folder: Path):
    """動画フォルダの台本を、そのフォルダの設定（voices.json）どおりにチャンクに分ける。(話者, セリフ, 読み, チャンク)"""
    speakers = load_speakers(folder)
    items = parse(folder / "script.md", speakers.keys())
    readings = load_readings(folder / "readings.tsv")
    return speakers, items, readings, make_chunks(items, speakers, readings, load_chunk_chars(folder))


# ---------------------------------------------------------------- generate（Actions で動かす）

class GeminiError(Exception):
    """Gemini から音声を受け取れなかった。daily = 1日の無料枠を使い切った（待っても戻らない）"""
    def __init__(self, msg, daily=False):
        super().__init__(msg)
        self.daily = daily


def request_turns(chunk, speakers):
    """Gemini に送るセリフの並びを作る。同じ人が続けて話す行は、改行でつないで1つのセリフにする（しくみ1）。

    例: 解「Aです。」解「Bです。」聞「へえ」 → 解「Aです。\nBです。」聞「へえ」
    話し方の指示（表情タグ）が行ごとに違うときは、何番目の文をどう読むかを指示に書く。
    """
    turns = []
    for ln in chunk["lines"]:
        if turns and turns[-1]["who"] == ln["who"]:
            turns[-1]["lines"].append(ln)
        else:
            turns.append({"who": ln["who"], "lines": [ln]})
    out = []
    for tn in turns:
        style = speakers[tn["who"]]["style"]
        faces = [FACE_STYLE[ln["face"]] for ln in tn["lines"]]
        if len(tn["lines"]) == 1 or len(set(faces)) == 1:
            if faces[0]:
                style += "。このセリフは" + faces[0]
        else:
            style += "。" + "、".join(f"{n + 1}つ目の文（「{ln['spoken'][:8]}」で始まる）は{f}"
                                     for n, (ln, f) in enumerate(zip(tn["lines"], faces)) if f)
        out.append({"who": tn["who"], "text": "\n".join(ln["spoken"] for ln in tn["lines"]), "style": style})
    return out


def gemini_tts(chunk, speakers, api_key):
    content = [{"type": "text", "text": tn["text"],
                "annotations": [{"type": "speech_metadata", "speaker": tn["who"], "style": tn["style"]}]}
               for tn in request_turns(chunk, speakers)]
    body = {
        "model": MODEL,
        "input": [{"type": "user_input", "content": content}],
        "response_format": {"type": "audio"},
        "generation_config": {"speech_config": {"speakers": [
            {"speaker": t, "voice": s["voice"]} for t, s in speakers.items()]}},
    }
    return post_tts(body, api_key)


def gemini_tts_single(lines, speaker, api_key):
    """1人の声だけを設定して、その人の行を読ませる（単一話者モード。行の作り直しに使う）。
    声を1つしか設定しないので、相方の声で読まれることは仕組みのうえで起きない。
    lines はチャンクの中で続いている、同じ人の行。話し方の指示は掛け合いのときと同じものを使う"""
    tn = request_turns({"lines": lines}, {lines[0]["who"]: speaker})[0]
    body = {
        "model": MODEL,
        "input": [{"type": "user_input", "content": [
            {"type": "text", "text": tn["text"], "annotations": [{"type": "speech_metadata", "style": tn["style"]}]}]}],
        "response_format": {"type": "audio"},
        "generation_config": {"speech_config": [{"voice": speaker["voice"]}]},
    }
    return post_tts(body, api_key)


def post_tts(body, api_key):
    """Gemini に送って、音声（WAV のバイト列）を受け取る。一時的なエラーは待ってやり直す"""
    req = urllib.request.Request(ENDPOINT, data=json.dumps(body).encode(), method="POST",
                                 headers={"Content-Type": "application/json", "x-goog-api-key": api_key})
    for attempt in range(5):
        wait = 30 * (attempt + 1)
        try:
            with urllib.request.urlopen(req, timeout=900) as res:   # 大きいチャンク（約6分の音声）も待てるように
                resp = json.loads(res.read())
            for step in reversed(resp.get("steps", [])):
                if step.get("type") == "model_output":
                    for c in step.get("content", []):
                        if c.get("type") == "audio":
                            return base64.b64decode(c["data"])
            print("応答に音声がありません。やり直します", file=sys.stderr)
        except urllib.error.HTTPError as e:
            detail = e.read().decode()[:800]
            if e.code not in (429, 500, 502, 503, 504):
                raise GeminiError(f"HTTP {e.code}: {detail}")
            # 429 の本文には、どの上限に当たったか（quotaId）と、何秒待てばよいか（retryDelay）が入っている
            quota = re.findall(r'"quotaId":\s*"([^"]+)"', detail)
            retry = re.search(r'"retryDelay":\s*"(\d+)s"', detail)
            print(f"HTTP {e.code}（一時的なエラー/回数制限）{'：' + ', '.join(quota) if quota else ''}。待ってやり直します",
                  file=sys.stderr)
            if attempt == 0 and not quota:   # 上限の種類が読み取れないときは、原因を調べられるよう本文の頭を出す
                print("  応答の本文:", re.sub(r"\s+", " ", detail)[:400], file=sys.stderr)
            if any("PerDay" in x for x in quota):   # 1日の上限は待っても戻らないので、やり直さずに止める
                raise GeminiError("1日の無料枠を使い切りました。日本時間17時（太平洋時間0時）を過ぎてから、もう一度動かしてください",
                                  daily=True)
            if retry:
                wait = max(wait, int(retry.group(1)) + 1)
        time.sleep(wait)
    raise GeminiError("Gemini から音声を受け取れませんでした")


def wav_bytes_to_array(data):
    import io
    import soundfile as sf
    x, rate = sf.read(io.BytesIO(data), dtype="float32")
    if x.ndim > 1:
        x = x.mean(axis=1)
    if rate != RATE:
        sys.exit(f"想定外のサンプリングレート {rate}")
    return x


def transcribe(x, whisper_holder):
    """Whisper で文字起こしし、単語ごとの時刻を返す。"""
    if whisper_holder.get("model") is None:
        from faster_whisper import WhisperModel
        whisper_holder["model"] = WhisperModel(WHISPER_MODEL, device="cpu", compute_type="int8")
    # Whisper は 16kHz の音声を受け取る。ファイル名で渡すと内部の読み込み部品（PyAV）の版に左右されるので、
    # 自分で 24kHz → 16kHz に変換した配列を渡す（resample_poly = 2倍にしてから3分の1に間引く）
    from scipy.signal import resample_poly
    x16 = resample_poly(x, 2, 3).astype("float32")
    # 台本を手がかりとして渡さない（渡すと、読み間違えても台本どおりに聞こえてしまい確認にならない）
    segs, _ = whisper_holder["model"].transcribe(x16, language="ja", word_timestamps=True, beam_size=5)
    return [{"w": w.word, "s": round(w.start, 3), "e": round(w.end, 3)} for s in segs for w in (s.words or [])]


def generate(folder: Path, api_key, whisper_holder, budget):
    """budget = {"retry": 残りのチャンク丸ごとの作り直し回数, "patch": 残りの行の作り直し回数,
    "edit": 残りの台本を直した行の作り直し回数}。複数の動画で共有する"""
    import soundfile as sf
    speakers, items, readings, chunks = chunks_of(folder)
    store = folder / "audio" / "gemini"
    store.mkdir(parents=True, exist_ok=True)
    made, warned = 0, []
    for n, c in enumerate(chunks):
        flac, meta = store / f"{c['key']}.flac", store / f"{c['key']}.json"
        if flac.exists() and meta.exists():
            continue
        label = f"[{folder.name}] {n + 1}/{len(chunks)} {c['scene']}（{len(c['lines'])}行）"
        edited, base = None, None
        if not flac.exists() and budget["edit"] > 0:
            base = find_edit_base(store, c, speakers)
        if base:
            # しくみ4: 台本を数行だけ直したチャンク → 直した行だけ作って、前の音声に差し込む
            rec0, diff = base
            print(f"{label}: 前の音声（{rec0['key']}）から {len(diff)}行だけ台本が変わったので、その行だけ作り直します", flush=True)
            x0, _ = sf.read(store / f"{rec0['key']}.flac", dtype="float32")
            edited = edit_lines(rec0, diff, c, x0, speakers, api_key, whisper_holder, readings, budget)
            if edited is None:
                print(f"{label}: 差し替えがうまくいかなかったので、チャンクごと作ります", flush=True)
        if flac.exists():  # 前回、音声は作れたが文字起こしで止まった → 音声は作り直さない（無料枠の節約）
            x, _ = sf.read(flac, dtype="float32")
        elif edited:
            x = edited[0]
            sf.write(flac, x, RATE, format="FLAC", subtype="PCM_16")
        else:
            print(f"{label}を生成", flush=True)
            x = wav_bytes_to_array(gemini_tts(c, speakers, api_key))
            sf.write(flac, x, RATE, format="FLAC", subtype="PCM_16")
        if edited:
            x, rec, check = edited
        else:
            words = transcribe(x, whisper_holder)
            rec = {"key": c["key"], "model": MODEL, "whisper": WHISPER_MODEL, "request": REQUEST_FORMAT,
                   "lines": c["lines"], "words": words}
            check = voice_check(rec, x, speakers, readings)
        tries = [check]
        # しくみ3: 疑いのある行だけを1人の声で作り直して差し込む（チャンク丸ごとより、無料枠も時間も小さく済む）
        if check["suspects"] and budget["patch"] > 0:
            print(f"{label}: 声の取り違えの疑い {fmt_suspects(check)}。その行だけ作り直します", flush=True)
            x, rec, check = patch_lines(rec, x, check, speakers, api_key, whisper_holder, readings, budget)
            if rec["patches"]:
                sf.write(flac, x, RATE, format="FLAC", subtype="PCM_16")
        # しくみ2: それでも疑いが残れば、このチャンクだけ丸ごと作り直して、怪しい行が少ないほうを残す
        if check["suspects"] and budget["retry"] > 0:
            print(f"{label}: 声の取り違えの疑い {fmt_suspects(check)}。作り直します（残り{budget['retry']}回）", flush=True)
            budget["retry"] -= 1
            try:
                x2 = wav_bytes_to_array(gemini_tts(c, speakers, api_key))
            except GeminiError as e:   # 作り直しに失敗しても、最初の音声は残す
                print(f"  作り直せませんでした: {e}", flush=True)
                if e.daily:
                    budget["retry"] = 0
            else:
                words2 = transcribe(x2, whisper_holder)
                rec2 = dict(rec, words=words2, patches=[])
                check2 = voice_check(rec2, x2, speakers, readings)
                tries.append(check2)
                if badness(check2) < badness(check):
                    x, rec, check = x2, rec2, check2
                    sf.write(flac, x, RATE, format="FLAC", subtype="PCM_16")
                print(f"  作り直した結果: {fmt_suspects(check2) or '疑いなし'} → "
                      f"{'作り直したほう' if check is check2 else '最初のほう'}を残しました", flush=True)
        rec["voice_check"] = dict(check, tries=len(tries))
        if check["suspects"]:
            warned.append(f"{label}: {fmt_suspects(check)}")
        meta.write_text(json.dumps(rec, ensure_ascii=False, indent=1), encoding="utf-8")
        made += 1
        time.sleep(5)
    print(f"[{folder.name}] チャンク {len(chunks)}個中 {made}個を新しく作りました", flush=True)
    return warned


def speech_bounds(x):
    """音声の、声が始まる秒と終わる秒（頭と終わりの無音を除いた範囲）"""
    sil = silences(x)
    total = len(x) / RATE
    a = sil[0][1] if sil and sil[0][0] == 0 else 0.0
    b = sil[-1][0] if sil and sil[-1][1] >= total - 0.01 else total
    return a, b


def patch_groups(lines, suspects):
    """作り直す行のまとまり（チャンクの中の位置のリスト）。続いている同じ人の疑いの行は1回でまとめて作る"""
    bad = {s["idx"] for s in suspects}
    groups = []
    for pos, ln in enumerate(lines):
        if ln["idx"] not in bad:
            continue
        if groups and groups[-1][-1] == pos - 1 and lines[pos - 1]["who"] == ln["who"]:
            groups[-1].append(pos)
        else:
            groups.append([pos])
    return groups


def splice(rec, x, group, patch, patch_words, readings):
    """チャンクの音声 x の、group の行の部分を patch（作り直した音声）に入れ替える。
    文字起こし（words）も合わせて直すので、チャンク全体を文字起こしし直さなくてよい。

    1. 元の音声で、group の行の区間 [a, b) を求める（split_chunk。区間の端はセリフの間の無音の中にある）
    2. patch の頭と終わりの無音を落とし、元の区間と同じだけ前後に余白（0.04秒・0.06秒）を付ける
    3. 声の大きさを、チャンクの中の同じ人のほかの行にそろえる（1人で読ませると音量が少し変わることがある）
    4. x[:a] + patch + x[b:] をつなぐ。words は、区間より前はそのまま、区間の中は patch の聞き取り結果、
       区間より後ろは長さの差だけ時刻をずらす"""
    import numpy as np
    spans = split_chunk(rec, x, readings)
    a, b = spans[group[0]]["start"], spans[group[-1]]["end"]
    pa, pb = speech_bounds(patch)
    t0 = max(0.0, pa - 0.04)
    piece = patch[int(t0 * RATE):int(min(len(patch) / RATE, pb + 0.06) * RATE)]
    who = rec["lines"][group[0]]["who"]
    ref = [x[int(sp["start"] * RATE):int(sp["end"] * RATE)] for p, sp in enumerate(spans)
           if p not in group and rec["lines"][p]["who"] == who]
    rms = lambda v: float(np.sqrt((v ** 2).mean())) if len(v) else 0.0   # noqa: E731
    if ref and rms(piece) > 0:
        piece = piece * min(4.0, float(np.median([rms(v) for v in ref])) / rms(piece))
    piece = np.clip(piece, -1.0, 1.0).astype("float32")
    ia, ib = int(a * RATE), int(b * RATE)
    new_x = np.concatenate([x[:ia], piece, x[ib:]])
    a_sec, delta = ia / RATE, (len(piece) - (ib - ia)) / RATE
    # 入れ替える行の言葉として聞き取られた単語は、時刻が区間から少しはみ出していても捨てる
    # （Whisper の時刻は、行の終わりの言葉を後ろの無音まで伸ばすことがある。残すと次の行の聞き取りに混ざる）
    old = {i for p in group for i in spans[p].get("words", [])
           if rec["words"][i]["e"] > a - 0.5 and rec["words"][i]["s"] < b + 0.5}
    words = []
    for i, w in enumerate(rec["words"]):
        mid = (w["s"] + w["e"]) / 2
        if i in old:
            continue
        if mid < a_sec:
            words.append(w)
        elif mid >= ib / RATE:
            words.append(dict(w, s=round(w["s"] + delta, 3), e=round(w["e"] + delta, 3)))
    shift = a_sec - t0
    inside = [dict(w, s=round(w["s"] + shift, 3), e=round(w["e"] + shift, 3)) for w in patch_words
              if a_sec <= w["s"] + shift and w["e"] + shift <= a_sec + len(piece) / RATE + 0.05]
    words = [w for w in words if w["s"] < a_sec] + inside + [w for w in words if w["s"] >= a_sec]
    return new_x, dict(rec, words=words)


def patch_ok(old, new, idxs):
    """差し込んだ結果を使ってよいか。(よい?, 理由)
    - 作り直した行が、声紋（または声の高さ）で疑いでなくなった
    - ほかの行に、新しい疑いが出ていない（差し込みで区切りがずれていない）
    - 作り直した行の一致度が下がっていない（読み飛ばし・読み間違いがない）
    - 作り直した行の話す速さが、チャンクのほかの行とかけ離れていない（途中で切れた・間延びした音声を弾く）"""
    import numpy as np
    sus_old = {r["idx"] for r in old["suspects"]}
    sus_new = {r["idx"] for r in new["suspects"]}
    if sus_new & set(idxs):
        return False, "作り直した行に、まだ取り違えの疑いがある"
    if sus_new - sus_old:
        return False, "ほかの行に新しい疑いが出た: " + "、".join(f"{i}行目" for i in sorted(sus_new - sus_old))
    before = {r["idx"]: r for r in old["lines"]}
    after = {r["idx"]: r for r in new["lines"]}
    rates = [r["chars"] / r["sec"] for r in new["lines"] if r["idx"] not in idxs and r["chars"] >= 10 and r["sec"] > 0]
    usual = float(np.median(rates)) if rates else 0.0
    for i in idxs:
        need = min(PATCH_MATCH, before[i]["score"]) - 0.05
        if after[i]["score"] < need:
            return False, f"{i}行目の一致度が {after[i]['score']:.2f}（読み飛ばしか読み間違いの疑い）"
        if usual and after[i]["chars"] >= 10 and after[i]["sec"] > 0:
            rate = after[i]["chars"] / after[i]["sec"]
            if not 0.5 * usual <= rate <= 2.0 * usual:
                return False, f"{i}行目の速さが {rate:.1f}字/秒（ほかの行は {usual:.1f}字/秒）"
    return True, ""


def patch_lines(rec, x, check, speakers, api_key, whisper_holder, readings, budget):
    """しくみ3: 声の取り違えの疑いがある行だけを、その人1人の声（単一話者モード）で作り直して差し込む。
    掛け合い全体を作り直すより1回のリクエストが小さく、ほかの行（うまくいっている行）はそのまま残る。
    差し込んだ結果を検査し（patch_ok）、だめなら元のまま。1回の実行で MAX_PATCH 回まで（複数の動画で共有）。
    rec["patches"] に、どの行をどうしたかを残す"""
    rec = dict(rec, patches=list(rec.get("patches", [])))
    for group in patch_groups(rec["lines"], check["suspects"]):
        lines = [rec["lines"][p] for p in group]
        idxs = [ln["idx"] for ln in lines]
        for attempt in range(2):   # 1つのまとまりにつき2回まで
            if budget["patch"] <= 0:
                break
            budget["patch"] -= 1
            try:
                patch = wav_bytes_to_array(gemini_tts_single(lines, speakers[lines[0]["who"]], api_key))
            except GeminiError as e:
                print(f"  {idxs}行目を作り直せませんでした: {e}", flush=True)
                if e.daily:
                    budget["patch"] = budget["retry"] = 0
                break
            x2, rec2 = splice(rec, x, group, patch, transcribe(patch, whisper_holder), readings)
            check2 = voice_check(rec2, x2, speakers, readings)
            ok, why = patch_ok(check, check2, idxs)
            rec["patches"].append({"lines": idxs, "attempt": attempt + 1, "used": ok, "why": why})
            print(f"  {'・'.join(map(str, idxs))}行目を作り直した → {'差し込みました' if ok else '使いません（' + why + '）'}",
                  flush=True)
            if ok:
                patches = rec["patches"]
                x, rec, check = x2, dict(rec2, patches=patches), check2
                break
    return x, rec, check


def chunk_key_of(lines, speakers):
    """make_chunks と同じ決め方で、行の並びからチャンクの名前を出す"""
    used = sorted({ln["who"] for ln in lines})
    sig = {"model": MODEL, "speakers": {t: speakers[t] for t in used},
           "lines": [[ln["who"], ln["spoken"], ln["face"]] for ln in lines]}
    return hashlib.sha1(json.dumps(sig, ensure_ascii=False, sort_keys=True).encode()).hexdigest()[:16]


def find_edit_base(store: Path, c, speakers):
    """しくみ4: 台本を数行だけ直したチャンク c の、元になる保存済みのチャンクを探す。(元の json, 違う行の位置) か None。
    行の数・行番号・話し手が同じで、声の設定も同じ（元の行の並びから出した名前が、保存されている名前と一致する）ものだけ"""
    best = None
    for meta_path in sorted(store.glob("*.json")):
        try:
            rec = json.loads(meta_path.read_text(encoding="utf-8"))
        except (OSError, ValueError):
            continue
        old = rec.get("lines", [])
        if (rec.get("key") == c["key"] or len(old) != len(c["lines"])
                or not (store / f"{rec.get('key')}.flac").exists()
                or any(o["idx"] != n["idx"] or o["who"] != n["who"] for o, n in zip(old, c["lines"]))
                or chunk_key_of(old, speakers) != rec.get("key")):
            continue
        diff = [p for p, (o, n) in enumerate(zip(old, c["lines"]))
                if (o["spoken"], o["face"]) != (n["spoken"], n["face"])]
        if 0 < len(diff) <= EDIT_MAX_LINES and (best is None or len(diff) < len(best[1])):
            best = (rec, diff)
    return best


def edit_ok(old, new, idxs):
    """しくみ4で差し替えた結果を使ってよいか。(よい?, 理由)。patch_ok と同じ考え方だが、
    差し替えた行は台本の文が変わっているので、一致度は前との比較でなく PATCH_MATCH で見る"""
    import numpy as np
    sus_old = {r["idx"] for r in old["suspects"]}
    sus_new = {r["idx"] for r in new["suspects"]}
    if sus_new & set(idxs):
        return False, "差し替えた行に、声の取り違えの疑いがある"
    if sus_new - sus_old - set(idxs):
        return False, "ほかの行に新しい疑いが出た: " + "、".join(f"{i}行目" for i in sorted(sus_new - sus_old))
    after = {r["idx"]: r for r in new["lines"]}
    rates = [r["chars"] / r["sec"] for r in new["lines"] if r["idx"] not in idxs and r["chars"] >= 10 and r["sec"] > 0]
    usual = float(np.median(rates)) if rates else 0.0
    for i in idxs:
        if after[i]["score"] < PATCH_MATCH - 0.05:
            return False, f"{i}行目の一致度が {after[i]['score']:.2f}（読み飛ばしか読み間違いの疑い）"
        if usual and after[i]["chars"] >= 10 and after[i]["sec"] > 0:
            rate = after[i]["chars"] / after[i]["sec"]
            if not 0.5 * usual <= rate <= 2.0 * usual:
                return False, f"{i}行目の速さが {rate:.1f}字/秒（ほかの行は {usual:.1f}字/秒）"
    return True, ""


def edit_lines(base, diff, c, x, speakers, api_key, whisper_holder, readings, budget):
    """しくみ4: 元のチャンク base（音声 x）の、diff の位置の行だけを、台本の新しい文で作り直して差し込む。
    うまくいけば (音声, 新しい json) 、だめなら None（呼び出し側がチャンクごと作る）"""
    rec = dict(base, lines=[dict(ln) for ln in base["lines"]], patches=[], edits=[], edited_from=base["key"])
    check = voice_check(rec, x, speakers, readings)
    for group in patch_groups(rec["lines"], [{"idx": rec["lines"][p]["idx"]} for p in diff]):
        new_lines = [c["lines"][p] for p in group]
        idxs = [ln["idx"] for ln in new_lines]
        done = False
        for attempt in range(2):   # 1つのまとまりにつき2回まで
            if budget["edit"] <= 0:
                print("  差し替えの回数の上限に達しました", flush=True)
                return None
            budget["edit"] -= 1
            try:
                patch = wav_bytes_to_array(gemini_tts_single(new_lines, speakers[new_lines[0]["who"]], api_key))
            except GeminiError as e:
                # 回数制限などで受け取れないときは、チャンクごと作り直しても同じように失敗するか、大きな1回を使ってしまう。
                # ここで止めて、次の実行（毎日の定期実行）で続きの行から作る（作れた行は、このチャンクの名前ではまだ保存しない）
                print(f"  {idxs}行目を作れませんでした: {e}", flush=True)
                budget["edit"] = budget["patch"] = budget["retry"] = 0
                raise
            x2, rec2 = splice(rec, x, group, patch, transcribe(patch, whisper_holder), readings)
            rec2["lines"] = [dict(c["lines"][p]) if p in group else ln for p, ln in enumerate(rec2["lines"])]
            check2 = voice_check(rec2, x2, speakers, readings)
            ok, why = edit_ok(check, check2, idxs)
            rec["edits"].append({"lines": idxs, "attempt": attempt + 1, "used": ok, "why": why})
            print(f"  {'・'.join(map(str, idxs))}行目を台本どおりに作り直した → "
                  f"{'差し込みました' if ok else '使いません（' + why + '）'}", flush=True)
            if ok:
                edits = rec["edits"]
                x, rec, check = x2, dict(rec2, edits=edits), check2
                done = True
                break
        if not done:
            return None
    return x, dict(rec, key=c["key"], lines=c["lines"]), check


def fmt_suspects(check):
    if check.get("method") == "voiceprint":
        return "、".join(f"{s['idx']}行目（{s['who']}・声紋の差{s['margin']:+.2f}）" for s in check["suspects"])
    return "、".join(f"{s['idx']}行目（{s['who']}・{s['f0']:.0f}Hz・寄り{s['lean']:.2f}）" for s in check["suspects"])


def badness(check):
    """怪しさの大きさ。怪しい行の数が少ないほうを、同じならいちばん相方寄りの行が小さいほうをよしとする"""
    if check.get("method") == "voiceprint":
        return (len(check["suspects"]), -min([s["margin"] for s in check["suspects"]] or [SWAP_MARGIN]))
    return (len(check["suspects"]), max([s["lean"] for s in check["suspects"]] or [0]))


# ---------------------------------------------------------------- align（手元で動かす）

_kks = None


def reading(s):
    """比べるための読み（ひらがな＋英数字だけ）。漢字の書き方の違いで一致しないのを防ぐ。"""
    global _kks
    if _kks is None:
        import pykakasi
        _kks = pykakasi.kakasi()
    s = unicodedata.normalize("NFKC", s)
    out = "".join(item["hira"] for item in _kks.convert(s)).lower()
    return "".join(ch for ch in out if unicodedata.category(ch)[0] in "LN")


def map_index(blocks, i):
    """台本側の文字位置 i が、聞き取り側の何文字目にあたるか（一致した区間の間は直線で補う）。"""
    prev = (0, 0)
    for a, b, size in blocks:
        if a <= i < a + size:
            return b + (i - a)
        if i < a:
            (pa, pb), (na, nb) = prev, (a, b)
            return pb if na == pa else pb + (nb - pb) * (i - pa) / (na - pa)
        prev = (a + size, b + size)
    return prev[1]


def silences(x, min_len=0.08):
    """無音区間 [(開始秒, 終了秒)] を返す。10ミリ秒ごとの音量（RMS）が小さい区間を探す。"""
    import numpy as np
    hop = RATE // 100
    n = len(x) // hop
    rms = np.sqrt((x[: n * hop].reshape(n, hop) ** 2).mean(axis=1))
    th = max(0.004, np.percentile(rms, 95) * 0.04)
    quiet = rms < th
    out, start = [], None
    for i, q in enumerate(list(quiet) + [False]):
        if q and start is None:
            start = i
        elif not q and start is not None:
            if (i - start) / 100 >= min_len:
                out.append((start / 100, i / 100))
            start = None
    return out


def f0_frames(x):
    """声の高さ（基本周波数, Hz）を60ミリ秒ごとに測ったリスト。自己相関で、波形が何サンプルごとに繰り返すかを調べる。
    無音や、繰り返しがはっきりしない区間（息・子音）は入れない。"""
    import numpy as np
    win, hop = 960, 480
    vals = []
    for i in range(0, len(x) - win, hop * 3):
        fr = x[i:i + win]
        if np.sqrt((fr ** 2).mean()) < 0.02:
            continue
        fr = fr - fr.mean()
        ac = np.correlate(fr, fr, "full")[win - 1:]
        lo, hi = RATE // 400, RATE // 60
        k = lo + int(np.argmax(ac[lo:hi]))
        if ac[k] > 0.3 * ac[0]:
            vals.append(RATE / k)
    return vals


def median_f0(x):
    """声の高さの中央値（測れなければ 0）"""
    import numpy as np
    vals = f0_frames(x)
    return float(np.median(vals)) if vals else 0.0


def lean_to_other(f0, own, other):
    """声の高さ f0 が、自分の声（own）から相方の声（other）まで、どれだけ寄っているか。0 = 自分、1 = 相方。
    音の高さは比で感じるので、対数で比べる（110Hz→220Hz と 200Hz→400Hz は、どちらも1オクターブ）。"""
    import math
    if f0 <= 0 or own <= 0 or other <= 0 or own == other:
        return 0.0
    return math.log(f0 / own) / math.log(other / own)


def speaker_refs(rows, speakers):
    """話者ごとの声の高さの目安。rows の中にその人の行が3つ以上あれば中央値、なければ VOICE_F0 の値"""
    import numpy as np
    refs = {}
    for tag, sp in speakers.items():
        vals = [r["f0"] for r in rows if r["who"] == tag and r["f0"] > 0 and r["voiced"] >= MIN_VOICED]
        refs[tag] = float(np.median(vals)) if len(vals) >= 3 else float(VOICE_F0.get(sp["voice"], 0))
    return refs


_spk = {}


def speaker_model():
    """声紋のモデル（sherpa-onnx の SpeakerEmbeddingExtractor）。使えなければ None（声の高さの判定に戻る）"""
    if "ext" in _spk:
        return _spk["ext"]
    _spk["ext"] = None
    try:
        import sherpa_onnx
        path = SPK_MODEL_DIR / f"{SPK_MODEL_NAME}.onnx"
        if not path.exists():
            print(f"声紋のモデルをダウンロードします（約26MB）: {SPK_MODEL_URL}", flush=True)
            SPK_MODEL_DIR.mkdir(parents=True, exist_ok=True)
            with urllib.request.urlopen(SPK_MODEL_URL, timeout=300) as res:
                data = res.read()
            if hashlib.sha256(data).hexdigest() != SPK_MODEL_SHA256:   # 配布元のファイルが差し替わっていたら使わない
                raise RuntimeError("ダウンロードしたモデルの SHA-256 が想定と違います")
            path.write_bytes(data)
        cfg = sherpa_onnx.SpeakerEmbeddingExtractorConfig(model=str(path), num_threads=2)
        _spk["ext"] = sherpa_onnx.SpeakerEmbeddingExtractor(cfg)
    except Exception as e:   # 検査のための部品なので、使えなくても音声づくりは止めない
        print(f"声紋のモデルを使えません（{e}）。声の高さで判定します", file=sys.stderr, flush=True)
    return _spk["ext"]


def voiceprint_of(seg):
    """セリフの音声（24kHz）の声紋。長さ1にそろえた256個の数字。短すぎる行は None"""
    import numpy as np
    from scipy.signal import resample_poly
    ext = speaker_model()
    if ext is None or len(seg) < MIN_SPK_SEC * RATE:
        return None
    st = ext.create_stream()
    st.accept_waveform(16000, resample_poly(seg, 2, 3).astype("float32"))   # モデルは 16kHz の音声を受け取る
    st.input_finished()
    e = np.array(ext.compute(st), dtype="float64")
    return e / np.linalg.norm(e)


def load_voiceprints():
    """voiceprints.json の声紋の手本 {声の名前: ベクトル}。違うモデルで作った手本は使わない"""
    import numpy as np
    if not VOICEPRINTS.exists():
        return {}
    d = json.loads(VOICEPRINTS.read_text(encoding="utf-8"))
    if d.get("model") != SPK_MODEL_NAME:
        return {}
    return {name: np.array(v["vector"]) / np.linalg.norm(v["vector"]) for name, v in d["voices"].items()}


def voiceprint_refs(rows, speakers):
    """話者ごとの声紋の手本。voiceprints.json にその声があれば使い、なければチャンクの中のその人の行の中央値で作る。
    チャンクの中の行で作るときは、取り違えた行が混じっていても引きずられにくいよう、平均ではなく中央値にする"""
    import numpy as np
    known, refs = load_voiceprints(), {}
    for tag, sp in speakers.items():
        if sp["voice"] in known:
            refs[tag] = known[sp["voice"]]
            continue
        vecs = [r["_vp"] for r in rows if r["who"] == tag and r.get("_vp") is not None]
        if len(vecs) >= 2:
            m = np.median(np.array(vecs), axis=0)
            refs[tag] = m / np.linalg.norm(m)
    return refs


def voice_check(rec, x, speakers, readings):
    """チャンクの音声をセリフごとに切り分け、相方の声で読まれた行（取り違えの疑い）を探す（しくみ2）。
    声紋で判定する。声紋のモデルを使えないときだけ、声の高さが相方に寄りすぎているかで判定する"""
    spans = split_chunk(rec, x, readings)
    rows = []
    for ln, sp in zip(rec["lines"], spans):
        seg = x[int(sp["start"] * RATE):int(sp["end"] * RATE)]
        fr = f0_frames(seg)
        rows.append({"idx": ln["idx"], "who": ln["who"], "voiced": len(fr), "sec": round(len(seg) / RATE, 2),
                     "chars": len(ln["spoken"]), "score": round(sp["score"], 3),
                     "f0": round(float(sorted(fr)[len(fr) // 2]), 1) if fr else 0.0, "_vp": voiceprint_of(seg)})
    refs = speaker_refs(rows, speakers)
    for r in rows:
        other = [v for k, v in refs.items() if k != r["who"]][0]
        r["lean"] = round(lean_to_other(r["f0"], refs[r["who"]], other), 2)
    vrefs = voiceprint_refs(rows, speakers) if speaker_model() is not None else {}
    method = "voiceprint" if len(vrefs) == 2 else "pitch"
    suspects = []
    for r in rows:
        vp = r.pop("_vp")
        if method == "voiceprint":
            if vp is None:
                continue
            other = [t for t in vrefs if t != r["who"]][0]
            r["margin"] = round(float(vp @ vrefs[r["who"]] - vp @ vrefs[other]), 3)
            if r["margin"] < SWAP_MARGIN:
                suspects.append(r)
        elif r["voiced"] >= MIN_VOICED and r["lean"] >= SWAP_AT:
            suspects.append(r)
    return {"method": method, "refs": {k: round(v) for k, v in refs.items()}, "suspects": suspects,
            "lines": rows}


def split_chunk(meta, x, readings):
    """1チャンクの音声を、セリフごとの区間に分ける。

    1. 台本の読みと聞き取った読みを1文字ずつ対応づける（SequenceMatcher）
    2. 各セリフの最初の文字が、聞き取り結果の何秒目にあるかで、切れ目のおおよその時刻を出す
    3. その近くの無音に切れ目を合わせる。セリフの切れ目は0.3〜0.7秒、文中の息継ぎは0.1秒前後なので、
       近さだけでなく長さも見る（近さだけだと、笑い声の中の短い隙間を選んでしまうことがあった）
    """
    lines, words = meta["lines"], meta["words"]
    # 聞き取り結果を1文字ずつにし、各文字の時刻を単語の開始〜終了から割り振る。どの単語の文字かも覚えておく
    wchars, wtimes, wword = [], [], []
    for wi, w in enumerate(words):
        r = reading(w["w"])
        for j, ch in enumerate(r):
            wchars.append(ch)
            wtimes.append(w["s"] + (w["e"] - w["s"]) * j / max(len(r), 1))
            wword.append(wi)
    W = "".join(wchars)
    reads = [reading(ln["spoken"]) for ln in lines]
    S = "".join(reads)
    blocks = SequenceMatcher(None, S, W, autojunk=False).get_matching_blocks()
    # セリフの境目（台本側の文字位置）→ 聞き取り側の文字位置
    bounds, pos = [0], 0
    for r in reads:
        pos += len(r)
        bounds.append(pos)
    wb = [0] + [min(len(W), int(round(map_index(blocks, b)))) for b in bounds[1:-1]] + [len(W)]

    sil = silences(x)
    total = len(x) / RATE
    speech_start = sil[0][1] if sil and sil[0][0] == 0 else 0.0
    speech_end = sil[-1][0] if sil and sil[-1][1] >= total - 0.01 else total

    cuts, notes = [], {}
    for k in range(1, len(lines)):
        est = wtimes[wb[k]] if wb[k] < len(wtimes) else (wtimes[-1] if wtimes else total * k / len(lines))
        prev_cut = cuts[-1][1] if cuts else speech_start
        cands = [s for s in sil if s[0] > prev_cut and abs(s[1] - est) < 1.2]
        if cands:
            # 評価 = 推定時刻からの距離 − 無音の長さ（0.5秒で頭打ち）。小さいほどよい
            s0, s1 = min(cands, key=lambda s: abs(s[1] - est) - min(s[1] - s[0], 0.5))
            cuts.append((s0, s1))
            if abs(s1 - est) > 0.5:
                notes[k] = f"切れ目が推定から{abs(s1 - est):.1f}秒ずれている"
        else:
            cuts.append((est, est))
            notes[k] = "直前に無音が見つからず推定で区切った"

    spans = []
    starts = [speech_start] + [c[1] for c in cuts]
    ends = [c[0] for c in cuts] + [speech_end]
    for k in range(len(lines)):
        a = max(0.0, starts[k] - 0.04)
        b = min(total, ends[k] + 0.06)
        # 一致度は、時刻ではなく文字の対応づけで求める（読み間違い・言い抜けを、切る位置のずれと分けて見るため）
        # 読みはセリフ単位でまとめて変換してから比べる（1語ずつ変換すると「何」が「なに」になるなど、文脈で変わる読みがずれる）
        used = sorted({wword[i] for i in range(wb[k], wb[k + 1])})
        heard = "".join(words[i]["w"] for i in used).strip()
        # 台本側は readings.tsv で読み替えた文（例: AI→エーアイ）なので、聞き取った文にも同じ読み替えを当てる
        score = (SequenceMatcher(None, reads[k], reading(spoken_text(heard, readings)), autojunk=False).ratio()
                 if reads[k] else 1.0)
        spans.append({"start": a, "end": b, "score": score, "heard": heard, "note": notes.get(k, ""), "words": used})
    return spans


def load_cut_fix(path: Path):
    """自動の切れ目が間違っている行を、手で直す表（動画フォルダの cut_fix.tsv）。
    1行に「チャンクのキー  行番号  開始秒  終了秒」（タブ区切り）。秒はそのチャンクの音声ファイル（audio/gemini/キー.flac）の中での時刻。
    チャンクのキーで照合するので、台本を変えてチャンクが作り直されると、その行の指定は自然に効かなくなる。
    同じキーの音声を作り直した（ファイルを消して再生成した）ときは、その行を消すこと。"""
    fixes = {}
    if path.exists():
        for line in path.read_text(encoding="utf-8").splitlines():
            if line.strip() and not line.startswith("#"):
                key, idx, a, b = line.split("\t")[:4]
                fixes[(key, int(idx))] = (float(a), float(b))
    return fixes


def align(folder: Path):
    import numpy as np
    import soundfile as sf
    speakers, items, readings, chunks = chunks_of(folder)
    out = folder / "audio"
    store = out / "gemini"
    missing = [c["key"] for c in chunks if not (store / f"{c['key']}.flac").exists()]
    if missing:
        sys.exit(f"まだ生成されていないチャンクがあります（{len(missing)}個）。台本を push して Actions の完了を待ってください")
    fixes = load_cut_fix(folder / "cut_fix.tsv")
    (out / "lines").mkdir(parents=True, exist_ok=True)
    for old in (out / "lines").glob("*.wav"):
        old.unlink()

    pieces, t, prev_scene, checks = [], 0.0, None, []
    for c in chunks:
        meta = json.loads((store / f"{c['key']}.json").read_text(encoding="utf-8"))
        x, _ = sf.read(store / f"{c['key']}.flac", dtype="float32")
        spans = split_chunk(meta, x, readings)
        for ln, sp in zip(c["lines"], spans):           # 手で直した切れ目（cut_fix.tsv）があれば、それを使う
            fix = fixes.get((c["key"], ln["idx"]))
            if fix:
                sp["start"], sp["end"], sp["note"] = fix[0], fix[1], ""
        # 章をまたいで詰めたチャンク（voices.json の chunk_chars）は、章の切れ目で分けて扱う。
        # 章ごとのかたまり（部分）の頭と終わりの無音を落とし、部分と部分の間に、チャンクの間と同じ決まりで間を入れる
        # （章が変わるところは GAP_SCENE）。章の中の自然な間はそのまま残す。今までの分け方では、1チャンク = 1部分
        parts = []
        for pos, ln in enumerate(c["lines"]):
            scene = items[ln["idx"]]["scene"]
            if not parts or parts[-1][0] != scene:
                parts.append((scene, []))
            parts[-1][1].append(pos)
        for scene, poss in parts:
            if prev_scene is not None:
                g = GAP_SCENE if scene != prev_scene else GAP_CHUNK
                pieces.append(np.zeros(int(g * RATE), dtype=np.float32))
                t += g
            prev_scene = scene
            a0, b0 = spans[poss[0]]["start"], spans[poss[-1]]["end"]
            pieces.append(x[int(a0 * RATE):int(b0 * RATE)])
            for pos in poss:
                ln, sp = c["lines"][pos], spans[pos]
                it = items[ln["idx"]]
                seg = x[int(sp["start"] * RATE):int(sp["end"] * RATE)]
                name = f"lines/{ln['idx']:03d}.wav"
                sf.write(out / name, seg, RATE, subtype="PCM_16")
                it.update(start=round(t + sp["start"] - a0, 3), end=round(t + sp["end"] - a0, 3), file=name)
                fr = f0_frames(seg)
                checks.append({"idx": ln["idx"], "who": it["who"], "text": it["text"], "heard": sp["heard"],
                               "score": sp["score"], "f0": float(sorted(fr)[len(fr) // 2]) if fr else 0.0,
                               "voiced": len(fr), "note": sp["note"], "_vp": voiceprint_of(seg)})
            t += b0 - a0

    sf.write(out / "dialogue.wav", np.concatenate(pieces), RATE, subtype="PCM_16")
    (out / "timeline.json").write_text(json.dumps(items, ensure_ascii=False, indent=1), encoding="utf-8")
    names = {tag: s["name"] for tag, s in speakers.items()}
    (out / "subtitles.srt").write_text("".join(
        f"{n + 1}\n{srt_time(it['start'])} --> {srt_time(it['end'])}\n{names[it['who']]}：{it['text']}\n\n"
        for n, it in enumerate(items)), encoding="utf-8")
    (out / "kana.txt").write_text("\n".join(f"{c['idx']:03d} {c['who']} {c['heard']}" for c in checks),
                                  encoding="utf-8")
    write_check(out / "tts_check.txt", checks, speakers)
    print(f"total {t:.1f}s, {len(items)} lines → {out}/tts_check.txt を確認")


def srt_time(sec):
    """字幕ファイル（SRT）の時刻の書き方: 時:分:秒,ミリ秒"""
    h, m, s = int(sec // 3600), int(sec % 3600 // 60), sec % 60
    return f"{h:02d}:{m:02d}:{int(s):02d},{int(round((s - int(s)) * 1000)):03d}"


def write_check(path, checks, speakers):
    """怪しい行に印を付ける: 一致度が低い（読み間違い・言い抜け・切れ目のずれ）、声紋（なければ声の高さ）が相方に近い。"""
    ref = speaker_refs(checks, speakers)
    vrefs = voiceprint_refs(checks, speakers)
    rows, flagged = [], 0
    for c in checks:
        marks = []
        if c["score"] < MATCH_WARN:
            marks.append("一致度が低い")
        if c["note"]:
            marks.append(c["note"])
        margin = ""
        if len(vrefs) == 2:
            if c["_vp"] is not None:
                other = [t for t in vrefs if t != c["who"]][0]
                m = float(c["_vp"] @ vrefs[c["who"]] - c["_vp"] @ vrefs[other])
                margin = f" 声紋{m:+.2f}"
                if m < SWAP_MARGIN:
                    marks.append("声紋が相方に近い（声の取り違えかも）")
        else:
            other = [v for k, v in ref.items() if k != c["who"]][0]
            if c["voiced"] >= MIN_VOICED and lean_to_other(c["f0"], ref[c["who"]], other) >= SWAP_AT:
                marks.append("声の高さが相方に近い（声の取り違えかも）")
        flagged += bool(marks)
        rows.append(f"{'★' if marks else ' '} {c['idx']:03d} {c['who']} 一致{c['score']:.2f} {c['f0']:4.0f}Hz{margin}"
                    f"{'  ← ' + '・'.join(marks) if marks else ''}\n      台本: {c['text']}\n      認識: {c['heard']}")
    head = (f"要確認 {flagged}行 / 全{len(checks)}行（★の行）\n"
            f"声の高さの中央値: " + "、".join(f"{speakers[k]['name']}({k}) {v:.0f}Hz" for k, v in ref.items()) +
            "\n一致度 = 台本の読みと、音声認識が聞き取った読みがどれだけ同じか（1.00 = 完全一致）。"
            "認識の誤りでも下がるので、★の行は実際に聴いて判断する\n"
            f"声紋 = 本来の話し手の声紋の手本との近さ − 相方の手本との近さ（{SWAP_MARGIN} 未満で印。正しい声ならふつう +0.3〜+0.6）\n\n")
    path.write_text(head + "\n".join(rows) + "\n", encoding="utf-8")


# ----------------------------------------------------------------

def voicecheck(folder: Path):
    """保存済みのチャンクで、generate と同じ声の取り違えの判定をする（Gemini は使わない。判定の線引きを試すため）。
    比べられるよう、声紋の判定と、以前の声の高さの判定の両方を出す"""
    import soundfile as sf
    speakers, _, readings, chunks = chunks_of(folder)
    found, found_pitch, judged, method = 0, 0, 0, "pitch"
    for n, c in enumerate(chunks):
        meta = folder / "audio" / "gemini" / f"{c['key']}.json"
        if not meta.exists():
            continue
        x, _ = sf.read(meta.with_suffix(".flac"), dtype="float32")
        check = voice_check(json.loads(meta.read_text(encoding="utf-8")), x, speakers, readings)
        method = check["method"]
        pitch = [r for r in check["lines"] if r["voiced"] >= MIN_VOICED and r["lean"] >= SWAP_AT]
        line = f"{n + 1:2d} {c['key']} {len(c['lines']):2d}行"
        if check["method"] == "voiceprint":
            scored = [r for r in check["lines"] if "margin" in r]
            judged += len(scored)
            low = min(scored, key=lambda r: r["margin"])
            line += f" 声紋の差が最小: {low['idx']}行目 {low['margin']:+.2f}"
        if check["suspects"]:
            line += f"  ★疑い: {fmt_suspects(check)}"
        if pitch:
            line += "  （声の高さだけなら疑い: " + "、".join(f"{r['idx']}行目" for r in pitch) + "）"
        print(line)
        found += len(check["suspects"])
        found_pitch += len(pitch)
    if method == "voiceprint":
        print(f"声紋で判定した {judged}行のうち、取り違えの疑い {found}行（線引き: 声紋の差 {SWAP_MARGIN} 未満）。"
              f"声の高さの判定なら {found_pitch}行")
    else:
        print(f"声紋のモデルを使えなかったので声の高さで判定: 取り違えの疑い {found}行（線引き: 寄り {SWAP_AT} 以上）")


def voiceprints_text(out):
    """voiceprints.json の中身。声ごとに2行（出どころの行と、256個の数字の行）にまとめ、差分を読みやすくする"""
    head = {k: v for k, v in out.items() if k != "voices"}
    lines = ["{"] + [f" {json.dumps(k, ensure_ascii=False)}: {json.dumps(v, ensure_ascii=False)}," for k, v in head.items()]
    lines.append(' "voices": {')
    items = sorted(out["voices"].items())
    for i, (name, v) in enumerate(items):
        lines.append(f'  {json.dumps(name)}: {{"from": {json.dumps(v["from"], ensure_ascii=False)}, "lines": {v["lines"]},')
        lines.append(f'   "vector": {json.dumps(v["vector"])}}}' + ("," if i < len(items) - 1 else ""))
    lines += [" }", "}"]
    return "\n".join(lines) + "\n"


def build_voiceprints(folders):
    """保存済みの音声から、声ごとの声紋の手本を作って voiceprints.json に書く。
    2秒以上の行の声紋を声ごとに平均する。取り違えが混じっていない（聴いて確かめた）動画を渡すこと"""
    import numpy as np
    import soundfile as sf
    vecs, src = {}, {}
    for folder in folders:
        speakers, _, readings, chunks = chunks_of(folder)
        for c in chunks:
            meta = folder / "audio" / "gemini" / f"{c['key']}.json"
            if not meta.exists():
                continue
            rec = json.loads(meta.read_text(encoding="utf-8"))
            x, _ = sf.read(meta.with_suffix(".flac"), dtype="float32")
            for ln, sp in zip(rec["lines"], split_chunk(rec, x, readings)):
                seg = x[int(sp["start"] * RATE):int(sp["end"] * RATE)]
                if len(seg) < 2 * RATE:
                    continue
                vp = voiceprint_of(seg)
                if vp is not None:
                    voice = speakers[ln["who"]]["voice"]
                    vecs.setdefault(voice, []).append(vp)
                    src.setdefault(voice, set()).add(folder.name)
    if not vecs:
        sys.exit("声紋を作れませんでした（声紋のモデルを使えないか、音声がありません）")
    out = {"_説明": "声ごとの声紋の手本。gemini_dialogue_audio.py の voice_check が、セリフの声がどちらの話し手に近いかを比べるのに使う。"
                    "作り方: python tools/gemini_tts/gemini_dialogue_audio.py voiceprint <動画フォルダ>",
           "model": SPK_MODEL_NAME, "voices": {}}
    # 今回の動画に出てこない声の手本は残す（声を変えたあとも、前の声で作った動画を作り直すときに使うため）
    if VOICEPRINTS.exists():
        old = json.loads(VOICEPRINTS.read_text(encoding="utf-8"))
        if old.get("model") == SPK_MODEL_NAME:
            out["voices"].update({k: v for k, v in old.get("voices", {}).items() if k not in vecs})
    for voice, vs in sorted(vecs.items()):
        m = np.mean(np.array(vs), axis=0)
        m = m / np.linalg.norm(m)
        out["voices"][voice] = {"from": sorted(src[voice]), "lines": len(vs), "vector": [round(float(v), 5) for v in m]}
        print(f"{voice}: {len(vs)}行から作りました")
    VOICEPRINTS.write_text(voiceprints_text(out), encoding="utf-8")
    print(f"→ {VOICEPRINTS}")


def report_warnings(warned):
    """作り直しても声の取り違えの疑いが残ったチャンクを、ログと Actions の実行結果のページ（Summary）に出す"""
    if not warned:
        return
    text = "声の取り違えの疑いが残ったチャンク（実際に聴いて確かめる）:\n" + "\n".join(f"- {w}" for w in warned)
    print(text, flush=True)
    summary = os.environ.get("GITHUB_STEP_SUMMARY")
    if summary:
        with open(summary, "a", encoding="utf-8") as fh:
            fh.write("### " + text + "\n")


def main():
    ap = argparse.ArgumentParser()
    sub = ap.add_subparsers(dest="cmd", required=True)
    g = sub.add_parser("generate")
    g.add_argument("folders", nargs="*", type=Path)
    g.add_argument("--all", action="store_true", help="voices.json がある動画を全部")
    a = sub.add_parser("align")
    a.add_argument("folder", type=Path)
    vc = sub.add_parser("voicecheck")
    vc.add_argument("folder", type=Path)
    vp = sub.add_parser("voiceprint")
    vp.add_argument("folders", nargs="+", type=Path)
    args = ap.parse_args()

    if args.cmd == "generate":
        # videos/<シリーズ>/<動画>/voices.json。シリーズにも動画にも、_ で始まるもの（雛形）は含めない
        folders = (sorted(p.parent for p in Path("videos").glob("*/*/voices.json")
                          if not p.parent.name.startswith("_") and not p.parent.parent.name.startswith("_"))
                   if args.all else args.folders)
        key = os.environ.get("GEMINI_API_KEY") or sys.exit("GEMINI_API_KEY がありません")
        holder, budget, warned = {}, {"retry": MAX_RETRY, "patch": MAX_PATCH, "edit": MAX_EDIT}, []
        try:
            for f in folders:
                warned += generate(f, key, holder, budget)
        except GeminiError as e:
            sys.exit(str(e))
        finally:
            report_warnings(warned)
    elif args.cmd == "voicecheck":
        voicecheck(args.folder)
    elif args.cmd == "voiceprint":
        build_voiceprints(args.folders)
    else:
        align(args.folder)


if __name__ == "__main__":
    main()
