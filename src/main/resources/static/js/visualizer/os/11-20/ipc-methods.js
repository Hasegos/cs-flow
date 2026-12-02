/**
 * 프로세스 간 통신 — 2.5D 시각화
 *
 * 생산자 · 커널 버퍼 · 소비자 · 공유 메모리를 놓고 파이프의 쓰기 · 읽기 · 역압과
 * 공유 메모리 매핑, 뮤텍스 동기화를 차례로 보여 준다. 블록마다 그 순간의 상태 값이 붙는다.
 */
(function () {
    'use strict';
    var mount=document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;
    var TITLE = "프로세스 간 통신";
    var GOALS = [
        '파이프가 커널 버퍼를 거쳐 바이트를 순서대로 넘기는 방식',
        '버퍼가 차면 생기는 대기와 공유 메모리의 직접 접근',
        '공유 메모리의 동기화 책임과 통신 방식 선택'
    ];
    var NODES = [
    {
        "name": "생산자",
        "x": -230,
        "y": -85
    },
    {
        "name": "커널 버퍼",
        "x": 0,
        "y": -85
    },
    {
        "name": "소비자",
        "x": 230,
        "y": -85
    },
    {
        "name": "공유 메모리",
        "x": 0,
        "y": 110
    }
];
    var LINKS = [
    [
        0,
        1
    ],
    [
        0,
        3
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
        "name": "파이프",
        "kind": "원리",
        "goal": 0,
        "title": "파이프",
        "body": "같은 호스트의 프로세스가 커널 파이프를 통해 바이트 스트림을 보냅니다.",
        "from": 0,
        "to": 1,
        "values": [
            "write 준비",
            "빈 버퍼",
            "read 대기",
            "미연결"
        ],
        "hud": [
            [
                "단계",
                "1 / 7",
                ""
            ],
            [
                "현재",
                "커널 버퍼",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": false,
        "flow": "단방향 바이트 스트림"
    },
    {
        "key": "step-1",
        "name": "쓰기",
        "kind": "원리",
        "goal": 0,
        "title": "쓰기",
        "body": "생산자가 write로 A,B를 커널 버퍼에 복사합니다.",
        "from": 0,
        "to": 1,
        "values": [
            "A,B",
            "A | B",
            "read 대기",
            "미연결"
        ],
        "hud": [
            [
                "단계",
                "2 / 7",
                ""
            ],
            [
                "현재",
                "커널 버퍼",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": false,
        "flow": "write(A,B)"
    },
    {
        "key": "step-2",
        "name": "읽기",
        "kind": "원리",
        "goal": 0,
        "title": "읽기",
        "body": "소비자가 read로 A를 자기 버퍼에 복사합니다. FIFO 순서를 유지합니다.",
        "from": 1,
        "to": 2,
        "values": [
            "전송함",
            "B",
            "A 수신",
            "미연결"
        ],
        "hud": [
            [
                "단계",
                "3 / 7",
                ""
            ],
            [
                "현재",
                "소비자",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": false,
        "flow": "read(A)"
    },
    {
        "key": "step-3",
        "name": "역압",
        "kind": "원리",
        "goal": 1,
        "title": "역압",
        "body": "버퍼가 차면 쓰기, 비면 읽기가 대기합니다. 커널이 흐름을 조절합니다.",
        "from": 1,
        "to": -1,
        "values": [
            "write 대기",
            "가득 참",
            "읽어서 비움",
            "미연결"
        ],
        "hud": [
            [
                "단계",
                "4 / 7",
                ""
            ],
            [
                "현재",
                "커널 버퍼",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": false,
        "flow": "버퍼 공간이 흐름을 조절"
    },
    {
        "key": "step-4",
        "name": "공유 영역",
        "kind": "원리",
        "goal": 1,
        "title": "공유 영역",
        "body": "두 프로세스가 같은 물리 메모리를 매핑하면 데이터 전달마다 커널 복사가 필요하지 않습니다.",
        "from": 0,
        "to": 3,
        "values": [
            "매핑",
            "경유하지 않음",
            "매핑",
            "counter=0"
        ],
        "hud": [
            [
                "단계",
                "5 / 7",
                ""
            ],
            [
                "현재",
                "공유 메모리",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": false,
        "flow": "동일 물리 페이지 매핑"
    },
    {
        "key": "step-5",
        "name": "동기화",
        "kind": "원리",
        "goal": 2,
        "title": "동기화",
        "body": "공유 counter를 동시에 갱신하면 분실될 수 있습니다. Mutex로 0→1→2를 직렬화합니다.",
        "from": 3,
        "to": 2,
        "values": [
            "LOCK → 1",
            "경유하지 않음",
            "LOCK → 2",
            "counter=2"
        ],
        "hud": [
            [
                "단계",
                "6 / 7",
                ""
            ],
            [
                "현재",
                "소비자",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": false,
        "flow": "Mutex 로 직렬화"
    },
    {
        "key": "summary",
        "name": "정리",
        "kind": "원리",
        "goal": 2,
        "title": "정리",
        "body": "파이프는 커널 복사·대기 비용, 공유 메모리는 직접 동기화 책임이 있습니다. 원격 통신에는 소켓을 씁니다.",
        "from": 3,
        "to": -1,
        "values": [
            "같은 호스트",
            "순서 보장",
            "read 로 수신",
            "락 필요"
        ],
        "hud": [
            [
                "단계",
                "7 / 7",
                ""
            ],
            [
                "현재",
                "공유 메모리",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": true,
        "flow": "원격 통신은 소켓"
    }
];

    /**
     * 블록 이름 길이에 맞춘 블록의 반폭.
     *
     * @param k 그리기 도구
     * @param n 블록 { name, x, y }
     * @returns 반폭
     */
    function halfW(k, n) { return Math.max(56, k.textW(n.name, 10) / 2 + 26); }

    /**
     * 두 블록을 잇는 선의 끝점. 글자를 지나지 않도록 마주 보는 쪽 뾰족한 끝에서 잇는다.
     *
     * @param k 그리기 도구
     * @param a 출발 블록
     * @param b 도착 블록
     * @returns 선 옵션 { x1, y1, x2, y2 }
     */
    function linkEnds(k, a, b) {
        var dir = b.x > a.x ? 1 : -1;
        return { x1: a.x + dir * halfW(k, a), y1: a.y, x2: b.x - dir * halfW(k, b), y2: b.y };
    }

    /**
     * 생산자, 커널 버퍼, 소비자, 공유 메모리 네 블록을 놓고 이번 통신의 데이터 흐름을 선으로 잇는다.
     * 선 위에 write · read · 매핑 같은 동작이 뜨고, 블록 밑에 버퍼 내용과 counter 값 같은 상태를 적는다.
     *
     * @param svg 그릴 SVG 루트
     * @param step 지금 단계
     * @param prev 이전 단계 (첫 단계는 null)
     * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
     * @param k 그리기 도구 (box · text · link ...)
     */
    function scene(svg, step, prev, t, k) {
        var i, n, a, b, ends;
        for (i = 0; i < LINKS.length; i++) {
            ends = linkEnds(k, NODES[LINKS[i][0]], NODES[LINKS[i][1]]);
            ends.tone = 'calm';
            ends.op = 0.22;
            ends.arrow = 'none';
            k.link(svg, ends);
        }
        if (step.to >= 0) {
            ends = linkEnds(k, NODES[step.from], NODES[step.to]);
            ends.tone = 'accent';
            ends.t = k.ez(t);
            ends.ring = 'accent';
            ends.ringR = 7;
            k.link(svg, ends);
        }
        if (step.flow) {
            a = NODES[step.from];
            b = step.to >= 0 ? NODES[step.to] : a;
            var below = b === NODES[3];
            var signal = k.text(svg, {
                x: below ? -185 : b.x, y: below ? b.y - 20 : b.y - 70,
                text: step.flow, size: 9, wrap: below ? 150 : 230, plate: true, tone: 'accent'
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
                cx: n.x, cy: n.y, hw: halfW(k, n), hh: 28, body: 26, tone: tone,
                state: active ? 'now' : (changed ? 'done' : 'idle'), rise: rise
            });
            k.text(svg, { x: n.x, y: n.y - rise, text: n.name, size: 10, bold: true });
            var label = k.text(svg, { x: n.x, y: n.y + 84, text: step.values[i], size: 10, wrap: 190, plate: true, tone: tone });
            if (active || changed) k.mark(label, 'label');
        }
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: TITLE,
        goals: GOALS,
        steps: STEPS,
        legend: [{ tone: 'accent', text: '현재 처리' }, { tone: 'calm', text: '참여자 · 저장 상태' }],
        scene: scene
    });
})();