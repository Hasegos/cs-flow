/**
 * 동적 프로그래밍 기초 — 2.5D 시각화
 *
 * fib(5) 를 그대로 재귀 호출한 트리를 펼친다. 같은 fib(2), fib(1) 이 여러 번 다시 계산되는
 * 중복을 보여 준다.
 */
(function () {
    'use strict';
    var mount=document.getElementById('visualizer-container');
    if(!mount || !window.CsFlow || !window.CsFlow.viz25) return;
    var STEPS=[
    {
        "type": "intro",
        "id": null,
        "entered": [],
        "returned": [],
        "resultById": {},
        "callCount": 0,
        "log": "완전 탐색(재귀): fib(n) = fib(n-1) + fib(n-2)를 그대로 재귀 호출합니다. 같은 부분 문제를 몇 번이고 다시 계산합니다.",
        "key": "intro",
        "name": "호출 전",
        "kind": "원리",
        "goal": 0,
        "title": "완전 탐색(재귀)으로 fib(5) 를 풉니다",
        "body": "완전 탐색(재귀): fib(n) = fib(n-1) + fib(n-2)를 그대로 재귀 호출합니다. 같은 부분 문제를 몇 번이고 다시 계산합니다.",
        "hud": [
            [
                "현재 연산",
                "호출 전",
                ""
            ],
            [
                "진행",
                "1 / 8",
                ""
            ],
            [
                "현재 연산",
                "0",
                ""
            ]
        ],
        "wide": true
    },
    {
        "type": "enter",
        "id": "LLL",
        "n": 2,
        "entered": [
            "root",
            "L",
            "LL",
            "LLL"
        ],
        "returned": [],
        "resultById": {},
        "callCount": 4,
        "log": "fib(2) 호출 (누적 호출 수: 4)",
        "key": "enter",
        "name": "재귀 진입",
        "kind": "원리",
        "goal": 0,
        "title": "fib(2) 호출 (누적 호출 수: 4)",
        "body": "fib(5) 호출 (누적 호출 수: 1)<br>fib(4) 호출 (누적 호출 수: 2)<br>fib(3) 호출 (누적 호출 수: 3)<br>fib(2) 호출 (누적 호출 수: 4)",
        "hud": [
            [
                "현재 연산",
                "재귀 진입",
                ""
            ],
            [
                "진행",
                "2 / 8",
                ""
            ],
            [
                "현재 연산",
                "4",
                ""
            ]
        ],
        "wide": false,
        "deltas": [
            [
                "~",
                "호출 전 → fib(2) 호출 (누적 호출 수: 4)"
            ]
        ]
    },
    {
        "type": "return",
        "id": "LLL",
        "n": 2,
        "value": 1,
        "entered": [
            "root",
            "L",
            "LL",
            "LLL",
            "LLLL",
            "LLLR"
        ],
        "returned": [
            "LLLL",
            "LLLR",
            "LLL"
        ],
        "resultById": {
            "LLLL": 1,
            "LLLR": 0,
            "LLL": 1
        },
        "callCount": 6,
        "log": "fib(2) = fib(1) + fib(0) = 1 반환",
        "key": "return",
        "name": "왼쪽 분해",
        "kind": "원리",
        "goal": 0,
        "title": "fib(2) = fib(1) + fib(0) = 1 반환",
        "body": "fib(1) 호출 (누적 호출 수: 5)<br>기저 사례: fib(1) = 1<br>fib(0) 호출 (누적 호출 수: 6)<br>기저 사례: fib(0) = 0<br>fib(2) = fib(1) + fib(0) = 1 반환",
        "hud": [
            [
                "현재 연산",
                "왼쪽 분해",
                ""
            ],
            [
                "진행",
                "3 / 8",
                ""
            ],
            [
                "현재 연산",
                "6",
                ""
            ]
        ],
        "wide": false,
        "deltas": [
            [
                "~",
                "fib(2) 호출 (누적 호출 수: 4) → fib(2) = fib(1) + fib(0) = 1 반환"
            ]
        ]
    },
    {
        "type": "enter",
        "id": "LR",
        "n": 2,
        "entered": [
            "root",
            "L",
            "LL",
            "LLL",
            "LLLL",
            "LLLR",
            "LLR",
            "LR"
        ],
        "returned": [
            "LLLL",
            "LLLR",
            "LLL",
            "LLR",
            "LL"
        ],
        "resultById": {
            "LLLL": 1,
            "LLLR": 0,
            "LLL": 1,
            "LLR": 1,
            "LL": 2
        },
        "callCount": 8,
        "log": "fib(2) 호출 (누적 호출 수: 8)",
        "key": "enter",
        "name": "기저 반환",
        "kind": "원리",
        "goal": 1,
        "title": "fib(2) 호출 (누적 호출 수: 8)",
        "body": "fib(1) 호출 (누적 호출 수: 7)<br>기저 사례: fib(1) = 1<br>fib(3) = fib(2) + fib(1) = 2 반환<br>fib(2) 호출 (누적 호출 수: 8)",
        "hud": [
            [
                "현재 연산",
                "기저 반환",
                ""
            ],
            [
                "진행",
                "4 / 8",
                ""
            ],
            [
                "현재 연산",
                "8",
                ""
            ]
        ],
        "wide": false,
        "deltas": [
            [
                "~",
                "fib(2) = fib(1) + fib(0) = 1 반환 → fib(2) 호출 (누적 호출 수: 8)"
            ]
        ]
    },
    {
        "type": "return",
        "id": "LR",
        "n": 2,
        "value": 1,
        "entered": [
            "root",
            "L",
            "LL",
            "LLL",
            "LLLL",
            "LLLR",
            "LLR",
            "LR",
            "LRL",
            "LRR"
        ],
        "returned": [
            "LLLL",
            "LLLR",
            "LLL",
            "LLR",
            "LL",
            "LRL",
            "LRR",
            "LR"
        ],
        "resultById": {
            "LLLL": 1,
            "LLLR": 0,
            "LLL": 1,
            "LLR": 1,
            "LL": 2,
            "LRL": 1,
            "LRR": 0,
            "LR": 1
        },
        "callCount": 10,
        "log": "fib(2) = fib(1) + fib(0) = 1 반환",
        "key": "return",
        "name": "왼쪽 합산",
        "kind": "원리",
        "goal": 1,
        "title": "fib(2) = fib(1) + fib(0) = 1 반환",
        "body": "fib(1) 호출 (누적 호출 수: 9)<br>기저 사례: fib(1) = 1<br>fib(0) 호출 (누적 호출 수: 10)<br>기저 사례: fib(0) = 0<br>fib(2) = fib(1) + fib(0) = 1 반환",
        "hud": [
            [
                "현재 연산",
                "왼쪽 합산",
                ""
            ],
            [
                "진행",
                "5 / 8",
                ""
            ],
            [
                "현재 연산",
                "10",
                ""
            ]
        ],
        "wide": false,
        "deltas": [
            [
                "~",
                "fib(2) 호출 (누적 호출 수: 8) → fib(2) = fib(1) + fib(0) = 1 반환"
            ]
        ]
    },
    {
        "type": "enter",
        "id": "RLL",
        "n": 1,
        "entered": [
            "root",
            "L",
            "LL",
            "LLL",
            "LLLL",
            "LLLR",
            "LLR",
            "LR",
            "LRL",
            "LRR",
            "R",
            "RL",
            "RLL"
        ],
        "returned": [
            "LLLL",
            "LLLR",
            "LLL",
            "LLR",
            "LL",
            "LRL",
            "LRR",
            "LR",
            "L"
        ],
        "resultById": {
            "LLLL": 1,
            "LLLR": 0,
            "LLL": 1,
            "LLR": 1,
            "LL": 2,
            "LRL": 1,
            "LRR": 0,
            "LR": 1,
            "L": 3
        },
        "callCount": 13,
        "log": "fib(1) 호출 (누적 호출 수: 13)",
        "key": "enter",
        "name": "오른쪽 분해",
        "kind": "원리",
        "goal": 1,
        "title": "fib(1) 호출 (누적 호출 수: 13)",
        "body": "fib(4) = fib(3) + fib(2) = 3 반환<br>fib(3) 호출 (누적 호출 수: 11)<br>fib(2) 호출 (누적 호출 수: 12)<br>fib(1) 호출 (누적 호출 수: 13)",
        "hud": [
            [
                "현재 연산",
                "오른쪽 분해",
                ""
            ],
            [
                "진행",
                "6 / 8",
                ""
            ],
            [
                "현재 연산",
                "13",
                ""
            ]
        ],
        "wide": false,
        "deltas": [
            [
                "~",
                "fib(2) = fib(1) + fib(0) = 1 반환 → fib(1) 호출 (누적 호출 수: 13)"
            ]
        ]
    },
    {
        "type": "enter",
        "id": "RR",
        "n": 1,
        "entered": [
            "root",
            "L",
            "LL",
            "LLL",
            "LLLL",
            "LLLR",
            "LLR",
            "LR",
            "LRL",
            "LRR",
            "R",
            "RL",
            "RLL",
            "RLR",
            "RR"
        ],
        "returned": [
            "LLLL",
            "LLLR",
            "LLL",
            "LLR",
            "LL",
            "LRL",
            "LRR",
            "LR",
            "L",
            "RLL",
            "RLR",
            "RL"
        ],
        "resultById": {
            "LLLL": 1,
            "LLLR": 0,
            "LLL": 1,
            "LLR": 1,
            "LL": 2,
            "LRL": 1,
            "LRR": 0,
            "LR": 1,
            "L": 3,
            "RLL": 1,
            "RLR": 0,
            "RL": 1
        },
        "callCount": 15,
        "log": "fib(1) 호출 (누적 호출 수: 15)",
        "key": "enter",
        "name": "반복 계산",
        "kind": "원리",
        "goal": 2,
        "title": "fib(1) 호출 (누적 호출 수: 15)",
        "body": "기저 사례: fib(1) = 1<br>fib(0) 호출 (누적 호출 수: 14)<br>기저 사례: fib(0) = 0<br>fib(2) = fib(1) + fib(0) = 1 반환<br>fib(1) 호출 (누적 호출 수: 15)",
        "hud": [
            [
                "현재 연산",
                "반복 계산",
                ""
            ],
            [
                "진행",
                "7 / 8",
                ""
            ],
            [
                "현재 연산",
                "15",
                ""
            ]
        ],
        "wide": false,
        "deltas": [
            [
                "~",
                "fib(1) 호출 (누적 호출 수: 13) → fib(1) 호출 (누적 호출 수: 15)"
            ]
        ]
    },
    {
        "type": "done",
        "id": null,
        "entered": [
            "root",
            "L",
            "LL",
            "LLL",
            "LLLL",
            "LLLR",
            "LLR",
            "LR",
            "LRL",
            "LRR",
            "R",
            "RL",
            "RLL",
            "RLR",
            "RR"
        ],
        "returned": [
            "LLLL",
            "LLLR",
            "LLL",
            "LLR",
            "LL",
            "LRL",
            "LRR",
            "LR",
            "L",
            "RLL",
            "RLR",
            "RL",
            "RR",
            "R",
            "root"
        ],
        "resultById": {
            "LLLL": 1,
            "LLLR": 0,
            "LLL": 1,
            "LLR": 1,
            "LL": 2,
            "LRL": 1,
            "LRR": 0,
            "LR": 1,
            "L": 3,
            "RLL": 1,
            "RLR": 0,
            "RL": 1,
            "RR": 1,
            "R": 2,
            "root": 5
        },
        "callCount": 15,
        "log": "완료: fib(5) = 5. 총 호출 횟수 15회 — 같은 부분 문제를 반복 계산하는 지수 시간 O(2ⁿ)입니다.",
        "key": "done",
        "name": "결과 5",
        "kind": "정리",
        "goal": 2,
        "title": "완료: fib(5) = 5",
        "body": "기저 사례: fib(1) = 1<br>fib(3) = fib(2) + fib(1) = 2 반환<br>fib(5) = fib(4) + fib(3) = 5 반환<br>완료: fib(5) = 5. 총 호출 횟수 15회 — 같은 부분 문제를 반복 계산하는 지수 시간 O(2ⁿ)입니다.",
        "hud": [
            [
                "현재 연산",
                "결과 5",
                ""
            ],
            [
                "진행",
                "8 / 8",
                ""
            ],
            [
                "현재 연산",
                "15",
                ""
            ]
        ],
        "wide": true,
        "deltas": [
            [
                "~",
                "fib(1) 호출 (누적 호출 수: 15) → 완료: fib(5) = 5"
            ]
        ]
    }
];
    var IDS = ['root', 'L', 'LL', 'LLL', 'LLLL', 'LLLR', 'LLR', 'LR', 'LRL', 'LRR', 'R', 'RL', 'RLL', 'RLR', 'RR'];
    var ROW_H = 54, NODE_SIZE = 10, NODE_HH = 14;
    var POS = {};

    /**
     * 호출 id 의 자식 id 들 (왼쪽, 오른쪽 순). 호출 트리에 없는 자식은 뺀다.
     *
     * @param id 호출 id
     * @returns 자식 id 배열
     */
    function childrenOf(id) {
        var base = id === 'root' ? '' : id;
        return [base + 'L', base + 'R'].filter(function (c) { return IDS.indexOf(c) >= 0; });
    }

    /**
     * 호출 id 의 부모 id.
     *
     * @param id 호출 id (뿌리가 아니어야 한다)
     * @returns 부모 id
     */
    function parentOf(id) { return id.length === 1 ? 'root' : id.slice(0, -1); }

    /**
     * 호출 id 가 부르는 fib 의 인자. 왼쪽 자식은 1, 오른쪽 자식은 2 를 뺀다.
     *
     * @param id 호출 id
     * @returns n
     */
    function argOf(id) {
        var n = 5;
        if (id === 'root') return n;
        for (var q = 0; q < id.length; q++) n -= id[q] === 'L' ? 1 : 2;
        return n;
    }

    /**
     * 호출 트리를 가로로 눕힌다. 깊이는 가로 층(depth), 잎은 위에서 아래로 한 줄씩 차지하고
     * 안쪽 호출은 두 자식의 가운데 줄에 온다. 호출 id 마다 줄 번호를 POS 에 채운다.
     *
     * @param id 시작 호출 id
     * @param row 다음에 쓸 잎 줄 번호
     * @returns 그다음에 쓸 잎 줄 번호
     */
    function place(id, row) {
        var kids = childrenOf(id);
        var depth = id === 'root' ? 0 : id.length;
        if (!kids.length) {
            POS[id] = [depth, row];
            return row + 1;
        }
        var next = row;
        kids.forEach(function (kid) { next = place(kid, next); });
        POS[id] = [depth, (POS[kids[0]][1] + POS[kids[kids.length - 1]][1]) / 2];
        return next;
    }
    place('root', 0);

    var CAP_Y = 250;
    var RULE = '=값 은 돌려준 결과 · 주황 = 이미 계산한 값을 또 계산한 호출';

    window.CsFlow.viz25.stage({
        mount: mount,
        aspect: 1.1,
        title: '동적 프로그래밍 기초 — 재귀의 중복 계산',
        goals: ['재귀 호출이 쌓이고 반환되는 순서를 따른다', '같은 부분 문제가 반복 계산되는 것을 찾는다', '계산 결과를 저장해야 하는 이유를 이해한다'],
        steps: STEPS,
        legend: [{ tone: 'accent', text: '호출 중' }, { tone: 'ok', text: '값을 돌려준 호출' }, { tone: 'warn', text: '같은 값을 또 계산하는 호출' }],
        /**
         * 진입한 호출을 f(n) 노드로 놓고 부모 호출과 잇는다. 반환을 마친 호출은 완료 색으로 칠하고
         * 돌려준 값을 노드 아래에 "= 값" 으로 적는다. 방금 진입한 호출은 부모에서 내려온다.
         *
         * @param svg 그릴 SVG 루트
         * @param s 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, s, prev, t, k) {
            var hw = k.textW('f(5)=5', NODE_SIZE) / 2 + 12;
            var colW = hw * 2 + 36;
            var seen = IDS.filter(function (id) { return id === 'root' || s.entered.indexOf(id) >= 0; });
            var first = {}, dup = {}, dupCount = 0;
            seen.forEach(function (id) {
                var arg = argOf(id);
                if (first[arg] === undefined) first[arg] = id;
                else {
                    dup[id] = true;
                    dupCount++;
                }
            });

            /**
             * 호출 id 가 놓일 자리.
             *
             * @param id 호출 id
             * @returns 좌표 [x, y]
             */
            function at(id) { return [(POS[id][0] - 2) * colW, (POS[id][1] - 3.5) * ROW_H]; }

            seen.forEach(function (id) {
                if (id === 'root') return;
                var a = at(parentOf(id)), b = at(id), cur = id === s.id;
                k.link(svg, {
                    x1: a[0] + hw - 4, y1: a[1] + 3, x2: b[0] - hw + 4, y2: b[1] + 3, tone: cur ? 'accent' : 'calm',
                    t: cur ? t : null, ring: cur ? 'accent' : 'calm', op: 0.6, arrow: 'none'
                });
            });

            seen.forEach(function (id) {
                var p = at(id);
                if (id !== 'root' && prev && prev.entered.indexOf(id) < 0) {
                    var from = at(parentOf(id));
                    p = [k.lerp(from[0], p[0], k.ez(t)), k.lerp(from[1], p[1], k.ez(t))];
                }
                var hot = id === s.id, done = s.returned.indexOf(id) >= 0;
                k.box(svg, {
                    cx: p[0], cy: p[1], hw: hw, hh: NODE_HH, body: 16, tone: dup[id] ? 'warn' : (done ? 'ok' : 'accent'),
                    state: hot ? 'now' : (done ? 'done' : 'idle'), rise: hot ? 5 * k.ez(t) : 0
                });
                var known = s.resultById[id] !== undefined;
                var name = k.text(svg, {
                    x: p[0], y: p[1] + 2, text: 'f(' + argOf(id) + ')' + (known ? '=' + s.resultById[id] : ''),
                    size: NODE_SIZE, bold: true
                });
                if (known && (!prev || prev.resultById[id] !== s.resultById[id])) k.mark(name, 'label');
            });

            var cap = s.type === 'intro' ? 'fib(n) = fib(n-1) + fib(n-2) 를 그대로 재귀 호출' : s.title;
            var status = dupCount ? '같은 값을 또 계산한 호출 ' + dupCount + '번' : '아직 중복 계산 없음';
            k.stack(svg, { x: 0, y: CAP_Y, wrap: 560, items: [
                { text: cap, size: 10, bold: true, tone: 'accent', plate: true },
                { text: status, size: 10, plate: true },
                { text: RULE, size: 9, dim: true, minStage: 420 }
            ] });
        }
    });
})();