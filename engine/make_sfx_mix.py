#!/usr/bin/env python3
"""合成音效并与配乐混音，输出 48kHz 立体声 mix.wav（限峰 -1 dBFS）。"""
import os
import json
import numpy as np
import subprocess
import soundfile as sf

ROOT = os.path.dirname(os.path.abspath(__file__))
SR = 48000
with open(os.path.join(ROOT, "events.json"), encoding="utf-8") as f:
    event_table = json.load(f)
DUR = float(event_table.get("duration", 60.0))
N = int(round(SR * DUR))
rng = np.random.default_rng(event_table.get("seed", 7731))

L = np.zeros(N)
R = np.zeros(N)


def add(sig, t0, gain=1.0, pan=0.0):
    i0 = int(round(t0 * SR))
    if i0 >= N or i0 < 0:
        return
    n = min(len(sig), N - i0)
    if n <= 0:
        return
    s = sig[:n] * gain
    gl = np.cos((pan + 1) * np.pi / 4)
    gr = np.sin((pan + 1) * np.pi / 4)
    L[i0:i0 + n] += s * gl
    R[i0:i0 + n] += s * gr


def env_exp(n, tau, attack=0.002):
    t = np.arange(n) / SR
    e = np.exp(-t / tau)
    a = max(int(attack * SR), 1)
    e[:a] *= np.linspace(0, 1, a)
    return e


