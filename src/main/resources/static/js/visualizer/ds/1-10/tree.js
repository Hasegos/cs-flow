/**
 * 이진 트리 — 2.5D 시각화
 *
 * 노드 일곱 개짜리 이진 트리를 세 층으로 놓고, 루트 · 부모와 자식 · 리프 · 서브트리를 차례로 짚은 뒤
 * 같은 트리를 전위 · 중위 · 후위로 돌 때 방문 번호가 어떻게 붙는지 보여 준다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var NODES = [
        null,
        { v: '50', x: 0, y: -80 },
        { v: '30', x: -100, y: 0 },
        { v: '70', x: 100, y: 0 },
        { v: '20', x: -150, y: 80 },
        { v: '40', x: -50, y: 80 },
        { v: '60', x: 50, y: 80 },
        { v: '80', x: 150, y: 80 }
    ];

    var EDGES = [
        [1, 2],
        [1, 3],
        [2, 4],
        [2, 5],
        [3, 6],
        [3, 7]
    ];

    var PRE = [1, 2, 4, 5, 3, 6, 7];
    var IN = [4, 2, 5, 1, 6, 3, 7];
    var POST = [4, 5, 2, 6, 7, 3, 1];

    var GOALS = [
        '루트, 부모, 자식, 리프가 무엇인지',
        '서브트리도 그 자체로 하나의 이진 트리라는 것',
        '전위 · 중위 · 후위 순회가 루트를 방문하는 때',
        '순회가 재귀와 같은 모양이라는 것'
    ];

    var STEPS = [
        {
            key: 'intro', name: '이진 트리', kind: '원리', goal: 0,
            title: '자식이 둘까지인 트리',
            body: '이진 트리는 각 노드가 왼쪽과 오른쪽, 최대 두 개의 자식만 갖는 계층 구조입니다. '
                + '이 트리는 노드 7 개, 간선 6 개(= 노드 수 - 1)이고 루트에서 거리를 센 층(레벨)이 0 ~ 2 입니다.',
            hot: [], tones: {}, edges: [], order: null,
            hud: [
                ['노드', '7 개', ''],
                ['간선', '6 개', ''],
                ['높이', '2', '']
            ],
            wide: true
        },
        {
            key: 'root', name: '루트', kind: '원리', goal: 0,
            title: '맨 위, 부모가 없는 노드',
            body: '<code>50</code> 이 루트입니다. 부모가 없는 노드는 이것 하나이고, 모든 노드는 루트에서 내려가는 '
                + '경로로 닿을 수 있습니다. 트리를 다룰 때는 늘 루트에서 시작합니다.',
            hot: [1], tones: { 1: 'warn' }, edges: [], order: null, tag: 'Root — 부모가 없는 유일한 노드',
            tagAt: [0, -118],
            hud: [
                ['루트', '50', 'good'],
                ['레벨', '0', ''],
                ['부모 수', '0', '']
            ]
        },
        {
            key: 'family', name: '부모와 자식', kind: '원리', goal: 0,
            title: '간선이 잇는 부모-자식',
            body: '<code>50</code> 은 30 과 70 의 부모이고, 30 과 70 은 50 의 자식입니다. 둘은 형제입니다. '
                + '간선(선)이 이 관계를 잇습니다.',
            hot: [1, 2, 3],
            tones: { 1: 'warn', 2: 'warn', 3: 'warn' },
            edges: [[1, 2], [1, 3]], order: null, tag: '부모 50 → 자식 30, 70', tagAt: [0, -118],
            hud: [
                ['부모', '50', ''],
                ['자식', '30 · 70', 'good'],
                ['레벨', '1', '']
            ],
            deltas: [
                ['+', '간선 2 개가 부모-자식을 이음']
            ]
        },
        {
            key: 'leaf', name: '리프', kind: '원리', goal: 0,
            title: '자식이 없는 끝 노드',
            body: '<code>20 · 40 · 60 · 80</code> 은 자식이 없는 리프입니다. 트리의 가장 바깥 끝이고 '
                + '레벨은 2 입니다. 높이는 가장 깊은 리프까지의 간선 수로 이 트리는 2 입니다.',
            hot: [4, 5, 6, 7],
            tones: { 4: 'ok', 5: 'ok', 6: 'ok', 7: 'ok' },
            edges: [], order: null, tag: 'Leaf — 자식이 하나도 없는 노드', tagAt: [0, 132],
            hud: [
                ['리프', '4 개', 'good'],
                ['레벨', '2', ''],
                ['높이', '2', '']
            ]
        },
        {
            key: 'subtree', name: '서브트리', kind: '원리', goal: 1,
            title: '일부도 하나의 트리',
            body: '30 을 루트로 한 부분(30, 20, 40)도 그 자체로 이진 트리입니다. 트리 안에 같은 모양의 작은 트리가 '
                + '들어 있는 이 성질 덕분에 트리 알고리즘은 재귀로 자연스럽게 쓰입니다.',
            hot: [2, 4, 5],
            tones: { 2: 'warn', 4: 'warn', 5: 'warn' },
            edges: [[2, 4], [2, 5]], order: null, tag: '30 을 루트로 하는 서브트리', tagAt: [-100, 132],
            hud: [
                ['서브트리 루트', '30', 'good'],
                ['노드', '3 개', ''],
                ['나머지', '4 개', '']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: '왼쪽 서브트리와 오른쪽 서브트리에 같은 일을 시키면 트리 전체가 처리됩니다. 그것이 순회입니다.'
            }
        },
        {
            key: 'pre', name: '전위 순회', kind: '원리', goal: 2,
            title: 'Root → Left → Right',
            body: '노드에 들어서자마자 방문하고, 왼쪽 서브트리를 끝까지 돈 뒤 오른쪽으로 갑니다. '
                + '방문 순서는 <code>50 → 30 → 20 → 40 → 70 → 60 → 80</code> 입니다. 트리를 복사하거나 '
                + '구조를 저장할 때 씁니다.',
            hot: [1], tones: { 1: 'warn' }, edges: [], order: PRE, tag: '전위: 루트를 먼저 방문',
            tagAt: [0, -118],
            hud: [
                ['순회', '전위', ''],
                ['첫 방문', '50', 'good'],
                ['루트 방문', '맨 처음', 'warn']
            ]
        },
        {
            key: 'in', name: '중위 순회', kind: '원리', goal: 2,
            title: 'Left → Root → Right',
            body: '왼쪽 서브트리를 끝까지 돌고 나서 루트를 방문하고 오른쪽으로 갑니다. '
                + '결과는 <code>20 → 30 → 40 → 50 → 60 → 70 → 80</code> 로 값이 작은 순서입니다. '
                + '이 트리가 이진 탐색 트리여서 그렇습니다.',
            hot: [4], tones: { 4: 'warn' }, edges: [], order: IN, tag: '중위: 왼쪽 끝부터',
            tagAt: [-100, 132],
            hud: [
                ['순회', '중위', ''],
                ['첫 방문', '20', 'good'],
                ['루트 방문', '가운데', 'warn']
            ],
            callout: {
                kind: 'tip',
                title: '알아두면 좋아요',
                body: '이진 탐색 트리를 중위 순회하면 정렬된 값이 나옵니다.'
            }
        },
        {
            key: 'post', name: '후위 순회', kind: '트레이드오프', goal: 3,
            title: 'Left → Right → Root',
            body: '두 서브트리를 모두 방문한 뒤에야 노드를 처리합니다. 결과는 '
                + '<code>20 → 40 → 30 → 60 → 80 → 70 → 50</code> 이고 루트가 맨 마지막입니다. '
                + '자식을 먼저 지워야 하는 삭제나 폴더 크기 합산에 알맞습니다.',
            hot: [4, 5, 2],
            tones: { 4: 'warn', 5: 'warn', 2: 'warn' },
            edges: [[2, 4], [2, 5]], order: POST, tag: '후위: 자식을 모두 끝낸 뒤 루트', tagAt: [-100, 132],
            hud: [
                ['순회', '후위', ''],
                ['마지막 방문', '50', 'warn'],
                ['루트 방문', '맨 마지막', 'warn']
            ],
            deltas: [
                ['+', '세 순회 모두 노드를 한 번씩, O(n)']
            ],
            callout: {
                kind: 'warn',
                title: '주의',
                body: '세 순회의 차이는 루트를 방문하는 때뿐이고, 왼쪽을 오른쪽보다 먼저 도는 것은 같습니다.'
            }
        }
    ];

    /**
     * 노드 i 의 블록 자리.
     *
     * @param i 노드 번호 (1~7)
     * @returns 블록 자리 { cx, cy, hw, hh, body }
     */
    function pos(i) {
        return { cx: NODES[i].x, cy: NODES[i].y, hw: 24, hh: 12, body: 14 };
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: '이진 트리',
        pad: 16,
        aspect: 1.5,
        minW: 470,
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'accent', text: '노드' },
            { tone: 'warn', text: '짚는 노드 · 간선' },
            { tone: 'ok', text: '리프' }
        ],

        /**
         * 세 층의 이진 트리와 간선을 그린다. 구조 단계에서는 짚는 노드가 밝고, 순회 단계에서는 노드마다
         * 방문 번호가 차례로 붙으며 아래 줄에 방문한 값이 이어진다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            var i, g, a, b;
            var levels = ['레벨 0', '레벨 1', '레벨 2'];
            for (i = 0; i < 3; i++) {
                k.text(svg, {
                    x: -300, y: -80 + i * 80, text: levels[i], size: 10, dim: true, anchor: 'start'
                });
            }

            for (i = 0; i < EDGES.length; i++) {
                a = pos(EDGES[i][0]);
                b = pos(EDGES[i][1]);
                var lit = false;
                for (var e = 0; e < step.edges.length; e++) {
                    if (step.edges[e][0] === EDGES[i][0] && step.edges[
                        e
                    ][1] === EDGES[i][1]) lit = true;
                }
                k.line(svg, {
                    x1: a.cx, y1: a.cy + a.hh + 7, x2: b.cx,
                    y2: b.cy - b.hh - (step.hot.indexOf(EDGES[i][1]) >= 0 ? 7 : 0),
                    tone: lit ? 'warn' : 'calm',
                    w: lit ? 2.6 : 1.6, op: lit ? 0.95 : 0.7
                });
            }

            for (i = 1; i <= 7; i++) {
                g = pos(i);
                var hot = step.hot.indexOf(i) >= 0;
                var rise = hot ? 7 * k.back(k.seg(t, 0.2, 0.9)) : 0;
                k.box(svg, {
                    cx: g.cx, cy: g.cy, hw: g.hw, hh: g.hh, body: g.body,
                    tone: step.tones[i] || 'accent',
                    state: hot ? 'now' : 'done', rise: rise
                });
                k.text(svg, {
                    x: g.cx, y: g.cy - rise + 1, text: NODES[i].v, size: 11, bold: true
                });
            }

            if (step.order) {
                for (i = 0; i < 7; i++) {
                    var id = step.order[i];
                    var seen = k.ez(k.seg(t, 0.1 + 0.8 * i / 7, 0.18 + 0.8 * i / 7));
                    g = pos(id);
                    k.text(svg, {
                        x: g.cx + (id % 2 ? g.hw + 6 : -g.hw - 6), y: g.cy - g.hh - 2,
                        text: String(i + 1),
                        size: 10, bold: true,
                        tone: 'warn', plate: true, op: seen
                    });
                    k.mark(k.text(svg, {
                        x: -150 + i * 50, y: 156, text: NODES[id].v, size: 11, bold: true, op: seen
                    }), 'label');
                    if (i < 6) {
                        k.mark(k.text(svg, {
                            x: -125 + i * 50, y: 156, text: '→', size: 10, dim: true, op: seen
                        }), 'label');
                    }
                }
                k.mark(k.text(svg, {
                    x: -300, y: 156, text: '방문', size: 10, dim: true, anchor: 'start'
                }), 'label');
            }
            if (step.tag) {
                k.mark(k.text(svg, {
                    x: step.tagAt[0], y: step.tagAt[1], text: step.tag, size: 10, bold: true,
                    tone: 'warn', plate: true,
                    op: k.ez(k.seg(t, 0.35, 0.8))
                }), 'label');
            }
        }
    });
})();