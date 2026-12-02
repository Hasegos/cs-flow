/**
 * TCP 혼잡 제어 — 2.5D 시각화
 *
 * 송신자 · 라우터 · 수신자를 놓고 cwnd 가 Slow Start 로 늘고, 중복 ACK 와 타임아웃을 만나 줄어드는 과정을 따른다.
 * 아래 막대 열이 RTT 마다 커진 윈도 크기를 쌓아 올려 톱니 모양 변화를 보인다.
 */
(function () {
    'use strict';
    var mount=document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;
    var TITLE = "TCP 혼잡 제어";
    var GOALS = [
        'Slow Start 의 지수 증가와 혼잡 회피의 선형 증가',
        '중복 ACK 세 번을 받았을 때 윈도를 줄이고 회복하는 과정',
        '타임아웃의 대응과 혼잡 윈도 · 수신 윈도의 역할 차이'
    ];
    var NODES = [
    {
        "name": "송신자",
        "x": -200,
        "y": -120
    },
    {
        "name": "라우터",
        "x": 0,
        "y": -120
    },
    {
        "name": "수신자",
        "x": 200,
        "y": -120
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
        "name": "Slow Start",
        "kind": "원리",
        "goal": 0,
        "title": "Slow Start",
        "body": "cwnd=1 MSS에서 시작합니다. ACK가 돌아오며 RTT마다 대략 두 배 증가합니다.",
        "from": 0,
        "to": 1,
        "values": [
            "cwnd 1",
            "경로 탐색",
            "ACK"
        ],
        "hud": [
            [
                "단계",
                "1 / 7",
                ""
            ],
            [
                "현재",
                "라우터",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": false,
        "flow": "cwnd=1 MSS"
    },
    {
        "key": "step-1",
        "name": "지수 증가",
        "kind": "원리",
        "goal": 0,
        "title": "지수 증가",
        "body": "RTT별 cwnd는 1→2→4→8→16입니다. ssthresh=16에 도달합니다.",
        "from": 0,
        "to": 2,
        "values": [
            "cwnd 16",
            "ssthresh 16",
            "ACK"
        ],
        "hud": [
            [
                "단계",
                "2 / 7",
                ""
            ],
            [
                "현재",
                "수신자",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": false,
        "flow": "1→2→4→8→16"
    },
    {
        "key": "step-2",
        "name": "혼잡 회피",
        "kind": "원리",
        "goal": 0,
        "title": "혼잡 회피",
        "body": "이후 RTT당 약 1 MSS씩 증가해 17,18,19,20으로 커집니다.",
        "from": 0,
        "to": 1,
        "values": [
            "cwnd 20",
            "선형 증가",
            "ACK"
        ],
        "hud": [
            [
                "단계",
                "3 / 7",
                ""
            ],
            [
                "현재",
                "라우터",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": false,
        "flow": "RTT마다 약 +1 MSS"
    },
    {
        "key": "step-3",
        "name": "중복 ACK",
        "kind": "원리",
        "goal": 1,
        "title": "중복 ACK",
        "body": "세 번의 중복 ACK로 손실을 추정하고 빠르게 재전송합니다. Reno 계열의 단순화 예시입니다.",
        "from": 2,
        "to": 0,
        "values": [
            "재전송",
            "패킷 유실",
            "3 duplicate ACK"
        ],
        "hud": [
            [
                "단계",
                "4 / 7",
                ""
            ],
            [
                "현재",
                "송신자",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": false,
        "flow": "3 dup ACK → 재전송"
    },
    {
        "key": "step-4",
        "name": "빠른 회복",
        "kind": "원리",
        "goal": 1,
        "title": "빠른 회복",
        "body": "회복이 끝나면 ssthresh와 cwnd를 손실 시점 비행량의 절반 수준으로 줄이고 선형 증가합니다.",
        "from": 0,
        "to": 1,
        "values": [
            "cwnd 10",
            "ssthresh 10",
            "새 ACK"
        ],
        "hud": [
            [
                "단계",
                "5 / 7",
                ""
            ],
            [
                "현재",
                "라우터",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": false,
        "flow": "회복 뒤 cwnd≈절반"
    },
    {
        "key": "step-5",
        "name": "타임아웃",
        "kind": "원리",
        "goal": 2,
        "title": "타임아웃",
        "body": "cwnd14에서 RTO가 발생한 예시는 ssthresh7,cwnd1로 낮춰 Slow Start를 재시작합니다.",
        "from": 0,
        "to": 1,
        "values": [
            "cwnd 1",
            "ssthresh 7",
            "ACK 지연"
        ],
        "hud": [
            [
                "단계",
                "6 / 7",
                ""
            ],
            [
                "현재",
                "라우터",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": false,
        "flow": "RTO → cwnd=1"
    },
    {
        "key": "summary",
        "name": "정리",
        "kind": "원리",
        "goal": 2,
        "title": "정리",
        "body": "혼잡 윈도는 경로, 수신 윈도는 수신 버퍼를 보호합니다. 실제 전송 상한은 둘 중 작은 값입니다.",
        "from": 1,
        "to": -1,
        "values": [
            "min(cwnd,rwnd)",
            "혼잡 제어",
            "흐름 제어"
        ],
        "hud": [
            [
                "단계",
                "7 / 7",
                ""
            ],
            [
                "현재",
                "라우터",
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

    var WINDOWS = [1, 2, 4, 8, 16, 17, 18, 19, 20, 10, 11, 12, 13, 14, 1];
    var LIMITS = [0, 4, 8, 8, 9, 14, 14];
    var SSTHRESH = [0, 16, 16, 16, 10, 7, 0];
    var BASE = 140, BAR_H = 4.4, BAR_GAP = 32, BAR_W = 24;

    STEPS.forEach(function (s) {
        if (!s.wide) s.focus = '-1000 -1000 2000 2000';
    });

    /**
     * 송신자 · 라우터 · 수신자를 한 줄로 잇고, 지금 오가는 신호와 각자의 상태 값을 적는다. 아래에는 RTT 마다의 cwnd 를 막대로 세워 지금 단계까지 도달한 막대만
     * 채우고, ssthresh 는 점선으로 가로지른다.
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
         * 블록 이름 글자 폭에 맞춘 블록 반폭.
         *
         * @param node 블록
         * @returns 반폭
         */
        function halfW(node) { return Math.max(48, k.textW(node.name, 10) / 2 + 12); }

        /**
         * 같은 줄에 놓인 두 블록을 가장자리에서 가장자리까지 잇는 선 옵션.
         *
         * @param from 출발 블록
         * @param to 도착 블록
         * @param o 선 옵션 (link 에 그대로 넘긴다)
         * @returns 선 옵션에 끝점을 더한 객체
         */
        function wire(from, to, o) {
            var dir = Math.sign(to.x - from.x);
            o.x1 = from.x + dir * (halfW(from) + 6);
            o.x2 = to.x - dir * (halfW(to) + 6);
            o.y1 = from.y;
            o.y2 = to.y;
            return o;
        }

        for (i = 0; i < LINKS.length; i++) {
            a = NODES[LINKS[i][0]]; b = NODES[LINKS[i][1]];
            k.link(svg, wire(a, b, { tone: 'calm', op: 0.22, arrow: 'none' }));
        }
        if (step.to >= 0) {
            var dir = Math.sign(step.to - step.from);
            var hops = Math.abs(step.to - step.from);
            var moved = k.ez(t) * hops;
            var at = Math.min(Math.floor(moved), hops - 1);
            for (i = 0; i < hops; i++) {
                a = NODES[step.from + dir * i]; b = NODES[step.from + dir * (i + 1)];
                k.link(svg, wire(a, b, { tone: 'accent', t: i === at ? moved - at : null, ring: 'accent', ringR: 7 }));
            }
        }
        if (step.flow) {
            b = NODES[step.to >= 0 ? step.to : step.from];
            var signal = k.text(svg, {
                x: b.x, y: b.y - 76, text: step.flow, size: 10, wrap: 190, bold: true, tone: 'accent', plate: true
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
                cx: n.x, cy: n.y, hw: halfW(n), hh: 22, body: 30, tone: tone,
                state: active ? 'now' : (changed ? 'done' : 'idle'), rise: rise
            });
            k.text(svg, { x: n.x, y: n.y - rise, text: n.name, size: 10, bold: true });
            var label = k.text(svg, {
                x: n.x, y: n.y + 86, text: step.values[i], size: 10, wrap: 150, plate: true, tone: tone
            });
            if (active || changed) k.mark(label, 'label');
        }

        var stageIndex = STEPS.indexOf(step);
        var limit = LIMITS[stageIndex];
        var before = prev ? LIMITS[STEPS.indexOf(prev)] : -1;
        var left = -(WINDOWS.length - 1) * BAR_GAP / 2;
        k.text(svg, { x: 0, y: 12, text: 'RTT 마다 cwnd (MSS) · 점선은 ssthresh', size: 10, bold: true });
        k.line(svg, { x1: left - 16, y1: BASE + 2, x2: -left + 16, y2: BASE + 2, w: 1.5, op: 0.6 });
        if (SSTHRESH[stageIndex]) {
            var sy = BASE - SSTHRESH[stageIndex] * BAR_H;
            k.line(svg, { x1: left - 16, y1: sy, x2: -left + 16, y2: sy, tone: 'warn', w: 1.4, dash: '5 4' });
        }
        for (i = 0; i < WINDOWS.length; i++) {
            var shown = i <= limit;
            var growth = i > before ? k.ez(t) : 1;
            var h = shown ? WINDOWS[i] * BAR_H * growth : 4;
            var cx = left + i * BAR_GAP;
            var bad = stageIndex === 3 && i === 8;
            k.cell(svg, {
                x: cx - BAR_W / 2, y: BASE - h, w: BAR_W, h: h, r: 3, tone: bad ? 'bad' : (i === 14 ? 'warn' : 'ok'),
                state: i === limit ? 'now' : (shown ? 'done' : 'idle')
            });
            if (shown) {
                k.text(svg, { x: cx, y: BASE - h - 12, text: String(WINDOWS[i]), size: 9, bold: i === limit, plate: true });
            }
        }
        if (stageIndex === 3) {
            var lx = left + 8 * BAR_GAP, ly = BASE - WINDOWS[8] * BAR_H;
            k.fx(svg, { kind: 'burst', cx: lx, cy: ly, r: 16, tone: 'bad' });
            k.fxCross(svg, { cx: lx, cy: ly + 12, r: 5 });
        }
    }
    window.CsFlow.viz25.stage({
        mount: mount,
        title: TITLE,
        goals: GOALS,
        steps: STEPS,
        aspect: 1.3,
        minW: 500,
        legend: [{ tone: 'accent', text: '현재 처리' }, { tone: 'calm', text: '참여자 · 저장 상태' }],
        scene: scene
    });
})();