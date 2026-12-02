/**
 * 2.5D 시각화 공통 — 바탕 도구.
 *
 * 상수, 요소 만들기, 이징, 좌표 투영, 아이콘 문자열. 다른 viz25 모듈이 먼저 읽는다.
 */
(function () {
    'use strict';

    window.CsFlow = window.CsFlow || {};

    var NS = 'http://www.w3.org/2000/svg';
    var REF_W = 700;
    var TONES = ['accent', 'ok', 'warn', 'bad', 'calm'];
    var SPACE = /[\s,]+/;

    /**
     * SVG 요소를 만들고 속성을 건다.
     *
     * @param tag 요소 이름
     * @param attrs 속성 이름과 값. undefined 나 null 인 값은 달지 않는다
     * @returns 만든 SVG 요소
     */
    function el(tag, attrs) {
        var e = document.createElementNS(NS, tag);
        for (var k in attrs) {
            if (attrs[k] !== undefined && attrs[k] !== null) e.setAttribute(k, attrs[k]);
        }
        return e;
    }

    /**
     * HTML 요소를 만든다.
     *
     * @param tag 요소 이름
     * @param cls 클래스 이름. 없으면 달지 않는다
     * @param content 안쪽 글(문자열) 또는 붙일 노드 배열. 없으면 비워 둔다
     * @returns 만든 HTML 요소
     */
    function h(tag, cls, content) {
        var e = document.createElement(tag);
        if (cls) e.className = cls;
        if (typeof content === 'string') {
            e.textContent = content;
        } else if (content) {
            [].concat(content).forEach(function (n) {
                e.appendChild(n);
            });
        }
        return e;
    }

    var INLINE = /<(\/?)(code|br|strong|b|em|sup|s)\s*\/?>|&(?:lt|gt|amp|quot|#39);|[^<&]+|[<&]/g;
    var ENTITY = {
        '&lt;': '<',
        '&gt;': '>',
        '&amp;': '&',
        '&quot;': '"',
        '&#39;': '\''
    };

    /**
     * 짧은 인라인 표기(code · br · strong · b · em · sup · s 와 &lt; &gt; &amp;)를 요소로 풀어 덧붙인다.
     * 그 밖의 태그와 속성은 해석하지 않고 글자 그대로 둔다.
     *
     * @param parent 덧붙일 요소
     * @param markup 표기가 든 글
     */
    function rich(parent, markup) {
        var stack = [parent], m, top, node;
        var source = String(markup === undefined || markup === null ? '' : markup);
        INLINE.lastIndex = 0;
        while ((m = INLINE.exec(source)) !== null) {
            top = stack[stack.length - 1];
            if (!m[2]) {
                top.appendChild(document.createTextNode(ENTITY[m[0]] || m[0]));
            } else if (m[1]) {
                for (var d = stack.length - 1; d > 0; d--) {
                    if (stack[d].localName === m[2]) {
                        stack.length = d;
                        break;
                    }
                }
            } else if (m[2] === 'br') {
                top.appendChild(document.createElement('br'));
            } else {
                node = document.createElement(m[2]);
                top.appendChild(node);
                stack.push(node);
            }
        }
    }

    /**
     * 코드에 박아 둔 SVG 아이콘 문자열을 노드로 바꾼다.
     *
     * @param markup 상수로 정의한 SVG 문자열
     * @returns SVG 루트 요소
     */
    function svgIcon(markup) {
        var withNs = markup.replace('<svg ', '<svg xmlns="' + NS + '" ');
        var doc = new DOMParser().parseFromString(withNs, 'image/svg+xml');
        return document.importNode(doc.documentElement, true);
    }

    /**
     * a 에서 b 로 t 만큼 간 값.
     *
     * @param a 시작 값
     * @param b 끝 값
     * @param t 0~1 진행도
     * @returns 보간한 값
     */
    var lerp = function (a, b, t) {
        return a + (b - a) * t;
    };

    /**
     * 값을 0~1 안으로 가둔다.
     *
     * @param v 값
     * @returns 0 이상 1 이하로 자른 값
     */
    var clamp01 = function (v) {
        return v < 0 ? 0 : (v > 1 ? 1 : v);
    };

    /**
     * 0~1 을 부드럽게 바꾼다 (smoothstep).
     *
     * @param q 0~1 진행도
     * @returns 시작과 끝이 느린 0~1 값
     */
    var ez = function (q) {
        q = clamp01(q);
        return q * q * (3 - 2 * q);
    };

    /**
     * t 를 a~b 구간 안의 0~1 로 바꾼다. 한 단계 안에서 순서를 짤 때 쓴다.
     *
     * @param t 단계 전체의 0~1 진행도
     * @param a 구간이 시작하는 진행도
     * @param b 구간이 끝나는 진행도
     * @returns 구간 안의 0~1 진행도
     */
    var seg = function (t, a, b) {
        return clamp01((t - a) / (b - a));
    };

    /**
     * 끝에서 살짝 튕기는 감속.
     *
     * @param q 0~1 진행도
     * @returns 1 을 잠깐 넘었다 돌아오는 값
     */
    var back = function (q) {
        q = clamp01(q);
        var c = 1.42;
        return 1 + (c + 1) * Math.pow(q - 1, 3) + c * Math.pow(q - 1, 2);
    };

    var PROJECT = {

        /**
         * 평면 투영. 좌표를 그대로 돌려준다.
         *
         * @param x 가로 좌표
         * @param y 세로 좌표
         * @returns 화면 좌표 { x, y }
         */
        plane: function (x, y) {
            return { x: x, y: y };
        },

        /**
         * 등각 투영. 바닥 좌표와 높이를 화면 좌표로 바꾼다.
         *
         * @param x 바닥 가로 칸
         * @param y 바닥 세로 칸
         * @param z 바닥 위 높이. 기본 0
         * @param u 한 칸의 크기. 기본 1
         * @returns 화면 좌표 { x, y }
         */
        iso: function (x, y, z, u) {
            u = u || 1;
            z = z || 0;
            return { x: (x - y) * u, y: (x + y) * u * 0.5 - z * u };
        }
    };

    var ICON = {
        warn: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor"'
            + ' stroke-width="2.6" stroke-linecap="round" aria-hidden="true">'
            + '<path d="M12 8v5M12 17h.01"/></svg>',
        tip: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor"'
            + ' stroke-width="2.6" stroke-linecap="round" aria-hidden="true">'
            + '<path d="M12 7v10M7 12h10"/></svg>',
        insight: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none"'
            + ' stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true">'
            + '<path d="M5 13l4 4L19 7"/></svg>'
    };
    var CHECK = '<svg width="10" height="10" viewBox="0 0 24 24" fill="none"'
        + ' stroke="var(--v-surf)" stroke-width="3.4" stroke-linecap="round" '
            + 'stroke-linejoin="round" aria-hidden="true">'
        + '<path d="M5 13l4 4L19 7"/></svg>';

    var parts = window.CsFlow.viz25Parts = window.CsFlow.viz25Parts || {};
    parts.core = {
        NS: NS, REF_W: REF_W, TONES: TONES, SPACE: SPACE,
        el: el, h: h, rich: rich, svgIcon: svgIcon,
        lerp: lerp, clamp01: clamp01, ez: ez, seg: seg, back: back,
        PROJECT: PROJECT, ICON: ICON, CHECK: CHECK
    };
})();