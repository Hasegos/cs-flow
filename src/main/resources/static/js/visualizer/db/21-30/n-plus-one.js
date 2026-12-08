/**
 * N+1 쿼리 — 2.5D 시각화
 *
 * 팀 목록 쿼리 1번과 팀마다 나가는 멤버 조회 N번이 쿼리 횟수를 키우는 과정과,
 * JOIN FETCH 와 배치 조회가 이를 1회와 2회로 줄이는 흐름을 영속성 컨텍스트와 DB 사이에서 보여 준다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var NODES = [
        [
            '영속성 컨텍스트', -200, 0, ['Team 1~5', 'members: 지연'],
            [
                '영속성 컨텍스트', 'Team 1~5', 'members: 지연', 'Team 1 초기화', '쿼리 누적 2', 'Team 1~5 초기화',
                '쿼리 누적 6', '쿼리 1회', '쿼리 총 2회', 'N+1: 6회', 'fetch: 1회', 'batch: 2회'
            ]
        ],
        ['DB', 180, 0, ['팀 5개', '멤버 15명'], ['DB', '팀 5개', '멤버 15명', '조인 결과 15행', 'IN으로 멤버 15명']]
    ];

    var GOALS = [
        '지연 로딩이 추가 SELECT를 만드는 순간',
        'JOIN FETCH로 왕복 줄이기',
        '배치 조회와 페이징의 선택'
    ];

    var STEPS = [
        {
            key: 'intro', name: '팀 목록', kind: '원리', goal: 0,
            title: '팀 목록',
            body: '팀 목록 쿼리 한 번은 멤버 컬렉션을 아직 로딩하지 않습니다.',
            hot: 0, records: {}, edges: [[0, 1]], visited: [], flow: 'SELECT team',
            hud: [
                ['쿼리 수', '1', ''],
                ['대상', '영속성 컨텍스트', ''],
                ['초기화된 팀', '0 / 5', '']
            ],
            wide: true
        },
        {
            key: 'lazy', name: '첫 컬렉션', kind: '원리', goal: 0,
            title: '첫 컬렉션',
            body: 'Team 1의 members에 접근하면 추가 SELECT가 실행됩니다.',
            hot: 1,
            records: { '0': ['Team 1 초기화', '쿼리 누적 2'] },
            edges: [[0, 1]], visited: [0], flow: 'team_id=1',
            hud: [
                ['쿼리 수', '2', ''],
                ['대상', 'DB', ''],
                ['초기화된 팀', '1 / 5', '']
            ],
            wide: false
        },
        {
            key: 'repeat', name: '반복 접근', kind: '원리', goal: 1,
            title: '반복 접근',
            body: '나머지 네 팀도 각각 조회하여 총 1 + 5 = 6회가 됩니다.',
            hot: 0,
            records: { '0': ['Team 1~5 초기화', '쿼리 누적 6'] },
            edges: [[0, 1]], visited: [0, 1], flow: 'team_id=2~5',
            hud: [
                ['쿼리 수', '6 (1 + 5)', 'bad'],
                ['대상', '영속성 컨텍스트', ''],
                ['초기화된 팀', '5 / 5', '']
            ],
            wide: false
        },
        {
            key: 'fetch', name: 'JOIN FETCH', kind: '원리', goal: 1,
            title: 'JOIN FETCH',
            body: '팀과 멤버를 조인한 한 번의 SQL로 함께 가져옵니다.',
            hot: 1,
            records: { '0': ['쿼리 1회'], '1': ['조인 결과 15행'] },
            edges: [[1, 0]], visited: [0, 1], flow: 'JOIN FETCH',
            hud: [
                ['쿼리 수', '1 (JOIN FETCH)', 'good'],
                ['대상', 'DB', ''],
                ['초기화된 팀', '5 / 5', '']
            ],
            wide: false
        },
        {
            key: 'batch', name: '배치 조회', kind: '원리', goal: 2,
            title: '배치 조회',
            body: '팀 목록 1회와 WHERE team_id IN (1,2,3,4,5) 1회로 2회에 끝낼 수 있습니다.',
            hot: 0,
            records: { '0': ['쿼리 총 2회'], '1': ['IN으로 멤버 15명'] },
            edges: [[1, 0]], visited: [0, 1], flow: 'IN (1~5)',
            hud: [
                ['쿼리 수', '2 (IN 조회)', 'good'],
                ['대상', '영속성 컨텍스트', ''],
                ['초기화된 팀', '5 / 5', '']
            ],
            wide: false
        },
        {
            key: 'done', name: '페이징 주의', kind: '원리', goal: 2,
            title: '페이징 주의',
            body: '컬렉션 JOIN FETCH와 페이징의 조합은 주의해야 합니다. 배치 조회는 부모 페이지를 먼저 DB에서 자를 수 있습니다.',
            hot: 1,
            records: { '0': ['N+1: 6회', 'fetch: 1회', 'batch: 2회'], '1': ['IN으로 멤버 15명'] },
            edges: [], visited: [0, 1], flow: '쿼리 비교',
            hud: [
                ['쿼리 수', 'N+1 6 · fetch 1 · batch 2', ''],
                ['대상', 'DB', ''],
                ['초기화된 팀', '5 / 5', '']
            ],
            wide: true
        }
    ];

    var ROUTES = [
        [0, 1],
        [1, 0]
    ];

    /**
     * 노드 박스의 반폭. 이름과 단계마다 바뀌는 줄 가운데 가장 긴 글자가 들어가도록 넓힌다.
     *
     * @param node NODES 의 한 항목
     * @param k 그리기 도구
     * @returns 박스 반폭
     */
    function halfW(node, k) {
        var w = Math.max(72, k.textW(node[0], 12) / 2 + 12);
        for (var row = 0; row < node[4].length; row++) {
            w = Math.max(w, k.textW(node[4][row], 11) / 2 + 12);
        }
        return w;
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: 'N+1 쿼리',
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'accent', text: '이번 단계의 처리 대상' },
            { tone: 'calm', text: '다른 데이터' }
        ],

        /**
         * 영속성 컨텍스트와 DB 두 노드를 그리고, 이번 단계의 쿼리 흐름(step.flow)을 노드 사이 선 위에서 움직이는 글자로 보인다.
         * 노드 아래에는 그 단계의 쿼리 누적 횟수와 결과 줄을 적고, 바뀐 줄은 강조한다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            var i, e, a, b, node, rows, row, x, y, hot, label, rise, progress, active, x1, x2, ly;
            for (i = 0; i < ROUTES.length; i++) {
                e = ROUTES[i];
                active = JSON.stringify(step.edges).indexOf(JSON.stringify(e)) >= 0;
                a = NODES[e[0]];
                b = NODES[e[1]];
                var dir = b[1] > a[1] ? 1 : -1;
                x1 = a[1] + dir * halfW(a, k);
                x2 = b[1] - dir * halfW(b, k);
                ly = dir * -9;
                k.link(svg, { x1: x1, y1: ly, x2: x2, y2: ly,
                    tone: active ? 'accent' : 'calm', t: active ? k.ez(k.seg(t, 0.08, 0.92)) : null,
                    op: active ? 0.8 : 0.22, dash: active ? null : '5 5' });
                if (active && t < 1) {
                    progress = k.ez(k.seg(t, 0.08, 0.92));
                    k.text(svg,
                        { x: k.lerp(x1, x2, progress), y: -42, text: step.flow, size: 11,
                            bold: true,
                        plate: true, op: 1 - k.ez(k.seg(t, 0.82, 1)) });
                }
            }
            for (i = 0; i < NODES.length; i++) {
                node = NODES[i];
                x = node[1];
                y = node[2];
                rows = step.records[i] || node[3];
                hot = step.hot === i;
                rise = hot ? 10 * k.back(k.seg(t, 0.15, 0.85)) : 0;
                k.box(svg, { cx: x, cy: y, hw: halfW(node, k), hh: 22, body: 30,
                    tone: hot ? 'accent' : 'calm',
                    state: hot ? 'now' : (step.visited.indexOf(i) >= 0 ? 'done' : 'idle'),
                    rise: rise });
                k.text(svg, { x: x, y: y + 3 - rise, text: node[0], size: 12, bold: true });
                for (row = 0; row < rows.length; row++) {
                    label = k.text(svg, {
                        x: x, y: y + 88 + row * 26, text: rows[row], size: 11, plate: true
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