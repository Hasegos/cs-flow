/**
 * 홈 "이어서 학습하기" 와 첫 화면 시각화 자동 재생
 */
(function () {
    'use strict';

    var learning = window.CsFlow && window.CsFlow.learning;
    var box      = document.getElementById('continue-learning');

    /**
     * 과목 카드에서 과목 이름을 찾는다.
     *
     * @param slug 과목 슬러그
     * @returns 과목 이름. 카드에 없으면 슬러그 그대로
     */
    function subjectName(slug) {
        var selector = '.subject-card[data-slug="' + slug + '"] .subject-card__name';
        var el = document.querySelector(selector);
        return el ? el.textContent.trim() : slug;
    }

    /**
     * 마지막으로 보던 토픽을 띄운다.
     *
     * @returns 띄웠으면 true, 볼 기록이 없으면 false
     */
    function showContinue() {
        if (!learning || !learning.available || !box) return false;

        var data = learning.read();
        if (!data.last) return false;

        var topicIndex = learning.loadTopicIndex();
        var topic = null;
        for (var i = 0; i < topicIndex.length; i++) {
            if (topicIndex[i].slug === data.last) {
                topic = topicIndex[i];
                break;
            }
        }
        if (!topic) return false;

        var rec      = data.topics[topic.slug];
        var statusEl = document.getElementById('continue-status');

        document.getElementById('continue-link').href = '/' + topic.subjectSlug + '/' + topic.slug;
        document.getElementById('continue-subject').textContent = subjectName(topic.subjectSlug);
        document.getElementById('continue-title').textContent = topic.title;

        if (rec) {
            var done = rec.st === 'done';
            statusEl.textContent = done ? '✓ 완료' : '학습 중';
            statusEl.classList.toggle('hero__continue-status--done', done);
        } else {
            statusEl.hidden = true;
        }

        box.hidden = false;
        return true;
    }

    showContinue();

    var heroPlay = document.querySelector('.hero__viz [aria-label="재생"]');
    var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (heroPlay && !still) heroPlay.click();
})();
