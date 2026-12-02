/**
 * 2.5D 시각화 공통 — 글자 크기와 폭 재기, 장면에 넘기는 도구 묶음.
 *
 * 토픽이 쓰는 kit 이 여기서 나온다.
 * ui.js 다음에 읽는다.
 */
(function () {
    'use strict';

    var parts = window.CsFlow.viz25Parts;

    /**
     * 글자 크기 환산과 장면에 넘길 kit 을 만든다.
     *
     * @param env 무대 환경
     * @returns { kit, setView, textWu }
     */
    parts.createText = function (env) {
        var uid = env.uid;
        var st = env.st;
        var REF_W = parts.core.REF_W, el = parts.core.el, lerp = parts.core.lerp;
        var clamp01 = parts.core.clamp01, ez = parts.core.ez, seg = parts.core.seg;
        var back = parts.core.back, PROJECT = parts.core.PROJECT;
        var icon = parts.draw.icon, link = parts.draw.link;
        var isoBox = parts.draw.isoBox, fx = parts.draw.fx;
        var fxCross = parts.draw.fxCross, mark = parts.draw.mark, cell = parts.draw.cell;
        var text = parts.draw.text, line = parts.draw.line, circle = parts.draw.circle;
        var stageEl = env.ui.stageEl, svg = env.ui.svg;
        var PHONE_TEXT = 0.62;
        var TEXT_MIN_PX = 9.4;
        var TEXT_FULL_W = 506;

        /**
         * 기본 장면은 그림과 글자의 비율을 유지한다.
         * readable 장면은 고정 배치 안에서 화면 글자 크기를 유지한다.
         *
         * @returns 기준 폭
         */
        function refFor() {
            return env.cfg.readable ? Math.min(REF_W, st.stageW) : REF_W;
        }

        /**
         * 테두리를 바꾼다.
         *
         * @param box [x, y, w, h]
         */
        function setView(box) {
            svg.setAttribute('viewBox', box.join(' '));
        }

        /**
         * 화면 px 를 좌표 단위로 바꾼다. 기본은 그림 비율을, readable 장면은 화면 글자 크기를 유지한다.
         *
         * @param px 화면 px
         * @returns 좌표 단위 크기
         */
        function uSize(px) {
            return st.uBoxW / refFor() * px;
        }

        var measSvg = el('svg', { width: 0, height: 0, class: 'viz__measure' });
        stageEl.appendChild(measSvg);

        /**
         * 토픽이 적은 글자 크기(px)로 글자가 차지하는 가로 폭을 잰다.
         *
         * @param str 글자
         * @param px 토픽이 적은 글자 크기(화면 px)
         * @returns 좌표 단위 폭
         */
        function textW(str, px) {
            return textWu(str, textU(px));
        }

        /**
         * 좌표 단위 크기로 바로 재는 쪽. 그려 둔 글자를 되짚을 때 쓴다. 같은 글자와 크기는 한 번만 잰다.
         *
         * @param str 글자
         * @param size 좌표 단위 글자 크기
         * @returns 좌표 단위 폭
         */
        function textWu(str, size) {
            var key = str + '|' + size.toFixed(2);
            if (st.measured[key] !== undefined) return st.measured[key];
            var probe = el('text', { x: 0, y: 0, 'font-size': size });
            probe.textContent = str;
            measSvg.appendChild(probe);
            var w;
            try {
                w = probe.getComputedTextLength();
            } catch (e) {
                w = 0;
            }
            measSvg.removeChild(probe);
            if (!w) {
                for (var i = 0; i < str.length; i++) {
                    w += str.charCodeAt(i) > 255 ? size : size * 0.6;
                }
            }
            st.measured[key] = w;
            return w;
        }

        /**
         * 작게 적힌 글자도 읽히게 바닥을 두고 전체를 조금 키운다.
         *
         * @param px 토픽이 적은 글자 크기(화면 px). 없으면 12
         * @returns 키운 화면 px
         */
        function boost(px) {
            return Math.max((px || 12) * 1.55, 12.5);
        }

        /**
         * 글자 크기를 좌표 단위로 바꾼다. 그림이 좁아져도 TEXT_FULL_W 까지는 화면 글자 크기를
         * 지키고, 그보다 좁으면(폰) 덜 줄인다. 어떤 글자도 화면에서 TEXT_MIN_PX 보다 작아지지 않는다.
         *
         * @param px 토픽이 적은 글자 크기(화면 px). 없으면 12
         * @param scale 곱할 배율. 없으면 1
         * @returns 좌표 단위 글자 크기
         */
        function textU(px, scale) {
            var ref = env.cfg.readable ? refFor()
                : Math.min(REF_W, st.stageW / PHONE_TEXT, Math.max(TEXT_FULL_W, st.stageW));
            var u = st.uBoxW / ref * boost(px) * (scale || 1);
            return Math.max(u, TEXT_MIN_PX * st.uBoxW / st.stageW);
        }

        /**
         * 낱말을 폭 limit 에 맞춰 앞에서부터 채워 줄을 나눈다.
         *
         * @param words 낱말 목록
         * @param px 토픽이 적은 글자 크기(화면 px)
         * @param limit 줄 폭 상한(좌표 단위)
         * @returns 줄 목록
         */
        function fillLines(words, px, limit) {
            var lines = [], cur = '';
            for (var i = 0; i < words.length; i++) {
                var cand = cur ? cur + ' ' + words[i] : words[i];
                if (cur && textW(cand, px) > limit) {
                    lines.push(cur);
                    cur = words[i];
                } else {
                    cur = cand;
                }
            }
            if (cur) lines.push(cur);
            return lines;
        }

        /**
         * 줄 수는 그대로 두고 줄 길이를 고르게 맞춘다. 마지막 줄에 낱말 하나만 남는 것을 막는다.
         *
         * @param words 낱말 목록
         * @param px 토픽이 적은 글자 크기(화면 px)
         * @param wrap 줄 폭 상한(좌표 단위)
         * @returns 줄 목록
         */
        function balancedLines(words, px, wrap) {
            var count = fillLines(words, px, wrap).length, lo = 0, hi = wrap;
            for (var i = 0; i < 8; i++) {
                var mid = (lo + hi) / 2;
                if (fillLines(words, px, mid).length > count) {
                    lo = mid;
                } else {
                    hi = mid;
                }
            }
            return fillLines(words, px, hi);
        }

        /**
         * 글을 줄 폭에 맞춰 줄로 나눈다. 결과는 글자 크기와 폭이 같으면 다시 쓴다.
         *
         * @param str 글
         * @param px 토픽이 적은 글자 크기(화면 px)
         * @param wrap 줄 폭 상한(좌표 단위). 없으면 나누지 않는다
         * @returns 줄 목록
         */
        function wrapLines(str, px, wrap) {
            if (!wrap) return [str];
            var wkey = str + '|' + textU(px).toFixed(2) + '|' + wrap;
            var lines = st.wrapped[wkey];
            if (!lines) {
                lines = [str];
                if (textW(str, px) > wrap) lines = balancedLines(str.split(' '), px, wrap);
                st.wrapped[wkey] = lines;
            }
            return lines;
        }

        var kit = {
            el: el, iso: PROJECT.iso, plane: PROJECT.plane,
            lerp: lerp, clamp01: clamp01, ez: ez, seg: seg, back: back,

            /**
             * 등각 상자를 그린다.
             *
             * @param g 그릴 부모 요소
             * @param o 옵션 { cx, cy, hw, hh, body(두께), tone, state(now · done · idle),
             *   rise(떠오른 높이), round }
             * @returns 만든 상자 그룹
             */
            box: function (g, o) {
                return isoBox(g, o, uid, env.cfg.readable);
            },
            line: line, circle: circle,

            /**
             * 글자를 그린다. size 는 화면 px 로 받고, wrap 이 있으면 줄을 나눈다.
             *
             * @param g 그릴 부모 요소
             * @param o 옵션 { x, y, text, size(화면 px), anchor, bold, tone, dim, op, wrap(좌표 폭),
             *   plate, minStage(px) }
             * @returns 마지막 줄의 글자 요소. minStage 로 건너뛰면 null
             */
            text: function (g, o) {
                if (o.minStage && st.stageW < o.minStage) return null;
                var size = textU(o.size);
                var str = String(o.text);
                var lines = wrapLines(str, o.size, o.wrap);
                var lh = size * 1.25;
                var top = o.y - lh * (lines.length - 1) / 2;
                var made = null;
                var one = {
                    x: o.x, size: size, anchor: o.anchor, bold: o.bold,
                    tone: o.tone, dim: o.dim, op: o.op
                };
                for (var li = 0; li < lines.length; li++) {
                    one.text = lines[li];
                    one.y = top + lh * li;
                    var plate = null;
                    if (o.plate) {
                        var tw = textW(lines[li], o.size), th = size * 1.2, side = size * 0.42;
                        var ax = o.anchor === 'start' ? 0 : (o.anchor === 'end' ? -tw : -tw / 2);
                        plate = el('rect', {
                            x: o.x + ax - side, y: one.y - th / 2,
                            width: tw + side * 2, height: th, rx: th * 0.34,
                            fill: 'var(--v-surf)',
                            'fill-opacity': o.plate === true ? 0.92 : o.plate
                        });
                        g.appendChild(plate);
                    }
                    made = text(g, one);
                    if (plate) made.__plate = plate;
                }
                return made;
            },

            /**
             * 설명 글을 위에서 아래로 쌓는다. 줄 높이를 글자 크기에서 재서 놓으므로 줄이 접혀도
             * 겹치지 않는다. 쌓은 글은 카메라가 같이 잡는다.
             *
             * @param g 그릴 부모 요소
             * @param o 옵션 { x, y(맨 윗줄 위), anchor, wrap(좌표 폭),
             *   items: [{ text, size(화면 px), bold, tone, dim, plate, minStage(px) }] }
             * @returns 쌓은 글 아래쪽 y
             */
            stack: function (g, o) {
                var cursor = o.y;
                o.items.forEach(function (item) {
                    if (item.minStage && st.stageW < item.minStage) return;
                    var size = textU(item.size);
                    var count = wrapLines(String(item.text), item.size, o.wrap).length;
                    var made = kit.text(g, {
                        x: o.x, y: cursor + size * 0.625 * count, text: item.text,
                        size: item.size, bold: item.bold, tone: item.tone, dim: item.dim,
                        plate: item.plate, anchor: o.anchor, wrap: o.wrap
                    });
                    mark(made, 'label');
                    cursor += size * 1.25 * count + size * 0.35;
                });
                return cursor;
            },

            /**
             * 평면 상자를 그린다.
             *
             * @param g 그릴 부모 요소
             * @param o 옵션 { x, y(왼쪽 위), w, h, r, tone, state, size(화면 px) }
             */
            cell: function (g, o) {
                var c = {};
                for (var k2 in o) c[k2] = o[k2];
                if (o.size) c.size = textU(o.size);
                cell(g, c);
            },
            fx: fx, fxCross: fxCross, mark: mark,
            link: link,

            /**
             * 상자 위에 올리는 작은 그림을 그린다.
             *
             * @param g 그릴 부모 요소
             * @param o 옵션 { kind(bolt · chip · stack · disk · file), x, y, size(화면 px), op }
             */
            icon: function (g, o) {
                var c = {};
                for (var k3 in o) c[k3] = o[k3];
                var floorSize = TEXT_MIN_PX * st.uBoxW / st.stageW;
                c.size = Math.max(uSize((o.size || 13) * 1.3), floorSize);
                icon(g, c);
            },
            u: uSize, textW: textW,
            uid: uid
        };

        return { kit: kit, setView: setView, textWu: textWu };
    };
})();