#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""공유 카드(og.png 1200×630)를 만든다. 화면과 같은 팔레트를 쓰고 Pillow 로만 그린다.
실행: python3 scripts/make_og.py
"""
from __future__ import annotations

import pathlib

from PIL import Image, ImageDraw, ImageFont

ROOT = pathlib.Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets"

FONT_SANS = ["/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.otf", "/usr/share/fonts/truetype/nanum/NanumGothic.ttf"]
FONT_SANS_B = ["/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Bold.otf", "/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.otf", "/usr/share/fonts/truetype/nanum/NanumGothicBold.ttf"]
FONT_SERIF_B = ["/usr/share/fonts/pickle-hwp/NotoSerifCJKkr-Bold.otf", "/usr/share/fonts/pickle-hwp/NotoSerifCJKkr-Regular.otf", "/usr/share/fonts/truetype/nanum/NanumMyeongjoBold.ttf"]
FONT_MONO = ["/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf"]

PAPER = (245, 242, 233)
CARD = (255, 253, 247)
INK = (22, 29, 47)
INK2 = (42, 51, 71)
MUT = (74, 83, 102)
FAINT = (95, 89, 76)
RULE = (215, 210, 196)
NAVY = (34, 48, 77)
OK = (28, 92, 70)
SIGNAL = (161, 63, 38)
AMBER = (125, 98, 8)


def _font(paths, size):
    for p in paths:
        if pathlib.Path(p).exists():
            try:
                return ImageFont.truetype(p, size)
            except OSError:
                continue
    return ImageFont.load_default()


def sans(size): return _font(FONT_SANS, size)
def sans_b(size): return _font(FONT_SANS_B, size)
def serif_b(size): return _font(FONT_SERIF_B, size)
def mono(size): return _font(FONT_MONO, size)


def og_card() -> None:
    W, H = 1200, 630
    img = Image.new("RGB", (W, H), PAPER)
    d = ImageDraw.Draw(img)
    for x in range(0, W, 40):
        d.line([x, 0, x, H], fill=(238, 234, 224), width=1)
    for y in range(0, H, 40):
        d.line([0, y, W, y], fill=(238, 234, 224), width=1)
    d.rectangle([0, 0, W, 10], fill=NAVY)

    d.rounded_rectangle([64, 54, 118, 108], radius=12, fill=NAVY)
    d.text((73, 70), "CR", font=mono(24), fill=(243, 244, 248))
    d.text((132, 62), "CiteReady", font=sans_b(30), fill=INK)
    d.text((132, 96), "인용 준비 점검", font=sans(20), fill=MUT)

    d.text((64, 166), "인용될 준비가", font=serif_b(58), fill=INK)
    d.text((64, 236), "되었나", font=serif_b(58), fill=SIGNAL)
    d.line([64, 314, 210, 314], fill=SIGNAL, width=5)
    d.text((64, 334), "여덟 신호 · 100점 · 브라우저 안에서만", font=sans(22), fill=INK2)
    d.text((64, 372), "직접 인용 · 수치 · 출처 식별자 · 문단 밀도 · 반복", font=sans(19), fill=MUT)

    x, y, w, h = 660, 132, 476, 410
    d.rounded_rectangle([x, y, x + w, y + h], radius=16, fill=CARD, outline=RULE, width=2)
    d.line([x, y + 48, x + w, y + 48], fill=RULE, width=1)
    d.text((x + 20, y + 13), "표본 · 기록 기술문", font=sans_b(17), fill=INK)
    d.text((x + w - 148, y + 16), "11문단 · 출처 4건", font=sans(12), fill=FAINT)

    d.rounded_rectangle([x + 20, y + 66, x + 86, y + 132], radius=12, fill=(226, 239, 231), outline=(120, 170, 145), width=2)
    d.text((x + 33, y + 82), "A+", font=serif_b(32), fill=OK)
    d.text((x + 102, y + 72), "97.0", font=serif_b(46), fill=INK)
    d.text((x + 236, y + 92), "/ 100", font=mono(14), fill=FAINT)

    names = ["인용", "수치", "출처", "밀도", "반복", "구조", "정의", "저자"]
    pcts = [1.0, 1.0, 1.0, 1.0, 0.8, 1.0, 1.0, 1.0]
    top = y + 156
    for i, (n, pc) in enumerate(zip(names, pcts)):
        yy = top + i * 27
        d.text((x + 20, yy - 2), n, font=sans(13), fill=INK2)
        d.rounded_rectangle([x + 66, yy + 2, x + 360, yy + 12], radius=5, fill=(231, 226, 212))
        d.rounded_rectangle([x + 66, yy + 2, x + 66 + int(294 * pc), yy + 12], radius=5, fill=OK if pc >= 0.9 else AMBER)
        d.text((x + 372, yy - 2), f"{int(pc*100)}%", font=mono(11), fill=MUT)
    d.text((x + 20, y + 386), "문서는 전송되지 않습니다 · no server", font=sans(12), fill=FAINT)

    d.text((64, 500), "changgi.github.io/citeready", font=mono(18), fill=NAVY)
    d.rounded_rectangle([64, 540, 470, 586], radius=8, fill=(235, 231, 219))
    d.text((80, 552), "문서의 진실이 아니라, 인용될 준비를 봅니다", font=sans(16), fill=INK2)

    img.save(ROOT / "og.png", optimize=True)
    print("og.png", (ROOT / "og.png").stat().st_size, "bytes")


if __name__ == "__main__":
    og_card()
