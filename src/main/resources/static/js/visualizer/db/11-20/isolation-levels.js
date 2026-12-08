/**
 * 트랜잭션 격리 — 2.5D 시각화
 *
 * 잔액 1000 을 읽는 T1 과 500 으로 고치는 T2 를 놓고, 읽기 시점과 커밋 시점에 따라
 * Read Committed · Repeatable Read · Serializable 이 읽는 값이 어떻게 갈리는지 따라간다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var NODES = [
        [
            'T1 읽기', -180, 0, ['잔액 1000'],
            ['T1 읽기', '잔액 1000', 'RC: 500', 'RR: 1000', 'PG RR: 팬텀 방지']
        ],
        [
            'T2 쓰기', 180, 0, ['UPDATE 500'],
            ['T2 쓰기', 'UPDATE 500', '500 (미커밋)', 'COMMIT', '충돌 → 재시도']
        ],
        ['커밋 상태', 0, 150, ['1000'], ['커밋 상태', '1000', '500']]
    ];

    var GOALS = [
        '미커밋과 커밋 상태 구분',
        'RC와 RR의 두 번째 읽기',
        '직렬화 충돌과 재시도'
    ];

    var STEPS = [
        {
            key: 'intro', name: '동시 실행', kind: '원리', goal: 0,
            title: '동시 실행',
            body: '두 트랜잭션의 읽기 시점과 커밋 시점을 비교합니다.',
            hot: 0, records: {}, edges: [], visited: [], flow: '잔액 1000',
            hud: [
                ['커밋된 값', '1000', ''],
                ['대상', 'T1 읽기', ''],
                ['T1 이 읽은 값', '—', '']
            ],
            wide: true
        },
        {
            key: 'dirty', name: '미커밋 변경', kind: '원리', goal: 0,
            title: '미커밋 변경',
            body: 'T2가 500으로 수정했지만 아직 커밋하지 않았습니다. 표준 RU는 이를 읽을 수 있습니다.',
            hot: 1, records: { '1': ['500 (미커밋)'] }, edges: [[1, 0]], visited: [0], flow: '미커밋 500',
            hud: [
                ['커밋된 값', '1000 (T2 미커밋 500)', ''],
                ['대상', 'T2 쓰기', ''],
                ['T1 이 읽은 값', '표준 RU 는 500 을 읽을 수 있음', 'warn']
            ],
            wide: false
        },
        {
            key: 'rc', name: 'Read Committed', kind: '원리', goal: 1,
            title: 'Read Committed',
            body: 'PostgreSQL은 RU도 RC로 처리합니다. 미커밋 500 대신 1000을 읽습니다.',
            hot: 0, records: { '1': ['500 (미커밋)'] }, edges: [[2, 0]], visited: [0, 1],
            flow: 'RC 1000',
            hud: [
                ['커밋된 값', '1000', ''],
                ['대상', 'T1 읽기', ''],
                ['T1 이 읽은 값', '1000 (RC)', 'good']
            ],
            wide: false
        },
        {
            key: 'commit', name: 'T2 커밋', kind: '원리', goal: 1,
            title: 'T2 커밋',
            body: '커밋된 값이 500이 되었습니다.',
            hot: 2,
            records: { '1': ['COMMIT'], '2': ['500'] },
            edges: [[1, 2]], visited: [0, 1], flow: 'COMMIT',
            hud: [
                ['커밋된 값', '500', ''],
                ['대상', '커밋 상태', ''],
                ['T1 이 읽은 값', '—', '']
            ],
            wide: false
        },
        {
            key: 'repeat', name: '다시 읽기', kind: '원리', goal: 2,
            title: '다시 읽기',
            body: 'RC는 다음 문장에서 500을 봅니다. RR은 같은 트랜잭션의 스냅샷 1000을 유지합니다.',
            hot: 0,
            records: { '0': ['RC: 500', 'RR: 1000'], '1': ['COMMIT'], '2': ['500'] },
            edges: [[2, 0]], visited: [0, 1, 2], flow: 'RC / RR',
            hud: [
                ['커밋된 값', '500', ''],
                ['대상', 'T1 읽기', ''],
                ['T1 이 읽은 값', 'RC 500 · RR 1000', '']
            ],
            wide: false
        },
        {
            key: 'done', name: 'Serializable', kind: '원리', goal: 2,
            title: 'Serializable',
            body: '직렬 실행과 같은 결과를 보장하도록 충돌을 감지합니다. 직렬화 실패 시 전체 트랜잭션을 재시도합니다.',
            hot: 1,
            records: { '0': ['PG RR: 팬텀 방지'], '1': ['충돌 → 재시도'], '2': ['500'] },
            edges: [], visited: [0, 1, 2], flow: '재시도',
            hud: [
                ['커밋된 값', '500', ''],
                ['대상', 'T2 쓰기', ''],
                ['T1 이 읽은 값', '직렬화 실패 → 재시도', 'warn']
            ],
            wide: true
        }
    ];

    var ROUTES = [
        [1, 0],
        [2, 0],
        [1, 2]
    ];

    var LABEL_Y = 80, LABEL_GAP = 24;

    /**
     * 상자 반폭. 상자 안에는 이름만 들어가므로 이름 폭으로 정한다.
     *
     * @param k 그리기 도구
     * @param name 상자 이름
     * @returns 상자 반폭
     */
    function boxHw(k, name) {
        return Math.max(60, k.textW(name, 11) / 2 + 16);
    }

    /**
     * 경로의 양 끝점. 같은 줄이면 마주 보는 옆면끼리, 아니면 위아래 모서리끼리 잇는다.
     *
     * @param k 그리기 도구
     * @param a 출발 노드
     * @param b 도착 노드
     * @returns 점 두 개 { x1, y1, x2, y2 }
     */
    function routeEnds(k, a, b) {
        var ha = boxHw(k, a[0]), hb = boxHw(k, b[0]);
        var dir = b[1] >= a[1] ? 1 : -1;
        if (a[2] === b[2]) return {
            x1: a[1] + dir * ha, y1: a[2] + 14, x2: b[1] - dir * hb, y2: b[2] + 14
        };
        var down = b[2] > a[2];
        return {
            x1: a[1] + dir * ha * 0.5, y1: down ? a[2] + 40 : a[2] - 14,
            x2: b[1] - dir * hb * 0.5, y2: down ? b[2] - 16 : b[2] + 40
        };
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: '트랜잭션 격리',
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'accent', text: '이번 단계의 처리 대상' },
            { tone: 'calm', text: '다른 데이터' }
        ],

        /**
         * T1 · T2 · 커밋 상태 세 상자를 입체 블록으로 그리고, 이번 단계에 읽고 쓰는 쪽을 밝힌다.
         * 상자 아래에는 단계별 값(미커밋 500, RC 500, RR 1000 ...)을 적고, 데이터가 오가는 경로는 선으로 잇는다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            ROUTES.forEach(function (e) {
                var active = step.edges.some(function (c) {
                    return c[0] === e[0] && c[1] === e[1];
                });
                var o = routeEnds(k, NODES[e[0]], NODES[e[1]]);
                var progress = k.ez(k.seg(t, 0.08, 0.92));
                k.link(svg, {
                    x1: o.x1, y1: o.y1, x2: o.x2, y2: o.y2, tone: active ? 'accent' : 'calm',
                    t: active ? progress : null, op: active ? 0.8 : 0.22,
                    dash: active ? null : '5 5'
                });
                if (!active || t >= 1) return;
                k.text(svg, {
                    x: k.lerp(o.x1, o.x2, progress), y: k.lerp(o.y1, o.y2, progress) - 20,
                    text: step.flow, size: 10,
                    bold: true, plate: true, op: 1 - k.ez(k.seg(t, 0.82, 1))
                });
            });

            NODES.forEach(function (node, i) {
                var x = node[1], y = node[2], hot = step.hot === i;
                var rows = step.records[i] || node[3];
                var rise = hot ? 10 * k.back(k.seg(t, 0.15, 0.85)) : 0;
                k.box(svg, {
                    cx: x, cy: y, hw: boxHw(k, node[0]), hh: 22, body: 30,
                    tone: hot ? 'accent' : 'calm',
                    state: hot ? 'now' : (step.visited.indexOf(i) >= 0 ? 'done' : 'idle'),
                    rise: rise
                });
                k.text(svg, { x: x, y: y + 3 - rise, text: node[0], size: 11, bold: true });
                var before = JSON.stringify(prev ? prev.records[i] || node[3] : rows);
                rows.forEach(function (row, r) {
                    var label = k.text(svg, {
                        x: x, y: y + LABEL_Y + r * LABEL_GAP, text: row, size: 10, plate: true
                    });
                    if (hot || JSON.stringify(rows) !== before) k.mark(label, 'label');
                });
            });
        }
    });
})();