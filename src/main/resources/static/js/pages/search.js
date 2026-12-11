/**
 * 목록 실시간 검색
 *
 * 과목 홈 · 전체 검색 · 에러 사전 목록에서 입력이 멈추면 결과 영역만 받아 와 바꾼다.
 * 서버가 꺼져 Cloudflare 스냅샷(X-Served-By)이 응답하면 브라우저에서 직접 거른다.
 * 과목 홈 · 에러 사전은 스냅샷에 든 카드 전체를, 전체 검색은 /data/search.json 을 거른다.
 */
(function () {
    'use strict';

    var form  = document.querySelector('.topic-filter__form');
    var input = form ? form.querySelector('input[name="q"]') : null;
    if (!form || !input || !document.getElementById('topic-results')) return;

    var DELAY_MS   = 300;
    var MAX_LENGTH = 50;
    var INDEX_URL  = '/data/search.json';
    var ARROW_SVG  = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"'
        + ' stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"/>'
        + '<polyline points="12 5 19 12 12 19"/></svg>';
    var EMPTY_SVG  = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"'
        + ' stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/>'
        + '<line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>';
    var timer      = null;
    var controller = null;
    var notified   = false;
    var index      = null;

    /* ===================== URL ===================== */
    /**
     * 검색 폼의 값으로 요청 주소를 만든다. 빈 값은 뺀다.
     *
     * @returns 폼의 action 에 질의 글을 붙인 주소
     */
    function buildUrl() {
        var params = new URLSearchParams();
        new FormData(form).forEach(function (value, key) {
            var v = String(value).trim();
            if (v) params.set(key, v);
        });
        var qs = params.toString();
        return form.getAttribute('action') + (qs ? '?' + qs : '');
    }

    /* ===================== 교체 ===================== */
    /**
     * 지금 화면의 요소를 받아 온 문서의 같은 요소로 바꾼다. 어느 쪽에든 없으면 그대로 둔다.
     *
     * @param doc 받아 온 문서
     * @param selector 바꿀 요소의 선택자
     */
    function swap(doc, selector) {
        var cur  = document.querySelector(selector);
        var next = doc.querySelector(selector);
        if (cur && next) cur.replaceWith(document.importNode(next, true));
    }

    /**
     * 받아 온 문서의 결과 영역으로 화면과 주소를 바꾼다.
     *
     * @param doc 결과가 든 문서
     * @param url 요청 주소
     */
    function apply(doc, url) {
        swap(doc, '#topic-results');
        swap(doc, '.subject-hero__count');
        document.title = doc.title;
        history.replaceState(null, '', url);
        notified = false;
    }

    /**
     * 결과를 불러오지 못했다고 한 번만 알린다.
     */
    function notify() {
        if (notified) return;
        notified = true;
        window.CsFlow.showToast('지금은 검색 결과를 불러올 수 없습니다. 잠시 후 다시 시도해 주세요');
    }

    /* ===================== 정적 검색 ===================== */
    /**
     * 서버와 같은 규칙으로 검색어를 정리한다. 앞뒤 공백을 지우고 50자로 자른 뒤 소문자로 바꾸고 공백을 뺀다.
     *
     * @param value 검색어
     * @returns 정리한 검색어, 비면 빈 문자열
     */
    function normalize(value) {
        return String(value || '').trim().slice(0, MAX_LENGTH).toLowerCase().replace(/\s+/g, '');
    }

    /**
     * 글에 정리한 검색어가 들어 있는지 본다. 글도 소문자로 바꾸고 공백을 뺀 뒤 비교한다.
     *
     * @param text 검색 대상 글
     * @param query normalize 로 정리한 검색어
     * @returns 부분 일치하면 true
     */
    function contains(text, query) {
        return String(text || '').toLowerCase().replace(/\s+/g, '').indexOf(query) >= 0;
    }

    /**
     * 영문 slug 에 검색어가 들어 있는지 본다. 붙임표를 뺀 모양도 같이 본다.
     *
     * @param slug 토픽 slug
     * @param query normalize 로 정리한 검색어
     * @returns 부분 일치하면 true
     */
    function slugContains(slug, query) {
        return contains(slug, query) || contains(String(slug || '').replace(/-/g, ''), query);
    }

    /**
     * HTML 에 넣을 글자를 이스케이프한다.
     *
     * @param value 글자
     * @returns 이스케이프한 글자
     */
    function esc(value) {
        return String(value).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\'': '&#39;' }[c];
        });
    }

    /**
     * 전체 검색용 토픽 목록을 한 번만 받아 온다.
     *
     * @returns 토픽 목록 Promise
     */
    function loadIndex() {
        if (!index) {
            index = fetch(INDEX_URL).then(function (res) {
                if (!res.ok) throw new Error('HTTP ' + res.status);
                return res.json();
            });
            index.catch(function () {
                index = null;
            });
        }
        return index;
    }

    /**
     * 전체 검색 결과 카드 하나를 만든다. 템플릿(search/search.html)의 카드와 같은 모양이다.
     *
     * @param t 토픽 항목
     * @param i 결과 안의 순서
     * @returns 카드 HTML
     */
    function searchCard(t, i) {
        var tags = t.tags.length ? '<div class="topic-card__tags">' + t.tags.map(function (tag) {
            return '<span class="topic-card__tag">' + esc(tag) + '</span>';
        }).join('') + '</div>' : '';
        return '<a href="/' + esc(t.subjectSlug) + '/' + esc(t.slug) + '" class="topic-card"'
            + ' style="--subject-accent: ' + esc(t.colorAccent) + '; --card-index: ' + i + '">'
            + '<div class="topic-card__number topic-card__number--slug"><span>'
            + esc(t.subjectSlug) + '</span></div>'
            + '<div class="topic-card__body">'
            + '<p class="topic-card__subject">' + esc(t.subjectName) + '</p>'
            + '<h3 class="topic-card__title">' + esc(t.title) + '</h3>' + tags
            + '<div class="topic-card__stats">'
            + '<span class="topic-card__stat">조회 ' + t.viewCount + '</span> '
            + (t.likeCount > 0
                ? '<span class="topic-card__stat">좋아요 ' + t.likeCount + '</span>' : '')
            + '</div></div>'
            + '<div class="topic-card__arrow">' + ARROW_SVG + '</div></a>';
    }

    /**
     * 결과가 없을 때의 안내를 만든다.
     *
     * @param text 안내 문구
     * @returns 안내 HTML
     */
    function emptyBlock(text) {
        return '<div class="topic-empty"><div class="topic-empty__icon">' + EMPTY_SVG + '</div>'
            + '<p class="topic-empty__text">' + text + '</p>'
            + '<p class="topic-empty__sub">다른 검색어로 찾아보거나 과목별로 둘러보세요.</p>'
            + '<a href="/" class="btn btn--ghost">홈으로 돌아가기</a></div>';
    }

    /**
     * 전체 검색 결과를 토픽 목록에서 걸러 문서의 결과 영역과 건수에 채운다. 페이지는 나누지 않는다.
     *
     * @param doc 채울 문서
     * @param query 정리한 검색어
     * @returns 완료 Promise
     */
    function fillSearch(doc, query) {
        return loadIndex().then(function (items) {
            var hits = items.filter(function (t) {
                return contains(t.title, query) || slugContains(t.slug, query)
                    || t.tags.concat(t.searchTerms || []).some(function (word) {
                        return contains(word, query);
                    });
            });
            doc.getElementById('topic-results').innerHTML = hits.length
                ? '<div class="topic-grid">' + hits.map(searchCard).join('') + '</div>'
                : emptyBlock('검색 결과가 없습니다.');
            setCount(doc, hits.length);
        });
    }

    /**
     * 위쪽 건수 줄을 검색 결과 수로 바꾼다.
     *
     * @param doc 채울 문서
     * @param total 결과 수
     */
    function setCount(doc, total) {
        var count = doc.querySelector('.subject-hero__count');
        if (count) count.innerHTML = '<span>' + total + '</span>개 검색 결과';
    }

    /**
     * 카드가 조건에 맞는지 본다. 과목 홈 카드는 제목 · 태그, 에러 사전 카드는 메시지 · 제목 · 분류로 본다.
     *
     * @param card 카드 요소
     * @param query 정리한 검색어
     * @param tag 태그 필터, 없으면 null
     * @returns 맞으면 true
     */
    function cardMatches(card, query, tag) {
        var title = card.querySelector('.topic-card__title');
        title = title ? title.textContent : '';
        if (card.hasAttribute('data-category')) {
            var message = card.querySelector('.errdict-card__message');
            return !query || contains(message ? message.textContent : '', query)
                || contains(title, query) || contains(card.getAttribute('data-category'), query);
        }
        var tags = (card.getAttribute('data-tags') || '').split('|').filter(Boolean);
        if (tag && tags.indexOf(tag) < 0) return false;
        var slug = (card.getAttribute('href') || '').split('/').pop();
        if (!query || contains(title, query) || slugContains(slug, query)) return true;
        var terms = (card.getAttribute('data-terms') || '').split('|');
        return tags.concat(terms).some(function (word) {
            return contains(word, query);
        });
    }

    /**
     * 걸러진 결과의 요약 줄을 결과 영역 맨 위에 넣는다. 템플릿의 요약 줄과 같은 모양이다.
     *
     * @param doc 채울 문서
     * @param results 결과 영역
     * @param q 사용자가 넣은 검색어
     * @param tag 태그 필터
     * @param total 결과 수
     */
    function addSummary(doc, results, q, tag, total) {
        var meta = results.querySelector('.topic-filter__meta');
        if (!meta) {
            meta = doc.createElement('div');
            meta.className = 'topic-filter__meta';
            results.insertBefore(meta, results.firstChild);
        }
        var old = meta.querySelector('.topic-filter__summary');
        if (old) old.remove();
        var p = doc.createElement('p');
        p.className = 'topic-filter__summary';
        p.innerHTML = (q ? '"<span>' + esc(q) + '</span>" ' : '')
            + (tag ? '#<span>' + esc(tag) + '</span> ' : '')
            + '검색 결과 <span>' + total + '</span>개 <a href="' + esc(form.getAttribute('action'))
            + '" class="topic-filter__reset" rel="nofollow">필터 초기화</a>';
        meta.appendChild(p);
        [].forEach.call(meta.querySelectorAll('a.topic-filter__tag'), function (chip) {
            var href = new URL(chip.getAttribute('href'), location.origin);
            var chipTag = href.searchParams.get('tag');
            chip.classList.toggle('is-active', (chipTag || null) === (tag || null));
        });
    }

    /**
     * 스냅샷 문서에 든 카드 전체를 조건으로 걸러 남은 카드 번호를 다시 매긴다.
     *
     * @param doc 채울 문서
     * @param q 사용자가 넣은 검색어
     * @param tag 태그 필터
     */
    function filterCards(doc, q, tag) {
        var results = doc.getElementById('topic-results');
        var query = normalize(q);
        var kept = 0;
        [].forEach.call(results.querySelectorAll('.topic-grid > .topic-card'), function (card) {
            if (!cardMatches(card, query, tag)) {
                card.remove();
                return;
            }
            var num = card.querySelector('.topic-card__number span');
            if (num) num.textContent = kept < 9 ? '0' + (kept + 1) : String(kept + 1);
            card.style.setProperty('--card-index', kept);
            kept++;
        });
        addSummary(doc, results, q, tag, kept);
        setCount(doc, kept);
        if (kept) return;
        var grid = results.querySelector('.topic-grid');
        var sort = results.querySelector('.topic-list__sort');
        if (sort) sort.remove();
        if (grid) grid.outerHTML = emptyBlock('조건에 맞는 항목이 없습니다.');
    }

    /**
     * 서버 없이 문서의 결과 영역을 주소의 조건대로 채운다.
     *
     * @param doc 걸러지지 않은 결과가 든 문서
     * @param url 검색 주소
     * @returns 완료 Promise
     */
    function fillStatic(doc, url) {
        var params = new URL(url, location.origin).searchParams;
        var q = (params.get('q') || '').trim().slice(0, MAX_LENGTH);
        var tag = (params.get('tag') || '').trim().slice(0, MAX_LENGTH) || null;
        if (!doc.getElementById('topic-results')) return Promise.reject(new Error('no results'));
        if (form.getAttribute('action') === '/search') {
            return q ? fillSearch(doc, normalize(q)) : Promise.resolve();
        }
        filterCards(doc, q, tag);
        return Promise.resolve();
    }

    /**
     * 검색어 없는 원래 목록을 받아 와 정적으로 거른다. 서버 응답이 실패했을 때 쓴다.
     *
     * @param url 검색 주소
     */
    function runStatic(url) {
        fetch(form.getAttribute('action'), { headers: { 'Accept': 'text/html' } })
            .then(function (res) {
                if (!res.ok) throw new Error('HTTP ' + res.status);
                return res.text();
            })
            .then(function (html) {
                var doc = new DOMParser().parseFromString(html, 'text/html');
                return fillStatic(doc, url).then(function () {
                    apply(doc, url);
                });
            })
            .catch(notify);
    }

    /* ===================== 실행 ===================== */
    /**
     * 검색 결과를 받아 와 화면의 결과 영역과 주소를 바꾼다. 앞서 보낸 요청이 아직 있으면 취소한다.
     * 스냅샷이 응답했으면 받은 문서를 정적으로 거른 뒤 바꾼다.
     */
    function run() {
        var url = buildUrl();
        if (controller) controller.abort();
        controller = new AbortController();

        fetch(url, { signal: controller.signal, headers: { 'Accept': 'text/html' } })
            .then(function (res) {
                if (!res.ok) throw new Error('HTTP ' + res.status);
                var header = !!res.headers.get('X-Served-By');
                return res.text().then(function (html) {
                    var doc = new DOMParser().parseFromString(html, 'text/html');
                    var snapshot = header || unfiltered(doc, url);
                    return (snapshot ? fillStatic(doc, url) : Promise.resolve()).then(function () {
                        apply(doc, url);
                    });
                });
            })
            .catch(function (err) {
                if (err.name === 'AbortError') return;
                runStatic(url);
            });
    }

    /**
     * 주소에 검색 조건이 있는데 문서는 서버가 거르지 않은 화면(스냅샷)인지 본다.
     *
     * @param doc 문서
     * @param url 주소
     * @returns 정적으로 걸러야 하면 true
     */
    function unfiltered(doc, url) {
        var params = new URL(url, location.origin).searchParams;
        var hasCondition = (params.get('q') || '').trim() || (params.get('tag') || '').trim();
        var results = doc.getElementById('topic-results');
        return !!hasCondition && !!results && results.getAttribute('data-filtered') !== 'true';
    }

    /**
     * 처음 연 화면이 거르지 않은 스냅샷이면 주소의 조건대로 바로 거른다.
     */
    function filterOnLoad() {
        var url = location.pathname + location.search;
        if (!unfiltered(document, url)) return;
        input.value = (new URLSearchParams(location.search).get('q') || '').trim().slice(0, MAX_LENGTH);
        fillStatic(document, url).catch(notify);
    }

    /* ===================== 이벤트 ===================== */
    input.addEventListener('input', function () {
        clearTimeout(timer);
        timer = setTimeout(run, DELAY_MS);
    });

    form.addEventListener('submit', function (e) {
        e.preventDefault();
        clearTimeout(timer);
        run();
    });

    filterOnLoad();
})();