/**
 * 최소 신장 트리 — 2.5D 시각화
 *
 * 노드 여섯 개와 가중치 간선 아홉 개로 크루스칼 알고리즘을 따라간다.
 * 가중치가 작은 간선부터 확인해 사이클이 안 생기면 초록으로 채택하고, 생기면 붉게 버린다.
 */
(function () {
    'use strict';
    var mount=document.getElementById('visualizer-container');
    if(!mount || !window.CsFlow || !window.CsFlow.viz25) return;
    var STEPS=[
    {
        "type": "intro",
        "edge": null,
        "mstEdges": [],
        "touched": {},
        "log": "간선을 가중치가 작은 순서로 하나씩 확인하는 크루스칼 알고리즘을 따라갑니다.",
        "key": "intro",
        "name": "정렬된 간선",
        "kind": "원리",
        "goal": 0,
        "title": "정렬된 간선",
        "body": "간선을 가중치가 작은 순서로 하나씩 확인하는 크루스칼 알고리즘을 따라갑니다.",
        "hud": [
            [
                "현재 연산",
                "정렬된 간선",
                ""
            ],
            [
                "진행",
                "1 / 8",
                ""
            ],
            [
                "선택한 간선",
                "0",
                ""
            ]
        ],
        "wide": true
    },
    {
        "type": "add",
        "edge": [
            0,
            2,
            1
        ],
        "mstEdges": [
            [
                0,
                2,
                1
            ]
        ],
        "touched": {
            "0": true,
            "2": true
        },
        "log": "간선 0-2(가중치1) 확인 → 두 노드가 서로 다른 그룹이라 연결해도 안전 → MST에 추가!",
        "key": "add",
        "name": "가중치 1",
        "kind": "원리",
        "goal": 0,
        "title": "간선 0-2(가중치1) 확인",
        "body": "간선 0-2(가중치1) 확인 → 두 노드가 서로 다른 그룹이라 연결해도 안전 → MST에 추가!",
        "hud": [
            [
                "현재 연산",
                "가중치 1",
                ""
            ],
            [
                "진행",
                "2 / 8",
                ""
            ],
            [
                "선택한 간선",
                "1",
                ""
            ]
        ],
        "wide": false,
        "deltas": [
            [
                "~",
                "정렬된 간선 → 간선 0-2(가중치1) 확인"
            ]
        ]
    },
    {
        "type": "add",
        "edge": [
            1,
            2,
            2
        ],
        "mstEdges": [
            [
                0,
                2,
                1
            ],
            [
                1,
                2,
                2
            ]
        ],
        "touched": {
            "0": true,
            "1": true,
            "2": true
        },
        "log": "간선 1-2(가중치2) 확인 → 두 노드가 서로 다른 그룹이라 연결해도 안전 → MST에 추가!",
        "key": "add",
        "name": "가중치 2",
        "kind": "원리",
        "goal": 0,
        "title": "간선 1-2(가중치2) 확인",
        "body": "간선 1-2(가중치2) 확인 → 두 노드가 서로 다른 그룹이라 연결해도 안전 → MST에 추가!",
        "hud": [
            [
                "현재 연산",
                "가중치 2",
                ""
            ],
            [
                "진행",
                "3 / 8",
                ""
            ],
            [
                "선택한 간선",
                "2",
                ""
            ]
        ],
        "wide": false,
        "deltas": [
            [
                "~",
                "간선 0-2(가중치1) 확인 → 간선 1-2(가중치2) 확인"
            ]
        ]
    },
    {
        "type": "add",
        "edge": [
            2,
            4,
            2
        ],
        "mstEdges": [
            [
                0,
                2,
                1
            ],
            [
                1,
                2,
                2
            ],
            [
                2,
                4,
                2
            ]
        ],
        "touched": {
            "0": true,
            "1": true,
            "2": true,
            "4": true
        },
        "log": "간선 2-4(가중치2) 확인 → 두 노드가 서로 다른 그룹이라 연결해도 안전 → MST에 추가!",
        "key": "add",
        "name": "그룹 합치기",
        "kind": "원리",
        "goal": 1,
        "title": "간선 2-4(가중치2) 확인",
        "body": "간선 2-4(가중치2) 확인 → 두 노드가 서로 다른 그룹이라 연결해도 안전 → MST에 추가!",
        "hud": [
            [
                "현재 연산",
                "그룹 합치기",
                ""
            ],
            [
                "진행",
                "4 / 8",
                ""
            ],
            [
                "선택한 간선",
                "3",
                ""
            ]
        ],
        "wide": false,
        "focus": "-250 -60 460 270",
        "deltas": [
            [
                "~",
                "간선 1-2(가중치2) 확인 → 간선 2-4(가중치2) 확인"
            ]
        ]
    },
    {
        "type": "add",
        "edge": [
            3,
            4,
            3
        ],
        "mstEdges": [
            [
                0,
                2,
                1
            ],
            [
                1,
                2,
                2
            ],
            [
                2,
                4,
                2
            ],
            [
                3,
                4,
                3
            ]
        ],
        "touched": {
            "0": true,
            "1": true,
            "2": true,
            "3": true,
            "4": true
        },
        "log": "간선 3-4(가중치3) 확인 → 두 노드가 서로 다른 그룹이라 연결해도 안전 → MST에 추가!",
        "key": "add",
        "name": "가중치 3",
        "kind": "원리",
        "goal": 1,
        "title": "간선 3-4(가중치3) 확인",
        "body": "간선 3-4(가중치3) 확인 → 두 노드가 서로 다른 그룹이라 연결해도 안전 → MST에 추가!",
        "hud": [
            [
                "현재 연산",
                "가중치 3",
                ""
            ],
            [
                "진행",
                "5 / 8",
                ""
            ],
            [
                "선택한 간선",
                "4",
                ""
            ]
        ],
        "wide": false,
        "deltas": [
            [
                "~",
                "간선 2-4(가중치2) 확인 → 간선 3-4(가중치3) 확인"
            ]
        ]
    },
    {
        "type": "skip",
        "edge": [
            0,
            1,
            4
        ],
        "mstEdges": [
            [
                0,
                2,
                1
            ],
            [
                1,
                2,
                2
            ],
            [
                2,
                4,
                2
            ],
            [
                3,
                4,
                3
            ]
        ],
        "touched": {
            "0": true,
            "1": true,
            "2": true,
            "3": true,
            "4": true
        },
        "log": "간선 0-1(가중치4) 확인 → 이미 같은 그룹이라 연결하면 사이클이 생김 → 건너뜁니다.",
        "key": "skip",
        "name": "사이클 제외",
        "kind": "원리",
        "goal": 1,
        "title": "간선 0-1(가중치4) 확인",
        "body": "간선 0-1(가중치4) 확인 → 이미 같은 그룹이라 연결하면 사이클이 생김 → 건너뜁니다.",
        "hud": [
            [
                "현재 연산",
                "사이클 제외",
                ""
            ],
            [
                "진행",
                "6 / 8",
                ""
            ],
            [
                "선택한 간선",
                "4",
                ""
            ]
        ],
        "wide": false,
        "deltas": [
            [
                "~",
                "간선 3-4(가중치3) 확인 → 간선 0-1(가중치4) 확인"
            ]
        ]
    },
    {
        "type": "skip",
        "edge": [
            1,
            3,
            5
        ],
        "mstEdges": [
            [
                0,
                2,
                1
            ],
            [
                1,
                2,
                2
            ],
            [
                2,
                4,
                2
            ],
            [
                3,
                4,
                3
            ]
        ],
        "touched": {
            "0": true,
            "1": true,
            "2": true,
            "3": true,
            "4": true
        },
        "log": "간선 1-3(가중치5) 확인 → 이미 같은 그룹이라 연결하면 사이클이 생김 → 건너뜁니다.",
        "key": "skip",
        "name": "또 사이클",
        "kind": "원리",
        "goal": 2,
        "title": "간선 1-3(가중치5) 확인",
        "body": "간선 1-3(가중치5) 확인 → 이미 같은 그룹이라 연결하면 사이클이 생김 → 건너뜁니다.",
        "hud": [
            [
                "현재 연산",
                "또 사이클",
                ""
            ],
            [
                "진행",
                "7 / 8",
                ""
            ],
            [
                "선택한 간선",
                "4",
                ""
            ]
        ],
        "wide": false,
        "deltas": [
            [
                "~",
                "간선 0-1(가중치4) 확인 → 간선 1-3(가중치5) 확인"
            ]
        ]
    },
    {
        "type": "done",
        "edge": [
            4,
            5,
            5
        ],
        "mstEdges": [
            [
                0,
                2,
                1
            ],
            [
                1,
                2,
                2
            ],
            [
                2,
                4,
                2
            ],
            [
                3,
                4,
                3
            ],
            [
                4,
                5,
                5
            ]
        ],
        "touched": {
            "0": true,
            "1": true,
            "2": true,
            "3": true,
            "4": true,
            "5": true
        },
        "log": "간선 4-5(가중치5) 확인 → 두 노드가 서로 다른 그룹이라 연결해도 안전 → MST에 추가! 총 5개의 간선을 모아 MST 완성 — 총 가중치 13.",
        "key": "done",
        "name": "MST 완성",
        "kind": "정리",
        "goal": 2,
        "title": "간선 4-5(가중치5) 확인",
        "body": "간선 4-5(가중치5) 확인 → 두 노드가 서로 다른 그룹이라 연결해도 안전 → MST에 추가! 총 5개의 간선을 모아 MST 완성 — 총 가중치 13.",
        "hud": [
            [
                "현재 연산",
                "MST 완성",
                ""
            ],
            [
                "진행",
                "8 / 8",
                ""
            ],
            [
                "선택한 간선",
                "5",
                ""
            ]
        ],
        "wide": true,
        "deltas": [
            [
                "~",
                "간선 1-3(가중치5) 확인 → 간선 4-5(가중치5) 확인"
            ]
        ]
    }
];

    var POS = [[-300, 0], [-160, -130], [-160, 130], [120, -130], [120, 130], [300, 0]];
    var EDGES = [[0, 1, 4], [0, 2, 1], [1, 2, 2], [1, 3, 5], [2, 3, 8], [2, 4, 2], [3, 4, 3], [3, 5, 6], [4, 5, 5]];
    var CAP_Y = 212;
    var RULE = '사이클이 안 생기면 채택(초록), 생기면 버림(빨강)';

    /**
     * 채택한 간선만 따라 from 에서 to 까지 가는 노드 순서를 찾는다.
     *
     * @param edges 채택한 간선 [[끝점 a, 끝점 b, 가중치], …]
     * @param from 출발 노드
     * @param to 도착 노드
     * @returns 노드 번호 배열. 이어져 있지 않으면 빈 배열
     */
    function route(edges, from, to) {
        var seen = {}, queue = [[from]], path, last, i, next;
        seen[from] = true;
        while (queue.length) {
            path = queue.shift();
            last = path[path.length - 1];
            if (last === to) return path;
            for (i = 0; i < edges.length; i++) {
                next = edges[i][0] === last ? edges[i][1] : (edges[i][1] === last ? edges[i][0] : -1);
                if (next >= 0 && !seen[next]) {
                    seen[next] = true;
                    queue.push(path.concat(next));
                }
            }
        }
        return [];
    }

    /**
     * 단계가 그림 아래에 적을 세 줄을 만든다: 이번 판단, 지금까지의 결과, 그렇게 판단한 이유.
     *
     * @param s 지금 단계
     * @returns 글 세 줄 [판단, 결과, 이유]
     */
    function lines(s) {
        var sum = 0, e = s.edge, name;
        s.mstEdges.forEach(function (m) { sum += m[2]; });
        var state = 'MST 간선 ' + s.mstEdges.length + ' / 5 · 가중치 합 ' + sum;
        if (s.type === 'intro') return ['Kruskal: 가중치가 작은 간선부터 하나씩 확인한다', state, RULE];
        name = '간선 ' + e[0] + '-' + e[1] + ' (가중치 ' + e[2] + ')';
        if (s.type === 'skip') {
            return [name + ' → 버림', state, route(s.mstEdges, e[0], e[1]).join(' → ') + ' 로 이미 이어져 있어 이으면 사이클이 생긴다'];
        }
        return [name + (s.type === 'done' ? ' → 채택 · MST 완성' : ' → 채택'), state, e[0] + ' 과 ' + e[1] + ' 이 서로 다른 그룹이라 이어도 사이클이 안 생긴다'];
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: '최소 신장 트리',
        goals: [
            '가중치가 작은 간선부터 확인한다',
            '서로 다른 집합을 잇는 간선만 추가한다',
            '사이클을 제외해 최소 신장 트리를 완성한다'
        ],
        steps: STEPS,
        legend: [{ tone: 'accent', text: '현재 원소' }, { tone: 'ok', text: '처리한 원소' }],
    /**
     * 여섯 노드와 아홉 간선을 그린다. 채택한 간선은 초록, 사이클이라 버린 간선은 붉게 두고
     * 간선 옆에 가중치를, 그림 아래에 이번 판단과 지금까지의 합을 적는다.
     *
     * @param svg 그릴 SVG 루트
     * @param s 지금 단계
     * @param prev 이전 단계 (첫 단계는 null)
     * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
     * @param k 그리기 도구 (box · text · link ...)
     */
    scene: function (svg, s, prev, t, k) {
        var i, j;

        /**
         * 노드 윤곽 밖에서 시작하도록, 노드에서 상대 쪽으로 향하는 방향의 반지름을 구한다.
         * 블록 아래에는 두께가 있어 아래쪽 반지름이 크다.
         *
         * @param vx 노드에서 상대로 향하는 단위 벡터 x
         * @param vy 노드에서 상대로 향하는 단위 벡터 y
         * @returns 노드 중심에서 선이 시작할 거리
         */
        function reach(vx, vy) {
            var ry = vy > 0 ? 47 : 19;
            return 1 / Math.sqrt((vx / 27) * (vx / 27) + (vy / ry) * (vy / ry));
        }

        /**
         * 값을 적은 입체 블록 하나를 그린다. 확인 중인 노드는 떠오르고 닿은 노드는 색이 바뀐다.
         *
         * @param p 중심 좌표 [x, y]
         * @param value 블록에 적을 값
         * @param hot 확인 중인 간선의 끝점인지 여부
         * @param done 이미 간선에 닿은 노드인지 여부
         */
        function node(p, value, hot, done) {
            k.box(svg, {
                cx: p[0], cy: p[1], hw: 24, hh: 16, body: 28,
                tone: done ? 'ok' : 'accent', state: hot ? 'now' : (done ? 'done' : 'idle'),
                rise: hot ? 5 * k.ez(t) : 0
            });
            k.text(svg, { x: p[0], y: p[1], text: String(value), size: 12, bold: true });
        }

        /**
         * 간선 하나와 가중치를 그린다. 선은 노드 윤곽 밖에서 끝나고, 가중치는 선에서 바깥쪽으로 떼어 적는다.
         *
         * @param e 간선 [끝점 a, 끝점 b, 가중치]
         */
        function drawEdge(e) {
            var a = POS[e[0]], b = POS[e[1]];
            var dx = b[0] - a[0], dy = b[1] - a[1];
            var len = Math.sqrt(dx * dx + dy * dy);
            var ux = dx / len, uy = dy / len;
            var ra = reach(ux, uy), rb = reach(-ux, -uy);
            var mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
            var nx = -uy, ny = ux;
            if (nx * mx + ny * my < 0) { nx = -nx; ny = -ny; }

            var on = false;
            for (j = 0; j < s.mstEdges.length; j++) {
                if (s.mstEdges[j][0] === e[0] && s.mstEdges[j][1] === e[1]) on = true;
            }
            var cur = !!s.edge && s.edge[0] === e[0] && s.edge[1] === e[1];
            var tone = s.type === 'skip' && cur ? 'bad' : (on ? 'ok' : 'calm');
            k.link(svg, {
                x1: a[0] + ux * ra, y1: a[1] + uy * ra, x2: b[0] - ux * rb, y2: b[1] - uy * rb,
                tone: tone, op: on ? 1 : 0.25, arrow: 'none', ring: tone, t: cur ? t : null
            });
            k.text(svg, { x: mx + nx * 20, y: my + ny * 20, text: String(e[2]), size: 12, plate: true });
        }

        for (i = 0; i < EDGES.length; i++) drawEdge(EDGES[i]);
        for (i = 0; i < POS.length; i++) {
            node(POS[i], i, s.edge && (s.edge[0] === i || s.edge[1] === i), !!s.touched[i]);
        }
        var text = lines(s);
        k.stack(svg, { x: 0, y: CAP_Y, wrap: 600, items: [
            { text: text[0], size: 11, bold: true, tone: s.type === 'skip' ? 'bad' : 'accent', plate: true },
            { text: text[1], size: 10, plate: true },
            { text: text[2], size: 9, dim: true, minStage: 420 }
        ] });
    }
    });
})();