/**
 * 토픽 탭 전환과 다음 단계 버튼
 *
 * 토픽 화면의 탭(큰 그림 · 작동 원리 · 코드 ...)을 바꾸고 다음 단계로 넘긴다. 토픽 화면에서만 읽는다.
 */
(function () {
    'use strict';

    /* ===================== 탭 전환 ===================== */
    const tabBtns = document.querySelectorAll('.topic-tabs__btn');
    const panels  = document.querySelectorAll('.topic-panel');

    const TAB_ALIAS = { code: 'visualizer' };

    if (tabBtns.length > 0) {
        const tabList = document.querySelector('.topic-tabs__inner');
        if (tabList) tabList.setAttribute('role', 'tablist');

        tabBtns.forEach(function (btn) {
            const target = btn.dataset.tab;
            btn.setAttribute('role', 'tab');
            btn.id = 'tab-' + target;
            btn.setAttribute('aria-controls', 'panel-' + target);

            const panel = document.getElementById('panel-' + target);
            if (panel) {
                panel.setAttribute('role', 'tabpanel');
                panel.setAttribute('aria-labelledby', btn.id);
                panel.setAttribute('tabindex', '0');
            }
        });

        /**
         * 활성 탭에만 aria-selected 와 tabindex 0 을 둔다.
         */
        function syncTabState() {
            tabBtns.forEach(function (b) {
                const on = b.classList.contains('is-active');
                b.setAttribute('aria-selected', on ? 'true' : 'false');
                b.setAttribute('tabindex', on ? '0' : '-1');
            });
        }

        /**
         * 탭을 연다. 이미 열려 있으면 아무것도 하지 않는다.
         * 바꾼 뒤 window 에 csflow-tab 이벤트(detail: { tab: 새 탭, from: 이전 탭 })를 쏜다.
         *
         * @param target 탭 식별자 (data-tab 값)
         * @param opts   scroll 이면 내용 맨 위로, focus 면 탭 버튼에 초점을 준다
         * @returns 실제로 바뀌었으면 true
         */
        function activateTab(target, opts) {
            const btn = Array.prototype.find.call(tabBtns, function (b) {
                return b.dataset.tab === target;
            });
            if (!btn || btn.classList.contains('is-active')) return false;

            const activePanel = document.querySelector('.topic-panel.is-active');
            const from = activePanel ? activePanel.id.replace('panel-', '') : '';

            tabBtns.forEach(b => b.classList.remove('is-active'));
            btn.classList.add('is-active');

            panels.forEach(function (panel) {
                panel.classList.remove('is-active');
            });
            const targetPanel = document.getElementById('panel-' + target);
            if (targetPanel) targetPanel.classList.add('is-active');

            syncTabState();
            if (opts && opts.scroll) scrollToTabTop();
            if (opts && opts.focus) btn.focus();

            window.dispatchEvent(new CustomEvent('csflow-tab', {
                detail: { tab: target, from: from }
            }));
            return true;
        }

        tabBtns.forEach(function (btn) {
            btn.addEventListener('click', function () {
                const target = btn.dataset.tab;
                if (activateTab(target, { scroll: true }) && window.history.pushState) {
                    window.history.pushState({ tab: target }, '', '#' + target);
                }
            });
        });

        tabBtns.forEach(function (btn, i) {
            btn.addEventListener('keydown', function (e) {
                let next = null;
                if (e.key === 'ArrowRight') next = tabBtns[(i + 1) % tabBtns.length];
                else if (e.key === 'ArrowLeft') next = tabBtns[
                    (i - 1 + tabBtns.length) % tabBtns.length
                ];
                else if (e.key === 'Home') next = tabBtns[0];
                else if (e.key === 'End') next = tabBtns[tabBtns.length - 1];
                if (!next) return;
                e.preventDefault();
                activateTab(next.dataset.tab, { scroll: false, focus: true });
                if (window.history.replaceState) {
                    window.history.replaceState({
                        tab: next.dataset.tab
                    }, '', '#' + next.dataset.tab);
                }
            });
        });

        window.addEventListener('popstate', function () {
            const hash = window.location.hash.replace('#', '');
            activateTab(TAB_ALIAS[hash] || hash || tabBtns[0].dataset.tab, { scroll: false });
        });

        syncTabState();

        const initial = window.location.hash.replace('#', '');
        if (initial) {
            const target = TAB_ALIAS[initial] || initial;
            activateTab(target, { scroll: false });
            if (target !== initial && window.history.replaceState) {
                window.history.replaceState({ tab: target }, '', '#' + target);
            }
        }
    }

    /**
     * 탭을 바꾼 뒤 새 내용이 맨 위부터 보이게 스크롤한다.
     * 탭 막대가 원래 놓인 자리(히어로 바로 아래)까지만 올리고, 이미 그 위에 있으면 움직이지 않는다.
     */
    function scrollToTabTop() {
        const tabs = document.querySelector('.topic-tabs');
        const above = tabs && tabs.previousElementSibling;
        if (!above) return;
        const stuckTop = parseFloat(getComputedStyle(tabs).top) || 0;
        const natural = above.getBoundingClientRect().bottom + window.scrollY - stuckTop;
        if (window.scrollY > natural) window.scrollTo(0, Math.max(0, natural));
    }

    /* ===================== 다음 단계 버튼 ===================== */
    if (tabBtns.length > 1) {
        const nextTopicMeta = document.querySelector('meta[name="csflow-next-topic"]');

        tabBtns.forEach(function (btn, i) {
            const panel = document.getElementById('panel-' + btn.dataset.tab);
            if (!panel) return;

            const nextBtn = tabBtns[i + 1];
            const bar = document.createElement('div');
            bar.className = 'topic-next';

            const link = document.createElement(nextBtn ? 'button' : 'a');
            link.className = 'topic-next__btn';
            if (nextBtn) {
                link.type = 'button';
                link.textContent = '다음: ' + nextBtn.textContent.trim() + ' \u2192';
                link.addEventListener('click', function () {
                    nextBtn.click();
                });
            } else if (nextTopicMeta) {
                link.href = nextTopicMeta.content;
                link.textContent = '다음 토픽: ' + nextTopicMeta.dataset.title + ' \u2192';
            } else {
                return;
            }
            bar.appendChild(link);
            panel.appendChild(bar);
        });
    }
})();