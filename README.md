# Vibe 知识大赏 · 知识短片技能包

一套跑在自己机器上的竖屏知识短片流水线：**一句字幕 = 一次画面动作**，全片由代码逐帧渲染，不打开任何剪辑软件。

- 规格：1080×1920 / 30fps / 约 59.6 秒 / 无旁白 / H.264 + AAC 48kHz 立体声
- 音乐：固定 BGM《We Never（若如初见）Vibe 氛围版》原速底床（112.8 BPM，一小节 2.1277 秒）+ 程序合成音效
- 引擎：`window.draw(t)` 纯函数 → Playwright 逐帧截图 → ffmpeg 编码（确定性，可重跑，一字不差）
- 闸门：`check.py` 量「每句字幕期间画面有没有真的在变」，不过不许渲全片

## 它解决的问题

2026-10-27 到 11-11 那九条片子被反复说「单调」，每次都在换外观，骨架始终是「五张图各停十二秒，只有字幕在换」。这套流程把顺序倒过来：**先写「逐句画面表」**（每句：屏上是什么东西 / 它在做什么 / 用哪种画法 / 比上一句只改哪一处），再用代码把每个动作画出来，最后用程序体检「画面到底动没动」。

对标《七宗罪·贪婪》那种 3 秒一句、每句画面都在变的节奏。

## 两套皮肤

| 皮肤 | 视觉 | 适合 | 建工程 |
| --- | --- | --- | --- |
| **讲解线稿**（默认） | 近黑暖底、宋体衬线、金色线稿、暖光晕 | 原理、机制、器物、图解 | `--skin v3`（默认） |
| **极光质感** | 暗紫黑底、品红/紫/琥珀极光漂移、苹方大字、渐变数字、发丝线、玻璃卡 | 历史故事、反常识钩子、要「贵感」的片 | `--skin aurora` |

换皮肤只换皮：逐句画面表、讲解纪律、体检闸门一字不动。

## 安装

```bash
git clone https://github.com/chenfugui0416/vibe-knowledge-skills.git
cd vibe-knowledge-skills
python3 -m pip install playwright numpy soundfile
python3 -m playwright install chromium
```

需要 `ffmpeg`、Python 3.10+。BGM 放在 `~/Desktop/自媒体/音频/BGM/We Never-若如初见-Vibe氛围版.flac`（`engine/build_bed.py` 里的 `DEFAULT_SOURCE`，可改）。

作为 Agent Skill 使用：把本目录放到 `~/.agents/skills/vibe-knowledge-short/`（或你的 skills 目录），`SKILL.md` 里的流程就是完整操作手册。

## 快速开始

```bash
# 1. 建工程（极光质感）
python3 scripts/new_film.py ~/Desktop/短片/2026-11-27-一本书要250头牛 --title '一本书要 250 头牛' --skin aurora

# 2. 改两个文件：film.js（逐句画面表 + 场景）+ lib/things.js（要新物件时加函数）
# 3. 导出画面表给人看
cd ~/Desktop/短片/2026-11-27-一本书要250头牛 && python3 check.py --table

# 4. 认物测试（遮住编号还叫得出名字吗）
python3 render.py --things

# 5. 体检（闸门）
python3 check.py

# 6. 出声
python3 check.py --events
python3 audio/build_bed.py --out audio/bgm.wav --no-stretch --start 110 --duration 59.574 --dips 0,8.51,18.09,26.60,36.17,45.74,53.19
python3 audio/make_sfx_mix.py

# 7. 渲染 + 交付
python3 render.py --jobs 4
python3 render.py --deliver      # → renders/成片.mp4
```

## 目录

```text
SKILL.md                      # 完整操作手册（给人和 Agent 看）
references/
  explain-design.md           # 讲解设计：六种画法、怎么找形象、逐句画面表怎么写（必读）
  handoff.md                  # AI 代发交接（只上传草稿，不发布不排期）
  legacy-modes.md             # 旧四代画法备份
engine/
  v3/                         # 讲解线稿引擎（index.html + lib/kit.js + lib/things.js + check.py）
  skins/aurora/               # 极光质感皮肤（覆盖 index.html / kit.js / things.js）
  render.py                   # 逐帧渲染：--sheet / --stills / --things / --det / --clip / --deliver
  build_bed.py                # BGM 底床：按小节对齐、变速不变调
  make_sfx_mix.py             # 程序合成音效（impact / whoosh / tick / chime / gallop / cloth …）
examples/
  fold42/                     # 样板片《对折 42 次》· 讲解线稿 · 22 句 / 6 场景
  cow250/                     # 样板片《一本书要 250 头牛》· 极光质感 · 20 句 / 7 场景 + 事实核查
scripts/new_film.py           # 建工程（--skin v3|aurora）
```

## 体检做什么

`check.py` 关掉字幕和环境动效，每 0.2 秒截一帧比较。以下任何一条不通过就退回改稿：

- 某句字幕期间画面几乎没变（这一句的动词没在屏上发生）
- 连续 2.4 秒以上定格
- 全片静止超过 40%
- 字幕平均 2.0–3.6 秒一句、单句 1.0–4.6 秒、不超过 22 字、覆盖 ≥90% 片长
- 逐句画面表四栏缺项、画法不在六种里、`thing` 写了抽象图形
- 只上字/不画超过 35%、少于 3 种画法、没有「亲自试」或「当场做」
- 没有贯穿道具（≥2 场景 / 3 句）、最后一个场景没有回场

阈值写在 `engine/v3/check.py` 顶部，**不许调低**。

## 交付规范

成片落在 `自媒体/Fugui 今天 AI 了吗/成片/<片名>-<日期>/`：

```text
video/成片.mp4
video/封面/       竖版-1080x1920.jpg、视频号-3x4.jpg、视频号-4x3.jpg
文案/抖音.txt     标题 + 正文 + 标签
制作记录/         01-事实核查.md、逐句画面表.md、film.js、review/sheet.jpg
```

发布只在用户明确授权时进行；平台操作走 ego lite，不碰用户日常 Chrome。

## 样板片

| 片子 | 皮肤 | 片长 | 中文名 |
| --- | --- | --- | --- |
| `examples/fold42` | 讲解线稿 | 59.6s | 对折 42 次 |
| `examples/cow250` | 极光质感 | 59.6s | 一本书要 250 头牛 |

`examples/cow250/制作记录/01-事实核查.md` 里能看到每一条数字的出处（温彻斯特圣经 468 叶 / 约 250 头小牛、抄写 2 页/天 → 234 天、古腾堡 1282 页 / 约 180 部、15 世纪纸价约为羊皮纸 1/6）。

## 许可

自用技能包，随用随改。样板片里的事实与配乐各有来源，署名见对应 `制作记录/`。
