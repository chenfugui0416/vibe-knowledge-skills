#!/usr/bin/env python3
"""从固定 BGM 源生成一条小节对齐的配乐床（bed），供每支片子复用。

做法：解码 → 按目标 BPM 变速（保持音高）→ 拟合拍点相位 → 从小节线起切到指定时长
→ 按段落施加增益自动化 → 归一。音效不在这里做，叠在输出上即可。

用法：
  python3 build_bed.py --out /tmp/bed.wav
  python3 build_bed.py --out /tmp/bed.wav --duration 45 --start auto --preset flat
"""
import argparse
import json
import os
import subprocess
import tempfile

import numpy as np
import soundfile as sf

DEFAULT_SOURCE = os.path.expanduser("~/Desktop/自媒体/音频/BGM/We Never-若如初见-Vibe氛围版.flac")

SR = 48000

# 段落增益自动化：(秒, 增益)。时间点是绝对秒数，与片子时长一致
PRESETS = {
    "flat": [(0.0, 1.0), (60.0, 1.0)],
    "knowledge60": [
        (0.0, 0.55), (0.6, 1.0), (2.0, 1.0), (14.0, 1.0), (30.8, 1.0),
        (32.0, 0.52), (35.4, 0.58), (36.5, 1.0), (42.0, 1.05), (46.0, 1.10),
        (50.0, 1.0), (56.0, 0.9), (57.4, 0.72), (58.6, 0.40), (59.6, 0.15), (60.0, 0.0),
    ],
    # 78 秒横屏三维片：钩子→问题→传令→鼓→金→旗→引文留白→夜战→落点
    "knowledge72": [
        (0.0, 0.30), (0.8, 1.0), (7.8, 1.0), (8.0, 0.86), (13.8, 0.86),
        (14.0, 0.78), (21.8, 0.82), (22.0, 1.02), (27.8, 1.0), (28.0, 0.92),
        (33.8, 0.96), (34.0, 0.62), (39.6, 0.62), (40.0, 1.04), (49.8, 1.04),
        (50.0, 0.88), (55.8, 0.94), (56.0, 1.10), (66.0, 1.06), (68.0, 0.86),
        (70.0, 0.42), (71.4, 0.10), (72.0, 0.0),
    ],
    # 66 秒器物特写片：实物段略低，图解段让位给音效
    "goods66": [
        (0.0, 0.28), (0.9, 0.96), (8.8, 0.94), (9.2, 0.88), (14.6, 0.9),
        (15.2, 0.92), (22.8, 0.62), (30.8, 0.6), (31.2, 0.96), (38.8, 0.9),
        (39.2, 0.56), (44.8, 0.54), (45.2, 0.94), (50.8, 0.88), (51.2, 0.54),
        (59.8, 0.52), (60.2, 1.04), (63.2, 0.88), (64.6, 0.34), (66.0, 0.0),
    ],
    # 66 秒暗金线稿片：标题起势 → 物件段平稳 → 每章换场前让半拍 → 结尾收
    "gold66": [
        (0.0, 0.0), (0.9, 0.96), (3.0, 0.92), (3.4, 1.0), (15.4, 1.0),
        (15.9, 0.70), (16.3, 1.02), (27.4, 1.0), (27.9, 0.62), (28.4, 0.94),
        (40.4, 0.90), (40.9, 0.66), (41.4, 1.04), (52.4, 1.0), (52.9, 0.60),
        (53.4, 0.94), (60.6, 1.02), (63.2, 0.72), (64.6, 0.28), (66.0, 0.0),
    ],
    "gold24": [
        (0.0, 0.0), (0.9, 0.62), (7.6, 0.6), (8.0, 0.52), (15.6, 0.5),
        (16.2, 0.64), (22.6, 0.5), (23.4, 0.24), (24.0, 0.0),
    ],
    "knowledge78": [
        (0.0, 0.30), (0.8, 1.0), (9.6, 1.0), (10.0, 0.72), (15.6, 0.72),
        (16.0, 0.80), (21.8, 0.86), (22.0, 1.10), (27.8, 1.10), (28.2, 1.02),
        (33.8, 1.06), (34.0, 1.14), (39.8, 1.14), (40.0, 1.02), (45.6, 1.04),
        (46.2, 0.50), (50.0, 0.46), (56.0, 0.52), (57.4, 0.72),
        (58.0, 1.16), (69.2, 1.10), (70.4, 0.96), (74.0, 0.80),
        (76.0, 0.34), (77.6, 0.06), (78.0, 0.0),
    ],
}


