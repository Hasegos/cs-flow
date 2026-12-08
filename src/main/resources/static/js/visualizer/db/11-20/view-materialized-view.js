/**
 * 뷰와 구체화 뷰 — 2.5D 시각화
 *
 * orders 의 지역별 합계를 일반 뷰는 조회할 때마다 계산하고 구체화 뷰는 저장해 두는 차이를,
 * 원본이 바뀐 뒤 저장본이 오래되는 것과 REFRESH 로 갱신되는 것까지 따라간다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var NODES = [
        [
            'orders', -250, 20, ['KR 100', 'KR 250', 'US 200'],
            ['orders', 'KR 100', 'KR 250', 'US 200', 'KR 100 + 250 + 150', 'KR 합계 500']
        ],
        ['VIEW', 150, -100, ['쿼리 정의만 저장'], ['VIEW', '쿼리 정의만 저장', 'KR 350 | US 200', '최신 원본 계산']],
        [
            'MATERIALIZED', 150, 130, [],
            ['MATERIALIZED', 'KR 350 | US 200', 'KR 350 (오래됨)', 'KR 500 | US 200', '빠른 저장본 조회']
        ]
    ];

    var GOALS = [
        '쿼리 정의와 결과 저장 구별',
        '원본 변경 후 저장본 지연',
        'REFRESH의 비용과 조회 제약'
    ];

    var STEPS = [
        {
            key: 'intro', name: '일반 뷰', kind: '원리', goal: 0,
            title: '일반 뷰',
            body: '일반 뷰는 결과 데이터 대신 SELECT 정의를 저장합니다.',
            hot: 1, records: {}, edges: [[0, 1]], visited: [], flow: 'SELECT 정의',
            hud: [
                ['원본 KR 합계', '350', ''],
                ['대상', 'VIEW', ''],
                ['저장본 KR', '—', '']
            ],
            wide: true
        },
        {
            key: 'select', name: '조회 시 계산', kind: '원리', goal: 0,
            title: '조회 시 계산',
            body: '일반 뷰 조회는 원본에서 KR 350, US 200을 계산합니다.',
            hot: 1, records: { '1': ['KR 350 | US 200'] }, edges: [[0, 1]], visited: [1],
            flow: 'SUM',
            hud: [
                ['원본 KR 합계', '350', ''],
                ['대상', 'VIEW', ''],
                ['저장본 KR', '— (조회 때 계산)', '']
            ],
            wide: false
        },
        {
            key: 'create', name: '구체화', kind: '원리', goal: 0,
            title: '구체화',
            body: '구체화 뷰는 실행한 쿼리 결과를 저장합니다.',
            hot: 2,
            records: { '1': ['KR 350 | US 200'], '2': ['KR 350 | US 200'] },
            edges: [[0, 2]], visited: [1], flow: 'CREATE',
            hud: [
                ['원본 KR 합계', '350', ''],
                ['대상', 'MATERIALIZED', ''],
                ['저장본 KR', '350', 'good']
            ],
            wide: false
        },
        {
            key: 'insert', name: '원본 변경', kind: '원리', goal: 1,
            title: '원본 변경',
            body: 'KR 150을 추가합니다. 원본 합계는 500이지만 저장본은 350입니다.',
            hot: 0,
            records: {
                '0': ['KR 100 + 250 + 150', 'US 200'], '1': ['KR 350 | US 200'],
                '2': ['KR 350 (오래됨)']
            },
            edges: [], visited: [1, 2], flow: 'INSERT KR150',
            hud: [
                ['원본 KR 합계', '500', ''],
                ['대상', 'orders', ''],
                ['저장본 KR', '350 (오래됨)', 'bad']
            ],
            wide: false
        },
        {
            key: 'stale', name: '저장본 조회', kind: '원리', goal: 1,
            title: '저장본 조회',
            body: '저장된 결과를 빠르게 읽지만 자동으로 최신 상태가 되지는 않습니다.',
            hot: 2,
            records: { '0': ['KR 합계 500'], '1': ['KR 350 | US 200'], '2': ['KR 350 (오래됨)'] },
            edges: [], visited: [1, 2, 0], flow: 'SELECT 저장본',
            hud: [
                ['원본 KR 합계', '500', ''],
                ['대상', 'MATERIALIZED', ''],
                ['저장본 KR', '350 (오래됨)', 'bad']
            ],
            wide: false
        },
        {
            key: 'refresh', name: 'REFRESH', kind: '원리', goal: 2,
            title: 'REFRESH',
            body: '원본을 다시 계산해 KR 합계를 500으로 갱신합니다.',
            hot: 2,
            records: { '0': ['KR 합계 500'], '1': ['KR 350 | US 200'], '2': ['KR 500 | US 200'] },
            edges: [[0, 2]], visited: [1, 2, 0], flow: 'REFRESH',
            hud: [
                ['원본 KR 합계', '500', ''],
                ['대상', 'MATERIALIZED', ''],
                ['저장본 KR', '500', 'good']
            ],
            wide: false
        },
        {
            key: 'done', name: '조회와 신선도', kind: '원리', goal: 2,
            title: '조회와 신선도',
            body: '일반 REFRESH는 조회를 막습니다. CONCURRENTLY는 필요한 UNIQUE 인덱스가 있어야 하며 갱신 중 이전 값을 읽게 합니다.',
            hot: 1,
            records: { '0': ['KR 합계 500'], '1': ['최신 원본 계산'], '2': ['빠른 저장본 조회'] },
            edges: [[0, 1], [0, 2]], visited: [1, 2, 0], flow: '조회 비교',
            hud: [
                ['원본 KR 합계', '500', ''],
                ['대상', 'VIEW', ''],
                ['저장본 KR', '500 · 갱신은 REFRESH', '']
            ],
            wide: true
        }
    ];

    var ROUTES = [
        [0, 1],
        [0, 2]
    ];

    STEPS.forEach(function (s) {
        s.focus = '-350 -170 650 440';
    });

    /**
     * 상자 이름에 맞춘 상자의 반폭.
     *
     * @param k 그리기 도구
     * @param node 상자 [이름, x, y, 첫 행, 쓰는 글자]
     * @returns 반폭
     */
    function halfW(k, node) {
        return Math.max(72, k.textW(node[0], 11) / 2 + 14);
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: '뷰와 구체화 뷰',
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'accent', text: '이번 단계의 처리 대상' },
            { tone: 'calm', text: '다른 데이터' }
        ],

        /**
         * orders · VIEW · MATERIALIZED 세 상자를 입체 블록으로 그리고, 각 상자 아래에 합계 값과 오래됨 표시를 적는다.
         * 원본에서 뷰와 저장본으로 가는 경로를 선으로 잇는다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            var i, row;
            ROUTES.forEach(function (e) {
                var active = JSON.stringify(step.edges).indexOf(JSON.stringify(e)) >= 0;
                var a = NODES[e[0]], b = NODES[e[1]];
                var progress = k.ez(k.seg(t, 0.08, 0.92));
                var x1 = a[1] + halfW(k, a), x2 = b[1] - halfW(k, b);
                k.link(svg, {
                    x1: x1, y1: a[2], x2: x2, y2: b[2],
                    tone: active ? 'accent' : 'calm', t: active ? progress : null,
                    op: active ? 0.8 : 0.22, dash: active ? null : '5 5'
                });
                if (active && t < 1) {
                    k.text(svg, {
                        x: k.lerp(x1, x2, progress), y: k.lerp(a[2], b[2], progress) - 18,
                        text: step.flow, size: 10, bold: true, plate: true,
                        op: 1 - k.ez(k.seg(t, 0.82, 1))
                    });
                }
            });
            for (i = 0; i < NODES.length; i++) {
                var node = NODES[i], x = node[1], y = node[2];
                var rows = step.records[i] || node[3];
                var hot = step.hot === i;
                var rise = hot ? 10 * k.back(k.seg(t, 0.15, 0.85)) : 0;
                k.box(svg, {
                    cx: x, cy: y, hw: halfW(k, node), hh: 22, body: 30,
                    tone: hot ? 'accent' : 'calm',
                    state: hot ? 'now' : (step.visited.indexOf(i) >= 0 ? 'done' : 'idle'),
                    rise: rise
                });
                k.text(svg, { x: x, y: y + 3 - rise, text: node[0], size: 11, bold: true });
                for (row = 0; row < rows.length; row++) {
                    var label = k.text(svg, {
                        x: x, y: y + 82 + row * 26, text: rows[row], size: 10.5, bold: hot,
                        plate: true,
                        wrap: 300
                    });
                    var was = prev && (prev.records[i] || node[3]);
                    if (hot || (prev && JSON.stringify(rows) !== JSON.stringify(was))) {
                        k.mark(label, 'label');
                    }
                }
            }
        }
    });
})();