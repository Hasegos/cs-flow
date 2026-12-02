/**
 * 읽기 진행 바
 *
 * 스크롤한 비율을 위쪽 막대로 보인다. 토픽 화면에서만 읽는다.
 */
(function () {
    'use strict';

    /* ===================== 읽기 진행 바 ===================== */
    if (document.querySelector('.topic-content')) {
        const readBar = document.createElement('div');
        readBar.className = 'reading-progress';
        readBar.setAttribute('aria-hidden', 'true');

        const readFill = document.createElement('span');
        readFill.className = 'reading-progress__fill';
        readBar.appendChild(readFill);
        document.body.appendChild(readBar);

        let ticking = false;

        /**
         * 읽은 비율에 맞춰 읽기 진행 막대의 너비를 바꾼다.
         */
        function updateReadBar() {
            const max = document.documentElement.scrollHeight - window.innerHeight;
            const pct = max > 0 ? Math.min(100, (window.scrollY / max) * 100) : 0;
            readFill.style.width = pct + '%';
            ticking = false;
        }

        window.addEventListener('scroll', function () {
            if (ticking) return;
            ticking = true;
            window.requestAnimationFrame(updateReadBar);
        }, { passive: true });

        window.addEventListener('resize', updateReadBar, { passive: true });
        updateReadBar();
    }
})();