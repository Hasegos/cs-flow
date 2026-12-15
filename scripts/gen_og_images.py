"""토픽과 에러 사전 항목마다 링크 미리보기(OG) 카드 이미지를 만든다.

사용법: python scripts/gen_og_images.py [출력 폴더]
출력 폴더 기본값은 src/main/resources/static/img/og 이고, {과목}/{slug}.png, errors/{slug}.png 로 쓴다. 사이트 대표 카드는 출력 폴더의 한 단계 위 og_image.png 로 쓴다.
운영 사이트(환경변수 OG_BASE, 기본 https://csflow.kr)의 sitemap에서 목록을 읽고 각 페이지에서 제목 · 과목 · 에러 메시지를 가져온다.
조회수가 오르지 않도록 고정 방문자 쿠키(cv)로 요청한다. 새 토픽을 발행한 뒤 다시 실행하면 이미 있는 파일은 건너뛴다(--force로 전부 다시 생성).
글꼴은 Windows 기본 글꼴(맑은 고딕, Consolas)을 쓴다.
"""
import html
import os
import re
import sys
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

BASE = os.environ.get("OG_BASE", "https://csflow.kr").rstrip("/")
HEADERS = {"User-Agent": "csflow-og/1.0", "Cookie": "cv=00000000-0000-4000-8000-00000000c5f1"}
ARGS = [a for a in sys.argv[1:] if not a.startswith("--")]
FORCE = "--force" in sys.argv
OUT = Path(ARGS[0] if ARGS else "src/main/resources/static/img/og")
FONT_DIR = Path(os.environ.get("WINDIR", "C:/Windows")) / "Fonts"

W, H = 1200, 630
BG = (15, 18, 16)
SURFACE = (23, 27, 24)
TEXT = (232, 237, 233)
SUB = (169, 179, 170)
MUTED = (139, 149, 140)
LINE = (49, 58, 51)
GREEN = (111, 200, 127)
BLOCK = {"top": (50, 60, 53), "left": (33, 40, 35), "right": (25, 31, 27), "edge": (80, 94, 84)}
STAIR = ((70, False), (130, False), (190, True), (250, False))
LOGO = Path(__file__).resolve().parents[1] / "src/main/resources/static/img/csflow_icon.png"
SUBJECTS = ("arch", "os", "network", "ds", "algo", "db", "robot")
TABS = ("큰 그림", "작동 원리", "퀴즈")
CATEGORIES = {"algorithm": "알고리즘", "network": "네트워크", "web": "웹", "ros2": "ROS 2", "spring": "Spring Boot",
              "python": "Python", "java": "Java", "git": "Git", "postgresql": "PostgreSQL", "sqlite": "SQLite",
              "docker": "Docker", "ssh": "SSH"}


def font(name: str, size: int) -> ImageFont.FreeTypeFont:
    """글꼴 파일을 크기에 맞춰 연다."""
    return ImageFont.truetype(str(FONT_DIR / name), size)


def noto(size: int, weight: int = 400) -> ImageFont.FreeTypeFont:
    """사이트 본문 글꼴인 Noto Sans KR 가변 글꼴을 굵기에 맞춰 연다."""
    fnt = font("NotoSansKR-VF.ttf", size)
    fnt.set_variation_by_axes([weight])
    return fnt


def fetch(path: str) -> str:
    """운영 사이트 페이지를 문자열로 받는다."""
    req = urllib.request.Request(BASE + path, headers=HEADERS)
    return urllib.request.urlopen(req, timeout=30).read().decode("utf-8")


def hex_to_rgb(value: str) -> tuple[int, int, int]:
    """#rrggbb 문자열을 (r, g, b)로 바꾼다."""
    value = value.lstrip("#")
    return int(value[0:2], 16), int(value[2:4], 16), int(value[4:6], 16)


def first(pattern: str, text: str, flags: int = re.S) -> str:
    """정규식 첫 일치의 첫 그룹을 HTML 엔티티를 풀어서 돌려준다. 없으면 빈 문자열."""
    m = re.search(pattern, text, flags)
    return html.unescape(m.group(1)).strip() if m else ""


