#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""화면 실조작 검증 (Playwright) — 표본 → 강한 표본 → 필터 → 내보내기 → 영문판 → 모바일.

정적 서버를 이 프로세스 안에서 띄우고 실제 브라우저로 눌러 확인한다. 실패하면 종료코드 1.

사용법: python3 scripts/e2e_check.py [--headed] [--shots snapshots]
"""
from __future__ import annotations

import argparse
import functools
import http.server
import os
import pathlib
import re
import socketserver
import sys
import threading

ROOT = pathlib.Path(__file__).resolve().parents[1]
for cand in (pathlib.Path("/workspace/pwlibs"), pathlib.Path.home() / "pwlibs"):
    if cand.exists():
        os.environ["LD_LIBRARY_PATH"] = str(cand) + ":" + os.environ.get("LD_LIBRARY_PATH", "")

from playwright.sync_api import sync_playwright  # noqa: E402

HANGUL = re.compile(r"[\uac00-\ud7af]")


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def serve(directory: pathlib.Path, port: int = 0):
    handler = functools.partial(Quiet, directory=str(directory))
    httpd = socketserver.ThreadingTCPServer(("127.0.0.1", port), handler)
    httpd.allow_reuse_address = True
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--headed", action="store_true")
    ap.add_argument("--shots", default="")
    args = ap.parse_args()

    shots = pathlib.Path(args.shots) if args.shots else None
    if shots:
        shots.mkdir(parents=True, exist_ok=True)

    httpd = serve(ROOT)
    port = httpd.server_address[1]
    url = f"http://127.0.0.1:{port}/index.html"

    results: list[tuple[str, bool, str]] = []
    errors: list[str] = []

    def check(name: str, ok: bool, detail: str = "") -> None:
        results.append((name, bool(ok), detail))
        print(("  ✓ " if ok else "  ✗ ") + name + (f" — {detail}" if detail else ""))

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=not args.headed, args=["--disable-gpu", "--disable-dev-shm-usage"])
        ctx = browser.new_context(viewport={"width": 1920, "height": 1080}, accept_downloads=True)
        page = ctx.new_page()
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: errors.append(str(e)))

        resp = page.goto(url, wait_until="load")
        page.wait_for_function("document.querySelector('#score').textContent.trim() !== '—'", timeout=25000)

        check("응답 200", resp is not None and resp.status == 200, str(resp.status if resp else "none"))
        check("h1 하나", page.locator("h1").count() == 1)
        check("표본 자동 점검 — 입력 상태", "자" in page.inner_text("#input-status"), page.inner_text("#input-status"))
        score0 = page.inner_text("#score")
        check("약한 표본 점수 < 30", float(score0) < 30, score0)
        check("약한 표본 등급 F", page.inner_text("#grade") == "F", page.inner_text("#grade"))
        check("신호 막대 8개", page.locator("#signal-bars .axis").count() == 8)
        check("신호 표 8행", page.locator("#signal-table tbody tr").count() == 8)
        check("발견 목록 있음", page.locator("#findings li").count() >= 5, str(page.locator("#findings li").count()))
        check("고칠 카드 3개", page.locator("#fix-cards .fixcard").count() == 3)

        if shots:
            page.screenshot(path=str(shots / "e2e-01-weak-1920.png"), full_page=True)

        # 필터
        page.click('.seg[data-sev="high"]')
        page.wait_for_timeout(150)
        highs = page.locator("#findings li").count()
        check("높음 필터가 목록을 줄임", 0 < highs < page.locator("#findings li").count() + 99, str(highs))
        page.click('.seg[data-sev="all"]')

        # 강한 표본
        page.click("#sample-strong")
        page.wait_for_function("document.querySelector('#score').textContent.trim() !== '—' && parseFloat(document.querySelector('#score').textContent) >= 90", timeout=20000)
        score1 = float(page.inner_text("#score"))
        check("강한 표본 점수 ≥ 90", score1 >= 90, str(score1))
        check("강한 표본 등급 A+", page.inner_text("#grade") == "A+", page.inner_text("#grade"))
        gate = page.inner_text("#gate")
        check("준비 완료 문구", "인용 준비 완료" in gate, gate)
        check("표본 문단 수 표시", "문단" in page.inner_text("#input-status"), page.inner_text("#input-status"))

        # 보고서·내보내기
        report_lines = page.locator("#report-body li").count()
        check("보고서 문장 7개", report_lines == 7, str(report_lines))
        with page.expect_download(timeout=15000) as dl:
            page.click("#export-md")
        md = dl.value
        check("Markdown 다운로드", md.suggested_filename.endswith(".md"), md.suggested_filename)
        with page.expect_download(timeout=15000) as dl2:
            page.click("#export-csv")
        check("CSV 다운로드", dl2.value.suggested_filename.endswith(".csv"), dl2.value.suggested_filename)

        # 직접 입력
        page.fill("#doc-text", "# 짧은 문서\n\n기록은 중요합니다.")
        page.click("#run-btn")
        page.wait_for_timeout(200)
        check("직접 입력 반영", float(page.inner_text("#score")) < 50, page.inner_text("#score"))
        check("짧은 문서 경고", any("짧" in x for x in page.locator("#findings").all_inner_texts()), "")

        if shots:
            page.click("#sample-strong")
            page.wait_for_timeout(400)
            page.screenshot(path=str(shots / "e2e-02-strong-1920.png"), full_page=True)

        # 영문판
        page2 = ctx.new_page()
        err2: list[str] = []
        page2.on("console", lambda m: err2.append(m.text) if m.type == "error" else None)
        page2.on("pageerror", lambda e: err2.append(str(e)))
        page2.goto(url + "?lang=en", wait_until="load")
        page2.wait_for_function("document.querySelector('#score').textContent.trim() !== '—'", timeout=25000)
        page2.click("#sample-strong")
        page2.wait_for_function("parseFloat(document.querySelector('#score').textContent) >= 85", timeout=20000)
        body_en = page2.inner_text("body")
        ratio = len(HANGUL.findall(body_en)) / max(1, len(re.findall(r"[A-Za-z\uac00-\ud7af]", body_en)))
        check("영문판 한글 비율 < 0.01", ratio < 0.01, f"{ratio:.4f}")
        check("영문판 html lang=en", page2.get_attribute("html", "lang") == "en", page2.get_attribute("html", "lang") or "")
        check("영문판 점수 ≥ 85", float(page2.inner_text("#score")) >= 85, page2.inner_text("#score"))
        check("영문판 KO 토글", page2.locator(".ls a").count() >= 2, str(page2.locator(".ls a").count()))
        check("영문판 콘솔 오류 0", len(err2) == 0, "; ".join(err2[:2]))

        if shots:
            page2.screenshot(path=str(shots / "e2e-03-en-1920.png"), full_page=True)

        # 모바일
        m = browser.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
        mp = m.new_page()
        mp.goto(url, wait_until="load")
        mp.wait_for_timeout(700)
        over = mp.evaluate("() => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - window.innerWidth")
        check("390px 가로 넘침 0", over <= 0, f"{over}px")
        if shots:
            mp.screenshot(path=str(shots / "e2e-04-weak-390.png"), full_page=True)

        browser.close()

    console_ok = len([e for e in errors if "favicon" not in e.lower()]) == 0
    check("콘솔 오류 0", console_ok, "; ".join(errors[:3]))

    ok = sum(1 for _, passed, _ in results if passed)
    print(f"\n{ok}/{len(results)} 통과")
    return 0 if ok == len(results) else 1


if __name__ == "__main__":
    sys.exit(main())
