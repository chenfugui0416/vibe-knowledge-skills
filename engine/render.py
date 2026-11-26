#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""竖屏知识短片渲染引擎：逐帧 seek → 截图 → ffmpeg。画面必须是 t 的纯函数。

工程契约（index.html）：
  window.draw(t)      纯函数，把第 t 秒画到 <canvas id="c"> 上；不得依赖 rAF/Date/跨帧状态
  window.__ready      字体与静态资源就绪后置 true
  window.DURATION     片长（秒），缺省用 --dur
  window.FPS          帧率，缺省 30
  ?play               可选：预览播放循环

用法：
  python render.py                            全片 → renders/raw.mp4（无声），帧存 frames/
  python render.py --jobs 4                   分 4 段并行渲再无损拼（长片用）
  python render.py --stills 2.5 8.5 21        只截几帧 → review/s_0002.50.jpg
  python render.py --sheet 15                 全片均匀取 15 帧拼一张 → review/sheet.jpg
  python render.py --sheet 3.5 9 21.5         指定时刻拼一张
  python render.py --motion 8.2 10.6          该时段均匀取 12 帧 → review/motion_8.20-10.60.jpg
  python render.py --clip 0 6 hook            只渲一段并带上音轨 → renders/hook.mp4
  python render.py --det                      确定性自检：同一批时刻乱序重截，逐字节比
  python render.py --things                   认物测试：无字剪影表 → review/things.jpg
  python render.py --deliver                  交付编码 → renders/成片.mp4（打印规格与响度）
  python render.py --serve                    本地预览，打印 http://127.0.0.1:PORT/?play