def wrap(draw: ImageDraw.ImageDraw, text: str, fnt: ImageFont.FreeTypeFont, width: int, max_lines: int) -> list[str]:
    """너비에 맞춰 단어 단위로 줄을 나눈다. 단어 하나가 너비보다 길면 글자 단위로 자르고, 줄이 넘치면 마지막 줄 끝을 …로 줄인다."""
    lines: list[str] = []
    line = ""
    for word in text.split(" "):
        candidate = (line + " " + word).strip()
        if draw.textlength(candidate, font=fnt) <= width:
            line = candidate
            continue
        if line:
            lines.append(line)
        line = ""
        for ch in word:
            if draw.textlength(line + ch, font=fnt) > width and line:
                lines.append(line)
                line = ch
            else:
                line += ch
    if line:
        lines.append(line)
    if len(lines) > max_lines:
        lines = lines[:max_lines]
        while draw.textlength(lines[-1] + "…", font=fnt) > width:
            lines[-1] = lines[-1][:-1]
        lines[-1] += "…"
    return lines


def fit_title(draw: ImageDraw.ImageDraw, title: str, sizes: tuple[int, ...], max_lines: int,
              width: int) -> tuple[ImageFont.FreeTypeFont, list[str]]:
    """제목이 max_lines 안에 들어가는 가장 큰 글자 크기를 고른다. 전부 넘치면 가장 작은 크기로 줄인다."""
    for size in sizes:
        fnt = noto(size, 700)
        lines = wrap(draw, title, fnt, width, 99)
        if len(lines) <= max_lines:
            narrow = width
            while len(lines) > 1 and narrow > width // 2:
                tighter = wrap(draw, title, fnt, narrow - 12, 99)
                if len(tighter) != len(lines):
                    break
                narrow -= 12
                lines = tighter
            return fnt, lines
    fnt = noto(sizes[-1], 700)
    return fnt, wrap(draw, title, fnt, width, max_lines)


def shade(color: tuple[int, int, int], factor: float) -> tuple[int, int, int]:
    """색의 밝기를 factor배로 줄인다."""
    return tuple(int(c * factor) for c in color)


def draw_block(draw: ImageDraw.ImageDraw, cx: int, ground: int, height: int, colors: dict, scale: int = 1) -> None:
    """바닥 마름모 중심이 (cx, ground)인 2.5D 블록을 그린다. 폭 168, 윗면 높이 84의 2:1 아이소메트릭이고 scale배로 키운다."""
    hw, hh = 84 * scale, 42 * scale
    n, e, s, w = (cx, ground - hh), (cx + hw, ground), (cx, ground + hh), (cx - hw, ground)
    up = lambda p: (p[0], p[1] - height)
    edge = colors["edge"]
    draw.polygon([w, s, up(s), up(w)], fill=colors["left"], outline=edge)
    draw.polygon([s, e, up(e), up(s)], fill=colors["right"], outline=edge)
    draw.polygon([up(n), up(e), up(s), up(w)], fill=colors["top"], outline=edge)


def stair(img: Image.Image, accent: tuple[int, int, int]) -> Image.Image:
    """오른쪽 아래에서 솟는 블록 계단을 그린다. 단계 하나가 강조색이고 나머지는 중립색이다. 2배로 그려 줄여서 가장자리를 매끄럽게 한다."""
    big = img.resize((W * 2, H * 2), Image.Resampling.LANCZOS)
    draw = ImageDraw.Draw(big)
    hot = {"top": accent, "left": shade(accent, 0.7), "right": shade(accent, 0.5), "edge": shade(accent, 1.0)}
    for k, (height, current) in reversed(list(enumerate(STAIR))):
        cx, ground = 780 + k * 122, 660 - k * 61
        draw_block(draw, cx * 2, ground * 2, height * 2, hot if current else BLOCK, 2)
    return big.resize((W, H), Image.Resampling.LANCZOS)


def dot(draw: ImageDraw.ImageDraw, x: int, y: int, color: tuple[int, int, int]) -> None:
    """지름 14의 상태 점을 그린다."""
    draw.ellipse((x, y, x + 14, y + 14), fill=color)


