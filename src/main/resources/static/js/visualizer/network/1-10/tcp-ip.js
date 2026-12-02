/**
 * TCP 연결 수립과 종료 — 2.5D 시각화
 *
 * 클라이언트와 서버를 한 링크로 잇고 3-way 핸드셰이크(SYN · SYN ACK · ACK)와 4-way 종료(FIN)를 차례로 보인다.
 * 각 블록 아래에 SYN_SENT · LISTEN · TIME_WAIT 같은 TCP 상태가 바뀌는 모습을 적는다.
 */
(function () {
    'use strict';
    var mount=document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;
    var TITLE = "TCP 연결 수립과 종료";
    var GOALS = [
        '3-way handshake 에서 순서 번호와 ack 가 맞물리는 방식',
        '한쪽이 FIN 을 보내도 반대 방향은 아직 열려 있다는 것',
        '양쪽 종료 뒤 TIME_WAIT 와 CLOSED 로 가는 마지막 확인'
    ];
    var NODES = [
    {
        "name": "CLIENT",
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
        "name": "SYN",
        "kind": "원리",
        "goal": 0,
        "title": "SYN",
        "body": "클라이언트 ISN=100으로 SYN을 전송합니다. SYN은 순서 번호 하나를 소비합니다.",
        "from": 0,
        "to": 1,
        "values": [
            "SYN_SENT",
            "LISTEN"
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
        "flow": "SYN seq=100"
    },
    {
        "key": "step-1",
        "name": "SYN ACK",
        "kind": "원리",
        "goal": 0,
        "title": "SYN ACK",
        "body": "서버 ISN=300과 ack=101을 보냅니다.",
        "from": 1,
        "to": 0,
        "values": [
            "SYN_SENT",
            "SYN_RECEIVED"
        ],
        "hud": [
            [
                "단계",
                "2 / 7",
                ""
            ],
            [
                "현재",
                "CLIENT",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": false,
        "flow": "SYN ACK seq=300 ack=101"
    },
    {
        "key": "step-2",
        "name": "ACK",
        "kind": "원리",
        "goal": 0,
        "title": "ACK",
        "body": "클라이언트 seq=101,ack=301로 답하면 양쪽 연결이 수립됩니다.",
        "from": 0,
        "to": 1,
        "values": [
            "ESTABLISHED",
            "ESTABLISHED"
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
        "flow": "ACK seq=101 ack=301"
    },
    {
        "key": "step-3",
        "name": "FIN",
        "kind": "원리",
        "goal": 1,
        "title": "FIN",
        "body": "데이터 없이 종료하는 예시입니다. 클라이언트 FIN seq=101을 보냅니다.",
        "from": 0,
        "to": 1,
        "values": [
            "FIN_WAIT_1",
            "ESTABLISHED"
        ],
        "hud": [
            [
                "단계",
                "4 / 7",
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
        "flow": "FIN seq=101"
    },
    {
        "key": "step-4",
        "name": "FIN 확인",
        "kind": "원리",
        "goal": 1,
        "title": "FIN 확인",
        "body": "서버는 ack=102로 확인합니다. 서버의 송신 방향은 아직 열려 있습니다.",
        "from": 1,
        "to": 0,
        "values": [
            "FIN_WAIT_2",
            "CLOSE_WAIT"
        ],
        "hud": [
            [
                "단계",
                "5 / 7",
                ""
            ],
            [
                "현재",
                "CLIENT",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": false,
        "flow": "ACK ack=102"
    },
    {
        "key": "step-5",
        "name": "서버 FIN",
        "kind": "원리",
        "goal": 2,
        "title": "서버 FIN",
        "body": "서버도 종료해 FIN seq=301을 보내고 LAST_ACK에서 기다립니다.",
        "from": 1,
        "to": 0,
        "values": [
            "FIN_WAIT_2",
            "LAST_ACK"
        ],
        "hud": [
            [
                "단계",
                "6 / 7",
                ""
            ],
            [
                "현재",
                "CLIENT",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": false,
        "flow": "FIN seq=301"
    },
    {
        "key": "summary",
        "name": "정리",
        "kind": "원리",
        "goal": 2,
        "title": "정리",
        "body": "클라이언트는 ack=302를 보내 TIME_WAIT, 서버는 CLOSED가 됩니다. 마지막 ACK 유실과 지연 세그먼트에 대비합니다.",
        "from": 0,
        "to": 1,
        "values": [
            "TIME_WAIT → CLOSED",
            "CLOSED"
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
        "flow": "ACK ack=302"
    }
];

    /**
     * 두 상자가 선으로 바로 이어졌는지.
     *
     * @param a 상자 번호
     * @param b 상자 번호
     * @returns 이어졌으면 true
     */
    function linked(a, b) {
        return LINKS.some(function (l) { return (l[0] === a && l[1] === b) || (l[0] === b && l[1] === a); });
    }

    /**
     * 상자 가장자리에서 가장자리까지의 선 끝점. 글자 위로 선이 지나지 않게 중심 대신 가장자리에서 시작한다.
     *
     * @param a 출발 상자 { x, y, hw }
     * @param b 도착 상자 { x, y, hw }
     * @returns 선 끝점 { x1, y1, x2, y2 }
     */
    function trim(a, b) {
        var dx = b.x - a.x, dy = b.y - a.y;
        var s1 = Math.min(dx ? (a.hw + 8) / Math.abs(dx) : 9, dy ? 36 / Math.abs(dy) : 9);
        var s2 = Math.min(dx ? (b.hw + 8) / Math.abs(dx) : 9, dy ? 36 / Math.abs(dy) : 9);
        return { x1: a.x + dx * s1, y1: a.y + dy * s1, x2: b.x - dx * s2, y2: b.y - dy * s2 };
    }

    /**
     * 클라이언트와 서버를 링크로 잇고, 지금 오가는 세그먼트(SYN, ACK, FIN)를 고리로 보낸다.
     * 블록 아래에 현재 TCP 상태를 적고, 이번 단계에서 상태가 바뀐 쪽을 표시한다.
     *
     * @param svg 그릴 SVG 루트
     * @param step 지금 단계
     * @param prev 이전 단계 (첫 단계는 null)
     * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
     * @param k 그리기 도구 (box · text · link ...)
     */
    function scene(svg, step, prev, t, k) {
        var i, n, a, b, e;
        for (i = 0; i < NODES.length; i++) NODES[i].hw = Math.max(48, k.textW(NODES[i].name, 11) / 2 + 12);
        for (i = 0; i < LINKS.length; i++) {
            e = trim(NODES[LINKS[i][0]], NODES[LINKS[i][1]]);
            k.link(svg, { x1: e.x1, y1: e.y1, x2: e.x2, y2: e.y2, tone: 'calm', op: 0.22, arrow: 'none' });
        }
        if (step.to >= 0) {
            var hops = linked(step.from, step.to) ? [step.from, step.to] : [step.from, 2, step.to];
            for (i = 0; i < hops.length - 1; i++) {
                e = trim(NODES[hops[i]], NODES[hops[i + 1]]);
                var leg = k.ez(t) * (hops.length - 1) - i;
                k.link(svg, {
                    x1: e.x1, y1: e.y1, x2: e.x2, y2: e.y2, tone: 'accent', op: leg > 0 ? 0.8 : 0.3,
                    t: leg > 0 && leg < 1 ? leg : (i === hops.length - 2 && leg >= 1 ? 1 : null),
                    ring: 'accent', ringR: 7
                });
            }
        }
        if (step.flow) {
            a = NODES[step.from]; b = step.to >= 0 ? NODES[step.to] : a;
            var flowX = b.x;
            var flowY = b.y - 70;
            var signal = k.text(svg, {
                x: flowX, y: flowY, text: step.flow, size: 10, wrap: 180, plate: true, tone: 'accent'
            });
            k.mark(signal,'label');
        }
        for (i = 0; i < NODES.length; i++) {
            n = NODES[i];
            var active = i === (step.to >= 0 ? step.to : step.from);
            var changed = !prev || prev.values[i] !== step.values[i];
            var tone = active ? 'accent' : 'calm';
            var rise = active ? 7*k.ez(t) : 0;
            k.box(svg, {
                cx: n.x, cy: n.y, hw: n.hw, hh: 22, body: 30, tone: tone,
                state: active ? 'now' : (changed ? 'done' : 'idle'), rise: rise
            });
            k.text(svg, { x: n.x, y: n.y - rise, text: n.name, size: 11, bold: true });
            var label = k.text(svg, {
                x: n.x, y: n.y + 88, text: step.values[i], size: 10, wrap: 200, plate: true, tone: tone
            });
            if (active || changed) k.mark(label,'label');
        }
    }

    window.CsFlow.viz25.stage({ mount:mount, title:TITLE, goals:GOALS, steps:STEPS,
        legend:[{tone:'accent',text:'현재 처리'},{tone:'calm',text:'참여자 · 저장 상태'}],
        scene:scene });
})();