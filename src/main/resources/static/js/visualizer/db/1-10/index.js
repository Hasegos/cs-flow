/**
 * B-Tree 인덱스 — 2.5D 시각화
 *
 * 루트와 리프 세 장을 상자로 놓고 41 을 찾는 경로를 따라간다.
 * 루트의 경계값으로 가운데 리프 하나만 읽어 풀 스캔보다 적게 방문하는 모습을 보여준다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var NODES = [
        ['루트', 0, -120, ['23 | 52'], ['루트', '23 | 52', '41 ≥ 23 → 오른쪽', '41 < 52 → 가운데']],
        ['리프 0', -240, 30, ['7 | 12 | 18'], ['리프 0', '7 | 12 | 18']],
        [
            '리프 1', 0, 30, ['23 | 29 | 34', '41 | 47'],
            ['리프 1', '23 | 29 | 34', '41 | 47', '페이지 읽기 완료', '[41] | 47']
        ],
        ['리프 2', 240, 30, ['52 | 58 | 63 | 74'], ['리프 2', '52 | 58 | 63 | 74']]
    ];

    var GOALS = [
        '정렬된 리프와 분기 기준',
        '41을 찾는 두 페이지 경로',
        '풀 스캔과 읽기 비용 비교'
    ];

    var STEPS = [
        {
            key: 'intro', name: '정렬된 페이지', kind: '원리', goal: 0,
            title: '정렬된 페이지',
            body: '목표 41을 찾습니다. 루트의 경계값으로 방문할 리프를 고릅니다.',
            hot: 0, records: {}, edges: [], visited: [], flow: '41',
            hud: [
                ['읽은 페이지', '0 개', ''],
                ['대상', '루트', ''],
                ['판단', '목표 41', '']
            ],
            wide: true
        },
        {
            key: 'root-compare', name: '첫 경계 비교', kind: '원리', goal: 0,
            title: '첫 경계 비교',
            body: '41 ≥ 23이므로 왼쪽 리프를 건너뜁니다.',
            hot: 0,
            records: { '0': ['23 | 52', '41 ≥ 23 → 오른쪽'] },
            edges: [[0, 2]], visited: [0], flow: '41 ≥ 23',
            hud: [
                ['읽은 페이지', '1 개 (루트)', ''],
                ['대상', '루트', ''],
                ['판단', '41 ≥ 23 → 왼쪽 리프 건너뜀', '']
            ],
            wide: false
        },
        {
            key: 'root-compare', name: '다음 경계 비교', kind: '원리', goal: 1,
            title: '다음 경계 비교',
            body: '41 < 52이므로 가운데 리프만 방문합니다.',
            hot: 2,
            records: { '0': ['23 | 52', '41 < 52 → 가운데'] },
            edges: [[0, 2]], visited: [0], flow: '41 < 52',
            hud: [
                ['읽은 페이지', '1 개 (루트)', ''],
                ['대상', '리프 1', ''],
                ['판단', '41 < 52 → 가운데 리프', '']
            ],
            wide: false
        },
        {
            key: 'goto-leaf', name: '리프 페이지 읽기', kind: '원리', goal: 1,
            title: '리프 페이지 읽기',
            body: '23, 29, 34, 41, 47이 있는 페이지를 읽습니다.',
            hot: 2,
            records: { '2': ['23 | 29 | 34', '41 | 47', '페이지 읽기 완료'] },
            edges: [[0, 2]], visited: [0, 2], flow: '리프 페이지',
            hud: [
                ['읽은 페이지', '2 개', ''],
                ['대상', '리프 1', ''],
                ['판단', '값 5 개를 읽음', '']
            ],
            wide: false
        },
        {
            key: 'leaf-compare', name: '41 발견', kind: '원리', goal: 2,
            title: '41 발견',
            body: '리프 안에서 41을 찾았습니다. 다른 두 리프는 읽지 않았습니다.',
            hot: 2,
            records: { '2': ['23 | 29 | 34', '[41] | 47'] },
            edges: [[0, 2]], visited: [0, 2], flow: '41',
            hud: [
                ['읽은 페이지', '2 개', ''],
                ['대상', '리프 1', ''],
                ['판단', '41 발견', 'good']
            ],
            wide: false
        },
        {
            key: 'done', name: '풀 스캔과 비교', kind: '원리', goal: 2,
            title: '풀 스캔과 비교',
            body: '풀 스캔은 7개 값을 비교합니다. 인덱스는 루트와 리프 두 페이지를 방문합니다.',
            hot: 0,
            records: { '2': ['23 | 29 | 34', '[41] | 47'] },
            edges: [[0, 2]], visited: [0, 2], flow: '2페이지',
            hud: [
                ['읽은 페이지', '2 개 (루트 · 리프 1)', 'good'],
                ['대상', '루트', ''],
                ['풀 스캔', '값 7 개 비교', 'warn']
            ],
            wide: true
        }
    ];

    var ROUTES = [
        [0, 1],
        [0, 2],
        [0, 3]
    ];

    var ROOT_FAN = [-50, 0, 50];

    /**
     * 페이지 상자의 반폭. 이름과 쪽 글자가 들어갈 만큼 넓힌다.
     *
     * @param k 그리기 도구
     * @param node 페이지 [이름, x, y, 쪽 글자 목록, 모든 쪽 글자 목록]
     * @returns 반폭
     */
    function halfW(k, node) {
        var w = Math.max(60, k.textW(node[0], 11) / 2 + 24);
        if (node[1] !== 0) {
            for (var row = 0; row < node[4].length; row++) {
                w = Math.max(w, k.textW(node[4][row], 10) / 2 + 8);
            }
        }
        return w;
    }

    /**
     * 루트에서 리프로 내려가는 세 길을 그린다. 이번 단계의 길만 채우고 나머지는 점선으로 둔다.
     * 길은 루트 아랫면의 서로 다른 자리에서 나와 글자를 지나지 않는다.
     *
     * @param svg 그릴 SVG 루트
     * @param step 지금 단계
     * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
     * @param k 그리기 도구
     */
    function drawRoutes(svg, step, t, k) {
        ROUTES.forEach(function (e, i) {
            var a = NODES[e[0]], b = NODES[e[1]];
            var active = step.edges.some(function (s) {
                return s[0] === e[0] && s[1] === e[1];
            });
            var x1 = a[1] + ROOT_FAN[i], y1 = a[2] + 40, x2 = b[1], y2 = b[2] - 18;
            var progress = k.ez(k.seg(t, 0.08, 0.92));
            k.link(svg, {
                x1: x1, y1: y1, x2: x2, y2: y2, tone: active ? 'accent' : 'calm',
                t: active ? progress : null,
                op: active ? 0.8 : 0.28, dash: active ? null : '5 5'
            });
            if (active && t < 1) {
                k.text(svg, {
                    x: k.lerp(x1, x2, progress) + 24, y: k.lerp(y1, y2, progress), text: step.flow,
                    size: 10, bold: true,
                    plate: true, op: 1 - k.ez(k.seg(t, 0.82, 1))
                });
            }
        });
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: 'B-Tree 인덱스',
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'accent', text: '이번 단계의 처리 대상' },
            { tone: 'calm', text: '다른 데이터' }
        ],

        /**
         * 루트와 리프 세 장을 놓고 41 을 찾는 길을 따라간다. 방문한 페이지는 채워지고
         * 이번 단계에서 읽는 페이지는 솟아오른다. 경계값 비교 결과는 루트 옆에, 리프 값은 리프 밑에 적는다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            drawRoutes(svg, step, t, k);
            NODES.forEach(function (node, i) {
                var x = node[1], y = node[2];
                var isRoot = i === 0;
                var rows = step.records[i] || node[3];
                var hot = step.hot === i;
                var rise = hot ? 10 * k.back(k.seg(t, 0.15, 0.85)) : 0;
                var hw = halfW(k, node);
                k.box(svg, {
                    cx: x, cy: y, hw: hw, hh: 22, body: 30, tone: hot ? 'accent' : 'calm',
                    state: hot ? 'now' : (step.visited.indexOf(i) >= 0 ? 'done' : 'idle'),
                    rise: rise
                });
                k.text(svg, { x: x, y: y + 1 - rise, text: node[0], size: 11, bold: true });
                var changed = prev
                    && JSON.stringify(rows) !== JSON.stringify(prev.records[i] || node[3]);
                rows.forEach(function (str, row) {
                    var label = k.text(svg, {
                        x: isRoot ? x + hw + 18 : x,
                        y: isRoot ? y - 12 + row * 26 : y + 84 + row * 26,
                        text: str,
                        anchor: isRoot ? 'start' : 'middle', size: 10, plate: true
                    });
                    if (hot || changed) k.mark(label, 'label');
                });
            });
        }
    });
})();