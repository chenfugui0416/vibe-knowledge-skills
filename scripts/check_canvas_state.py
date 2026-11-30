#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""检查 lib/things.js 里每个绘图函数的 ctx.save() / ctx.restore() 是否配对。

为什么要有它：Canvas 的 ctx 状态是全局的。某个绘图函数少一次 restore，
后面所有元素的 globalAlpha 都会被乘小——画面看起来「东西没画出来」，
而 check.py 只量「画面变没变」，量不出这种隐形丢失。2026-11-30 这一版
就被这个坑了两次，两次都要靠抽帧才看出来。

用法：
  python3 scripts/check_canvas_state.py /path/to/project/lib/things.js
  python3 scripts/check_canvas_state.py ... --fix     # 自动在函数末尾补 restore

规则：begin(ctx, o) 自己也 save 一次，所以每个函数期望
      saves == restores（begin(...) 计一次 save）。
      begin() 本身只允许「只 save 不 restore」。
"""
import argparse
import re
import sys
from pathlib import Path


def scan(path: Path):
    lines = path.read_text(encoding="utf-8").split("\n")
    out = []
    i = 0
    while i < len(lines):
        m = re.match(r"^(\s*)function (\w+)\(", lines[i])
        if m:
            indent, name = m.group(1), m.group(2)
            j = i + 1
            while j < len(lines) and lines[j] != indent + "}":
                j += 1
            body = "\n".join(lines[i:j + 1])
            saves = body.count("ctx.save()") + len(re.findall(r"\bbegin\(", body))
            restores = body.count("ctx.restore()")
            out.append((i, j, name, saves, restores))
            i = j + 1
        else:
            i += 1
    return lines, out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("file")
    ap.add_argument("--fix", action="store_true", help="在函数末尾补上缺的 ctx.restore()")
    a = ap.parse_args()
    path = Path(a.file).expanduser().resolve()
    lines, funcs = scan(path)
    bad = [(n, s, r) for (_, _, n, s, r) in funcs if n != "begin" and s > r]
    leak = [(n, s, r) for (_, _, n, s, r) in funcs if n != "begin" and s < r]
    for n, s, r in bad:
        print(f"缺 restore：{n}（save {s} / restore {r}）")
    for n, s, r in leak:
        print(f"多 restore：{n}（save {s} / restore {r}）")
    if not a.fix:
        print("OK" if not (bad or leak) else "不平衡（用 --fix 自动补齐）")
        sys.exit(1 if (bad or leak) else 0)
    # 从后往前插，避免行号漂移
    inserts = {j: s - r for (j, _, n, s, r) in [(i, j, n, s, r) for (i, j, n, s, r) in funcs] if n != "begin" and s > r}
    out = list(lines)
    for idx in sorted(inserts, reverse=True):
        out.insert(idx, "    " + "ctx.restore(); " * inserts[idx])
    path.write_text("\n".join(out), encoding="utf-8")
    print(f"已补 {len(inserts)} 个函数；请再跑一次确认。")


if __name__ == "__main__":
    main()
