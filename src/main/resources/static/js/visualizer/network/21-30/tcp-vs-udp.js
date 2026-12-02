/**
 * TCP·UDP와 흐름 제어 — 2.5D 시각화
 *
 * 송신자, 네트워크, 수신자를 가로로 놓는다. TCP 의 연결 · 순서 확인 · 재전송 · 수신 윈도와
 * UDP 의 경계 있는 전송 · 유실을 단계별 상태 값으로 비교한다.
 */
(function () {
    'use strict';
    var mount=document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;
    var TITLE = "TCP·UDP와 흐름 제어";
    var GOALS = [
        'TCP 가 연결, 순서 번호, 재전송으로 전달을 맞추는 방식',
        '수신 윈도로 속도를 늦추는 것과 UDP 데이터그램의 차이',
        'UDP 에서 유실이 생기면 응용이 맡아야 하는 일'
    ];
    var NODES = [
    {
        "name": "SENDER",
        "x": -220,
        "y": 0
    },
    {
        "name": "NETWORK",
        "x": 0,
        "y": -64
    },
    {
        "name": "RECEIVER",
        "x": 220,
        "y": 0
    }
];
    var LINK_DY = 20;
    var LINKS = [
    [
        0,
        1
    ],
    [
        0,
        2
    ]
];
    var STEPS = [
    {
        "key": "step-0",
        "name": "TCP 연결",
        "kind": "원리",
        "goal": 0,
        "title": "TCP 연결",
        "body": "SYN→SYN ACK→ACK로 연결하고 초기 순서 번호를 확인합니다.",
        "from": 0,
        "to": 2,
        "values": [
            "ISN1000",
            "TCP ≥20B 헤더",
            "ISN5000"
        ],
        "hud": [
            [
                "단계",
                "1 / 7",
                ""
            ],
            [
                "현재",
                "RECEIVER",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": false,
        "flow": "SYN → SYN ACK → ACK"
    },
    {
        "key": "step-1",
        "name": "순서·확인",
        "kind": "원리",
        "goal": 0,
        "title": "순서·확인",
        "body": "1001~1100의 100바이트를 받으면 다음 기대 번호 ack=1101로 확인합니다.",
        "from": 2,
        "to": 0,
        "values": [
            "seq1001 len100",
            "바이트 스트림",
            "ACK1101"
        ],
        "hud": [
            [
                "단계",
                "2 / 7",
                ""
            ],
            [
                "현재",
                "SENDER",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": false,
        "flow": "100B 수신 → ack1101"
    },
    {
        "key": "step-2",
        "name": "유실·재전송",
        "kind": "원리",
        "goal": 0,
        "title": "유실·재전송",
        "body": "1101~1200이 유실되면 RTO 또는 중복 ACK로 감지해 같은 번호로 재전송합니다.",
        "from": 0,
        "to": 1,
        "values": [
            "seq1101 재전송",
            "손실",
            "기대1101"
        ],
        "hud": [
            [
                "단계",
                "3 / 7",
                ""
            ],
            [
                "현재",
                "NETWORK",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": false,
        "flow": "seq1101 재전송"
    },
    {
        "key": "step-3",
        "name": "수신 윈도",
        "kind": "원리",
        "goal": 1,
        "title": "수신 윈도",
        "body": "버퍼300B를 채우면 rwnd=0을 알립니다. 송신자는 새 데이터 전송을 멈춥니다.",
        "from": 2,
        "to": 0,
        "values": [
            "전송 대기",
            "흐름 제어",
            "300/300 · rwnd0"
        ],
        "hud": [
            [
                "단계",
                "4 / 7",
                ""
            ],
            [
                "현재",
                "SENDER",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": false,
        "flow": "ACK · rwnd=0"
    },
    {
        "key": "step-4",
        "name": "UDP",
        "kind": "원리",
        "goal": 1,
        "title": "UDP",
        "body": "별도 UDP 예시입니다. 연결·ACK 없이 hello를 독립 데이터그램으로 보냅니다. 최소 헤더8B입니다.",
        "from": 0,
        "to": 2,
        "values": [
            "hello",
            "UDP 8B 헤더",
            "hello 수신"
        ],
        "hud": [
            [
                "단계",
                "5 / 7",
                ""
            ],
            [
                "현재",
                "RECEIVER",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": false,
        "flow": "UDP datagram hello"
    },
    {
        "key": "step-5",
        "name": "UDP 유실",
        "kind": "원리",
        "goal": 2,
        "title": "UDP 유실",
        "body": "world가 유실돼도 bye는 도착합니다. UDP가 재전송·정렬을 제공하지 않아 응용이 맡습니다.",
        "from": 0,
        "to": 1,
        "values": [
            "hello,world,bye",
            "world 유실",
            "hello,bye"
        ],
        "hud": [
            [
                "단계",
                "6 / 7",
                ""
            ],
            [
                "현재",
                "NETWORK",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": false,
        "flow": "world 유실 · bye는 수신"
    },
    {
        "key": "summary",
        "name": "정리",
        "kind": "원리",
        "goal": 2,
        "title": "정리",
        "body": "TCP는 순서 있는 바이트 스트림, UDP는 경계 있는 데이터그램입니다. UDP 위 응용도 별도로 신뢰성을 구현할 수 있습니다.",
        "from": 1,
        "to": -1,
        "values": [
            "TCP: 복구",
            "용도별 선택",
            "UDP: 응용 책임"
        ],
        "hud": [
            [
                "단계",
                "7 / 7",
                ""
            ],
            [
                "현재",
                "NETWORK",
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
            x1: a.x + dir * (halfW(a, k) + 6), y1: a.y + LINK_DY,
            x2: b.x - dir * (halfW(b, k) + 6), y2: b.y + LINK_DY
        };
    }

    /**
     * SENDER · NETWORK · RECEIVER 를 박스로 늘어놓고 인접한 것끼리 선으로 잇는다.
     * 단계의 from → to 구간에 전달 선과 흐름 라벨을 그리고, 박스 아래에 각자의 상태 값을 적는다.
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
            var signal = k.text(svg, {
                x: b.x, y: Math.min(a.y, b.y) - 70, text: step.flow, size: 9, wrap: 180, plate: true, tone: 'accent'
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
                cx: n.x, cy: n.y, hw: halfW(n, k), hh: 22, body: 30, tone: tone,
                state: active ? 'now' : (changed ? 'done' : 'idle'), rise: rise
            });
            k.text(svg, { x: n.x, y: n.y - rise, text: n.name, size: 10, bold: true });
            var label = k.text(svg, {
                x: n.x, y: n.y + (n.y < 0 ? 100 : 78), text: step.values[i], size: 10, wrap: 145, plate: true, tone: tone
            });
            if (active || changed) k.mark(label, 'label');
        }
    }
    window.CsFlow.viz25.stage({ mount:mount, title:TITLE, goals:GOALS, steps:STEPS,
        legend:[{tone:'accent',text:'현재 처리'},{tone:'calm',text:'참여자 · 저장 상태'}],
        scene:scene });
})();