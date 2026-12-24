#!/usr/bin/env python3
"""edge-tts 并发批处理 worker（由 scripts/generate-audio.mjs 调用）。

输入 JSONL: {"text": "...", "path": "public/audio/..."}
已存在且非空的文件会跳过；每个文件先写临时文件再原子替换；失败自动重试。
"""
import argparse
import asyncio
import json
import os
import random
import sys

import edge_tts


async def synthesize_one(job, voice, sem, state):
    path = job["path"]
    text = (job.get("text") or "").strip()
    async with sem:
        if os.path.exists(path) and os.path.getsize(path) >= 200:
            state["skipped"] += 1
            return
        if not text:
            state["failed"].append((path, "empty text"))
            return
        os.makedirs(os.path.dirname(path), exist_ok=True)
        tmp = f"{path}.part-{os.getpid()}"
        last_error = None
        for attempt in range(1, 5):
            try:
                communicate = edge_tts.Communicate(text, voice)
                await asyncio.wait_for(communicate.save(tmp), timeout=90)
                if not os.path.exists(tmp) or os.path.getsize(tmp) < 200:
                    raise RuntimeError("output file too small")
                os.replace(tmp, path)
                state["ok"] += 1
                last_error = None
                break
            except Exception as exc:  # noqa: BLE001
                last_error = str(exc)
                try:
                    if os.path.exists(tmp):
                        os.remove(tmp)
                except OSError:
                    pass
                await asyncio.sleep(1.2 * attempt + random.random())
        if last_error is not None:
            state["failed"].append((path, last_error))
        state["done"] += 1
        if state["done"] % 25 == 0 or state["done"] == state["total"]:
            print(
                f"  [edge-tts] {state['done']}/{state['total']} 完成（成功 {state['ok']}，跳过 {state['skipped']}，失败 {len(state['failed'])}）",
                flush=True,
            )


async def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--jobs", required=True)
    parser.add_argument("--voice", default="ja-JP-NanamiNeural")
    parser.add_argument("--concurrency", type=int, default=8)
    args = parser.parse_args()

    jobs = []
    with open(args.jobs, "r", encoding="utf-8") as fh:
        for line in fh:
            line = line.strip()
            if line:
                jobs.append(json.loads(line))
    if not jobs:
        print("  [edge-tts] 没有待生成任务")
        return 0
    sem = asyncio.Semaphore(max(1, args.concurrency))
    state = {"total": len(jobs), "done": 0, "ok": 0, "skipped": 0, "failed": []}
    print(f"  [edge-tts] 待处理 {len(jobs)} 条，并发 {args.concurrency}，音色 {args.voice}", flush=True)
    await asyncio.gather(*(synthesize_one(job, args.voice, sem, state) for job in jobs))
    if state["failed"]:
        print(f"  [edge-tts] {len(state['failed'])} 条失败：", file=sys.stderr)
        for path, error in state["failed"][:10]:
            print(f"    - {path}: {error}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(asyncio.run(main()))
