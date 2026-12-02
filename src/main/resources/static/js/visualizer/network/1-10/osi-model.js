/**
 * OSI 7계층 — 2.5D 시각화
 *
 * 송신 · 수신 호스트의 계층을 두 줄 판으로 세우고, 가운데 틈에서 데이터 한 덩이가 계층을 지날 때마다
 * 헤더가 붙고(캡슐화) 케이블을 건넌 뒤 수신 쪽에서 차례로 벗겨지는(역캡슐화) 모습을 보인다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var HW = 122, HH = 22, BODY = 10;
    var SEND_X = -200, RECV_X = 200;
    var BAND_Y = -196;
    var TOP_Y = -90, PITCH = 68;
    var CABLE_Y = TOP_Y + 6 * PITCH + HH + BODY + 34;

    var LAYERS = [
        { n: 7, name: 'Application',  pdu: 'Message', proto: 'HTTP · DNS',       tone: 'accent' },
        { n: 6, name: 'Presentation', pdu: 'Message', proto: 'TLS · JPEG',       tone: 'accent' },
        { n: 5, name: 'Session',      pdu: 'Message', proto: 'RPC',              tone: 'accent' },
        { n: 4, name: 'Transport',    pdu: 'Segment', proto: 'TCP · UDP',        tone: 'ok' },
        { n: 3, name: 'Network',      pdu: 'Packet',  proto: 'IP · ICMP',        tone: 'warn' },
        { n: 2, name: 'Data Link',    pdu: 'Frame',   proto: 'Ethernet · Wi-Fi', tone: 'calm' },
        { n: 1, name: 'Physical',     pdu: 'Bit',     proto: 'Cable · Radio',    tone: 'bad' }
    ];

    var PIECES = [
        { key: 'ETH',  label: 'ETH',  tone: 'calm' },
        { key: 'IP',   label: 'IP',   tone: 'warn' },
        { key: 'TCP',  label: 'TCP',  tone: 'ok' },
        { key: 'DATA', label: 'DATA', tone: 'accent' },
        { key: 'FCS',  label: 'FCS',  tone: 'calm' },
        { key: 'BITS', label: '1011 0110 1100 0101', tone: 'bad' }
    ];

    var CABLE = [
        [SEND_X, TOP_Y + 6 * PITCH + HH + BODY + 6],
        [SEND_X, CABLE_Y],
        [RECV_X, CABLE_Y],
        [RECV_X, TOP_Y + 6 * PITCH + HH + BODY + 6]
    ];

    var GOALS = [
        '송신 쪽에서 계층을 내려가며 헤더가 하나씩 붙는 순서',
        '계층마다 데이터 단위의 이름이 바뀌는 것 (Message · Segment · Packet · Frame · Bit)',
        '수신 쪽에서 같은 순서로 헤더가 벗겨져 응용 계층에 닿는 것'
    ];

    var STEPS = [
        {
            key: 'app', name: '응용 계층', kind: '원리', goal: 0,
            title: '응용 계층에서 순수한 데이터가 만들어집니다',
            body: '사용자가 HTTP 요청을 만듭니다. 아직 헤더가 하나도 없는 <code>DATA</code> 입니다. '
                + '송신 호스트는 이 데이터를 7 계층에서 1 계층까지 내려보내며 계층마다 헤더를 붙입니다.',
            now: ['S7', 'R7'], at: 7, has: ['DATA'], pdu: 'Message',
            hud: [
                ['계층', 'L7 Application', ''],
                ['데이터 단위', 'Message', ''],
                ['붙은 헤더', '없음', '']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: '위 계층은 아래 계층의 일을 모릅니다. 아래 계층은 받은 것을 통째로 데이터로 취급합니다.'
            },
            wide: true
        },
        {
            key: 'transport', name: '전송 계층', kind: '원리', goal: 0,
            title: 'TCP 헤더가 붙어 세그먼트가 됩니다',
            body: '4 계층이 출발지 · 목적지 포트와 시퀀스 번호를 담은 <code>TCP</code> 헤더를 앞에 붙입니다. '
                + '데이터 단위가 <code>세그먼트</code> 가 됩니다.',
            now: ['S4'], at: 4, has: ['TCP', 'DATA'], pdu: 'Segment',
            hud: [
                ['계층', 'L4 Transport', ''],
                ['데이터 단위', 'Segment', 'good'],
                ['붙은 헤더', 'TCP', '']
            ],
            deltas: [
                ['+', 'TCP 헤더: 포트 · 시퀀스 번호']
            ]
        },
        {
            key: 'network', name: '네트워크 계층', kind: '원리', goal: 0,
            title: 'IP 헤더가 붙어 패킷이 됩니다',
            body: '3 계층이 출발지 · 목적지 IP 주소와 TTL 을 담은 <code>IP</code> 헤더를 붙입니다. '
                + '데이터 단위가 <code>패킷</code> 이 되고, 라우터는 이 헤더만 보고 길을 정합니다.',
            now: ['S3'], at: 3, has: ['IP', 'TCP', 'DATA'], pdu: 'Packet',
            hud: [
                ['계층', 'L3 Network', ''],
                ['데이터 단위', 'Packet', 'good'],
                ['붙은 헤더', 'IP · TCP', '']
            ],
            deltas: [
                ['+', 'IP 헤더: 주소 · TTL']
            ]
        },
        {
            key: 'link', name: '데이터 링크 계층', kind: '원리', goal: 0,
            title: 'Ethernet 헤더와 트레일러가 감쌉니다',
            body: '2 계층이 앞에 MAC 주소를 담은 <code>ETH</code> 헤더, 뒤에 오류 검사용 <code>FCS</code> 트레일러를 '
                + '붙입니다. 데이터 단위가 <code>프레임</code> 이 됩니다. 앞뒤 둘 다 붙는 계층은 여기뿐입니다.',
            now: ['S2'], at: 2, has: ['ETH', 'IP', 'TCP', 'DATA', 'FCS'], pdu: 'Frame',
            hud: [
                ['계층', 'L2 Data Link', ''],
                ['데이터 단위', 'Frame', 'good'],
                ['붙은 헤더', 'ETH · IP · TCP · FCS', '']
            ],
            deltas: [
                ['+', 'ETH 헤더(MAC) + FCS 트레일러']
            ]
        },
        {
            key: 'physical', name: '물리 계층', kind: '원리', goal: 1,
            title: '프레임이 신호로 바뀝니다',
            body: '1 계층이 프레임을 전기 · 광 · 전파 신호의 비트 흐름으로 바꿔 매체에 싣습니다. 여기서부터는 '
                + '헤더 구조가 아니라 비트의 나열입니다. 캡슐화가 끝났습니다.',
            now: ['S1'], at: 1, has: ['BITS'], pdu: 'Bit',
            hud: [
                ['계층', 'L1 Physical', ''],
                ['데이터 단위', 'Bit', 'good'],
                ['붙은 헤더', '프레임 전체가 비트로', '']
            ],
            deltas: [
                ['~', '프레임 → 비트 스트림']
            ]
        },
        {
            key: 'travel', name: '전송', kind: '원리', goal: 1,
            title: '비트가 케이블을 건너 수신 호스트에 닿습니다',
            body: '신호가 매체를 지나 수신 호스트의 1 계층에 도착합니다. 중간의 라우터는 3 계층까지만 올라가 '
                + '<code>IP</code> 헤더로 다음 경로를 정하고 다시 내려보냅니다.',
            now: ['R1'], at: 1, has: ['BITS'], pdu: 'Bit', travel: true,
            hud: [
                ['계층', 'L1 Physical', ''],
                ['데이터 단위', 'Bit', ''],
                ['위치', '수신 호스트 도착', 'good']
            ],
            deltas: [
                ['+', '수신 호스트 1 계층에 도착']
            ]
        },
        {
            key: 'rx_link', name: '수신 · 하위 계층', kind: '원리', goal: 2,
            title: '아래에서부터 헤더를 벗겨 올라갑니다',
            body: '수신 쪽 2 계층은 <code>FCS</code> 로 오류를 검사하고 ETH 헤더 · 트레일러를 벗깁니다. '
                + '3 계층이 <code>IP</code> 헤더를 벗기면 세그먼트가 4 계층에 올라갑니다. 송신의 역순입니다.',
            now: ['R2', 'R3'], at: 4, has: ['TCP', 'DATA'], pdu: 'Segment', strip: true,
            hud: [
                ['계층', 'L2 → L4', ''],
                ['데이터 단위', 'Segment', 'good'],
                ['남은 헤더', 'TCP', '']
            ],
            deltas: [
                ['-', 'ETH · FCS 제거 (CRC 검사)'],
                ['-', 'IP 헤더 제거']
            ]
        },
        {
            key: 'rx_app', name: '수신 · 응용', kind: '원리', goal: 2,
            title: 'TCP 를 벗기면 데이터가 응용 계층에 닿습니다',
            body: '4 계층이 순서를 맞추고 신뢰성을 확인한 뒤 <code>TCP</code> 헤더를 벗겨 데이터를 위로 올립니다. '
                + '응용 계층이 받은 것은 송신 쪽이 처음 만든 <code>DATA</code> 그대로입니다. 역캡슐화가 끝났습니다.',
            now: ['R4', 'R7'], at: 7, has: ['DATA'], pdu: 'Message', strip: true,
            hud: [
                ['계층', 'L4 → L7', ''],
                ['데이터 단위', 'Message', 'good'],
                ['남은 헤더', '없음', 'good']
            ],
            deltas: [
                ['-', 'TCP 헤더 제거'],
                ['+', '송신한 데이터 그대로 도착']
            ],
            callout: {
                kind: 'tip',
                title: '알아두면 좋아요',
                body: '실무에서는 TCP/IP 4 계층 모델을 많이 쓰지만, 장애를 짚을 때는 OSI 7 계층 이름으로 말합니다.'
            }
        }
    ];

    /**
     * 계층 번호의 판 중심 y.
     *
     * @param n 계층 번호 (1~7)
     * @returns 판 중심의 y
     */
    function rowY(n) {
        return TOP_Y + (7 - n) * PITCH;
    }

    /**
     * 이 단계에서 블록이 어떤 상태인지. 이번 단계에 밝히면 now, 직전 단계에 밝았으면 done.
     *
     * @param id 블록 이름 (S7 · R4 처럼 송신 · 수신 + 계층 번호)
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
        if (on) return was ? 6 : 6 * k.back(k.seg(t, 0.15, 0.85));
        return was ? 6 * (1 - k.ez(k.seg(t, 0, 0.5))) : 0;
    }

    /**
     * 데이터 덩이가 이 단계에 가진 조각인지.
     *
     * @param step 단계 (없으면 null)
     * @param key 조각 이름
     * @returns 있으면 1, 없으면 0
     */
    function hasOf(step, key) {
        return step && step.has.indexOf(key) >= 0 ? 1 : 0;
    }

    /**
     * 꺾인 길에서 길이 비율 f 에 해당하는 점.
     *
     * @param pts 꺾이는 점 목록 [[x, y], …]
     * @param f 길 전체에서의 비율 0~1
     * @returns 그 자리의 점 [x, y]
     */
    function along(pts, f) {
        var lens = [], total = 0, i;
        for (i = 0; i < pts.length - 1; i++) {
            lens.push(Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]));
            total += lens[i];
        }
        var want = total * f;
        for (i = 0; i < lens.length; i++) {
            if (want <= lens[i] || i === lens.length - 1) {
                var r = lens[i] ? Math.min(1, want / lens[i]) : 0;
                return [
                    pts[i][0] + (pts[i + 1][0] - pts[i][0]) * r,
                    pts[i][1] + (pts[i + 1][1] - pts[i][1]) * r
                ];
            }
            want -= lens[i];
        }
        return pts[0];
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: 'OSI 7계층',
        pad: 16,
        aspect: 1.0,
        minW: 600,
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'accent', text: '응용 · 표현 · 세션' },
            { tone: 'ok', text: '전송 (세그먼트)' },
            { tone: 'warn', text: '네트워크 (패킷)' },
            { tone: 'calm', text: '데이터 링크 (프레임)' }
        ],

        /**
         * 송신 · 수신 호스트의 일곱 계층 판과 아래 케이블을 그리고, 가운데 틈에서 데이터 덩이를 보인다.
         * 덩이는 지금 계층의 높이로 움직이며 헤더가 붙거나 벗겨지고, 단위 이름이 그 위에 뜬다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            k.text(svg, {
                x: SEND_X, y: TOP_Y - 46, text: 'SENDER', size: 9.5, bold: true, tone: 'accent'
            });
            k.text(svg, {
                x: RECV_X, y: TOP_Y - 46, text: 'RECEIVER', size: 9.5, bold: true, tone: 'ok'
            });

            for (var i = 0; i < CABLE.length - 1; i++) {
                k.line(svg, {
                    x1: CABLE[i][0], y1: CABLE[i][1], x2: CABLE[i + 1][0], y2: CABLE[i + 1][1],
                    tone: step.travel ? 'bad' : 'calm', w: 2, dash: '5 5',
                    op: step.travel ? 0.7 : 0.34
                });
            }
            k.text(svg, { x: 0, y: CABLE_Y + 24, text: 'Cable · Radio', size: 9, dim: true });

            LAYERS.forEach(function (ly) {
                [['S', SEND_X], ['R', RECV_X]].forEach(function (side) {
                    var id = side[0] + ly.n;
                    var state = stateOf(id, step, prev);
                    var rise = riseOf(id, step, prev, t, k);
                    var cy = rowY(ly.n);
                    k.box(svg, {
                        cx: side[1], cy: cy, hw: HW, hh: HH, body: BODY, tone: ly.tone,
                        state: state, rise: rise
                    });
                    k.text(svg, {
                        x: side[1], y: cy - rise + 1, text: ly.name, size: 8.5,
                        bold: state === 'now', dim: state === 'idle'
                    });
                });
                k.text(svg, {
                    x: 0, y: rowY(ly.n) + 2, text: ly.n + ' ' + ly.pdu, size: 8.5,
                    bold: ly.n === step.at, dim: ly.n !== step.at
                });
                k.text(svg, {
                    x: RECV_X + HW + 10, y: rowY(ly.n) + 2, anchor: 'start', text: ly.proto,
                    size: 9, wrap: 120,
                    dim: true, minStage: 480
                });
            });

            var em = k.textW('가', 8.5);
            var chipH = em * 1.9;
            var e = k.ez(k.seg(t, 0.25, 0.75));
            var fulls = PIECES.map(function (p) {
                return k.textW(p.label, 8.5) + em * 0.9;
            });
            var widths = PIECES.map(function (p, i) {
                return fulls[i] * k.lerp(hasOf(prev || step, p.key), hasOf(step, p.key), e);
            });
            var total = 0;
            widths.forEach(function (w) {
                if (w > 1) total += w + 3;
            });
            var ux = -total / 2 + 1.5;
            PIECES.forEach(function (p, i) {
                var w = widths[i];
                if (w <= 1) return;
                var fresh = hasOf(step, p.key) && !hasOf(prev || step, p.key);
                k.cell(svg, {
                    x: ux, y: BAND_Y - chipH / 2, w: w, h: chipH, r: 4, tone: p.tone, state: 'now'
                });
                var tn = k.text(svg, {
                    x: ux + w / 2, y: BAND_Y + 1, text: p.label, size: 8.5, bold: true,
                    op: k.clamp01(w / fulls[i])
                });
                if (fresh || (step.strip && p.key === 'DATA')) k.mark(tn, 'label');
                ux += w + 3;
            });
            var pn = k.text(svg, {
                x: 0, y: BAND_Y - chipH / 2 - em * 1.1, text: step.pdu, size: 9.5, bold: true,
                tone: 'accent', plate: true
            });
            if (!prev || prev.pdu !== step.pdu) k.mark(pn, 'label');

            if (step.travel) {
                var pt = along(CABLE, k.ez(t));
                k.circle(svg, { cx: pt[0], cy: pt[1], r: 7.5, tone: 'bad', w: 2 });
                k.circle(svg, {
                    cx: pt[0] - 2, cy: pt[1] - 2.4, r: 2, fill: 'var(--lift)', op: 0.55
                });
            }
            if (step.key === 'rx_app') {
                k.fx(svg, { cx: RECV_X, cy: rowY(7), r: 44, kind: 'pop', tone: 'ok' });
            }
        }
    });
})();