/**
 * VPN 터널 — 2.5D 시각화
 *
 * 노트북, 인터넷, VPN 게이트웨이, 사내 서버를 가로로 놓는다. 내부 패킷이 암호화 · 캡슐화되어
 * 인터넷을 지나고 게이트웨이에서 풀리는 과정을 단계별 상태 값으로 보여준다.
 */
(function () {
    'use strict';
    var mount=document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;
    var TITLE = "VPN 터널";
    var GOALS = [
        '원래 패킷을 암호화하고 바깥 IP 헤더로 감싸는 과정',
        '인터넷 구간에서 보이는 것과 게이트웨이의 복호화',
        '응답이 터널로 돌아오는 길과 보호 범위의 끝'
    ];
    var NODES = [
    {
        "name": "노트북",
        "x": -250,
        "y": 0
    },
    {
        "name": "인터넷",
        "x": -80,
        "y": 0
    },
    {
        "name": "VPN GW",
        "x": 90,
        "y": 0
    },
    {
        "name": "사내 서버",
        "x": 260,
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
        3
    ]
];
    var STEPS = [
    {
        "key": "step-0",
        "name": "내부 패킷",
        "kind": "원리",
        "goal": 0,
        "title": "내부 패킷",
        "body": "가상 주소에서 사설 서버로 가는 원래 IP 패킷을 만듭니다.",
        "from": 0,
        "to": -1,
        "values": [
            "10.8.0.2 → 10.0.0.10",
            "공용망",
            "203.0.113.10",
            "10.0.0.10"
        ],
        "hud": [
            [
                "단계",
                "1 / 7",
                ""
            ],
            [
                "현재",
                "노트북",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": false,
        "flow": "내부 IP + 데이터"
    },
    {
        "key": "step-1",
        "name": "암호화",
        "kind": "원리",
        "goal": 0,
        "title": "암호화",
        "body": "VPN 소프트웨어가 내부 헤더와 데이터를 암호화합니다.",
        "from": 0,
        "to": -1,
        "values": [
            "암호문",
            "내부 주소 숨김",
            "터널 종단",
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
                "노트북",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": false,
        "flow": "내부 패킷 전체 암호화"
    },
    {
        "key": "step-2",
        "name": "캡슐화",
        "kind": "원리",
        "goal": 0,
        "title": "캡슐화",
        "body": "외부 IP와 VPN 헤더를 붙여 인터넷에서 라우팅할 수 있게 합니다.",
        "from": 0,
        "to": -1,
        "values": [
            "외부 IP + 암호문",
            "공인 IP 경로",
            "터널 종단",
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
                "노트북",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": false,
        "flow": "외부 IP + VPN + 암호문"
    },
    {
        "key": "step-3",
        "name": "인터넷 전달",
        "kind": "원리",
        "goal": 1,
        "title": "인터넷 전달",
        "body": "중간 장비는 외부 헤더와 암호문만 봅니다. 터널 종단의 주소는 보입니다.",
        "from": 0,
        "to": 1,
        "values": [
            "전송",
            "외부 헤더만 읽음",
            "터널 종단",
            "대기"
        ],
        "hud": [
            [
                "단계",
                "4 / 7",
                ""
            ],
            [
                "현재",
                "인터넷",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": false,
        "flow": "공인 주소로 라우팅"
    },
    {
        "key": "step-4",
        "name": "복호화",
        "kind": "원리",
        "goal": 1,
        "title": "복호화",
        "body": "게이트웨이가 외부 헤더를 제거하고 내부 패킷을 복호화합니다.",
        "from": 1,
        "to": 2,
        "values": [
            "대기",
            "암호화 구간",
            "10.8.0.2 → 10.0.0.10",
            "전달 예정"
        ],
        "hud": [
            [
                "단계",
                "5 / 7",
                ""
            ],
            [
                "현재",
                "VPN GW",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": false,
        "flow": "캡슐 해제 → 복호화"
    },
    {
        "key": "step-5",
        "name": "응답",
        "kind": "원리",
        "goal": 2,
        "title": "응답",
        "body": "서버 응답은 게이트웨이에서 다시 암호화되어 역방향 터널로 돌아갑니다.",
        "from": 3,
        "to": 2,
        "values": [
            "복호화하여 수신",
            "역방향 터널",
            "응답 암호화",
            "응답"
        ],
        "hud": [
            [
                "단계",
                "6 / 7",
                ""
            ],
            [
                "현재",
                "VPN GW",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": false,
        "flow": "응답 암호화 → 역방향"
    },
    {
        "key": "summary",
        "name": "정리",
        "kind": "원리",
        "goal": 2,
        "title": "정리",
        "body": "보호 범위는 노트북부터 게이트웨이까지입니다. 게이트웨이 뒤 사내 구간은 별도의 보호가 필요합니다.",
        "from": 2,
        "to": -1,
        "values": [
            "원격 접속",
            "암호화 터널",
            "종단",
            "별도 보호"
        ],
        "hud": [
            [
                "단계",
                "7 / 7",
                ""
            ],
            [
                "현재",
                "VPN GW",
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
     * 노트북 · 인터넷 · VPN GW · 사내 서버 를 박스로 늘어놓고 인접한 것끼리 선으로 잇는다.
     * 단계의 from → to 구간에 전달 선과 흐름 라벨을 그리고, 박스 아래에 각자의 상태 값을 적는다.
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
         * 노드 박스의 반폭. 이름이 길면 넓어진다. 윗면이 마름모라 글자 양끝이 모서리에 닿지 않도록
         * 글자 폭의 0.68 배(마름모 가운데 줄에서 글자 높이만큼 벗어난 자리의 폭)를 반폭으로 잡는다.
         *
         * @param node NODES 의 한 항목
         * @returns 박스 반폭
         */
        function halfW(node) { return Math.max(48, k.textW(node.name, 12) * 0.68 + 4); }

        /**
         * 박스 사이 간격이 같도록 가로 자리를 다시 잡는다. 이름이 긴 박스가 옆 박스에 붙지 않게 한다.
         */
        function layout() {
            var total = 52 * (NODES.length - 1), x, j;
            for (j = 0; j < NODES.length; j++) total += 2 * halfW(NODES[j]);
            x = -total / 2;
            for (j = 0; j < NODES.length; j++) {
                x += halfW(NODES[j]);
                NODES[j].x = x;
                x += halfW(NODES[j]) + 52;
            }
        }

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

        layout();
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