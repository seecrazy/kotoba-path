#!/usr/bin/env python3
"""可选的端到端冒烟测试（Playwright for Python）。

前置：
  npm run build && npm run preview -- --port 4173   # 默认 base 为 /kotoba-path/
  pip install playwright && playwright install chromium
运行：
  python3 scripts/smoke-test.py
说明：
  - 仅覆盖默认的 /kotoba-path/ 子路径与 N5 页面；全部断言通过时 exit 0，否则 exit 1。
  - 测试在临时浏览器上下文中运行，不会影响你日常浏览器的 localStorage。
"""
import json
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

BASE = "http://localhost:4173/kotoba-path/"
ROOT = Path(__file__).resolve().parent.parent / "data"
ex = json.loads((ROOT / "n5" / "exercises.json").read_text(encoding="utf-8"))["items"]
texts = json.loads((ROOT / "n5" / "texts.json").read_text(encoding="utf-8"))["items"]
orders = [x for x in ex if x["type"] == "order"]
order_map = {frozenset(x["options"]): x for x in orders}
errors = []


def check(cond, msg):
    print(("PASS" if cond else "FAIL"), msg)
    if not cond:
        errors.append(msg)


with sync_playwright() as p:
    b = p.chromium.launch()
    page = b.new_page(viewport={"width": 1280, "height": 900})
    page.on("pageerror", lambda e: errors.append("pageerror: " + str(e)))
    page.on(
        "console",
        lambda m: errors.append("console: " + m.text) if m.type == "error" else None,
    )

    # 首页 → 五十音
    page.goto(BASE, wait_until="networkidle")
    daily_romaji = page.locator(".daily-example .daily-romaji")
    check(daily_romaji.count() == 1 and daily_romaji.is_visible(), "home daily example romaji visible")
    check(daily_romaji.inner_text().strip() != "", "home daily example romaji has content")
    page.locator(".hero-actions a").first.click()
    page.wait_for_timeout(300)
    check("#/kana/hiragana/seion" in page.url, "home CTA navigates to kana")

    # 笔顺弹窗与 SVG 加载
    page.locator(".stroke-open").first.click()
    page.wait_for_timeout(250)
    check(page.locator("dialog[open]").count() == 1, "stroke dialog opens")
    page.locator("[data-stroke-close]").click()
    page.wait_for_timeout(150)
    check(page.locator("dialog[open]").count() == 0, "stroke dialog closes")
    nw = page.evaluate("() => document.querySelector('.stroke-thumb').naturalWidth")
    check(nw == 109, "stroke svg loads")

    # 五十音测验：10 题一轮、即时反馈、成绩与持久化
    page.goto(BASE + "#/kana/katakana/quiz", wait_until="networkidle")
    page.wait_for_timeout(300)
    page.locator('[data-quiz-mode="kana-to-romaji"]').click()
    page.wait_for_timeout(200)
    for i in range(10):
        check(page.locator(".quiz-card").count() == 1, f"quiz question {i + 1} visible")
        page.locator("[data-option]").first.click()
        page.wait_for_timeout(80)
        check(page.locator(".quiz-feedback").count() == 1, f"quiz feedback {i + 1} shown")
        page.locator("[data-quiz-next]").click()
        page.wait_for_timeout(100)
    check(page.locator(".quiz-result").count() == 1, "kana quiz result shown")
    prog = page.evaluate("() => JSON.parse(localStorage.getItem('kotoba-path-progress-v1'))")
    check(prog["kanaQuiz"]["rounds"] == 1, "kanaQuiz round recorded")
    check(prog["kanaQuiz"]["best"] + prog["kanaQuiz"]["lastTotal"] >= 10, "kanaQuiz score recorded")
    page.locator("[data-quiz-restart]").click()
    page.wait_for_timeout(150)
    check(page.locator(".quiz-card").count() == 1, "quiz restart works")

    # 词汇：搜索、掌握标记与刷新持久化、筛选、分页
    page.goto(BASE + "#/level/n5/vocab", wait_until="networkidle")
    page.wait_for_timeout(300)
    check(page.locator(".vocab-card").count() == 20, "vocab page shows 20 cards")
    check(page.locator("[data-vocab-romaji]").get_attribute("aria-pressed") == "false", "vocab romaji toggle off by default")
    check(page.locator(".example-romaji").count() >= 1, "vocab example romaji rendered")
    check(not page.locator(".example-romaji").first.is_visible(), "vocab example romaji hidden by default")
    page.locator("[data-vocab-romaji]").click()
    page.wait_for_timeout(100)
    check(page.locator("[data-vocab-romaji]").get_attribute("aria-pressed") == "true", "vocab romaji toggle turns on")
    check(page.locator(".example-romaji").first.is_visible(), "vocab example romaji visible after toggle")
    page.locator("[data-vocab-search]").fill("会う")
    page.wait_for_timeout(150)
    txt = page.locator("[data-vocab-results]").inner_text()
    check("会う" in txt and "见面" in txt, "vocab search finds 会う")
    page.locator("[data-mastered-id]").first.click()
    page.wait_for_timeout(150)
    check("词汇掌握 1/200" in page.locator(".level-progress").inner_text(), "mastered count updates in level header")
    page.reload(wait_until="networkidle")
    page.wait_for_timeout(250)
    check("词汇掌握 1/200" in page.locator(".level-progress").inner_text(), "mastered persists after reload")
    check(page.locator("[data-vocab-romaji]").get_attribute("aria-pressed") == "true", "vocab romaji pref persists after reload")
    check(page.locator(".example-romaji").first.is_visible(), "vocab example romaji still visible after reload")
    page.locator("[data-vocab-romaji]").click()
    page.wait_for_timeout(100)
    check(page.locator("[data-vocab-romaji]").get_attribute("aria-pressed") == "false", "vocab romaji toggle turns off")
    check(not page.locator(".example-romaji").first.is_visible(), "vocab example romaji hidden after toggle off")
    page.locator("[data-vocab-search]").fill("")
    page.wait_for_timeout(150)
    page.locator("[data-vocab-unmastered]").check()
    page.wait_for_timeout(150)
    check("会う" not in page.locator("[data-vocab-results]").inner_text(), "only-unmastered filter hides mastered item")
    page.locator("[data-vocab-unmastered]").uncheck()
    page.wait_for_timeout(120)
    page.locator('.page-btn[data-vpage="2"]').click()
    page.wait_for_timeout(150)
    check("第 2 / 10 页" in page.locator("[data-vocab-pagination]").inner_text(), "vocab pagination works")

    # 语法：搜索、填空折叠、索引跳转高亮
    page.goto(BASE + "#/level/n5/grammar", wait_until="networkidle")
    page.wait_for_timeout(300)
    check(page.locator(".grammar-card").count() == 30, "grammar shows 30 cards")
    check(page.locator("[data-grammar-romaji]").get_attribute("aria-pressed") == "false", "grammar romaji toggle off by default")
    check(page.locator(".ex-romaji").count() >= 2, "grammar example romaji rendered")
    check(not page.locator(".ex-romaji").first.is_visible(), "grammar example romaji hidden by default")
    page.locator("[data-grammar-romaji]").click()
    page.wait_for_timeout(100)
    check(page.locator("[data-grammar-romaji]").get_attribute("aria-pressed") == "true", "grammar romaji toggle turns on")
    check(page.locator(".ex-romaji").first.is_visible(), "grammar example romaji visible after toggle")
    page.locator("[data-grammar-search]").fill("ば")
    page.wait_for_timeout(150)
    cnt = page.locator(".grammar-card").count()
    check(0 < cnt < 30, f"grammar search filters ({cnt})")
    check(page.locator("[data-grammar-romaji]").get_attribute("aria-pressed") == "true", "grammar romaji state survives search")
    check(page.locator(".ex-romaji").first.is_visible(), "grammar filtered examples keep romaji visible")
    page.locator(".cloze-box summary").first.click()
    page.wait_for_timeout(100)
    check(page.locator(".cloze-answer").first.is_visible(), "cloze answer reveals")
    page.locator("[data-grammar-search]").fill("")
    page.wait_for_timeout(150)
    page.locator("[data-grammar-jump]").nth(5).click()
    page.wait_for_timeout(400)
    check(page.locator(".grammar-card.flash").count() == 1, "grammar jump highlights card")
    page.locator("[data-grammar-romaji]").click()
    page.wait_for_timeout(100)
    check(page.locator("[data-grammar-romaji]").get_attribute("aria-pressed") == "false", "grammar romaji toggle turns off")
    check(not page.locator(".ex-romaji").first.is_visible(), "grammar example romaji hidden after toggle off")

    # 课文：列表 → 阅读器 → 翻译/罗马音开关与持久化 → 字号 → 下一篇
    page.goto(BASE + "#/level/n5/texts", wait_until="networkidle")
    page.wait_for_timeout(250)
    check(page.locator(".text-card").count() == 10, "texts list shows 10 cards")
    page.locator(".text-card a").first.click()
    page.wait_for_timeout(300)
    check("/texts/n5-t01" in page.url, "text card opens reader")
    check(page.locator(".reader-body p").count() >= 3, "reader body renders paragraphs/dialogue")
    check(page.locator("[data-reader-translation]").get_attribute("aria-pressed") == "true", "reader translation toggle on by default")
    check(page.locator(".reader-zh").first.is_visible(), "reader Chinese translation visible by default")
    check(page.locator("[data-reader-romaji]").get_attribute("aria-pressed") == "false", "reader romaji toggle off by default")
    check(not page.locator(".reader-romaji").first.is_visible(), "reader romaji hidden by default")
    check(page.locator(".reader-zh").count() == len(texts[0]["body"]), "reader translation aligns with dialogue lines")
    check(page.locator(".reader-romaji").count() == len(texts[0]["body"]), "reader romaji aligns with dialogue lines")
    check(all(x.strip() for x in page.locator(".reader-zh").all_inner_texts()), "reader translation lines non-empty")
    page.locator("[data-reader-translation]").click()
    page.wait_for_timeout(100)
    check(page.locator("[data-reader-translation]").get_attribute("aria-pressed") == "false", "reader translation toggle turns off")
    check(not page.locator(".reader-zh").first.is_visible(), "reader Chinese translation hidden after toggle")
    page.locator("[data-reader-translation]").click()
    page.wait_for_timeout(100)
    check(page.locator(".reader-zh").first.is_visible(), "reader Chinese translation shown again")
    page.locator("[data-reader-romaji]").click()
    page.wait_for_timeout(100)
    check(page.locator("[data-reader-romaji]").get_attribute("aria-pressed") == "true", "reader romaji toggle turns on")
    check(page.locator(".reader-romaji").first.is_visible(), "reader romaji visible after toggle")
    check(page.locator(".reader-romaji").first.inner_text().strip() != "", "reader romaji has content")
    page.locator('[data-reader-font="inc"]').click()
    page.wait_for_timeout(100)
    fs = page.evaluate("() => document.querySelector('[data-reader-body]').style.fontSize")
    check(fs == "1.15rem", f"reader font inc works ({fs})")
    page.reload(wait_until="networkidle")
    page.wait_for_timeout(250)
    check(page.locator("[data-reader-romaji]").get_attribute("aria-pressed") == "true", "reader romaji pref persists after reload")
    check(page.locator(".reader-romaji").first.is_visible(), "reader romaji still visible after reload")
    check(page.locator(".reader-zh").first.is_visible(), "reader translation still visible after reload")
    page.locator(".reader-nav--next").click()
    page.wait_for_timeout(300)
    check("/texts/n5-t02" in page.url, "reader next text works")
    check(page.locator(".reader-zh").count() == len(texts[1]["body"]), "essay translation aligns with paragraphs")
    check(page.locator(".reader-romaji").count() == len(texts[1]["body"]), "essay romaji aligns with paragraphs")
    check(page.locator(".reader-romaji").first.is_visible(), "essay romaji visible with persisted pref")

    # 练习：选择/填空 20 题作答与解析 → 排序 15 题全对 → 答案速览 → 清除进度
    page.goto(BASE + "#/level/n5/practice", wait_until="networkidle")
    page.wait_for_timeout(250)
    page.locator('[data-p-filter="choice"]').click()
    page.wait_for_timeout(80)
    page.locator("[data-p-start]").click()
    page.wait_for_timeout(200)
    for i in range(20):
        page.locator("[data-p-choice]").first.click()
        page.wait_for_timeout(30)
        page.locator("[data-p-submit]").click()
        page.wait_for_timeout(60)
        check(page.locator(".quiz-feedback").count() == 1, f"practice choice feedback {i + 1}")
        check(page.locator(".quiz-feedback .feedback-explain").inner_text().strip() != "", f"practice explanation {i + 1}")
        page.locator("[data-p-next]").click()
        page.wait_for_timeout(70)
    check(page.locator(".practice-result").count() == 1, "practice choice result shown")
    prog = page.evaluate("() => JSON.parse(localStorage.getItem('kotoba-path-progress-v1'))")
    check(prog["practice"]["n5"]["total"] == 20 and prog["practice"]["n5"]["attempts"] == 1, "practice record saved")

    page.locator("[data-p-back]").click()
    page.wait_for_timeout(150)
    page.locator('[data-p-filter="order"]').click()
    page.wait_for_timeout(80)
    page.locator("[data-p-start]").click()
    page.wait_for_timeout(200)
    for i in range(15):
        pool = page.locator("[data-p-pick]")
        texts = pool.all_inner_texts()
        item = order_map.get(frozenset(texts))
        if item is None:
            item = next((x for x in orders if frozenset(x["options"]) == frozenset(texts)), None)
        check(item is not None, f"order q{i + 1} matched data")
        if item:
            for idx in item["answer"]:
                target = item["options"][idx]
                cur = page.locator("[data-p-pick]").all_inner_texts()
                page.locator("[data-p-pick]").nth(cur.index(target)).click()
                page.wait_for_timeout(25)
            page.locator("[data-p-submit]").click()
            page.wait_for_timeout(60)
            check(page.locator(".quiz-feedback.is-correct").count() == 1, f"order q{i + 1} judged correct")
            page.locator("[data-p-next]").click()
            page.wait_for_timeout(70)
    check(page.locator(".practice-result").count() == 1, "practice order result shown")
    score = page.locator(".score-ring strong").inner_text()
    check(score == "15", f"order perfect score 15 ({score})")
    page.locator("[data-p-back]").click()
    page.wait_for_timeout(150)

    page.locator("[data-p-overview]").click()
    page.wait_for_timeout(150)
    check(page.locator(".answer-item").count() == 15, "answer sheet lists filtered 15 items")
    page.locator('[data-p-filter="all"]').click()
    page.wait_for_timeout(100)
    check(page.locator(".answer-item").count() == 50, "answer sheet lists all 50 items")

    page.goto(BASE + "#/about", wait_until="networkidle")
    page.wait_for_timeout(200)
    page.on("dialog", lambda d: d.accept())
    page.locator("[data-reset-progress]").click()
    page.wait_for_timeout(300)
    prog = page.evaluate("() => localStorage.getItem('kotoba-path-progress-v1')")
    check(prog is None, "reset progress clears localStorage")
    b.close()

print("\nERRORS/FAILS:", len(errors))
for e in errors[:20]:
    print(" -", e)
sys.exit(1 if errors else 0)
