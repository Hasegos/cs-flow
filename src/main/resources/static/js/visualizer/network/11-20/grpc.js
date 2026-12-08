/**
 * gRPC — 2.5D 시각화
 *
 * 클라이언트와 서버 사이의 요청 · 응답 차선에서 네 가지 호출 방식의 메시지 수를 보이고,
 * .proto 스키마로 줄어드는 직렬화 크기와 한 연결에 섞여 오가는 HTTP/2 스트림 프레임을 보인다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var HW = 60, HH = 26, BODY = 32;
    var CY = -40, REQ_Y = -64, RES_Y = -12, LANE_X0 = -165, LANE_X1 = 165;
    var NODE_X = 270;
    var PB_CY = 180;
    var BYTE_W = 10, BYTE_GAP = 12, BYTES_X = -138;
    var JSON_Y = 285, PB_Y = 345;
    var JSON_LEN = 23, PB_LEN = 8;
    var FRAME_Y = 44, FRAME_W = 40, FRAME_GAP = 44;
    var CAP_Y = 92, SUB_Y = 128;

    var NODES = {
        CLI: { name: '클라이언트', tone: 'accent', cx: -NODE_X, cy: CY, hw: HW, hh: HH, body: BODY },
        SRV: { name: '서버', tone: 'ok', cx: NODE_X, cy: CY, hw: HW, hh: HH, body: BODY },
        PB: { name: '.proto', tone: 'calm', cx: 0, cy: PB_CY, hw: 54, hh: 22, body: 28 }
    };

    var FRAMES = [
        ['H', 1],
        ['H', 3],
        ['H', 5],
        ['D', 3],
        ['D', 1],
        ['D', 5],
        ['D', 1],
        ['D', 3],
        ['D', 5]
    ];

    var STREAM_TONE = { '1': 'accent', '3': 'ok', '5': 'warn' };

    var GOALS = [
        '원격 함수를 로컬 함수처럼 부르는 RPC 라는 것',
        '요청과 응답 메시지 수에 따라 갈리는 네 가지 호출 방식',
        'Protocol Buffers 가 JSON 보다 작은 이유',
        'HTTP/2 한 연결에서 여러 호출이 동시에 진행되는 방식'
    ];

    var STEPS = [
        {
            key: 'rpc', name: 'RPC', kind: '원리', goal: 0,
            title: '원격 함수를 로컬 함수처럼 부릅니다',
            body: 'gRPC 는 원격 서버의 함수를 로컬 함수처럼 부르는 RPC 프레임워크입니다. 요청과 응답 메시지가 몇 개 '
                + '오가느냐에 따라 호출 방식이 네 가지로 갈립니다.',
            now: ['CLI'], done: [], msgs: [],
            cap: 'rpc GetUser(UserId) returns (User)',
            frame: '', frames: 0, bytes: false,
            hud: [
                ['호출 방식', '시작 전', ''],
                ['요청 메시지', '0 개', ''],
                ['응답 메시지', '0 개', '']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: '호출 방식은 .proto 파일의 rpc 정의에서 stream 키워드로 정합니다.'
            },
            wide: true
        },
        {
            key: 'unary', name: '단항', kind: '원리', goal: 1,
            title: '단항 — 요청 1 개, 응답 1 개',
            body: '요청 메시지 1 개를 보내면 응답 메시지 1 개가 돌아옵니다. 일반적인 함수 호출과 같고 가장 흔한 방식입니다. '
                + '예: 사용자 조회.',
            now: ['SRV'], done: ['CLI'],
            msgs: [
                { lane: 'req', label: '요청', slot: 0.5, a: 0.05, b: 0.45 },
                { lane: 'res', label: '응답', slot: 0.5, a: 0.5, b: 0.9 }
            ],
            cap: '단항 (Unary)', frame: '사용자 조회 — 요청 1 · 응답 1', frames: 0, bytes: false,
            hud: [
                ['호출 방식', '단항', ''],
                ['요청 메시지', '1 개', ''],
                ['응답 메시지', '1 개', '']
            ],
            deltas: [
                ['+', '요청 1 → 응답 1']
            ]
        },
        {
            key: 'server-stream', name: '서버 스트리밍', kind: '원리', goal: 1,
            title: '서버 스트리밍 — 응답이 이어집니다',
            body: '요청 1 개에 서버가 응답 메시지를 여러 개 이어서 보냅니다. 서버가 보내는 흐름이 끝날 때까지 연결이 유지됩니다. '
                + '예: 시세 구독.',
            now: ['CLI'], done: ['SRV'],
            msgs: [
                { lane: 'req', label: '요청', slot: 0.5, a: 0.05, b: 0.35 },
                { lane: 'res', label: '응답 1', slot: 0.18, a: 0.35, b: 0.7 },
                { lane: 'res', label: '응답 2', slot: 0.5, a: 0.5, b: 0.85 },
                { lane: 'res', label: '응답 3', slot: 0.82, a: 0.65, b: 1 }
            ],
            cap: '서버 스트리밍', frame: '시세 구독 — 요청 1 · 응답 3', frames: 0, bytes: false,
            hud: [
                ['호출 방식', '서버 스트리밍', ''],
                ['요청 메시지', '1 개', ''],
                ['응답 메시지', '3 개', 'good']
            ],
            deltas: [
                ['~', '응답 메시지: 1 → 3']
            ]
        },
        {
            key: 'client-stream', name: '클라이언트 스트리밍', kind: '원리', goal: 1,
            title: '클라이언트 스트리밍 — 요청이 이어집니다',
            body: '클라이언트가 요청 메시지를 여러 개 이어서 보내고, 서버는 다 받은 뒤 응답 1 개를 돌려줍니다. 예: 파일 업로드.',
            now: ['SRV'], done: ['CLI'],
            msgs: [
                { lane: 'req', label: '요청 1', slot: 0.18, a: 0, b: 0.35 },
                { lane: 'req', label: '요청 2', slot: 0.5, a: 0.15, b: 0.5 },
                { lane: 'req', label: '요청 3', slot: 0.82, a: 0.3, b: 0.65 },
                { lane: 'res', label: '응답', slot: 0.5, a: 0.7, b: 1 }
            ],
            cap: '클라이언트 스트리밍', frame: '파일 업로드 — 요청 3 · 응답 1', frames: 0, bytes: false,
            hud: [
                ['호출 방식', '클라이언트 스트리밍', ''],
                ['요청 메시지', '3 개', 'good'],
                ['응답 메시지', '1 개', '']
            ],
            deltas: [
                ['~', '요청 메시지: 1 → 3']
            ]
        },
        {
            key: 'bidi', name: '양방향 스트리밍', kind: '원리', goal: 1,
            title: '양방향 스트리밍 — 서로 독립입니다',
            body: '양쪽이 각자 메시지 흐름을 독립적으로 주고받습니다. 한쪽이 보내기를 끝낼 때까지 기다릴 필요가 없습니다. '
                + '예: 채팅.',
            now: ['CLI', 'SRV'], done: [],
            msgs: [
                { lane: 'req', label: '요청 1', slot: 0.18, a: 0, b: 0.4 },
                { lane: 'req', label: '요청 2', slot: 0.5, a: 0.25, b: 0.65 },
                { lane: 'req', label: '요청 3', slot: 0.82, a: 0.5, b: 0.9 },
                { lane: 'res', label: '응답 1', slot: 0.18, a: 0.1, b: 0.5 },
                { lane: 'res', label: '응답 2', slot: 0.5, a: 0.35, b: 0.75 },
                { lane: 'res', label: '응답 3', slot: 0.82, a: 0.6, b: 1 }
            ],
            cap: '양방향 스트리밍', frame: '채팅 — 서로 기다리지 않음', frames: 0, bytes: false,
            hud: [
                ['호출 방식', '양방향 스트리밍', ''],
                ['요청 메시지', '3 개', 'good'],
                ['응답 메시지', '3 개', 'good']
            ],
            deltas: [
                ['~', '양쪽이 동시에 보낸다']
            ]
        },
        {
            key: 'proto', name: '직렬화', kind: '트레이드오프', goal: 2,
            title: '필드 이름 대신 번호로 직렬화합니다',
            body: '같은 사용자 정보(<code>id 150, name kim</code>)를 JSON 은 필드 이름과 구분 기호가 들어가 23 바이트, '
                + 'Protocol Buffers 는 필드 번호와 가변 길이 정수로 8 바이트입니다. 약 65% 작은 대신 양쪽이 같은 .proto 스키마를 '
                + '가지고 있어야 해석할 수 있습니다.',
            now: ['PB'], done: ['CLI', 'SRV'], msgs: [], cap: 'JSON 23 바이트 · Protobuf 8 바이트',
            frame: '바이트: 08 96 01 12 03 6b 69 6d', frames: 0, bytes: true,
            hud: [
                ['JSON', '23 바이트', ''],
                ['Protobuf', '8 바이트', 'good'],
                ['줄어든 크기', '약 65%', 'good']
            ],
            deltas: [
                ['~', '크기: 23 → 8 바이트'],
                ['-', '양쪽이 같은 .proto 를 가져야 해석']
            ]
        },
        {
            key: 'mux', name: 'HTTP/2 다중화', kind: '원리', goal: 3,
            title: '한 연결에 스트림 세 개가 섞여 흐릅니다',
            body: 'gRPC 는 HTTP/2 위에서 동작합니다. 연결 하나 안에 스트림 여러 개를 두고 각 스트림이 RPC 하나를 맡습니다. '
                + '프레임마다 스트림 번호가 붙어 받는 쪽이 호출별로 다시 모읍니다. 앞선 응답을 기다릴 필요가 없습니다.',
            now: ['SRV'], done: ['CLI', 'PB'], msgs: [], cap: '연결 1 개 · 스트림 3 개 · 프레임 9 개',
            frame: '프레임마다 스트림 번호가 붙는다', frames: 9, bytes: false,
            hud: [
                ['연결', '1 개', 'good'],
                ['스트림', '3 개', 'good'],
                ['프레임', '9 개', '']
            ],
            deltas: [
                ['+', '호출 3 개를 연결 1 개로 동시에'],
                ['-', 'HTTP/1.1 은 보통 연결이 더 필요']
            ]
        },
        {
            key: 'summary', name: '정리', kind: '원리', goal: 3,
            title: '요청과 응답이 1:1 일 필요가 없습니다',
            body: '정리 — HTTP/2 스트림 위에서 동작하므로 gRPC 는 요청과 응답이 1:1 일 필요가 없고, 연결 하나로 여러 호출을 '
                + '동시에 처리하며, 작은 이진 메시지로 직렬화합니다. 호출 방식은 .proto 의 rpc 정의에서 정합니다.',
            now: [], done: ['CLI', 'SRV', 'PB'], msgs: [], cap: '호출 4 가지 · Protobuf · HTTP/2',
            frame: '', frames: 9, bytes: true,
            hud: [
                ['호출 방식', '4 가지', ''],
                ['직렬화', 'Protobuf', 'good'],
                ['연결', 'HTTP/2 1 개', 'good']
            ],
            deltas: [
                ['+', '스트리밍 · 작은 메시지 · 다중화']
            ]
        }
    ];

    /**
     * 글자 폭에 맞춘 둥근 꼬리표를 그린다.
     *
     * @param k 그리기 도구
     * @param svg 그릴 SVG 루트
     * @param x 가운데 x
     * @param y 가운데 y
     * @param str 글자
     * @param tone 톤
     */
    function chip(k, svg, x, y, str, tone) {
        var w = k.textW(str, 9) + 12, h = k.textW('가', 9) * 1.5;
        k.cell(svg, {
            x: x - w / 2, y: y - h / 2, w: w, h: h, r: h / 2.5, tone: tone, state: 'now'
        });
        k.text(svg, { x: x, y: y, text: str, size: 9, bold: true });
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: 'gRPC',
        pad: 16,
        aspect: 1.3,
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'accent', text: '요청 (클라이언트 → 서버)' },
            { tone: 'ok', text: '응답 (서버 → 클라이언트)' },
            { tone: 'warn', text: '스트림 5 번' }
        ],

        /**
         * 클라이언트 · 서버 · .proto 상자와 요청 · 응답 차선의 메시지를 그린다.
         * 직렬화 단계는 JSON 과 Protobuf 바이트 칸을, 다중화 단계는 스트림 번호가 붙은 프레임 줄을 보인다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            k.link(svg, {
                x1: LANE_X0, y1: REQ_Y, x2: LANE_X1, y2: REQ_Y, tone: 'accent', w: 1.6, op: 0.35,
                head: 8
            });
            k.link(svg, {
                x1: LANE_X1, y1: RES_Y, x2: LANE_X0, y2: RES_Y, tone: 'ok', w: 1.6, op: 0.35,
                head: 8
            });

            Object.keys(NODES).forEach(function (key) {
                var n = NODES[key];
                var state = step.now.indexOf(key) >= 0 ? 'now'
                    : (step.done.indexOf(key) >= 0 ? 'done' : 'idle');
                var rise = state === 'now' ? 8 * k.back(k.seg(t, 0.1, 0.8)) : 0;
                var hw = Math.max(n.hw, k.textW(n.name, 11) * 0.75 + 10);
                k.box(svg, {
                    cx: n.cx, cy: n.cy, hw: hw, hh: n.hh, body: n.body, tone: n.tone, state: state,
                    rise: rise
                });
                k.text(svg, {
                    x: n.cx, y: n.cy - rise + k.u(11), text: n.name, size: key === 'PB' ? 10 : 11,
                    bold: true, dim: state === 'idle'
                });
            });

            step.msgs.forEach(function (m) {
                var span = LANE_X1 - LANE_X0;
                var req = m.lane === 'req';
                var end = LANE_X0 + span * m.slot;
                var from = req ? LANE_X0 : LANE_X1;
                var x = from + (end - from) * k.ez(k.seg(t, m.a, m.b));
                chip(k, svg, x, req ? REQ_Y : RES_Y, m.label, req ? 'accent' : 'ok');
            });

            if (step.frames) {
                var shown = Math.ceil(FRAMES.length * k.ez(k.seg(t, 0, 0.8)));
                var fh = k.textW('가', 9) * 1.5;
                for (var i = 0; i < FRAMES.length; i++) {
                    var f = FRAMES[i], fx = -(FRAMES.length - 1) / 2 * FRAME_GAP + i * FRAME_GAP;
                    k.cell(svg, {
                        x: fx - FRAME_W / 2, y: FRAME_Y - fh / 2, w: FRAME_W, h: fh, r: 4,
                        tone: STREAM_TONE[f[1]],
                        state: i < shown ? 'now' : 'idle'
                    });
                    if (i < shown) k.text(svg, {
                        x: fx, y: FRAME_Y, text: f[0] + f[1], size: 9, bold: true
                    });
                }
            }

            k.mark(k.text(svg, {
                x: 0, y: CAP_Y, text: step.cap, size: 10, bold: true, wrap: 540
            }), 'label');
            if (step.frame) k.text(svg, {
                x: 0, y: SUB_Y, text: step.frame, size: 9, dim: true, wrap: 540
            });

            if (step.bytes) {
                k.text(svg, {
                    x: BYTES_X, y: JSON_Y - 26, anchor: 'start', text: 'JSON 23 바이트', size: 9,
                    bold: true, dim: true
                });
                k.mark(k.text(svg, {
                    x: BYTES_X, y: PB_Y - 26, anchor: 'start', text: 'Protobuf 8 바이트', size: 9,
                    bold: true, tone: 'ok'
                }), 'label');
                for (var b = 0; b < JSON_LEN; b++) {
                    k.cell(svg, {
                        x: BYTES_X + b * BYTE_GAP, y: JSON_Y - 8, w: BYTE_W, h: 16, r: 2,
                        tone: 'calm', state: 'done'
                    });
                }
                for (var p = 0; p < PB_LEN; p++) {
                    k.cell(svg, {
                        x: BYTES_X + p * BYTE_GAP, y: PB_Y - 8, w: BYTE_W, h: 16, r: 2, tone: 'ok',
                        state: 'now'
                    });
                }
            }
        }
    });
})();