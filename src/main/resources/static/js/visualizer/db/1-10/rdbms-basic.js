/**
 * RDBMS 기초 — 2.5D 시각화
 *
 * USERS 와 ORDERS 두 테이블을 상자로 놓고 행과 열, 기본키, 외래키를 차례로 보여준다.
 * 중복 키 삽입과 존재하지 않는 user_id 가 거부되는 모습으로 무결성 제약을 설명한다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var NODES = [
        [
            'USERS', -160, 0, ['id | name', '1 | 민준', '2 | 서연'],
            ['USERS', 'id | name', '1 | 민준', '2 | 서연', '1 | [민준]', 'PK: id | name', 'PK 2: 중복 거부']
        ],
        [
            'ORDERS', 160, 0, ['id | user_id', '101 | 1', '102 | 2'],
            [
                'ORDERS', 'id | user_id', '101 | 1', '102 | 2', '101 | 1 → 민준', '102 | 2 → 서연',
                'user_id=99: 거부'
            ]
        ]
    ];

    var GOALS = [
        '행·열·셀 구분',
        '기본키의 유일성과 NULL 금지',
        '외래키와 참조 무결성'
    ];

    var STEPS = [
        {
            key: 'intro', name: '행과 열', kind: '원리', goal: 0,
            title: '행과 열',
            body: 'id와 name은 열이며 사용자 한 명이 한 행입니다.',
            hot: 0, records: {}, edges: [], visited: [], flow: 'USERS',
            hud: [
                ['보는 것', '행과 열', ''],
                ['대상', 'USERS', ''],
                ['규칙', '행 = 사용자 한 명', '']
            ],
            wide: true
        },
        {
            key: 'cell', name: '셀', kind: '원리', goal: 0,
            title: '셀',
            body: 'id=1인 행의 name은 민준입니다.',
            hot: 0,
            records: { '0': ['id | name', '1 | [민준]', '2 | 서연'] },
            edges: [], visited: [0], flow: 'name',
            hud: [
                ['보는 것', '셀', ''],
                ['대상', 'USERS', ''],
                ['규칙', 'id=1 의 name = 민준', '']
            ],
            wide: false
        },
        {
            key: 'pkcol', name: '기본키', kind: '원리', goal: 1,
            title: '기본키',
            body: 'USERS.id는 중복과 NULL을 허용하지 않습니다.',
            hot: 0,
            records: { '0': ['PK: id | name', '1 | 민준', '2 | 서연'] },
            edges: [], visited: [0], flow: 'PK',
            hud: [
                ['보는 것', '기본키 id', ''],
                ['대상', 'USERS', ''],
                ['규칙', '중복 · NULL 불가', '']
            ],
            wide: false
        },
        {
            key: 'attempt', name: '중복 거부', kind: '원리', goal: 1,
            title: '중복 거부',
            body: 'id=2인 사용자가 있으므로 같은 키의 삽입을 거부합니다.',
            hot: 0, records: { '0': ['PK 2: 중복 거부'] }, edges: [], visited: [0], flow: '중복 2',
            hud: [
                ['보는 것', 'INSERT id=2', ''],
                ['대상', 'USERS', ''],
                ['규칙', '중복 → 거부', 'bad']
            ],
            wide: false
        },
        {
            key: 'fkcol', name: '외래키', kind: '원리', goal: 2,
            title: '외래키',
            body: '주문 101의 user_id=1은 민준을 참조합니다.',
            hot: 1,
            records: { '0': ['id | name', '1 | 민준', '2 | 서연'] },
            edges: [[1, 0]], visited: [0], flow: 'user_id=1',
            hud: [
                ['보는 것', '외래키 user_id', ''],
                ['대상', 'ORDERS', ''],
                ['규칙', '주문 101 → 민준', '']
            ],
            wide: false
        },
        {
            key: 'done', name: '참조 무결성', kind: '원리', goal: 2,
            title: '참조 무결성',
            body: '존재하지 않는 user_id는 거부됩니다. 한 사용자는 여러 주문을 가질 수 있습니다.',
            hot: 1,
            records: {
                '0': ['id | name', '1 | 민준', '2 | 서연'],
                '1': ['101 | 1 → 민준', '102 | 2 → 서연', 'user_id=99: 거부']
            },
            edges: [[1, 0]], visited: [0, 1], flow: 'FK 검사',
            hud: [
                ['보는 것', '참조 무결성', ''],
                ['대상', 'ORDERS', ''],
                ['규칙', 'user_id=99 → 거부', 'bad']
            ],
            wide: true
        }
    ];

    var ROUTES = [[1, 0]];

    /**
     * 테이블 상자의 반폭. 이름과 그 테이블에 나올 수 있는 모든 행 가운데 가장 긴 글에 맞춘다.
     *
     * @param k 그리기 도구
     * @param node 테이블 노드
     * @returns 반폭
     */
    function halfOf(k, node) {
        return node[4].reduce(function (w, row) {
            return Math.max(w, k.textW(row, 12) / 2 + 12);
        }, Math.max(72, k.textW(node[0], 11) / 2 + 12));
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: 'RDBMS 기초',
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'accent', text: '이번 단계의 처리 대상' },
            { tone: 'calm', text: '다른 데이터' }
        ],

        /**
         * USERS 와 ORDERS 테이블을 상자로 그리고 외래키 참조 방향을 선으로 잇는다.
         * 이번 단계의 테이블은 솟아오르며, 상자 아래에 행과 제약 검사 결과가 적힌다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            ROUTES.forEach(function (e) {
                var active = JSON.stringify(step.edges).indexOf(JSON.stringify(e)) >= 0;
                var a = NODES[e[0]], b = NODES[e[1]];
                var dir = b[1] > a[1] ? 1 : -1;
                var x1 = a[1] + dir * (halfOf(k, a) + 5), x2 = b[1] - dir * (halfOf(k, b) + 5);
                var y = a[2] + 15;
                k.link(svg, {
                    x1: x1, y1: y, x2: x2, y2: y, tone: active ? 'accent' : 'calm',
                    t: active ? k.ez(k.seg(t, 0.08, 0.92)) : null,
                    op: active ? 0.8 : 0.22, dash: active ? null : '5 5'
                });
                if (active && t < 1) {
                    k.text(svg, {
                        x: (x1 + x2) / 2, y: y - 58, text: step.flow, size: 10, bold: true,
                        plate: true,
                        op: 1 - k.ez(k.seg(t, 0.82, 1))
                    });
                }
            });
            NODES.forEach(function (node, i) {
                var x = node[1], y = node[2];
                var rows = step.records[i] || node[3];
                var hot = step.hot === i;
                var rise = hot ? 10 * k.back(k.seg(t, 0.15, 0.85)) : 0;
                k.box(svg, {
                    cx: x, cy: y, hw: halfOf(k, node), hh: 22, body: 30,
                    tone: hot ? 'accent' : 'calm',
                    state: hot ? 'now' : (step.visited.indexOf(i) >= 0 ? 'done' : 'idle'),
                    rise: rise
                });
                k.text(svg, { x: x, y: y + 3 - rise, text: node[0], size: 11, bold: true });
                var before = prev && (prev.records[i] || node[3]);
                var changed = prev && JSON.stringify(rows) !== JSON.stringify(before);
                rows.forEach(function (str, row) {
                    var label = k.text(svg, {
                        x: x, y: y + 86 + row * 28, text: str, size: 12, plate: true
                    });
                    if (hot || changed) k.mark(label, 'label');
                });
            });
        }
    });
})();