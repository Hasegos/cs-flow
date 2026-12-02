/**
 * 페이지 교체 — 2.5D 시각화
 *
 * 프레임 세 칸에 참조열을 넣으며 폴트와 히트를 따라가고, 마지막에 FIFO · LRU · Optimal 의
 * 폴트 수를 견준다. 프레임 블록마다 그 순간 담긴 페이지가 붙는다.
 */
(function () {
    'use strict';
    var mount=document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;
    var TITLE = "페이지 교체";
    var GOALS = [
        '빈 프레임이 찬 뒤 페이지 폴트에서 교체가 일어나는 과정',
        '히트와 폴트에서 FIFO 와 LRU 가 다르게 고르는 이유',
        '같은 참조열에서 FIFO · LRU · Optimal 의 폴트 수 비교'
    ];
    var NODES = [
    {
        "name": "프레임 0",
        "x": -190,
        "y": 0
    },
    {
        "name": "프레임 1",
        "x": 0,
        "y": 0
    },
    {
        "name": "프레임 2",
        "x": 190,
        "y": 0
    }
];
    var LINKS = [
    [
        1,
        2
    ]
];
    var STEPS = [
    {
        "key": "step-0",
        "name": "참조 7",
        "kind": "원리",
        "goal": 0,
        "title": "참조 7",
        "body": "참조열 7,0,1,2,0,3,0,4,2,3,0,3,2와 프레임 3개를 사용합니다. 첫 페이지 7은 폴트입니다.",
        "from": 0,
        "to": -1,
        "values": [
            "7",
            "비어 있음",
            "비어 있음"
        ],
        "hud": [
            [
                "단계",
                "1 / 7",
                ""
            ],
            [
                "현재",
                "프레임 0",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": false,
        "flow": "page 7 · FAULT"
    },
    {
        "key": "step-1",
        "name": "참조 0·1",
        "kind": "원리",
        "goal": 0,
        "title": "참조 0·1",
        "body": "빈 프레임을 채워 누적 폴트가 3번이 됩니다.",
        "from": 1,
        "to": 2,
        "values": [
            "7",
            "0",
            "1"
        ],
        "hud": [
            [
                "단계",
                "2 / 7",
                ""
            ],
            [
                "현재",
                "프레임 2",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": false,
        "flow": "page 0,1 · FAULT"
    },
    {
        "key": "step-2",
        "name": "참조 2",
        "kind": "원리",
        "goal": 0,
        "title": "참조 2",
        "body": "FIFO는 가장 먼저 들어온 7을 내보냅니다. LRU도 이 시점에는 7을 교체합니다.",
        "from": 0,
        "to": -1,
        "values": [
            "2",
            "0",
            "1"
        ],
        "hud": [
            [
                "단계",
                "3 / 7",
                ""
            ],
            [
                "현재",
                "프레임 0",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": false,
        "flow": "7 → 2 교체"
    },
    {
        "key": "step-3",
        "name": "참조 0",
        "kind": "원리",
        "goal": 1,
        "title": "참조 0",
        "body": "이미 적재된 페이지이므로 히트입니다. FIFO 포인터는 움직이지 않고 LRU는 사용 시각을 갱신합니다.",
        "from": 1,
        "to": -1,
        "values": [
            "2",
            "0 · HIT",
            "1"
        ],
        "hud": [
            [
                "단계",
                "4 / 7",
                ""
            ],
            [
                "현재",
                "프레임 1",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": false,
        "flow": "page 0 · HIT"
    },
    {
        "key": "step-4",
        "name": "참조 3",
        "kind": "원리",
        "goal": 1,
        "title": "참조 3",
        "body": "FIFO는 0을 교체하지만 LRU는 가장 오래 안 쓴 1을 교체합니다. 아래는 FIFO 상태입니다.",
        "from": 1,
        "to": -1,
        "values": [
            "2",
            "3",
            "1"
        ],
        "hud": [
            [
                "단계",
                "5 / 7",
                ""
            ],
            [
                "현재",
                "프레임 1",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": false,
        "flow": "FIFO: 0 → 3"
    },
    {
        "key": "step-5",
        "name": "정책 비교",
        "kind": "원리",
        "goal": 2,
        "title": "정책 비교",
        "body": "같은 전체 참조열에서 FIFO 10회, LRU 9회, Optimal 7회 폴트입니다. Optimal은 미래 참조를 사용합니다.",
        "from": 2,
        "to": -1,
        "names": [
            "FIFO",
            "LRU",
            "Optimal"
        ],
        "values": [
            "10 faults",
            "9 faults",
            "7 faults"
        ],
        "hud": [
            [
                "단계",
                "6 / 7",
                ""
            ],
            [
                "현재",
                "정책 비교",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": false,
        "flow": "정책별 전체 참조열 비교"
    },
    {
        "key": "summary",
        "name": "정리",
        "kind": "원리",
        "goal": 2,
        "title": "정리",
        "body": "FIFO는 적재 순서, LRU는 최근 사용 시각, Optimal은 미래 사용 거리를 기준으로 고릅니다.",
        "from": 0,
        "to": -1,
        "names": [
            "FIFO",
            "LRU",
            "Optimal"
        ],
        "values": [
            "적재 순서",
            "최근 사용",
            "미래 사용"
        ],
        "hud": [
            [
                "단계",
                "7 / 7",
                ""
            ],
            [
                "현재",
                "교체 기준",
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
     * 프레임 0~2 세 블록을 놓고 이번 참조가 폴트인지 히트인지, 어느 프레임이 교체되는지 그린다. 선 위에 참조 동작이 뜨고, 블록 밑에 그 프레임에 담긴 페이지를 적는다.
     * names 가 있는 단계는 블록이 프레임이 아니라 정책이다 (폴트 수 · 교체 기준 비교).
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

        for (i = 0; !step.names && i < LINKS.length; i++) {
            wire(NODES[LINKS[i][0]], NODES[LINKS[i][1]], { tone: 'calm', op: 0.22, arrow: 'none' });
        }
        if (step.to >= 0) {
            wire(NODES[step.from], NODES[step.to], { tone: 'accent', t: k.ez(t), ring: 'accent', ringR: 7 });
        }
        if (step.flow) {
            a = NODES[step.from]; b = step.to >= 0 ? NODES[step.to] : a;
            var flowX = step.names ? 0 : b.x;
            var flowY = b.y - 78;
            var signal = k.text(svg, { x: flowX, y: flowY, text: step.flow, size: 11, wrap: 170, plate: true, tone: 'accent' });
            k.mark(signal,'label');
        }
        for (i = 0; i < NODES.length; i++) {
            n = NODES[i];
            var active = !step.names && i === (step.to >= 0 ? step.to : step.from);
            var changed = !prev || prev.values[i] !== step.values[i];
            var tone = active ? 'accent' : 'calm';
            var rise = active ? 7*k.ez(t) : 0;
            var hw = halfW(n);
            k.box(svg, { cx:n.x, cy:n.y, hw:hw, hh:22, body:30, tone:tone, state:active?'now':(changed?'done':'idle'), rise:rise });
            k.text(svg, { x:n.x, y:n.y-rise, text:step.names ? step.names[i] : n.name, size:12, bold:true });
            var label = k.text(svg, { x:n.x, y:n.y+98, text:step.values[i], size:11, wrap:150, plate:true, tone:tone });
            if (active || changed) k.mark(label,'label');
        }
    }
    window.CsFlow.viz25.stage({ mount:mount, title:TITLE, goals:GOALS, steps:STEPS,
        legend:[{tone:'accent',text:'현재 처리'},{tone:'calm',text:'참여자 · 저장 상태'}],
        scene:scene });
})();