def impact(gain=1.0, dur=1.6, heavy=1.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    boom = np.sin(2 * np.pi * (36 + 64 * np.exp(-t / 0.05)) * t) * env_exp(n, 0.62)
    body = np.sin(2 * np.pi * 92 * t) * env_exp(n, 0.18) * 0.5
    noise = rng.standard_normal(n) * env_exp(n, 0.07) * 0.42
    hp = np.diff(np.concatenate([[0], noise]))
    return (boom * heavy + body + hp) * gain


def whoosh(dur=0.7, gain=1.0, up=True):
    n = int(dur * SR)
    t = np.arange(n) / SR
    noise = rng.standard_normal(n)
    k = np.ones(32) / 32
    s = np.convolve(noise, k, mode="same")
    s = np.diff(np.concatenate([[0], s]))
    env = (t / dur) ** 2 if up else (1 - t / dur) ** 2
    env *= np.exp(-((t - dur * 0.7) ** 2) / (2 * (dur * 0.30) ** 2))
    return s * env * gain


def ping(freq=1760, dur=0.5, gain=1.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    s = np.sin(2 * np.pi * freq * t) * np.exp(-t / 0.11)
    s += 0.4 * np.sin(2 * np.pi * freq * 2.01 * t) * np.exp(-t / 0.05)
    s *= np.clip(t / 0.002, 0, 1)
    return s * gain


def chime(freq=880, dur=2.0, gain=1.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    s = np.sin(2 * np.pi * freq * t) * np.exp(-t / 0.7)
    s += 0.5 * np.sin(2 * np.pi * freq * 2.76 * t) * np.exp(-t / 0.35)
    s += 0.25 * np.sin(2 * np.pi * freq * 5.4 * t) * np.exp(-t / 0.2)
    s *= np.clip(t / 0.002, 0, 1)
    return s * gain


def downer(dur=1.2, gain=1.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = 320 * np.exp(-t / 0.55) + 70
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.55)
    s += 0.3 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t / 0.4)
    s *= np.clip(t / 0.004, 0, 1)
    return s * gain


def riser(dur=1.6, gain=1.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    noise = rng.standard_normal(n)
    k = np.ones(40) / 40
    s = np.convolve(noise, k, mode="same")
    tone = np.sin(2 * np.pi * (300 + 1400 * (t / dur) ** 2) * t) * 0.28
    return (s * 1.3 + tone) * (t / dur) ** 2.6 * gain


def breath(dur=0.9, gain=1.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    noise = rng.standard_normal(n)
    k = np.ones(60) / 60
    s = np.convolve(noise, k, mode="same")
    env = np.sin(np.pi * t / dur) ** 2
    return s * env * gain * 0.8


def tick(gain=1.0):
    n = int(0.045 * SR)
    t = np.arange(n) / SR
    s = rng.standard_normal(n) * np.exp(-t / 0.006)
    s = np.diff(np.concatenate([[0], s]))
    return s * gain * 0.5


# ---- 与分镜对齐：事件表是唯一事实源（audio/events.json），不在此硬编码时间点 ----


# ---- 三维战阵片新增音色（全部确定性，固定相位/固定参数） ----
def drum(dur=1.5, gain=1.0, pitch=72.0):
    n = int(dur * SR); t = np.arange(n) / SR
    f = pitch * (1.0 + 2.4 * np.exp(-t / 0.035))
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.40)
    mid = np.sin(2 * np.pi * pitch * 2.35 * t) * np.exp(-t / 0.13) * 0.34
    slap = rng.standard_normal(n) * np.exp(-t / 0.011) * 0.5
    slap = np.convolve(slap, np.ones(24) / 24, mode="same")
    return (body + mid + slap) * gain


def gong(dur=5.0, gain=1.0, base=168.0):
    n = int(dur * SR); t = np.arange(n) / SR
    ratios = [1.0, 1.52, 2.11, 2.63, 3.17, 4.31, 5.62]
    amps   = [1.0, 0.62, 0.48, 0.35, 0.26, 0.16, 0.10]
    taus   = [2.6, 2.1, 1.6, 1.25, 0.95, 0.65, 0.45]
    phs    = [0.0, 1.1, 2.3, 0.7, 3.4, 4.2, 5.1]
    s = np.zeros(n)
    for r, a, tau, ph in zip(ratios, amps, taus, phs):
        s += a * np.sin(2 * np.pi * base * r * t + ph) * np.exp(-t / tau)
    shimmer = np.convolve(rng.standard_normal(n), np.ones(60) / 60, mode="same")
    s += shimmer * np.exp(-t / 0.5) * 0.12
    s *= np.clip(t / 0.004, 0, 1)
    return s * gain


def cloth(dur=1.1, gain=1.0, flaps=3):
    n = int(dur * SR); t = np.arange(n) / SR
    out = np.zeros(n)
    for i in range(flaps):
        t0 = i * dur / flaps * 0.82
        out += rng.standard_normal(n) * np.exp(-((t - t0) / 0.085) ** 2)
    out = np.convolve(out, np.ones(16) / 16, mode="same")
    out = np.diff(np.concatenate([[0], out]))
    return out * gain * 0.6


def gallop(dur=8.0, gain=1.0, period=0.30):
    n = int(dur * SR); out = np.zeros(n)
    beat = 0.0
    while beat < dur:
        for off, amp in ((0.0, 1.0), (0.075, 0.72), (0.145, 0.55), (0.215, 0.82)):
            i0 = int((beat + off) * SR)
            if i0 >= n:
                break
            m = min(int(0.07 * SR), n - i0)
            if m <= 0:
                continue
            tt = np.arange(m) / SR
            flick = rng.standard_normal(m) * np.exp(-tt / 0.012)
            thump = np.sin(2 * np.pi * 88 * tt) * np.exp(-tt / 0.028)
            out[i0:i0 + m] += (flick * 0.45 + thump * 0.95) * amp
        beat += period
    return out * gain * 0.55


def fire(dur=1.8, gain=1.0):
    n = int(dur * SR)
    crackle = np.zeros(n)
    for _ in range(int(dur * 36)):
        i = int(rng.integers(0, n)); m = min(int(0.006 * SR), n - i)
        if m > 0:
            crackle[i:i + m] += rng.standard_normal(m) * np.exp(-np.arange(m) / (0.0015 * SR))
    rumble = np.convolve(rng.standard_normal(n), np.ones(220) / 220, mode="same") * 0.9
    return (crackle * 0.5 + rumble) * gain


def wind(dur=78.0, gain=1.0):
    n = int(dur * SR); t = np.arange(n) / SR
    w = np.convolve(rng.standard_normal(n), np.ones(420) / 420, mode="same")
    lfo = 0.55 + 0.30 * np.sin(2 * np.pi * t / 17.0 + 0.7) + 0.16 * np.sin(2 * np.pi * t / 6.3)
    return w * np.clip(lfo, 0.12, 1.25) * gain


def crowd(dur=6.0, gain=1.0):
    n = int(dur * SR); t = np.arange(n) / SR
    s = np.convolve(rng.standard_normal(n), np.ones(130) / 130, mode="same")
    return s * np.sin(np.pi * t / dur) ** 1.4 * gain



def drip(dur=0.9, gain=1.0, f0=1250.0):
    n = int(dur * SR); t = np.arange(n) / SR
    f = f0 * np.exp(-t / 0.035) + 380
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.09)
    s += 0.35 * np.sin(2 * np.pi * np.cumsum(f * 0.49) / SR) * np.exp(-t / 0.16)
    s *= np.clip(t / 0.001, 0, 1)
    return s * gain


def crack(dur=1.2, gain=1.0):
    n = int(dur * SR); t = np.arange(n) / SR
    body = np.zeros(n)
    for k in range(6):
        i0 = int((k * 0.013 + hashish(k)) * SR) % max(n - 400, 1)
        m = min(int(0.02 * SR), n - i0)
        body[i0:i0 + m] += rng.standard_normal(m) * np.exp(-np.arange(m) / (0.002 * SR))
    ring = np.sin(2 * np.pi * 720 * t) * np.exp(-t / 0.10) * 0.25
    ring += np.sin(2 * np.pi * 1180 * t) * np.exp(-t / 0.06) * 0.15
    return (body * 0.6 + ring) * gain


def hashish(k):
    return (np.sin(k * 12.9898) * 43758.5453) % 1


def chisel(dur=0.5, gain=1.0, f0=2100.0):
    n = int(dur * SR); t = np.arange(n) / SR
    click = rng.standard_normal(n) * np.exp(-t / 0.004)
    tone = np.sin(2 * np.pi * f0 * t) * np.exp(-t / 0.05) * 0.5
    tone += np.sin(2 * np.pi * f0 * 1.71 * t) * np.exp(-t / 0.03) * 0.28
    s = click * 0.5 + tone
    return s * np.clip(t / 0.0008, 0, 1) * gain

GENERATORS = {
    "impact": impact, "whoosh": whoosh, "ping": ping, "chime": chime,
    "downer": downer, "riser": riser, "breath": breath, "tick": tick,
    "drum": drum, "gong": gong, "cloth": cloth, "gallop": gallop,
    "fire": fire, "wind": wind, "crowd": crowd,
    "drip": drip, "crack": crack, "chisel": chisel,
}
for ev in event_table["events"]:
    sig = GENERATORS[ev["name"]](**ev.get("args", {}))
    add(sig, ev["t"], ev.get("gain", 1.0), ev.get("pan", 0.0))

sfx = np.stack([L, R], axis=1)
pf = np.max(np.abs(sfx))
sfx = sfx / max(pf, 1e-9) * 0.55
tf = np.arange(N) / SR
sfx *= np.clip(tf / 0.02, 0, 1)[:, None]
sf.write(os.path.join(ROOT, "sfx.wav"), sfx, SR, subtype="PCM_24")
print("sfx peak", float(np.max(np.abs(sfx))))

# ---------------- 混音 ----------------
bgm, sr1 = sf.read(os.path.join(ROOT, "bgm.wav"))
sfx2, sr2 = sf.read(os.path.join(ROOT, "sfx.wav"))
assert sr1 == sr2 == SR and len(bgm) == len(sfx2), (sr1, sr2, len(bgm), len(sfx2))

# ---- 混音：干净的 BGM 床保持原样，音效叠在上面 ----
# 音效声部只压自己的峰值（2ms/80ms，3:1），床一点不动，分段的强弱设计全部保留
sfx2 = np.tanh(sfx2 * 3.2) * 0.58


def compress_stem(x, thr_db=-20.0, ratio=3.0, att_ms=2.0, rel_ms=80.0):
    a = np.exp(-1.0 / (att_ms / 1000 * SR))
    r = np.exp(-1.0 / (rel_ms / 1000 * SR))
    mono = np.max(np.abs(x), axis=1)
    env = np.empty_like(mono)
    e = 0.0
    for i in range(len(mono)):
        p = mono[i]
        e = (a * e + (1 - a) * p) if p > e else (r * e + (1 - r) * p)
        env[i] = e
    db = 20 * np.log10(np.maximum(env, 1e-9))
    over = np.maximum(db - thr_db, 0.0)
    g = 10 ** (-(over * (1 - 1 / ratio)) / 20)
    s = int(0.005 * SR)
    g = np.convolve(g, np.ones(s) / s, mode="same")
    return x * g[:, None]


sfx2 = compress_stem(sfx2)
mix = bgm + sfx2 * 3.4


def true_peak_dbtp(path):
    p = subprocess.run(["ffmpeg", "-nostats", "-hide_banner", "-i", path, "-af",
                        "ebur128=peak=true", "-f", "null", "-"],
                       capture_output=True, text=True)
    t = p.stderr
    t = t[t.rfind("Summary:"):]
    in_tp = False
    for line in t.splitlines():
        ls = line.strip()
        if ls.startswith("True peak:"):
            in_tp = True
            continue
        if in_tp and ls.startswith("Peak:"):
            return float(ls.split()[1])
    raise RuntimeError("no true peak in ffmpeg output")


# 只做静态增益：先把真峰压到 -1.2 dBTP，再整体平移，不压缩、不改动态
out = os.path.join(ROOT, "mix.wav")
ceiling = -1.2
mix /= max(np.max(np.abs(mix)), 1e-9)
sf.write(out, mix, SR, subtype="PCM_24")
mix *= 10 ** ((ceiling - true_peak_dbtp(out)) / 20)
# AAC 编码会让真峰回弹，留出编码余量：只在上沿做软拐
mix = 1.05 * np.tanh(mix / 1.05)
sf.write(out, mix, SR, subtype="PCM_24")

print("mix peak", round(20 * np.log10(np.max(np.abs(mix))), 2), "dBFS  tp",
      round(true_peak_dbtp(out), 2), "dBTP  rms",
      round(20 * np.log10(float(np.sqrt((mix ** 2).mean()))), 2), "dB")
print("len", len(mix) / SR, "s")
