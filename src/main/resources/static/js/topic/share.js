/**
 * 토픽 공유 버튼 — 링크 복사 / 카카오톡 공유 / 스레드 공유.
 */
(function () {
    'use strict';

    /**
     * meta 요소의 content 를 읽는다.
     *
     * @param selector meta 요소의 선택자
     * @returns content. 요소가 없으면 빈 글
     */
    function getMetaContent(selector) {
        var el = document.querySelector(selector);
        return el ? el.content : '';
    }

    var showToast = window.CsFlow.showToast;

    /**
     * 링크 복사 단추를 건다. 복사하면 알림을 띄운다.
     */
    function initCopyButton() {
        var btn = document.querySelector('.topic-share__btn--copy');
        if (!btn) return;

        btn.addEventListener('click', function () {
            var url = window.location.href;

            /**
             * 복사에 성공했다고 알린다.
             */
            var onCopied = function () {
                showToast('링크가 복사되었습니다');
            };

            /**
             * 복사에 실패했을 때 직접 복사하라고 알린다.
             */
            var onFailed = function () {
                showToast('주소창의 링크를 복사해 주세요');
            };

            if (!navigator.clipboard) {
                onFailed();
                return;
            }
            navigator.clipboard.writeText(url).then(onCopied, onFailed);
        });
    }

    /**
     * 카카오톡 공유 단추를 건다. SDK 나 키가 없으면 아무것도 하지 않는다.
     * SDK 는 head 에서 defer 로 읽으므로 DOMContentLoaded 뒤에 부른다.
     */
    function initKakaoButton() {
        var btn = document.querySelector('.topic-share__btn--kakao');
        if (!btn || !window.Kakao) return;

        if (!window.Kakao.isInitialized()) {
            var keyMeta = document.querySelector('meta[name="kakao-js-key"]');
            var jsKey = keyMeta ? keyMeta.content : '';
            if (!jsKey) return;
            window.Kakao.init(jsKey);
        }

        btn.addEventListener('click', function () {
            if (!window.Kakao.isInitialized()) return;

            window.Kakao.Share.sendDefault({
                objectType: 'feed',
                content: {
                    title: getMetaContent('meta[property="og:title"]'),
                    description: getMetaContent('meta[property="og:description"]'),
                    imageUrl: getMetaContent('meta[property="og:image"]'),
                    link: {
                        mobileWebUrl: window.location.href,
                        webUrl: window.location.href
                    }
                }
            });
        });
    }

    /**
     * 스레드 공유 링크를 만들어 공유 영역에 붙인다.
     */
    function initThreadsButton() {
        var box = document.querySelector('.topic-share');
        if (!box) return;

        var canonical = document.querySelector('link[rel="canonical"]');
        var url = canonical ? canonical.href : window.location.origin + window.location.pathname;
        var text = getMetaContent('meta[property="og:title"]') + '\n' + url;

        var link = document.createElement('a');
        link.className = 'topic-share__btn topic-share__btn--threads';
        link.href = 'https://www.threads.net/intent/post?text=' + encodeURIComponent(text);
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.setAttribute('aria-label', '스레드로 공유');

        var ns = 'http://www.w3.org/2000/svg';
        var svg = document.createElementNS(ns, 'svg');
        svg.setAttribute('viewBox', '0 0 24 24');
        svg.setAttribute('fill', 'none');
        svg.setAttribute('stroke', 'currentColor');
        svg.setAttribute('stroke-width', '2');
        svg.setAttribute('stroke-linecap', 'round');
        svg.setAttribute('stroke-linejoin', 'round');
        var circle = document.createElementNS(ns, 'circle');
        circle.setAttribute('cx', '12');
        circle.setAttribute('cy', '12');
        circle.setAttribute('r', '4');
        var path = document.createElementNS(ns, 'path');
        path.setAttribute('d', 'M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-3.92 7.94');
        svg.appendChild(circle);
        svg.appendChild(path);
        link.appendChild(svg);
        box.appendChild(link);
    }

    /**
     * 공유 단추 셋을 '공유' 단추 하나 아래 목록으로 모은다.
     */
    function initMenu() {
        var box = document.querySelector('.topic-share');
        if (!box) return;

        var menu = document.createElement('div');
        menu.className = 'topic-share__menu';
        menu.id = 'topicShareMenu';
        menu.hidden = true;
        Array.prototype.slice.call(box.children).forEach(function (item) {
            var label = document.createElement('span');
            label.textContent = item.getAttribute('aria-label');
            item.appendChild(label);
            menu.appendChild(item);
        });

        var toggle = document.createElement('button');
        toggle.type = 'button';
        toggle.className = 'topic-share__toggle';
        toggle.textContent = '공유';
        toggle.setAttribute('aria-expanded', 'false');
        toggle.setAttribute('aria-controls', menu.id);

        /**
         * 공유 목록을 펴거나 접는다.
         *
         * @param open 펼지 여부
         */
        function setOpen(open) {
            menu.hidden = !open;
            toggle.setAttribute('aria-expanded', String(open));
        }

        toggle.addEventListener('click', function () {
            setOpen(menu.hidden);
        });
        menu.addEventListener('click', function () {
            setOpen(false);
        });
        document.addEventListener('click', function (e) {
            if (!box.contains(e.target)) setOpen(false);
        });
        box.addEventListener('keydown', function (e) {
            if (e.key !== 'Escape' || menu.hidden) return;
            setOpen(false);
            toggle.focus();
        });

        box.appendChild(toggle);
        box.appendChild(menu);
    }

    initCopyButton();
    document.addEventListener('DOMContentLoaded', initKakaoButton);
    initThreadsButton();
    initMenu();
})();