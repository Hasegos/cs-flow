/**
 * 쿼리 실행 계획 — 2.5D 시각화
 *
 * 조건 상자에서 풀 스캔과 인덱스 두 경로로 갈라지는 비용을 비교한다.
 * 희귀한 조건에서는 인덱스가, 흔한 조건에서는 풀 스캔이 싸다는 것을 비용 숫자로 보여준다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var NODES = [
        ['조건', 0, -110, ['grade = VIP'], ['조건', 'grade = VIP', 'grade = NORMAL']],
        ['풀 스캔', -170, 70, ['1000행 순차 읽기'], ['풀 스캔', '1000행 순차 읽기', '비용 1000', '선택: 순차 스캔']],
        [
            '인덱스', 170, 70, ['탐색 + 랜덤 접근'],
            ['인덱스', '탐색 + 랜덤 접근', '20 + 10 × 4 = 60', '비용 3220', '희귀 조건에 유리']
        ]
    ];

    var GOALS = [
        '조건에 맞는 행의 비율',
        '순차 접근과 인덱스 비용 계산',
        'EXPLAIN에서 선택 경로 확인'
    ];

    var STEPS = [
        {
            key: 'intro', name: '비용 기반 선택', kind: '원리', goal: 0,
            title: '비용 기반 선택',
            body: '인덱스가 있어도 비용에 따라 풀 스캔을 선택할 수 있습니다.',
            hot: 0, records: {}, edges: [], visited: [], flow: 'VIP',
            hud: [
                ['조건', 'grade = VIP', ''],
                ['대상', '조건', ''],
                ['비용', '계산 전', '']
            ],
            wide: true
        },
        {
            key: 'full-cost', name: '순차 접근 비용', kind: '원리', goal: 0,
            title: '순차 접근 비용',
            body: '설명용 모델에서 전체 1000행의 순차 접근 비용은 1000입니다.',
            hot: 1, records: { '1': ['비용 1000'] }, edges: [[0, 1]], visited: [0], flow: '1000행',
            hud: [
                ['조건', 'grade = VIP', ''],
                ['대상', '풀 스캔', ''],
                ['비용', '풀 스캔 1000', '']
            ],
            wide: false
        },
        {
            key: 'index-cost', name: '희귀 조건', kind: '원리', goal: 1,
            title: '희귀 조건',
            body: 'VIP가 10행이면 인덱스 탐색 20 + 10 × 4 = 60입니다.',
            hot: 2,
            records: { '1': ['비용 1000'], '2': ['20 + 10 × 4 = 60'] },
            edges: [[0, 2]], visited: [0, 1], flow: '비용 60',
            hud: [
                ['조건', 'grade = VIP (10 행)', ''],
                ['대상', '인덱스', ''],
                ['비용', '인덱스 20 + 10 × 4 = 60', '']
            ],
            wide: false
        },
        {
            key: 'decide', name: '인덱스 선택', kind: '원리', goal: 1,
            title: '인덱스 선택',
            body: '60 < 1000이므로 VIP 조건에는 인덱스가 유리합니다.',
            hot: 2,
            records: { '1': ['비용 1000'], '2': ['20 + 10 × 4 = 60'] },
            edges: [[0, 2]], visited: [0, 1, 2], flow: '인덱스 선택',
            hud: [
                ['조건', 'grade = VIP', ''],
                ['대상', '인덱스', ''],
                ['비용', '60 < 1000 → 인덱스', 'good']
            ],
            wide: false
        },
        {
            key: 'index-cost', name: '흔한 조건', kind: '원리', goal: 2,
            title: '흔한 조건',
            body: 'NORMAL이 800행이면 20 + 800 × 4 = 3220으로 풀 스캔보다 비쌉니다.',
            hot: 1,
            records: { '0': ['grade = NORMAL'], '1': ['비용 1000'], '2': ['비용 3220'] },
            edges: [[0, 1]], visited: [0, 1, 2], flow: 'NORMAL',
            hud: [
                ['조건', 'grade = NORMAL (800 행)', ''],
                ['대상', '풀 스캔', ''],
                ['비용', '3220 > 1000 → 풀 스캔', 'warn']
            ],
            wide: false
        },
        {
            key: 'done', name: 'EXPLAIN으로 확인', kind: '원리', goal: 2,
            title: 'EXPLAIN으로 확인',
            body: '이 비용은 설명용입니다. 실제 계획의 접근 경로와 예상 행 수를 확인합니다.',
            hot: 1,
            records: { '0': ['grade = NORMAL'], '1': ['선택: 순차 스캔'], '2': ['희귀 조건에 유리'] },
            edges: [[0, 1]], visited: [0, 1, 2], flow: '풀 스캔',
            hud: [
                ['조건', 'grade = NORMAL', ''],
                ['대상', '풀 스캔', ''],
                ['비용', 'EXPLAIN 으로 확인', '']
            ],
            wide: true
        }
    ];

    var ROUTES = [
        [0, 1],
        [0, 2]
    ];

    STEPS.forEach(function (s) {
        s.focus = '-300 -200 600 380';
    });

    window.CsFlow.viz25.stage({
        mount: mount,
        title: '쿼리 실행 계획',
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'accent', text: '이번 단계의 처리 대상' },
            { tone: 'calm', text: '다른 데이터' }
        ],

        /**
         * 조건 상자에서 풀 스캔과 인덱스로 뻗는 두 경로를 그린다. 이번 단계에서 비교하는 경로는
         * 진하게 이어지고, 각 상자 옆에 그 방식의 비용 계산과 선택 결과가 적힌다.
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
                var x1 = a[1] + (b[1] < a[1] ? -80 : 80), y2 = b[2] - 24;
                k.link(svg, {
                    x1: x1, y1: a[2], x2: b[1], y2: y2,
                    tone: active ? 'accent' : 'calm', t: active ? progress : null,
                    op: active ? 0.8 : 0.22, dash: active ? null : '5 5'
                });
                if (active && t < 1) {
                    k.text(svg, {
                        x: k.lerp(x1, b[1], progress), y: k.lerp(a[2], y2, progress) - 4,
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
                    cx: x, cy: y, hw: 80, hh: 22, body: 30, tone: hot ? 'accent' : 'calm',
                    state: hot ? 'now' : (step.visited.indexOf(i) >= 0 ? 'done' : 'idle'),
                    rise: rise
                });
                k.text(svg, { x: x, y: y + 3 - rise, text: node[0], size: 11, bold: true });
                for (row = 0; row < rows.length; row++) {
                    var label = k.text(svg, {
                        x: x, y: i === 0 ? y - 64 - row * 26 : y + 82 + row * 26, text: rows[row],
                        size: 10.5,
                        bold: hot, plate: true, wrap: 300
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