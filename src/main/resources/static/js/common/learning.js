/**
 * 학습 진행도 / 북마크
 */
(function () {
    'use strict';

    var storage = window.CsFlow && window.CsFlow.storage;
    if (!storage) return;

    var STORAGE_KEY = 'csflow-learn';
    var MAX_TOPICS  = 1000;
    var SLUG_RE     = /^[a-z0-9-]{1,100}$/;
    var SUBJECT_RE  = /^[a-z]+$/;

    /* ===================== 저장소 ===================== */
    /**
     * 토픽 슬러그 형식이 맞는지 본다.
     *
     * @param slug 검사할 값
     * @returns 형식이 맞으면 true
     */
    function isValidSlug(slug) {
        return typeof slug === 'string' && SLUG_RE.test(slug);
    }

    /**
     * 비어 있는 학습 기록을 만든다.
     *
     * @returns { v, last, topics }
     */
    function emptyData() {
        return { v: 1, last: null, topics: Object.create(null) };
    }

    /**
     * 저장소에서 읽은 값을 믿지 않고 걸러 낸다. 형식이 틀린 항목은 버리고 토픽은 MAX_TOPICS 개까지만 남긴다.
     *
     * @param raw 저장소에서 읽은 값
     * @returns 걸러 낸 학습 기록
     */
    function sanitize(raw) {
        var out = emptyData();
        if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
        if (isValidSlug(raw.last)) out.last = raw.last;

        var src = raw.topics;
        if (!src || typeof src !== 'object' || Array.isArray(src)) return out;

        var keys = Object.keys(src);
        var kept = 0;
        for (var i = 0; i < keys.length && kept < MAX_TOPICS; i++) {
            var slug = keys[i];
            var rec  = src[slug];
            if (!isValidSlug(slug) || !rec || typeof rec !== 'object') continue;
            if (rec.st !== 'progress' && rec.st !== 'done') continue;
            out.topics[slug] = {
                st: rec.st,
                bm: rec.bm === true,
                t : (typeof rec.t === 'number' && isFinite(rec.t)) ? rec.t : 0
            };
            kept++;
        }
        return out;
    }

    var available = storage.available;

    /**
     * 저장된 학습 기록을 읽는다.
     *
     * @returns 걸러 낸 학습 기록
     */
    function read() {
        return sanitize(storage.getJSON(STORAGE_KEY));
    }

    /**
     * 학습 기록을 저장한다.
     *
     * @param data 저장할 학습 기록
     */
    function write(data) {
        storage.setJSON(STORAGE_KEY, data);
    }

    /**
     * 저장된 학습 기록을 모두 지운다.
     */
    function clear() {
        storage.remove(STORAGE_KEY);
    }

    /**
     * 페이지에 실린 토픽 목록을 읽는다. 형식이 틀린 항목은 뺀다.
     *
     * @returns 토픽 배열. 없거나 깨졌으면 빈 배열
     */
    function loadTopicIndex() {
        var holder = document.getElementById('topic-index');
        if (!holder) return [];
        var list;
        try {
            list = JSON.parse(holder.getAttribute('data-topics') || '[]');
        } catch (e) {
            return [];
        }
        if (!Array.isArray(list)) return [];
        return list.filter(function (t) {
            return t && isValidSlug(t.slug) && typeof t.title === 'string'
                && typeof t.subjectSlug === 'string' && SUBJECT_RE.test(t.subjectSlug);
        });
    }

    /* ===================== 공용 헬퍼 ===================== */
    window.CsFlow = window.CsFlow || {};
    window.CsFlow.learning = {
        available  : available,
        isValidSlug: isValidSlug,
        sanitize   : sanitize,
        read       : read,
        write      : write,
        clear      : clear,
        loadTopicIndex: loadTopicIndex
    };

    /* ===================== 왼쪽 목차 진행 표시 ===================== */
    /**
     * 왼쪽 목차의 토픽마다 북마크 · 완료 · 학습 중 표시를 붙이고 읽어 줄 라벨을 단다.
     */
    (function markSidebar() {
        var list = document.getElementById('sideNavList');
        if (!list || !available) return;

        var items = list.querySelectorAll('.side-nav__item');
        if (items.length === 0) return;

        var topics = read().topics;
        var done = 0;
        var doing = 0;

        for (var i = 0; i < items.length; i++) {
            var item = items[i];
            var rec  = topics[item.getAttribute('data-key')];
            if (!rec) continue;

            var marks = [];
            if (rec.bm) marks.push('\u2605');
            if (rec.st === 'done') {
                marks.push('\u2713');
                done++;
            }
            else {
                marks.push('\u25D7');
                doing++;
            }

            item.setAttribute('data-state', rec.st);
            if (rec.bm) item.setAttribute('data-bm', '1');

            var link = item.querySelector('.side-nav__link');
            if (!link) continue;

            var state = document.createElement('span');
            state.className = 'side-nav__state';
            state.setAttribute('aria-hidden', 'true');
            state.textContent = marks.join('');
            link.appendChild(state);

            var label = [];
            if (rec.st === 'done') label.push('학습 완료');
            else label.push('학습 중');
            if (rec.bm) label.push('북마크');
            link.setAttribute('title', label.join(' · '));
        }

        if (done + doing === 0) return;

        var box  = document.getElementById('sideNavProgress');
        var fill = document.getElementById('sideNavProgressFill');
        var text = document.getElementById('sideNavProgressText');
        if (!box || !fill || !text) return;

        var pct = Math.round((done / items.length) * 100);
        fill.style.width = pct + '%';
        text.textContent = done + '/' + items.length;
        box.setAttribute('title', '학습 완료 ' + done + '개, 학습 중 ' + doing + '개');
        box.hidden = false;
    })();

    /* ===================== 토픽 페이지 ===================== */
    var likeBtn = document.querySelector('.topic-like');
    if (!available || !likeBtn) return;

    var topicSlug = likeBtn.getAttribute('data-topic-slug');
    if (!isValidSlug(topicSlug)) return;

    /**
     * 이 토픽의 기록을 고쳐 저장한다. 마지막으로 본 토픽도 이 토픽으로 바꾼다.
     *
     * @param mutator 기록을 받아 직접 고치는 함수
     * @returns 고친 기록
     */
    function update(mutator) {
        var data = read();
        var rec  = data.topics[topicSlug] || { st: 'progress', bm: false, t: 0 };
        mutator(rec);
        data.topics[topicSlug] = rec;
        data.last = topicSlug;
        write(data);
        return rec;
    }

    /**
     * 퀴즈를 모두 맞혔는지 본다.
     *
     * @returns 퀴즈가 있고 모두 맞혔으면 true
     */
    function quizAllCorrect() {
        var quiz = window.CsFlow.quiz;
        return !!quiz && quiz.isAllCorrect();
    }

    /* ===================== 버튼 ===================== */
    var SVG_NS = 'http://www.w3.org/2000/svg';

    /**
     * 북마크 아이콘 SVG 를 만든다.
     *
     * @returns 만든 SVG 요소
     */
    function bookmarkIcon() {
        var svg = document.createElementNS(SVG_NS, 'svg');
        svg.setAttribute('viewBox', '0 0 24 24');
        svg.setAttribute('fill', 'none');
        svg.setAttribute('stroke', 'currentColor');
        svg.setAttribute('stroke-width', '2');
        svg.setAttribute('stroke-linecap', 'round');
        svg.setAttribute('stroke-linejoin', 'round');
        svg.setAttribute('class', 'topic-bookmark__icon');
        var path = document.createElementNS(SVG_NS, 'path');
        path.setAttribute('d', 'M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z');
        svg.appendChild(path);
        return svg;
    }

    var group = document.createElement('span');
    group.className = 'topic-learn';

    var bookmarkBtn = document.createElement('button');
    bookmarkBtn.type = 'button';
    bookmarkBtn.className = 'topic-bookmark';
    bookmarkBtn.appendChild(bookmarkIcon());

    var progressBtn = document.createElement('button');
    progressBtn.type = 'button';
    progressBtn.className = 'topic-progress';

    group.appendChild(bookmarkBtn);
    group.appendChild(progressBtn);
    likeBtn.insertAdjacentElement('afterend', group);

    /**
     * 기록에 맞춰 북마크 · 진행 단추의 모양과 라벨을 바꾼다.
     *
     * @param rec 이 토픽의 기록
     */
    function render(rec) {
        var bookmarked = rec.bm === true;
        var done       = rec.st === 'done';
        var bmLabel    = bookmarked ? '북마크 해제' : '북마크';
        bookmarkBtn.classList.toggle('topic-bookmark--active', bookmarked);
        bookmarkBtn.setAttribute('aria-pressed', String(bookmarked));
        bookmarkBtn.setAttribute('aria-label', bmLabel);
        bookmarkBtn.title = bmLabel;
        progressBtn.classList.toggle('topic-progress--done', done);
        progressBtn.setAttribute('aria-pressed', String(done));
        progressBtn.textContent = done ? '✓ 학습 완료' : '학습 완료하기';
    }

    /* ===================== 이벤트 ===================== */
    render(update(function (r) {
        r.t = Date.now();
        if (r.st !== 'done' && quizAllCorrect()) r.st = 'done';
    }));

    bookmarkBtn.addEventListener('click', function () {
        render(update(function (r) {
            r.bm = !r.bm;
        }));
    });

    progressBtn.addEventListener('click', function () {
        render(update(function (r) {
            r.st = r.st === 'done' ? 'progress' : 'done';
        }));
    });

    document.addEventListener('csflow:quiz-all-correct', function () {
        var current = read().topics[topicSlug];
        if (current && current.st === 'done') return;
        render(update(function (r) {
            r.st = 'done';
        }));
        window.CsFlow.showToast('학습 완료로 표시했습니다');
    });
})();