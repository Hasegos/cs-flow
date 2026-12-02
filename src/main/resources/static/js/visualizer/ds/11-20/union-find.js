/** UNION-FIND — 실제 연산 스냅샷을 2.5D 구조로 보여준다. */
(function () {
    'use strict';
    var mount=document.getElementById('visualizer-container');
    if(!mount || !window.CsFlow || !window.CsFlow.viz25) return;
    var STEPS=[
    {
        "par": [
            0,
            1,
            2,
            3,
            4,
            5,
            6
        ],
        "cur": 0,
        "hops": [],
        "hl": [],
        "cap": "",
        "cap2": "",
        "cap3": "",
        "log": "분리집합(Union-Find)은 원소들을 서로 겹치지 않는 집합으로 나눠 관리하는 자료구조입니다. 원소 1~6이 처음에는 각자 자기 집합이고, 부모가 자기 자신인 루트(초록색)입니다. union 한 번은 첫 원소의 루트를 둘째 원소의 루트 밑에 붙입니다. → 버튼으로 넘기며 5번 실행해 봅니다.",
        "key": "intro",
        "name": "서로 다른 집합",
        "kind": "원리",
        "goal": 0,
        "title": "서로 다른 집합",
        "body": "분리집합(Union-Find)은 원소들을 서로 겹치지 않는 집합으로 나눠 관리하는 자료구조입니다. 원소 1~6이 처음에는 각자 자기 집합이고, 부모가 자기 자신인 루트(초록색)입니다. union 한 번은 첫 원소의 루트를 둘째 원소의 루트 밑에 붙입니다. → 버튼으로 넘기며 5번 실행해 봅니다.",
        "hud": [
            [
                "현재 연산",
                "서로 다른 집합",
                ""
            ],
            [
                "진행",
                "1 / 7",
                ""
            ],
            [
                "이동 횟수",
                "0",
                ""
            ]
        ],
        "wide": true
    },
    {
        "par": [
            0,
            2,
            2,
            3,
            4,
            5,
            6
        ],
        "cur": 0,
        "hops": [],
        "hl": [
            1,
            2
        ],
        "cap": "union(1, 2)",
        "cap2": "parent[1] = 2",
        "cap3": "높이 1",
        "log": "union(1, 2) — 1의 루트는 1, 2의 루트는 2입니다. 루트 1을 루트 2 밑에 붙입니다. 트리 높이는 1입니다.",
        "key": "step-1",
        "name": "1을 2에",
        "kind": "원리",
        "goal": 0,
        "title": "1을 2에",
        "body": "union(1, 2) — 1의 루트는 1, 2의 루트는 2입니다. 루트 1을 루트 2 밑에 붙입니다. 트리 높이는 1입니다.",
        "hud": [
            [
                "현재 연산",
                "1을 2에",
                ""
            ],
            [
                "진행",
                "2 / 7",
                ""
            ],
            [
                "이동 횟수",
                "0",
                ""
            ]
        ],
        "wide": false,
        "deltas": [
            [
                "~",
                "서로 다른 집합 → 1을 2에"
            ]
        ]
    },
    {
        "par": [
            0,
            2,
            3,
            3,
            4,
            5,
            6
        ],
        "cur": 0,
        "hops": [],
        "hl": [
            2,
            3
        ],
        "cap": "union(2, 3)",
        "cap2": "parent[2] = 3",
        "cap3": "높이 2",
        "log": "union(2, 3) — 2의 루트는 2, 3의 루트는 3입니다. 루트 2를 루트 3 밑에 붙입니다. 트리 높이는 2입니다.",
        "key": "step-2",
        "name": "2를 3에",
        "kind": "원리",
        "goal": 0,
        "title": "2를 3에",
        "body": "union(2, 3) — 2의 루트는 2, 3의 루트는 3입니다. 루트 2를 루트 3 밑에 붙입니다. 트리 높이는 2입니다.",
        "hud": [
            [
                "현재 연산",
                "2를 3에",
                ""
            ],
            [
                "진행",
                "3 / 7",
                ""
            ],
            [
                "이동 횟수",
                "0",
                ""
            ]
        ],
        "wide": false,
        "deltas": [
            [
                "~",
                "1을 2에 → 2를 3에"
            ]
        ]
    },
    {
        "par": [
            0,
            2,
            3,
            4,
            4,
            5,
            6
        ],
        "cur": 0,
        "hops": [],
        "hl": [
            3,
            4
        ],
        "cap": "union(3, 4)",
        "cap2": "parent[3] = 4",
        "cap3": "높이 3",
        "log": "union(3, 4) — 3의 루트는 3, 4의 루트는 4입니다. 루트 3을 루트 4 밑에 붙입니다. 트리 높이는 3입니다.",
        "key": "step-3",
        "name": "3을 4에",
        "kind": "원리",
        "goal": 1,
        "title": "3을 4에",
        "body": "union(3, 4) — 3의 루트는 3, 4의 루트는 4입니다. 루트 3을 루트 4 밑에 붙입니다. 트리 높이는 3입니다.",
        "hud": [
            [
                "현재 연산",
                "3을 4에",
                ""
            ],
            [
                "진행",
                "4 / 7",
                ""
            ],
            [
                "이동 횟수",
                "0",
                ""
            ]
        ],
        "wide": false,
        "deltas": [
            [
                "~",
                "2를 3에 → 3을 4에"
            ]
        ]
    },
    {
        "par": [
            0,
            2,
            3,
            4,
            5,
            5,
            6
        ],
        "cur": 0,
        "hops": [],
        "hl": [
            4,
            5
        ],
        "cap": "union(4, 5)",
        "cap2": "parent[4] = 5",
        "cap3": "높이 4",
        "log": "union(4, 5) — 4의 루트는 4, 5의 루트는 5입니다. 루트 4를 루트 5 밑에 붙입니다. 트리 높이는 4입니다.",
        "key": "step-4",
        "name": "4를 5에",
        "kind": "원리",
        "goal": 1,
        "title": "4를 5에",
        "body": "union(4, 5) — 4의 루트는 4, 5의 루트는 5입니다. 루트 4를 루트 5 밑에 붙입니다. 트리 높이는 4입니다.",
        "hud": [
            [
                "현재 연산",
                "4를 5에",
                ""
            ],
            [
                "진행",
                "5 / 7",
                ""
            ],
            [
                "이동 횟수",
                "0",
                ""
            ]
        ],
        "wide": false,
        "deltas": [
            [
                "~",
                "3을 4에 → 4를 5에"
            ]
        ]
    },
    {
        "par": [
            0,
            2,
            3,
            4,
            5,
            6,
            6
        ],
        "cur": 0,
        "hops": [],
        "hl": [
            5,
            6
        ],
        "cap": "union(5, 6)",
        "cap2": "parent[5] = 6",
        "cap3": "높이 5",
        "log": "union(5, 6) — 5의 루트는 5, 6의 루트는 6입니다. 루트 5를 루트 6 밑에 붙입니다. 트리 높이는 5입니다.",
        "key": "step-5",
        "name": "5를 6에",
        "kind": "원리",
        "goal": 2,
        "title": "5를 6에",
        "body": "union(5, 6) — 5의 루트는 5, 6의 루트는 6입니다. 루트 5를 루트 6 밑에 붙입니다. 트리 높이는 5입니다.",
        "hud": [
            [
                "현재 연산",
                "5를 6에",
                ""
            ],
            [
                "진행",
                "6 / 7",
                ""
            ],
            [
                "이동 횟수",
                "0",
                ""
            ]
        ],
        "wide": false,
        "deltas": [
            [
                "~",
                "4를 5에 → 5를 6에"
            ]
        ]
    },
    {
        "par": [
            0,
            2,
            3,
            4,
            5,
            6,
            6
        ],
        "cur": 1,
        "hops": [
            1,
            2,
            3,
            4,
            5
        ],
        "hl": [
            6
        ],
        "cap": "find(1) · 이동 5번",
        "cap2": "",
        "cap3": "높이 5",
        "log": "정리 — 연산 5번 뒤 원소 6개가 한 줄로 이어져 높이가 5입니다. find(1) 한 번에 부모를 5번 따라가야 루트 6에 닿습니다. 이처럼 합치는 순서에 따라 트리가 한쪽으로 길어지면 find가 최악에 O(n)입니다.",
        "key": "done",
        "name": "루트 찾기",
        "kind": "정리",
        "goal": 2,
        "title": "루트 찾기",
        "body": "정리 — 연산 5번 뒤 원소 6개가 한 줄로 이어져 높이가 5입니다. find(1) 한 번에 부모를 5번 따라가야 루트 6에 닿습니다. 이처럼 합치는 순서에 따라 트리가 한쪽으로 길어지면 find가 최악에 O(n)입니다.",
        "hud": [
            [
                "현재 연산",
                "루트 찾기",
                ""
            ],
            [
                "진행",
                "7 / 7",
                ""
            ],
            [
                "이동 횟수",
                "5",
                ""
            ]
        ],
        "wide": true,
        "deltas": [
            [
                "~",
                "5를 6에 → 루트 찾기"
            ]
        ]
    }
];
    var NOTE = 'p = 부모 번호. p 가 자기 자신이면 루트(초록)';

    window.CsFlow.viz25.stage({
        mount: mount,
        title: '분리집합(Union-Find)',
        goals: ['부모 포인터가 같은 집합을 잇는 것을 본다', '루트까지 부모를 따라가는 find를 읽는다', '편향된 사슬이 탐색 비용을 늘리는 것을 본다'],
        steps: STEPS,
        legend: [{ tone: 'accent', text: '원소' }, { tone: 'ok', text: '루트' }],
        /**
         * 원소 1~6 을 사선으로 세우고 부모 포인터를 선으로 잇는다. 합쳐지는 원소의 선은 이전 부모에서 새 부모로
         * 옮겨 가고, find 로 지나는 원소는 선을 따라 채워진다. 왼쪽 위 빈 곳에 이번 연산과 높이를 적는다.
         *
         * @param svg 그릴 SVG 루트
         * @param s 지금 단계 (par · hl · hops · cap 을 쓴다)
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, s, prev, t, k) {
            var pos = [];
            var i, to, old, lit;
            var cap = s.cap || '원소 6개가 각자 하나의 집합';
            var detail = s.hops.length ? '경로 ' + s.hops.concat(s.hl).join(' → ') : s.cap2;

            /**
             * 원소 하나를 입체 블록으로 그리고 번호를 적는다. 루트는 초록이고, 합치는 원소는 떠오르며, 지나간 원소는 채워진다.
             *
             * @param p 중심 좌표 [x, y]
             * @param value 블록에 적을 원소 번호
             * @param hot 합치거나 찾는 원소인지
             * @param done find 로 이미 지나갔는지
             * @param root 부모가 자기 자신인 루트인지
             */
            function node(p, value, hot, done, root) {
                var hw = Math.max(24, k.textW(value, 10) / 2 + 10);
                k.box(svg, { cx: p[0], cy: p[1], hw: hw, hh: 16, body: 28, tone: root ? 'ok' : 'accent', state: hot ? 'now' : done || root ? 'done' : 'idle', rise: hot ? 5 * k.ez(t) : 0 });
                k.text(svg, { x: p[0], y: p[1], text: value, size: 10, bold: true });
            }

            /**
             * 블록 아래에 부모 값(p=…)을 받침 판과 함께 적는다.
             *
             * @param x 중심 x
             * @param y 중심 y
             * @param value 적을 문자열
             */
            function label(x, y, value) {
                k.text(svg, { x: x, y: y, text: value, size: 10, plate: true, wrap: 210 });
            }

            for (i = 1; i < 7; i++) pos[i] = [(i - 3.5) * 105, (6 - i) * 58 - 140];
            for (i = 1; i < 7; i++) {
                if (s.par[i] === i) continue;
                to = pos[s.par[i]];
                old = prev ? pos[prev.par[i]] : to;
                lit = s.hl.indexOf(i) >= 0;
                k.link(svg, {
                    x1: pos[i][0], y1: pos[i][1] - 20, x2: k.lerp(old[0], to[0], k.ez(t)), y2: k.lerp(old[1], to[1], k.ez(t)),
                    tone: lit ? 'accent' : 'calm', ring: lit ? 'accent' : 'calm', t: s.hops.indexOf(i) >= 0 ? t : null
                });
            }
            for (i = 1; i < 7; i++) {
                node(pos[i], String(i), s.hl.indexOf(i) >= 0, s.hops.indexOf(i) >= 0, s.par[i] === i);
                label(pos[i][0], pos[i][1] + 42, 'p=' + s.par[i]);
            }
            var items = [{ text: cap, size: 11, bold: true, tone: 'accent', plate: true }];
            if (detail) items.push({ text: detail, size: 10, plate: true });
            if (s.cap3) items.push({ text: s.cap3, size: 10, dim: true });
            items.push({ text: NOTE, size: 9, dim: true, minStage: 420 });
            k.stack(svg, { x: -290, y: -140, anchor: 'start', wrap: 330, items: items });
        }
    });
})();