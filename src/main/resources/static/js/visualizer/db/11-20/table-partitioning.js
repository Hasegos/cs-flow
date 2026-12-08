/**
 * 테이블 파티셔닝 — 2.5D 시각화
 *
 * orders 를 월 범위 파티션 세 개로 나눠 두고, 삽입이 알맞은 파티션으로 가는 과정과
 * month = 2 조건이 나머지 파티션을 읽기에서 빼는 가지치기 과정을 따라간다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var HH = 22;
    var BODY = 30;

    var NODES = [
        { name: 'orders', x: 0, y: -140, hw: 56, rows: ['WHERE month = 2'], side: true },
        { name: '1월', x: -190, y: 30, hw: 56, rows: ['01-10 | 100', '01-20 | 200'] },
        { name: '2월', x: 0, y: 30, hw: 56, rows: ['02-05 | 150', '02-17 | 250'] },
        { name: '3월', x: 190, y: 30, hw: 56, rows: ['03-01 | 300'] }
    ];

    var GOALS = [
        '논리 테이블과 물리 파티션',
        '키 조건으로 가지치기',
        '샤딩과 파티셔닝 구별'
    ];

    var STEPS = [
        {
            key: 'intro', name: '논리 테이블', kind: '원리', goal: 0,
            title: '논리 테이블',
            body: '하나의 orders를 월 범위별 물리 파티션으로 나눕니다.',
            hot: 0, records: {}, edges: [], visited: [], flow: 'month=2',
            hud: [
                ['조건', 'month = 2', ''],
                ['대상', 'orders', ''],
                ['읽는 파티션', '—', '']
            ],
            wide: true
        },
        {
            key: 'route', name: '삽입 라우팅', kind: '원리', goal: 0,
            title: '삽입 라우팅',
            body: '02-17 주문은 2월 범위에 들어갑니다.',
            hot: 2, records: {}, edges: [[0, 2]], visited: [0], flow: '02-17',
            hud: [
                ['조건', '02-17 삽입', ''],
                ['대상', '2월', ''],
                ['읽는 파티션', '2월', '']
            ]
        },
        {
            key: 'predicate', name: '조건 확인', kind: '원리', goal: 1,
            title: '조건 확인',
            body: 'month=2 조건이 파티션 키와 맞습니다.',
            hot: 0, records: {}, edges: [], visited: [0, 2], flow: '조건 확인',
            hud: [
                ['조건', 'month = 2', ''],
                ['대상', 'orders', ''],
                ['읽는 파티션', '파티션 키와 비교', '']
            ]
        },
        {
            key: 'prune', name: '파티션 가지치기', kind: '원리', goal: 1,
            title: '파티션 가지치기',
            body: '1월과 3월 파티션은 읽지 않습니다.',
            hot: 2,
            records: { '1': ['읽기 제외'], '3': ['읽기 제외'] },
            edges: [[0, 2]], visited: [0, 2], flow: 'prune',
            hud: [
                ['조건', 'month = 2', ''],
                ['대상', '2월', ''],
                ['읽는 파티션', '2월만 (1 · 3월 제외)', 'good']
            ]
        },
        {
            key: 'scan', name: '선택 범위 스캔', kind: '원리', goal: 2,
            title: '선택 범위 스캔',
            body: '2월의 두 행만 확인합니다. 파티션 내부 인덱스는 별도로 쓸 수 있습니다.',
            hot: 2,
            records: { '1': ['읽기 제외'], '3': ['읽기 제외'] },
            edges: [[0, 2]], visited: [0, 2], flow: '2행 읽기',
            hud: [
                ['조건', 'month = 2', ''],
                ['대상', '2월', ''],
                ['읽는 파티션', '2월의 2 행', 'good']
            ]
        },
        {
            key: 'done', name: '샤딩과 구별', kind: '원리', goal: 2,
            title: '샤딩과 구별',
            body: '파티셔닝은 한 논리 테이블의 분할입니다. 서로 다른 서버로 나누는 샤딩과 같은 뜻이 아닙니다.',
            hot: 0,
            records: { '1': ['읽기 제외'], '3': ['읽기 제외'] },
            edges: [[0, 1], [0, 2], [0, 3]], visited: [0, 2], flow: '논리 테이블',
            hud: [
                ['조건', '파티셔닝 ≠ 샤딩', ''],
                ['대상', 'orders', ''],
                ['읽는 파티션', '한 DB 안의 분할', '']
            ],
            wide: true
        }
    ];

    var ROUTES = [
        [0, 2],
        [0, 1],
        [0, 3]
    ];

    STEPS.forEach(function (s) {
        s.focus = '-270 -172 540 352';
    });

    /**
     * orders 아래에서 파티션 위로 내려가는 선의 양 끝. 옆 파티션으로 가는 선은 orders 옆면 아래에서 나온다.
     *
     * @param a orders 블록
     * @param b 파티션 블록
     * @returns 선의 양 끝 { x1, y1, x2, y2 }
     */
    function routeEnds(a, b) {
        var sx = b.x === a.x ? 0 : (b.x > a.x ? 28 : -28);
        var by = a.y + BODY + HH * (1 - Math.abs(sx) / a.hw);
        return { x1: a.x + sx, y1: by + 4, x2: b.x, y2: b.y - HH - 5 };
    }

    /**
     * 선 옆에 붙일 글자 자리. 글자 상자가 선에 닿지 않도록 선의 바깥쪽(왼쪽 선은 왼쪽, 나머지는 오른쪽)으로 민다.
     *
     * @param k 그리기 도구
     * @param e 선의 양 끝
     * @param str 글자
     * @param size 글자 크기(화면 px)
     * @returns 글자 중심 { x, y }
     */
    function labelPos(k, e, str, size) {
        var dx = e.x2 - e.x1, dy = e.y2 - e.y1;
        var len = Math.sqrt(dx * dx + dy * dy) || 1;
        var mx = (e.x1 + e.x2) / 2, my = (e.y1 + e.y2) / 2;
        var nx = -dy / len, ny = dx / len;
        if ((mx < -20) !== (nx < 0)) {
            nx = -nx;
            ny = -ny;
        }
        var d = Math.abs(nx) * k.textW(str, size) / 2 + Math.abs(ny) * k.u(size * 1.55) * 0.75
            + k.u(6);
        return { x: mx + nx * d, y: my + ny * d };
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: '테이블 파티셔닝',
        pad: 16,
        aspect: 1.4,
        minW: 470,
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'accent', text: '이번 단계의 처리 대상' },
            { tone: 'calm', text: '다른 데이터' }
        ],

        /**
         * 논리 테이블 orders 와 1 · 2 · 3월 파티션을 입체 블록으로 그리고, 파티션 아래에 행과 읽기 제외 표시를 적는다.
         * orders 에서 각 파티션으로 가는 경로를 화살표로 잇는다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            ROUTES.forEach(function (route) {
                var active = JSON.stringify(step.edges).indexOf(JSON.stringify(route)) >= 0;
                var e = routeEnds(NODES[route[0]], NODES[route[1]]);
                k.link(svg, {
                    x1: e.x1, y1: e.y1, x2: e.x2, y2: e.y2, head: 9,
                    tone: active ? 'accent' : 'calm',
                    t: active ? k.ez(k.seg(t, 0.08, 0.92)) : null, op: active ? 0.85 : 0.25,
                    dash: active ? null : '5 5'
                });
                if (!active || t >= 1) return;
                var lp = labelPos(k, e, step.flow, 10);
                k.text(svg, {
                    x: lp.x, y: lp.y, text: step.flow, size: 10, bold: true, plate: true,
                    op: 1 - k.ez(k.seg(t, 0.82, 1))
                });
            });

            NODES.forEach(function (node, i) {
                var hot = step.hot === i;
                var rise = hot ? 10 * k.back(k.seg(t, 0.15, 0.85)) : 0;
                var rows = step.records[i] || node.rows;
                var before = prev ? (prev.records[i] || node.rows) : null;
                k.box(svg, {
                    cx: node.x, cy: node.y, hw: node.hw, hh: HH, body: BODY, rise: rise,
                    tone: hot ? 'accent' : 'calm',
                    state: hot ? 'now' : (step.visited.indexOf(i) >= 0 ? 'done' : 'idle')
                });
                k.text(svg, {
                    x: node.x, y: node.y + 3 - rise, text: node.name, size: 12, bold: true
                });
                rows.forEach(function (row, r) {
                    var label = k.text(svg, {
                        x: node.side ? node.x + node.hw + 14 : node.x,
                        y: node.side ? node.y + 6 + r * k.u(22) : node.y + HH + BODY + k.u(32)
                            + r * k.u(22),
                        text: row.replace(' | ', ' · '), size: 10, plate: true,
                        anchor: node.side ? 'start' : 'middle'
                    });
                    if (hot || (before && before[r] !== row)) k.mark(label, 'label');
                });
            });
        }
    });
})();