/**
 * 라이트 · 다크 테마 전환
 *
 * 별 모양 전환 모션과 저장.
 */
(function () {
    'use strict';

    const storage = window.CsFlow.storage;

    /* ===================== 테마 토글 ===================== */
    const themeBtn = document.getElementById('themeToggleBtn');

    const prefersLight = window.matchMedia && window.matchMedia('(prefers-color-scheme: light)');
    const savedTheme = storage.get('csflow-theme');

    if (savedTheme === 'light' || (savedTheme === null && prefersLight && prefersLight.matches)) {
        document.documentElement.setAttribute('data-theme', 'light');
    }

    if (savedTheme === null && prefersLight && prefersLight.addEventListener) {
        prefersLight.addEventListener('change', function (e) {
            if (storage.get('csflow-theme') !== null) return;
            if (e.matches) document.documentElement.setAttribute('data-theme', 'light');
            else document.documentElement.removeAttribute('data-theme');
            window.dispatchEvent(new CustomEvent('csflow-theme-change'));
        });
    }

    /**
     * 화면 한가운데를 채우는 별 하나. 비율(%)로 적어 두고 크기는 transform 으로만 바꾼다.
     * clip-path 를 프레임마다 다시 계산하면 끊겨 보인다.
     *
     * @returns clip-path 에 넣을 polygon 값
     */
    function starClip() {
        const pts = [];
        for (let i = 0; i < 10; i++) {
            const r = i % 2 ? 21 : 50;
            const a = (Math.PI / 5) * i - Math.PI / 2;
            pts.push((50 + Math.cos(a) * r).toFixed(2) + '% ' + (50 + Math.sin(a) * r).toFixed(2)
                + '%');
        }
        return 'polygon(' + pts.join(',') + ')';
    }

    if (themeBtn) {

        /**
         * 테마를 실제로 바꾼다. 저장하고 버튼 라벨을 고친 뒤 csflow-theme-change 이벤트를 쏜다. 모션과 분리해 둔다.
         */
        const applyTheme = function () {
            const isLight = document.documentElement.getAttribute('data-theme') === 'light';
            if (isLight) {
                document.documentElement.removeAttribute('data-theme');
                storage.set('csflow-theme', 'dark');
                themeBtn.setAttribute('aria-label', '라이트 모드로 전환');
            } else {
                document.documentElement.setAttribute('data-theme', 'light');
                storage.set('csflow-theme', 'light');
                themeBtn.setAttribute('aria-label', '다크 모드로 전환');
            }
            window.dispatchEvent(new CustomEvent('csflow-theme-change'));
        };

        /**
         * 테마를 바꾼 직후 진행 중인 CSS transition 을 끝으로 보낸다. 뷰 전환이 새 화면을 찍을 때 색이 중간 값으로 남지 않게 한다.
         */
        const finishTransitions = function () {
            document.getAnimations().forEach(function (a) {
                if (a instanceof CSSTransition) a.finish();
            });
        };

        themeBtn.addEventListener('click', function () {
            const reduce = window.matchMedia
                && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            if (!document.startViewTransition || reduce) {
                applyTheme();
                return;
            }

            const root = document.documentElement;
            root.style.setProperty('--theme-star', starClip());
            const big = Math.hypot(window.innerWidth, window.innerHeight)
                / Math.min(window.innerWidth, window.innerHeight) * 2.2;

            const vt = document.startViewTransition(function () {
                applyTheme();
                finishTransitions();
            });
            vt.ready.then(function () {
                root.animate(
                    [
                        { transform: 'scale(' + big.toFixed(2) + ') rotate(0deg)' },
                        { transform: 'scale(0) rotate(-150deg)' }
                    ],
                    {
                        duration: 720,
                        easing: 'cubic-bezier(0.55, 0, 0.3, 1)',
                        fill: 'forwards',
                        pseudoElement: '::view-transition-old(root)'
                    }
                );
            });
        });

        themeBtn.setAttribute('aria-label',
            document.documentElement.getAttribute('data-theme') === 'light' ? '다크 모드로 전환'
                : '라이트 모드로 전환'
        );
    }
})();