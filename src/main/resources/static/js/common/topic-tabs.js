/**
 * 토픽 정의 문장, 탭 전환, 다음 단계 버튼, 코드 예제 꾸밈
 *
 * 제목 아래에 설명 첫 문장을 보여주고, 탭(큰 그림 · 작동 원리 · 퀴즈)을 바꾸고 다음 단계로 넘긴다.
 * 코드 예제에는 설명 문단, 언어 이름, 복사 단추, 긴 코드 접기를 붙인다. 토픽 화면에서만 읽는다.
 */
(function () {
    'use strict';

    /* ===================== 제목 아래 정의 한 문장 ===================== */
    const title = document.querySelector('.topic-hero__title');
    const description = document.querySelector('meta[name="description"]');
    if (title && description) {
        const summary = document.createElement('p');
        summary.className = 'topic-hero__summary';
        summary.textContent = description.content.split(/(?<=다\.)\s/)[0];
        title.after(summary);
    }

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
            activateTab(TAB_ALIAS[hash] || hash || 'visualizer', { scroll: false });
        });

        syncTabState();

        const initial = window.location.hash.replace('#', '');
        if (!initial) {
            activateTab('visualizer', { scroll: false });
        } else {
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

    /* ===================== 작동 원리 자동 재생 ===================== */
    const vizPanel = document.getElementById('panel-visualizer');
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let autoPlayed = false;

    /**
     * 작동 원리 탭이 열려 있으면 시각화를 처음 한 번만 자동 재생한다. 끝 단계 다음에는 처음부터 다시 돈다.
     * 움직임 줄이기를 켠 사용자는 재생하지 않는다.
     */
    function autoPlayViz() {
        if (autoPlayed || !vizPanel || reduceMotion.matches || !vizPanel.classList.contains('is-active')) return;
        const play = vizPanel.querySelector('[aria-label="재생"]');
        if (!play) return;
        autoPlayed = true;
        vizPanel.setAttribute('data-viz-loop', '');
        play.click();
    }

    if (vizPanel) {
        window.addEventListener('load', autoPlayViz);
        window.addEventListener('csflow-tab', function (e) {
            if (e.detail.tab === 'visualizer') autoPlayViz();
            else window.dispatchEvent(new Event('csflow-viz-pause'));
        });
        document.addEventListener('visibilitychange', function () {
            if (document.hidden) window.dispatchEvent(new Event('csflow-viz-pause'));
        });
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

    /* ===================== 코드 예제: 설명 문단 ===================== */
    document.querySelectorAll('.code-desc').forEach(function (desc) {
        const lines = desc.innerHTML.split(/<br\s*\/?>|\n/).map(l => l.trim()).filter(Boolean);
        if (lines.length < 2) return;
        desc.replaceWith(...lines.map(function (line) {
            const paragraph = desc.cloneNode(false);
            paragraph.innerHTML = line;
            return paragraph;
        }));
    });

    /* ===================== 코드 예제: 언어 이름, 복사, 긴 코드 접기 ===================== */
    document.querySelectorAll('.code-block-wrap').forEach(function (wrap) {
        const box = wrap.querySelector('.code-block');
        const label = wrap.querySelector('.code-block-label');
        if (!box || !label) return;

        const at = label.textContent.indexOf(': ');
        if (at > 0) {
            const lang = document.createElement('div');
            lang.className = 'code-lang';
            lang.textContent = label.textContent.slice(0, at);
            label.textContent = label.textContent.slice(at + 2);

            const copy = document.createElement('button');
            copy.type = 'button';
            copy.className = 'code-lang__copy';
            copy.textContent = '복사';
            copy.addEventListener('click', function () {
                navigator.clipboard.writeText(box.textContent.trim()).then(function () {
                    copy.textContent = '복사됨';
                }, function () {
                    copy.textContent = '복사 실패';
                }).finally(function () {
                    setTimeout(function () {
                        copy.textContent = '복사';
                    }, 1500);
                });
            });
            lang.append(copy);
            box.before(lang);
        }
        if (box.textContent.trim().split('\n').length <= 40) return;

        box.classList.add('code-block--clip');
        const more = document.createElement('button');
        more.type = 'button';
        more.className = 'code-block__more';
        more.textContent = '전체 코드 펼치기';
        more.setAttribute('aria-expanded', 'false');
        more.addEventListener('click', function () {
            const open = !box.classList.toggle('code-block--clip');
            more.textContent = open ? '접기' : '전체 코드 펼치기';
            more.setAttribute('aria-expanded', String(open));
        });
        box.after(more);
    });
})();