/**
 * 방화벽 — 2.5D 시각화
 *
 * 외부와 내부 사이에 방화벽 상자를 두고 패킷이 규칙 목록을 위에서부터 차례로 견주어 통과하거나
 * 막히는 모습을 보인다. 마지막에는 연결 상태 표로 응답만 통과시키는 상태 기반 방식을 보인다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var HW = 54, HH = 24, BODY = 32;
    var CY = -40, LANE = CY + 8;

    var NODES = {
        EXT: { name: '외부', tone: 'calm', cx: -260 },
        FW: { name: '방화벽', tone: 'warn', cx: 0 },
        SRV: { name: '내부', tone: 'ok', cx: 260 }
    };

    var RULES = [
        ['허용', '10.0.0.0/8 → :22', 'ok'],
        ['허용', '모든 출발지 → :443', 'ok'],
        ['차단', '모든 출발지 → :23', 'bad'],
        ['차단', '그 외 전부 (기본 거부)', 'bad']
    ];

    var CONN = ['192.168.0.10:51000', '↔ 198.51.100.7:443', 'ESTABLISHED'];

    var GOALS = [
        '규칙을 위에서부터 차례로 견주어 처음 일치하는 것을 적용한다는 것',
        '일치하는 규칙이 없으면 기본 거부로 막힌다는 것',
        '상태 기반 방화벽이 연결 표로 응답만 통과시키는 방식'
    ];

    var STEPS = [
        {
            key: 'rules', name: '규칙 목록', kind: '원리', goal: 0,
            title: '규칙은 위에서부터 차례로 견줍니다',
            body: '방화벽은 규칙 목록을 위에서부터 비교해 처음 일치하는 규칙의 동작(허용 또는 차단)을 적용합니다. '
                + '프로토콜, 출발지 IP, 목적지 포트 같은 헤더 값을 규칙과 견줍니다. 서버 <code>203.0.113.10</code> 앞에 '
                + '패킷 네 개가 차례로 도착합니다.',
            now: ['FW'], done: [], cap: '규칙 4 개 — 위에서 아래로', frame: '', match: -1, scan: 0,
            hud: [
                ['규칙 수', '4 개', ''],
                ['통과', '0 개', ''],
                ['차단', '0 개', '']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: '먼저 일치한 규칙이 이기므로 규칙의 순서가 곧 정책입니다.'
            },
            wide: true
        },
        {
            key: 'allow-ssh', name: '내부 SSH', kind: '원리', goal: 0,
            title: '1 번 규칙에 일치해 허용됩니다',
            body: '출발지 <code>10.0.0.7</code>, 포트 22 패킷은 첫 규칙 "10.0.0.0/8 에서 온 포트 22" 에 일치합니다. '
                + '더 아래 규칙은 볼 필요 없이 허용되어 서버까지 갑니다.',
            now: ['SRV'], done: ['FW'],
            pkt: { from: 'EXT', to: 'SRV', pass: true },
            cap: 'tcp 10.0.0.7 → :22', frame: '1 번 규칙에 일치 → 허용', match: 0, scan: 0,
            hud: [
                ['규칙 수', '4 개', ''],
                ['통과', '1 개', 'good'],
                ['차단', '0 개', '']
            ],
            deltas: [
                ['+', '1 번 규칙 일치: 허용']
            ]
        },
        {
            key: 'allow-https', name: '외부 HTTPS', kind: '원리', goal: 0,
            title: '2 번 규칙에 일치해 허용됩니다',
            body: '1 번은 출발지가 달라 넘어가고, 2 번 "모든 출발지의 포트 443" 에 일치합니다. 웹 서비스는 어디서 오든 허용합니다.',
            now: ['EXT'], done: ['FW', 'SRV'],
            pkt: { from: 'EXT', to: 'SRV', pass: true },
            cap: 'tcp 198.51.100.9 → :443', frame: '2 번 규칙에 일치 → 허용', match: 1, scan: 1,
            hud: [
                ['규칙 수', '4 개', ''],
                ['통과', '2 개', 'good'],
                ['차단', '0 개', '']
            ],
            deltas: [
                ['+', '2 번 규칙 일치: 허용']
            ]
        },
        {
            key: 'deny-ssh', name: '외부 SSH', kind: '함정', goal: 1,
            title: '어느 규칙에도 안 맞아 기본 거부됩니다',
            body: '출발지 <code>198.51.100.9</code>, 포트 22 패킷은 1 번(출발지 대역 불일치), 2 번(포트 불일치), '
                + '3 번(포트 불일치)을 모두 지나쳐 마지막 기본 거부에 걸려 차단됩니다.',
            now: ['FW'], done: ['SRV'],
            pkt: { from: 'EXT', to: 'SRV', pass: false },
            cap: 'tcp 198.51.100.9 → :22', frame: '앞 규칙에 모두 불일치 → 기본 거부', match: 3, scan: 3,
            hud: [
                ['규칙 수', '4 개', ''],
                ['통과', '2 개', ''],
                ['차단', '1 개', 'bad']
            ],
            deltas: [
                ['-', '기본 거부: 같은 22 번이라도 출발지가 다르면 차단']
            ]
        },
        {
            key: 'deny-telnet', name: '텔넷', kind: '원리', goal: 1,
            title: '3 번 규칙이 명시적으로 막습니다',
            body: '포트 23(텔넷)은 3 번 규칙에 일치해 차단됩니다. 기본 거부가 있어도 위험한 포트를 눈에 보이게 막아 두면 '
                + '의도가 남고, 나중에 허용 규칙을 넣을 때 실수를 줄입니다.',
            now: ['EXT'], done: ['FW', 'SRV'],
            pkt: { from: 'EXT', to: 'SRV', pass: false },
            cap: 'tcp 198.51.100.9 → :23', frame: '3 번 규칙에 일치 → 차단', match: 2, scan: 2,
            hud: [
                ['규칙 수', '4 개', ''],
                ['통과', '2 개', ''],
                ['차단', '2 개', 'bad']
            ],
            deltas: [
                ['-', '3 번 규칙 일치: 차단']
            ]
        },
        {
            key: 'state-out', name: '연결 시작', kind: '원리', goal: 2,
            title: '안에서 시작한 연결은 상태 표에 적습니다',
            body: '상태 기반 방화벽은 연결 상태를 추적하는 표를 둡니다. 정책은 "안에서 밖으로 나가는 것은 허용, 밖에서 안으로 '
                + '먼저 들어오는 것은 차단" 입니다. 내부 호스트가 <code>198.51.100.7:443</code> 에 연결하면 표에 기록됩니다.',
            now: ['FW'], done: ['SRV'],
            pkt: { from: 'SRV', to: 'EXT', pass: true },
            cap: 'tcp 192.168.0.10:51000 → 198.51.100.7:443',
            frame: '나가는 연결 허용 · 상태 표에 기록', match: -1, scan: 0, state: 1,
            hud: [
                ['상태 표', '1 항목', 'good'],
                ['방향', '안 → 밖', ''],
                ['규칙 수', '4 개', '']
            ],
            deltas: [
                ['+', '상태 표: 192.168.0.10:51000 ↔ 198.51.100.7:443']
            ]
        },
        {
            key: 'state-reply', name: '응답 통과', kind: '원리', goal: 2,
            title: '응답은 표에 있어 그대로 통과합니다',
            body: '서버의 응답이 밖에서 안으로 들어옵니다. 들어오는 방향을 허용하는 규칙은 없지만, 상태 표에 이 연결이 있어 '
                + '응답으로 인정되어 통과합니다. 응답용 규칙을 따로 쓰지 않아도 됩니다.',
            now: ['SRV'], done: ['FW'],
            pkt: { from: 'EXT', to: 'SRV', pass: true },
            cap: 'tcp 198.51.100.7:443 → 192.168.0.10:51000',
            frame: '상태 표에 있는 응답 → 통과', match: -1, scan: 0, state: 2,
            hud: [
                ['상태 표', '1 항목', 'good'],
                ['방향', '밖 → 안', ''],
                ['판정', '응답으로 인정', 'good']
            ],
            deltas: [
                ['+', '응답 통과 — 규칙 추가 없음']
            ]
        },
        {
            key: 'state-block', name: '먼저 온 패킷', kind: '함정', goal: 2,
            title: '먼저 들어오는 패킷은 막힙니다',
            body: '다른 곳(<code>198.51.100.99</code>)에서 먼저 보낸 패킷은 상태 표에 연결이 없고 허용 규칙도 없어 차단됩니다. '
                + '상태를 보지 않는 필터는 응답을 받으려 "밖의 포트 443 허용" 규칙을 열어야 하고, 그 규칙은 가짜 패킷도 통과시킵니다.',
            now: [], done: ['FW', 'SRV', 'EXT'],
            pkt: { from: 'EXT', to: 'SRV', pass: false },
            cap: 'tcp 198.51.100.99 → 192.168.0.10', frame: '상태 표에 없는 연결 → 차단', match: -1, scan: 0,
            state: 3,
            hud: [
                ['상태 표', '1 항목', ''],
                ['방향', '밖 → 안', ''],
                ['판정', '표에 없음 → 차단', 'bad']
            ],
            deltas: [
                ['-', '표에 없는 연결은 차단'],
                ['+', '필요한 것만 허용하고 나머지는 막는 방식']
            ]
        }
    ];

    /**
     * 가로 한 줄 길에서 비율 f 에 해당하는 x.
     *
     * @param pts 지나는 x 좌표 목록
     * @param f 길 전체에서의 비율 0~1
     * @returns 그 자리의 x
     */
    function atX(pts, f) {
        var total = 0, i;
        for (i = 0; i < pts.length - 1; i++) total += Math.abs(pts[i + 1] - pts[i]);
        var want = total * f;
        for (i = 0; i < pts.length - 1; i++) {
            var len = Math.abs(pts[i + 1] - pts[i]);
            if (want <= len || i === pts.length - 2) {
                return pts[i] + (pts[i + 1] - pts[i]) * (len ? Math.min(1, want / len) : 0);
            }
            want -= len;
        }
        return pts[0];
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: '방화벽',
        pad: 16,
        aspect: 1.35,
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'ok', text: '허용 · 통과' },
            { tone: 'bad', text: '차단' },
            { tone: 'warn', text: '방화벽' }
        ],

        /**
         * 외부 · 방화벽 · 내부를 한 줄로 놓고 패킷이 방화벽에서 통과하거나 막히는 모습을 그린다.
         * 아래에는 규칙 목록과 일치한 줄, 마지막 세 단계에서는 연결 상태 표가 보인다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            var ext = NODES.EXT.cx, fw = NODES.FW.cx, srv = NODES.SRV.cx;
            var fs = k.textW('가', 11);
            var capY = 16 + fs * 1.6, frameY = capY + fs * 1.5;
            var rowY = frameY + fs * 1.9, rowH = fs * 1.45, rowGap = fs * 1.7;
            var stateY = rowY + 3 * rowGap + fs * 3.4;
            var rowW = 40 + Math.max.apply(null, RULES.map(function (r, i) {
                return k.textW((i + 1) + '  ' + r[0] + '  ' + r[1], 11);
            }));
            var rowX = -rowW / 2;
            k.line(svg, {
                x1: ext, y1: LANE, x2: srv, y2: LANE, tone: 'calm', w: 1.4, dash: '5 5', op: 0.34
            });

            Object.keys(NODES).forEach(function (key) {
                var n = NODES[key];
                var state = step.now.indexOf(key) >= 0 ? 'now'
                    : (step.done.indexOf(key) >= 0 ? 'done' : 'idle');
                var rise = state === 'now' ? 8 * k.back(k.seg(t, 0.1, 0.8)) : 0;
                k.box(svg, {
                    cx: n.cx, cy: CY, hw: HW, hh: HH, body: BODY, tone: n.tone, state: state,
                    rise: rise
                });
                k.text(svg, {
                    x: n.cx, y: CY - HH - rise - k.u(12), text: n.name, size: 10.5, bold: true,
                    dim: state === 'idle'
                });
            });

            if (step.pkt) {
                var from = NODES[step.pkt.from].cx, to = NODES[step.pkt.to].cx;
                var edge = fw + (from < fw ? -HW : HW);
                var pts = step.pkt.pass ? [from, fw, to] : [from, edge];
                var tone = step.pkt.pass ? 'ok' : 'bad';
                for (var j = 0; j < pts.length - 1; j++) {
                    k.link(svg, {
                        x1: pts[j], y1: LANE, x2: pts[j + 1], y2: LANE, tone: tone, w: 2.4, op: 0.8,
                        head: 9, arrow: j === pts.length - 2 ? 'end' : 'none'
                    });
                }
                var qx = atX(pts, k.ez(k.seg(t, 0.05, 0.8)));
                k.circle(svg, { cx: qx, cy: LANE, r: 7.5, tone: tone, w: 2 });
                k.circle(svg, { cx: qx - 2, cy: LANE - 2.4, r: 2, fill: 'var(--lift)', op: 0.55 });
                if (!step.pkt.pass) {
                    k.fx(svg, { kind: 'burst', cx: edge, cy: LANE, r: 12, tone: 'bad' });
                    k.fxCross(svg, { cx: edge, cy: LANE, r: 6 });
                }
            }

            k.mark(k.text(svg, {
                x: 0, y: capY, text: step.cap, size: 10.5, bold: true,
                tone: step.pkt ? (step.pkt.pass ? 'ok' : 'bad') : 'calm'
            }), 'label');
            if (step.frame) k.text(svg, {
                x: 0, y: frameY, text: step.frame, size: 10.5, dim: true
            });

            RULES.forEach(function (r, i) {
                var hit = i === step.match;
                var scanned = i < step.scan || hit;
                var y = rowY + i * rowGap;
                k.cell(svg, {
                    x: rowX, y: y - rowH / 2, w: rowW, h: rowH, r: 4,
                    tone: hit ? r[2] : 'calm', state: hit ? 'now' : (scanned ? 'done' : 'idle')
                });
                var line = k.text(svg, {
                    x: rowX + 12, y: y, anchor: 'start', text: (i + 1) + '  ' + r[0] + '  ' + r[1],
                    size: 11, bold: hit, dim: !scanned
                });
                if (hit) k.mark(line, 'label');
            });

            if (step.state) {
                var hitRow = step.state === 2;
                var lineH = fs * 1.3;
                var boxTop = stateY - rowH / 2;
                k.text(svg, {
                    x: rowX, y: stateY - rowH * 1.25, anchor: 'start', text: '방화벽 상태 표 (연결 추적)',
                    size: 10.5, bold: true, dim: true
                });
                k.cell(svg, {
                    x: rowX, y: boxTop, w: rowW, h: lineH * CONN.length + 16, r: 4, tone: 'accent',
                    state: hitRow || step.state === 1 ? 'now' : 'idle'
                });
                CONN.forEach(function (part, i) {
                    var row = k.text(svg, {
                        x: rowX + 12, y: boxTop + 8 + lineH * (i + 0.5), anchor: 'start',
                        text: part,
                        size: 11, bold: hitRow,
                        op: step.state === 1 ? k.ez(k.seg(t, 0.4, 0.9)) : 1
                    });
                    if (step.state < 3) k.mark(row, 'label');
                });
            }
        }
    });
})();