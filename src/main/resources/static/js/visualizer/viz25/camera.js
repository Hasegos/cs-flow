/**
 * 2.5D 시각화 공통 — 카메라와 그리기.
 *
 * 그림을 재어 볼 자리를 정하고, 단계마다 어디를 얼마나 당길지 계산해 그린다.
 * text.js 다음에 읽는다.
 */
(function () {
    'use strict';

    var parts = window.CsFlow.viz25Parts;

    /**
     * 카메라를 만든다. 그림을 재어 단계마다 볼 자리를 정하고 한 프레임씩 그린다.
     *
     * @param env 무대 환경. cfg · steps · st · ui · tx 를 쓴다
     * @returns { draw, measure }
     */
    parts.createCamera = function (env) {
        var cfg = env.cfg;
        var steps = env.steps;
        var st = env.st;
        var SPACE = parts.core.SPACE, ez = parts.core.ez;
        var drawnText = parts.draw.drawnText;
        var camG = env.ui.camG, sceneG = env.ui.sceneG, stageEl = env.ui.stageEl;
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
         */
        function measure() {
            st.measuring = true;
            st.stageW = stageEl.clientWidth || 900;
            if (cfg.readable && parseBox(cfg.view)) {
                st.baseBox = parseBox(cfg.view);
                st.uBoxW = st.baseBox[2];
                st.measuredOk = true;
                st.measuring = false;
                st.boxCache = [];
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

            var wasState = null;

            /**
             * 지금 그려진 블록들의 자리별 상태를 읽는다.
             *
             * @returns 자리(data-at) → 상태(now · done · idle)
             */
            function readState() {
                var m = {};
                sceneG.querySelectorAll('[data-at]').forEach(function (node) {
                    m[node.getAttribute('data-at')] = node.getAttribute('data-state');
                });
                return m;
            }

            /**
             * i 단계의 볼 자리를 재서 hotBox 에 적는다.
             * 직전 단계보다 밝아진 블록, 지금 블록, 효과, 그 옆에 붙은 작은 글자를 한 네모로 묶는다.
             *
             * @param i 단계 번호
             */
            function scanStep(i) {
                var nowState = readState();
                var RANK = { idle: 0, done: 1, now: 2 };
                if (wasState) {
                    sceneG.querySelectorAll('[data-at]').forEach(function (node) {
                        var at = node.getAttribute('data-at');
                        var was = RANK[wasState[at]] || 0, now2 = RANK[nowState[at]] || 0;
                        if (now2 <= was) return;
                        node.setAttribute('data-hot', '1');
                    });
                }
                wasState = nowState;
                var hot = null;
                var hotSel = '[data-now], [data-fx], [data-hot]';
                sceneG.querySelectorAll(hotSel).forEach(function (node) {
                    var r;
                    try {
                        r = node.getBBox();
                    } catch (e2) {
                        return;
                    }
                    if (!r || !r.width) return;
                    if (!hot) hot = { x1: r.x, y1: r.y, x2: r.x + r.width, y2: r.y + r.height };
                    else {
                        hot.x1 = Math.min(hot.x1, r.x);
                        hot.y1 = Math.min(hot.y1, r.y);
                        hot.x2 = Math.max(hot.x2, r.x + r.width);
                        hot.y2 = Math.max(hot.y2, r.y + r.height);
                    }
                });
                if (hot) {
                    for (var pass = 0; pass < 1; pass++) {
                        var m = 12;
                        var maxW = (hot.x2 - hot.x1) * 1.25 + m * 2;
                        var maxH = (hot.y2 - hot.y1) * 1.25 + m * 2;
                        var add = { x1: hot.x1, y1: hot.y1, x2: hot.x2, y2: hot.y2 };
                        var near = 'text, circle, ellipse, path, rect';
                        sceneG.querySelectorAll(near).forEach(function (node2) {
                            var r2;
                            try {
                                r2 = node2.getBBox();
                            } catch (e3) {
                                return;
                            }
                            if (!r2 || !r2.width || r2.width > 900) return;
                            if (r2.width > maxW || r2.height > maxH) return;
                            if (r2.x > hot.x2 + m || r2.x + r2.width < hot.x1 - m) return;
                            if (r2.y > hot.y2 + m || r2.y + r2.height < hot.y1 - m) return;
                            add.x1 = Math.min(add.x1, r2.x);
                            add.y1 = Math.min(add.y1, r2.y);
                            add.x2 = Math.max(add.x2, r2.x + r2.width);
                            add.y2 = Math.max(add.y2, r2.y + r2.height);
                        });
                        hot = add;
                    }
                }
                st.hotBox[i] = hot ? [hot.x1, hot.y1, hot.x2 - hot.x1, hot.y2 - hot.y1] : null;
            }

            if (!union) {
                st.measuring = false;
                st.boxCache = [];
                drawnText.length = 0;
                st.measuredOk = false;
                st.baseBox = parseBox(cfg.view) || [-250, -190, 500, 415];
                st.uBoxW = st.baseBox[2];
                return;
            }
            st.measuredOk = true;
            st.solidBox = [];

            var box = fit(union);
            st.baseBox = box;

            st.uBoxW = st.baseBox[2];
            for (var j = 0; j < steps.length; j++) {
                setView(st.baseBox);
                sceneG.textContent = '';
                drawnText.length = 0;
                cfg.scene(sceneG, steps[j], steps[j > 0 ? j - 1 : 0], 1, kit);
                st.textBox[j] = drawnText.map(boxOfText);
                st.solidBox[j] = solidBoxes();
                scanStep(j);
            }
            st.measuring = false;
            st.boxCache = [];
            drawnText.length = 0;
        }

        var AUTO_ZOOM = false;

        /**
         * readable 장면은 영역을 유지한다. AUTO_ZOOM 이면 마지막·wide 단계 외에는 볼 자리에 맞춰 당긴다.
         *
         * @param stepIdx 단계 번호
         * @returns [x, y, w, h]
         */
        function boxFor(stepIdx) {
            if (cfg.readable || !AUTO_ZOOM) return st.baseBox;
            if (st.boxCache[stepIdx]) return st.boxCache[stepIdx];
            var f = parseBox(steps[stepIdx].focus);
            if (!f && st.baseBox && stepIdx === steps.length - 1) {
                st.boxCache[stepIdx] = st.baseBox;
                return st.baseBox;
            }
            if (!f && st.baseBox && st.hotBox[stepIdx] && !steps[stepIdx].wide) {
                var tight = st.stageW < 560;
                var floorW = tight ? 0.34 : 0.52;
                var ratio = st.baseBox[3] / st.baseBox[2];
                var hot = st.hotBox[stepIdx];
                var pad = Math.min(Math.max(14, Math.min(hot[2], hot[3]) * 0.16),
                    st.baseBox[2] * 0.05);
                var need = Math.max(hot[2] + pad * 2, (hot[3] + pad * 2) / ratio);
                var want = Math.min(st.baseBox[2],
                    Math.max(st.baseBox[2] * floorW, need));
                f = [hot[0] + hot[2] / 2 - want / 2,
                    hot[1] + hot[3] / 2 - want * ratio / 2,
                    want, want * ratio];
            }
            if (!f || !st.baseBox) {
                st.boxCache[stepIdx] = st.baseBox;
                return st.baseBox;
            }
            st.boxCache[stepIdx] = grown(stepIdx, fitBox(f[0], f[1], f[0] + f[2], f[1] + f[3]));
            return st.boxCache[stepIdx];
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
         * 네 귀퉁이를 무대 비율에 맞춰 늘리고 그림 안으로 가둔다.
         * 늘리는 쪽은 모자란 쪽이고, 가두느라 옆으로 밀릴 수 있다.
         *
         * @param x1 왼쪽
         * @param y1 위쪽
         * @param x2 오른쪽
         * @param y2 아래쪽
         * @returns [x, y, w, h]
         */
        function fitBox(x1, y1, x2, y2) {
            var ratio = st.baseBox[2] / st.baseBox[3];
            var w = x2 - x1, h = y2 - y1;
            if (w / h > ratio) {
                h = w / ratio;
            } else {
                w = h * ratio;
            }
            if (w > st.baseBox[2]) {
                w = st.baseBox[2];
                h = st.baseBox[3];
            }
            var cx = (x1 + x2) / 2, cy = (y1 + y2) / 2;
            var base = st.baseBox;
            var left = Math.min(Math.max(cx - w / 2, base[0]), base[0] + base[2] - w);
            var top = Math.min(Math.max(cy - h / 2, base[1]), base[1] + base[3] - h);
            return [left, top, w, h];
        }

        /**
         * 지금 그려진 도형들의 자리를 모은다. 바닥 무늬처럼 그림 전체에 깔린 것과 효과는 뺀다.
         *
         * @returns [x, y, w, h] 목록
         */
        function solidBoxes() {
            var out = [];
            var shapes = '[data-box], rect, polygon, path, circle';
            sceneG.querySelectorAll(shapes).forEach(function (node) {
                var isBox = node.hasAttribute('data-box');
                if (node.closest('[data-fx]')) return;
                if (!isBox && node.closest('[data-box]')) return;
                if (!isBox) {
                    var fill = window.getComputedStyle(node).fill;
                    if (!fill || fill === 'none' || fill.indexOf('url') === 0) return;
                }
                var r;
                try {
                    r = node.getBBox();
                } catch (e4) {
                    return;
                }
                if (!r || r.width < 4 || r.height < 4) return;
                if (r.width > st.baseBox[2] * 0.8) return;
                out.push([r.x, r.y, r.width, r.height]);
            });
            return out;
        }

        /**
         * 카메라 테두리를 box 에 맞췄을 때 화면에 실제로 보이는 영역. 무대 비율이 그림 비율과 다르면
         * 테두리보다 넓게 보이므로, 잘리는지는 이 영역으로 따진다.
         *
         * @param box 카메라 테두리 [x, y, w, h]
         * @returns [x, y, w, h]
         */
        function seenArea(box) {
            if (!st.svgPx) readSvgPx();
            if (!st.svgPx) return box;
            var kk = Math.min(st.svgPx[0] / st.baseBox[2], st.svgPx[1] / st.baseBox[3]);
            var zoom = box[2] / st.baseBox[2];
            var vw = st.svgPx[0] / kk * zoom, vh = st.svgPx[1] / kk * zoom;
            return [box[0] + box[2] / 2 - vw / 2, box[1] + box[3] / 2 - vh / 2, vw, vh];
        }

        /**
         * 확대해도 도형이나 글자가 테두리에 잘리지 않게, 걸친 것이 다 담길 때까지 넓힌다.
         * 거의 전체만큼 넓어지면 확대하지 않고 전체를 보여 준다.
         *
         * @param stepIdx 단계 번호
         * @param box 넓히기 전 테두리
         * @returns 잘리는 것이 없는 테두리
         */
        function grown(stepIdx, box) {
            if (!st.baseBox) return box;
            var list = (st.textBox[stepIdx] || []).concat(st.solidBox[stepIdx] || []);
            var cur = box;
            for (var pass = 0; pass < 12; pass++) {
                if (cur[2] > st.baseBox[2] * 0.86) return st.baseBox;
                var see = seenArea(cur);
                var x1 = see[0], y1 = see[1], x2 = see[0] + see[2], y2 = see[1] + see[3];
                var gx1 = cur[0], gy1 = cur[1], gx2 = cur[0] + cur[2], gy2 = cur[1] + cur[3];
                for (var i = 0; i < list.length; i++) {
                    var b = list[i];
                    var bx2 = b[0] + b[2], by2 = b[1] + b[3];
                    if (b[0] >= x2 || bx2 <= x1 || b[1] >= y2 || by2 <= y1) continue;
                    if (b[0] >= x1 && b[1] >= y1 && bx2 <= x2 && by2 <= y2) continue;
                    gx1 = Math.min(gx1, b[0] - 6);
                    gy1 = Math.min(gy1, b[1] - 6);
                    gx2 = Math.max(gx2, bx2 + 6);
                    gy2 = Math.max(gy2, by2 + 6);
                }
                if (gx1 === cur[0] && gy1 === cur[1]
                    && gx2 === cur[0] + cur[2] && gy2 === cur[1] + cur[3]) {
                    return cur;
                }
                var next = fitBox(gx1, gy1, gx2, gy2);
                if (Math.abs(next[0] - cur[0]) < 0.5 && Math.abs(next[1] - cur[1]) < 0.5
                    && Math.abs(next[2] - cur[2]) < 0.5) {
                    return st.baseBox;
                }
                cur = next;
            }
            return st.baseBox;
        }

        /**
         * t 시점에 보는 자리. 직전 단계의 테두리에서 이번 단계의 테두리로 부드럽게 옮긴다.
         *
         * @param stepIdx 이번 단계
         * @param prevIdx 직전 단계
         * @param t 0~1 진행도
         * @returns [x, y, w, h]
         */
        function viewAt(stepIdx, prevIdx, t) {
            var a = boxFor(prevIdx), b = boxFor(stepIdx);
            if (!a || !b) return parseBox(cfg.view) || [-250, -190, 500, 415];
            if (a === b) return b;
            var e = ez(t);
            return [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e,
                a[2] + (b[2] - a[2]) * e, a[3] + (b[3] - a[3]) * e];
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
         * 실제로 그려지는 좌표 영역. 글자가 잘리는 테두리다.
         *
         * @returns [x, y, w, h]. 아직 못 쟀으면 마지막 seeBox
         */
        function clipBox() {
            if (!st.baseBox) return st.seeBox;
            if (!st.svgPx) readSvgPx();
            if (!st.svgPx) return st.seeBox;
            var kk = Math.min(st.svgPx[0] / st.baseBox[2], st.svgPx[1] / st.baseBox[3]);
            var vw = st.svgPx[0] / kk, vh = st.svgPx[1] / kk;
            var vx = st.baseBox[0] + st.baseBox[2] / 2 - vw / 2;
            var vy = st.baseBox[1] + st.baseBox[3] / 2 - vh / 2;
            return [
                (vx - st.camTx) / st.camK, (vy - st.camTy) / st.camK,
                vw / st.camK, vh / st.camK
            ];
        }

        /**
         * 한 프레임을 그린다. 카메라 transform 을 걸고 장면을 다시 그린 뒤 가장자리 글자를 흐린다.
         *
         * @param stepIdx 그릴 단계
         * @param prevIdx 직전 단계
         * @param t 0~1 진행도
         */
        function draw(stepIdx, prevIdx, t) {
            var t0 = performance.now();
            var box = viewAt(stepIdx, prevIdx, t);
            st.seeBox = box;
            if (st.baseBox) {
                setView(st.baseBox);
                var k2 = st.baseBox[2] / box[2];
                var tx = st.baseBox[0] - box[0] * k2;
                var ty = st.baseBox[1] - box[1] * k2;
                st.camK = k2;
                st.camTx = tx;
                st.camTy = ty;
                camG.setAttribute('transform',
                    'translate(' + tx.toFixed(2) + ' ' + ty.toFixed(2) + ') '
                    + 'scale(' + k2.toFixed(4) + ')');
            } else {
                setView(box);
                st.camK = 1;
                st.camTx = 0;
                st.camTy = 0;
            }
            var curStep = steps[stepIdx];
            titleEl.textContent = (cfg.title || '') + ' — ' + (curStep.title || curStep.name);
            sceneG.textContent = '';
            drawnText.length = 0;
            cfg.scene(sceneG, steps[stepIdx], steps[prevIdx], t, kit);
            fadeEdge();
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
         * 카메라 테두리에 걸친 글자를 투명도로 서서히 지운다. 밖으로 나간 넓이가 35% 를 넘으면 완전히 지운다.
         */
        function fadeEdge() {
            var vb = clipBox();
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