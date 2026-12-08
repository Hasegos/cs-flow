/**
 * 샤딩 — 2.5D 시각화
 *
 * 라우터와 샤드 세 개를 상자로 놓고 키가 어느 샤드로 가는지 보여준다.
 * 해시와 범위 라우팅을 비교하고, 범위 조회와 핫스팟이 맞바뀌는 모습을 설명한다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var NODES = [
        ['라우터', 0, -120, ['key % 3'], ['라우터', 'key % 3', '범위 라우팅']],
        ['Shard 0', -210, 40, [], ['Shard 0', '303', '1 ~ 100']],
        ['Shard 1', 0, 40, [], ['Shard 1', '301', '101 ~ 200']],
        ['Shard 2', 210, 40, [], ['Shard 2', '302', '201 이상', '301 ~ 400 집중']]
    ];

    var GOALS = [
        '키별 저장 위치 분리',
        '해시와 범위 라우팅',
        '범위 조회와 핫스팟의 교환'
    ];

    var STEPS = [
        {
            key: 'intro', name: '서로 다른 데이터', kind: '원리', goal: 0,
            title: '서로 다른 데이터',
            body: '복제와 달리 샤드는 데이터를 나누어 저장합니다.',
            hot: 0, records: {}, edges: [], visited: [], flow: 'key % 3',
            hud: [
                ['라우팅', 'key % 3', ''],
                ['대상', '라우터', ''],
                ['샤드별 키', '—', '']
            ],
            wide: true
        },
        {
            key: 'hash', name: '키 301', kind: '원리', goal: 0,
            title: '키 301',
            body: '301 % 3 = 1이므로 Shard 1로 갑니다.',
            hot: 2, records: { '2': ['301'] }, edges: [[0, 2]], visited: [0], flow: '301 → 1',
            hud: [
                ['라우팅', '301 % 3 = 1', ''],
                ['대상', 'Shard 1', ''],
                ['샤드별 키', 'S1: 301', '']
            ],
            wide: false
        },
        {
            key: 'hash', name: '키 302', kind: '원리', goal: 1,
            title: '키 302',
            body: '302 % 3 = 2이므로 Shard 2로 갑니다.',
            hot: 3, records: { '2': ['301'], '3': ['302'] }, edges: [[0, 3]], visited: [0, 2],
            flow: '302 → 2',
            hud: [
                ['라우팅', '302 % 3 = 2', ''],
                ['대상', 'Shard 2', ''],
                ['샤드별 키', 'S1: 301 · S2: 302', '']
            ],
            wide: false
        },
        {
            key: 'hash', name: '키 303', kind: '원리', goal: 1,
            title: '키 303',
            body: '303 % 3 = 0이므로 Shard 0으로 갑니다.',
            hot: 1,
            records: { '1': ['303'], '2': ['301'], '3': ['302'] },
            edges: [[0, 1]], visited: [0, 2, 3], flow: '303 → 0',
            hud: [
                ['라우팅', '303 % 3 = 0', ''],
                ['대상', 'Shard 0', ''],
                ['샤드별 키', 'S0: 303 · S1: 301 · S2: 302', '']
            ],
            wide: false
        },
        {
            key: 'range', name: '범위 핫스팟', kind: '원리', goal: 2,
            title: '범위 핫스팟',
            body: '범위를 1~100, 101~200, 201 이상으로 나누면 신규 301~400은 마지막 샤드에 몰립니다.',
            hot: 3,
            records: {
                '0': ['범위 라우팅'], '1': ['1 ~ 100'], '2': ['101 ~ 200'],
                '3': ['201 이상', '301 ~ 400 집중']
            },
            edges: [[0, 3]], visited: [0, 2, 3, 1], flow: '301~400',
            hud: [
                ['라우팅', '범위 1~100 · 101~200 · 201~', ''],
                ['대상', 'Shard 2', ''],
                ['샤드별 키', '301~400 이 Shard 2 에 몰림', 'warn']
            ],
            wide: false
        },
        {
            key: 'done', name: '조회와 분산', kind: '원리', goal: 2,
            title: '조회와 분산',
            body: '해시는 쓰기를 분산하지만 범위 조회는 여러 샤드를 확인합니다. 범위는 조회가 쉽지만 쏠릴 수 있습니다.',
            hot: 0,
            records: {
                '0': ['범위 라우팅'], '1': ['1 ~ 100'], '2': ['101 ~ 200'],
                '3': ['201 이상', '301 ~ 400 집중']
            },
            edges: [[0, 1], [0, 2], [0, 3]], visited: [0, 2, 3, 1], flow: '범위 조회',
            hud: [
                ['라우팅', '해시 vs 범위', ''],
                ['대상', '라우터', ''],
                ['샤드별 키', '범위 조회는 여러 샤드를 확인', '']
            ],
            wide: true
        }
    ];

    var ROUTES = [
        [0, 2],
        [0, 3],
        [0, 1]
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
     * 라우터 아래쪽 모서리에서 샤드 위쪽 모서리까지 잇는 경로의 끝점.
     *
     * @param k 그리기 도구
     * @param a 라우터
     * @param b 샤드
     * @returns 점 두 개 { x1, y1, x2, y2 }
     */
    function routeEnds(k, a, b) {
        var dir = b[1] > a[1] ? 1 : (b[1] < a[1] ? -1 : 0);
        return {
            x1: a[1] + dir * boxHw(k, a[0]) * 0.5, y1: a[2] + 44,
            x2: b[1] - dir * boxHw(k, b[0]) * 0.5, y2: b[2] - 16
        };
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: '샤딩',
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'accent', text: '이번 단계의 처리 대상' },
            { tone: 'calm', text: '다른 데이터' }
        ],

        /**
         * 라우터 · 샤드 세 상자를 입체 블록으로 그리고, 이번 키가 가는 경로를 밝힌다.
         * 샤드 아래에는 저장된 키와 담당 범위를 적고, 라우터의 규칙은 경로와 겹치지 않게 오른쪽에 적는다.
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
                    x: k.lerp(o.x1, o.x2, progress), y: k.lerp(o.y1, o.y2, progress),
                    text: step.flow,
                    size: 10,
                    bold: true, plate: true, op: 1 - k.ez(k.seg(t, 0.82, 1))
                });
            });

            NODES.forEach(function (node, i) {
                var x = node[1], y = node[2], hot = step.hot === i, hw = boxHw(k, node[0]);
                var rows = step.records[i] || node[3];
                var rise = hot ? 10 * k.back(k.seg(t, 0.15, 0.85)) : 0;
                k.box(svg, {
                    cx: x, cy: y, hw: hw, hh: 22, body: 30, tone: hot ? 'accent' : 'calm',
                    state: hot ? 'now' : (step.visited.indexOf(i) >= 0 ? 'done' : 'idle'),
                    rise: rise
                });
                k.text(svg, { x: x, y: y + 3 - rise, text: node[0], size: 11, bold: true });
                var before = JSON.stringify(prev ? prev.records[i] || node[3] : rows);
                rows.forEach(function (row, r) {
                    var label = i === 0
                        ? k.text(svg, {
                            x: x + hw + 10, y: y + 8 + r * LABEL_GAP, anchor: 'start', text: row,
                            size: 10, plate: true
                        })
                        : k.text(svg, {
                            x: x, y: y + LABEL_Y + r * LABEL_GAP, text: row, size: 10, plate: true
                        });
                    if (hot || JSON.stringify(rows) !== before) k.mark(label, 'label');
                });
            });
        }
    });
})();