"""
import argparse
import base64
import functools
import http.server
import io
import json
import os
import random
import shutil
import subprocess
import sys
import tempfile
import threading
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent
W, H = (int(v) for v in os.environ.get("VKF_SIZE", "1080x1920").split("x"))
LAUNCH_ARGS = ["--disable-lcd-text", "--run-all-compositor-stages-before-draw",
               "--force-color-profile=srgb", "--disable-gpu", "--force-device-scale-factor=1",
               "--allow-file-access-from-files"]


def open_page(p, url):
    b = p.chromium.launch(args=LAUNCH_ARGS)
    pg = b.new_page(viewport={"width": W, "height": H}, device_scale_factor=1)
    pg.on("pageerror", lambda e: print("[pageerror]", e))
    pg.goto(url)
    pg.wait_for_function("window.__ready === true", timeout=180000)
    return b, pg


CLEAN = False
QUERY = ""


def page_url():
    return "file://" + str(ROOT / "index.html") + (QUERY or ("?clean" if CLEAN else ""))


def shoot(pg, t):
    data = pg.evaluate(
        """(t) => { window.draw(t); return document.getElementById('c').toDataURL('image/jpeg', 0.95); }""", t)
    return base64.b64decode(data.split(",", 1)[1])


def meta(pg, args):
    dur = pg.evaluate("window.DURATION || 0") or args.dur
    fps = pg.evaluate("window.FPS || 0") or args.fps
    return float(dur), int(fps)


def font(size):
    for p in ["/System/Library/Fonts/Supplemental/Arial.ttf",
              "/System/Library/Fonts/Helvetica.ttc"]:
        if os.path.exists(p):
            try:
                return ImageFont.truetype(p, size)
            except Exception:
                pass
    return ImageFont.load_default()


def sheet(jpegs, times, out, cols, tile=None):
    tile = tile or (int(400), int(round(400 * H / W)))
    tw, th = tile
    rows = (len(jpegs) + cols - 1) // cols
    pad = 26
    s = Image.new("RGB", (cols * tw, rows * (th + pad)), (12, 11, 9))
    d = ImageDraw.Draw(s)
    f = font(18)
    for i, (raw, t) in enumerate(zip(jpegs, times)):
        im = Image.open(io.BytesIO(raw)).resize((tw, th), Image.LANCZOS)
        x, y = (i % cols) * tw, (i // cols) * (th + pad)
        s.paste(im, (x, y + pad))
        d.text((x + 10, y + 4), f"{t:05.2f}s", fill=(214, 190, 140), font=f)
    Path(out).parent.mkdir(parents=True, exist_ok=True)
    s.save(out, quality=92)
    print("sheet:", out, s.size, f"{len(jpegs)} 帧")


def capture(times):
    with sync_playwright() as p:
        b, pg = open_page(p, page_url())
        out = [(t, shoot(pg, t)) for t in times]
        b.close()
    return out


def cmd_stills(args):
    times = [float(x) for x in args.stills]
    res = capture(times)
    outdir = ROOT / "review"
    outdir.mkdir(exist_ok=True)
    for t, raw in res:
        p = outdir / f"s_{t:06.2f}.jpg"
        p.write_bytes(raw)
        print("still:", p)


def cmd_sheet(args):
    vals = [float(x) for x in args.sheet]
    with sync_playwright() as p:
        b, pg = open_page(p, page_url())
        dur, _ = meta(pg, args)
        if len(vals) == 1:
            n = int(vals[0])
            times = [dur * (i + 0.37) / n for i in range(n)]
        else:
            times = vals
        res = [(t, shoot(pg, t)) for t in times]
        b.close()
    cols = args.cols or (5 if len(times) > 9 else 3)
    sheet([r[1] for r in res], times, ROOT / "review" / "sheet.jpg", cols)


def cmd_motion(args):
    a, b = float(args.motion[0]), float(args.motion[1])
    n = int(args.motion[2]) if len(args.motion) > 2 else 12
    times = [a + (b - a) * i / (n - 1) for i in range(n)]
    res = capture(times)
    out = ROOT / "review" / f"motion_{a:.2f}-{b:.2f}.jpg"
    sheet([r[1] for r in res], times, out, args.cols or 4)


def cmd_det(args):
    times = [float(x) for x in args.det] if args.det else []
    with sync_playwright() as p:
        b, pg = open_page(p, page_url())
        dur, _ = meta(pg, args)
        if not times:
            times = [dur * (i + 0.37) / 8 for i in range(8)]
        first = {t: shoot(pg, t) for t in times}
        order = list(times)
        random.Random(20261028).shuffle(order)
        diffs = []
        for t in order:
            if shoot(pg, t) != first[t]:
                diffs.append(t)
        b.close()
    if diffs:
        print("det FAIL：以下时刻乱序重截不一致 ->", diffs)
        sys.exit(2)
    print(f"det OK：{len(times)} 个时刻乱序重截，逐字节一致（含跨场景往返 seek）")


def ffmpeg(*a):
    subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", *a], check=True)


def render_range(a, b, fps, out, with_audio=True, quiet=False):
    n = int(round((b - a) * fps))
    tmp = Path(tempfile.mkdtemp(prefix="vkf-frames-"))
    try:
        with sync_playwright() as p:
            br, pg = open_page(p, page_url())
            for i in range(n):
                t = a + i / fps
                (tmp / f"f{i:05d}.jpg").write_bytes(shoot(pg, t))
                if not quiet and i % 150 == 0:
                    print(f"  帧 {i}/{n}  t={t:.2f}", flush=True)
            br.close()
        cmd = ["-framerate", str(fps), "-i", str(tmp / "f%05d.jpg")]
        audio = ROOT / "audio" / "mix.wav"
        if with_audio and audio.exists():
            cmd += ["-ss", f"{a:.3f}", "-t", f"{b - a:.3f}", "-i", str(audio)]
        cmd += ["-c:v", "libx264", "-preset", "slow", "-crf", "18", "-pix_fmt", "yuv420p",
                "-profile:v", "high", "-level", "4.1", "-r", str(fps)]
        if with_audio and audio.exists():
            cmd += ["-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2", "-shortest"]
        cmd += ["-movflags", "+faststart", str(out)]
        ffmpeg(*cmd)
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
    print("clip:", out)


def cmd_clip(args):
    a, b = float(args.clip[0]), float(args.clip[1])
    name = args.clip[2] if len(args.clip) > 2 else f"clip_{a:g}-{b:g}"
    out = ROOT / "renders" / (name + ".mp4")
    out.parent.mkdir(exist_ok=True)
    render_range(a, b, args.fps, out)


def cmd_all(args):
    with sync_playwright() as p:
        b, pg = open_page(p, page_url())
        dur, fps = meta(pg, args)
        b.close()
    out = ROOT / "renders" / "raw.mp4"
    out.parent.mkdir(exist_ok=True)
    jobs = max(int(args.jobs), 1)
    if jobs == 1:
        render_range(0.0, dur, fps, out, with_audio=False)
    else:
        segs = []
        for i in range(jobs):
            a, bnd = dur * i / jobs, dur * (i + 1) / jobs
            a = round(a * fps) / fps
            bnd = round(bnd * fps) / fps
            seg = ROOT / "renders" / f".seg_{i}.mp4"
            segs.append((seg, a, bnd))
        procs = []
        for seg, a, bnd in segs:
            procs.append(subprocess.Popen(
                [sys.executable, str(Path(__file__).resolve()), "--clip", f"{a:.6f}", f"{bnd:.6f}",
                 str(seg.stem), "--no-audio", "--fps", str(fps)]))
        codes = [pr.wait() for pr in procs]
        if any(codes):
            sys.exit("分段渲染失败: " + str(codes))
        lst = ROOT / "renders" / ".concat.txt"
        lst.write_text("".join(f"file '{s.name}'\n" for s, _, _ in segs))
        ffmpeg("-f", "concat", "-safe", "0", "-i", str(lst), "-c", "copy", str(out))
        for s, _, _ in segs:
            s.unlink()
        lst.unlink()
    audio = ROOT / "audio" / "mix.wav"
    if audio.exists():
        final = ROOT / "renders" / "final.mp4"
        ffmpeg("-i", str(out), "-i", str(audio), "-map", "0:v:0", "-map", "1:a:0",
               "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
               "-shortest", "-movflags", "+faststart", str(final))
        print("final:", final)
    else:
        print("raw:", out, "（audio/mix.wav 不存在，未混音）")


def cmd_things(args):
    """认物测试：把 lib/things.js 里的东西不带名字画一遍 → review/things.jpg"""
    global QUERY
    QUERY = "?things"
    raw = capture([0.0])[0][1]
    out = ROOT / "review" / "things.jpg"
    out.parent.mkdir(exist_ok=True)
    out.write_bytes(raw)
    print("things:", out, "—— 遮住编号，叫不出名字的东西要重画")


def cmd_deliver(args):
    """交付编码：轻降噪 + crf 21 + faststart → renders/成片.mp4，并打印规格与响度"""
    src = ROOT / "renders" / "final.mp4"
    if not src.exists():
        sys.exit("没有 renders/final.mp4，先渲全片")
    out = ROOT / "renders" / "成片.mp4"
    ffmpeg("-i", str(src), "-vf", "hqdn3d=1.4:1.4:6:6", "-c:v", "libx264", "-preset", "slow", "-crf", "21",
           "-pix_fmt", "yuv420p", "-profile:v", "high", "-level", "4.1", "-c:a", "copy",
           "-movflags", "+faststart", str(out))
    probe = subprocess.run(["ffprobe", "-v", "error", "-show_entries",
                            "stream=codec_name,width,height,r_frame_rate,sample_rate,channels:format=duration,size",
                            "-of", "default=nw=1", str(out)], capture_output=True, text=True).stdout
    print(probe.strip())
    loud = subprocess.run(["ffmpeg", "-nostats", "-hide_banner", "-i", str(out), "-af", "ebur128=peak=true",
                           "-f", "null", "-"], capture_output=True, text=True).stderr
    tail = loud[loud.rfind("Summary:"):]
    print("\n".join(l.strip() for l in tail.splitlines() if l.strip().startswith(("I:", "Peak:", "LRA:"))))
    print("deliver:", out)


def cmd_serve(args):
    class Handler(http.server.SimpleHTTPRequestHandler):
        def __init__(self, *a, **kw):
            super().__init__(*a, directory=str(ROOT), **kw)

        def end_headers(self):
            self.send_header("Cache-Control", "no-store")
            super().end_headers()

        def log_message(self, *a):
            pass

    srv = http.server.ThreadingHTTPServer(("127.0.0.1", args.port), Handler)
    url = f"http://127.0.0.1:{srv.server_address[1]}/index.html?play"
    print("预览:", url, "（改完 index.html 刷新即可；Ctrl+C 停止）", flush=True)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    try:
        threading.Event().wait()
    except KeyboardInterrupt:
        srv.shutdown()


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--stills", nargs="*")
    ap.add_argument("--sheet", nargs="*")
    ap.add_argument("--motion", nargs="*")
    ap.add_argument("--clip", nargs="*")
    ap.add_argument("--det", nargs="*")
    ap.add_argument("--serve", action="store_true")
    ap.add_argument("--things", action="store_true", help="认物测试：无字剪影表")
    ap.add_argument("--deliver", action="store_true", help="交付编码 → renders/成片.mp4")
    ap.add_argument("--port", type=int, default=0)
    ap.add_argument("--jobs", type=int, default=1)
    ap.add_argument("--cols", type=int, default=0)
    ap.add_argument("--fps", type=int, default=30)
    ap.add_argument("--dur", type=float, default=60.0)
    ap.add_argument("--no-audio", action="store_true")
    ap.add_argument("--times", default="", help=argparse.SUPPRESS)
    ap.add_argument("--clean", action="store_true", help="无字版：只出画面（封面用）")
    ap.add_argument("--all", action="store_true", help=argparse.SUPPRESS)
    args = ap.parse_args()

    global CLEAN
    CLEAN = bool(args.clean)
    if args.times:
        args.stills = [x for x in args.times.split(",") if x.strip()]
    if args.things:
        cmd_things(args)
    elif args.deliver:
        cmd_deliver(args)
    elif args.stills is not None:
        cmd_stills(args)
    elif args.sheet is not None:
        cmd_sheet(args)
    elif args.motion is not None:
        cmd_motion(args)
    elif args.det is not None:
        cmd_det(args)
    elif args.clip is not None:
        if args.no_audio:
            a, b = float(args.clip[0]), float(args.clip[1])
            name = args.clip[2] if len(args.clip) > 2 else "clip"
            render_range(a, b, args.fps, ROOT / "renders" / (name + ".mp4"), with_audio=False, quiet=True)
        else:
            cmd_clip(args)
    elif args.serve:
        cmd_serve(args)
    else:
        cmd_all(args)


if __name__ == "__main__":
    main()
