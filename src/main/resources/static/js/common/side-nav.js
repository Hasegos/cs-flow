/**
 * 왼쪽 목차
 *
 * 과목 토픽 목차와 에러 사전 분류 목차의 열기 · 접기 · 너비 조절 · 필터.
 */
(function () {
    'use strict';

    const storage = window.CsFlow.storage;

    /* ===================== 왼쪽 목차 ===================== */
    const navEl = document.querySelector('.side-nav');

    if (navEl) {
        const accent = navEl.style.getPropertyValue('--subject-accent');
        if (accent) document.documentElement.style.setProperty('--subject-accent', accent.trim());
    }

    const navToggle = document.getElementById('sideNavToggle');
    const navPanel  = document.getElementById('sideNavPanel');

    if (navToggle && navPanel) {
        navToggle.addEventListener('click', function () {
            const isOpen = navPanel.classList.toggle('side-nav__panel--open');
            navToggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
        });
    }

    const navResizer = document.getElementById('sideNavResizer');

    if (navResizer) {
        const root = document.documentElement;
        const KEY = 'csflow-nav-width';
        const DEFAULT_W = 300;
        const STEP = 16;

        /**
         * 지금 화면에서 쓸 수 있는 너비 범위를 돌려준다.
         * 화면이 좁으면 본문이 사라지지 않도록 최대값을 더 줄인다.
         *
         * @returns { min, max } 최소 · 최대 너비(px)
         */
        function limits() {
            const cs = getComputedStyle(root);
            const min = parseInt(cs.getPropertyValue('--side-nav-w-min'), 10) || 220;
            const max = parseInt(cs.getPropertyValue('--side-nav-w-max'), 10) || 480;
            return { min: min, max: Math.min(max, Math.round(window.innerWidth * 0.4)) };
        }

        /**
         * 너비를 범위 안으로 맞춰 적용한다.
         *
         * @param px       적용할 너비(px)
         * @param remember true면 브라우저에 기억한다
         * @returns 실제로 적용된 너비(px)
         */
        function apply(px, remember) {
            const lim = limits();
            const w = Math.min(Math.max(Math.round(px), lim.min), lim.max);
            root.style.setProperty('--side-nav-w', w + 'px');
            navResizer.setAttribute('aria-valuenow', String(w));
            if (remember) storage.set(KEY, String(w));
            return w;
        }

        const saved = parseInt(storage.get(KEY), 10);
        if (saved) apply(saved, false);

        const lim0 = limits();
        navResizer.setAttribute('aria-valuemin', String(lim0.min));
        navResizer.setAttribute('aria-valuemax', String(lim0.max));

        navResizer.addEventListener('pointerdown', function (e) {
            e.preventDefault();
            navResizer.setPointerCapture(e.pointerId);
            document.body.classList.add('is-nav-resizing');

            /**
             * 끌고 있는 동안 너비를 따라 바꾼다.
             *
             * @param ev pointermove 이벤트
             */
            function move(ev) {
                apply(ev.clientX, false);
            }

            /**
             * 끌기를 마치고 마지막 너비를 저장한다.
             *
             * @param ev pointerup 또는 pointercancel 이벤트
             */
            function up(ev) {
                navResizer.removeEventListener('pointermove', move);
                navResizer.removeEventListener('pointerup', up);
                navResizer.removeEventListener('pointercancel', up);
                document.body.classList.remove('is-nav-resizing');
                apply(ev.clientX, true);
            }

            navResizer.addEventListener('pointermove', move);
            navResizer.addEventListener('pointerup', up);
            navResizer.addEventListener('pointercancel', up);
        });

        navResizer.addEventListener('dblclick', function () {
            root.style.removeProperty('--side-nav-w');
            storage.remove(KEY);
            navResizer.setAttribute('aria-valuenow', String(DEFAULT_W));
        });

        navResizer.addEventListener('keydown', function (e) {
            if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
            e.preventDefault();
            const now = parseInt(getComputedStyle(root).getPropertyValue('--side-nav-w'), 10)
                || DEFAULT_W;
            apply(now + (e.key === 'ArrowRight' ? STEP : -STEP), true);
        });
    }

    const navCollapse = document.getElementById('sideNavCollapse');
    const navOpen     = document.getElementById('sideNavOpen');

    if (navCollapse && navOpen) {
        const COLLAPSE_KEY = 'csflow-nav-collapsed';
        const root = document.documentElement;

        /**
         * 목차를 접거나 편다. 접으면 --side-nav-w 를 0 으로 두어
         * 본문 여백과 읽기 진행 바까지 한 번에 따라오게 한다.
         *
         * @param on true면 접는다
         */
        function setCollapsed(on) {
            document.body.classList.toggle('is-nav-collapsed', on);
            if (on) {
                root.style.setProperty('--side-nav-w', '0px');
            } else {
                const saved = parseInt(storage.get('csflow-nav-width'), 10);
                if (saved) root.style.setProperty('--side-nav-w', saved + 'px');
                else root.style.removeProperty('--side-nav-w');
            }
            storage.set(COLLAPSE_KEY, on ? '1' : '0');
        }

        if (storage.get(COLLAPSE_KEY) === '1') setCollapsed(true);

        navCollapse.addEventListener('click', function () {
            setCollapsed(true);
            navOpen.focus();
        });

        navOpen.addEventListener('click', function () {
            setCollapsed(false);
            navCollapse.focus();
        });
    }

    const navFilter = document.getElementById('sideNavFilter');
    const navList   = document.getElementById('sideNavList');
    const navEmpty  = document.getElementById('sideNavEmpty');

    if (navFilter && navList) {
        const items = Array.prototype.slice.call(navList.querySelectorAll('.side-nav__item'));
        const titles = items.map(function (item) {
            const text = item.querySelector('.side-nav__text');
            return (text ? text.textContent : '').replace(/\s+/g, '').toLowerCase();
        });

        navFilter.addEventListener('input', function () {
            const needle = navFilter.value.replace(/\s+/g, '').toLowerCase();
            let shown = 0;

            for (let i = 0; i < items.length; i++) {
                const hit = needle === '' || titles[i].indexOf(needle) !== -1;
                items[i].classList.toggle('side-nav__item--hidden', !hit);
                if (hit) shown++;
            }

            if (navEmpty) navEmpty.hidden = shown > 0;
        });
    }
})();