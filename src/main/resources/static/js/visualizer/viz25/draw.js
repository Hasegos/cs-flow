/**
 * 2.5D 시각화 공통 — 그리기 도구.
 *
 * 상자, 연결선, 글자, 효과처럼 한 프레임에 장면을 채우는 함수들. 상태를 갖지 않는다.
 * core.js 다음에 읽는다.
 */
(function () {
    'use strict';

    var core = window.CsFlow.viz25Parts.core;
    var NS = core.NS, el = core.el;

    /**
     * 톤마다 면 그라디언트를, 장면마다 흐림 필터를 만든다.
     * id 가 겹치지 않도록 무대 번호를 붙인다.
     *
     * @param svg defs 를 넣을 SVG
     * @param tones 톤 이름 목록
     * @param uid 무대 번호
     */
    function makeDefs(svg, tones, uid) {
        var d = el('defs');
        tones.forEach(function (t) {
            ['top', 'side'].forEach(function (face) {
                var g = el('linearGradient', {
                    id: uid + '-' + t + '-' + face,
                    x1: 0, y1: 0, x2: face === 'top' ? 1 : 0, y2: 1
                });
                g.appendChild(el('stop', {
                    offset: 0, 'stop-color': 'var(--t-' + t + ')',
                    'stop-opacity': face === 'top' ? 1 : 0.92
                }));
                g.appendChild(el('stop', {
                    offset: 1,
                    'stop-color': face === 'top' ? 'var(--t-' + t + ')' : 'var(--deep)',
                    'stop-opacity': face === 'top' ? 0.72 : 0.5
                }));
                d.appendChild(g);
            });
        });
        [['soft', 6, '-70%', '240%'], ['tight', 2.2, '-40%', '180%']].forEach(function (f) {
            var flt = el('filter', { id: uid + '-' + f[0], x: f[2], y: f[2], width: f[3], height: f[3] });
            flt.appendChild(el('feGaussianBlur', { stdDeviation: f[1] }));
            d.appendChild(flt);
        });
        var pat = el('pattern', {
            id: uid + '-paper', width: 48, height: 24, patternUnits: 'userSpaceOnUse'
        });
        pat.appendChild(el('path', {
            d: 'M0,0L48,24M0,24L48,0', fill: 'none',
            stroke: 'var(--v-grid)', 'stroke-width': 1
        }));
        d.appendChild(pat);
        svg.appendChild(d);
    }

    var polyCache = {};
    var polyKeys = [];

    /**
     * 닫힌 다각형을 모서리만 둥글린 path 로 만든다. 같은 입력은 캐시에서 돌려준다.
     *
     * @param pts 꼭짓점 [[x, y], …]
     * @param r 모서리 둥글기
     * @returns path 의 d 값
     */
    function roundPoly(pts, r) {
        var key = r.toFixed(1), i2;
        for (i2 = 0; i2 < pts.length; i2++) {
            key += '|' + pts[i2][0].toFixed(1) + ',' + pts[i2][1].toFixed(1);
        }
        if (polyCache[key] !== undefined) return polyCache[key];
        var d = '', n = pts.length;
        for (var i = 0; i < n; i++) {
            var p = pts[i];
            var a = along(p, pts[(i + n - 1) % n], r);
            var b = along(p, pts[(i + 1) % n], r);
            d += (i ? 'L' : 'M') + a[0].toFixed(2) + ',' + a[1].toFixed(2)
                + 'Q' + p[0].toFixed(2) + ',' + p[1].toFixed(2)
                + ' ' + b[0].toFixed(2) + ',' + b[1].toFixed(2);
        }
        d += 'Z';
        if (polyKeys.push(key) > 4000) {
            delete polyCache[polyKeys.shift()];
        }
        polyCache[key] = d;
        return d;
    }

    /**
     * p 에서 q 쪽으로 r 만큼 간 점. 변의 절반을 넘지 않는다.
     *
     * @param p 시작점 [x, y]
     * @param q 향하는 점 [x, y]
     * @param r 가는 거리
     * @returns 점 [x, y]
     */
    function along(p, q, r) {
        var dx = q[0] - p[0], dy = q[1] - p[1];
        var len = Math.sqrt(dx * dx + dy * dy) || 1;
        var k = Math.min(r, len / 2) / len;
        return [p[0] + dx * k, p[1] + dy * k];
    }

    var ICONS = {
        bolt:  { d: 'M1.5,-6L-3.5,1L-0.5,1L-1.5,6L3.5,-1L0.5,-1Z', fill: true },
        chip:  { d: 'M-4,-4h8v8h-8z M-6,-1.5h2 M-6,1.5h2 M4,-1.5h2 M4,1.5h2'
            + ' M-1.5,-6v2 M1.5,-6v2 M-1.5,4v2 M1.5,4v2', fill: false },
        stack: { d: 'M-5,-4.5h10v3h-10z M-5,-0.5h10v3h-10z M-5,3.5h10v3h-10z', fill: false },
        disk:  { d: 'M-5,-3.2a5,2.2 0 1 0 10,0a5,2.2 0 1 0 -10,0'
            + ' M-5,-3.2v6.4a5,2.2 0 0 0 10,0v-6.4', fill: false },
        file:  { d: 'M-3.5,-6h5l3,3v9h-8z M1.5,-6v3h3', fill: false }
    };

    /**
     * 상자 위에 올리는 작은 그림.
     *
     * @param g 그릴 부모 요소
     * @param o 옵션 { kind(bolt · chip · stack · disk · file), x, y, size(화면 px), op }
     */
    function icon(g, o) {
        var ic = ICONS[o.kind] || ICONS.chip;
        var s = (o.size || 13) / 12;
        var op = o.op === undefined ? 0.8 : o.op;
        g.appendChild(el('path', {
            d: ic.d,
            transform: 'translate(' + o.x + ' ' + o.y + ') scale(' + s.toFixed(3) + ')',
            fill: ic.fill ? 'var(--v-ink)' : 'none',
            'fill-opacity': op,
            stroke: 'var(--v-ink)', 'stroke-opacity': op,
            'stroke-width': 1.3 / s, 'stroke-linejoin': 'round', 'stroke-linecap': 'round'
        }));
    }

    /**
     * 화살촉 하나.
     *
     * @param g 그릴 부모 요소
     * @param x 끝점 x
     * @param y 끝점 y
     * @param ang 향하는 각도(라디안)
     * @param tone 톤
     * @param op 투명도
     * @param size 크기. 기본 9
     */
    function head(g, x, y, ang, tone, op, size) {
        var s = size || 9;
        g.appendChild(el('path', {
            d: 'M' + x + ',' + y
                + 'L' + (x - Math.cos(ang - 0.42) * s) + ',' + (y - Math.sin(ang - 0.42) * s)
                + 'L' + (x - Math.cos(ang + 0.42) * s) + ',' + (y - Math.sin(ang + 0.42) * s) + 'Z',
            fill: 'var(--s-' + tone + ')', 'fill-opacity': op
        }));
    }

    /**
     * 두 점을 잇는 선. 화살촉과 선 위를 움직이는 고리도 그린다.
     *
     * @param g 그릴 부모 요소
     * @param o 옵션 { x1, y1, x2, y2, tone, op, w, dash, head, arrow(end · both · none),
     *   t(고리 위치 0~1), ring, ringR }
     * @returns 만든 그룹
     */
    function link(g, o) {
        var tone = o.tone || 'calm';
        var op = o.op === undefined ? 0.8 : o.op;
        var w = o.w || 2.4;
        var wrap = el('g');
        var ln = el('line', {
            x1: o.x1, y1: o.y1, x2: o.x2, y2: o.y2,
            stroke: 'var(--s-' + tone + ')', 'stroke-width': w,
            'stroke-opacity': op, 'stroke-linecap': 'round'
        });
        if (o.dash) ln.setAttribute('stroke-dasharray', o.dash);
        wrap.appendChild(ln);

        var ang = Math.atan2(o.y2 - o.y1, o.x2 - o.x1);
        var arrow = o.arrow === undefined ? 'end' : o.arrow;
        if (arrow === 'end' || arrow === 'both') head(wrap, o.x2, o.y2, ang, tone, op, o.head);
        if (arrow === 'both') head(wrap, o.x1, o.y1, ang + Math.PI, tone, op, o.head);

        if (o.t !== undefined && o.t !== null) {
            var ring = o.ring === true ? tone : o.ring || 'ok';
            wrap.appendChild(el('circle', {
                cx: o.x1 + (o.x2 - o.x1) * o.t, cy: o.y1 + (o.y2 - o.y1) * o.t,
                r: o.ringR || 6, fill: 'var(--t-' + ring + ')',
                stroke: 'var(--s-' + ring + ')', 'stroke-width': 2.4
            }));
        }
        g.appendChild(wrap);
        return wrap;
    }

    /**
     * 등각 바닥 판. 상자가 바닥에 놓였다는 걸 보여 준다.
     *
     * @param g 그릴 부모 요소
     * @param o 옵션 { cx, cy, u(칸 크기), n(칸 수), op }
     * @returns 만든 그룹
     */
    function floor(g, o) {
        var cx = o.cx || 0, cy = o.cy || 0, u = o.u || 26, n = o.n || 3;
        var wrap = el('g', { opacity: o.op === undefined ? 1 : o.op });
        /**
         * 바닥 칸 (i, j) 의 꼭짓점을 화면 좌표로 바꾼다.
         *
         * @param i 가로 칸
         * @param j 세로 칸
         * @returns 점 [x, y]
         */
        function pt(i, j) { return [cx + (i - j) * u, cy + (i + j) * u * 0.5]; }
        for (var i = -n; i <= n; i++) {
            var a = pt(i, -n), b = pt(i, n), c = pt(-n, i), e = pt(n, i);
            wrap.appendChild(el('line', {
                x1: a[0], y1: a[1], x2: b[0], y2: b[1],
                stroke: 'var(--v-grid)', 'stroke-width': 1
            }));
            wrap.appendChild(el('line', {
                x1: c[0], y1: c[1], x2: e[0], y2: e[1],
                stroke: 'var(--v-grid)', 'stroke-width': 1
            }));
        }
        g.appendChild(wrap);
        return wrap;
    }

    /**
     * 등각 상자. 윗면 · 옆면 · 안쪽 광 · 하이라이트 · 바닥 그림자.
     *
     * @param g 그릴 부모 요소
     * @param o 옵션 { cx, cy, hw, hh, body(두께), tone, state(now · done · idle), rise(떠오른 높이), round }
     * @param uid 무대 번호
     * @param broad 글자가 놓일 윗면을 넓게 유지할지 여부
     * @returns 만든 상자 그룹
     */
    function isoBox(g, o, uid, broad) {
        var cx = o.cx, cy = o.cy, hw = o.hw, hh = o.hh, body = o.body;
        var tone = o.tone, state = o.state || 'idle', rise = o.rise || 0;
        var on = state === 'now', done = state === 'done';
        var a = on ? 1 : (done ? 0.82 : 0.44);
        var r = o.round === undefined ? Math.min(hw, hh) * 0.34 : o.round;
        var box = el('g', { transform: 'translate(0 ' + (-rise) + ')' });
        box.setAttribute('data-box', '1');
        box.setAttribute('data-at', Math.round(cx) + ',' + Math.round(cy));
        box.setAttribute('data-state', state);
        if (on) box.setAttribute('data-now', '1');

        var shadow = {
            cx: cx, cy: cy + hh + body + 10 + rise,
            rx: hw * 0.78, ry: hh * 0.24,
            fill: 'var(--deep)', opacity: 0.16
        };
        box.appendChild(el('ellipse', shadow));

        var bevel = hw * 0.08;
        var face = broad ? [[cx - hw + bevel, cy - hh], [cx + hw - bevel, cy - hh],
            [cx + hw, cy], [cx + hw - bevel, cy + hh], [cx - hw + bevel, cy + hh], [cx - hw, cy]]
            : [[cx, cy - hh], [cx + hw, cy], [cx, cy + hh], [cx - hw, cy]];
        var side = roundPoly(broad ? [[cx - hw + bevel, cy - hh], [cx + hw - bevel, cy - hh],
            [cx + hw, cy], [cx + hw, cy + body], [cx + hw - bevel, cy + hh + body],
            [cx - hw + bevel, cy + hh + body], [cx - hw, cy + body], [cx - hw, cy]]
            : [[cx, cy - hh], [cx + hw, cy], [cx + hw, cy + body],
                [cx, cy + hh + body], [cx - hw, cy + body], [cx - hw, cy]], r);
        var top = roundPoly(face, r);
        var seam = broad ? cx + hw - bevel : cx;
        var right = roundPoly([[cx + hw, cy], [seam, cy + hh],
            [seam, cy + hh + body], [cx + hw, cy + body]], r * 0.8);

        box.appendChild(el('path', { d: side, fill: 'url(#' + uid + '-' + tone + '-side)', 'fill-opacity': a }));
        box.appendChild(el('path', { d: right, fill: 'var(--deep)', 'fill-opacity': a * 0.3 }));
        box.appendChild(el('path', { d: top, fill: 'url(#' + uid + '-' + tone + '-top)', 'fill-opacity': a }));

        var k = 0.78;
        var light = [];
        for (var j = 0; j < face.length; j++) light.push([cx + (face[j][0] - cx) * k, cy + (face[j][1] - cy) * k]);
        box.appendChild(el('path', {
            d: roundPoly(light, r * k),
            fill: 'none', stroke: 'var(--lift)', 'stroke-opacity': (on ? 0.5 : 0.22), 'stroke-width': 1
        }));

        var w = on ? 2.4 : (done ? 1.8 : 1.3);
        var op = on ? 1 : (done ? 0.7 : 0.34);
        [side, top].forEach(function (d) {
            box.appendChild(el('path', {
                d: d, fill: 'none', stroke: 'var(--s-' + tone + ')',
                'stroke-opacity': op, 'stroke-width': w, 'stroke-linejoin': 'round'
            }));
        });
        box.appendChild(el('line', {
            x1: seam, y1: cy + hh - r * 0.5, x2: seam, y2: cy + hh + body - r * 0.5,
            stroke: 'var(--s-' + tone + ')', 'stroke-opacity': op * 0.8, 'stroke-width': w * 0.7
        }));
        g.appendChild(box);
        return box;
    }

    /**
     * 한 번 재생되고 사라지는 효과. 장면 안의 사건을 눈에 띄게 한다.
     *
     * @param g 그릴 부모 요소
     * @param o 옵션 { kind(pop · burst · spot · moved), cx, cy, r, tone }
     * @returns 만든 그룹
     */
    function fx(g, o) {
        var kind = o.kind || 'pop';
        var tone = o.tone || (kind === 'burst' ? 'bad' : 'ok');
        var wrap = el('g', { 'data-fx': kind });
        if (kind === 'burst') {
            wrap.appendChild(el('circle', {
                cx: o.cx, cy: o.cy, r: o.r || 10,
                fill: 'none', stroke: 'var(--s-' + tone + ')', 'stroke-width': 1.6
            }));
        } else {
            wrap.appendChild(el('circle', {
                cx: o.cx, cy: o.cy, r: o.r || 10, fill: 'none',
                stroke: 'var(--s-' + tone + ')', 'stroke-width': kind === 'spot' ? 2.4 : 1.6
            }));
        }
        g.insertBefore(wrap, g.firstChild);
        return wrap;
    }

    /**
     * 실패 자리에 겹치는 X. fx 의 burst 와 같이 쓴다.
     *
     * @param g 그릴 부모 요소
     * @param o 옵션 { cx, cy, r }
     * @returns 만든 그룹
     */
    function fxCross(g, o) {
        var r = o.r || 6;
        var w = el('g', { 'data-fx': 'fade' });
        [
            'M' + (o.cx - r) + ',' + (o.cy - r) + 'L' + (o.cx + r) + ',' + (o.cy + r),
            'M' + (o.cx + r) + ',' + (o.cy - r) + 'L' + (o.cx - r) + ',' + (o.cy + r)
        ].forEach(function (d) {
            w.appendChild(el('path', {
                d: d, stroke: 'var(--lift)', 'stroke-width': 1.9, 'stroke-linecap': 'round'
            }));
        });
        g.appendChild(w);
        return w;
    }

    /**
     * 멈추지 않는 효과를 걸거나, 카메라가 꼭 같이 잡아야 할 글자를 표시한다.
     *
     * @param node 효과를 달 요소
     * @param kind wait(기다림) · held(잠김) · label(카메라가 이 글자를 같이 잡는다)
     * @returns 받은 요소
     */
    function mark(node, kind) {
        node.setAttribute('data-fx', kind);
        return node;
    }

    /**
     * 평면 상자. 등각이 안 맞는 토픽이 쓴다.
     *
     * @param g 그릴 부모 요소
     * @param o 옵션 { x, y(왼쪽 위), w, h, r, tone, state, size(화면 px) }
     */
    function cell(g, o) {
        var tone = o.tone || 'accent', state = o.state || 'idle';
        g.appendChild(el('rect', {
            x: o.x, y: o.y, width: o.w, height: o.h, rx: o.r === undefined ? 5 : o.r,
            fill: 'var(--t-' + tone + ')',
            'fill-opacity': state === 'now' ? 1 : (state === 'done' ? 0.62 : 0.3),
            stroke: 'var(--s-' + tone + ')',
            'stroke-opacity': state === 'now' ? 1 : 0.45,
            'stroke-width': state === 'now' ? 1.6 : 1.1
        }));
    }

    var drawnText = [];

    /**
     * SVG 글자 하나. 그린 글자의 자리를 drawnText 에 적어 가장자리 처리에 쓴다.
     *
     * @param g 그릴 부모 요소
     * @param o 옵션 { x, y, text, size(화면 px), anchor, bold, tone, dim, op, wrap(좌표 폭), plate,
     *   minStage(px) }
     * @returns 만든 글자 요소
     */
    function text(g, o) {
        var t = document.createElementNS(NS, 'text');
        t.setAttribute('x', o.x);
        t.setAttribute('y', o.y);
        t.setAttribute('dominant-baseline', 'middle');
        if (o.anchor) t.setAttribute('text-anchor', o.anchor);
        else t.setAttribute('text-anchor', 'middle');
        t.setAttribute('font-size', o.size || 12);
        if (o.bold) t.setAttribute('font-weight', 700);
        if (o.tone) t.setAttribute('fill', 'var(--s-' + o.tone + ')');
        else t.setAttribute('fill', 'var(--v-ink)');
        var op = o.dim ? 0.62 : (o.op === undefined ? 1 : o.op);
        if (op !== 1) t.setAttribute('opacity', op);
        t.textContent = o.text;
        t.__x = o.x;
        t.__y = o.y;
        t.__s = o.size || 12;
        t.__a = o.anchor || 'middle';
        t.__str = String(o.text);
        drawnText.push(t);
        g.appendChild(t);
        return t;
    }

    /**
     * 직선 하나.
     *
     * @param g 그릴 부모 요소
     * @param o 옵션 { x1, y1, x2, y2, tone, w, dash, op }
     * @returns 만든 선
     */
    function line(g, o) {
        return g.appendChild(el('line', {
            x1: o.x1, y1: o.y1, x2: o.x2, y2: o.y2,
            stroke: o.tone ? 'var(--s-' + o.tone + ')' : 'var(--v-sub)',
            'stroke-width': o.w || 1, 'stroke-dasharray': o.dash,
            opacity: o.op === undefined ? 1 : o.op
        }));
    }

    /**
     * 원 하나.
     *
     * @param g 그릴 부모 요소
     * @param o 옵션 { cx, cy, r, tone, fill, stroke, w, op }
     * @returns 만든 원
     */
    function circle(g, o) {
        return g.appendChild(el('circle', {
            cx: o.cx, cy: o.cy, r: o.r,
            fill: o.fill === 'none' ? 'none' : (o.tone ? 'var(--t-' + o.tone + ')' : o.fill),
            stroke: o.stroke === 'none' ? undefined : (o.tone ? 'var(--s-' + o.tone + ')' : o.stroke),
            'stroke-width': o.w, opacity: o.op === undefined ? 1 : o.op
        }));
    }

    window.CsFlow.viz25Parts.draw = {
        makeDefs: makeDefs, roundPoly: roundPoly, icon: icon, head: head, link: link,
        floor: floor, isoBox: isoBox, fx: fx, fxCross: fxCross, mark: mark, cell: cell,
        drawnText: drawnText, text: text, line: line, circle: circle
    };
})();