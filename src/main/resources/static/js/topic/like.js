/**
 * 토픽 좋아요 버튼. 제목 아래와 본문 끝에 하나씩 있어 상태를 같이 바꾼다.
 */
(function () {
    'use strict';

    var buttons = document.querySelectorAll('.topic-like');
    if (!buttons.length) return;

    var topicSlug = buttons[0].getAttribute('data-topic-slug');

    function setDisabled(disabled) {
        buttons.forEach(function (btn) {
            btn.disabled = disabled;
        });
    }

    function toggle() {
        setDisabled(true);

        window.CsFlow.postJson('/api/topic/' + topicSlug + '/like')
            .then(function (data) {
                buttons.forEach(function (btn) {
                    var countEl = btn.querySelector('.topic-like__count');
                    btn.classList.toggle('topic-like--active', data.liked === true);
                    if (countEl && typeof data.count === 'number') {
                        countEl.textContent = data.count > 0 ? String(data.count) : '';
                    }
                });
            })
            .catch(function () {
                window.CsFlow.showToast('지금은 좋아요를 반영할 수 없습니다. 잠시 후 다시 시도해 주세요');
            })
            .finally(function () {
                setDisabled(false);
            });
    }

    buttons.forEach(function (btn) {
        btn.addEventListener('click', toggle);
    });
})();