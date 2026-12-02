/**
 * 서브넷과 CIDR — 2.5D 시각화
 *
 * IP · 마스크 · 네트워크 주소 상자와 서브넷 둘을 선으로 잇고, 마스크로 네트워크 주소를
 * 구하고 대역을 나누거나 합치는 과정을 보인다.
 */
(function () {
    'use strict';
    var mount=document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;
    var TITLE = "서브넷과 CIDR";
    var GOALS = [
    "IP 와 마스크의 AND 로 네트워크 주소를 구하는 것",
    "호스트 범위를 구하고 네트워크를 서브넷으로 나누는 것",
    "연속한 서브넷을 하나로 요약하는 조건"
];
    var NODES = [
    {
        "name": "IP",
        "x": -230,
        "y": -80
    },
    {
        "name": "MASK",
        "x": 0,
        "y": -80
    },
    {
        "name": "NETWORK",
        "x": 230,
        "y": -80
    },
    {
        "name": "SUBNET A",
        "x": -140,
        "y": 150
    },
    {
        "name": "SUBNET B",
        "x": 140,
        "y": 150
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
        3
    ],
    [
        3,
        4
    ]
];
    var STEPS = [
    {
        "key": "step-0",
        "name": "IPv4",
        "kind": "원리",
        "goal": 0,
        "title": "IPv4",
        "body": "192.168.1.130/26을 예로 네트워크와 호스트 부분을 구분합니다.",
        "from": 0,
        "to": -1,
        "values": [
            "192.168.1.130",
            "/26",
            "계산 전",
            "대기",
            "대기"
        ],
        "hud": [
            [
                "단계",
                "1 / 7",
                ""
            ],
            [
                "현재",
                "IP",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": false,
        "flow": "IPv4 32비트"
    },
    {
        "key": "step-1",
        "name": "마스크",
        "kind": "원리",
        "goal": 0,
        "title": "마스크",
        "body": "/26은 앞 26비트가 1입니다. 마지막 옥텟 마스크는 11000000입니다.",
        "from": 1,
        "to": -1,
        "values": [
            "10000010 (130)",
            "11000000 (192)",
            "계산 전",
            "대기",
            "대기"
        ],
        "hud": [
            [
                "단계",
                "2 / 7",
                ""
            ],
            [
                "현재",
                "MASK",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": false,
        "flow": "/26 · 호스트6비트"
    },
    {
        "key": "step-2",
        "name": "AND",
        "kind": "원리",
        "goal": 0,
        "title": "AND",
        "body": "10000010 AND 11000000 = 10000000, 네트워크 주소는 192.168.1.128입니다.",
        "from": 0,
        "to": 2,
        "values": [
            "130",
            "192",
            "192.168.1.128",
            "대기",
            "대기"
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
        "flow": "10000010 AND 11000000"
    },
    {
        "key": "step-3",
        "name": "범위",
        "kind": "원리",
        "goal": 1,
        "title": "범위",
        "body": "호스트6비트를 모두1로 하면 .191입니다. 호스트 범위는 .129~.190, 62개입니다.",
        "from": 2,
        "to": -1,
        "values": [
            ".130 호스트",
            "255.255.255.192",
            ".128 / .191",
            "첫 호스트 .129",
            "끝 호스트 .190"
        ],
        "hud": [
            [
                "단계",
                "4 / 7",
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
        "flow": "호스트 .129~.190"
    },
    {
        "key": "step-4",
        "name": "분할",
        "kind": "원리",
        "goal": 1,
        "title": "분할",
        "body": "192.168.1.0/24를 /26으로 나누면 .0,.64,.128,.192 네 개입니다. 각 64주소, 호스트62개입니다.",
        "from": 2,
        "to": 3,
        "values": [
            "/24",
            "2비트 차용",
            "4 × /26",
            ".0 / .64",
            ".128 / .192"
        ],
        "hud": [
            [
                "단계",
                "5 / 7",
                ""
            ],
            [
                "현재",
                "SUBNET A",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": false,
        "flow": "/24 → /26 네 개"
    },
    {
        "key": "step-5",
        "name": "요약",
        "kind": "원리",
        "goal": 2,
        "title": "요약",
        "body": "192.168.0.0/24와 192.168.1.0/24는 정렬된 연속 범위여서 192.168.0.0/23으로 요약합니다.",
        "from": 3,
        "to": 4,
        "values": [
            "192.168.0.0",
            "/23",
            "512주소",
            ".0.0/24",
            ".1.0/24"
        ],
        "hud": [
            [
                "단계",
                "6 / 7",
                ""
            ],
            [
                "현재",
                "SUBNET B",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": false,
        "flow": "정렬된 두 /24 → /23"
    },
    {
        "key": "summary",
        "name": "정리",
        "kind": "원리",
        "goal": 2,
        "title": "정리",
        "body": "요약에는 연속성과 접두사 경계 정렬이 필요합니다. 일반 서브넷 호스트2^h−2 식은 /31,/32에 그대로 적용하지 않습니다.",
        "from": 1,
        "to": -1,
        "values": [
            "32비트",
            "네트워크 경계",
            "AND 연산",
            "연속",
            "정렬"
        ],
        "hud": [
            [
                "단계",
                "7 / 7",
                ""
            ],
            [
                "현재",
                "MASK",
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
     * 두 상자 사이의 선을 상자 가장자리에서 시작하고 끝나게 줄인다.
     *
     * @param a 시작 상자 {x, y}
     * @param b 끝 상자 {x, y}
     * @param extra k.link 에 합칠 옵션
     * @returns k.link 옵션
     */
    function edge(a, b, extra) {
        var dx = b.x - a.x, dy = b.y - a.y, len = Math.sqrt(dx * dx + dy * dy), cut = 58 / len;
        var o = { x1: a.x + dx * cut, y1: a.y + dy * cut, x2: b.x - dx * cut, y2: b.y - dy * cut };
        for (var key in extra) o[key] = extra[key];
        return o;
    }

    /**
     * IP · 마스크 · 네트워크 · 서브넷 상자를 잇는 선 위로 계산 흐름을 보내고, 상자 아래에 각 값을 적는다.
     *
     * @param svg 그릴 SVG 루트
     * @param step 지금 단계
     * @param prev 이전 단계 (첫 단계는 null)
     * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
     * @param k 그리기 도구 (box · text · link ...)
     */
    function scene(svg, step, prev, t, k) {
        var i, n;
        for (i = 0; i < LINKS.length; i++) {
            k.link(svg, edge(NODES[LINKS[i][0]], NODES[LINKS[i][1]], { tone:'calm', op:0.22, arrow:'none' }));
        }
        if (step.to >= 0) {
            var route = step.from === 0 && step.to === 2 ? [0, 1, 2] : [step.from, step.to];
            for (i = 1; i < route.length; i++) {
                var last = i === route.length - 1;
                k.link(svg, edge(NODES[route[i - 1]], NODES[route[i]], last
                    ? { tone:'accent', t:k.ez(t), ring:'accent', ringR:7 } : { tone:'accent', arrow:'none' }));
            }
        }
        if (step.flow) {
            var signal = k.text(svg, { x: 0, y: -170, text: step.flow, size: 11, bold: true, wrap: 520, plate: true, tone: 'accent' });
            k.mark(signal, 'label');
        }
        for (i = 0; i < NODES.length; i++) {
            n = NODES[i];
            var active = i === (step.to >= 0 ? step.to : step.from);
            var changed = !prev || prev.values[i] !== step.values[i];
            var tone = active ? 'accent' : 'calm';
            var rise = active ? 7*k.ez(t) : 0;
            var hw = Math.max(52, k.textW(n.name, 11) * 0.75 + 12);
            k.box(svg, { cx:n.x, cy:n.y, hw:hw, hh:22, body:30, tone:tone, state:active?'now':(changed?'done':'idle'), rise:rise });
            k.text(svg, { x:n.x, y:n.y-rise, text:n.name, size:11, bold:true });
            var label = k.text(svg, { x: n.x, y: n.y + 88, text: step.values[i], size: 10, bold: active, wrap: 200, plate: true, tone: tone });
            if (active || changed) k.mark(label,'label');
        }
    }
    window.CsFlow.viz25.stage({ mount:mount, title:TITLE, goals:GOALS, steps:STEPS,
        aspect: 1.2,
        legend:[{tone:'accent',text:'현재 처리'},{tone:'calm',text:'참여자 · 저장 상태'}],
        scene:scene });
})();