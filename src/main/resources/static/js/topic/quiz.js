/**
 * 토픽 퀴즈 탭
 */
(function () {
    'use strict';

    var section = document.querySelector('.quiz-section');
    var storage = window.CsFlow && window.CsFlow.storage;
    if (!section || !storage) return;

    var topicSlug = section.getAttribute('data-topic-slug');
    var STORAGE_KEY = 'csflow-quiz-' + topicSlug;

    var questions = section.querySelectorAll('.quiz-question');
    var state = {};

    /**
     * 저장된 풀이 기록을 읽는다.
     *
     * @returns 문제 ID → 기록. 없거나 깨졌으면 빈 객체
     */
    function loadState() {
        var map = storage.getJSON(STORAGE_KEY);
        return (map && typeof map === 'object' && !Array.isArray(map)) ? map : {};
    }

    /**
     * 풀이 한 번을 기록하고 저장한다.
     *
     * @param questionId 문제 ID
     * @param selected 고른 보기
     * @param correct 맞았는지
     * @param attempt 몇 번째 시도인지
     */
    function saveAttempt(questionId, selected, correct, attempt) {
        state[questionId] = { selected: selected, correct: correct, attempt: attempt };
        storage.setJSON(STORAGE_KEY, state);
    }

    /**
     * 저장된 기록대로 문제의 보기 표시와 힌트 · 해설을 되살린다.
     *
     * @param question 문제 요소
     */
    function restoreQuestion(question) {
        var questionId = question.getAttribute('data-question-id');
        var record = state[questionId];
        if (!record) return;

        setOptionsDisabled(question, true);
        var opts = question.querySelectorAll('.quiz-option');
        for (var i = 0; i < opts.length; i++) {
            if (opts[i].getAttribute('data-option') === record.selected) {
                opts[i].classList.add(record.correct ? 'quiz-option--correct'
                    : 'quiz-option--wrong');
            }
        }

        if (record.correct || record.attempt > 1) {
            showBlock(question, 'quiz-question__explanation');
        } else {
            showBlock(question, 'quiz-question__hint');
        }
        showBlock(question, 'quiz-question__retry');
    }

    /**
     * 문제의 보기를 모두 켜거나 끈다.
     *
     * @param question 문제 요소
     * @param disabled true 면 끈다
     */
    function setOptionsDisabled(question, disabled) {
        var opts = question.querySelectorAll('.quiz-option');
        for (var i = 0; i < opts.length; i++) opts[i].disabled = disabled;
    }

    /**
     * 문제 안의 덩어리(힌트 · 해설 · 다시 풀기)를 보이게 한다.
     *
     * @param question 문제 요소
     * @param className 덩어리의 클래스 이름
     */
    function showBlock(question, className) {
        var el = question.querySelector('.' + className);
        if (el) el.classList.add('is-visible');
    }

    /**
     * 문제 안의 덩어리(힌트 · 해설 · 다시 풀기)를 감춘다.
     *
     * @param question 문제 요소
     * @param className 덩어리의 클래스 이름
     */
    function hideBlock(question, className) {
        var el = question.querySelector('.' + className);
        if (el) el.classList.remove('is-visible');
    }

    /**
     * 이 토픽의 문제를 모두 맞혔는지 본다.
     *
     * @returns 문제가 있고 모두 맞혔으면 true
     */
    function isAllCorrect() {
        if (questions.length === 0) return false;
        for (var i = 0; i < questions.length; i++) {
            var record = state[questions[i].getAttribute('data-question-id')];
            if (!record || record.correct !== true) return false;
        }
        return true;
    }

    /**
     * 문제를 처음 상태로 되돌리고 기록을 지운다.
     *
     * @param question 문제 요소
     */
    function resetQuestion(question) {
        var questionId = question.getAttribute('data-question-id');
        var opts = question.querySelectorAll('.quiz-option');
        for (var i = 0; i < opts.length; i++) {
            opts[i].disabled = false;
            opts[i].classList.remove('quiz-option--correct', 'quiz-option--wrong');
        }
        hideBlock(question, 'quiz-question__hint');
        hideBlock(question, 'quiz-question__explanation');
        hideBlock(question, 'quiz-question__retry');

        delete state[questionId];
        storage.setJSON(STORAGE_KEY, state);
    }

    /**
     * 보기를 눌렀을 때 서버에 채점을 맡기고 결과를 보여 준다. 실패하면 시도 횟수를 되돌리고 다시 고르게 한다.
     *
     * @param question 문제 요소
     * @param btn 누른 보기 단추
     */
    function handleAnswer(question, btn) {
        var questionId = question.getAttribute('data-question-id');
        var selected = btn.getAttribute('data-option');
        var attempt = Number(question.getAttribute('data-attempt') || '0') + 1;
        question.setAttribute('data-attempt', String(attempt));

        setOptionsDisabled(question, true);

        window.CsFlow.postJson('/api/quiz/check', { questionId: questionId, selected: selected })
            .then(function (data) {
                if (typeof data.correct !== 'boolean') throw new Error('invalid response');
                saveAttempt(questionId, selected, data.correct, attempt);

                if (data.correct) {
                    btn.classList.add('quiz-option--correct');
                    showBlock(question, 'quiz-question__explanation');
                    showBlock(question, 'quiz-question__retry');
                    if (isAllCorrect()) {
                        document.dispatchEvent(new CustomEvent('csflow:quiz-all-correct', {
                            detail: { slug: topicSlug }
                        }));
                    }
                    return;
                }
                btn.classList.add('quiz-option--wrong');
                if (attempt === 1) {
                    showBlock(question, 'quiz-question__hint');
                } else {
                    showBlock(question, 'quiz-question__explanation');
                }
                showBlock(question, 'quiz-question__retry');
            })
            .catch(function () {
                question.setAttribute('data-attempt', String(attempt - 1));
                setOptionsDisabled(question, false);
                window.CsFlow.showToast('지금은 채점할 수 없습니다. 잠시 후 다시 시도해 주세요');
            });
    }

    window.CsFlow.quiz = { isAllCorrect: isAllCorrect };

    state = loadState();

    for (var i = 0; i < questions.length; i++) {
        (function (question) {
            var opts = question.querySelectorAll('.quiz-option');
            for (var j = 0; j < opts.length; j++) {
                opts[j].addEventListener('click', function () {
                    handleAnswer(question, this);
                });
            }
            var retryBtn = question.querySelector('.quiz-question__retry');
            if (retryBtn) {
                retryBtn.addEventListener('click', function () {
                    resetQuestion(question);
                });
            }
            restoreQuestion(question);
        })(questions[i]);
    }
})();