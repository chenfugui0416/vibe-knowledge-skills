> 本文是旧模式的流水线说明。v3 讲解线稿的流程以 SKILL.md 为准；固定 BGM 原速 112.8 BPM，不要按 120 BPM 排。

# 制作流水线与验收

## 工程结构

```text
<工程>/
├── index.html
├── storyboard.md
├── render.py
├── audio/{build_bed.py,make_sfx_mix.py,events.json,bgm.wav,sfx.wav,mix.wav}
├── review/
└── renders/
```

依赖：Python 3、Pillow、Playwright、NumPy、SoundFile、librosa，以及 ffmpeg/ffprobe。BGM 固定使用秋成《We Never(若如初见) Vibe氛围版》；脚本默认读取 `~/Desktop/自媒体/音频/BGM/We Never-若如初见-Vibe氛围版.mp3`，拿不到可读文件时不要跳过音轨验收。

## 1. 事实与分镜

1. 把事实、数字、引文和来源写入事实表；时效信息在写稿当天复核。
2. 写 `storyboard.md`：时间、小节、画面、字幕、音效事件五项同源。
3. 用脚手架建工程，不覆盖非空目录：

```bash
python3 ~/.agents/skills/vibe-knowledge-short/scripts/new_film.py <工程目录> --title '<片名>' --duration 60
```

## 2. 画面契约

`index.html` 必须包含 `<canvas id="c" width="1080" height="1920">`，并实现：

```javascript
window.draw = (t) => { /* 只由 t 决定完整画面 */ };
window.DURATION = 60;
window.FPS = 30;
// 字体和静态资源就绪后：
window.__ready = true;
```

预览循环只能放在 `?play` 分支；逐帧渲染始终直接调用 `draw(t)`。

## 3. 音频

`audio/events.json` 是音效时间点唯一事实源。支持 `impact`、`whoosh`、`ping`、`chime`、`downer`、`riser`、`breath`、`tick`；单条事件包含 `t`、`name`、可选 `args`、`gain`、`pan`。事件顺序决定随机数序列，不重排。

```bash
python3 audio/build_bed.py --out audio/bgm.wav --preset knowledge60 --duration 60 --src-bpm 112.8 --start 60
python3 audio/make_sfx_mix.py
```

保持 BGM 床不压缩、不 EQ；只压音效声部，再叠加。总线只做静态增益与上沿软拐，禁止 `loudnorm`。片长或随机种子由 `events.json` 的 `duration`、`seed` 控制。

## 4. 先质检，后全片

```bash
python3 render.py --det
python3 render.py --sheet 15
python3 render.py --motion 17.9 20.4
python3 render.py --clip 0 6 hook
```

- `--det`：默认 8 个时刻顺序截取后乱序重截，JPEG 必须逐字节一致；失败则先修画面，不渲全片。
- `--sheet`：检查首帧、段落构图、字幕溢出和风格一致性。
- `--motion`：检查关键动作的不可见中间帧。
- `--clip`：生成带音轨样片，先给用户确认效果。
- 可选：`--stills 2.5 8.5 21` 截单帧，`--serve` 启动本地 `?play` 预览。

## 5. 全片与验收

```bash
python3 render.py --jobs 4
```

输出 `renders/raw.mp4`；存在 `audio/mix.wav` 时再输出 `renders/final.mp4`。分片采用相同帧边界并无损拼接。

交付前用 ffprobe 核实 1080×1920、30fps、时长、H.264 视频和 AAC 48kHz 立体声音轨；实际观看总览、动作图和样片。用 ffmpeg `ebur128=peak=true` 测 AAC 后响度与真峰：参考成片约 −19 LUFS，真峰必须 ≤ −1 dBTP，并保留悬念段的电平落差。
