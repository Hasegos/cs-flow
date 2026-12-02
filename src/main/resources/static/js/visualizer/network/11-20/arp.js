/**
 * ARP — 2.5D 시각화
 *
 * 같은 LAN 의 호스트 넷을 스위치에 매달고, 브로드캐스트 요청과 유니캐스트 응답이
 * 스위치 선을 따라 오가며 A 의 ARP 캐시가 채워지는 과정을 보인다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var HW = 56, HH = 26, BODY = 30;
    var CY = -50, TAP = CY + HH + BODY, BAR_Y = 84;
    var BAR_X0 = -300, BAR_X1 = 300;
    var CACHE_X = -320, CACHE_Y = 216;

    var NODES = {
        A: { name: 'A', ip: '.10', tone: 'accent', cx: -240 },
        B: { name: 'B', ip: '.20', tone: 'ok', cx: -80 },
        C: { name: 'C', ip: '.30', tone: 'calm', cx: 80 },
        R: { name: '라우터', ip: '.1', tone: 'calm', cx: 240 }
    };

    var B_ROW = '192.168.0.20 → 02:00:00:00:00:0b';

    var GOALS = [
        'IP 주소만 알 때 MAC 주소가 왜 필요한지',
        '요청은 브로드캐스트, 응답은 유니캐스트로 오가는 이유',
        '알아낸 대응을 ARP 캐시에 저장해 다음부터 재사용하는 것',
        '목적지가 다른 네트워크면 게이트웨이의 MAC 을 묻는다는 것'
    ];

    var STEPS = [
        {
            key: 'need', name: '필요', kind: '원리', goal: 0,
            title: 'B 의 IP 는 알지만 MAC 은 모릅니다',
            body: '같은 네트워크 <code>192.168.0.0/24</code> 의 A 가 B 에 데이터를 보내려 합니다. 같은 LAN 안에서는 '
                + '프레임을 MAC 주소로 전달하므로 B 의 MAC 주소가 필요합니다. A 가 아는 것은 B 의 IP 뿐입니다.',
            now: ['A'], done: [], badge: { A: '보낼 데이터 있음' }, cap: '목적지 IP 192.168.0.20 의 MAC 은?',
            frame: '', cache: [],
            hud: [
                ['A 의 캐시', '비어 있음', ''],
                ['보낸 프레임', '0 개', ''],
                ['아는 MAC', '없음', 'warn']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: 'ARP 는 같은 네트워크 안에서 IP 주소에 대응하는 MAC 주소를 알아내는 프로토콜입니다.'
            },
            wide: true
        },
        {
            key: 'miss', name: '캐시 확인', kind: '원리', goal: 0,
            title: '먼저 자기 캐시를 봅니다',
            body: 'A 가 ARP 캐시에서 <code>192.168.0.20</code> 을 찾지만 항목이 없습니다(캐시 미스). '
                + '그래서 네트워크에 직접 물어봐야 합니다.',
            now: ['A'], done: [], badge: { A: '캐시 확인' }, spot: 'cache', cap: '캐시에 항목 없음', frame: '',
            cache: [],
            hud: [
                ['A 의 캐시', '미스', 'warn'],
                ['보낸 프레임', '0 개', ''],
                ['아는 MAC', '없음', 'warn']
            ],
            deltas: [
                ['-', '192.168.0.20 항목이 캐시에 없다']
            ]
        },
        {
            key: 'request', name: '요청', kind: '원리', goal: 1,
            title: '요청은 모두에게 외칩니다',
            body: 'A 가 "<code>192.168.0.20</code> 을 가진 장치는 MAC 을 알려 달라"는 ARP 요청을 브로드캐스트합니다. '
                + '목적지 MAC 이 <code>ff:ff:ff:ff:ff:ff</code> 이라 같은 LAN 의 모든 호스트가 받습니다.',
            now: ['A'], done: ['B', 'C', 'R'], badge: { A: '요청 보냄' },
            flow: { from: 'A', to: ['B', 'C', 'R'], tone: 'warn' },
            cap: 'ARP 요청 (브로드캐스트)', frame: 'dst ff:ff:ff:ff:ff:ff', cache: [],
            hud: [
                ['A 의 캐시', '비어 있음', ''],
                ['보낸 프레임', '1 개', ''],
                ['받는 쪽', '3 대', 'warn']
            ],
            deltas: [
                ['+', 'ARP 요청 브로드캐스트 1 개']
            ]
        },
        {
            key: 'match', name: '일치', kind: '원리', goal: 1,
            title: 'IP 가 자기 것인 B 만 반응합니다',
            body: '요청은 모든 호스트가 받지만, 대상 IP 가 자기 것이 아닌 C 와 라우터는 무시합니다. '
                + '자기 IP 인 B 만 반응하며, 요청에 든 A 의 IP-MAC 대응도 자기 캐시에 기록합니다.',
            now: ['B'], done: ['A'], badge: { B: 'IP 일치', C: '무시', R: '무시' }, fx: 'B',
            cap: '대상이 B 인 것만 응답', frame: '', cache: [],
            hud: [
                ['A 의 캐시', '비어 있음', ''],
                ['반응한 호스트', '1 대', 'good'],
                ['무시한 호스트', '2 대', '']
            ],
            deltas: [
                ['~', '반응: 3 대 → B 1 대']
            ]
        },
        {
            key: 'reply', name: '응답', kind: '원리', goal: 1,
            title: '응답은 A 에게만 보냅니다',
            body: 'B 가 자기 MAC 주소를 A 에게만 유니캐스트로 알려 줍니다. 요청에 A 의 MAC 이 들어 있어 '
                + 'B 는 A 를 직접 찾아 답할 수 있습니다.',
            now: ['A'], done: ['B'], badge: { B: '응답 보냄', A: '응답 받음' },
            flow: { from: 'B', to: ['A'], tone: 'accent' },
            cap: 'ARP 응답 (유니캐스트)', frame: 'dst 02:00:00:00:00:0a', cache: [],
            hud: [
                ['A 의 캐시', '비어 있음', ''],
                ['보낸 프레임', '2 개', ''],
                ['아는 MAC', 'B 의 MAC', 'good']
            ],
            deltas: [
                ['+', 'ARP 응답 유니캐스트 1 개']
            ]
        },
        {
            key: 'cache', name: '캐시 저장', kind: '원리', goal: 2,
            title: '알아낸 대응을 저장합니다',
            body: 'A 가 응답으로 알아낸 대응(<code>192.168.0.20 → 02:00:00:00:00:0b</code>)을 ARP 캐시에 저장합니다. '
                + '같은 IP 로 다시 보낼 때는 캐시를 쓰므로 ARP 요청이 필요 없습니다. 항목은 일정 시간 뒤 만료됩니다.',
            now: ['A'], done: ['B'], badge: { A: '캐시 저장' }, spot: 'cache', cap: '캐시에 대응 저장',
            frame: '', cache: [B_ROW], mark: true,
            hud: [
                ['A 의 캐시', '1 항목', 'good'],
                ['보낸 프레임', '2 개', ''],
                ['아는 MAC', 'B 의 MAC', 'good']
            ],
            deltas: [
                ['+', '캐시: 192.168.0.20 → 02:00:00:00:00:0b'],
                ['~', '항목은 일정 시간 뒤 만료']
            ]
        },
        {
            key: 'data', name: '전송', kind: '원리', goal: 3,
            title: '이제 B 에게 바로 보냅니다',
            body: 'A 가 B 의 MAC 으로 데이터 프레임을 유니캐스트합니다. 목적지가 다른 네트워크였다면 목적지가 아니라 '
                + '<b>게이트웨이(라우터)</b> 의 MAC 을 같은 방법으로 물었을 것입니다. MAC 은 한 구간마다, IP 는 끝까지 유지됩니다.',
            now: ['B', 'A'], done: [], badge: { A: '전송', B: '수신' },
            flow: { from: 'A', to: ['B'], tone: 'accent' },
            cap: '데이터 프레임 (유니캐스트)', frame: 'dst 02:00:00:00:00:0b', cache: [B_ROW],
            hud: [
                ['A 의 캐시', '1 항목', 'good'],
                ['보낸 프레임', '3 개', ''],
                ['ARP 요청', '이후 불필요', 'good']
            ],
            deltas: [
                ['+', '캐시 적중 — 요청 없이 전송'],
                ['-', '다른 네트워크면 게이트웨이의 MAC 을 묻는다']
            ],
            callout: {
                kind: 'tip',
                title: '알아두면 좋아요',
                body: '밖으로 나가는 패킷은 목적지 IP 가 아니라 기본 게이트웨이의 MAC 을 ARP 로 알아내 보냅니다.'
            }
        }
    ];

    /**
     * 호스트에서 스위치 선을 거쳐 다른 호스트로 가는 꺾인 길.
     *
     * @param a 출발 호스트
     * @param b 도착 호스트
     * @returns 꺾이는 점 목록 [[x, y], …]
     */
    function route(a, b) {
        return [[a.cx, TAP], [a.cx, BAR_Y], [b.cx, BAR_Y], [b.cx, TAP]];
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
        title: 'ARP',
        pad: 16,
        aspect: 1.62,
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'warn', text: '브로드캐스트 (모두에게)' },
            { tone: 'accent', text: '유니캐스트 (한 대에게)' },
            { tone: 'ok', text: '찾는 대상 호스트' }
        ],

        /**
         * 스위치에 매달린 호스트 A · B · C · 라우터와 A 의 ARP 캐시를 그린다.
         * 요청은 스위치를 지나 여러 호스트로, 응답과 데이터는 한 호스트로 가는 패킷으로 보인다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            Object.keys(NODES).forEach(function (key) {
                var n = NODES[key];
                k.line(svg, {
                    x1: n.cx, y1: TAP, x2: n.cx, y2: BAR_Y, tone: 'calm', w: 1.4, dash: '5 5',
                    op: 0.34
                });
            });
            k.cell(svg, {
                x: BAR_X0, y: BAR_Y - 6, w: BAR_X1 - BAR_X0, h: 12, r: 4,
                tone: 'calm', state: step.flow ? 'now' : 'idle'
            });
            k.text(svg, {
                x: BAR_X0, y: BAR_Y + 26, anchor: 'start', text: 'SWITCH  192.168.0.0/24',
                size: 9.5, bold: true, tone: 'calm'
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
                    x: n.cx, y: CY - rise + k.u(11), text: n.name, size: 10.5, bold: true,
                    dim: state === 'idle'
                });
                var b = step.badge[key];
                if (b) {
                    var badge = k.text(svg, {
                        x: n.cx, y: CY - HH - 36 - rise, text: b, size: 9.5, bold: true,
                        tone: state === 'idle' ? 'calm' : n.tone, plate: true
                    });
                    if (!prev || !prev.badge || prev.badge[key] !== b) k.mark(badge, 'label');
                }
            });

            if (step.flow) {
                var from = NODES[step.flow.from];
                var p = k.ez(k.seg(t, 0.05, 0.75));
                step.flow.to.forEach(function (key) {
                    var pts = route(from, NODES[key]);
                    for (var j = 0; j < pts.length - 1; j++) {
                        k.link(svg, {
                            x1: pts[j][0], y1: pts[j][1], x2: pts[j + 1][0], y2: pts[j + 1][1],
                            tone: step.flow.tone, w: 2.4, op: 0.8, head: 9,
                            arrow: j === pts.length - 2 ? 'end' : 'none'
                        });
                    }
                    var q = at(pts, p);
                    k.circle(svg, { cx: q.x, cy: q.y, r: 7.5, tone: step.flow.tone, w: 2 });
                    k.circle(svg, {
                        cx: q.x - 2, cy: q.y - 2.4, r: 2, fill: 'var(--lift)', op: 0.55
                    });
                });
            }

            Object.keys(NODES).forEach(function (key) {
                var n = NODES[key];
                var idle = step.now.indexOf(key) < 0 && step.done.indexOf(key) < 0;
                k.text(svg, { x: n.cx, y: TAP + 34, text: n.ip, size: 9, dim: idle, plate: true });
            });

            var cap = k.text(svg, {
                x: 0, y: BAR_Y + 62, text: step.cap, size: 9.5, bold: true,
                tone: step.flow ? step.flow.tone : 'calm'
            });
            if (step.frame) k.text(svg, {
                x: 0, y: BAR_Y + 94, text: step.frame, size: 9.5, dim: true
            });
            k.mark(cap, 'label');

            k.text(svg, {
                x: CACHE_X, y: CACHE_Y, anchor: 'start', text: 'A 의 ARP 캐시 (IP → MAC)', size: 9.5,
                bold: true, dim: true
            });
            if (!step.cache.length) {
                k.text(svg, {
                    x: CACHE_X, y: CACHE_Y + 30, anchor: 'start', text: '(비어 있음)', size: 9.5,
                    dim: true
                });
            }
            step.cache.forEach(function (row, i) {
                var node = k.text(svg, {
                    x: CACHE_X, y: CACHE_Y + 30 + i * 30, anchor: 'start', text: row,
                    size: 9.5, bold: true, tone: 'ok', op: k.ez(k.seg(t, 0.3, 0.8))
                });
                if (step.mark) k.mark(node, 'label');
            });
            if (step.spot === 'cache') {
                k.fx(svg, {
                    cx: CACHE_X + 90, cy: CACHE_Y + 15, r: 44, kind: 'spot', tone: 'warn'
                });
            }
            if (step.fx) {
                var fn = NODES[step.fx];
                k.fx(svg, { cx: fn.cx, cy: CY, r: 18, kind: 'pop', tone: 'ok' });
            }
        }
    });
})();