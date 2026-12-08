/**
 * OLTP와 OLAP — 2.5D 시각화
 *
 * 같은 주문 행을 두고, 한 건을 찾고 고치는 OLTP 처리와 여러 행을 읽어 지역별로 합산하는
 * OLAP 처리가 읽는 범위와 작업 형태에서 어떻게 다른지 견준다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var NODES = [
        [
            '주문 행', -180, -40, ['id | 지역 | 금액', '1 | KR | 100', '2 | US | 200', '3 | KR | 250'],
            [
                '주문 행', 'id | 지역 | 금액', '1 | KR | 100', '2 | US | 200', '3 | KR | 250',
                '[1 | KR | 100]', '1 | KR | 150'
            ]
        ],
        ['지역 집계', 180, 80, [], ['지역 집계', 'KR | 400', 'US | 200']]
    ];

    var GOALS = [
        '행 단위 거래 처리',
        '여러 행을 읽는 집계',
        '원본 변경과 집계 결과 비교'
    ];

    var STEPS = [
        {
            key: 'intro', name: '같은 원본', kind: '원리', goal: 0,
            title: '같은 원본',
            body: '주문 원본에서 짧은 거래 처리와 대량 집계를 비교합니다.',
            hot: 0, records: {}, edges: [], visited: [], flow: '주문',
            hud: [
                ['작업', '—', ''],
                ['대상', '주문 행', ''],
                ['읽은 행', '—', '']
            ],
            wide: true
        },
        {
            key: 'point', name: 'OLTP 단건 조회', kind: '원리', goal: 0,
            title: 'OLTP 단건 조회',
            body: '기본키로 주문 1 한 건을 찾아 읽습니다.',
            hot: 0,
            records: { '0': ['[1 | KR | 100]', '2 | US | 200', '3 | KR | 250'] },
            edges: [], visited: [0], flow: 'id=1',
            hud: [
                ['작업', 'OLTP 단건 조회', ''],
                ['대상', '주문 행', ''],
                ['읽은 행', '1 행', 'good']
            ],
            wide: false
        },
        {
            key: 'write', name: 'OLTP 수정', kind: '원리', goal: 1,
            title: 'OLTP 수정',
            body: '주문 한 건의 금액을 갱신하고 짧게 커밋합니다.',
            hot: 0,
            records: { '0': ['1 | KR | 150', '2 | US | 200', '3 | KR | 250'] },
            edges: [], visited: [0], flow: 'UPDATE 150',
            hud: [
                ['작업', 'OLTP 수정 (100 → 150)', ''],
                ['대상', '주문 행', ''],
                ['읽은 행', '1 행', 'good']
            ],
            wide: false
        },
        {
            key: 'scan', name: 'OLAP 넓은 읽기', kind: '원리', goal: 1,
            title: 'OLAP 넓은 읽기',
            body: '수정된 금액(150)까지 포함해 지역별 합계를 계산합니다. 여러 주문 행을 함께 읽습니다.',
            hot: 1,
            records: { '0': ['id | 지역 | 금액', '1 | KR | 150', '2 | US | 200', '3 | KR | 250'] },
            edges: [[0, 1]], visited: [0], flow: '전체 읽기',
            hud: [
                ['작업', 'OLAP 지역별 합계', ''],
                ['대상', '지역 집계', ''],
                ['읽은 행', '3 행 (전체)', 'warn']
            ],
            wide: false
        },
        {
            key: 'aggregate', name: '집계 결과', kind: '원리', goal: 2,
            title: '집계 결과',
            body: 'KR = 150 + 250 = 400, US = 200을 계산합니다.',
            hot: 1,
            records: {
                '0': ['id | 지역 | 금액', '1 | KR | 150', '2 | US | 200', '3 | KR | 250'],
                '1': ['KR | 400', 'US | 200']
            },
            edges: [[0, 1]], visited: [0, 1], flow: 'SUM(amount)',
            hud: [
                ['작업', 'KR 400 · US 200', ''],
                ['대상', '지역 집계', ''],
                ['읽은 행', '3 행 (전체)', 'warn']
            ],
            wide: false
        },
        {
            key: 'done', name: '작업 형태', kind: '원리', goal: 2,
            title: '작업 형태',
            body: 'OLTP는 적은 행의 잦은 읽기·쓰기, OLAP은 많은 행을 읽는 분석에 초점을 맞춥니다.',
            hot: 0,
            records: {
                '0': ['id | 지역 | 금액', '1 | KR | 150', '2 | US | 200', '3 | KR | 250'],
                '1': ['KR | 400', 'US | 200']
            },
            edges: [[0, 1]], visited: [0, 1], flow: '거래 / 집계',
            hud: [
                ['작업', 'OLTP 적은 행 · OLAP 많은 행', ''],
                ['대상', '주문 행', ''],
                ['읽은 행', '—', '']
            ],
            wide: true
        }
    ];

    var ROUTES = [[0, 1]];

    /**
     * 상자 이름과 아래 행 가운데 가장 긴 글자에 맞춘 상자의 반폭.
     *
     * @param k 그리기 도구
     * @param node 상자 [이름, x, y, 첫 행, 폭을 잴 글자]
     * @returns 반폭
     */
    function halfW(k, node) {
        var w = Math.max(72, k.textW(node[0], 11) / 2 + 12);
        for (var i = 0; i < node[4].length; i++) w = Math.max(w, k.textW(node[4][i], 10) / 2 + 12);
        return w;
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: 'OLTP와 OLAP',
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'accent', text: '이번 단계의 처리 대상' },
            { tone: 'calm', text: '다른 데이터' }
        ],

        /**
         * 주문 행 상자와 지역 집계 상자를 입체 블록으로 그리고, 각 상자 아래에 행과 집계 값을 적는다.
         * 집계 단계에서는 주문 행에서 집계로 가는 선을 따라 계산식이 흐른다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            var i, e, a, b, node, rows, row, x, y, w, hot, label, rise, progress, px, py, active,
                x1,
                x2;
            for (i = 0; i < ROUTES.length; i++) {
                e = ROUTES[i];
                active = JSON.stringify(step.edges).indexOf(JSON.stringify(e)) >= 0;
                a = NODES[e[0]];
                b = NODES[e[1]];
                x1 = a[1] + halfW(k, a);
                x2 = b[1] - halfW(k, b);
                k.link(svg, { x1: x1, y1: a[2], x2: x2, y2: b[2],
                    tone: active ? 'accent' : 'calm', t: active ? k.ez(k.seg(t, 0.08, 0.92)) : null,
                    op: active ? 0.8 : 0.22, dash: active ? null : '5 5' });
                if (active && t < 1) {
                    progress = k.ez(k.seg(t, 0.08, 0.92));
                    px = k.lerp(x1, x2, progress);
                    py = k.lerp(a[2], b[2], progress) - 20;
                    k.text(svg, { x: px, y: py, text: step.flow, size: 10, bold: true, plate: true,
                        op: 1 - k.ez(k.seg(t, 0.82, 1)) });
                }
            }
            for (i = 0; i < NODES.length; i++) {
                node = NODES[i];
                x = node[1];
                y = node[2];
                rows = step.records[i] || node[3];
                hot = step.hot === i;
                w = halfW(k, node);
                rise = hot ? 10 * k.back(k.seg(t, 0.15, 0.85)) : 0;
                k.box(svg, { cx: x, cy: y, hw: w, hh: 22, body: 30,
                    tone: hot ? 'accent' : 'calm',
                    state: hot ? 'now' : (step.visited.indexOf(i) >= 0 ? 'done' : 'idle'),
                    rise: rise });
                k.text(svg, { x: x, y: y + 3 - rise, text: node[0], size: 11, bold: true });
                for (row = 0; row < rows.length; row++) {
                    label = k.text(svg, {
                        x: x, y: y + 82 + row * 22, text: rows[row], size: 10, plate: true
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