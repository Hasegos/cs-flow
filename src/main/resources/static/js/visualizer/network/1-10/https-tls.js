/**
 * HTTPS · TLS 1.3 — 2.5D 시각화
 *
 * 클라이언트와 서버 사이에 CA 를 위에 두고, TCP 연결 → TLS 핸드셰이크 → 암호화된 HTTP 순으로 흐른다.
 * 위쪽 칩이 지금 어느 단계인지 보이고, 두 블록 아래 칸에 세션 키가 만들어지는 때를 표시한다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var HH = 28, BODY = 40;
    var LINK_DY = 20;

    var NODES = {
        CLIENT: {
            name: 'CLIENT', note: 'Browser', tone: 'accent', icon: 'chip', cx: -165, cy: 40, hw: 56
        },
        SERVER: {
            name: 'SERVER', note: 'example.com', tone: 'ok', icon: 'disk', cx: 165, cy: 40, hw: 56
        },
        CA: {
            name: 'CA', note: '인증 기관', tone: 'warn', icon: 'stack', cx: 0, cy: -110, hw: 46
        }
    };

    var LINKS = [
        ['CLIENT', 'SERVER'],
        ['CLIENT', 'CA']
    ];

    var PHASES = ['TCP', 'TLS 핸드셰이크', 'HTTP'];

    var GOALS = [
        'TLS 가 TCP 연결 위에서 시작된다는 순서',
        'Hello 두 번으로 양쪽이 같은 세션 키를 각자 계산하는 것',
        '인증서와 CA 로 서버가 진짜인지 확인하는 것',
        '핸드셰이크를 닫은 뒤 세션 키로 HTTP 를 암호화해 주고받는 것'
    ];

    var STEPS = [
        {
            key: 'init', name: '준비', kind: '원리', goal: 0,
            title: 'HTTPS 는 HTTP 를 TLS 로 감싼 것입니다',
            body: '브라우저가 <code>https://example.com</code> 에 접속합니다. TLS 는 TCP 위에서 돌기 때문에 '
                + 'TCP 연결을 먼저 맺고, 그 위에서 TLS 핸드셰이크를 한 뒤에야 HTTP 를 암호화해 보냅니다.',
            now: ['CLIENT', 'SERVER'], legs: [], phase: -1, keys: 0,
            hud: [
                ['지금', '접속 시작', ''],
                ['세션 키', '없음', ''],
                ['통신 내용', '—', '']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: 'TCP 가 길을 놓고, TLS 가 길 위의 내용을 암호로 감쌉니다.'
            },
            wide: true
        },
        {
            key: 'tcp', name: 'TCP 연결', kind: '원리', goal: 0,
            title: '먼저 TCP 3-way 핸드셰이크로 길을 엽니다',
            body: '443 번 포트로 <code>SYN</code> → <code>SYN+ACK</code> → <code>ACK</code> 를 주고받아 '
                + 'TCP 연결을 맺습니다. 이 단계에서는 아직 암호화가 없습니다.',
            now: ['SERVER'],
            legs: [
                ['CLIENT', 'SERVER', 'SYN', 'calm', 0, 0.25, ''],
                ['SERVER', 'CLIENT', 'SYN+ACK', 'calm', 0.33, 0.58, ''],
                ['CLIENT', 'SERVER', 'ACK', 'calm', 0.66, 0.9, '']
            ],
            phase: 0, keys: 0,
            hud: [
                ['지금', 'TCP 연결', ''],
                ['세션 키', '없음', ''],
                ['통신 내용', '평문', 'warn']
            ],
            deltas: [
                ['+', 'TCP 연결 수립 (1 왕복)']
            ]
        },
        {
            key: 'client_hello', name: 'ClientHello', kind: '원리', goal: 1,
            title: '클라이언트가 먼저 인사합니다',
            body: '<code>ClientHello</code> 에 지원하는 TLS 버전과 암호 스위트 목록, 클라이언트 난수, ECDHE 공개키 조각을 '
                + '담아 보냅니다. 이 메시지는 아직 평문입니다.',
            now: ['SERVER'],
            legs: [['CLIENT', 'SERVER', 'ClientHello', 'accent', 0, 0.8, 'TLS 1.3 · ECDHE 공개키']],
            phase: 1, keys: 0,
            hud: [
                ['지금', 'ClientHello', ''],
                ['세션 키', '없음', ''],
                ['통신 내용', '평문', 'warn']
            ],
            deltas: [
                ['+', '버전 · 암호 스위트 · 공개키를 제안']
            ]
        },
        {
            key: 'server_hello', name: 'ServerHello', kind: '원리', goal: 1,
            title: '서버가 하나를 고르면 세션 키가 만들어집니다',
            body: '서버가 암호 스위트 하나와 자신의 난수, ECDHE 공개키 조각을 돌려줍니다. 양쪽이 서로의 공개키 조각을 '
                + '갖게 되어 같은 <code>세션 키</code> 를 각자 계산할 수 있습니다. 키 자체는 오가지 않습니다.',
            now: ['CLIENT'],
            legs: [['SERVER', 'CLIENT', 'ServerHello', 'ok', 0, 0.8, '암호 스위트 · ECDHE 공개키']],
            phase: 1, keys: 1,
            hud: [
                ['지금', 'ServerHello', ''],
                ['세션 키', '양쪽 계산 완료', 'good'],
                ['통신 내용', '이후 암호화', 'good']
            ],
            deltas: [
                ['+', '세션 키: 없음 → 양쪽이 각자 계산'],
                ['+', '이후 핸드셰이크는 암호화']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: '비밀 키는 네트워크를 지나가지 않습니다. 공개키 조각만 오가고 키는 양쪽에서 계산됩니다.'
            }
        },
        {
            key: 'certificate', name: '인증서 검증', kind: '원리', goal: 2,
            title: '서버가 인증서를 보내고 CA 로 확인합니다',
            body: '서버가 인증서(공개키 + CA 서명)를 보냅니다. 클라이언트는 신뢰하는 CA 의 서명인지 체인을 따라 '
                + '확인해 이 서버가 진짜 <code>example.com</code> 인지 판단합니다.',
            now: ['CLIENT', 'CA'],
            legs: [
                ['SERVER', 'CLIENT', 'Certificate', 'ok', 0, 0.4, '서버 공개키 + CA 서명'],
                ['CLIENT', 'CA', 'CA 서명 검증', 'warn', 0.5, 0.9, '']
            ],
            phase: 1, keys: 1,
            hud: [
                ['지금', '인증서 검증', ''],
                ['세션 키', '양쪽 계산 완료', 'good'],
                ['서버 신원', '확인 중', 'warn']
            ],
            deltas: [
                ['+', '서버 신원을 CA 서명으로 확인']
            ],
            callout: {
                kind: 'warn',
                title: '주의',
                body: '암호화만으로는 가짜 서버를 못 막습니다. 인증서 검증이 빠지면 중간자 공격에 열립니다.'
            }
        },
        {
            key: 'finished', name: 'Finished', kind: '원리', goal: 3,
            title: '양쪽이 Finished 로 핸드셰이크를 닫습니다',
            body: '서버와 클라이언트가 지금까지의 핸드셰이크 전체에 대한 MAC 을 담은 <code>Finished</code> 를 서로 보내 '
                + '중간에 바뀐 것이 없는지 확인합니다. TLS 1.3 은 이렇게 <code>1-RTT</code> 로 끝납니다.',
            now: ['SERVER', 'CLIENT'],
            legs: [
                ['SERVER', 'CLIENT', 'Finished', 'ok', 0, 0.4, ''],
                ['CLIENT', 'SERVER', 'Finished', 'accent', 0.5, 0.9, '']
            ],
            phase: 1, keys: 1,
            hud: [
                ['지금', 'Finished 교환', ''],
                ['세션 키', '확정', 'good'],
                ['서버 신원', '확인됨', 'good']
            ],
            deltas: [
                ['+', '핸드셰이크 무결성 확인'],
                ['~', 'TLS 1.3: 1 왕복으로 완료']
            ]
        },
        {
            key: 'data', name: '암호화된 HTTP', kind: '원리', goal: 3,
            title: '이제 HTTP 가 암호문으로 오갑니다',
            body: '<code>GET /index.html</code> 과 <code>200 OK</code> 가 세션 키(AES-GCM)로 암호화되어 오갑니다. '
                + '도청자는 암호문만 보고, 중간에 바꾸면 인증 태그가 어긋나 들통납니다.',
            now: ['SERVER', 'CLIENT'],
            legs: [
                ['CLIENT', 'SERVER', 'GET /index.html', 'warn', 0, 0.4, '암호문으로 전송'],
                ['SERVER', 'CLIENT', '200 OK', 'warn', 0.5, 0.9, '암호문으로 전송']
            ],
            phase: 2, keys: 1,
            hud: [
                ['지금', '암호화된 HTTP', ''],
                ['세션 키', '사용 중', 'good'],
                ['통신 내용', '암호문', 'good']
            ],
            deltas: [
                ['+', 'HTTP 요청 · 응답이 암호화']
            ]
        },
        {
            key: 'done', name: '정리', kind: '트레이드오프', goal: 3,
            title: '인증 · 기밀성 · 무결성이 모두 갖춰졌습니다',
            body: '인증서가 <code>인증</code>, 세션 키 암호화가 <code>기밀성</code>, MAC 과 인증 태그가 '
                + '<code>무결성</code> 을 맡습니다. 대가는 TCP 와 TLS 를 합친 연결 준비 시간입니다.',
            now: ['CLIENT', 'SERVER'], legs: [], phase: 3, keys: 1, guards: true,
            hud: [
                ['인증', '인증서 · CA', 'good'],
                ['기밀성', '세션 키 암호화', 'good'],
                ['무결성', 'MAC · 인증 태그', 'good']
            ],
            deltas: [
                ['+', '세 가지 보장'],
                ['-', '연결 준비 시간이 늘어남']
            ],
            callout: {
                kind: 'tip',
                title: '알아두면 좋아요',
                body: '세션 재개와 0-RTT 로 두 번째 접속부터는 준비 시간을 줄일 수 있습니다.'
            }
        }
    ];

    /**
     * 이 단계에서 블록이 어떤 상태인지. 이번 단계에 밝히면 now, 직전 단계에 밝았으면 done.
     *
     * @param id 블록 이름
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

    /**
     * 두 블록 옆면을 잇는 선. off 만큼 옆으로 비껴 오가는 두 선이 겹치지 않게 한다.
     *
     * @param a 출발 블록
     * @param b 도착 블록
     * @param off 진행 방향의 오른쪽으로 비킬 거리
     * @returns { x1, y1, x2, y2 }
     */
    function route(a, b, off) {
        var dir = b.cx > a.cx ? 1 : -1;
        var x1 = a.cx + dir * (a.hw + 6), y1 = a.cy + LINK_DY;
        var x2 = b.cx - dir * (b.hw + 6), y2 = b.cy + LINK_DY;
        var len = Math.hypot(x2 - x1, y2 - y1) || 1;
        var ox = (y2 - y1) / len * off, oy = -(x2 - x1) / len * off;
        return { x1: x1 + ox, y1: y1 + oy, x2: x2 + ox, y2: y2 + oy };
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: 'HTTPS 와 TLS',
        pad: 16,
        aspect: 1.25,
        minW: 440,
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'accent', text: '클라이언트가 보내는 것' },
            { tone: 'ok', text: '서버가 보내는 것' },
            { tone: 'warn', text: 'CA 검증 · 암호화된 데이터' }
        ],

        /**
         * 클라이언트 · 서버 · CA 를 삼각형으로 놓고 메시지 고리를 보낸다.
         * 위쪽 칩으로 TCP · TLS · HTTP 의 진행을 보이고, 두 블록 아래 칸에 세션 키가 생기는 때를 표시한다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            LINKS.forEach(function (pair) {
                var r = route(NODES[pair[0]], NODES[pair[1]], 0);
                k.line(svg, {
                    x1: r.x1, y1: r.y1, x2: r.x2, y2: r.y2, tone: 'calm', w: 1.4, dash: '5 5',
                    op: 0.34
                });
            });

            var gap = 8, py = -176;
            var cws = PHASES.map(function (label) {
                return Math.ceil(k.textW(label, 9) * 1.12) + 18;
            });
            var x = -(cws.reduce(function (a, b) {
                return a + b;
            }, 0) + (PHASES.length - 1) * gap) / 2;
            PHASES.forEach(function (label, i) {
                var state = i < step.phase ? 'done' : (i === step.phase ? 'now' : 'idle');
                k.cell(svg, {
                    x: x, y: py - 14, w: cws[i], h: 28, r: 6, tone: i === 2 ? 'ok' : 'accent',
                    state: state
                });
                k.text(svg, {
                    x: x + cws[i] / 2, y: py, text: label, size: 9, bold: state === 'now',
                    dim: state === 'idle'
                });
                x += cws[i] + gap;
            });

            var notes = [];
            Object.keys(NODES).forEach(function (id) {
                var n = NODES[id];
                var state = stateOf(id, step, prev);
                var rise = riseOf(id, step, prev, t, k);
                k.box(svg, {
                    cx: n.cx, cy: n.cy, hw: n.hw, hh: id === 'CA' ? 22 : HH,
                    body: id === 'CA' ? 30 : BODY,
                    tone: n.tone, state: state, rise: rise
                });
                var lit = state !== 'idle';
                k.icon(svg, {
                    x: n.cx, y: n.cy - rise - k.u(10), kind: n.icon, size: 13, op: lit ? 0.85 : 0.3
                });
                k.text(svg, {
                    x: n.cx, y: n.cy - rise + k.u(10), text: n.name, size: 10, bold: true, dim: !lit
                });
                if (id === 'CA') {
                    notes.push({
                        x: n.cx + n.hw + 10, y: n.cy, text: n.note, dim: !lit, anchor: 'start'
                    });
                } else {
                    notes.push({ x: n.cx, y: n.cy + HH + BODY + 30, text: n.note, dim: !lit });
                }
            });

            var keyA = prev ? prev.keys : step.keys;
            var key = k.lerp(keyA, step.keys, k.ez(k.seg(t, 0.4, 0.9)));
            ['CLIENT', 'SERVER'].forEach(function (id) {
                var n = NODES[id], ky = n.cy + HH + BODY + 62;
                k.cell(svg, {
                    x: n.cx - 65, y: ky - 14, w: 130, h: 28, r: 6,
                    tone: key > 0.5 ? 'ok' : 'calm', state: key > 0.5 ? 'now' : 'idle'
                });
                k.text(svg, { x: n.cx, y: ky, text: '세션 키 없음', size: 9, op: 0.42 * (1 - key) });
                k.text(svg, { x: n.cx, y: ky, text: '세션 키', size: 9, bold: true, op: key });
            });

            if (step.guards) {
                ['인증 · CA', '기밀성 · AES', '무결성 · MAC'].forEach(function (g, i) {
                    var gy = -22 + i * 34;
                    k.cell(svg, {
                        x: -85, y: gy - 14, w: 170, h: 28, r: 6, tone: 'ok', state: 'done'
                    });
                    k.text(svg, {
                        x: 0, y: gy, text: g, size: 9, bold: true,
                        op: k.ez(k.seg(t, 0.2 + i * 0.15, 0.6 + i * 0.15))
                    });
                });
            }

            var live = -1;
            step.legs.forEach(function (f, i) {
                if (t >= f[4]) live = i;
            });
            step.legs.forEach(function (f, i) {
                if (t < f[4]) return;
                var b = NODES[f[1]];
                var r = route(NODES[f[0]], b, 6);
                k.link(svg, {
                    x1: r.x1, y1: r.y1, x2: r.x2, y2: r.y2, tone: f[3], w: i === live ? 2.8 : 2,
                    op: i === live ? 0.92 : 0.3, head: 9, arrow: i === live ? 'end' : 'none'
                });
                if (i !== live) return;
                var e = k.ez(k.seg(t, f[4], f[5]));
                var px = k.lerp(r.x1, r.x2, e), py2 = k.lerp(r.y1, r.y2, e);
                k.circle(svg, { cx: px, cy: py2, r: 7.5, tone: f[3], w: 2 });
                k.circle(svg, { cx: px - 2, cy: py2 - 2.4, r: 2, fill: 'var(--lift)', op: 0.55 });
                var mx = (r.x1 + r.x2) / 2, my = (r.y1 + r.y2) / 2;
                var slant = Math.abs(r.y2 - r.y1) > 20;
                notes.push({
                    x: slant ? mx - 14 : mx, y: slant ? my : my - 30, text: f[2], tone: f[3],
                    bold: true, size: 9,
                    anchor: slant ? 'end' : undefined
                });
                if (f[6]) notes.push({ x: mx, y: my + 32, text: f[6], size: 8, dim: true });
            });

            notes.forEach(function (nt) {
                var noteText = k.text(svg, {
                    x: nt.x, y: nt.y, text: nt.text, size: nt.size || 8.5, bold: nt.bold,
                    tone: nt.tone, dim: nt.dim, plate: true, anchor: nt.anchor
                });
                if (nt.bold || nt.size === 8) k.mark(noteText, 'label');
            });
        }
    });
})();