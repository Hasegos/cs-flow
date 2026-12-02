/**
 * 그래프 — 2.5D 시각화
 *
 * 정점 A~F 와 간선 6개로 정점, 간선, 인접, 차수, 사이클을 차례로 짚는다.
 */
(function () {
    'use strict';
    var mount=document.getElementById('visualizer-container');
    if(!mount || !window.CsFlow || !window.CsFlow.viz25) return;
    var STEPS=[
    {
        "log": "그래프(Graph)는 정점(Vertex)과 간선(Edge)의 집합입니다. 트리와 달리 루트가 없고, 사이클이 존재할 수 있습니다. 이 그래프는 정점 6개, 간선 6개로 구성됩니다.",
        "highlight": {
            "nodes": [
                "A",
                "B",
                "C",
                "D",
                "E",
                "F"
            ],
            "edges": "all"
        },
        "label": null,
        "key": "intro",
        "name": "전체 구조",
        "kind": "원리",
        "goal": 0,
        "title": "전체 구조",
        "body": "그래프(Graph)는 정점(Vertex)과 간선(Edge)의 집합입니다. 트리와 달리 루트가 없고, 사이클이 존재할 수 있습니다. 이 그래프는 정점 6개, 간선 6개로 구성됩니다.",
        "hud": [
            [
                "현재 연산",
                "전체 구조",
                ""
            ],
            [
                "진행",
                "1 / 6",
                ""
            ],
            [
                "현재 연산",
                "6",
                ""
            ]
        ],
        "wide": true,
        "sync": "intro"
    },
    {
        "log": "정점(Vertex): 데이터를 담는 하나의 단위입니다. A~F 여섯 개의 정점이 있습니다.",
        "highlight": {
            "nodes": [
                "A"
            ],
            "edges": []
        },
        "label": null,
        "key": "step-1",
        "name": "정점 A",
        "kind": "원리",
        "goal": 0,
        "title": "정점 A",
        "body": "정점(Vertex): 데이터를 담는 하나의 단위입니다. A~F 여섯 개의 정점이 있습니다.",
        "hud": [
            [
                "현재 연산",
                "정점 A",
                ""
            ],
            [
                "진행",
                "2 / 6",
                ""
            ],
            [
                "현재 연산",
                "1",
                ""
            ]
        ],
        "wide": false,
        "sync": "intro",
        "deltas": [
            [
                "~",
                "전체 구조 → 정점 A"
            ]
        ]
    },
    {
        "log": "간선(Edge): 두 정점을 연결하는 관계입니다. 방향이 없는 무방향 간선은 A→B, B→A 양쪽 모두를 의미합니다.",
        "highlight": {
            "nodes": [
                "A",
                "B"
            ],
            "edges": [
                [
                    "A",
                    "B"
                ]
            ]
        },
        "label": null,
        "key": "step-2",
        "name": "간선 A—B",
        "kind": "원리",
        "goal": 1,
        "title": "간선 A—B",
        "body": "간선(Edge): 두 정점을 연결하는 관계입니다. 방향이 없는 무방향 간선은 A→B, B→A 양쪽 모두를 의미합니다.",
        "hud": [
            [
                "현재 연산",
                "간선 A—B",
                ""
            ],
            [
                "진행",
                "3 / 6",
                ""
            ],
            [
                "현재 연산",
                "2",
                ""
            ]
        ],
        "wide": false,
        "sync": "intro",
        "deltas": [
            [
                "~",
                "정점 A → 간선 A—B"
            ]
        ]
    },
    {
        "log": "인접(Adjacent): 정점 B와 간선으로 직접 연결된 정점은 A, D, E 입니다. 두 정점 사이에 간선이 있으면 서로 인접하다고 합니다.",
        "highlight": {
            "nodes": [
                "B",
                "A",
                "D",
                "E"
            ],
            "edges": [
                [
                    "A",
                    "B"
                ],
                [
                    "B",
                    "D"
                ],
                [
                    "B",
                    "E"
                ]
            ]
        },
        "label": "adjacent",
        "key": "step-3",
        "name": "B의 이웃",
        "kind": "원리",
        "goal": 1,
        "title": "B의 이웃",
        "body": "인접(Adjacent): 정점 B와 간선으로 직접 연결된 정점은 A, D, E 입니다. 두 정점 사이에 간선이 있으면 서로 인접하다고 합니다.",
        "hud": [
            [
                "현재 연산",
                "B의 이웃",
                ""
            ],
            [
                "진행",
                "4 / 6",
                ""
            ],
            [
                "현재 연산",
                "4",
                ""
            ]
        ],
        "wide": false,
        "sync": "intro",
        "deltas": [
            [
                "~",
                "간선 A—B → B의 이웃"
            ]
        ]
    },
    {
        "log": "차수(Degree): 정점 B에 연결된 간선의 수는 3개(A, D, E)입니다. 차수가 높을수록 그래프에서 허브 역할을 하는 정점입니다.",
        "highlight": {
            "nodes": [
                "B"
            ],
            "edges": [
                [
                    "A",
                    "B"
                ],
                [
                    "B",
                    "D"
                ],
                [
                    "B",
                    "E"
                ]
            ]
        },
        "label": "degree",
        "key": "step-4",
        "name": "B의 차수",
        "kind": "원리",
        "goal": 2,
        "title": "B의 차수",
        "body": "차수(Degree): 정점 B에 연결된 간선의 수는 3개(A, D, E)입니다. 차수가 높을수록 그래프에서 허브 역할을 하는 정점입니다.",
        "hud": [
            [
                "현재 연산",
                "B의 차수",
                ""
            ],
            [
                "진행",
                "5 / 6",
                ""
            ],
            [
                "현재 연산",
                "1",
                ""
            ]
        ],
        "wide": false,
        "sync": "intro",
        "deltas": [
            [
                "~",
                "B의 이웃 → B의 차수"
            ]
        ]
    },
    {
        "log": "사이클(Cycle): A → B → E → F → C → A 처럼 시작 정점으로 되돌아오는 경로가 존재합니다. 트리는 이런 사이클이 없는 특수한 그래프입니다.",
        "highlight": {
            "nodes": [
                "A",
                "B",
                "E",
                "F",
                "C"
            ],
            "edges": [
                [
                    "A",
                    "B"
                ],
                [
                    "B",
                    "E"
                ],
                [
                    "E",
                    "F"
                ],
                [
                    "C",
                    "F"
                ],
                [
                    "A",
                    "C"
                ]
            ]
        },
        "label": "cycle",
        "key": "done",
        "name": "사이클",
        "kind": "정리",
        "goal": 2,
        "title": "사이클",
        "body": "사이클(Cycle): A → B → E → F → C → A 처럼 시작 정점으로 되돌아오는 경로가 존재합니다. 트리는 이런 사이클이 없는 특수한 그래프입니다.",
        "hud": [
            [
                "현재 연산",
                "사이클",
                ""
            ],
            [
                "진행",
                "6 / 6",
                ""
            ],
            [
                "현재 연산",
                "5",
                ""
            ]
        ],
        "wide": true,
        "sync": "intro",
        "deltas": [
            [
                "~",
                "B의 차수 → 사이클"
            ]
        ]
    }
];
    var NAMES = ['A', 'B', 'C', 'D', 'E', 'F'];
    var POS = [[0, -150], [-180, -30], [180, -30], [-250, 110], [0, 110], [250, 110]];
    var EDGES = [[0, 1], [0, 2], [1, 3], [1, 4], [2, 5], [4, 5]];
    var CAP_Y = 178;
    var CAPS = {
        intro: ['정점 6개 · 간선 6개로 이루어진 그래프', '동그라미 = 정점, 정점을 잇는 선 = 간선'],
        'step-1': ['정점 A — 데이터를 담는 한 칸', '정점은 A 부터 F 까지 여섯 개'],
        'step-2': ['간선 A—B — 두 정점을 잇는 선', '방향이 없어서 A→B, B→A 둘 다 뜻한다'],
        'step-3': ['B 의 이웃: A · D · E', 'B 와 간선으로 바로 이어진 정점이 이웃(인접)'],
        'step-4': ['B 의 차수 = 3 (A · D · E)', '차수 = 한 정점에 닿은 간선의 수'],
        done: ['사이클: A → B → E → F → C → A', '출발한 정점으로 되돌아오는 경로 = 사이클']
    };

    window.CsFlow.viz25.stage({
        mount: mount,
        title: '그래프',
        goals: ['정점과 간선을 구분한다', '연결 관계에서 이웃 정점과 차수를 읽는다', '간선을 따라 돌아오는 사이클을 찾는다'],
        steps: STEPS,
        legend: [{ tone: 'accent', text: '현재 원소' }, { tone: 'ok', text: '처리한 원소' }],
        /**
         * 정점 6개와 무방향 간선 6개를 고정 좌표에 그린다. 단계가 짚은 정점과 간선만 강조 색으로 칠하고,
         * 아래에 그 단계가 말하는 것을 한 줄로 적고 B 의 차수는 B 위에 수로 적는다.
         *
         * @param svg 그릴 SVG 루트
         * @param s 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, s, prev, t, k) {
            var lit = s.highlight.nodes;
            var i, a, b, on, cap = CAPS[s.key];

            /**
             * 정점 하나를 입체 블록으로 그린다. 강조한 정점은 떠오른다.
             *
             * @param p 블록 중심 [x, y]
             * @param value 블록에 적는 글
             * @param hot 강조할 정점인지 여부
             */
            function node(p, value, hot) {
                var hw = Math.max(24, k.textW(value, 10) / 2 + 10);
                k.box(svg, { cx: p[0], cy: p[1], hw: hw, hh: 16, body: 28, tone: 'accent', state: hot ? 'now' : 'idle', rise: hot ? 5 * k.ez(t) : 0 });
                k.text(svg, { x: p[0], y: p[1], text: value, size: 10, bold: true });
            }

            /**
             * 두 정점 사이 간선을 강조할지 정한다. 간선 목록이 있으면 그 목록을, 없으면 두 끝이 모두 강조된 간선을 쓴다.
             *
             * @param x 한쪽 끝 정점 이름
             * @param y 다른 쪽 끝 정점 이름
             * @returns 강조하면 true
             */
            function isLit(x, y) {
                if (!Array.isArray(s.highlight.edges)) return lit.indexOf(x) >= 0 && lit.indexOf(y) >= 0;
                return s.highlight.edges.some(function (h) { return (h[0] === x && h[1] === y) || (h[0] === y && h[1] === x); });
            }

            for (i = 0; i < EDGES.length; i++) {
                a = POS[EDGES[i][0]];
                b = POS[EDGES[i][1]];
                on = isLit(NAMES[EDGES[i][0]], NAMES[EDGES[i][1]]);
                k.link(svg, { x1: a[0], y1: a[1], x2: b[0], y2: b[1], tone: on ? 'accent' : 'calm', ring: on ? 'accent' : 'calm', t: on ? t : null, op: on ? 0.9 : 0.25, arrow: 'none' });
            }
            for (i = 0; i < NAMES.length; i++) node(POS[i], NAMES[i], lit.indexOf(NAMES[i]) >= 0);
            if (s.label === 'degree') k.text(svg, { x: POS[1][0], y: POS[1][1] - 48, text: '차수 3', size: 11, bold: true, tone: 'accent' });
            k.stack(svg, { x: 0, y: CAP_Y, wrap: 600, items: [
                { text: cap[0], size: 10, bold: true, tone: 'accent', plate: true },
                { text: cap[1], size: 9, dim: true, minStage: 420 }
            ] });
        }
    });
})();