/**
 * HTTP/3 와 QUIC — 2.5D 시각화
 *
 * 연결 수립 시간을 상자 줄로 견주고, 패킷 하나가 유실됐을 때 TCP 와 QUIC 의 대기를 나란히 놓고,
 * 네트워크가 바뀔 때 연결 ID 가 연결을 지키는 모습을 차례로 보인다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var RTT = 50;
    var SEG_W = 120, SEG_H = 44;
    var ROW_X0 = -250, ROW_DX = 130, ROW_Y = [-130, -10, 110], RES_X = 100;
    var PK_W = 60, PK_H = 36;
    var PK_DX = 70, PK_DY = 48, PK_Y0 = -70, TCP_CX = -165, QUIC_CX = 165;
    var LOSS_AT = 3;

    var ROWS = [
        { name: 'TCP + TLS 1.3', segs: [['TCP', 'accent'], ['TLS', 'warn'], ['요청', 'calm']] },
        { name: 'QUIC (처음 연결)', segs: [['QUIC', 'ok'], ['요청', 'calm']] },
        { name: 'QUIC 0-RTT (재연결)', segs: [['요청', 'calm']] }
    ];

    var STREAMS = ['A', 'B', 'C'];

    var GOALS = [
        '연결 방식에 따라 첫 응답까지 걸리는 RTT 수가 달라지는 것',
        'TCP 위의 HTTP/2 에서 패킷 유실이 다른 스트림까지 막는 이유',
        'QUIC 이 스트림마다 독립적으로 순서를 관리하는 방식',
        '연결 ID 로 네트워크가 바뀌어도 연결이 유지되는 것'
    ];

    var STEPS = [
        {
            key: 'intro', name: '개요', kind: '원리', goal: 0,
            title: 'HTTP/3 는 TCP 대신 QUIC 위에서 동작합니다',
            body: 'HTTP/3 는 UDP 위에 만든 전송 프로토콜 QUIC 을 씁니다. RTT(왕복 시간)를 <code>50ms</code> 로 가정하고 '
                + '서버 처리 시간은 뺀 채, 연결 방식에 따라 첫 응답이 도착할 때까지 걸리는 시간을 견줍니다.',
            mode: 'hs', now: -1, upto: -1, cap: 'RTT 50ms 로 가정',
            frame: '연결을 맺는 방식에 따라 첫 응답 시각이 달라진다',
            hud: [
                ['첫 응답까지', '비교 전', ''],
                ['핸드셰이크', '—', ''],
                ['RTT', '50 ms', '']
            ],
            wide: true
        },
        {
            key: 'tcp-tls', name: 'TCP + TLS', kind: '원리', goal: 0,
            title: 'TCP 와 TLS 가 각각 1 RTT 를 씁니다',
            body: 'TCP 핸드셰이크에 1 RTT, TLS 1.3 핸드셰이크에 1 RTT 가 필요해 요청은 <code>100ms</code> 뒤에야 보낼 수 '
                + '있고, 첫 응답은 <code>150ms</code> 뒤에 도착합니다.',
            mode: 'hs', now: 0, upto: 0, cap: 'TCP + TLS 1.3 : 첫 응답 150ms',
            frame: '연결 2 RTT + 요청 · 응답 1 RTT',
            hud: [
                ['첫 응답까지', '150 ms', 'bad'],
                ['핸드셰이크', '2 RTT', 'bad'],
                ['방식', 'TCP + TLS 1.3', '']
            ],
            deltas: [
                ['+', 'TCP 1 RTT'],
                ['+', 'TLS 1 RTT']
            ],
            wide: true
        },
        {
            key: 'quic', name: 'QUIC', kind: '원리', goal: 0,
            title: 'QUIC 은 둘을 하나로 합칩니다',
            body: '전송 연결과 TLS 1.3 핸드셰이크를 하나로 합쳐 <code>1 RTT</code> 에 끝냅니다. 요청은 50ms 에 보내고 첫 응답은 '
                + '<code>100ms</code> 에 도착합니다.',
            mode: 'hs', now: 1, upto: 1, cap: 'QUIC : 첫 응답 100ms',
            frame: '연결 1 RTT + 요청 · 응답 1 RTT',
            hud: [
                ['첫 응답까지', '100 ms', 'good'],
                ['핸드셰이크', '1 RTT', 'good'],
                ['방식', 'QUIC', '']
            ],
            deltas: [
                ['~', '핸드셰이크: 2 RTT → 1 RTT']
            ],
            wide: true
        },
        {
            key: 'zero-rtt', name: '0-RTT', kind: '트레이드오프', goal: 0,
            title: '다시 접속하면 첫 패킷에 요청을 싣습니다',
            body: '전에 접속한 서버와는 저장해 둔 정보로 첫 패킷에 요청 데이터를 실어 보냅니다. 첫 응답은 <code>50ms</code> 에 '
                + '도착합니다. 0-RTT 데이터는 재전송 공격에 노출될 수 있어 안전한 요청에만 쓰는 것이 일반적입니다.',
            mode: 'hs', now: 2, upto: 2, cap: 'QUIC 0-RTT : 첫 응답 50ms', frame: '핸드셰이크 대기 없이 바로 요청',
            hud: [
                ['첫 응답까지', '50 ms', 'good'],
                ['핸드셰이크', '0 RTT', 'good'],
                ['방식', 'QUIC 0-RTT', '']
            ],
            deltas: [
                ['~', '첫 응답: 100ms → 50ms'],
                ['-', '재전송 공격 위험 — 안전한 요청에만']
            ],
            wide: true
        },
        {
            key: 'loss', name: '패킷 유실', kind: '함정', goal: 1,
            title: 'A2 가 사라지면 TCP 는 모두 멈춥니다',
            body: '스트림마다 패킷 3 개를 보내다 A2 가 유실됐습니다. TCP 는 바이트 순서를 연결 전체로 보장하므로 A2 를 받을 때까지 '
                + '이미 도착한 B2 · C2 도 애플리케이션에 주지 못하고 기다립니다. QUIC 은 스트림별로 순서를 지켜 B2 · C2 를 바로 전달합니다.',
            mode: 'loss', lvl: 1, now: -1, upto: -1, cap: 'A2 유실',
            frame: 'TCP : B2 · C2 가 A2 를 기다림 / QUIC : 바로 전달',
            hud: [
                ['TCP 대기', '2 개', 'bad'],
                ['QUIC 대기', '0 개', 'good'],
                ['유실', 'A2', 'warn']
            ],
            deltas: [
                ['-', 'TCP 는 다른 스트림 B · C 도 지연'],
                ['+', 'QUIC 은 A 스트림만 영향']
            ]
        },
        {
            key: 'hol', name: 'HOL 블로킹', kind: '함정', goal: 2,
            title: '대기가 쌓이는 폭이 다릅니다',
            body: 'A3 · B3 · C3 이 도착합니다. TCP 에서는 유실 뒤에 도착한 패킷 5 개가 모두 대기하고, QUIC 에서는 같은 스트림 A 의 '
                + 'A3 한 개만 대기합니다. 이것이 TCP 위의 HTTP/2 에서 생기는 HOL(Head-of-Line) 블로킹입니다.',
            mode: 'loss', lvl: 2, now: -1, upto: -1, cap: 'TCP 대기 5 개 · QUIC 대기 1 개',
            frame: 'A2 가 재전송되면 대기하던 패킷이 한꺼번에 전달된다',
            hud: [
                ['TCP 대기', '5 개', 'bad'],
                ['QUIC 대기', '1 개', 'good'],
                ['지연된 스트림', 'TCP 3 / QUIC 1', 'warn']
            ],
            deltas: [
                ['~', 'TCP 대기: 2 → 5 개'],
                ['~', 'QUIC 대기: 0 → 1 개']
            ]
        },
        {
            key: 'migrate', name: '연결 이동', kind: '원리', goal: 3,
            title: '네트워크가 바뀌어도 연결 ID 가 지킵니다',
            body: 'TCP 연결은 주소와 포트 4 개 값으로, QUIC 연결은 연결 ID(<code>0xA1B2</code>)로 식별됩니다. 스마트폰이 '
                + 'Wi-Fi 에서 모바일 네트워크로 옮겨 가면 TCP 는 새 주소의 패킷을 같은 연결로 못 찾아 끊기고, QUIC 은 같은 연결로 계속합니다.',
            mode: 'mig', now: -1, upto: -1, cap: 'Wi-Fi → 모바일 : 주소가 바뀜', frame: '',
            hud: [
                ['TCP', '연결 끊김', 'bad'],
                ['QUIC', '연결 유지', 'good'],
                ['식별 키', '주소 4개 / 연결 ID', '']
            ],
            deltas: [
                ['-', 'TCP: 새 연결 2 RTT (100ms)'],
                ['+', 'QUIC: 재핸드셰이크 불필요']
            ]
        },
        {
            key: 'summary', name: '정리', kind: '원리', goal: 3,
            title: '전송 계층에서 막힘과 끊김을 줄입니다',
            body: '정리 — 첫 응답까지 TCP + TLS 1.3 은 150ms, QUIC 은 100ms, 0-RTT 는 50ms 입니다. 유실은 해당 '
                + '스트림에만 영향을 주고 연결은 주소가 아닌 연결 ID 로 식별해 네트워크 이동에도 유지됩니다. RTT 가 길수록 차이가 커집니다.',
            mode: 'hs', now: -1, upto: 2, cap: '150ms → 100ms → 50ms',
            frame: '유실은 스트림 단위로, 연결은 연결 ID 로',
            hud: [
                ['첫 응답', '150 → 100 → 50 ms', 'good'],
                ['유실 영향', '스트림 단위', 'good'],
                ['이동', '연결 유지', 'good']
            ],
            deltas: [
                ['+', '핸드셰이크 · HOL · 연결 이동 세 가지를 개선']
            ]
        }
    ];

    /**
     * 유실 단계에서 패킷 하나의 상태.
     *
     * @param lane tcp 또는 quic
     * @param lvl 지금까지 보낸 패킷 열 수 − 1
     * @param s 스트림 번호 (0 부터)
     * @param p 패킷 번호 (0 부터)
     * @returns pending · lost · wait · ok
     */
    function pktState(lane, lvl, s, p) {
        if (p > lvl) return 'pending';
        if (s === 0 && p === 1) return 'lost';
        if (lane === 'tcp') return p * 3 + s > LOSS_AT ? 'wait' : 'ok';
        return s === 0 && p > 1 ? 'wait' : 'ok';
    }

    /**
     * 한 줄에서 기다리는 패킷 수.
     *
     * @param lane tcp 또는 quic
     * @param lvl 지금까지 보낸 패킷 열 수 − 1
     * @returns 대기 중인 패킷 수
     */
    function waitCount(lane, lvl) {
        var n = 0;
        for (var s = 0; s < 3; s++) {
            for (var p = 0; p < 3; p++) if (pktState(lane, lvl, s, p) === 'wait') n++;
        }
        return n;
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: 'HTTP/3 와 QUIC',
        pad: 16,
        aspect: 1.25,
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'ok', text: '전달됨 · QUIC' },
            { tone: 'warn', text: '순서를 기다리는 중' },
            { tone: 'bad', text: '유실 · 끊김' }
        ],

        /**
         * 연결 수립 단계는 방식별 상자 줄과 첫 응답 시각을, 유실 단계는 TCP · QUIC 패킷 격자 둘을,
         * 이동 단계는 스마트폰과 서버 사이의 TCP · QUIC 길 둘을 그린다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            var capY = 200;

            if (step.mode === 'hs') {
                ROWS.forEach(function (row, ri) {
                    var y = ROW_Y[ri];
                    var rowState = step.now === ri ? 'now' : (ri <= step.upto ? 'done' : 'idle');
                    var idle = rowState === 'idle';
                    var rise = rowState === 'now' ? 8 * k.back(k.seg(t, 0.1, 0.8)) : 0;
                    k.text(svg, {
                        x: ROW_X0 - SEG_W / 2, y: y - SEG_H / 2 - 26, anchor: 'start',
                        text: row.name, size: 10,
                        bold: true, dim: idle
                    });
                    row.segs.forEach(function (sg, si) {
                        var cx = ROW_X0 + si * ROW_DX;
                        k.cell(svg, {
                            x: cx - SEG_W / 2, y: y - rise - SEG_H / 2, w: SEG_W, h: SEG_H, r: 8,
                            tone: sg[1],
                            state: rowState
                        });
                        k.text(svg, {
                            x: cx, y: y - rise + 1, text: sg[0], size: 11, bold: true, dim: idle
                        });
                        k.text(svg, {
                            x: cx, y: y + SEG_H / 2 + 18, text: RTT + 'ms', size: 10, dim: idle
                        });
                    });
                    var label = k.text(svg, {
                        x: RES_X, y: y, anchor: 'start',
                        text: '첫 응답 ' + RTT * row.segs.length + 'ms',
                        size: 10.5, bold: rowState === 'now', tone: idle ? undefined : 'ok',
                        dim: idle
                    });
                    if (rowState === 'now') k.mark(label, 'label');
                });
            } else if (step.mode === 'loss') {
                capY = 128;
                [
                    ['tcp', TCP_CX, 'TCP 위의 HTTP/2'],
                    ['quic', QUIC_CX, 'QUIC (HTTP/3)']
                ].forEach(function (pn) {
                    k.text(svg, {
                        x: pn[1], y: PK_Y0 - 48, text: pn[2], size: 9.5, bold: true,
                        tone: pn[0] === 'tcp' ? 'warn' : 'ok'
                    });
                    for (var s = 0; s < 3; s++) {
                        for (var p = 0; p < 3; p++) {
                            var st = pktState(pn[0], step.lvl, s, p);
                            var cx = pn[1] + (p - 1) * PK_DX, cy = PK_Y0 + s * PK_DY;
                            var tone = st === 'lost' ? 'bad'
                                : (st === 'wait' ? 'warn' : (st === 'ok' ? 'ok' : 'calm'));
                            k.cell(svg, {
                                x: cx - PK_W / 2, y: cy - PK_H / 2, w: PK_W, h: PK_H, r: 8,
                                tone: tone,
                                state: st === 'ok' ? 'done' : (st === 'pending' ? 'idle' : 'now')
                            });
                            k.text(svg, {
                                x: cx, y: cy + 1, text: STREAMS[s] + (p + 1), size: 7.5, bold: true,
                                dim: st === 'pending'
                            });
                            if (st === 'lost') {
                                k.fxCross(svg, {
                                    cx: cx + PK_W / 2 - 4, cy: cy - PK_H / 2 + 4, r: 8
                                });
                            }
                        }
                    }
                });
                STREAMS.forEach(function (name, s) {
                    k.text(svg, {
                        x: 0, y: PK_Y0 + s * PK_DY + 1, text: name, size: 9, bold: true, dim: true
                    });
                });
                k.text(svg, {
                    x: TCP_CX, y: PK_Y0 + 2 * PK_DY + 46,
                    text: 'TCP 대기 ' + waitCount('tcp', step.lvl) + ' 개',
                    size: 9.5, bold: true, tone: 'bad'
                });
                k.mark(k.text(svg, {
                    x: QUIC_CX, y: PK_Y0 + 2 * PK_DY + 46,
                    text: 'QUIC 대기 ' + waitCount('quic', step.lvl) + ' 개',
                    size: 9.5, bold: true, tone: 'ok'
                }), 'label');
            } else {
                capY = 196;
                k.link(svg, {
                    x1: -190, y1: -40, x2: 190, y2: -40, tone: 'bad', w: 1.8, op: 0.5, dash: '6 5',
                    head: 8
                });
                k.link(svg, {
                    x1: -190, y1: 45, x2: 190, y2: 45, tone: 'ok', w: 2.4, op: 0.85, head: 9
                });
                k.circle(svg, {
                    cx: -190 + 380 * k.ez(k.seg(t, 0.1, 0.9)), cy: 45, r: 10, tone: 'ok', w: 2
                });
                k.fx(svg, { kind: 'burst', cx: 0, cy: -40, r: 18, tone: 'bad' });
                k.fxCross(svg, { cx: 0, cy: -40, r: 8 });
                [['CLI', -250, '스마트폰', 'accent'], ['SRV', 250, '서버', 'ok']].forEach(function (n) {
                    var live = n[0] === 'SRV';
                    var rise = live ? 8 * k.back(k.seg(t, 0.1, 0.8)) : 0;
                    k.cell(svg, {
                        x: n[1] - 50, y: 2 - rise - 70, w: 100, h: 140, r: 10, tone: n[3],
                        state: live ? 'now' : 'done'
                    });
                    k.text(svg, { x: n[1], y: 2 - rise, text: n[2], size: 10.5, bold: true });
                });
                k.text(svg, { x: -250, y: 120, text: 'Wi-Fi 192.0.2.10', size: 8.5, dim: true });
                k.mark(k.text(svg, {
                    x: -250, y: 150, text: '→ LTE 198.51.100.30', size: 8.5, bold: true,
                    tone: 'warn'
                }), 'label');
                k.text(svg, {
                    x: 0, y: -84, text: 'TCP : 주소 바뀜 → 끊김', size: 8.5, bold: true, tone: 'bad',
                    plate: true, wrap: 380
                });
                k.text(svg, {
                    x: 0, y: 74, text: 'QUIC : 연결 ID 같음 → 유지', size: 8.5, bold: true, tone: 'ok',
                    plate: true, wrap: 380
                });
            }

            k.mark(k.text(svg, { x: 0, y: capY, text: step.cap, size: 9.5, bold: true }), 'label');
            if (step.frame) k.text(svg, {
                x: 0, y: capY + 38, text: step.frame, size: 9.5, dim: true, wrap: 640
            });
        }
    });
})();