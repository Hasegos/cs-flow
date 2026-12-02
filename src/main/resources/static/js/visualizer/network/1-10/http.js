/**
 * HTTP/1.1 vs HTTP/2 — 2.5D 시각화
 *
 * 클라이언트와 서버 사이에 한 TCP 연결을 가로로 놓고 리소스 세 개의 차선을 깐다.
 * HTTP/1.1 은 한 차선씩 왕복하고, HTTP/2 는 세 차선이 동시에 오가 왕복 횟수가 줄어든다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var HW = 56, HH = 28, BODY = 40;
    var NODE_Y = -20, CLIENT_X = -250, SERVER_X = 250;
    var LANE_Y = [-64, 4, 72];
    var TOKEN_X = 150, TOKEN = { hw: 26, hh: 9, body: 11 };

    var RES = [
        { name: '/index.html', tone: 'accent', id: 1 },
        { name: '/style.css',  tone: 'ok',     id: 3 },
        { name: '/script.js',  tone: 'warn',   id: 5 }
    ];

    var GOALS = [
        'HTTP/1.1 이 요청과 응답을 한 줄로 처리해 생기는 대기',
        'HTTP/2 가 한 연결에서 스트림을 동시에 보내는 방식',
        '같은 리소스 세 개가 3 왕복에서 1 왕복으로 줄어드는 차이'
    ];

    var STEPS = [
        {
            key: 'init', name: '준비', kind: '원리', goal: 0,
            title: '페이지 하나에 리소스 세 개가 필요합니다',
            body: '브라우저가 HTML 을 받으면 CSS 와 JS 도 필요합니다. 클라이언트와 서버는 TCP 연결 하나로 이어져 있고, '
                + '이 연결에서 세 리소스를 어떻게 주고받느냐가 두 버전의 차이입니다.',
            proto: 'HTTP/1.1', now: ['CLIENT', 'SERVER'], legs: [], have: [0, 0, 0], rtt: 0,
            hud: [
                ['프로토콜', 'HTTP/1.1', ''],
                ['왕복 횟수', '0 회', ''],
                ['받은 리소스', '0 / 3', '']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: '질문은 하나입니다. 한 연결에서 요청 세 개를 줄 세울 것인가, 한꺼번에 보낼 것인가.'
            },
            wide: true
        },
        {
            key: 'h1_html', name: '1.1 · HTML', kind: '원리', goal: 0,
            title: 'HTTP/1.1 — 첫 요청과 응답',
            body: '<code>GET /index.html</code> 을 보내고 <code>200 OK</code> 를 받습니다. '
                + 'HTTP/1.1 은 한 연결에서 응답이 끝나야 다음 요청을 보낼 수 있습니다.',
            proto: 'HTTP/1.1', now: ['CLIENT'],
            legs: [[0, 'req', 0, 0.4], [0, 'res', 0.5, 0.9]],
            have: [1, 0, 0], rtt: 1,
            hud: [
                ['프로토콜', 'HTTP/1.1', ''],
                ['왕복 횟수', '1 회', ''],
                ['받은 리소스', '1 / 3', '']
            ],
            deltas: [
                ['+', 'index.html 도착'],
                ['-', '나머지 둘은 아직 요청도 못 함']
            ]
        },
        {
            key: 'h1_css', name: '1.1 · CSS', kind: '함정', goal: 0,
            title: 'HTTP/1.1 — 앞 응답이 끝난 뒤에야 다음 요청',
            body: 'HTML 을 읽고 나서야 <code>GET /style.css</code> 를 보냅니다. 앞 응답이 막히면 뒤 요청이 전부 기다리는 '
                + '것을 HOL(Head-of-Line) 블로킹이라고 합니다.',
            proto: 'HTTP/1.1', now: ['CLIENT'],
            legs: [[1, 'req', 0, 0.4], [1, 'res', 0.5, 0.9]],
            have: [1, 1, 0], rtt: 2,
            hud: [
                ['프로토콜', 'HTTP/1.1', ''],
                ['왕복 횟수', '2 회', 'warn'],
                ['받은 리소스', '2 / 3', '']
            ],
            deltas: [
                ['~', '왕복: 1 → 2 회'],
                ['-', '차례를 기다리는 요청이 생김']
            ],
            callout: {
                kind: 'warn',
                title: '함정',
                body: '연결을 여러 개 열어 우회하지만 연결마다 핸드셰이크 비용이 듭니다.'
            }
        },
        {
            key: 'h1_js', name: '1.1 · JS', kind: '함정', goal: 0,
            title: 'HTTP/1.1 — 세 번째도 차례대로',
            body: '<code>GET /script.js</code> 도 같은 순서로 처리합니다. 리소스 세 개를 받는 데 '
                + '요청 → 응답 왕복이 총 <code>3</code> 번 필요했습니다.',
            proto: 'HTTP/1.1', now: ['CLIENT'],
            legs: [[2, 'req', 0, 0.4], [2, 'res', 0.5, 0.9]],
            have: [1, 1, 1], rtt: 3,
            hud: [
                ['프로토콜', 'HTTP/1.1', ''],
                ['왕복 횟수', '3 회', 'bad'],
                ['받은 리소스', '3 / 3', 'good']
            ],
            deltas: [
                ['~', '왕복: 2 → 3 회']
            ]
        },
        {
            key: 'h2_req', name: '2 · 동시 요청', kind: '원리', goal: 1,
            title: 'HTTP/2 — 요청 세 개를 한꺼번에 보냅니다',
            body: '같은 TCP 연결에서 스트림 ID <code>1</code> · <code>3</code> · <code>5</code> 로 세 요청을 '
                + '동시에 보냅니다. 스트림 ID 로 요청을 구분하므로 앞 응답을 기다릴 필요가 없습니다.',
            proto: 'HTTP/2', now: ['SERVER'],
            legs: [[0, 'req', 0, 0.8], [1, 'req', 0, 0.8], [2, 'req', 0, 0.8]],
            have: [0, 0, 0], rtt: 0, streams: true,
            hud: [
                ['프로토콜', 'HTTP/2', 'good'],
                ['왕복 횟수', '0 회', ''],
                ['받은 리소스', '0 / 3', '']
            ],
            deltas: [
                ['+', '스트림 1 · 3 · 5 를 동시에 전송'],
                ['+', 'HOL 블로킹 없음']
            ]
        },
        {
            key: 'h2_res', name: '2 · 동시 응답', kind: '원리', goal: 1,
            title: 'HTTP/2 — 응답도 섞여서 돌아옵니다',
            body: '서버가 준비된 순서대로 응답합니다. 스트림이 독립이라 한 응답이 느려도 나머지는 영향받지 않습니다. '
                + '세 리소스가 <code>1</code> 번의 왕복으로 끝났습니다.',
            proto: 'HTTP/2', now: ['CLIENT'],
            legs: [[0, 'res', 0, 0.8], [1, 'res', 0, 0.8], [2, 'res', 0, 0.8]],
            have: [1, 1, 1], rtt: 1, streams: true,
            hud: [
                ['프로토콜', 'HTTP/2', 'good'],
                ['왕복 횟수', '1 회', 'good'],
                ['받은 리소스', '3 / 3', 'good']
            ],
            deltas: [
                ['~', '왕복: 3 → 1 회'],
                ['+', '한 연결로 세 리소스']
            ]
        },
        {
            key: 'compare', name: '비교', kind: '트레이드오프', goal: 2,
            title: '같은 일이 3 왕복에서 1 왕복으로',
            body: 'HTTP/1.1 은 리소스마다 왕복이 하나씩 쌓입니다. HTTP/2 는 한 번의 왕복에 모두 실립니다. '
                + '다만 두 버전 모두 TCP 위라서 패킷 하나가 손실되면 그 연결 전체가 잠깐 멈춥니다.',
            proto: 'HTTP/2', now: ['CLIENT', 'SERVER'], legs: [], have: [1, 1, 1], rtt: 1,
            streams: true, bars: true,
            hud: [
                ['HTTP/1.1', '3 왕복', 'bad'],
                ['HTTP/2', '1 왕복', 'good'],
                ['받은 리소스', '3 / 3', 'good']
            ],
            deltas: [
                ['+', '요청 수가 많을수록 차이가 커짐'],
                ['-', 'TCP 손실에는 여전히 약함']
            ],
            callout: {
                kind: 'tip',
                title: '알아두면 좋아요',
                body: 'HTTP/3 는 TCP 대신 QUIC(UDP)을 써서 이 마지막 약점까지 줄입니다.'
            }
        }
    ];

    /**
     * 이 단계에서 블록이 어떤 상태인지. 이번 단계에 밝히면 now, 직전 단계에 밝았으면 done.
     *
     * @param id 블록 이름 (CLIENT · SERVER)
     * @param step 지금 단계
     * @param prev 이전 단계 (없으면 null)
     * @returns now · done · idle
     */
    function stateOf(id, step, prev) {
        if (step.now.indexOf(id) >= 0) return 'now';
        return prev && prev.now.indexOf(id) >= 0 ? 'done' : 'idle';
    }

    /**
     * 블록이 떠오른 높이. 새로 밝아지면 튕기며 오르고, 어두워지면 내려온다.
     *
     * @param id 블록 이름
     * @param step 지금 단계
     * @param prev 이전 단계 (없으면 null)
     * @param t 0~1 진행도
     * @param k 그리기 도구
     * @returns 떠오른 높이
     */
    function riseOf(id, step, prev, t, k) {
        var on = step.now.indexOf(id) >= 0;
        var was = !!prev && prev.now.indexOf(id) >= 0;
        if (on) return was ? 8 : 8 * k.back(k.seg(t, 0.15, 0.85));
        return was ? 8 * (1 - k.ez(k.seg(t, 0, 0.5))) : 0;
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: 'HTTP/1.1 와 HTTP/2',
        pad: 16,
        aspect: 1.62,
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'accent', text: 'HTML' },
            { tone: 'ok', text: 'CSS' },
            { tone: 'warn', text: 'JS' }
        ],

        /**
         * 클라이언트와 서버 사이에 리소스 세 개의 차선을 깔고, 요청 · 응답 토큰이 차선을 오가게 한다.
         * HTTP/1.1 단계는 한 차선씩, HTTP/2 단계는 세 차선이 동시에 움직이며, 마지막에 왕복 막대로 견준다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            var hasPrev = prev ? prev.have : step.have;
            LANE_Y.forEach(function (ly) {
                k.line(svg, {
                    x1: CLIENT_X + HW + 8, y1: ly + 6, x2: SERVER_X - HW - 8, y2: ly + 6,
                    tone: 'calm', w: 1.4, dash: '5 5', op: 0.34
                });
            });

            [
                ['CLIENT', 'Browser', CLIENT_X, 'accent', 'chip'],
                ['SERVER', 'example.com', SERVER_X, 'calm', 'disk']
            ]
                .forEach(function (n) {
                    var state = stateOf(n[0], step, prev);
                    var rise = riseOf(n[0], step, prev, t, k);
                    k.box(svg, {
                        cx: n[2], cy: NODE_Y, hw: HW, hh: HH, body: BODY, tone: n[3], state: state,
                        rise: rise
                    });
                    var lit = state !== 'idle';
                    k.icon(svg, {
                        x: n[2], y: NODE_Y - rise - k.u(10), kind: n[4], size: 13,
                        op: lit ? 0.85 : 0.3
                    });
                    k.text(svg, {
                        x: n[2], y: NODE_Y - rise + k.u(10), text: n[0], size: 10, bold: true,
                        dim: !lit
                    });
                    k.text(svg, {
                        x: n[2], y: NODE_Y + HH + BODY + 24, text: n[1], size: 8.5, dim: !lit,
                        plate: true
                    });
                });

            RES.forEach(function (r, i) {
                var got = k.lerp(hasPrev[i], step.have[i], k.ez(k.seg(t, 0.55, 0.95)));
                var label = got > 0.5 ? '✓ ' + r.name : r.name;
                k.mark(k.text(svg, {
                    x: CLIENT_X + HW + 14, y: LANE_Y[i] - 26, anchor: 'start', text: label,
                    size: 8.5, bold: got > 0.5, tone: got > 0.5 ? r.tone : undefined,
                    dim: got <= 0.5
                }), 'label');
                if (step.streams) {
                    k.text(svg, {
                        x: SERVER_X - HW - 14, y: LANE_Y[i] - 26, anchor: 'end',
                        text: 'Stream ' + r.id, size: 9, tone: r.tone
                    });
                }
            });
            k.mark(k.text(svg, {
                x: 0, y: LANE_Y[0] - 52,
                text: step.proto + (step.streams ? ' · 멀티플렉싱' : ' · 순차 처리'),
                size: 10.5, bold: true, tone: step.streams ? 'ok' : 'warn'
            }), 'label');

            RES.forEach(function (r, i) {
                var legs = step.legs.filter(function (l) {
                    return l[0] === i;
                });
                var live = null;
                legs.forEach(function (l) {
                    if (t >= l[2]) live = l;
                });
                if (!live) return;
                var req = live[1] === 'req';
                var e = k.ez(k.seg(t, live[2], live[3]));
                var fromX = req ? -TOKEN_X : TOKEN_X, toX = req ? TOKEN_X : -TOKEN_X;
                var x = k.lerp(fromX, toX, e);
                k.link(svg, {
                    x1: fromX, y1: LANE_Y[i] + 6, y2: LANE_Y[i] + 6, tone: r.tone, w: 2.4, op: 0.5,
                    x2: req ? Math.max(fromX, x - TOKEN.hw - 2) : Math.min(fromX, x + TOKEN.hw + 2),
                    arrow: 'none'
                });
                k.box(svg, {
                    cx: x, cy: LANE_Y[i], hw: TOKEN.hw, hh: TOKEN.hh, body: TOKEN.body,
                    tone: r.tone, state: 'now'
                });
                k.text(svg, {
                    x: x, y: LANE_Y[i] + k.u(6), text: req ? 'GET' : '200', size: 8, bold: true
                });
            });

            if (step.bars) {
                var unit = 56, by = 128;
                [['HTTP/1.1', 3, 'bad'], ['HTTP/2', 1, 'ok']].forEach(function (b, i) {
                    var w = unit * b[1] * k.ez(k.seg(t, 0.2 + i * 0.2, 0.7 + i * 0.2));
                    k.text(svg, {
                        x: -190, y: by + i * 30, anchor: 'end', text: b[0], size: 8.5, bold: true,
                        tone: b[2]
                    });
                    k.cell(svg, {
                        x: -180, y: by + i * 30 - 8, w: unit * 3, h: 16, r: 4, tone: 'calm',
                        state: 'idle'
                    });
                    k.cell(svg, {
                        x: -180, y: by + i * 30 - 8, w: w, h: 16, r: 4, tone: b[2], state: 'now'
                    });
                    k.text(svg, {
                        x: -180 + unit * 3 + 12, y: by + i * 30, anchor: 'start',
                        text: b[1] + ' 왕복', size: 8.5, bold: true
                    });
                });
            }
        }
    });
})();