/**
 * 키보드 단축키
 *
 * Ctrl + \ 목차, / 검색, Esc 검색 지우기. isTyping 을 window.CsFlow 에 올린다.
 */
(function () {
    'use strict';

    const navToggle   = document.getElementById('sideNavToggle');
    const navCollapse = document.getElementById('sideNavCollapse');
    const navOpen     = document.getElementById('sideNavOpen');

    /* ===================== 키보드 단축키 ===================== */
    /**
     * 글자를 입력하는 칸인지 본다. 단축키가 입력을 가로채지 않게 하는 데 쓴다.
     *
     * @param el 검사할 요소
     * @returns 입력 칸이면 true
     */
    function isTyping(el) {
        if (!el) return false;
        const tag = el.tagName;
        return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
    }

    /**
     * 이 화면에서 '/' 로 갈 검색 칸을 고른다. 목록 검색 칸이 있으면 그쪽을, 없으면 목차 필터를 쓴다.
     *
     * @returns 검색 칸, 없으면 null
     */
    function findSearchInput() {
        return document.querySelector('.topic-filter__input')
            || document.getElementById('sideNavFilter')
            || null;
    }

    document.addEventListener('keydown', function (e) {
        if (e.key === '\\' && (e.ctrlKey || e.metaKey) && !e.altKey && !isTyping(e.target)) {
            const wide = window.matchMedia('(min-width: 1141px)').matches;
            let target = null;
            if (wide && navCollapse && navOpen) {
                target = document.body.classList.contains('is-nav-collapsed') ? navOpen
                    : navCollapse;
            } else if (!wide && navToggle) {
                target = navToggle;
            }
            if (!target) return;
            e.preventDefault();
            target.click();
            return;
        }

        if (e.ctrlKey || e.metaKey || e.altKey) return;

        if (e.key === '/' && !isTyping(e.target)) {
            const input = findSearchInput();
            if (!input) return;
            e.preventDefault();
            const panel = document.getElementById('sideNavPanel');
            const toggle = document.getElementById('sideNavToggle');
            if (input.id === 'sideNavFilter' && panel
                && !panel.classList.contains('side-nav__panel--open')
                && toggle && getComputedStyle(toggle).display !== 'none') {
                toggle.click();
            }
            input.focus();
            input.select();
            return;
        }

        if (e.key === 'Escape' && isTyping(e.target) && e.target.type === 'search') {
            e.target.value = '';
            e.target.dispatchEvent(new Event('input', { bubbles: true }));
            e.target.blur();
        }
    });

    window.CsFlow.isTyping = isTyping;
})();