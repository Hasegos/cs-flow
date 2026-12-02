/**
 * 실시간 스케줄링 — 2.5D 시각화
 *
 * 주기 작업 T1 · T2 가 CPU 를 나눠 쓰는 모습을 RM 과 EDF 로 나란히 따라간다.
 * RM 에서는 T2 가 마감을 넘기고, EDF 에서는 두 작업이 모두 마감을 지킨다.
 */
(function () {
    'use strict';
    var mount=document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;
    var TITLE = "실시간 스케줄링";
    var GOALS = [
        '주기 작업의 실행 시간 · 주기 · 마감과 RM 의 우선순위',
        'RM 에서 마감을 놓치는 이유와 EDF 의 선택 기준',
        'EDF 가 마감을 지키는 과정과 두 방식의 가능 조건'
    ];
    var NODES = [
    {
        "name": "T1",
        "x": -200,
        "y": -70
    },
    {
        "name": "CPU",
        "x": 0,
        "y": -70
    },
    {
        "name": "T2",
        "x": 200,
        "y": -70
    }
];
    var LINKS = [
    [
        0,
        1
    ],
    [
        1,
        2
    ]
];
    var STEPS = [
    {
        "key": "step-0",
        "name": "주기 작업",
        "kind": "원리",
        "goal": 0,
        "title": "주기 작업",
        "body": "예시 T1은 C=2,P=5, T2는 C=4,P=7입니다. 마감은 다음 주기 시작입니다.",
        "from": 0,
        "to": -1,
        "values": [
            "2 / 5",
            "U=34/35",
            "4 / 7"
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
        "flow": "U = 2/5 + 4/7"
    },
    {
        "key": "step-1",
        "name": "RM 시작",
        "kind": "원리",
        "goal": 0,
        "title": "RM 시작",
        "body": "RM은 짧은 주기 T1을 먼저 실행합니다. t=0~2에 T1, t=2~5에 T2를 실행합니다.",
        "from": 0,
        "to": 1,
        "values": [
            "t=0~2",
            "RM 고정 우선순위",
            "3/4 완료"
        ],
        "hud": [
            [
                "단계",
                "2 / 7",
                ""
            ],
            [
                "현재",
                "CPU",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": false,
        "flow": "RM: 주기5 우선"
    },
    {
        "key": "step-2",
        "name": "RM 선점",
        "kind": "원리",
        "goal": 0,
        "title": "RM 선점",
        "body": "t=5에 새 T1이 도착하면 T2의 마감이 7이어도 선점해 t=5~7을 사용합니다.",
        "from": 0,
        "to": 1,
        "values": [
            "t=5~7",
            "T1 우선",
            "1 남음 · d=7"
        ],
        "hud": [
            [
                "단계",
                "3 / 7",
                ""
            ],
            [
                "현재",
                "CPU",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": false,
        "flow": "t=5 · T1 선점"
    },
    {
        "key": "step-3",
        "name": "RM 실패",
        "kind": "원리",
        "goal": 1,
        "title": "RM 실패",
        "body": "t=7에 T2가 한 단위 남아 마감을 놓치고 t=7~8에 끝납니다.",
        "from": 2,
        "to": 1,
        "values": [
            "완료",
            "RM miss",
            "완료 t=8 > 7"
        ],
        "hud": [
            [
                "단계",
                "4 / 7",
                ""
            ],
            [
                "현재",
                "CPU",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": false,
        "flow": "T2 완료8 > 마감7"
    },
    {
        "key": "step-4",
        "name": "EDF 시작",
        "kind": "원리",
        "goal": 1,
        "title": "EDF 시작",
        "body": "같은 작업을 EDF로 다시 실행합니다. t=5에는 T2 마감 7이 T1 마감 10보다 빠릅니다.",
        "from": 2,
        "to": 1,
        "values": [
            "d=10 대기",
            "EDF 동적 우선순위",
            "t=2~6 완료"
        ],
        "hud": [
            [
                "단계",
                "5 / 7",
                ""
            ],
            [
                "현재",
                "CPU",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": false,
        "flow": "EDF: T2 마감7 우선"
    },
    {
        "key": "step-5",
        "name": "EDF 충족",
        "kind": "원리",
        "goal": 2,
        "title": "EDF 충족",
        "body": "T2를 t=6에 끝내고 T1을 t=6~8에 실행하면 첫 마감을 모두 지킵니다.",
        "from": 0,
        "to": 1,
        "values": [
            "t=6~8 ≤ 10",
            "U≈97.1%",
            "t=6 ≤ 7"
        ],
        "hud": [
            [
                "단계",
                "6 / 7",
                ""
            ],
            [
                "현재",
                "CPU",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": false,
        "flow": "T1 완료8 ≤ 마감10"
    },
    {
        "key": "summary",
        "name": "정리",
        "kind": "원리",
        "goal": 2,
        "title": "정리",
        "body": "RM의 두 작업 충분조건은 약 82.8%입니다. 초과가 반드시 실패라는 뜻은 아닙니다. EDF는 독립·선점·D=P 단일 CPU에서 U≤1이면 가능합니다.",
        "from": 1,
        "to": -1,
        "values": [
            "RM: 고정",
            "가정 필요",
            "EDF: 마감 우선"
        ],
        "hud": [
            [
                "단계",
                "7 / 7",
                ""
            ],
            [
                "현재",
                "CPU",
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
     * T1 · CPU · T2 세 칸을 놓고, CPU 가 어느 작업에 넘어가는지를 연결선 위 고리로 그린다. 선 위에는 그 순간의 일(flow)을 적고, 칸 아래에는 칸마다의 상태
     * 값을 적는다. 지금 처리 중이거나 값이 바뀐 칸은 올려 강조한다.
     *
     * @param svg 그릴 SVG 루트
     * @param step 지금 단계
     * @param prev 이전 단계 (첫 단계는 null)
     * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
     * @param k 그리기 도구 (box · text · link ...)
     */
    function scene(svg, step, prev, t, k) {
        var i, n, a, b;

        /**
         * 노드 박스의 반폭. 이름이 길면 넓어진다.
         *
         * @param node NODES 의 한 항목
         * @returns 박스 반폭
         */
        function halfW(node) { return Math.max(48, k.textW(node.name, 12) / 2 + 12); }

        /**
         * 두 노드 박스 옆면 사이를 잇는 선을 긋는다. 박스 위의 이름을 가로지르지 않는다.
         *
         * @param from 출발 노드
         * @param to 도착 노드
         * @param o link 옵션 (좌표 제외)
         */
        function wire(from, to, o) {
            var dir = to.x > from.x ? 1 : -1;
            o.x1 = from.x + dir * halfW(from);
            o.y1 = from.y;
            o.x2 = to.x - dir * halfW(to);
            o.y2 = to.y;
            k.link(svg, o);
        }

        for (i = 0; i < LINKS.length; i++) {
            wire(NODES[LINKS[i][0]], NODES[LINKS[i][1]], { tone: 'calm', op: 0.22, arrow: 'none' });
        }
        if (step.to >= 0) {
            wire(NODES[step.from], NODES[step.to], { tone: 'accent', t: k.ez(t), ring: 'accent', ringR: 7 });
        }
        if (step.flow) {
            a = NODES[step.from]; b = step.to >= 0 ? NODES[step.to] : a;
            var flowX = b.x;
            var flowY = b.y - 78;
            var signal = k.text(svg, { x: flowX, y: flowY, text: step.flow, size: 11, wrap: 170, plate: true, tone: 'accent' });
            k.mark(signal,'label');
        }
        for (i = 0; i < NODES.length; i++) {
            n = NODES[i];
            var active = i === (step.to >= 0 ? step.to : step.from);
            var changed = !prev || prev.values[i] !== step.values[i];
            var tone = active ? 'accent' : 'calm';
            var rise = active ? 7*k.ez(t) : 0;
            var hw = halfW(n);
            k.box(svg, { cx:n.x, cy:n.y, hw:hw, hh:22, body:30, tone:tone, state:active?'now':(changed?'done':'idle'), rise:rise });
            k.text(svg, { x:n.x, y:n.y-rise, text:n.name, size:12, bold:true });
            var label = k.text(svg, { x:n.x, y:n.y+98, text:step.values[i], size:11, wrap:150, plate:true, tone:tone });
            if (active || changed) k.mark(label,'label');
        }
    }
    window.CsFlow.viz25.stage({ mount:mount, title:TITLE, goals:GOALS, steps:STEPS,
        legend:[{tone:'accent',text:'현재 처리'},{tone:'calm',text:'참여자 · 저장 상태'}],
        scene:scene });
})();