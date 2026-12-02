/**
 * NAT 와 PAT — 2.5D 시각화
 *
 * 사설망의 호스트 둘, NAT, 외부 서버를 선으로 잇고, 주소와 포트가 바뀌어 나가고 응답이
 * 역변환으로 돌아오는 과정과 변환표에 없는 포트가 버려지는 모습을 보인다.
 */
(function () {
    'use strict';
    var mount=document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;
    var TITLE = "NAT와 PAT";
    var GOALS = [
        'NAT 가 사설 주소와 포트를 바꾸고 대응을 표에 적는 방식',
        '응답은 표로 되돌리고 대응이 없는 요청은 버리는 이유',
        '포트 포워딩으로 밖에서 시작한 연결을 받는 방법'
    ];
    var NODES = [
    {
        "name": "HOST A",
        "x": -230,
        "y": -100
    },
    {
        "name": "HOST B",
        "x": -230,
        "y": 100
    },
    {
        "name": "NAT",
        "x": 0,
        "y": 0
    },
    {
        "name": "SERVER",
        "x": 230,
        "y": 0
    }
];
    var LINKS = [
    [
        0,
        2
    ],
    [
        1,
        2
    ],
    [
        2,
        3
    ]
];
    var STEPS = [
    {
        "key": "step-0",
        "name": "사설망",
        "kind": "원리",
        "goal": 0,
        "title": "사설망",
        "body": "A와 B는 사설 주소이고 NAT는 공인 주소 하나로 통신합니다.",
        "from": 0,
        "to": 2,
        "values": [
            "192.168.1.10",
            "192.168.1.20",
            "203.0.113.1",
            "198.51.100.10"
        ],
        "hud": [
            [
                "단계",
                "1 / 7",
                ""
            ],
            [
                "현재",
                "NAT",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": false,
        "flow": "사설 → 공인 주소 변환"
    },
    {
        "key": "step-1",
        "name": "A 송신",
        "kind": "원리",
        "goal": 0,
        "title": "A 송신",
        "body": "A:51000의 출발지를 공인 주소:40001로 바꾸고 대응을 저장합니다.",
        "from": 2,
        "to": 3,
        "values": [
            ":51000",
            "미전송",
            "A ↔ :40001",
            "443 수신"
        ],
        "hud": [
            [
                "단계",
                "2 / 7",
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
        "flow": "A:51000 ↔ 공인:40001"
    },
    {
        "key": "step-2",
        "name": "B 송신",
        "kind": "원리",
        "goal": 0,
        "title": "B 송신",
        "body": "B도 :51000이지만 외부 포트를 :40002로 바꿔 충돌을 피합니다.",
        "from": 1,
        "to": 2,
        "values": [
            ":51000",
            " :51000",
            "B ↔ :40002",
            "443 수신"
        ],
        "hud": [
            [
                "단계",
                "3 / 7",
                ""
            ],
            [
                "현재",
                "NAT",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": false,
        "flow": "B:51000 ↔ 공인:40002"
    },
    {
        "key": "step-3",
        "name": "응답 역변환",
        "kind": "원리",
        "goal": 1,
        "title": "응답 역변환",
        "body": "서버가 공인 :40001로 응답하면 표를 찾아 A:51000으로 목적지를 되돌립니다.",
        "from": 3,
        "to": 0,
        "values": [
            "응답 수신",
            "대기",
            "40001 → A",
            "응답 :40001"
        ],
        "hud": [
            [
                "단계",
                "4 / 7",
                ""
            ],
            [
                "현재",
                "HOST A",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": false,
        "flow": "공인:40001 → A:51000"
    },
    {
        "key": "step-4",
        "name": "미등록 포트",
        "kind": "원리",
        "goal": 1,
        "title": "미등록 포트",
        "body": "외부 :40009 요청은 표에 없어 내부 목적지를 알 수 없으므로 버립니다.",
        "from": 3,
        "to": 2,
        "values": [
            "대기",
            "대기",
            "40009 DROP",
            "새 연결"
        ],
        "hud": [
            [
                "단계",
                "5 / 7",
                ""
            ],
            [
                "현재",
                "NAT",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": false,
        "flow": ":40009 항목 없음 → DROP"
    },
    {
        "key": "step-5",
        "name": "포트 포워딩",
        "kind": "원리",
        "goal": 2,
        "title": "포트 포워딩",
        "body": "관리자가 공인 :8080 → B:80 고정 규칙을 두면 외부 시작 연결을 전달할 수 있습니다.",
        "from": 2,
        "to": 1,
        "values": [
            "대기",
            "80 웹서버",
            "8080 → B:80",
            "접속 :8080"
        ],
        "hud": [
            [
                "단계",
                "6 / 7",
                ""
            ],
            [
                "현재",
                "HOST B",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": false,
        "flow": ":8080 → B:80 고정 규칙"
    },
    {
        "key": "summary",
        "name": "정리",
        "kind": "원리",
        "goal": 2,
        "title": "정리",
        "body": "PAT는 주소와 포트 대응을 기억합니다. NAT 자체가 방화벽 정책을 대신하지 않습니다.",
        "from": 2,
        "to": -1,
        "values": [
            "내부 endpoint",
            "내부 endpoint",
            "변환 표",
            "공인 endpoint"
        ],
        "hud": [
            [
                "단계",
                "7 / 7",
                ""
            ],
            [
                "현재",
                "NAT",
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
     * 호스트 둘 · NAT · 서버 상자를 잇는 선 위로 변환되는 패킷을 보내고, 상자 아래에 변환표 상태를 적는다.
     *
     * @param svg 그릴 SVG 루트
     * @param step 지금 단계
     * @param prev 이전 단계 (첫 단계는 null)
     * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
     * @param k 그리기 도구 (box · text · link ...)
     */
    function scene(svg, step, prev, t, k) {
        var i, n, e;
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
            var signal = k.text(svg, {
                x: 0, y: -70, text: step.flow, size: 10, wrap: 240, plate: true, tone: 'accent'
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