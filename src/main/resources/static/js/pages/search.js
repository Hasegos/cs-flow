/**
 * 목록 실시간 검색
 *
 * 과목 홈 · 전체 검색 · 에러 사전 목록에서 입력이 멈추면 결과 영역만 받아 와 바꾼다.
 */
(function () {
    'use strict';

    var form  = document.querySelector('.topic-filter__form');
    var input = form ? form.querySelector('input[name="q"]') : null;
    if (!form || !input || !document.getElementById('topic-results')) return;

    var DELAY_MS   = 300;
    var timer      = null;
    var controller = null;
    var notified   = false;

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
     * 검색 결과를 받아 와 화면의 결과 영역과 주소를 바꾼다. 앞서 보낸 요청이 아직 있으면 취소한다.
     */
    function run() {
        var url = buildUrl();
        if (controller) controller.abort();
        controller = new AbortController();

        fetch(url, { signal: controller.signal, headers: { 'Accept': 'text/html' } })
            .then(function (res) {
                if (!res.ok) throw new Error('HTTP ' + res.status);
                return res.text();
            })
            .then(function (html) {
                var doc = new DOMParser().parseFromString(html, 'text/html');
                swap(doc, '#topic-results');
                swap(doc, '.subject-hero__count');
                document.title = doc.title;
                history.replaceState(null, '', url);
                notified = false;
            })
            .catch(function (err) {
                if (err.name === 'AbortError' || notified) return;
                notified = true;
                window.CsFlow.showToast('지금은 검색 결과를 불러올 수 없습니다. 잠시 후 다시 시도해 주세요');
            });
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
})();