#!/usr/bin/env python3
"""新建一个知识短片工程：拷贝引擎、生成 index.html 骨架与空事件表。

  python3 new_film.py <工程目录> [--title 片名]                     # 默认：v3 讲解线稿
  python3 new_film.py <工程目录> --mode 2d|3d [--duration 60]       # 旧模式
"""
import argparse
import json
import shutil
from pathlib import Path

ENGINE = Path(__file__).resolve().parents[1] / "engine"

STUB = """<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="utf-8"><title>__TITLE__</title>
<style>html,body{margin:0;background:#0B0A08}canvas{display:block}</style></head>
<body><canvas id="c" width="1080" height="1920"></canvas>
<script>
// 画面必须是 t 的纯函数：不得使用 rAF / Date / 跨帧状态 / 未播种随机。
const c = document.getElementById('c'), ctx = c.getContext('2d');
const W = c.width, H = c.height, DUR = __DURATION__;
const TITLE = '__TITLE__';
function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0;
  let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const SERIF = '"Songti SC","Noto Serif CJK SC",serif';
function draw(t) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#0B0A08'); g.addColorStop(1, '#000000');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#F2D08A'; ctx.font = '600 64px ' + SERIF; ctx.textAlign = 'center';
  ctx.fillText(TITLE, W / 2, 200);
  ctx.fillStyle = '#F5EFE3'; ctx.font = '400 52px ' + SERIF;
  ctx.fillText(t.toFixed(2) + 's', W / 2, H / 2);
}
window.draw = draw;
window.DURATION = DUR;
window.FPS = 30;
function boot() { draw(0); window.__ready = true; }
if (document.fonts && document.fonts.ready) document.fonts.ready.then(boot); else boot();
</script></body></html>
"""


