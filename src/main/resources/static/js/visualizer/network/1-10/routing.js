/**
 * RIP와 OSPF — 2.5D 시각화
 *
 * 라우터 A~F 를 비용이 붙은 그래프로 놓고 A 에서 F 로 가는 경로를 찾는다.
 * RIP 는 모든 링크를 1홉으로, OSPF 는 링크 비용으로 계산해 같은 3홉 경로 중 고르는 기준이 갈린다.
 */
(function () {
    'use strict';
    var mount=document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;
    var TITLE = "RIP와 OSPF";
    var GOALS = [
        'RIP 가 모든 링크를 1 홉으로 세어 경로를 넓혀 가는 방식',
        '홉 수가 같은 경로가 여럿일 때와 OSPF 가 링크 비용을 보는 차이',
        'OSPF 가 비용 합이 가장 작은 경로를 고르는 과정'
    ];
    var NODES = [
    {
        "name": "A",
        "x": -240,
        "y": 0
    },
    {
        "name": "B",
        "x": -80,
        "y": -110
    },
    {
        "name": "C",
        "x": 80,
        "y": -110
    },
    {
        "name": "D",
        "x": -80,
        "y": 110
    },
    {
        "name": "E",
        "x": 80,
        "y": 110
    },
    {
        "name": "F",
        "x": 240,
        "y": 0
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
    ],
    [
        2,
        5
    ],
    [
        0,
        3
    ],
    [
        3,
        4
    ],
    [
        4,
        5
    ],
    [
        1,
        4
    ]
];
    /** LINKS 와 같은 순서의 OSPF 링크 비용 */
    var COSTS = [1, 1, 1, 5, 1, 1, 2];
    /** 비용 숫자를 놓는 위치 (선의 시작 0 ~ 끝 1). A · F 에 붙은 선은 위의 흐름 라벨을 피해 가운데 라우터 쪽에 둔다. */
    var COST_AT = [0.65, 0.5, 0.35, 0.65, 0.5, 0.35, 0.5];
    var STEPS = [
    {
        "key": "step-0",
        "name": "그래프",
        "kind": "원리",
        "goal": 0,
        "title": "그래프",
        "body": "A-B=1,B-C=1,C-F=1,A-D=5,D-E=1,E-F=1,B-E=2인 비용 그래프입니다.",
        "from": 0,
        "to": -1,
        "values": [
            "출발",
            "∞",
            "∞",
            "∞",
            "∞",
            "목적지"
        ],
        "hud": [
            [
                "단계",
                "1 / 7",
                ""
            ],
            [
                "현재",
                "A",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": false,
        "flow": "선의 숫자 = 링크 비용"
    },
    {
        "key": "step-1",
        "name": "RIP 인접",
        "kind": "원리",
        "goal": 0,
        "title": "RIP 인접",
        "body": "RIP는 모든 링크를 1홉으로 봅니다. B와 D 모두 거리 1입니다.",
        "from": 0,
        "to": 1,
        "values": [
            "0홉",
            "1홉",
            "∞",
            "1홉",
            "∞",
            "∞"
        ],
        "hud": [
            [
                "단계",
                "2 / 7",
                ""
            ],
            [
                "현재",
                "B",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": false,
        "flow": "RIP: 1홉"
    },
    {
        "key": "step-2",
        "name": "RIP 확장",
        "kind": "원리",
        "goal": 0,
        "title": "RIP 확장",
        "body": "B에서 C와 E가 2홉입니다. 이 예시는 B,C를 먼저 탐색합니다.",
        "from": 1,
        "to": 2,
        "values": [
            "0",
            "1",
            "2",
            "1",
            "2",
            "∞"
        ],
        "hud": [
            [
                "단계",
                "3 / 7",
                ""
            ],
            [
                "현재",
                "C",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": false,
        "flow": "RIP: 2홉"
    },
    {
        "key": "step-3",
        "name": "RIP 확정",
        "kind": "원리",
        "goal": 1,
        "title": "RIP 확정",
        "body": "A-B-C-F, A-D-E-F, A-B-E-F 모두 3홉입니다. 예시에서 첫 경로를 선택합니다.",
        "from": 2,
        "to": 5,
        "values": [
            "0",
            "1",
            "2",
            "1",
            "2",
            "3홉"
        ],
        "hud": [
            [
                "단계",
                "4 / 7",
                ""
            ],
            [
                "현재",
                "F",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": false,
        "flow": "A-B-C-F · 3홉"
    },
    {
        "key": "step-4",
        "name": "OSPF 인접",
        "kind": "원리",
        "goal": 1,
        "title": "OSPF 인접",
        "body": "OSPF는 링크 비용을 합산합니다. A에서 B=1, D=5로 다릅니다.",
        "from": 0,
        "to": 1,
        "values": [
            "0",
            "1",
            "∞",
            "5",
            "∞",
            "∞"
        ],
        "hud": [
            [
                "단계",
                "5 / 7",
                ""
            ],
            [
                "현재",
                "B",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": false,
        "flow": "B=1 / D=5"
    },
    {
        "key": "step-5",
        "name": "OSPF 확장",
        "kind": "원리",
        "goal": 2,
        "title": "OSPF 확장",
        "body": "B를 통해 C=2,E=3을 찾고 C를 통해 F=3으로 갱신합니다. E를 통한 F=4보다 작습니다.",
        "from": 2,
        "to": 5,
        "values": [
            "0",
            "1",
            "2",
            "5",
            "3",
            "3"
        ],
        "hud": [
            [
                "단계",
                "6 / 7",
                ""
            ],
            [
                "현재",
                "F",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": false,
        "flow": "C 경유 F=3"
    },
    {
        "key": "summary",
        "name": "정리",
        "kind": "원리",
        "goal": 2,
        "title": "정리",
        "body": "홉 기준 동률이어도 비용은 3,7,4로 다릅니다. OSPF는 A-B-C-F 비용3을 고릅니다.",
        "from": 5,
        "to": -1,
        "values": [
            "출발",
            "비용1",
            "비용2",
            "우회 비용5",
            "비용3",
            "최소3"
        ],
        "hud": [
            [
                "단계",
                "7 / 7",
                ""
            ],
            [
                "현재",
                "F",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": true,
        "flow": "",
        "path": [
            0,
            1,
            2,
            5
        ]
    }
];

    /**
     * 라우터 두 개를 잇는 선의 양 끝. 글자가 선에 가로질리지 않게 라우터 가장자리에서 시작한다.
     *
     * @param a 출발 라우터 { x, y }
     * @param b 도착 라우터 { x, y }
     * @returns 선 { x1, y1, x2, y2 }
     */
    function between(a, b) {
        var dx = b.x - a.x, dy = b.y - a.y;
        var cut = 34 / Math.hypot(dx, dy);
        return { x1: a.x + dx * cut, y1: a.y + dy * cut, x2: b.x - dx * cut, y2: b.y - dy * cut };
    }

    /**
     * 링크로 이은 라우터 여섯 개를 놓고, 지금 탐색하는 링크를 따라 신호 고리를 보낸다. 라우터 아래에 홉 수나 누적 비용을 적고, 값이 바뀐 라우터는 표시한다. 선에는 링크
     * 비용을 적고, path 가 있는 단계는 고른 경로를 초록으로 칠한다.
     *
     * @param svg 그릴 SVG 루트
     * @param step 지금 단계
     * @param prev 이전 단계 (첫 단계는 null)
     * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
     * @param k 그리기 도구 (box · text · link ...)
     */
    function scene(svg, step, prev, t, k) {
        var i, n, a, b, p, on, at, dx, dy, mx, my, nx, ny, len;
        var path = step.path || [];
        for (i = 0; i < LINKS.length; i++) {
            a = NODES[LINKS[i][0]]; b = NODES[LINKS[i][1]];
            p = between(a, b);
            on = path.indexOf(LINKS[i][0]) >= 0 && path.indexOf(LINKS[i][1]) === path.indexOf(LINKS[i][0]) + 1;
            k.link(svg, { x1:p.x1, y1:p.y1, x2:p.x2, y2:p.y2, tone:on?'ok':'calm', op:on?1:0.22,
                arrow:on?'end':'none', t:on?k.ez(t):null });
            at = COST_AT[i];
            mx = k.lerp(a.x, b.x, at); my = k.lerp(a.y, b.y, at);
            dx = b.x - a.x; dy = b.y - a.y; len = Math.hypot(dx, dy);
            nx = -dy / len; ny = dx / len;
            if (nx * mx + ny * my < 0) { nx = -nx; ny = -ny; }
            k.text(svg, { x:mx + nx * 18, y:my + ny * 18, text:String(COSTS[i]), size:11, bold:true, plate:true,
                tone:on?'ok':undefined });
        }
        if (step.to >= 0) {
            p = between(NODES[step.from], NODES[step.to]);
            k.link(svg, { x1:p.x1, y1:p.y1, x2:p.x2, y2:p.y2, tone:'accent', t:k.ez(t), ring:'accent', ringR:7 });
        }
        if (step.flow) {
            a = NODES[step.from]; b = step.to >= 0 ? NODES[step.to] : a;
            var flowX = b.x;
            var flowY = -178;
            var signal = k.text(svg, {x:flowX,y:flowY,text:step.flow,size:9,wrap:180,plate:true,tone:'accent'});
            k.mark(signal,'label');
        }
        for (i = 0; i < NODES.length; i++) {
            n = NODES[i];
            var active = i === (step.to >= 0 ? step.to : step.from);
            var changed = !prev || prev.values[i] !== step.values[i];
            var tone = path.indexOf(i) >= 0 ? 'ok' : active ? 'accent' : 'calm';
            var rise = active ? 7*k.ez(t) : 0;
            var hw = Math.max(48, k.textW(n.name,10)/2+12);
            k.box(svg, { cx:n.x, cy:n.y, hw:hw, hh:22, body:30, tone:tone, state:active?'now':(changed?'done':'idle'), rise:rise });
            k.text(svg, { x:n.x, y:n.y-rise, text:n.name, size:10, bold:true });
            var label = k.text(svg, { x:n.x, y:n.y+78, text:step.values[i], size:10, wrap:145, plate:true, tone:tone });
            if (active || changed) k.mark(label,'label');
        }
        
    }
    window.CsFlow.viz25.stage({ mount:mount, title:TITLE, goals:GOALS, steps:STEPS,
        legend:[{tone:'accent',text:'현재 처리'},{tone:'calm',text:'참여자 · 저장 상태'},{tone:'ok',text:'OSPF 선택 경로'}],
        scene:scene });
})();