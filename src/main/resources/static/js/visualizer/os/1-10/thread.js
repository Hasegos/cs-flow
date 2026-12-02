/**
 * 스레드와 경쟁 상태 — 2.5D 시각화
 *
 * 스레드 T1 · T2 와 공유 counter 를 놓고, 둘 다 0 을 읽은 뒤 갱신이 사라지는 과정과
 * 뮤텍스로 막아 counter 가 2 가 되는 과정을 차례로 보여 준다. 블록마다 그 순간의 상태 값이 붙는다.
 */
(function () {
    'use strict';
    var mount=document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;
    var TITLE = "스레드와 경쟁 상태";
    var GOALS = [
        '스레드가 따로 갖는 것과 함께 쓰는 것',
        '문맥 교환 때문에 공유 변수의 갱신이 사라지는 과정',
        'Mutex 로 임계 구역을 보호하는 방법'
    ];
    var NODES = [
    {
        "name": "T1",
        "x": -190,
        "y": -80
    },
    {
        "name": "공유 counter",
        "x": 0,
        "y": 80
    },
    {
        "name": "T2",
        "x": 190,
        "y": -80
    }
];
    var LINKS = [
    [
        0,
        1
    ],
    [
        0,
        2
    ],
    [
        1,
        2
    ]
];
    var STEPS = [
    {
        "key": "step-0",
        "name": "스레드 선택",
        "kind": "원리",
        "goal": 0,
        "title": "스레드 선택",
        "body": "스레드는 스택과 레지스터를 따로 갖고 Code·Data·Heap을 공유합니다.",
        "from": 0,
        "to": -1,
        "values": [
            "RUNNING",
            "0",
            "READY"
        ],
        "hud": [
            [
                "단계",
                "1 / 7",
                ""
            ],
            [
                "현재",
                "T1",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": false,
        "flow": "디스패치"
    },
    {
        "key": "step-1",
        "name": "T1 읽기",
        "kind": "원리",
        "goal": 0,
        "title": "T1 읽기",
        "body": "T1이 counter=0을 R1에 읽지만 아직 쓰지 않았습니다.",
        "from": 1,
        "to": 0,
        "values": [
            "R1=0",
            "0",
            "READY"
        ],
        "hud": [
            [
                "단계",
                "2 / 7",
                ""
            ],
            [
                "현재",
                "T1",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": false,
        "flow": "counter 0 → R1"
    },
    {
        "key": "step-2",
        "name": "문맥 교환",
        "kind": "원리",
        "goal": 0,
        "title": "문맥 교환",
        "body": "타임 퀀텀이 끝나 T1의 R1=0을 저장하고 T2를 실행합니다.",
        "from": 0,
        "to": 2,
        "values": [
            "저장 R1=0",
            "0",
            "RUNNING"
        ],
        "hud": [
            [
                "단계",
                "3 / 7",
                ""
            ],
            [
                "현재",
                "T2",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": false,
        "flow": "TCB 저장 · 복원"
    },
    {
        "key": "step-3",
        "name": "T2 읽기",
        "kind": "원리",
        "goal": 1,
        "title": "T2 읽기",
        "body": "T2도 counter=0을 읽습니다. 두 스레드 모두 같은 이전 값을 갖습니다.",
        "from": 1,
        "to": 2,
        "values": [
            "R1=0",
            "0",
            "R1=0"
        ],
        "hud": [
            [
                "단계",
                "4 / 7",
                ""
            ],
            [
                "현재",
                "T2",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": false,
        "flow": "counter 0 → R1"
    },
    {
        "key": "step-4",
        "name": "갱신 분실",
        "kind": "원리",
        "goal": 1,
        "title": "갱신 분실",
        "body": "T2가 1을 쓴 뒤 T1도 저장한 0에 1을 더해 씁니다. 기대 2와 달리 결과는 1입니다.",
        "from": 2,
        "to": 1,
        "values": [
            "1 쓰기",
            "1 (기대 2)",
            "1 쓰기"
        ],
        "hud": [
            [
                "단계",
                "5 / 7",
                ""
            ],
            [
                "현재",
                "공유 counter",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": false,
        "flow": "R1+1 → counter 1"
    },
    {
        "key": "step-5",
        "name": "Mutex",
        "kind": "원리",
        "goal": 2,
        "title": "Mutex",
        "body": "counter=0으로 다시 시작해 T1이 락 안에서 0→1, 이어 T2가 1→2로 바꿉니다.",
        "from": 0,
        "to": 1,
        "values": [
            "LOCK → 1",
            "2",
            "LOCK → 2"
        ],
        "hud": [
            [
                "단계",
                "6 / 7",
                ""
            ],
            [
                "현재",
                "공유 counter",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": false,
        "flow": "LOCK → 0→1→2"
    },
    {
        "key": "summary",
        "name": "정리",
        "kind": "원리",
        "goal": 2,
        "title": "정리",
        "body": "공유 메모리는 빠르지만 read-modify-write는 원자적이지 않습니다. 임계 구역을 보호합니다.",
        "from": 1,
        "to": -1,
        "values": [
            "독립 스택",
            "2 · 보호됨",
            "독립 스택"
        ],
        "hud": [
            [
                "단계",
                "7 / 7",
                ""
            ],
            [
                "현재",
                "공유 counter",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": true,
        "flow": ""
    }
];

    /**
     * 칸 윗면 가로 반폭. 이름이 길면 넓힌다.
     *
     * @param k 그리기 도구
     * @param n 칸 { name, x, y }
     * @returns 가로 반폭
     */
    function halfW(k, n) { return Math.max(48, k.textW(n.name, 10) / 2 + 42); }

    /**
     * 두 칸을 잇는 선의 두 끝. 선이 칸 밑을 지나가지 않게 두 칸의 가장자리 바깥에서 자른다.
     *
     * @param k 그리기 도구
     * @param a 시작 칸
     * @param b 도착 칸
     * @returns { x1, y1, x2, y2 }
     */
    function edge(k, a, b) {
        var dx = b.x - a.x, dy = b.y - a.y;

        /**
         * a 에서 b 쪽으로 가다 a 칸을 벗어나는 위치 비율.
         *
         * @param n 칸
         * @param sx x 방향 부호
         * @param sy y 방향 부호
         * @returns 0~1 비율
         */
        function leave(n, sx, sy) {
            var tx = sx ? (halfW(k, n) + 8) / Math.abs(dx) : Infinity;
            var ty = sy ? (sy > 0 ? 60 : 30) / Math.abs(dy) : Infinity;
            return Math.min(tx, ty);
        }
        var t1 = leave(a, dx, dy), t2 = leave(b, dx, -dy);
        return { x1: a.x + dx * t1, y1: a.y + dy * t1, x2: b.x - dx * t2, y2: b.y - dy * t2 };
    }

    /**
     * T1, 공유 counter, T2 세 블록을 놓고 이번 단계의 읽기 · 쓰기 방향을 선으로 잇는다.
     * 선 위에 동작(읽기, 문맥 교환, 쓰기)이 뜨고, 블록 밑에 각 스레드의 R1 과 counter 값을 적는다.
     *
     * @param svg 그릴 SVG 루트
     * @param step 지금 단계
     * @param prev 이전 단계 (첫 단계는 null)
     * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
     * @param k 그리기 도구 (box · text · link ...)
     */
    function scene(svg, step, prev, t, k) {
        var i, n, a, b, e;
        for (i = 0; i < LINKS.length; i++) {
            e = edge(k, NODES[LINKS[i][0]], NODES[LINKS[i][1]]);
            k.link(svg, { x1: e.x1, y1: e.y1, x2: e.x2, y2: e.y2, tone: 'calm', op: 0.22, arrow: 'none' });
        }
        if (step.to >= 0) {
            e = edge(k, NODES[step.from], NODES[step.to]);
            k.link(svg, {
                x1: e.x1, y1: e.y1, x2: e.x2, y2: e.y2,
                tone: 'accent', t: k.ez(t), ring: 'accent', ringR: 7
            });
        }
        if (step.flow) {
            a = NODES[step.from]; b = step.to >= 0 ? NODES[step.to] : a;
            var signal = k.text(svg, {
                x: b.x, y: b.x === 0 ? -30 : b.y - 70,
                text: step.flow, size: 9, wrap: 270, plate: true, tone: 'accent'
            });
            k.mark(signal, 'label');
        }
        for (i = 0; i < NODES.length; i++) {
            n = NODES[i];
            var active = i === (step.to >= 0 ? step.to : step.from);
            var changed = !prev || prev.values[i] !== step.values[i];
            var tone = active ? 'accent' : 'calm';
            var rise = active ? 7 * k.ez(t) : 0;
            k.box(svg, {
                cx: n.x, cy: n.y, hw: halfW(k, n), hh: 22, body: 30, tone: tone,
                state: active ? 'now' : (changed ? 'done' : 'idle'), rise: rise
            });
            k.text(svg, { x: n.x, y: n.y - rise, text: n.name, size: 10, bold: true });
            var label = k.text(svg, {
                x: n.x, y: n.y + 78, text: step.values[i], size: 10, wrap: 145, plate: true, tone: tone
            });
            if (active || changed) k.mark(label, 'label');
        }
    }
    window.CsFlow.viz25.stage({ mount:mount, title:TITLE, goals:GOALS, steps:STEPS,
        legend:[{tone:'accent',text:'현재 처리'},{tone:'calm',text:'참여자 · 저장 상태'}],
        scene:scene });
})();