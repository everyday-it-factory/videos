"""解説動画用の、控えめなループBGMを自作する（素材サイトを使わないので権利の心配がない）。

  python tools/make_bgm.py videos/<シリーズ>/NNN-slug/audio/bgm.wav

中身: 96BPM、C → Am → F → G を2小節ずつ（8小節 = 20秒でループ）
  - パッド: 和音をサイン波で重ね、ゆっくり出入りさせた伴奏
  - アルペジオ: 和音の音を8分音符で1つずつ。Karplus-Strong法で「弦をはじいた音」にする
    （ノイズを短い遅延に通して平均をくり返すと、高い成分から減って丸い減衰音になる）
"""
import sys
import wave

import numpy as np

SR, BPM = 44100, 96
BEAT = 60 / BPM
CHORDS = [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]]   # C, Am, F, G（MIDIノート番号）
BARS_PER_CHORD = 2


def hz(n):
    return 440 * 2 ** ((n - 69) / 12)


def pluck(freq, dur, rng):
    n = int(SR * dur)
    period = int(SR / freq)
    buf = rng.uniform(-1, 1, period)
    out = np.empty(n)
    for i in range(n):
        out[i] = buf[i % period]
        buf[i % period] = 0.996 * 0.5 * (buf[i % period] + buf[(i + 1) % period])
    return out


def main(path):
    rng = np.random.default_rng(1)
    total = int(SR * BEAT * 4 * BARS_PER_CHORD * len(CHORDS))
    mix = np.zeros(total + SR * 2)
    t_chord = BEAT * 4 * BARS_PER_CHORD
    cache = {}
    for ci, ch in enumerate(CHORDS):
        start = int(SR * ci * t_chord)
        # パッド
        n = int(SR * t_chord)
        tt = np.arange(n) / SR
        env = np.minimum(1, tt / 0.8) * np.minimum(1, (t_chord - tt) / 0.8)
        pad = sum(np.sin(2 * np.pi * hz(m - 12) * tt) + 0.3 * np.sin(2 * np.pi * hz(m) * tt) for m in ch)
        mix[start:start + n] += 0.05 * env * pad
        # アルペジオ（8分音符）
        pattern = [ch[0], ch[1], ch[2], ch[1] + 12, ch[2], ch[1], ch[0] + 12, ch[2]]
        for k in range(int(t_chord / (BEAT / 2))):
            note = pattern[k % len(pattern)] + 12
            if note not in cache:
                cache[note] = pluck(hz(note), 1.2, rng)
            s = start + int(SR * k * BEAT / 2)
            p = cache[note]
            mix[s:s + len(p)] += 0.18 * p
    # ループの継ぎ目: はみ出した余韻を先頭に足して、つなぎ目で音が切れないようにする
    mix[:SR * 2] += mix[total:total + SR * 2]
    mix = mix[:total]
    mix /= np.max(np.abs(mix)) * 1.25
    data = (mix * 32767).astype(np.int16)
    stereo = np.stack([data, data], axis=1).ravel()
    with wave.open(path, "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes(stereo.tobytes())
    print(path, f"{total / SR:.1f}s")


if __name__ == "__main__":
    main(sys.argv[1])
