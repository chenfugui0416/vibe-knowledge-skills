# AI 代发交接（仅草稿）

先读工作区 `AGENTS.md`、`工作流/AI代发交接.md`、`工作流/Qoder代发连接.json` 和 `scripts/qoder-handoff.py`。以下约定不能替代这些实时文件。

## 交接条件

- 成片、封面和各平台完整文案已经用户确认；目标账号 ID 也已由用户确认。
- 在交付目录维护 `video/交接.json`，只引用本次最终 MP4，不扫描或夹带其他视频。
- `package` 指向发布包；`video.file`、文案和封面使用包内相对路径。填写最新 `sha256`、`fileSize`，并设 `checks.technicalOk=true`、`checks.hasAudio=true`。
- `publishing` 固定为：`mode=draft-only`、`approved=false`、`draftUploadAuthorized=true`、`allowImmediate=false`、`allowSchedule=false`。
- `platforms` 只含 `douyin`、`xiaohongshu`。每项必须有账号 ID、`accountConfirmedByUser=true`、完整 `title/body/covers/copyFile`，且未发布、未排期。

先校验再投递：

```bash
python3 scripts/qoder-handoff.py check --manifest '/绝对路径/video/交接.json'
python3 scripts/qoder-handoff.py deliver --manifest '/绝对路径/video/交接.json'
```

## 边界与状态

- 只上传并保存草稿，不正式发布、不排期；所谓避峰/限流窗口只作为交接备注，不能打开发布或排期开关。
- 单账号单平台每天不超过 1–2 条，不并发；失败不自动重试。账号不符、验证码或平台错误时停止对应平台。
- 平台操作只用 ego lite，不操作用户 Chrome；本地离线渲染使用工程自己的 Playwright Chromium。
- `queued` 只表示排队，`delivered` 只表示 CLI 返回成功，`receiver_acknowledged` 只表示收到合格回执；三者都不等于平台草稿已核验。
- 只有接收端真实回执和平台证据才能记录草稿结果。文件生成或脚本退出不得写成上传成功。
- 固定会话被工作流文档标记为不可用时不继续重试；待用户更换或修复会话后再交接。