def header(img: Image.Image, size: int = 48) -> ImageDraw.ImageDraw:
    """왼쪽 위에 로고와 워드마크를 놓고 그리기 도구를 돌려준다."""
    logo = Image.open(LOGO).convert("RGBA").resize((size, size), Image.Resampling.LANCZOS)
    img.paste(logo, (64, 48), logo)
    draw = ImageDraw.Draw(img)
    draw.text((64 + size + 16, 48 + size // 2), "CS Flow", font=noto(32, 700), fill=TEXT, anchor="lm")
    return draw


def render_home() -> Image.Image:
    """사이트 대표 카드를 그린다. 이름, 한 줄 소개, 다루는 과목, 주소를 왼쪽에 놓는다."""
    img = stair(Image.new("RGB", (W, H), BG), GREEN)
    draw = header(img)
    draw.text((64, 188), "CS", font=noto(112, 800), fill=TEXT)
    draw.text((64 + draw.textlength("CS ", font=noto(112, 800)), 188), "Flow", font=noto(112, 800), fill=GREEN)
    draw.text((64, 346), "눌러 보며 이해하는", font=noto(44, 700), fill=TEXT)
    draw.text((64, 402), "CS 전공 지식", font=noto(44, 700), fill=TEXT)
    draw.text((64, 478), "컴퓨터 구조 · 운영체제 · 네트워크", font=noto(26), fill=SUB)
    draw.text((64, 516), "자료구조 · 알고리즘 · 데이터베이스", font=noto(26), fill=SUB)
    draw.text((64, 568), "csflow.kr", font=font("consola.ttf", 30), fill=MUTED)
    return img


def render(kind: str, label: str, title: str, accent: tuple[int, int, int], message: str = "") -> Image.Image:
    """카드 한 장을 그린다. topic · subject · list는 오른쪽에 블록 계단을, error는 에러 메시지 상자를 둔다."""
    error = kind == "error"
    img = Image.new("RGB", (W, H), BG) if error else stair(Image.new("RGB", (W, H), BG), accent)
    draw = header(img)

    label_font = noto(26, 500)
    if error:
        draw.text((W - 64, 72), label, font=label_font, fill=SUB, anchor="rm")
        dot(draw, int(W - 64 - draw.textlength(label, font=label_font)) - 26, 65, accent)
    else:
        dot(draw, 64, 189, accent)
        draw.text((90, 196), label, font=label_font, fill=SUB, anchor="lm")

    sizes = (60, 52, 46) if error else (72, 62, 52)
    title_font, lines = fit_title(draw, title, sizes, 3 if kind == "topic" else 2, W - 128 if error else 600)
    line_h = int(title_font.size * 1.3)
    y = 140 if error else 232
    for line in lines:
        draw.text((64, y), line, font=title_font, fill=TEXT)
        y += line_h

    if kind in ("subject", "list") and message:
        draw.text((64, y + 8), message, font=noto(30), fill=SUB)

    if error:
        mono = font("consola.ttf" if message.isascii() else "malgun.ttf", 30)
        msg_lines = wrap(draw, message, mono, W - 128 - 56, 2)
        top = y + 36
        height = 40 + 42 * len(msg_lines)
        draw.rounded_rectangle((64, top, W - 64, top + height), radius=12, fill=SURFACE, outline=LINE, width=1)
        for i, line in enumerate(msg_lines):
            draw.text((92, top + 22 + 42 * i), line, font=mono, fill=(240, 170, 100))

    domain = font("consola.ttf", 30)
    draw.text((64, 568), "csflow.kr", font=domain, fill=MUTED)
    if kind == "topic":
        draw.text((64 + draw.textlength("csflow.kr", font=domain) + 32, 570), " · ".join(TABS), font=noto(24), fill=MUTED)
    elif error:
        draw.text((W - 64, 570), "직접 재현해 확인한 에러 사전", font=noto(24), fill=MUTED, anchor="ra")
    return img


def save(img: Image.Image, path: Path) -> None:
    """팔레트로 줄여 PNG로 저장한다."""
    path.parent.mkdir(parents=True, exist_ok=True)
    img.quantize(colors=256, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.FLOYDSTEINBERG).save(path, optimize=True)


def sitemap_paths() -> list[str]:
    """sitemap의 경로 목록을 읽는다. 에지 캐시를 피하려고 쿼리를 붙인다."""
    xml = fetch("/sitemap.xml?og=" + str(os.getpid()))
    ns = {"s": "http://www.sitemaps.org/schemas/sitemap/0.9"}
    locs = [e.text for e in ET.fromstring(xml).findall("s:url/s:loc", ns)]
    return [urllib.parse.urlparse(u).path for u in locs]


def make_lists(paths: list[str], accents: dict, names: dict) -> tuple[int, int, list[str]]:
    """과목 홈, 에러 사전 목록, 에러 분류 페이지의 카드를 만든다. (생성, 건너뜀, 실패 목록)을 돌려준다."""
    teal = GREEN
    topic_counts: dict[str, int] = {}
    error_count = 0
    categories: list[str] = []
    for path in paths:
        parts = [p for p in path.split("/") if p]
        if len(parts) == 2 and parts[0] in accents:
            topic_counts[parts[0]] = topic_counts.get(parts[0], 0) + 1
        elif len(parts) == 2 and parts[0] == "errors" and parts[1] != "category":
            error_count += 1
        elif len(parts) == 3 and parts[:2] == ["errors", "category"]:
            categories.append(parts[2])

    jobs = [(g + "/_index", "subject", "과목", names[g], "토픽 %d개 · 시각화 · 퀴즈" % topic_counts.get(g, 0), accents[g], "/" + g)
            for g in SUBJECTS if g in accents]
    jobs.append(("errors/_index", "list", "에러 사전", "에러 메시지 사전",
                 "직접 재현해 확인한 에러 %d개" % error_count, teal, "/errors"))
    for c in categories:
        label = CATEGORIES.get(c, c)
        jobs.append(("errors/_category-" + c, "list", "에러 사전 · " + label, label + " 에러 메시지 모음", "", teal, "/errors/category/" + c))

    made = skipped = 0
    failed: list[str] = []
    for rel, kind, label, title, sub, accent, path in jobs:
        target = OUT / (rel + ".png")
        if target.exists() and not FORCE:
            skipped += 1
            continue
        try:
            if kind == "list" and not sub:
                count = first(r"(\d+)\s*</span>\s*개 항목", fetch(path))
                sub = "직접 재현해 확인한 에러 %s개" % (count or "")
            save(render(kind, label, title, accent, sub), target)
            made += 1
        except Exception as e:
            failed.append(path + " " + str(e))
    return made, skipped, failed


def main() -> int:
    """sitemap의 토픽과 에러 항목, 과목 · 에러 목록 페이지마다 카드를 만든다. 실패가 있으면 종료 코드 1."""
    accents = {}
    names = {}
    for sub in SUBJECTS:
        try:
            page = fetch("/" + sub)
        except Exception:
            continue
        accents[sub] = hex_to_rgb(first(r"--subject-raw: ?(#[0-9a-fA-F]{6})", page))
        names[sub] = first(r'<h1 class="subject-hero__title">(.*?)</h1>', page)

    home = OUT.parent / "og_image.png"
    if FORCE or not home.exists():
        save(render_home(), home)
    paths = sitemap_paths()
    made, skipped, failed = make_lists(paths, accents, names)
    for path in paths:
        parts = [p for p in path.split("/") if p]
        if len(parts) != 2:
            continue
        group, slug = parts
        if group == "errors" and slug == "category":
            continue
        is_error = group == "errors"
        if not is_error and group not in accents:
            continue
        target = OUT / group / (slug + ".png")
        if target.exists() and not FORCE:
            skipped += 1
            continue
        try:
            page = fetch(path)
            title = first(r'<h1 class="topic-hero__title">(.*?)</h1>', page)
            if is_error:
                message = first(r'<pre class="errdict__message">(.*?)</pre>', page).splitlines()[0]
                category = first(r'topic-hero__slug">에러 사전 · ([^<]*)', page)
                img = render("error", "에러 사전 · " + CATEGORIES.get(category, category), title, GREEN, message)
            else:
                img = render("topic", names[group], title, accents[group])
            save(img, target)
            made += 1
        except Exception as e:
            failed.append(path + " " + str(e))

    print("생성 %d, 건너뜀 %d, 실패 %d" % (made, skipped, len(failed)))
    for f in failed:
        print("  실패:", f)
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())