/**
 * 멀티캐스트와 브로드캐스트 — 2.5D 시각화
 *
 * 송신자 하나와 호스트 다섯을 스위치에 매달고, 같은 데이터를 유니캐스트 · 브로드캐스트 · 멀티캐스트로
 * 보낼 때 송신 횟수와 받는 호스트가 어떻게 달라지는지, IGMP 가입이 그 범위를 정하는 모습을 보인다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var SND_CY = -160, SND_BOT = SND_CY + 26 + 28;
    var BAR_Y = -40, BAR_X0 = -290, BAR_X1 = 290;
    var HOST_CY = 50, HOST_TOP = HOST_CY - 18, HOST_BOT = HOST_CY + 18 + 24;
    var CAP_Y = 195, ROW_GAP = 46;
    var GROUP = '239.1.2.3';
    var HOSTS = ['H1', 'H2', 'H3', 'H4', 'H5'];
    var HOST_X = { H1: -240, H2: -120, H3: 0, H4: 120, H5: 240 };
    var WANT = { H1: true, H2: false, H3: true, H4: false, H5: true };

    var ADDRS = [
        ['유니캐스트', '192.168.1.10'],
        ['브로드캐스트', '192.168.1.255'],
        ['멀티캐스트', '224.0.0.0 ~ 239.255.255.255'],
        ['그룹 MAC', GROUP + ' → 01:00:5e:01:02:03']
    ];

    var GOALS = [
        '유니캐스트가 수신자 수만큼 송신해야 하는 부담',
        '브로드캐스트가 원치 않는 호스트까지 받게 하는 낭비',
        '멀티캐스트가 가입한 호스트에게만 한 번에 보내는 방식',
        'IGMP 가입과 스누핑이 전달 범위를 정하는 것'
    ];

    var STEPS = [
        {
            key: 'intro', name: '개요', kind: '원리', goal: 0,
            title: '같은 데이터를 누구에게 보낼까',
            body: '송신자가 같은 데이터를 보낼 때 받는 쪽이 누구인지에 따라 유니캐스트, 브로드캐스트, 멀티캐스트로 나뉩니다. '
                + '같은 네트워크의 호스트 5 대(H1~H5) 가운데 <code>H1, H3, H5</code> 가 이 데이터를 원하는 상황입니다.',
            now: ['SND'], done: [], sends: [], recv: {}, badge: { H1: '원함', H3: '원함', H5: '원함' },
            cap: '원하는 호스트: H1 · H3 · H5', frame: '', table: 0, member: null,
            hud: [
                ['송신 횟수', '0 번', ''],
                ['받은 호스트', '0 대', ''],
                ['원하는 호스트', '3 대', '']
            ],
            wide: true
        },
        {
            key: 'unicast', name: '유니캐스트', kind: '트레이드오프', goal: 0,
            title: '수신자마다 한 번씩 보냅니다',
            body: '유니캐스트는 송신자와 수신자가 1:1 로 통신합니다. 같은 데이터를 원하는 호스트가 3 대이면 데이터를 '
                + '<code>3 번</code> 보내야 합니다. 수신자가 늘수록 송신자의 부담과 네트워크 사용량이 비례해서 늘어납니다.',
            now: ['H1', 'H3', 'H5'], done: ['SND'],
            sends: [{ to: ['H1'], tone: 'accent', a: 0, b: 0.4 }, {
                to: ['H3'], tone: 'accent', a: 0.3, b: 0.7
            },
                    { to: ['H5'], tone: 'accent', a: 0.6, b: 1 }],
            recv: { H1: 'ok', H3: 'ok', H5: 'ok' }, badge: { H1: '받음', H3: '받음', H5: '받음' },
            cap: '유니캐스트 — 같은 데이터를 3 번 송신', frame: '받는 호스트 3 대, 송신 3 번', table: 0, member: null,
            hud: [
                ['송신 횟수', '3 번', 'bad'],
                ['받은 호스트', '3 대', ''],
                ['낭비', '없음', 'good']
            ],
            deltas: [
                ['-', '송신 횟수가 수신자 수와 같다']
            ]
        },
        {
            key: 'broadcast', name: '브로드캐스트', kind: '함정', goal: 1,
            title: '한 번 보내지만 모두가 받습니다',
            body: '브로드캐스트는 같은 네트워크(브로드캐스트 도메인)의 모든 호스트에게 한 번에 보냅니다. 송신은 1 번이지만 원하지 않는 <code>H2, '
                + 'H4</code> 도 패킷을 받아 처리한 뒤 버려야 합니다. ARP 요청과 DHCP Discover 가 이 방식입니다.',
            now: ['H2', 'H4'], done: ['SND', 'H1', 'H3', 'H5'],
            sends: [{ to: HOSTS, tone: 'warn', a: 0.05, b: 0.8 }],
            recv: { H1: 'ok', H2: 'drop', H3: 'ok', H4: 'drop', H5: 'ok' },
            badge: { H1: '받음', H2: '받고 버림', H3: '받음', H4: '받고 버림', H5: '받음' },
            cap: '브로드캐스트 — 송신 1 번, 5 대가 받음', frame: '원하지 않는 H2 · H4 도 처리해야 한다', table: 0,
            member: null,
            hud: [
                ['송신 횟수', '1 번', 'good'],
                ['받은 호스트', '5 대', 'warn'],
                ['낭비', '2 대', 'bad']
            ],
            deltas: [
                ['~', '송신 3 번 → 1 번'],
                ['-', '원치 않는 호스트 2 대가 받음']
            ]
        },
        {
            key: 'multicast', name: '멀티캐스트', kind: '원리', goal: 2,
            title: '가입한 호스트에게만 한 번에 보냅니다',
            body: '멀티캐스트는 그룹 주소 <code>239.1.2.3</code> 으로 한 번 보내면 그 그룹에 가입한 호스트에게만 전달됩니다. '
                + '송신은 1 번이고 원하는 3 대만 받으므로 유니캐스트의 반복 전송과 브로드캐스트의 낭비를 모두 줄입니다.',
            now: ['H1', 'H3', 'H5'], done: ['SND'],
            sends: [{ to: ['H1', 'H3', 'H5'], tone: 'ok', a: 0.05, b: 0.8 }],
            recv: { H1: 'ok', H3: 'ok', H5: 'ok' }, badge: { H1: '가입', H3: '가입', H5: '가입' },
            cap: '멀티캐스트 — 송신 1 번, 가입자 3 대만 받음', frame: '그룹 ' + GROUP, table: 0, member: null,
            hud: [
                ['송신 횟수', '1 번', 'good'],
                ['받은 호스트', '3 대', 'good'],
                ['낭비', '없음', 'good']
            ],
            deltas: [
                ['~', '낭비: 2 대 → 0 대'],
                ['+', '송신 1 번으로 원하는 호스트만']
            ]
        },
        {
            key: 'address', name: '주소', kind: '원리', goal: 2,
            title: '전송 방식마다 목적지 주소가 다릅니다',
            body: '브로드캐스트는 서브넷의 호스트 비트를 모두 1 로 채운 주소(<code>192.168.1.255</code>)로 보냅니다. 멀티캐스트는 '
                + '<code>224.0.0.0</code> ~ <code>239.255.255.255</code> 가 그룹 주소이고, 이더넷에서는 MAC '
                + '<code>01:00:5e</code> 로 시작하는 주소에 대응시킵니다. 서로 다른 그룹 주소 32 개가 같은 MAC 을 쓸 수 있어 IP '
                + '계층에서 한 번 더 걸러야 합니다.',
            now: ['SND'], done: ['H1', 'H3', 'H5'], sends: [], recv: {}, badge: {},
            cap: '목적지 주소의 종류', frame: '', table: 4, member: null,
            hud: [
                ['그룹 주소', GROUP, ''],
                ['멀티캐스트 MAC', '01:00:5e:01:02:03', ''],
                ['IPv6', '브로드캐스트 없음', '']
            ],
            deltas: [
                ['+', '그룹 주소 하위 23 비트가 MAC 으로'],
                ['-', 'IPv6 에는 브로드캐스트가 없다']
            ]
        },
        {
            key: 'join', name: '그룹 가입', kind: '원리', goal: 3,
            title: '호스트가 IGMP 로 가입을 알립니다',
            body: '멀티캐스트는 수신자가 그룹에 가입해야 데이터를 받습니다. IPv4 에서는 IGMP 로 가입과 탈퇴를 알립니다. '
                + 'H1 · H3 · H5 가 멤버십 보고를 보내면 라우터와 스위치가 가입자를 기억합니다. IPv6 에서는 같은 역할을 MLD 가 합니다.',
            now: ['H1', 'H3', 'H5'], done: [],
            sends: [{ from: 'H1', tone: 'accent', a: 0, b: 0.5 }, {
                from: 'H3', tone: 'accent', a: 0.2, b: 0.7
            },
                    { from: 'H5', tone: 'accent', a: 0.4, b: 0.9 }],
            recv: { H1: 'ok', H3: 'ok', H5: 'ok' },
            badge: { H1: '가입 보고', H3: '가입 보고', H5: '가입 보고' },
            cap: 'IGMP 멤버십 보고 — 그룹 ' + GROUP, frame: '', table: 0, member: ['H1', 'H3', 'H5'],
            hud: [
                ['가입자', 'H1 · H3 · H5', 'good'],
                ['프로토콜', 'IGMP', ''],
                ['그룹', GROUP, '']
            ],
            deltas: [
                ['+', '스위치가 가입자 포트를 기억 (IGMP 스누핑)']
            ]
        },
        {
            key: 'leave', name: '탈퇴', kind: '원리', goal: 3,
            title: '탈퇴하면 그 호스트로는 가지 않습니다',
            body: 'H3 이 그룹에서 탈퇴하면 가입자 목록에서 빠지고, 이후 멀티캐스트 데이터는 H1 과 H5 에게만 갑니다. '
                + 'IGMP 스누핑이 없는 스위치는 이 프레임을 모든 포트로 내보내 가입하지 않은 호스트에도 전달합니다.',
            now: ['H3'], done: ['H1', 'H5'],
            sends: [{ to: ['H1', 'H5'], tone: 'ok', a: 0.05, b: 0.8 }],
            recv: { H1: 'ok', H5: 'ok' }, badge: { H1: '받음', H3: '탈퇴', H5: '받음' },
            cap: '멀티캐스트 — 가입자 H1 · H5 에게만', frame: 'H3 탈퇴 → 포트 제외', table: 0, member: ['H1', 'H5'],
            leave: 'H3',
            hud: [
                ['가입자', 'H1 · H5', 'good'],
                ['받은 호스트', '2 대', 'good'],
                ['탈퇴', 'H3', 'warn']
            ],
            deltas: [
                ['-', '가입자: 3 대 → 2 대']
            ]
        },
        {
            key: 'summary', name: '정리', kind: '원리', goal: 3,
            title: '송신 횟수와 낭비를 함께 줄입니다',
            body: '정리 — 원하는 수신자가 3 대일 때 유니캐스트는 송신 3 번, 브로드캐스트는 송신 1 번이지만 5 대 모두 받고, 멀티캐스트는 '
                + '송신 1 번에 원하는 3 대만 받습니다. IGMP 가 가입과 탈퇴를 알리고 스위치가 그 범위를 실제 포트에 반영합니다.',
            now: [], done: ['SND', 'H1', 'H3', 'H5'], sends: [],
            recv: { H1: 'ok', H3: 'ok', H5: 'ok' }, badge: {},
            cap: '유니 송신 3 · 브로드 수신 5 · 멀티 송신 1 수신 3', frame: '', table: 0, member: null,
            hud: [
                ['유니캐스트', '송신 3 번', 'bad'],
                ['브로드캐스트', '받은 5 대', 'warn'],
                ['멀티캐스트', '송신 1 · 수신 3', 'good']
            ],
            deltas: [
                ['+', '가입한 호스트에게만 한 번에']
            ]
        }
    ];

    /**
     * 송신자나 호스트에서 스위치를 거쳐 호스트로 가는 꺾인 길.
     *
     * @param from 출발 호스트 이름. 없으면 송신자
     * @param to 도착 호스트 이름. 없으면 스위치까지만
     * @returns 꺾이는 점 목록 [[x, y], …]
     */
    function route(from, to) {
        if (from) return [[HOST_X[from], HOST_TOP], [HOST_X[from], BAR_Y]];
        return [[0, SND_BOT], [0, BAR_Y], [HOST_X[to], BAR_Y], [HOST_X[to], HOST_TOP]];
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

    window.CsFlow.viz25.stage({
        mount: mount,
        title: '멀티캐스트와 브로드캐스트',
        pad: 16,
        aspect: 1.3,
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'accent', text: '유니캐스트 (한 대에게)' },
            { tone: 'warn', text: '브로드캐스트 (모두에게)' },
            { tone: 'ok', text: '멀티캐스트 (가입자에게)' }
        ],

        /**
         * 송신자 상자와 스위치, 호스트 다섯 상자를 그리고 방식별 패킷 사본이 가는 길을 보인다.
         * 원하지 않는데 받은 호스트는 노랗게, 주소 단계에서는 아래에 주소 표를 보인다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            k.line(svg, {
                x1: 0, y1: SND_BOT, x2: 0, y2: BAR_Y, tone: 'calm', w: 1.4, dash: '5 5', op: 0.34
            });
            HOSTS.forEach(function (h) {
                k.line(svg, {
                    x1: HOST_X[h], y1: BAR_Y, x2: HOST_X[h], y2: HOST_TOP, tone: 'calm', w: 1.4,
                    dash: '5 5', op: 0.34
                });
            });
            k.cell(svg, {
                x: BAR_X0, y: BAR_Y - 6, w: BAR_X1 - BAR_X0, h: 12, r: 4,
                tone: 'calm', state: step.sends.length ? 'now' : 'idle'
            });
            k.text(svg, {
                x: BAR_X0, y: BAR_Y - 34, anchor: 'start', text: 'SWITCH', size: 10, bold: true,
                tone: 'calm'
            });

            var sState = step.now.indexOf('SND') >= 0 ? 'now'
                : (step.done.indexOf('SND') >= 0 ? 'done' : 'idle');
            var sRise = sState === 'now' ? 8 * k.back(k.seg(t, 0.1, 0.8)) : 0;
            k.box(svg, {
                cx: 0, cy: SND_CY, hw: 70, hh: 26, body: 28, tone: 'accent', state: sState,
                rise: sRise
            });
            k.text(svg, {
                x: 0, y: SND_CY - sRise + k.u(11), text: '송신자', size: 10.5, bold: true,
                dim: sState === 'idle'
            });

            HOSTS.forEach(function (h) {
                var state = step.now.indexOf(h) >= 0 ? 'now'
                    : (step.done.indexOf(h) >= 0 ? 'done' : 'idle');
                var rise = state === 'now' ? 8 * k.back(k.seg(t, 0.1, 0.8)) : 0;
                var wanted = WANT[h] && h !== step.leave;
                var tone = step.recv[h] === 'drop' ? 'warn' : (wanted ? 'ok' : 'calm');
                k.box(svg, {
                    cx: HOST_X[h], cy: HOST_CY, hw: 40, hh: 18, body: 24, tone: tone, state: state,
                    rise: rise
                });
                k.text(svg, {
                    x: HOST_X[h], y: HOST_CY - rise + k.u(9), text: h, size: 10.5, bold: true,
                    dim: state === 'idle'
                });
                var b = step.badge[h];
                if (b) {
                    var badge = k.text(svg, {
                        x: HOST_X[h], y: HOST_BOT + 43, text: b, size: 10, bold: true,
                        tone: tone, plate: true
                    });
                    if (!prev || !prev.badge || prev.badge[h] !== b) k.mark(badge, 'label');
                }
            });

            step.sends.forEach(function (s) {
                if (t < s.a) return;
                var p = k.ez(k.seg(t, s.a, s.b));
                var list = s.to || [null];
                list.forEach(function (to) {
                    var pts = route(s.from, to);
                    for (var j = 0; j < pts.length - 1; j++) {
                        k.link(svg, {
                            x1: pts[j][0], y1: pts[j][1], x2: pts[j + 1][0], y2: pts[j + 1][1],
                            tone: s.tone, w: 2.4, op: 0.8, head: 9,
                            arrow: j === pts.length - 2 && to ? 'end' : 'none'
                        });
                    }
                    var q = at(pts, p);
                    k.circle(svg, { cx: q.x, cy: q.y, r: 7.5, tone: s.tone, w: 2 });
                    k.circle(svg, {
                        cx: q.x - 2, cy: q.y - 2.4, r: 2, fill: 'var(--lift)', op: 0.55
                    });
                });
            });

            if (step.member) {
                k.mark(k.text(svg, {
                    x: BAR_X1, y: BAR_Y - 34, anchor: 'end',
                    text: 'IGMP 가입자  ' + step.member.join(' · '),
                    size: 10, bold: true, tone: 'ok', plate: true
                }), 'label');
            }

            k.mark(k.text(svg, { x: 0, y: CAP_Y, text: step.cap, size: 10, bold: true }), 'label');
            if (step.frame) k.text(svg, {
                x: 0, y: CAP_Y + 34, text: step.frame, size: 10, dim: true
            });

            var colW = [0, 1].map(function (c) {
                return 24 + Math.max.apply(null, ADDRS.map(function (a) {
                    return k.textW(a[c], 10);
                }));
            });
            var tableW = colW[0] + colW[1], tableX = -tableW / 2;
            for (var i = 0; i < step.table; i++) {
                var y = CAP_Y + 46 + i * ROW_GAP;
                var last = i === step.table - 1;
                k.cell(svg, {
                    x: tableX, y: y - 20, w: tableW, h: 40, r: 4, tone: last ? 'ok' : 'calm',
                    state: last ? 'now' : 'done'
                });
                k.text(svg, {
                    x: tableX + 12, y: y, anchor: 'start', text: ADDRS[i][0], size: 10, bold: true
                });
                var val = k.text(svg, {
                    x: tableX + colW[0] + 6, y: y, anchor: 'start', text: ADDRS[i][1], size: 10
                });
                if (last) k.mark(val, 'label');
            }
        }
    });
})();