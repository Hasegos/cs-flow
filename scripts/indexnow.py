"""배포로 바뀐 토픽 · 에러 사전 페이지 주소를 IndexNow(Bing · Naver · Yandex 등)에 알린다.

사용법: git diff --name-only HEAD^1 HEAD | python scripts/indexnow.py
바뀐 파일 목록에서 콘텐츠 JSON 과 토픽 템플릿만 골라 페이지 주소로 바꾼다. 비공개 토픽과 검증 전 에러 항목은 뺀다.
키 파일은 src/main/resources/static/{KEY}.txt 로 사이트 루트에 공개돼 있어야 한다.
알림이 실패해도 배포는 이미 끝났으므로 경고만 남기고 종료 코드 0 으로 끝낸다.
"""
import glob
import json
import re
import sys
import urllib.request

HOST = "csflow.kr"
KEY = "907909c1eab6819926877f037487d5f2"
ENDPOINT = "https://api.indexnow.org/indexnow"
CONTENT_RE = re.compile(r"^src/main/resources/content/([a-z]+)/[^/]+/([a-z0-9-]+)\.json$")
TEMPLATE_RE = re.compile(r"^src/main/resources/templates/topics/([a-z]+)/[^/]+/([a-z0-9-]+)\.html$")


def page_url(subject, slug):
    """과목과 slug 로 공개 페이지 주소를 만든다. 공개되지 않은 항목이면 None 을 돌려준다."""
    found = glob.glob(f"src/main/resources/content/{subject}/*/{slug}.json")
    if not found:
        return None
    data = json.load(open(found[0], encoding="utf-8"))
    if subject == "errors":
        return f"https://{HOST}/errors/{slug}" if data.get("verified") else None
    return f"https://{HOST}/{subject}/{slug}" if data.get("published") else None


def main():
    urls = set()
    for line in sys.stdin:
        match = CONTENT_RE.match(line.strip()) or TEMPLATE_RE.match(line.strip())
        if match:
            url = page_url(*match.groups())
            if url:
                urls.add(url)
    if not urls:
        print("IndexNow: 알릴 페이지 없음")
        return
    body = json.dumps({
        "host": HOST,
        "key": KEY,
        "keyLocation": f"https://{HOST}/{KEY}.txt",
        "urlList": sorted(urls),
    }).encode("utf-8")
    request = urllib.request.Request(ENDPOINT, data=body,
                                     headers={"Content-Type": "application/json; charset=utf-8"})
    try:
        with urllib.request.urlopen(request, timeout=30) as response:
            print(f"IndexNow: {len(urls)}개 알림, 응답 {response.status}")
    except Exception as e:
        print(f"::warning::IndexNow 알림 실패 ({len(urls)}개): {e}")


if __name__ == "__main__":
    main()