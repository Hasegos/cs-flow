/**
 * WebSocket — 2.5D 시각화
 *
 * 브라우저와 서버 두 상자를 한 선으로 잇고, 업그레이드 요청과 101 응답 뒤에 텍스트 · Ping/Pong ·
 * 바이너리 · Close 프레임이 선을 따라 오가는 모습을 보인다.
 */
(function () {
    'use strict';
    var mount=document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;
    var TITLE = "WebSocket";
    var GOALS = [
        'HTTP 요청이 101 응답으로 WebSocket 연결이 되는 과정',
        '서버 푸시와 Ping · Pong 으로 연결을 쓰고 확인하는 방식',
        '바이너리 프레임과 Close 로 연결을 닫는 절차'
    ];
    var NODES = [
    {
        "name": "BROWSER",
        "x": -210,
        "y": 0
    },
    {
        "name": "SERVER",
        "x": 210,
        "y": 0
    }
];
    var LINKS = [
    [
        0,
        1
    ]
];
    var STEPS = [
    {
        "key": "step-0",
        "name": "업그레이드 요청",
        "kind": "원리",
        "goal": 0,
        "title": "업그레이드 요청",
        "body": "HTTP GET에 Upgrade: websocket과 Sec-WebSocket-Key를 붙입니다.",
        "from": 0,
        "to": 1,
        "values": [
            "GET Upgrade",
            "HTTP 대기"
        ],
        "hud": [
            [
                "단계",
                "1 / 7",
                ""
            ],
            [
                "현재",
                "SERVER",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": false,
        "flow": "GET Upgrade: websocket"
    },
    {
        "key": "step-1",
        "name": "101 응답",
        "kind": "원리",
        "goal": 0,
        "title": "101 응답",
        "body": "서버가 키를 검증하고 101 Switching Protocols로 응답합니다.",
        "from": 1,
        "to": 0,
        "values": [
            "101 수신",
            "프로토콜 전환"
        ],
        "hud": [
            [
                "단계",
                "2 / 7",
                ""
            ],
            [
                "현재",
                "BROWSER",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": false,
        "flow": "101 Switching Protocols"
    },
    {
        "key": "step-2",
        "name": "텍스트 전송",
        "kind": "원리",
        "goal": 0,
        "title": "텍스트 전송",
        "body": "연결 위에서 텍스트 프레임 OpCode=1을 보냅니다. 클라이언트 프레임은 마스킹합니다.",
        "from": 0,
        "to": 1,
        "values": [
            "TEXT · MASK=1",
            "수신"
        ],
        "hud": [
            [
                "단계",
                "3 / 7",
                ""
            ],
            [
                "현재",
                "SERVER",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": false,
        "flow": "TEXT opcode=1 · MASK=1"
    },
    {
        "key": "step-3",
        "name": "서버 푸시",
        "kind": "원리",
        "goal": 1,
        "title": "서버 푸시",
        "body": "서버는 새 HTTP 요청 없이 독립적으로 메시지를 보낼 수 있습니다.",
        "from": 1,
        "to": 0,
        "values": [
            "메시지 수신",
            "TEXT · MASK=0"
        ],
        "hud": [
            [
                "단계",
                "4 / 7",
                ""
            ],
            [
                "현재",
                "BROWSER",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": false,
        "flow": "서버 push · MASK=0"
    },
    {
        "key": "step-4",
        "name": "Ping Pong",
        "kind": "원리",
        "goal": 1,
        "title": "Ping Pong",
        "body": "Ping(0x9)에 Pong(0xA)으로 응답해 연결 생존을 확인합니다.",
        "from": 1,
        "to": 0,
        "values": [
            "Pong 0xA",
            "Ping 0x9"
        ],
        "hud": [
            [
                "단계",
                "5 / 7",
                ""
            ],
            [
                "현재",
                "BROWSER",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": false,
        "flow": "Ping 0x9 ↔ Pong 0xA"
    },
    {
        "key": "step-5",
        "name": "바이너리",
        "kind": "원리",
        "goal": 2,
        "title": "바이너리",
        "body": "OpCode=2는 바이너리 프레임입니다. 양쪽이 동시에 송신할 수 있습니다.",
        "from": 0,
        "to": 1,
        "values": [
            "BINARY 0x2",
            "바이너리 수신"
        ],
        "hud": [
            [
                "단계",
                "6 / 7",
                ""
            ],
            [
                "현재",
                "SERVER",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": false,
        "flow": "BINARY opcode=2"
    },
    {
        "key": "summary",
        "name": "정리",
        "kind": "원리",
        "goal": 2,
        "title": "정리",
        "body": "Close(0x8), 코드1000을 주고받고 TCP를 닫습니다. 하나의 연결에서 양방향 프레임을 교환했습니다.",
        "from": 0,
        "to": 1,
        "values": [
            "CLOSE 1000",
            "CLOSE 응답"
        ],
        "hud": [
            [
                "단계",
                "7 / 7",
                ""
            ],
            [
                "현재",
                "SERVER",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": true,
        "flow": "Close 0x8 · 1000"
    }
];

    /**
     * 박스 가로 반폭. 이름이 길면 넓힌다.
     *
     * @param n 노드
     * @param k 그리기 도구
     * @returns 가로 반폭
     */
    function halfW(n, k) { return Math.max(48, k.textW(n.name, 10) / 2 + 12); }

    /**
     * 두 박스의 옆면을 잇는 선의 양 끝. 박스 이름을 가로지르지 않도록 옆면 중간 높이에서 시작한다.
     *
     * @param a 출발 노드
     * @param b 도착 노드
     * @param k 그리기 도구
     * @returns { x1, y1, x2, y2 }
     */
    function edge(a, b, k) {
        var dir = b.x > a.x ? 1 : -1;
        return {
            x1: a.x + dir * (halfW(a, k) + 6), y1: a.y + 20,
            x2: b.x - dir * (halfW(b, k) + 6), y2: b.y + 20
        };
    }

    /**
     * 브라우저와 서버 두 상자를 잇는 선 위로 단계별 HTTP 요청이나 프레임을 보내고, 상자 아래에 각자의 상태를 적는다.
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
            e = edge(NODES[LINKS[i][0]], NODES[LINKS[i][1]], k);
            k.link(svg, { x1: e.x1, y1: e.y1, x2: e.x2, y2: e.y2, tone: 'calm', op: 0.22, arrow: 'none' });
        }
        if (step.to >= 0) {
            e = edge(NODES[step.from], NODES[step.to], k);
            k.link(svg, {
                x1: e.x1, y1: e.y1, x2: e.x2, y2: e.y2, tone: 'accent', t: k.ez(t), ring: 'accent', ringR: 7
            });
        }
        if (step.flow) {
            a = NODES[step.from]; b = step.to >= 0 ? NODES[step.to] : a;
            var flowX = b.x;
            var flowY = b.y-70;
            var signal = k.text(svg, {x:flowX,y:flowY,text:step.flow,size:9,wrap:180,plate:true,tone:'accent'});
            k.mark(signal,'label');
        }
        for (i = 0; i < NODES.length; i++) {
            n = NODES[i];
            var active = i === (step.to >= 0 ? step.to : step.from);
            var changed = !prev || prev.values[i] !== step.values[i];
            var tone = active ? 'accent' : 'calm';
            var rise = active ? 7*k.ez(t) : 0;
            k.box(svg, { cx:n.x, cy:n.y, hw:halfW(n, k), hh:22, body:30, tone:tone, state:active?'now':(changed?'done':'idle'), rise:rise });
            k.text(svg, { x:n.x, y:n.y-rise, text:n.name, size:10, bold:true });
            var label = k.text(svg, { x:n.x, y:n.y+78, text:step.values[i], size:10, wrap:145, plate:true, tone:tone });
            if (active || changed) k.mark(label,'label');
        }
    }
    window.CsFlow.viz25.stage({ mount:mount, title:TITLE, goals:GOALS, steps:STEPS,
        legend:[{tone:'accent',text:'현재 처리'},{tone:'calm',text:'참여자 · 저장 상태'}],
        scene:scene });
})();