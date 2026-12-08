/**
 * 다익스트라 — 2.5D 시각화
 *
 * 가중치 간선으로 이은 노드 여섯 개를 상자로 놓고, 노드 0 에서 출발해 가장 가까운 노드부터 확정한다.
 * 확정한 노드의 이웃으로 뻗는 간선을 비교해 더 짧은 거리가 나오면 노드 위 숫자가 갱신된다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var NODES = [
        [-245, 0],
        [-95, -105],
        [-95, 105],
        [85, -105],
        [85, 105],
        [235, 0]
    ];

    var EDGES = [
        [0, 1, 4],
        [0, 2, 1],
        [1, 2, 2],
        [1, 3, 5],
        [2, 3, 8],
        [2, 4, 2],
        [3, 4, 3],
        [3, 5, 6],
        [4, 5, 5]
    ];

    var INF = -1;
    var TRIM = 30;

    var GOALS = [
        '아직 확정 안 된 노드 중 거리가 가장 짧은 것을 먼저 확정하는 것',
        '확정한 노드를 거쳐 가는 것이 더 짧으면 이웃 거리를 갱신하는 것',
        '확정된 거리는 다시 바뀌지 않는다는 것'
    ];

    var STEPS = [
        {
            key: 'intro', name: '시작', kind: '원리', goal: 0,
            title: '출발점만 거리를 압니다',
            body: '노드 0 에서 각 노드까지의 최단 거리를 구합니다. 처음에는 0 번만 거리 <code>0</code>, '
                + '나머지는 <code>∞</code> 입니다. 간선 옆 숫자는 가중치입니다.',
            fin: -1, dist: [0, INF, INF, INF, INF, INF], upd: [], done: [], tree: [],
            cap: '출발 노드 0 은 거리 0, 나머지는 아직 모른다 (∞)',
            hud: [
                ['확정한 노드', '0 / 6', ''],
                ['갱신한 거리', '0 개', ''],
                ['지금 확정 거리', '—', '']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: '매번 확정 안 된 노드 중 거리가 가장 작은 노드를 골라 확정합니다.'
            },
            wide: true
        },
        {
            key: 'fin0', name: '노드 0 확정', kind: '원리', goal: 0,
            title: '거리 0 인 노드 0 을 확정합니다',
            body: '가장 짧은 노드 0 을 확정하고 이웃으로 뻗는 간선을 봅니다. 노드 1 은 <code>∞ → 4</code>, '
                + '노드 2 는 <code>∞ → 1</code> 로 갱신됩니다.',
            fin: 0, dist: [0, 4, 1, INF, INF, INF], upd: [[1, INF, 4], [2, INF, 1]], done: [0],
            tree: [],
            hud: [
                ['확정한 노드', '1 / 6', 'good'],
                ['갱신한 거리', '2 개', 'warn'],
                ['지금 확정 거리', '0', '']
            ],
            deltas: [
                ['~', '노드 1: ∞ → 4'],
                ['~', '노드 2: ∞ → 1']
            ]
        },
        {
            key: 'fin2', name: '노드 2 확정', kind: '원리', goal: 1,
            title: '다음으로 가까운 노드 2 (거리 1)',
            body: '노드 2 를 확정하고 이웃을 봅니다. 노드 1 은 0 → 2 → 1 로 가면 <code>1 + 2 = 3</code> 으로 '
                + '기존 4 보다 짧아져 갱신됩니다. 노드 3 은 9, 노드 4 는 3 이 됩니다.',
            fin: 2, dist: [0, 3, 1, 9, 3, INF],
            upd: [[1, 4, 3], [3, INF, 9], [4, INF, 3]],
            done: [0, 2], tree: [[0, 2]],
            hud: [
                ['확정한 노드', '2 / 6', 'good'],
                ['갱신한 거리', '3 개', 'warn'],
                ['지금 확정 거리', '1', '']
            ],
            deltas: [
                ['~', '노드 1: 4 → 3'],
                ['~', '노드 3: ∞ → 9'],
                ['~', '노드 4: ∞ → 3']
            ]
        },
        {
            key: 'fin1', name: '노드 1 확정', kind: '원리', goal: 1,
            title: '거리 3 인 노드 1 을 확정합니다',
            body: '노드 1 과 4 가 모두 3 인데, 번호가 작은 1 을 먼저 확정합니다. 이웃 3 을 보면 <code>3 + 5 = 8</code> '
                + '이 기존 9 보다 짧아 갱신됩니다.',
            fin: 1, dist: [0, 3, 1, 8, 3, INF], upd: [[3, 9, 8]], done: [0, 2, 1],
            tree: [[0, 2], [2, 1]],
            hud: [
                ['확정한 노드', '3 / 6', 'good'],
                ['갱신한 거리', '1 개', 'warn'],
                ['지금 확정 거리', '3', '']
            ],
            deltas: [
                ['~', '노드 3: 9 → 8']
            ]
        },
        {
            key: 'fin4', name: '노드 4 확정', kind: '원리', goal: 1,
            title: '거리 3 인 노드 4 를 확정합니다',
            body: '0 → 2 → 4 로 온 노드 4 를 확정합니다. 노드 3 은 <code>3 + 3 = 6</code> 으로 8 보다 짧아지고, '
                + '노드 5 는 <code>3 + 5 = 8</code> 로 처음 거리가 생깁니다.',
            fin: 4, dist: [0, 3, 1, 6, 3, 8], upd: [[3, 8, 6], [5, INF, 8]], done: [0, 2, 1, 4],
            tree: [[0, 2], [2, 1], [2, 4]],
            hud: [
                ['확정한 노드', '4 / 6', 'good'],
                ['갱신한 거리', '2 개', 'warn'],
                ['지금 확정 거리', '3', '']
            ],
            deltas: [
                ['~', '노드 3: 8 → 6'],
                ['~', '노드 5: ∞ → 8']
            ]
        },
        {
            key: 'fin3', name: '노드 3 확정', kind: '트레이드오프', goal: 2,
            title: '거리 6 인 노드 3, 갱신은 없습니다',
            body: '노드 3 을 확정하고 노드 5 로 가는 간선을 봅니다. <code>6 + 6 = 12</code> 는 기존 8 보다 길어서 '
                + '갱신하지 않습니다. 확정한 거리는 다시 바뀌지 않습니다.',
            fin: 3, dist: [0, 3, 1, 6, 3, 8], upd: [], done: [0, 2, 1, 4, 3],
            tree: [[0, 2], [2, 1], [2, 4], [4, 3]],
            hud: [
                ['확정한 노드', '5 / 6', 'good'],
                ['갱신한 거리', '0 개', ''],
                ['지금 확정 거리', '6', '']
            ],
            deltas: [
                ['-', '노드 5: 12 > 8 이라 그대로']
            ]
        },
        {
            key: 'fin5', name: '노드 5 확정', kind: '원리', goal: 2,
            title: '마지막 노드 5 (거리 8)',
            body: '남은 노드 5 를 확정하면 모든 노드의 최단 거리가 정해집니다. 노드 5 는 <code>0 → 2 → 4 → 5</code> '
                + '로 오는 것이 가장 짧습니다.',
            fin: 5, dist: [0, 3, 1, 6, 3, 8], upd: [], done: [0, 1, 2, 3, 4, 5],
            tree: [[0, 2], [2, 1], [2, 4], [4, 3], [4, 5]],
            hud: [
                ['확정한 노드', '6 / 6', 'good'],
                ['갱신한 거리', '0 개', ''],
                ['지금 확정 거리', '8', '']
            ],
            deltas: [
                ['+', '모든 노드 확정']
            ]
        },
        {
            key: 'wrap', name: '정리', kind: '트레이드오프', goal: 2,
            title: '초록 간선이 최단 경로 트리',
            body: '각 노드에 마지막으로 거리를 정해 준 간선만 모으면 초록색 <code>최단 경로 트리</code> 가 됩니다. '
                + '간선 가중치가 음수면 이 방식이 깨지므로 그때는 벨만-포드를 씁니다.',
            fin: -1, dist: [0, 3, 1, 6, 3, 8], upd: [], done: [0, 1, 2, 3, 4, 5],
            tree: [[0, 2], [2, 1], [2, 4], [4, 3], [4, 5]],
            cap: '최단 경로 0 → 2 → 4 → 5 — 거리 8',
            hud: [
                ['확정한 노드', '6 / 6', 'good'],
                ['최단 거리 (0→5)', '8', 'good'],
                ['시간복잡도', 'O(E log V)', '']
            ],
            deltas: [
                ['+', '0 → 2 → 4 → 5']
            ],
            callout: {
                kind: 'warn',
                title: '조건',
                body: '음수 가중치 간선이 있으면 다익스트라는 틀린 답을 낼 수 있습니다.'
            },
            wide: true
        }
    ];

    var FOCUS = '-300 -185 600 440';

    STEPS.forEach(function (st) {
        st.focus = FOCUS;
    });

    /**
     * 거리를 글자로 바꾼다. INF 는 ∞.
     *
     * @param d 거리
     * @returns 글자
     */
    function show(d) {
        return d === INF ? '∞' : String(d);
    }

    /**
     * 번호 목록에 값이 들어 있는지 본다.
     *
     * @param list 번호 배열
     * @param v 찾을 번호
     * @returns 있으면 true
     */
    function has(list, v) {
        return list.indexOf(v) >= 0;
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: '다익스트라 최단 경로',
        pad: 16,
        aspect: 1.2,
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'accent', text: '지금 확정하는 노드' },
            { tone: 'ok', text: '확정한 노드 · 최단 경로 간선' },
            { tone: 'warn', text: '거리가 생긴 노드 · 비교한 간선' },
            { tone: 'calm', text: '아직 모르는 노드' }
        ],

        /**
         * 노드 여섯 개를 가중치 간선으로 이어 놓는다. 확정하는 노드는 솟아오르고, 그 이웃으로 뻗는 간선이 주황으로 비교되며 거리가 줄어든 노드는 `이전 → 새 값`
         * 으로 표시된다. 확정한 노드는 초록, 그 노드에 거리를 정해 준 간선은 초록 선으로 남아 마지막에 최단 경로 트리가 된다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            var i, a, b;
            var updNodes = step.upd.map(function (u) {
                return u[0];
            });
            for (i = 0; i < EDGES.length; i++) {
                a = EDGES[i][0];
                b = EDGES[i][1];
                var inTree = step.tree.some(function (e) {
                    return (e[0] === a && e[1] === b) || (e[0] === b && e[1] === a);
                });
                var cmp = step.fin >= 0 && (a === step.fin || b === step.fin)
                    && !has(step.done.slice(0, -1), a === step.fin ? b : a);
                var hit = cmp && has(updNodes, a === step.fin ? b : a);
                var dx = NODES[b][0] - NODES[a][0], dy = NODES[b][1] - NODES[a][1];
                var gap = TRIM / Math.sqrt(dx * dx + dy * dy);
                k.line(svg, {
                    x1: NODES[a][0] + dx * gap, y1: NODES[a][1] + dy * gap,
                    x2: NODES[b][0] - dx * gap, y2: NODES[b][1] - dy * gap,
                    tone: inTree ? 'ok' : (cmp ? 'warn' : undefined),
                    w: inTree ? 3.2 : (cmp ? 2.6 : 1.4), dash: cmp && !hit ? '6 5' : undefined,
                    op: inTree || cmp ? 0.95 : 0.5
                });
            }
            for (i = 0; i < EDGES.length; i++) {
                a = EDGES[i][0];
                b = EDGES[i][1];
                k.text(svg, {
                    x: (NODES[a][0] + NODES[b][0]) / 2, y: (NODES[a][1] + NODES[b][1]) / 2,
                    text: String(EDGES[i][2]), size: 10, bold: true, plate: true, dim: step.fin < 0
                });
            }
            for (i = 0; i < NODES.length; i++) {
                var lit = i === step.fin;
                var fin = has(step.done, i);
                var seen = step.dist[i] !== INF;
                var x = NODES[i][0], y = NODES[i][1];
                var rise = lit ? 8 * k.back(k.seg(t, 0.15, 0.8)) : 0;
                k.box(svg, {
                    cx: x, cy: y, hw: 34, hh: 21, body: 14,
                    tone: lit ? 'accent' : (fin ? 'ok' : (seen ? 'warn' : 'calm')),
                    state: lit ? 'now' : (fin ? 'done' : 'idle'), rise: rise
                });
                k.text(svg, {
                    x: x, y: y + 1 - rise, text: String(i), size: 11, bold: true, dim: !fin && !seen
                });
                var hit2 = null;
                for (var u = 0; u < step.upd.length; u++) {
                    if (step.upd[u][0] === i) hit2 = step.upd[u];
                }
                var label = show(step.dist[i]);
                if (lit) label = '확정 ' + label;
                else if (hit2) label = show(hit2[1]) + ' → ' + show(hit2[2]);
                var ly = y <= 0 ? y - 54 - rise : y + 58;
                var node = k.text(svg, {
                    x: x, y: ly, text: label, size: 10.5, bold: lit || !!hit2, plate: true,
                    tone: lit ? 'accent' : (hit2 ? 'warn' : (fin ? 'ok' : undefined)), dim: !seen,
                    op: hit2 ? k.ez(k.seg(t, 0.4, 0.8)) : 1
                });
                if (hit2) k.mark(node, 'label');
                if (hit2 && t >= 0.5) k.fx(svg, { cx: x, cy: y, r: 30, kind: 'pop', tone: 'warn' });
            }
            if (step.cap) {
                k.text(svg, {
                    x: 0, y: 214, text: step.cap, size: 10, bold: true, wrap: 500,
                    tone: step.done.length ? 'ok' : undefined, plate: true
                });
            }
        }
    });
})();