def clamp_start(v, lo, hi):
    return max(lo, min(v, hi))


def decode_48k(path):
    tmp = tempfile.mktemp(suffix=".wav")
    subprocess.run(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", path,
                    "-ac", "2", "-ar", str(SR), "-c:a", "pcm_s24le", tmp], check=True)
    x, sr = sf.read(tmp, always_2d=True)
    os.remove(tmp)
    return x


def detect_bpm(x, monoSr=22050):
    """在 105-130 BPM 范围里按拍点能量拟合，比 beat_track 稳。"""
    import librosa
    y = np.mean(x, axis=1).astype(np.float32)
    y = librosa.resample(y, orig_sr=SR, target_sr=monoSr)
    oenv = librosa.onset.onset_strength(y=y, sr=monoSr, hop_length=256)
    t = librosa.frames_to_time(np.arange(len(oenv)), sr=monoSr, hop_length=256)
    best = (None, -1.0)
    for bpm in np.arange(105, 130, 0.05):
        period = 60.0 / bpm
        for ph in np.arange(0, period, 0.005):
            s = float(oenv[((t - ph) % period) < 0.03].sum())
            if s > best[1]:
                best = (float(bpm), s)
    return round(best[0], 2)


def detect_phase(x, bpm, monoSr=22050):
    """拟合拍点相位（秒）。"""
    import librosa
    y = np.mean(x, axis=1).astype(np.float32)
    y = librosa.resample(y, orig_sr=SR, target_sr=monoSr)
    oenv = librosa.onset.onset_strength(y=y, sr=monoSr, hop_length=256)
    t = librosa.frames_to_time(np.arange(len(oenv)), sr=monoSr, hop_length=256)
    period = 60.0 / bpm
    best = (0.0, -1.0)
    for ph in np.arange(0, period, 0.002):
        s = float(oenv[((t - ph) % period) < 0.025].sum())
        if s > best[1]:
            best = (float(ph), s)
    return best[0]


def stretch(src, factor, dst):
    subprocess.run(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", src,
                    "-af", f"atempo={factor:.6f},aresample={SR}", "-ac", "2",
                    "-c:a", "pcm_s24le", dst], check=True)


def snap_to_bar(x, want, dur, bpm, monoSr=22050):
    """原速模式：在 [want, want+dur] 这一段里拟合拍点，把起点吸到最近的小节线（重拍）上。"""
    import librosa
    i0, i1 = int(max(want - 1, 0) * SR), int(min(want + dur + 1, len(x) / SR) * SR)
    y = librosa.resample(np.mean(x[i0:i1], axis=1).astype(np.float32), orig_sr=SR, target_sr=monoSr)
    hop = 128
    oenv = librosa.onset.onset_strength(y=y, sr=monoSr, hop_length=hop)
    low = librosa.onset.onset_strength(y=y, sr=monoSr, hop_length=hop, fmax=160, n_mels=8)
    t = librosa.frames_to_time(np.arange(len(oenv)), sr=monoSr, hop_length=hop) + i0 / SR
    beat = 60.0 / bpm
    best = (0.0, -1.0)
    for ph in np.arange(0, beat, 0.002):
        s = float(oenv[((t - ph) % beat) < 0.03].sum())
        if s > best[1]:
            best = (float(ph), s)
    first = best[0] + np.ceil((want - best[0]) / beat) * beat
    score = []
    for j in range(4):                      # 四拍里哪一拍低频最重，哪一拍就是小节的第一拍
        m = ((t - first - j * beat) % (4 * beat)) < 0.04
        score.append(float(low[m].sum()))
    return first + int(np.argmax(score)) * beat, best[0], score


