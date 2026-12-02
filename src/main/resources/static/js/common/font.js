/**
 * 비동기 CSS 적용과 #주소 자리 맞춤
 *
 * 글꼴이 늦게 와도 #주소로 들어온 자리가 어긋나지 않게 한다.
 */
(function () {
    'use strict';

    /* ===================== 폰트 CSS 적용 ===================== */
    document.querySelectorAll('link[data-async-css]').forEach(function (link) {
        link.media = 'all';
    });

    if (location.hash.length > 1) {
        let userMoved = false;

        /**
         * 사용자가 직접 움직였다고 적는다. 주소(#) 자리 맞춤을 그만두게 한다.
         */
        const markMoved = function () {
            userMoved = true;
        };
        window.addEventListener('wheel',     markMoved, { passive: true, once: true });
        window.addEventListener('touchmove', markMoved, { passive: true, once: true });
        window.addEventListener('keydown',   markMoved, { once: true });

        /**
         * 사용자가 아직 안 움직였으면 #주소가 가리키는 자리로 다시 맞춘다.
         */
        function settleHash() {
            if (userMoved) return;
            const target = document.getElementById(location.hash.slice(1));
            if (target) target.scrollIntoView();
        }

        window.addEventListener('load', settleHash);
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(settleHash);
    }
})();