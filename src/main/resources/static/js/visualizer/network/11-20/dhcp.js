/**
 * DHCP — 2.5D 시각화
 *
 * 클라이언트 · 다른 호스트 · DHCP 서버를 스위치에 매달고, DORA 네 메시지가 오가며
 * 클라이언트가 주소와 설정을 받고 임대를 갱신하는 흐름을 보인다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var HH = 18;
    var CY = -40;
    var BAR_X0 = -300, BAR_X1 = 300;
    var LEASE_X0 = -290, LEASE_X1 = 270;
    var FRAME_WRAP = 560;

    var NODES = {
        C: { name: '클라이언트', tone: 'accent', cx: -250 },
        N: { name: '다른 호스트', tone: 'calm', cx: 0 },
        S: { name: 'DHCP 서버', tone: 'ok', cx: 250 }
    };

    var CONFIG = [
        'IP 주소  192.168.0.105', '서브넷 마스크  255.255.255.0', '게이트웨이  192.168.0.1',
        'DNS 서버  8.8.8.8', '임대 시간  8시간', '서버 식별자  192.168.0.1'
    ];

    var LEASE_H = 8;

    var GOALS = [
        'IP 가 없는 클라이언트가 서버를 찾는 방법',
        'Discover · Offer · Request · Acknowledge 네 단계',
        '주소와 함께 받는 네트워크 설정',
        '임대 시간과 갱신(T1)의 동작'
    ];

    var STEPS = [
        {
            key: 'start', name: '시작', kind: '원리', goal: 0,
            title: '새로 연결된 클라이언트는 IP 가 없습니다',
            body: '클라이언트의 IP 는 <code>0.0.0.0</code> 입니다. 같은 LAN 에 DHCP 서버가 있지만 그 주소도 모릅니다. '
                + 'DHCP 는 이 상태에서 IP 주소와 네트워크 설정을 자동으로 받는 프로토콜입니다.',
            now: ['C'], done: [], badge: { C: 'IP 없음' }, ip: '0.0.0.0', cap: '주소도 서버 위치도 모른다',
            frame: '', cfg: 0, lease: 0,
            hud: [
                ['클라이언트 IP', '0.0.0.0', 'warn'],
                ['오간 메시지', '0 개', ''],
                ['임대', '없음', '']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: '자기 주소도 서버 위치도 모르니 첫 메시지는 브로드캐스트로 보낼 수밖에 없습니다.'
            },
            wide: true
        },
        {
            key: 'discover', name: 'Discover', kind: '원리', goal: 1,
            title: '1 단계 Discover — 서버를 찾습니다',
            body: '클라이언트가 DHCP 서버를 찾는 메시지를 브로드캐스트합니다. 출발지 IP 는 <code>0.0.0.0</code>, '
                + '목적지는 <code>255.255.255.255</code>(UDP 서버 포트 67, 클라이언트 포트 68)입니다.',
            now: ['S', 'N'], done: ['C'], badge: { C: '서버 찾는 중' }, ip: '0.0.0.0',
            flow: [{ from: 'C', to: ['N', 'S'], tone: 'warn', a: 0.05, b: 0.8 }],
            cap: 'DHCPDISCOVER (브로드캐스트)', frame: '0.0.0.0:68 → 255.255.255.255:67', cfg: 0,
            lease: 0,
            hud: [
                ['클라이언트 IP', '0.0.0.0', 'warn'],
                ['오간 메시지', '1 개', ''],
                ['임대', '없음', '']
            ],
            deltas: [
                ['+', 'DHCPDISCOVER 브로드캐스트']
            ]
        },
        {
            key: 'offer', name: 'Offer', kind: '원리', goal: 1,
            title: '2 단계 Offer — 서버가 주소를 제안합니다',
            body: 'DHCP 서버가 쓸 수 있는 주소 <code>192.168.0.105</code> 와 설정(마스크, 게이트웨이, DNS, 임대 시간)을 '
                + '제안합니다. 클라이언트에 아직 IP 가 없어 MAC 주소로 보내거나 브로드캐스트로 보냅니다.',
            now: ['C'], done: ['S'], badge: { S: '제안 보냄', C: '제안 받음' }, ip: '0.0.0.0',
            flow: [{ from: 'S', to: ['C'], tone: 'accent', a: 0.05, b: 0.8 }],
            cap: 'DHCPOFFER (서버의 제안)', frame: '제안 IP 192.168.0.105 · 임대 8시간', cfg: 0, lease: 0,
            hud: [
                ['클라이언트 IP', '0.0.0.0', 'warn'],
                ['오간 메시지', '2 개', ''],
                ['제안된 IP', '192.168.0.105', 'good']
            ],
            deltas: [
                ['+', '서버가 192.168.0.105 를 제안']
            ]
        },
        {
            key: 'request', name: 'Request', kind: '원리', goal: 1,
            title: '3 단계 Request — 제안을 수락합니다',
            body: '클라이언트가 제안을 받아들인다는 요청을 보냅니다. 서버가 여러 대일 수 있어 이 메시지도 브로드캐스트하고, '
                + '안에 선택한 서버를 적어 다른 서버가 자기 제안이 거절됐음을 알게 합니다.',
            now: ['S', 'N'], done: ['C'], badge: { C: '제안 수락', S: '선택됨' }, ip: '0.0.0.0',
            flow: [{ from: 'C', to: ['N', 'S'], tone: 'warn', a: 0.05, b: 0.8 }],
            cap: 'DHCPREQUEST (브로드캐스트)',
            frame: '요청 IP 192.168.0.105 · 서버 192.168.0.1 선택',
            cfg: 0, lease: 0,
            hud: [
                ['클라이언트 IP', '0.0.0.0', 'warn'],
                ['오간 메시지', '3 개', ''],
                ['선택한 서버', '192.168.0.1', '']
            ],
            deltas: [
                ['+', 'DHCPREQUEST 브로드캐스트']
            ]
        },
        {
            key: 'ack', name: 'Ack', kind: '원리', goal: 1,
            title: '4 단계 Acknowledge — 서버가 확정합니다',
            body: '서버가 요청을 확인하며 주소와 설정을 확정합니다. 이제 <code>192.168.0.105</code> 는 임대 시간(8시간) 동안 '
                + '이 클라이언트에 빌려진 주소입니다. 네 단계의 앞 글자를 따 DORA 라고 부릅니다.',
            now: ['C'], done: ['S'], badge: { S: '확정 보냄', C: '확정 받음' }, ip: '192.168.0.105',
            flow: [{ from: 'S', to: ['C'], tone: 'accent', a: 0.05, b: 0.8 }],
            cap: 'DHCPACK (확정)',
            frame: 'IP 192.168.0.105 · 임대 8시간 · 마스크 · 게이트웨이 · DNS',
            cfg: 0, lease: 0,
            hud: [
                ['클라이언트 IP', '192.168.0.105', 'good'],
                ['오간 메시지', '4 개', ''],
                ['임대', '8 시간', 'good']
            ],
            deltas: [
                ['~', '클라이언트 IP: 0.0.0.0 → 192.168.0.105']
            ]
        },
        {
            key: 'config', name: '할당 정보', kind: '원리', goal: 2,
            title: '주소만이 아니라 설정을 한꺼번에 받습니다',
            body: 'Offer 와 Ack 에는 IP 주소(<code>yiaddr</code>)와 함께 서브넷 마스크(옵션 1), 게이트웨이(옵션 3), '
                + 'DNS(옵션 6), 임대 시간(옵션 51), 서버 식별자(옵션 54)가 들어 있습니다. 클라이언트가 이 값을 인터페이스에 적용합니다.',
            now: ['C'], done: ['S'], badge: { C: '설정 적용' }, ip: '192.168.0.105',
            cap: '받은 값을 인터페이스에 적용', frame: '', cfg: 6, lease: 0, spot: 'cfg',
            hud: [
                ['클라이언트 IP', '192.168.0.105', 'good'],
                ['받은 설정', '6 항목', 'good'],
                ['임대', '8 시간', 'good']
            ],
            deltas: [
                ['+', '마스크 · 게이트웨이 · DNS · 임대 시간을 함께 받음']
            ],
            callout: {
                kind: 'tip',
                title: '알아두면 좋아요',
                body: '주소가 이미 쓰이고 있는지 ARP 로 확인한 뒤 쓰는 것이 권장됩니다.'
            }
        },
        {
            key: 'renew', name: '갱신', kind: '원리', goal: 3,
            title: '임대의 절반(T1)에 갱신합니다',
            body: '임대 시간의 50%(<code>4시간</code>)가 되면 클라이언트가 임대를 준 서버에게 직접(유니캐스트) '
                + 'DHCPREQUEST 를 보내 연장을 요청하고, 서버가 DHCPACK 로 응답하면 임대가 새로 시작됩니다.',
            now: ['S'], done: ['C'], badge: { C: 'T1 갱신', S: '연장' }, ip: '192.168.0.105',
            flow: [
                { from: 'C', to: ['S'], tone: 'accent', a: 0.05, b: 0.45 },
                { from: 'S', to: ['C'], tone: 'ok', a: 0.5, b: 0.95 }
            ],
            cap: 'DHCPREQUEST → DHCPACK (유니캐스트)', frame: '새 임대 8시간 시작', cfg: 6, lease: 2,
            spot: 'lease',
            hud: [
                ['클라이언트 IP', '192.168.0.105', 'good'],
                ['경과', 'T1 (4 시간)', 'warn'],
                ['임대', '새로 8 시간', 'good']
            ],
            deltas: [
                ['~', '임대: 남은 4 시간 → 새로 8 시간'],
                ['+', '통신이 끊기지 않고 연장']
            ]
        },
        {
            key: 'expire', name: '만료', kind: '트레이드오프', goal: 3,
            title: '갱신이 실패하면 처음부터 다시 받습니다',
            body: '서버가 응답하지 않으면 T2(<code>7시간</code>, 87.5%)에 어느 서버든 연장해 주기를 바라며 브로드캐스트합니다. '
                + '끝내 연장하지 못하고 임대 시간이 끝나면 주소 사용을 멈추고 Discover 부터 다시 합니다.',
            now: [], done: ['C', 'S', 'N'], badge: {}, ip: '192.168.0.105',
            cap: 'T1 4시간 → T2 7시간 → 만료 8시간', frame: '', cfg: 6, lease: 3,
            hud: [
                ['클라이언트 IP', '만료 시 반납', 'warn'],
                ['단계', 'BOUND → RENEWING → REBINDING', ''],
                ['다음', 'INIT (Discover)', 'bad']
            ],
            deltas: [
                ['-', '만료되면 주소를 쓸 수 없다'],
                ['~', '다시 DORA 부터']
            ]
        }
    ];

    /**
     * 호스트에서 스위치 선을 거쳐 다른 호스트로 가는 꺾인 길.
     *
     * @param a 출발 호스트
     * @param b 도착 호스트
     * @param tap 호스트 바닥 y
     * @param barY 스위치 선의 y
     * @returns 꺾이는 점 목록 [[x, y], …]
     */
    function route(a, b, tap, barY) {
        return [[a.cx, tap], [a.cx, barY], [b.cx, barY], [b.cx, tap]];
    }

    /**
     * 꺾인 길에서 길이 비율 f 에 해당하는 점.
     *
     * @param pts 꺾이는 점 목록 [[x, y], …]
     * @param f 길 전체에서의 비율 0~1
     * @returns 그 자리의 점 { x, y }
     */
    function at(pts, f) {
        var lens = [], total = 0, i;
        for (i = 0; i < pts.length - 1; i++) {
            lens.push(Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]));
            total += lens[i];
        }
        var want = total * f;
        for (i = 0; i < lens.length; i++) {
            if (want <= lens[i] || i === lens.length - 1) {
                var r = lens[i] ? Math.min(1, want / lens[i]) : 0;
                return {
                    x: pts[i][0] + (pts[i + 1][0] - pts[i][0]) * r,
                    y: pts[i][1] + (pts[i + 1][1] - pts[i][1]) * r
                };
            }
            want -= lens[i];
        }
        return { x: pts[0][0], y: pts[0][1] };
    }

    /**
     * 임대 시각(시간 단위)이 놓이는 가로 좌표.
     *
     * @param h 임대 시작 뒤 경과 시간
     * @returns x 좌표
     */
    function leaseX(h) {
        return LEASE_X0 + (LEASE_X1 - LEASE_X0) * h / LEASE_H;
    }

    /**
     * 클라이언트가 받은 설정을 2열 칸에 적는다. 칸 폭은 가장 긴 줄에 맞춘다.
     *
     * @param svg 그릴 부모 요소
     * @param step 지금 단계
     * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
     * @param k 그리기 도구 묶음(kit)
     * @param y0 제목 줄의 y
     * @param lh 줄 높이
     */
    function drawConfig(svg, step, t, k, y0, lh) {
        var colW = 0, gap = lh;
        CONFIG.forEach(function (c) {
            colW = Math.max(colW, k.textW(c, 8.5));
        });
        var x0 = -(colW * 2 + gap) / 2;
        k.cell(svg, {
            x: x0 - gap * 0.5, y: y0 - lh * 0.65, w: colW * 2 + gap * 2, h: lh * 4.3, r: 6,
            tone: 'ok', state: step.spot ? 'now' : 'done'
        });
        var head = k.text(svg, {
            x: x0, y: y0, anchor: 'start', text: '클라이언트가 받은 설정', size: 8.5, bold: true
        });
        if (step.spot) k.mark(head, 'label');
        for (var i = 0; i < step.cfg; i++) {
            k.text(svg, {
                x: x0 + (i % 2) * (colW + gap), y: y0 + lh * (1.2 + Math.floor(i / 2) * 1.05),
                anchor: 'start',
                text: CONFIG[i], size: 8.5, tone: 'ok',
                op: k.ez(k.seg(t, 0.1 + i * 0.1, 0.4 + i * 0.1))
            });
        }
    }

    /**
     * 임대 시간 막대와 T1 · T2 · 만료 표시를 그린다.
     *
     * @param svg 그릴 부모 요소
     * @param step 지금 단계
     * @param k 그리기 도구 묶음(kit)
     * @param y 막대의 y
     * @param lh 줄 높이
     * @param em 글자 한 칸 폭
     */
    function drawLease(svg, step, k, y, lh, em) {
        var tone = ['ok', 'ok', 'accent', 'warn'][step.lease];
        k.text(svg, {
            x: LEASE_X0, y: y - lh * 1.1, anchor: 'start', text: '임대 시간 8시간', size: 8.5, bold: true,
            dim: true
        });
        k.cell(svg, {
            x: LEASE_X0, y: y - 6, w: leaseX(4) - LEASE_X0, h: 12, r: 4, tone: 'ok',
            state: step.lease === 1 ? 'now' : 'done'
        });
        k.cell(svg, {
            x: leaseX(4), y: y - 6, w: leaseX(7) - leaseX(4), h: 12, r: 4, tone: 'accent',
            state: step.lease === 2 ? 'now' : (step.lease === 3 ? 'done' : 'idle')
        });
        k.cell(svg, {
            x: leaseX(7), y: y - 6, w: LEASE_X1 - leaseX(7), h: 12, r: 4, tone: 'warn',
            state: step.lease === 3 ? 'now' : 'idle'
        });
        [[4, 'T1 4시간'], [7, 'T2 7시간']].forEach(function (m) {
            k.text(svg, {
                x: leaseX(m[0]), y: y + lh * 1.05, text: m[1], size: 9,
                dim: step.lease < 2 || m[0] > 4 && step.lease < 3
            });
        });
        k.text(svg, {
            x: LEASE_X1 + em * 0.6, y: y, anchor: 'start', text: '만료', size: 9, dim: step.lease < 3
        });
        var hx = step.lease === 1 ? leaseX(0) : (step.lease === 2 ? leaseX(4) : leaseX(8));
        k.circle(svg, { cx: hx, cy: y, r: 6, tone: tone, w: 2 });
        if (step.spot === 'lease') k.fx(svg, {
            cx: leaseX(4), cy: y, r: 18, kind: 'pop', tone: 'accent'
        });
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: 'DHCP',
        pad: 16,
        aspect: 1.2,
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'warn', text: '브로드캐스트 (모두에게)' },
            { tone: 'accent', text: '유니캐스트 (한 대에게)' },
            { tone: 'ok', text: 'DHCP 서버와 확정' }
        ],

        /**
         * 스위치에 매달린 클라이언트 · 다른 호스트 · DHCP 서버와 오가는 DORA 메시지를 그린다.
         * 받은 설정 목록과 임대 시간 막대(T1 · T2 · 만료)는 아래쪽에 보인다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            var live = step.flow && step.flow.length > 0;
            var em = k.textW('가', 9), lh = em * 1.5;
            var hw = Math.max(64, k.textW('다른 호스트', 10) / 2 * 1.12 + 14);
            var body = HH + em * 1.15 + 4;
            var tap = CY + HH + body;
            var barY = tap + lh * 1.7;
            var capY = barY + lh * 1.2, frameY = capY + lh * 1.3;
            var cfgY = frameY + lh * 2.1;
            var leaseY = cfgY + lh * 5.6;

            Object.keys(NODES).forEach(function (key) {
                var n = NODES[key];
                k.line(svg, {
                    x1: n.cx, y1: tap, x2: n.cx, y2: barY, tone: 'calm', w: 1.4, dash: '5 5',
                    op: 0.34
                });
            });
            k.cell(svg, {
                x: BAR_X0, y: barY - 6, w: BAR_X1 - BAR_X0, h: 12, r: 4,
                tone: 'calm', state: live ? 'now' : 'idle'
            });
            k.text(svg, {
                x: BAR_X1 + 10, y: barY, anchor: 'start', text: 'SWITCH', size: 9.5, bold: true,
                tone: 'calm'
            });

            Object.keys(NODES).forEach(function (key) {
                var n = NODES[key];
                var state = step.now.indexOf(key) >= 0 ? 'now'
                    : (step.done.indexOf(key) >= 0 ? 'done' : 'idle');
                var rise = state === 'now' ? 8 * k.back(k.seg(t, 0.1, 0.8)) : 0;
                k.box(svg, {
                    cx: n.cx, cy: CY, hw: hw, hh: HH, body: body, tone: n.tone, state: state,
                    rise: rise
                });
                k.text(svg, {
                    x: n.cx, y: CY - rise + HH + body / 2 + 1, text: n.name, size: 10, bold: true,
                    dim: state === 'idle'
                });
                var b = step.badge[key];
                if (b) {
                    var badge = k.text(svg, {
                        x: n.cx, y: CY - HH - em * 1.4 - rise, text: b, size: 8.5, bold: true,
                        tone: n.tone, plate: true
                    });
                    if (!prev || !prev.badge || prev.badge[key] !== b) k.mark(badge, 'label');
                }
            });
            k.text(svg, {
                x: NODES.C.cx + em * 0.5, y: (tap + barY) / 2, anchor: 'start', text: step.ip,
                size: 8.5, bold: true,
                tone: step.ip === '0.0.0.0' ? 'calm' : 'ok'
            });

            (step.flow || []).forEach(function (f) {
                if (t < f.a) return;
                var from = NODES[f.from];
                var p = k.ez(k.seg(t, f.a, f.b));
                f.to.forEach(function (key) {
                    var pts = route(from, NODES[key], tap, barY);
                    for (var j = 0; j < pts.length - 1; j++) {
                        k.link(svg, {
                            x1: pts[j][0], y1: pts[j][1], x2: pts[j + 1][0], y2: pts[j + 1][1],
                            tone: f.tone, w: 2.4, op: 0.8, head: 9,
                            arrow: j === pts.length - 2 ? 'end' : 'none'
                        });
                    }
                    var q = at(pts, p);
                    k.circle(svg, { cx: q.x, cy: q.y, r: 7.5, tone: f.tone, w: 2 });
                    k.circle(svg, {
                        cx: q.x - 2, cy: q.y - 2.4, r: 2, fill: 'var(--lift)', op: 0.55
                    });
                });
            });

            k.mark(k.text(svg, {
                x: 0, y: capY, text: step.cap, size: 9.5, bold: true,
                tone: live ? step.flow[0].tone : 'calm'
            }), 'label');
            if (step.frame) k.text(svg, {
                x: 0, y: frameY, text: step.frame, size: 8.5, dim: true, wrap: FRAME_WRAP
            });

            if (step.cfg) drawConfig(svg, step, t, k, cfgY, lh);
            if (step.lease) drawLease(svg, step, k, leaseY, lh, em);
        }
    });
})();