def dip_envelope(dur, dips):
    """通用包络：开头半秒起势，每个换场点前让半拍，最后 2.6 秒收掉。"""
    pts = [(0.0, 0.35), (0.5, 1.0)]
    for d in sorted(dips):
        if 1.0 < d < dur - 3.2:
            pts += [(d - 0.40, 1.0), (d - 0.06, 0.64), (d + 0.30, 1.0)]
    pts += [(dur - 2.6, 1.0), (dur - 1.0, 0.5), (dur, 0.0)]
    return pts


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--source", default=DEFAULT_SOURCE)
    ap.add_argument("--out", required=True)
    ap.add_argument("--duration", type=float, default=60.0)
    ap.add_argument("--bpm", type=float, default=120.0, help="目标 BPM（仅变速模式用）")
    ap.add_argument("--src-bpm", type=float, default=0, help="源 BPM；原速模式缺省按 112.8")
    ap.add_argument("--start", default="auto", help="auto 或秒数")
    ap.add_argument("--preset", default="knowledge60", choices=sorted(PRESETS))
    ap.add_argument("--dips", default="", help="换场时刻（秒，逗号分隔）；给了就用通用包络，不用 --preset")
    ap.add_argument("--no-stretch", action="store_true", help="保持原速（固定 BGM 一律用这个）")
    ap.add_argument("--target-rms", type=float, default=-14.0)
    ap.add_argument("--peak-ceiling", type=float, default=0.87)
    a = ap.parse_args()

    extra = {}
    if a.no_stretch:
        x = decode_48k(a.source)
        total = len(x) / SR
        src_bpm, factor = a.src_bpm or 112.8, 1.0
        want = total * 0.5 - a.duration * 0.5 if a.start == "auto" else float(a.start)
        want = clamp_start(want, 0.0, max(0.0, total - a.duration - 2.5))
        start, phase, score = snap_to_bar(x, want, a.duration, src_bpm)
        extra = {"bar": round(240.0 / src_bpm, 4), "downbeat_score": [round(v, 1) for v in score]}
    else:
        src_bpm = a.src_bpm or detect_bpm(decode_48k(a.source))
        factor = a.bpm / src_bpm
        tmp = tempfile.mktemp(suffix=".wav")
        stretch(a.source, factor, tmp)
        x = decode_48k(tmp)
        os.remove(tmp)
        phase = detect_phase(x, a.bpm)
        bar = 4 * 60.0 / a.bpm
        if a.start == "auto":
            anchor = max(bar * 4, len(x) / SR / 2 - a.duration / 2)
        else:
            anchor = float(a.start)
        start = phase + round((anchor - phase) / bar) * bar

    i0 = int(round(start * SR))
    n = int(round(a.duration * SR))
    seg = x[i0:i0 + n]
    if len(seg) < n:
        seg = np.pad(seg, ((0, n - len(seg)), (0, 0)))

    t = np.arange(n) / SR
    if a.dips:
        pts = dip_envelope(a.duration, [float(v) for v in a.dips.split(",") if v.strip()])
    else:
        pts = PRESETS[a.preset]
    g = np.interp(t, [p[0] for p in pts], [p[1] for p in pts])
    out = seg * g[:, None]

    rms = float(np.sqrt((out ** 2).mean()))
    out *= 10 ** (a.target_rms / 20) / max(rms, 1e-9)
    peak = float(np.max(np.abs(out)))
    if peak > a.peak_ceiling:
        out *= a.peak_ceiling / peak

    os.makedirs(os.path.dirname(os.path.abspath(a.out)), exist_ok=True)
    sf.write(a.out, out, SR, subtype="PCM_24")

    info = {
        "source": a.source, "src_bpm": src_bpm, "stretch": round(factor, 4),
        "beat_phase": round(phase, 3), "start": round(start, 3),
        "duration": a.duration, "envelope": "dips" if a.dips else a.preset,
        "rms_dB": round(20 * np.log10(float(np.sqrt((out ** 2).mean()))), 2),
        "peak": round(float(np.max(np.abs(out))), 3),
    }
    info.update(extra)
    print(json.dumps(info, ensure_ascii=False))


if __name__ == "__main__":
    main()
