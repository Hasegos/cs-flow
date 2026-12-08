/**
 * OFFSET과 커서 — 2.5D 시각화
 *
 * OFFSET 은 앞의 행을 모두 거친 뒤 마지막 열 행을 돌려주고, 커서는 인덱스에서 마지막 키 뒤부터 열 행만 읽는다.
 * 요청, 인덱스 순서, 반환 세 노드를 한 줄로 놓고 두 방식의 읽는 행 수 차이를 보여 준다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var HH = 22;
    var FOCUS = '-270 -85 540 260';
    var BODY = 30;

    var NODES = [
        { name: '요청', x: -205, y: -20, hw: 56, rows: ['LIMIT 10'] },
        { name: '인덱스 순서', x: 0, y: -20, hw: 92, rows: ['1 … 10', '11 … 20', '… 999991 … 1000000'] },
        { name: '반환', x: 205, y: -20, hw: 56, rows: [] }
    ];

    var GOALS = [
        '건너뛰는 행의 비용',
        '인덱스에서 마지막 키 다음 탐색',
        '고유 정렬과 커서 전달'
    ];

    var STEPS = [
        {
            key: 'intro', name: '첫 페이지', kind: '원리', goal: 0,
            title: '첫 페이지',
            body: '처음 열 개는 두 방식 모두 열 행을 읽습니다.',
            hot: 0, records: {}, edges: [[0, 1]], visited: [], flow: 'LIMIT 10',
            hud: [
                ['조회', 'LIMIT 10', ''],
                ['대상', '요청', ''],
                ['거치는 행', '10 행', '']
            ],
            wide: true
        },
        {
            key: 'offset', name: '뒤 페이지', kind: '원리', goal: 0,
            title: '뒤 페이지',
            body: 'OFFSET 999990은 앞의 999990행을 거친 뒤 마지막 열 행을 반환합니다.',
            hot: 1,
            records: { '1': ['999990행 건너뜀', '마지막 10행 읽기'] },
            edges: [[0, 1]], visited: [0], flow: 'OFFSET 999990',
            hud: [
                ['조회', 'OFFSET 999990', ''],
                ['대상', '인덱스 순서', ''],
                ['거치는 행', '1000000 행', 'bad']
            ],
            focus: FOCUS
        },
        {
            key: 'result', name: '같은 열 행', kind: '원리', goal: 1,
            title: '같은 열 행',
            body: '반환 행 수는 작아도 거치는 행 수가 100만에 가깝습니다.',
            hot: 2,
            records: { '1': ['999990행 건너뜀', '마지막 10행 읽기'], '2': ['999991 …', '1000000'] },
            edges: [[1, 2]], visited: [0, 1], flow: '10행 반환',
            hud: [
                ['조회', 'OFFSET 999990', ''],
                ['대상', '반환', ''],
                ['거치는 행', '반환 10 · 거침 약 100만', 'bad']
            ],
            focus: FOCUS
        },
        {
            key: 'cursor', name: '마지막 키 전달', kind: '원리', goal: 1,
            title: '마지막 키 전달',
            body: 'id > 999990 ORDER BY id LIMIT 10으로 위치를 지정합니다.',
            hot: 0,
            records: {
                '0': ['cursor = 999990'],
                '1': ['999990행 건너뜀', '마지막 10행 읽기'],
                '2': ['999991 …', '1000000']
            },
            edges: [[0, 1]], visited: [0, 1, 2], flow: 'id > 999990',
            hud: [
                ['조회', 'id > 999990', ''],
                ['대상', '요청', ''],
                ['거치는 행', '—', '']
            ],
            focus: FOCUS
        },
        {
            key: 'seek', name: '인덱스 탐색', kind: '원리', goal: 2,
            title: '인덱스 탐색',
            body: '맞는 인덱스가 있으면 그 키 뒤에서 열 행만 읽습니다.',
            hot: 1,
            records: {
                '0': ['cursor = 999990'],
                '1': ['seek → 999990', '다음 10행 읽기'],
                '2': ['999991 …', '1000000']
            },
            edges: [[1, 2]], visited: [0, 1, 2], flow: '인덱스 SEEK',
            hud: [
                ['조회', 'id > 999990', ''],
                ['대상', '인덱스 순서', ''],
                ['거치는 행', '10 행', 'good']
            ],
            focus: FOCUS
        },
        {
            key: 'done', name: '안정적인 정렬', kind: '원리', goal: 2,
            title: '안정적인 정렬',
            body: '중복 정렬값에는 id를 함께 사용합니다. 커서는 임의 페이지 이동 대신 다음 구간 탐색에 맞습니다.',
            hot: 2,
            records: {
                '0': ['(created_at, id)'],
                '1': ['seek → 999990', '다음 10행 읽기'],
                '2': ['마지막 키를', '다음 커서로']
            },
            edges: [[1, 2]], visited: [0, 1, 2], flow: '다음 커서',
            hud: [
                ['조회', '(created_at, id) 커서', ''],
                ['대상', '반환', ''],
                ['거치는 행', '10 행', 'good']
            ],
            wide: true
        }
    ];

    var ROUTES = [
        [0, 1],
        [1, 2]
    ];

    /**
     * 옆에 놓인 두 블록의 옆면 사이를 잇는 선의 양 끝.
     *
     * @param a 시작 블록
     * @param b 도착 블록
     * @returns 선의 양 끝 { x1, y1, x2, y2 }
     */
    function routeEnds(a, b) {
        return { x1: a.x + a.hw + 4, y1: a.y + BODY / 2, x2: b.x - b.hw - 4, y2: b.y + BODY / 2 };
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: 'OFFSET과 커서',
        pad: 16,
        aspect: 1.5,
        minW: 470,
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'accent', text: '이번 단계의 처리 대상' },
            { tone: 'calm', text: '다른 데이터' }
        ],

        /**
         * 요청 · 인덱스 순서 · 반환 세 노드를 한 줄로 그리고, 이번 단계의 이동(step.flow)을 노드 사이 선 위에 적는다.
         * 노드 아래에는 건너뛴 행과 읽은 행, 커서 같은 줄을 적고, 바뀐 줄은 강조한다.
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
                k.text(svg, {
                    x: (e.x1 + e.x2) / 2, y: e.y1 - HH - BODY - 8, text: step.flow, size: 10,
                    bold: true, plate: true,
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
                    x: node.x, y: node.y + 3 - rise, text: node.name, size: 11, bold: true
                });
                rows.forEach(function (row, r) {
                    var label = k.text(svg, {
                        x: node.x, y: node.y + HH + BODY + k.u(32) + r * k.u(22), text: row,
                        size: 10,
                        plate: true
                    });
                    if (hot || (before && before[r] !== row)) k.mark(label, 'label');
                });
            });
        }
    });
})();