def stub3d(title, duration):
    """B 模式骨架：three.js 渲到离屏画布，再叠 2D 文字层。
    完整成片参考 references/example-3d.html（《金鼓旌旗》78 秒战阵片）。"""
    return """<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><title>__TITLE__</title>
<style>html,body{margin:0;background:#070605;overflow:hidden}#c{display:block;width:1920px;height:1080px}</style>
</head><body><canvas id="c" width="1920" height="1080"></canvas>
<script type="module">
import * as THREE from './vendor/three.module.min.js';
// 画面必须是 t 的纯函数：不得使用 rAF / Date / 跨帧状态 / 未播种随机。
const W = 1920, H = 1080, DUR = __DURATION__;
const gl_c = document.createElement('canvas'); gl_c.width = W; gl_c.height = H;
const renderer = new THREE.WebGLRenderer({canvas: gl_c, antialias: true, preserveDrawingBuffer: true});
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.toneMapping = THREE.ACESFilmicToneMapping;
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x2b2a24, 0.004);
const camera = new THREE.PerspectiveCamera(33, W / H, 0.8, 600);
scene.add(new THREE.HemisphereLight(0x9fc0e0, 0x3a2c1e, 0.6));
const sun = new THREE.DirectionalLight(0xfff2de, 3.0);
sun.position.set(-80, 55, 60); sun.castShadow = true; scene.add(sun);
// 一块被剖开的沙盘
const slab = new THREE.Mesh(new THREE.BoxGeometry(160, 8, 120),
  new THREE.MeshStandardMaterial({color: 0x4a4132, roughness: 1, flatShading: true}));
slab.receiveShadow = true; scene.add(slab);
const inst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.6, 1.5, 0.6),
  new THREE.MeshStandardMaterial({color: 0x9a7440, roughness: 0.9, flatShading: true}), 400);
inst.castShadow = true; inst.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(inst);
const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(1,1,1);
const ctx = document.getElementById('c').getContext('2d');
window.draw = (t) => {
  for (let i = 0; i < 400; i++) {
    const x = (i % 20 - 10) * 1.5, z = (Math.floor(i / 20) - 10) * 2.0;
    m.compose(new THREE.Vector3(x, 4.75, z), q, s); inst.setMatrixAt(i, m);
  }
  inst.instanceMatrix.needsUpdate = true;
  const a = t / DUR * Math.PI * 0.6;           // 镜头运动同样写成 t 的函数
  camera.position.set(Math.cos(a) * 70, 34, Math.sin(a) * 70);
  camera.lookAt(0, 4, 0);
  renderer.render(scene, camera);
  ctx.drawImage(gl_c, 0, 0);
  ctx.fillStyle = '#efe7d6'; ctx.font = '400 72px "Songti SC",serif';
  ctx.fillText('__TITLE__', 96, H - 120);
};
window.DURATION = DUR; window.FPS = 30;
document.fonts.load('72px "Songti SC"').then(() => { window.__ready = true; });
</script></body></html>
""".replace("__TITLE__", title).replace("__DURATION__", repr(float(duration)))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("project")
    ap.add_argument("--title", default="未命名知识短片")
    ap.add_argument("--duration", type=float, default=60.0)
    ap.add_argument("--mode", choices=["v3", "2d", "3d"], default="v3")
    ap.add_argument("--skin", choices=["v3", "aurora"], default="v3", help="皮肤：v3 讲解线稿（默认）/ aurora 极光质感")
    args = ap.parse_args()
    root = Path(args.project).expanduser().resolve()
    if root.exists() and any(root.iterdir()):
        raise SystemExit("工程目录已存在且非空，拒绝覆盖：" + str(root))
    (root / "audio").mkdir(parents=True, exist_ok=True)
    (root / "review").mkdir(exist_ok=True)
    (root / "renders").mkdir(exist_ok=True)
    for name in ["render.py", "make_sfx_mix.py", "build_bed.py"]:
        dst = root / ("audio" if name != "render.py" else "") / name
        shutil.copy2(ENGINE / name, dst)
    if args.mode == "v3":
        V3 = ENGINE / "v3"
        (root / "lib").mkdir(exist_ok=True)
        (root / "制作记录").mkdir(exist_ok=True)
        skin = ENGINE / "skins" / "aurora"
        src_index = (skin / "index.html") if (args.skin == "aurora" and (skin / "index.html").exists()) else (V3 / "index.html")
        src_kit = (skin / "lib" / "kit.js") if (args.skin == "aurora" and (skin / "lib" / "kit.js").exists()) else (V3 / "lib" / "kit.js")
        src_things = (skin / "lib" / "things.js") if (args.skin == "aurora" and (skin / "lib" / "things.js").exists()) else (V3 / "lib" / "things.js")
        shutil.copy2(src_index, root / "index.html")
        shutil.copy2(V3 / "check.py", root / "check.py")
        shutil.copy2(src_kit, root / "lib" / "kit.js")
        shutil.copy2(src_things, root / "lib" / "things.js")
        (root / "film.js").write_text(
            (V3 / "film.template.js").read_text(encoding="utf-8").replace("title: '片名'", "title: " + json.dumps(args.title, ensure_ascii=False)),
            encoding="utf-8")
        (root / "制作记录" / "01-事实核查.md").write_text(
            "# 事实核查 ·《%s》\n\n| 说法 | 数值/算式 | 来源 | 查询日期 |\n| --- | --- | --- | --- |\n" % args.title, encoding="utf-8")
        print("工程已建：", root, "（皮肤：%s）" % args.skin)
        print("下一步：读 references/explain-design.md → 填 film.js 的 LINES → python3 check.py")
        return
    if args.mode == "3d":
        (root / "vendor").mkdir(exist_ok=True)
        shutil.copy2(ENGINE / "vendor" / "three.module.min.js", root / "vendor" / "three.module.min.js")
        (root / "index.html").write_text(
            stub3d(args.title, args.duration), encoding="utf-8")
    else:
        (root / "index.html").write_text(
            STUB.replace("__TITLE__", args.title).replace("__DURATION__", repr(args.duration)),
            encoding="utf-8")
    (root / "audio" / "events.json").write_text(json.dumps({
        "version": 1, "duration": args.duration, "seed": 7731,
        "note": "events 的顺序就是合成顺序：随机数发生器按顺序推进，只能改数值，不要重排。",
        "events": [],
    }, ensure_ascii=False, indent=1), encoding="utf-8")
    (root / "storyboard.md").write_text(
        "# 分镜表\n\n| 时间 | 小节 | 画面 | 字幕 | 音效事件 |\n| --- | --- | --- | --- | --- |\n",
        encoding="utf-8")
    print("工程已建：", root)
    print("下一步：写 index.html 的 draw(t) 与 audio/events.json，然后 python3 render.py --det")


if __name__ == "__main__":
    main()
