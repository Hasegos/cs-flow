/**
 * 트라이 — 2.5D 시각화
 *
 * CAR, CARD, CARE, CAT, DOG 가 접두사 경로를 공유하는 모습과 단어 끝(*) 표시를 보여 준다.
 */
(function () {
    'use strict';
    var mount=document.getElementById('visualizer-container');
    if(!mount || !window.CsFlow || !window.CsFlow.viz25) return;
    var STEPS=[
    {
        "log": "트라이(Trie)는 문자열 저장·검색에 특화된 트리입니다. 루트는 빈 문자열이고, 간선 하나가 문자 하나에 대응하며, 루트에서 특정 노드까지의 경로가 하나의 문자열(접두사)을 이룹니다.",
        "highlight": {
            "nodes": [
                "root",
                "C",
                "D0",
                "A",
                "O",
                "R",
                "T",
                "G",
                "D4",
                "E4"
            ],
            "edges": "all"
        },
        "label": null,
        "key": "intro",
        "name": "문자 경로",
        "kind": "원리",
        "goal": 0,
        "title": "문자 경로",
        "body": "트라이(Trie)는 문자열 저장·검색에 특화된 트리입니다. 루트는 빈 문자열이고, 간선 하나가 문자 하나에 대응하며, 루트에서 특정 노드까지의 경로가 하나의 문자열(접두사)을 이룹니다.",
        "hud": [
            [
                "현재 연산",
                "문자 경로",
                ""
            ],
            [
                "진행",
                "1 / 6",
                ""
            ],
            [
                "현재 연산",
                "10",
                ""
            ]
        ],
        "wide": true,
        "sync": "intro"
    },
    {
        "log": "루트(Root): 빈 문자열을 나타내는 시작점입니다. 실제 문자를 담지 않습니다.",
        "highlight": {
            "nodes": [
                "root"
            ],
            "edges": []
        },
        "label": "root",
        "key": "step-1",
        "name": "빈 루트",
        "kind": "원리",
        "goal": 0,
        "title": "빈 루트",
        "body": "루트(Root): 빈 문자열을 나타내는 시작점입니다. 실제 문자를 담지 않습니다.",
        "hud": [
            [
                "현재 연산",
                "빈 루트",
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
                "문자 경로 → 빈 루트"
            ]
        ]
    },
    {
        "log": "간선 = 문자: 루트에서 C, A를 거치는 경로는 문자열 \"CA\"를 의미합니다. 문자 하나는 간선이 나타냅니다. 그림에서는 읽기 쉽게 그 문자를 간선이 도착하는 노드에 적었습니다.",
        "highlight": {
            "nodes": [
                "root",
                "C",
                "A"
            ],
            "edges": [
                [
                    "root",
                    "C"
                ],
                [
                    "C",
                    "A"
                ]
            ]
        },
        "label": null,
        "key": "step-2",
        "name": "접두사 CA",
        "kind": "원리",
        "goal": 1,
        "title": "접두사 CA",
        "body": "간선 = 문자: 루트에서 C, A를 거치는 경로는 문자열 \"CA\"를 의미합니다. 문자 하나는 간선이 나타냅니다. 그림에서는 읽기 쉽게 그 문자를 간선이 도착하는 노드에 적었습니다.",
        "hud": [
            [
                "현재 연산",
                "접두사 CA",
                ""
            ],
            [
                "진행",
                "3 / 6",
                ""
            ],
            [
                "현재 연산",
                "3",
                ""
            ]
        ],
        "wide": false,
        "sync": "intro",
        "deltas": [
            [
                "~",
                "빈 루트 → 접두사 CA"
            ]
        ]
    },
    {
        "log": "isEnd 플래그: 노드가 실제 단어의 끝이면 isEnd=true로 표시합니다. R 노드는 \"CAR\"의 끝인 동시에 \"CARD\", \"CARE\"로 이어지는 접두사이기도 합니다.",
        "highlight": {
            "nodes": [
                "R"
            ],
            "edges": []
        },
        "label": "end",
        "key": "step-3",
        "name": "단어 끝",
        "kind": "원리",
        "goal": 1,
        "title": "단어 끝",
        "body": "isEnd 플래그: 노드가 실제 단어의 끝이면 isEnd=true로 표시합니다. R 노드는 \"CAR\"의 끝인 동시에 \"CARD\", \"CARE\"로 이어지는 접두사이기도 합니다.",
        "hud": [
            [
                "현재 연산",
                "단어 끝",
                ""
            ],
            [
                "진행",
                "4 / 6",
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
                "접두사 CA → 단어 끝"
            ]
        ]
    },
    {
        "log": "CAT 검색: root→C→A까지는 CAR과 같은 경로를 따라가고, A에서 T로 갈라집니다. T에는 단어 끝 표시(*)가 있으므로 CAT은 저장된 단어입니다. 길이 m인 문자열은 O(m)에 찾습니다.",
        "highlight": {
            "nodes": [
                "root",
                "C",
                "A",
                "T"
            ],
            "edges": [
                [
                    "root",
                    "C"
                ],
                [
                    "C",
                    "A"
                ],
                [
                    "A",
                    "T"
                ]
            ]
        },
        "label": "shared",
        "key": "step-4",
        "name": "CAT 확인",
        "kind": "원리",
        "goal": 2,
        "title": "CAT 확인",
        "body": "CAT 검색: root→C→A까지는 CAR과 같은 경로를 따라가고, A에서 T로 갈라집니다. T에는 단어 끝 표시(*)가 있으므로 CAT은 저장된 단어입니다. 길이 m인 문자열은 O(m)에 찾습니다.",
        "hud": [
            [
                "현재 연산",
                "CAT 확인",
                ""
            ],
            [
                "진행",
                "5 / 6",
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
                "단어 끝 → CAT 확인"
            ]
        ]
    },
    {
        "log": "접두사 공유: CAR, CARD, CARE는 \"CAR\"까지 같은 경로(root→C→A→R)를 공유합니다. 공통 접두사를 가진 문자열을 메모리 효율적으로 저장할 수 있습니다.",
        "highlight": {
            "nodes": [
                "root",
                "C",
                "A",
                "R",
                "D4",
                "E4"
            ],
            "edges": [
                [
                    "root",
                    "C"
                ],
                [
                    "C",
                    "A"
                ],
                [
                    "A",
                    "R"
                ],
                [
                    "R",
                    "D4"
                ],
                [
                    "R",
                    "E4"
                ]
            ]
        },
        "label": "shared",
        "key": "done",
        "name": "접두사 공유",
        "kind": "정리",
        "goal": 2,
        "title": "접두사 공유",
        "body": "접두사 공유: CAR, CARD, CARE는 \"CAR\"까지 같은 경로(root→C→A→R)를 공유합니다. 공통 접두사를 가진 문자열을 메모리 효율적으로 저장할 수 있습니다.",
        "hud": [
            [
                "현재 연산",
                "접두사 공유",
                ""
            ],
            [
                "진행",
                "6 / 6",
                ""
            ],
            [
                "현재 연산",
                "6",
                ""
            ]
        ],
        "wide": true,
        "sync": "intro",
        "deltas": [
            [
                "~",
                "CAT 확인 → 접두사 공유"
            ]
        ]
    }
];
    var IDS = ['root', 'C', 'D0', 'A', 'O', 'R', 'T', 'G', 'D4', 'E4'];
    var LABELS = ['∅', 'C', 'D', 'A', 'O', 'R*', 'T*', 'G*', 'D*', 'E*'];
    var POS = [[-300, 0], [-150, -90], [-150, 120], [0, -90], [0, 120], [150, -160], [150, -20], [150, 120], [300, -210], [300, -100]];
    var PARENTS = [-1, 0, 0, 1, 2, 3, 3, 4, 5, 5];
    var CAP_Y = 190;
    var CAPS = {
        intro: ['단어 5개를 한 트리에 저장: CAR · CARD · CARE · CAT · DOG', '루트에서 내려가며 글자를 이으면 단어 하나가 된다'],
        'step-1': ['root(∅) — 빈 문자열, 모든 단어의 시작점', '문자는 노드에 적혀 있다 (간선 하나 = 문자 하나)'],
        'step-2': ['경로 root → C → A = "CA"', 'CA 로 시작하는 단어: CAR · CARD · CARE · CAT'],
        'step-3': ['R* — "CAR" 은 여기서 끝나고 CARD · CARE 로도 이어진다', '* = 단어가 여기서 끝남 (isEnd)'],
        'step-4': ['CAT 검색: root → C → A → T*  — 저장된 단어', 'T 에 * 가 있어 CAT 은 저장돼 있다. 길이 m 이면 m 칸만 내려간다'],
        done: ['접두사 CAR 공유: CAR · CARD · CARE', '같은 접두사는 한 경로를 함께 써서 메모리를 아낀다']
    };

    window.CsFlow.viz25.stage({
        mount: mount,
        title: '트라이',
        goals: ['문자 하나씩 내려가는 경로를 읽는다', '같은 접두사를 공유하는 분기를 찾는다', '단어의 끝과 접두사를 구분한다'],
        steps: STEPS,
        legend: [{ tone: 'accent', text: '현재 원소' }, { tone: 'ok', text: '처리한 원소' }],
        /**
         * 루트와 문자 노드 10개를 부모 간선으로 잇고 단어의 끝 노드에는 * 를 붙인다. 단계가 짚은 경로만
         * 강조 색으로 칠하고, 아래에 그 단계가 말하는 것을 한 줄로 적는다.
         *
         * @param svg 그릴 SVG 루트
         * @param s 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, s, prev, t, k) {
            var hot = s.highlight.nodes;
            var cap = CAPS[s.key];
            var i, a, b, on, depth, dx, dy, cut;

            /**
             * 문자 노드 하나를 입체 블록으로 그린다. 강조한 노드는 떠오른다.
             *
             * @param p 블록 중심 [x, y]
             * @param value 블록에 적는 글
             * @param lit 강조할 노드인지 여부
             */
            function node(p, value, lit) {
                var hw = Math.max(24, k.textW(value, 10) / 2 + 10);
                k.box(svg, { cx: p[0], cy: p[1], hw: hw, hh: 16, body: 28, tone: 'accent', state: lit ? 'now' : 'idle', rise: lit ? 5 * k.ez(t) : 0 });
                k.text(svg, { x: p[0], y: p[1], text: value, size: 10, bold: true });
            }

            for (i = 1; i < IDS.length; i++) {
                a = POS[PARENTS[i]];
                b = POS[i];
                on = hot.indexOf(IDS[i]) >= 0 && hot.indexOf(IDS[PARENTS[i]]) >= 0;
                depth = i < 3 ? 1 : i < 5 ? 2 : i < 8 ? 3 : 4;
                dx = b[0] - a[0];
                dy = b[1] - a[1];
                cut = 34 / Math.hypot(dx, dy);
                k.link(svg, {
                    x1: a[0] + dx * cut, y1: a[1] + dy * cut, x2: b[0] - dx * cut, y2: b[1] - dy * cut,
                    tone: on ? 'accent' : 'calm', ring: on ? 'accent' : 'calm',
                    t: on ? k.seg(t, (depth - 1) * 0.15, Math.min(1, depth * 0.15 + 0.4)) : null,
                    op: on ? 0.9 : 0.25
                });
            }
            for (i = 0; i < IDS.length; i++) node(POS[i], LABELS[i], hot.indexOf(IDS[i]) >= 0);
            k.stack(svg, { x: 0, y: CAP_Y, wrap: 600, items: [
                { text: cap[0], size: 10, bold: true, tone: 'accent', plate: true },
                { text: cap[1], size: 9, dim: true, minStage: 420 }
            ] });
        }
    });
})();