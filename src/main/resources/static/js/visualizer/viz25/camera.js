/**
 * 2.5D 시각화 공통 — 카메라와 그리기.
 *
 * 그림 전체를 재어 테두리를 정하고 한 프레임씩 그린다.
 * text.js 다음에 읽는다.
 */
(function () {
    'use strict';

    var parts = window.CsFlow.viz25Parts;

    /**
     * 카메라를 만든다. 그림 전체를 재어 테두리를 정하고 한 프레임씩 그린다.
     *
     * @param env 무대 환경. cfg · steps · st · ui · tx 를 쓴다
     * @returns { draw, measure }
     */
    parts.createCamera = function (env) {
        var cfg = env.cfg;
        var steps = env.steps;
        var st = env.st;
        var SPACE = parts.core.SPACE;
        var drawnText = parts.draw.drawnText;
        var sceneG = env.ui.sceneG, stageEl = env.ui.stageEl;
        var svg = env.ui.svg, titleEl = env.ui.titleEl;
        var kit = env.tx.kit, setView = env.tx.setView, textWu = env.tx.textWu;
        var MIN_VIEW_W = 520;

        /**
         * 화면 위 여백(px)을 viewBox 단위로 바꾼다.
         *
         * @param px 화면 px
         * @param boxW 바꿀 viewBox 의 폭
         * @returns viewBox 단위 길이
         */
        function pxToUnit(px, boxW) {
            var w = stageEl.clientWidth || 900;
            return px * (boxW / w);
        }

        /**
         * 네 숫자 문자열을 테두리로 바꾼다.
         *
         * @param v "x y w h" 문자열. 쉼표나 공백으로 나눈다
         * @returns [x, y, w, h]. 네 숫자가 아니면 null
         */
        function parseBox(v) {
            var p = String(v).trim().split(SPACE).map(Number);
            return p.length === 4 && p.every(isFinite) ? p : null;
        }

        /**
         * 모든 단계를 지금 글자 크기로 그려서 한꺼번에 담는 네모를 구한다.
         *
         * @returns { x1, y1, x2, y2 }. 그린 것이 없으면 null
         */
        function unionAll() {
            var union = null;
            for (var i = 0; i < steps.length; i++) {
                setView([-500, -500, 1000, 1000]);
                sceneG.textContent = '';
                cfg.scene(sceneG, steps[i], steps[i], 1, kit);
                var b0;
                try {
                    b0 = sceneG.getBBox();
                } catch (e0) {
                    continue;
                }
                if (!b0 || !b0.width) continue;
                if (!union) {
                    union = { x1: b0.x, y1: b0.y, x2: b0.x + b0.width, y2: b0.y + b0.height };
                } else {
                    union.x1 = Math.min(union.x1, b0.x);
                    union.y1 = Math.min(union.y1, b0.y);
                    union.x2 = Math.max(union.x2, b0.x + b0.width);
                    union.y2 = Math.max(union.y2, b0.y + b0.height);
                }
            }
            return union;
        }

        /**
         * 그림을 담는 네모에 여백, 화면 비율, 최소 폭을 맞춰 viewBox 를 만든다.
         *
         * @param union 그림 전체를 담는 네모 { x1, y1, x2, y2 }
         * @returns [x, y, w, h]
         */
        function fit(union) {
            var pad = cfg.pad === undefined ? 14 : cfg.pad;
            var w = (union.x2 - union.x1) + pad * 2;
            var h = (union.y2 - union.y1) + pad * 2;
            var top = pxToUnit(cfg.hudPad === undefined ? 10 : cfg.hudPad, w);
            var bot = pxToUnit(cfg.barPad === undefined ? 10 : cfg.barPad, w);
            var x = union.x1 - pad;
            var y = union.y1 - pad - top;
            h = h + top + bot;

            var want = cfg.aspect === undefined ? 1.6 : cfg.aspect;
            if (w / h < want) {
                var nw = h * want;
                x -= (nw - w) / 2;
                w = nw;
            } else if (w / h > want) {
                var nh = w / want;
                y -= (nh - h) / 2;
                h = nh;
            }
            var minW = cfg.minW === undefined ? MIN_VIEW_W : cfg.minW;
            if (w < minW) {
                var f = minW / w;
                x -= (minW - w) / 2;
                y -= (h * f - h) / 2;
                w = minW;
                h = h * f;
            }
            var slack = 0.04;
            x -= w * slack / 2;
            y -= h * slack / 2;
            w *= 1 + slack;
            h *= 1 + slack;
            return [x, y, w, h];
        }

        /**
         * readable 장면은 지정 영역을 유지하고, 기본 장면은 전체 그림을 재서 viewBox 를 만든다.
         * 모든 단계를 한 테두리(baseBox)로 보여 준다.
         */
        function measure() {
            st.stageW = stageEl.clientWidth || 900;
            if (cfg.readable && parseBox(cfg.view)) {
                st.baseBox = parseBox(cfg.view);
                st.uBoxW = st.baseBox[2];
                st.measuredOk = true;
                return;
            }
            var union = null;
            st.uBoxW = cfg.minW === undefined ? MIN_VIEW_W : cfg.minW;
            for (var round = 0; round < 4; round++) {
                union = unionAll();
                if (!union) break;
                var nextW = fit(union)[2];
                var settled = Math.abs(nextW - st.uBoxW) < 3;
                st.uBoxW = nextW;
                if (settled) break;
            }
            drawnText.length = 0;
            if (!union) {
                st.measuredOk = false;
                st.baseBox = parseBox(cfg.view) || [-250, -190, 500, 415];
                st.uBoxW = st.baseBox[2];
                return;
            }
            st.measuredOk = true;
            st.baseBox = fit(union);
            st.uBoxW = st.baseBox[2];
        }

        /**
         * 그려 둔 글자의 자리를 셈으로 구한다. 글자는 가운데 줄에 맞춰 그린다.
         *
         * @param n 그려 둔 글자 요소
         * @returns [x, y, w, h]
         */
        function boxOfText(n) {
            var w = textWu(n.__str, n.__s);
            var ax = n.__a === 'start' ? 0 : (n.__a === 'end' ? -w : -w / 2);
            return [n.__x + ax, n.__y - n.__s * 0.62, w, n.__s * 1.24];
        }

        /**
         * SVG 크기를 다시 잰다. 무대 높이가 바뀔 때마다 부른다.
         */
        function readSvgPx() {
            var r = svg.getBoundingClientRect();
            st.svgPx = r.width && r.height ? [r.width, r.height] : null;
            st.stageW = stageEl.clientWidth || 900;
        }

        /**
         * 실제로 그려지는 좌표 영역. 무대 비율이 그림 비율과 다르면 테두리보다 넓게 보인다. 글자가 잘리는 테두리다.
         *
         * @param box 지금 테두리 [x, y, w, h]
         * @returns [x, y, w, h]. 아직 못 쟀으면 box
         */
        function clipBox(box) {
            if (!st.baseBox) return box;
            if (!st.svgPx) readSvgPx();
            if (!st.svgPx) return box;
            var kk = Math.min(st.svgPx[0] / st.baseBox[2], st.svgPx[1] / st.baseBox[3]);
            var vw = st.svgPx[0] / kk, vh = st.svgPx[1] / kk;
            return [
                st.baseBox[0] + st.baseBox[2] / 2 - vw / 2,
                st.baseBox[1] + st.baseBox[3] / 2 - vh / 2,
                vw, vh
            ];
        }

        /**
         * 한 프레임을 그린다. 전체 테두리로 장면을 다시 그린 뒤 가장자리 글자를 흐린다.
         *
         * @param stepIdx 그릴 단계
         * @param prevIdx 직전 단계
         * @param t 0~1 진행도
         */
        function draw(stepIdx, prevIdx, t) {
            var t0 = performance.now();
            var box = st.baseBox || parseBox(cfg.view) || [-250, -190, 500, 415];
            setView(box);
            var curStep = steps[stepIdx];
            titleEl.textContent = (cfg.title || '') + ' — ' + (curStep.title || curStep.name);
            sceneG.textContent = '';
            drawnText.length = 0;
            cfg.scene(sceneG, steps[stepIdx], steps[prevIdx], t, kit);
            fadeEdge(box);
            st.drawMs = st.drawMs * 0.6 + (performance.now() - t0) * 0.4;
        }

        /**
         * 네모가 테두리 안에 얼마나 들어오는지.
         *
         * @param b 네모 [x, y, w, h]
         * @param vb 테두리 [x, y, w, h]
         * @returns 0~1. 1 이면 다 보인다
         */
        function seenIn(b, vb) {
            var ox = Math.min(b[0] + b[2], vb[0] + vb[2]) - Math.max(b[0], vb[0]);
            var oy = Math.min(b[1] + b[3], vb[1] + vb[3]) - Math.max(b[1], vb[1]);
            return ox > 0 && oy > 0 ? (ox * oy) / (b[2] * b[3]) : 0;
        }

        /**
         * 테두리에 걸친 글자를 투명도로 서서히 지운다. 밖으로 나간 넓이가 35% 를 넘으면 완전히 지운다.
         *
         * @param box 지금 테두리 [x, y, w, h]
         */
        function fadeEdge(box) {
            var vb = clipBox(box);
            if (!vb) return;
            for (var i = 0; i < drawnText.length; i++) {
                var n = drawnText[i];
                var b = boxOfText(n);
                var out = 1 - seenIn(b, vb);
                var want = 1 - Math.min(1, out / 0.35);
                if (want >= 0.999) continue;
                var a2 = want;
                n.setAttribute('data-fade', a2.toFixed(2));
                var was = +(n.getAttribute('opacity') || 1);
                n.setAttribute('opacity', (was * a2).toFixed(3));
                if (n.__plate) {
                    var po = +(n.__plate.getAttribute('fill-opacity') || 1);
                    n.__plate.setAttribute('fill-opacity', (po * a2).toFixed(3));
                }
            }
        }

        return { draw: draw, measure: measure };
    };
})();
