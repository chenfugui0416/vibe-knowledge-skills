#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""片子体检：逐句画面表合不合规 + 画面是不是真的在动。体检不过，不许渲全片。

  python3 check.py            全部检查（退出码 0 通过 / 2 不通过）
  python3 check.py --events   把 film.js 里的音效事件导出到 audio/events.json
  python3 check.py --table    把逐句画面表导出成 逐句画面表.md（给人看、给人确认）

为什么要有它：这类片子最常见的毛病是「一张图停十几秒，只有字幕在换」。
人眼看总览图看不出这个毛病，所以用程序量：关掉字幕和环境动效（?lint），
每 0.2 秒截一帧比较，画面没变就是没动。
"""
import argparse
import json
import re
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent
HOWS = ["亲自试", "照着画", "当场做", "并排比", "一张图", "只上字", "不画"]
BANNED = re.compile(r"圆环|同心|光点|粒子|方格|色块|文本框|连线|抽象|装饰|光晕|几何|图形|线条")
ARGS = ["--disable-lcd-text", "--force-color-profile=srgb", "--disable-gpu",
        "--force-device-scale-factor=1", "--allow-file-access-from-files"]

STEP = 0.2          # 采样间隔（秒）
STATIC = 0.0025     # 两帧平均差低于它 = 画面没动（0..255 的均值）
MAX_FREEZE = 2.4    # 连续不动超过这么久就不通过
MIN_LINE_ACT = 0.03 # 一句字幕期间画面变化总量的下限

MOTION_JS = """(step) => {
  const c = document.getElementById('c');
  const o = document.createElement('canvas'); o.width = 216; o.height = 384;
  const x = o.getContext('2d', { willReadFrequently: true });
  let prev = null; const out = [];
  for (let i = 0; i * step < window.DURATION; i++) {
    window.draw(i * step);
    x.drawImage(c, 0, 0, 216, 384);
    const d = x.getImageData(0, 0, 216, 384).data;
    if (prev) { let s = 0; for (let k = 0; k < d.length; k += 4) s += Math.abs(d[k]-prev[k]) + Math.abs(d[k+1]-prev[k+1]) + Math.abs(d[k+2]-prev[k+2]); out.push(s / (216*384*3)); }
    prev = d;
  }
  return out;
}"""

FILM_JS = """() => ({
  title: FILM.title, series: FILM.series, duration: FILM.duration, bpm: FILM.bpm, bars: FILM.bars,
  seed: FILM.seed || 7731, prop: FILM.prop || '', sfx: FILM.sfx || [],
  lines: FILM.lines.map(l => ({t0: l.t0, t1: l.t1, text: l.text, scene: l.scene, thing: l.thing || '', act: l.act || '',
    how: l.how || '', delta: l.delta || '', prop: !!l.prop, echo: !!l.echo, merge: !!l.merge})),
  scenes: FILM.scenes.map(s => ({id: s.id, chapter: s.chapter || '', t0: s.t0, t1: s.t1}))
})"""


def load(lint=False, motion=False):
    with sync_playwright() as p:
        b = p.chromium.launch(args=ARGS)
        pg = b.new_page(viewport={"width": 1080, "height": 1920}, device_scale_factor=1)
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.goto("file://" + str(ROOT / "index.html") + ("?lint" if lint else ""))
        pg.wait_for_function("window.__ready === true", timeout=180000)
        film = pg.evaluate(FILM_JS)
        diffs = pg.evaluate(MOTION_JS, STEP) if motion else []
        b.close()
    if errs:
        print("页面报错：", errs[:3])
        sys.exit(2)
    return film, diffs


def cmd_events():
    film, _ = load()
    out = ROOT / "audio" / "events.json"
    out.parent.mkdir(exist_ok=True)
    out.write_text(json.dumps({"duration": round(film["duration"], 3), "seed": film["seed"], "events": film["sfx"]},
                              ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"events: {out}（{len(film['sfx'])} 个事件）")


def cmd_table():
    film, _ = load()
    rows = ["# 逐句画面表 ·《%s》" % film["title"], "",
            "片长 %.1f 秒，%d 句字幕，平均 %.1f 秒一句。贯穿道具：%s" % (
                film["duration"], len(film["lines"]),
                sum(l["t1"] - l["t0"] for l in film["lines"]) / len(film["lines"]), film["prop"]), "",
            "| # | 时间 | 场景 | 字幕 | 屏上是什么东西 | 它在做什么 | 画法 | 比上一句只改 |",
            "| --- | --- | --- | --- | --- | --- | --- | --- |"]
    for i, l in enumerate(film["lines"]):
        flags = "".join([" ·道具" if l["prop"] else "", " ·回场" if l["echo"] else "", " ·合体" if l["merge"] else ""])
        rows.append("| %d | %.1f–%.1f | %s | %s | %s | %s | %s%s | %s |" % (
            i + 1, l["t0"], l["t1"], l["scene"], l["text"], l["thing"], l["act"], l["how"], flags, l["delta"]))
    out = ROOT / "逐句画面表.md"
    out.write_text("\n".join(rows) + "\n", encoding="utf-8")
    print("table:", out)


def cmd_check():
    film, diffs = load(lint=True, motion=True)
    L, S, dur = film["lines"], film["scenes"], film["duration"]
    fails, warns = [], []
    n = len(L)

    # ---------- 一、逐句画面表 ----------
    durs = [l["t1"] - l["t0"] for l in L]
    avg = sum(durs) / n
    if not 2.0 <= avg <= 3.6:
        fails.append(f"字幕平均 {avg:.1f} 秒一句，要在 2.0–3.6 秒之间（现在 {n} 句 / {dur:.0f} 秒）")
    if L[0]["t0"] > 0.1:
        fails.append(f"第 1 句从 {L[0]['t0']:.2f} 秒才开始，首帧就要有字幕和画面")
    cover = sum(durs) / dur
    if cover < 0.9:
        fails.append(f"字幕只覆盖了 {cover:.0%} 的片长，要 ≥ 90%")
    for i, l in enumerate(L):
        tag = f"第 {i + 1} 句「{l['text']}」"
        d = durs[i]
        if not 1.0 <= d <= 4.6:
            fails.append(f"{tag} 时长 {d:.1f} 秒，要在 1.0–4.6 秒之间")
        chars = len(re.sub(r"\s", "", l["text"]))
        if chars > 22:
            fails.append(f"{tag} 有 {chars} 个字，一句最多 22 个字，拆成两句")
        if i and l["t0"] - L[i - 1]["t1"] > 0.8:
            fails.append(f"{tag} 前面空了 {l['t0'] - L[i - 1]['t1']:.1f} 秒没有字幕")
        for key, name in (("thing", "屏上是什么东西"), ("act", "它在做什么"), ("delta", "比上一句只改哪一处")):
            if not l[key].strip():
                fails.append(f"{tag} 没填「{name}」")
        if l["how"] not in HOWS:
            fails.append(f"{tag} 的画法「{l['how']}」不在六种画法里：{' / '.join(HOWS)}")
        elif l["how"] not in ("只上字", "不画") and BANNED.search(l["thing"]):
            fails.append(f"{tag} 的东西写的是「{l['thing']}」——这是抽象图形，不是外行认得的东西，换一个具体的")
    hows = [l["how"] for l in L]
    plain = sum(1 for h in hows if h in ("只上字", "不画")) / n
    if plain > 0.35:
        fails.append(f"只上字/不画 的句子占 {plain:.0%}，最多 35%")
    if len(set(hows)) < 3:
        fails.append("全片只用了不到 3 种画法，至少用 3 种")
    if not any(h in ("亲自试", "当场做") for h in hows):
        fails.append("没有一句是「亲自试」或「当场做」，至少要有一处让观众自己试、或把过程当场走一遍")
    props = [l for l in L if l["prop"]]
    if not film["prop"] or len(props) < 3 or len({l["scene"] for l in props}) < 2:
        fails.append("贯穿道具不够：FILM.prop 要写清是什么，并且至少在 2 个场景、3 句字幕里出现（prop: true）")
    last = S[-1]["id"]
    if not any(l["echo"] for l in L if l["scene"] == last):
        fails.append("最后一个场景没有回到开头的画面（给那一句标 echo: true，并真的把开头的东西画回来）")
    if not any(l["merge"] for l in L):
        warns.append("没有一句标 merge（把全片的形象和观众自己的生活放进同一个画面），结尾容易落不到观众身上")
    for s in S:
        k = sum(1 for l in L if l["scene"] == s["id"])
        d = s["t1"] - s["t0"]
        if k < 2:
            fails.append(f"场景 {s['id']} 只有 {k} 句字幕；一个场景要撑 2–7 句，每句只改一处")
        if k > 7:
            fails.append(f"场景 {s['id']} 撑了 {k} 句，超过 7 句就该换场")
        if d > 18:
            fails.append(f"场景 {s['id']} 长 {d:.1f} 秒，超过 18 秒")
    bar = 240.0 / film["bpm"]
    if abs(dur - film["bars"] * bar) > 0.05:
        fails.append(f"片长 {dur:.2f} 秒不等于 {film['bars']} 小节（{film['bars'] * bar:.2f} 秒，{film['bpm']} BPM）")
    off = [i + 1 for i, l in enumerate(L) if abs(l["t0"] / (bar / 4) - round(l["t0"] / (bar / 4))) * (bar / 4) > 0.04]
    if off:
        warns.append(f"第 {off} 句的起点不在拍子上（一拍 {bar / 4:.3f} 秒）")
    if len(film["sfx"]) < dur / 2.5:
        warns.append(f"音效事件只有 {len(film['sfx'])} 个，偏少（建议每 2 秒左右一个，落在画面动作上）")

    # ---------- 二、画面有没有在动 ----------
    times = [(i + 1) * STEP for i in range(len(diffs))]
    still = [d < STATIC for d in diffs]
    runs, start = [], None
    for i, s in enumerate(still + [False]):
        if s and start is None:
            start = i
        if not s and start is not None:
            runs.append((times[start] - STEP, times[i - 1]))
            start = None
    for a, b in runs:
        if b - a > MAX_FREEZE:
            who = [i + 1 for i, l in enumerate(L) if l["t0"] < b and l["t1"] > a]
            fails.append(f"{a:.1f}–{b:.1f} 秒画面连续 {b - a:.1f} 秒没动（第 {who} 句），最多允许 {MAX_FREEZE} 秒")
    frac = sum(still) / max(len(still), 1)
    if frac > 0.4:
        fails.append(f"全片有 {frac:.0%} 的时间画面是静止的，最多 40%")
    acts = []
    for i, l in enumerate(L):
        act = sum(d for d, t in zip(diffs, times) if l["t0"] < t <= l["t1"])
        acts.append(act)
        if act < MIN_LINE_ACT and l["how"] != "不画":
            fails.append(f"第 {i + 1} 句「{l['text']}」期间画面几乎没变（变化量 {act:.3f}）——这一句的动词要在屏上发生")

    # ---------- 报告 ----------
    print(f"《{film['title']}》 {dur:.1f} 秒 · {n} 句字幕 · 平均 {avg:.1f} 秒一句 · {len(S)} 个场景 · 静止占比 {frac:.0%}")
    print(" #   时间         画法    变化量  字幕")
    for i, l in enumerate(L):
        print(f"{i + 1:>2}  {l['t0']:5.1f}–{l['t1']:<5.1f}  {l['how']:<4}  {acts[i]:6.2f}  {l['text']}")
    for w in warns:
        print("提醒：", w)
    if fails:
        print(f"\n不通过（{len(fails)} 项）：")
        for f in fails:
            print("  ✗", f)
        sys.exit(2)
    print("\n体检通过。")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--events", action="store_true")
    ap.add_argument("--table", action="store_true")
    a = ap.parse_args()
    if a.events:
        cmd_events()
    elif a.table:
        cmd_table()
    else:
        cmd_check()


if __name__ == "__main__":
    main()
