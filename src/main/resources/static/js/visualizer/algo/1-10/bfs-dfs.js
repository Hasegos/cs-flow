/**
 * BFS / DFS — 2.5D 시각화
 *
 * 노드 여덟 개짜리 트리를 상자로 놓고 BFS(큐)와 DFS(스택)가 같은 그래프를 훑는 순서를 따라간다.
 * 방문한 노드에는 순서 번호가 붙고, 마지막 단계에서 두 번호를 나란히 비교한다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var POS = [
        [0, -110],
        [-140, -20],
        [140, -20],
        [-215, 70],
        [-75, 70],
        [75, 70],
        [215, 70],
        [75, 160]
    ];

    var PARENT = [-1, 0, 0, 1, 1, 2, 2, 5];
    var BFS = [0, 1, 2, 3, 4, 5, 6, 7];
    var DFS = [0, 1, 3, 4, 2, 5, 7, 6];

    var GOALS = [
        '큐로 가까운 노드부터 층마다 훑는 BFS',
        '스택으로 한 갈래를 끝까지 파고드는 DFS',
        '같은 그래프라도 자료구조에 따라 방문 순서가 달라지는 이유'
    ];

    var STEPS = [
        {
            key: 'intro', name: '시작', kind: '원리', goal: 0,
            title: '같은 그래프, 두 가지 탐색',
            body: '노드 0 에서 시작해 모든 노드를 한 번씩 방문합니다. 다음에 갈 곳을 <code>큐(Queue)</code> 에 두면 BFS, '
                + '<code>스택(Stack)</code> 에 두면 DFS 가 됩니다.',
            mode: 'none', n: 0, now: [], list: [],
            cap: '시작 노드는 0 — 같은 트리를 BFS 와 DFS 로 차례로 훑는다',
            hud: [
                ['방문한 노드', '0 / 8', ''],
                ['대기 목록', '0 개', ''],
                ['자료구조', '—', '']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: '알고리즘은 같고 대기 목록을 꺼내는 순서만 다릅니다.'
            },
            wide: true
        },
        {
            key: 'bfs0', name: 'BFS 시작', kind: '원리', goal: 0,
            title: '0 을 꺼내 방문하고 이웃을 큐에 넣습니다',
            body: '큐에서 0 을 꺼내 방문합니다(1번째). 인접한 <code>1, 2</code> 를 큐 뒤에 넣습니다.',
            mode: 'bfs', n: 1, now: [0], list: [1, 2], cap: '큐 (앞 → 뒤)',
            hud: [
                ['방문한 노드', '1 / 8', 'good'],
                ['대기 목록', '2 개', ''],
                ['자료구조', '큐', '']
            ],
            deltas: [
                ['+', '방문: 0'],
                ['+', '큐: 1, 2']
            ]
        },
        {
            key: 'bfs1', name: 'BFS 한 층', kind: '원리', goal: 0,
            title: '큐 앞에서부터 한 층을 다 방문합니다',
            body: '1 을 꺼내 방문하고 3, 4 를 넣고, 이어 2 를 꺼내 방문하며 5, 6 을 넣습니다. '
                + '가까운 노드(0 에서 한 칸)를 모두 마친 뒤에야 다음 층으로 갑니다.',
            mode: 'bfs', n: 3, now: [1, 2], list: [3, 4, 5, 6], cap: '큐 (앞 → 뒤)',
            hud: [
                ['방문한 노드', '3 / 8', 'good'],
                ['대기 목록', '4 개', ''],
                ['자료구조', '큐', '']
            ],
            deltas: [
                ['+', '방문: 1, 2'],
                ['+', '큐: 3, 4, 5, 6']
            ]
        },
        {
            key: 'bfs2', name: 'BFS 마무리', kind: '트레이드오프', goal: 0,
            title: '층 순서대로 남은 노드를 마칩니다',
            body: '3, 4, 5, 6 을 차례로 꺼내고 5 의 이웃 7 이 마지막에 방문됩니다. '
                + '방문 순서는 <code>0 → 1 → 2 → 3 → 4 → 5 → 6 → 7</code>, 시작점에서 가까운 순서입니다.',
            mode: 'bfs', n: 8, now: [3, 4, 5, 6, 7], list: [], cap: '큐가 비었다 — 층 순서로 끝',
            hud: [
                ['방문한 노드', '8 / 8', 'good'],
                ['대기 목록', '0 개', ''],
                ['자료구조', '큐', '']
            ],
            deltas: [
                ['+', '방문: 3, 4, 5, 6, 7'],
                ['-', '큐 비어 있음']
            ],
            callout: {
                kind: 'tip',
                title: '최단 거리',
                body: '가중치 없는 그래프의 최단 경로는 BFS 로 구합니다. 층 번호가 곧 거리입니다.'
            }
        },
        {
            key: 'dfs0', name: 'DFS 깊이', kind: '원리', goal: 1,
            title: '이번에는 스택으로, 한 갈래를 끝까지',
            body: '0 을 방문하고 이웃 2, 1 을 스택에 쌓은 뒤 맨 위 1 을 꺼내 방문합니다. 3 까지 내려갑니다. '
                + '3 은 더 갈 곳이 없어 막다른 길입니다.',
            mode: 'dfs', n: 3, now: [0, 1, 3], list: [2, 4], cap: '스택 (오른쪽이 다음 차례)',
            hud: [
                ['방문한 노드', '3 / 8', 'good'],
                ['대기 목록', '2 개', ''],
                ['자료구조', '스택', 'warn']
            ],
            deltas: [
                ['+', '방문: 0, 1, 3'],
                ['+', '스택: 2, 4']
            ]
        },
        {
            key: 'dfs1', name: 'DFS 되돌아감', kind: '함정', goal: 1,
            title: '막히면 스택에서 꺼내 되돌아갑니다',
            body: '3 이 막다른 길이니 스택 맨 위 4 를 꺼내 방문합니다. 4 도 막혀 있어 그다음 2 로 돌아가고, '
                + '2 의 이웃 6, 5 를 쌓습니다. 이 되돌아감이 백트래킹입니다.',
            mode: 'dfs', n: 5, now: [4, 2], list: [6, 5], cap: '스택 (오른쪽이 다음 차례)',
            hud: [
                ['방문한 노드', '5 / 8', 'good'],
                ['대기 목록', '2 개', ''],
                ['자료구조', '스택', 'warn']
            ],
            deltas: [
                ['+', '방문: 4, 2'],
                ['+', '스택: 6, 5']
            ]
        },
        {
            key: 'dfs2', name: 'DFS 마무리', kind: '원리', goal: 1,
            title: '5 에서 7 까지 파고든 뒤 6 으로 돌아옵니다',
            body: '맨 위 5 를 방문하고 이웃 7 로 내려갑니다. 7 이 막다른 길이라 마지막으로 6 을 방문합니다. '
                + '방문 순서는 <code>0 → 1 → 3 → 4 → 2 → 5 → 7 → 6</code> 입니다.',
            mode: 'dfs', n: 8, now: [5, 7, 6], list: [], cap: '스택이 비었다 — 깊이 우선으로 끝',
            hud: [
                ['방문한 노드', '8 / 8', 'good'],
                ['대기 목록', '0 개', ''],
                ['자료구조', '스택', 'warn']
            ],
            deltas: [
                ['+', '방문: 5, 7, 6'],
                ['-', '스택 비어 있음']
            ]
        },
        {
            key: 'cmp', name: '비교', kind: '트레이드오프', goal: 2,
            title: '순서가 달라지는 노드',
            body: '노드 0, 1, 5 는 두 탐색에서 순서가 같고 나머지 다섯은 다릅니다. 큐는 층마다, 스택은 갈래마다 '
                + '끝까지 가기 때문입니다.',
            mode: 'cmp', n: 8, now: [2, 3, 4, 6, 7], list: [], cap: '노드 2, 3, 4, 6, 7 의 방문 순서가 다르다',
            hud: [
                ['방문한 노드', '8 / 8', 'good'],
                ['순서가 같은 노드', '3 개', ''],
                ['순서가 다른 노드', '5 개', 'warn']
            ],
            deltas: [
                ['~', 'BFS: 층 순서'],
                ['~', 'DFS: 갈래 순서']
            ],
            callout: {
                kind: 'insight',
                title: '고르는 기준',
                body: '가까운 것부터 필요하면 BFS, 끝까지 가 보고 되돌아오는 탐색이면 DFS 입니다.'
            },
            wide: true
        }
    ];

    var TONE = { none: 'calm', bfs: 'accent', dfs: 'warn', cmp: 'calm' };

    /**
     * 목록 안에서 값의 자리를 찾는다.
     *
     * @param list 배열
     * @param v 찾을 값
     * @returns 자리 번호. 없으면 -1
     */
    function at(list, v) {
        return list.indexOf(v);
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: 'BFS 와 DFS',
        pad: 16,
        aspect: 1.3,
        minW: 500,
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'accent', text: 'BFS — 큐' },
            { tone: 'warn', text: 'DFS — 스택' },
            { tone: 'calm', text: '아직 방문 전' },
            { tone: 'bad', text: '순서가 다른 노드' }
        ],

        /**
         * 트리 노드 여덟 개를 상자로 놓고 방문한 노드에 모드 색과 순서 번호를 붙인다.
         * 아래에 대기 목록(큐 · 스택)을 적고, 마지막 단계에서는 BFS · DFS 번호를 나란히 단다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            var order = step.mode === 'dfs' ? DFS : BFS;
            var tone = TONE[step.mode];
            var seen = order.slice(0, step.n);
            var i;
            for (i = 1; i < POS.length; i++) {
                var a = POS[PARENT[i]], b = POS[i];
                var on = step.mode !== 'none' && step.mode !== 'cmp' && at(seen, i) >= 0;
                var len = Math.hypot(b[0] - a[0], b[1] - a[1]);
                var cut = Math.min(30, len * 0.4) / len;
                var dx = (b[0] - a[0]) * cut, dy = (b[1] - a[1]) * cut;
                k.line(svg, {
                    x1: a[0] + dx, y1: a[1] + 6 + dy, x2: b[0] - dx, y2: b[1] + 6 - dy,
                    tone: on ? tone : undefined, w: on ? 2.4 : 1.4, op: on ? 0.9 : 0.5
                });
            }
            for (i = 0; i < POS.length; i++) {
                var hot = at(step.now, i) >= 0;
                var visited = at(seen, i) >= 0;
                var rise = hot ? 8 * k.back(k.seg(t, 0.15, 0.8)) : 0;
                k.box(svg, {
                    cx: POS[i][0], cy: POS[i][1], hw: 30, hh: 18, body: 20,
                    tone: step.mode === 'cmp' ? (hot ? 'bad' : 'calm') : (visited ? tone : 'calm'),
                    state: hot ? 'now' : (visited ? 'done' : 'idle'), rise: rise
                });
                k.text(svg, {
                    x: POS[i][0], y: POS[i][1] + 2 - rise, text: String(i), size: 12, bold: true,
                    dim: !visited && step.mode !== 'none'
                });
                if (step.mode === 'cmp') {
                    k.text(svg, {
                        x: POS[i][0] - 30, y: POS[i][1] - 38, text: 'B' + (at(BFS, i) + 1),
                        size: 9, bold: true, tone: 'accent', plate: true
                    });
                    k.text(svg, {
                        x: POS[i][0] + 30, y: POS[i][1] - 38, text: 'D' + (at(DFS, i) + 1),
                        size: 9, bold: true, tone: 'warn', plate: true
                    });
                } else if (visited) {
                    var side = i > 0 && POS[i][0] < POS[PARENT[i]][0] ? -1 : 1;
                    k.text(svg, {
                        x: POS[i][0] + side * 40, y: POS[i][1] - 24,
                        text: String(at(seen, i) + 1), size: 10, bold: true,
                        tone: tone, plate: true,
                        op: hot ? k.ez(k.seg(t, 0.3, 0.9)) : 1
                    });
                }
            }
            if (step.mode === 'dfs' || step.mode === 'bfs') {
                var queue = step.list.length ? step.list.join(' · ') : '비어 있음';
                k.mark(k.text(svg, {
                    x: 0, y: 232, text: step.cap + ':  ' + queue, size: 10, bold: true,
                    tone: tone, plate: true, wrap: 440
                }), 'label');
            } else {
                k.mark(k.text(svg, {
                    x: 0, y: 232, text: step.cap, size: 10, bold: true, plate: true, wrap: 440
                }), 'label');
            }
            if (step.mode === 'cmp' && t >= 0.4) {
                step.now.forEach(function (id) {
                    k.fx(svg, {
                        cx: POS[id][0], cy: POS[id][1], r: 34, kind: 'spot', tone: 'bad'
                    });
                });
            }
        }
    });
})();