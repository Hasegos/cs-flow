/**
 * DNS — 2.5D 시각화
 *
 * 로컬 리졸버를 가운데 두고 루트 · TLD · 권한 서버를 차례로 물어 가며 example.com 의 IP 를 찾는다.
 * 리졸버 아래 칩 세 개가 도메인을 오른쪽부터 풀어 가는 진행을 보이고, 마지막에 캐시 히트로 끝낸다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var HW = 58, HH = 28, BODY = 40;
    var LINK_DY = 20;

    var NODES = {
        CLIENT: {
            name: 'CLIENT', note: 'Browser', tone: 'accent', icon: 'chip', cx: -230, cy: 40
        },
        LOCAL: {
            name: 'LOCAL', note: '재귀 리졸버', tone: 'ok', icon: 'stack', cx: -30, cy: 40
        },
        ROOT: {
            name: 'ROOT', note: '. (루트)', tone: 'warn', icon: 'disk', cx: 200, cy: -135
        },
        TLD: {
            name: 'TLD', note: '.com 네임서버', tone: 'bad', icon: 'disk', cx: 200, cy: 45
        },
        AUTH: {
            name: 'AUTH', note: 'example.com 권한', tone: 'calm', icon: 'disk', cx: 200, cy: 225
        }
    };

    var LINKS = [
        ['CLIENT', 'LOCAL'],
        ['LOCAL', 'ROOT'],
        ['LOCAL', 'TLD'],
        ['LOCAL', 'AUTH']
    ];

    var CHIPS = ['루트 .', '.com', 'example'];

    var GOALS = [
        '브라우저가 리졸버에게 한 번만 묻고, 리졸버가 대신 돌아다니는 구조',
        '루트 → TLD → 권한 서버로 범위가 좁아지며 IP 에 닿는 순서',
        '답을 TTL 동안 캐시해 다음 질의를 짧게 끝내는 것'
    ];

    var STEPS = [
        {
            key: 'init', name: '질의 시작', kind: '원리', goal: 0,
            title: '브라우저가 example.com 을 입력받았습니다',
            body: 'OS 는 먼저 <code>/etc/hosts</code> 와 브라우저 캐시를 봅니다. 거기에 없으면 설정된 '
                + '로컬 DNS 리졸버(보통 ISP 제공)에게 물어야 합니다.',
            now: ['CLIENT'], flow: [], res: 0, cache: 0, fx: null,
            hud: [
                ['질의 대상', '브라우저', ''],
                ['받은 답', '없음', ''],
                ['캐시', '비어 있음', '']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: '브라우저는 한 번만 묻습니다. 여러 서버를 돌아다니는 일은 리졸버가 합니다.'
            },
            wide: true
        },
        {
            key: 'client_to_local', name: '리졸버에 질의', kind: '원리', goal: 0,
            title: '클라이언트가 로컬 DNS 에 묻습니다',
            body: '브라우저가 리졸버에게 "example.com 의 IP 가 무엇인가요?" 하고 묻습니다. '
                + '보통 UDP 53번 포트를 씁니다. 리졸버 캐시에도 없으면 직접 찾아 나섭니다.',
            now: ['LOCAL'],
            flow: [['CLIENT', 'LOCAL', 'example.com ?', 'accent', 0, 0.8]],
            res: 0, cache: 0, fx: null,
            hud: [
                ['질의 대상', '로컬 DNS', ''],
                ['받은 답', '없음', ''],
                ['캐시', '미스', 'warn']
            ],
            deltas: [
                ['+', '질의가 리졸버에 도착']
            ]
        },
        {
            key: 'root', name: '루트 서버', kind: '원리', goal: 1,
            title: '루트는 답을 모르고 .com 을 알려 줍니다',
            body: '리졸버가 루트 서버에 묻습니다. 루트 서버 주소는 리졸버에 미리 들어 있습니다. 루트는 IP 를 모르지만 '
                + '<code>.com</code> TLD 네임서버가 어디인지는 압니다.',
            now: ['ROOT', 'LOCAL'],
            flow: [
                ['LOCAL', 'ROOT', 'example.com ?', 'warn', 0, 0.4],
                ['ROOT', 'LOCAL', '.com 네임서버는 여기', 'warn', 0.5, 0.9]
            ],
            res: 1, cache: 0, fx: null,
            hud: [
                ['질의 대상', '루트 서버', ''],
                ['받은 답', '.com 위치', 'warn'],
                ['캐시', '미스', 'warn']
            ],
            deltas: [
                ['~', '범위: 전체 → .com']
            ]
        },
        {
            key: 'tld', name: 'TLD 서버', kind: '원리', goal: 1,
            title: 'TLD 는 권한 서버를 알려 줍니다',
            body: '리졸버가 <code>.com</code> TLD 서버에 같은 질문을 합니다. TLD 서버도 IP 는 모르지만 '
                + 'example.com 을 관리하는 권한 네임서버의 주소는 압니다.',
            now: ['TLD', 'LOCAL'],
            flow: [
                ['LOCAL', 'TLD', 'example.com ?', 'bad', 0, 0.4],
                ['TLD', 'LOCAL', 'ns1.example.com 은 여기', 'bad', 0.5, 0.9]
            ],
            res: 2, cache: 0, fx: null,
            hud: [
                ['질의 대상', 'TLD 서버', ''],
                ['받은 답', '권한 서버 위치', 'warn'],
                ['캐시', '미스', 'warn']
            ],
            deltas: [
                ['~', '범위: .com → example.com']
            ]
        },
        {
            key: 'auth', name: '권한 서버', kind: '원리', goal: 1,
            title: '권한 서버가 진짜 IP 를 답합니다',
            body: '리졸버가 권한 서버에 A 레코드를 묻습니다. 이 서버는 도메인의 레코드를 직접 갖고 있어서 '
                + '<code>93.184.216.34</code> 와 TTL <code>3600</code> 을 돌려줍니다.',
            now: ['AUTH', 'LOCAL'],
            flow: [
                ['LOCAL', 'AUTH', 'A 레코드 ?', 'calm', 0, 0.4],
                ['AUTH', 'LOCAL', '93.184.216.34', 'ok', 0.5, 0.9]
            ],
            res: 3, cache: 0, fx: null,
            hud: [
                ['질의 대상', '권한 서버', ''],
                ['받은 답', '93.184.216.34', 'good'],
                ['캐시', '아직 저장 전', '']
            ],
            deltas: [
                ['+', 'example.com → 93.184.216.34 (TTL 3600)']
            ]
        },
        {
            key: 'cache', name: '캐시 저장', kind: '원리', goal: 2,
            title: '리졸버가 답을 TTL 동안 저장합니다',
            body: '리졸버가 받은 답을 <code>TTL 3600</code> 초 동안 캐시에 둡니다. 이 시간 안에 같은 이름을 '
                + '묻는 질의는 루트부터 다시 돌지 않고 여기서 끝납니다.',
            now: ['LOCAL'], flow: [], res: 3, cache: 1, fx: 'store',
            hud: [
                ['질의 대상', '로컬 DNS', ''],
                ['받은 답', '93.184.216.34', 'good'],
                ['캐시', 'TTL 3600 초', 'good']
            ],
            deltas: [
                ['+', '캐시: 비어 있음 → example.com'],
                ['~', 'TTL 이 지나면 다시 질의']
            ]
        },
        {
            key: 'local_to_client', name: '클라이언트에 응답', kind: '원리', goal: 2,
            title: '리졸버가 브라우저에 IP 를 돌려줍니다',
            body: '리졸버가 최종 IP 를 브라우저에 전달합니다. 브라우저는 이 주소로 TCP 연결을 시작합니다. '
                + '브라우저가 한 번 물어 한 번 답을 받았을 뿐, 중간 과정은 보이지 않았습니다.',
            now: ['CLIENT'],
            flow: [['LOCAL', 'CLIENT', '93.184.216.34', 'accent', 0, 0.8]],
            res: 3, cache: 1, fx: null,
            hud: [
                ['질의 대상', '브라우저', ''],
                ['받은 답', '93.184.216.34', 'good'],
                ['캐시', 'TTL 3600 초', 'good']
            ],
            deltas: [
                ['+', '브라우저가 TCP 연결을 시작']
            ]
        },
        {
            key: 'cached', name: '캐시 히트', kind: '트레이드오프', goal: 2,
            title: '다음 질의는 리졸버 캐시에서 끝납니다',
            body: 'TTL 안에 같은 이름을 다시 물으면 리졸버가 캐시로 바로 답합니다. 루트 · TLD · 권한 서버는 '
                + '건드리지 않습니다. 대신 레코드를 바꿔도 TTL 이 지나야 반영됩니다.',
            now: ['CLIENT', 'LOCAL'],
            flow: [
                ['CLIENT', 'LOCAL', 'example.com ?', 'accent', 0, 0.4],
                ['LOCAL', 'CLIENT', '93.184.216.34 (캐시)', 'ok', 0.5, 0.9]
            ],
            res: 3, cache: 1, fx: 'hit',
            hud: [
                ['질의 대상', '로컬 DNS', 'good'],
                ['받은 답', '캐시에서', 'good'],
                ['캐시', 'TTL 3600 초', 'good']
            ],
            deltas: [
                ['+', '서버 3 곳을 건너뜀'],
                ['-', '레코드 변경은 TTL 뒤에야 반영']
            ],
            callout: {
                kind: 'tip',
                title: '알아두면 좋아요',
                body: 'IP 를 옮기기 전에 TTL 을 미리 낮춰 두면 전환이 빨라집니다.'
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
        var x1 = a.cx + dir * (HW + 6), y1 = a.cy + LINK_DY;
        var x2 = b.cx - dir * (HW + 6), y2 = b.cy + LINK_DY;
        var len = Math.hypot(x2 - x1, y2 - y1) || 1;
        var ox = (y2 - y1) / len * off, oy = -(x2 - x1) / len * off;
        return { x1: x1 + ox, y1: y1 + oy, x2: x2 + ox, y2: y2 + oy };
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: 'DNS',
        pad: 16,
        aspect: 1.2,
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'accent', text: '브라우저의 질의 · 응답' },
            { tone: 'ok', text: '로컬 리졸버' },
            { tone: 'warn', text: '루트 · TLD · 권한 서버' }
        ],

        /**
         * 클라이언트와 리졸버, 오른쪽에 세로로 놓은 루트 · TLD · 권한 서버를 그린다.
         * 질의와 응답 고리를 오가게 하고, 리졸버 아래 칩으로 도메인이 풀리는 진행과 캐시를 보인다.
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

            var notes = [];
            Object.keys(NODES).forEach(function (id) {
                var n = NODES[id];
                var state = stateOf(id, step, prev);
                var rise = riseOf(id, step, prev, t, k);
                k.box(svg, {
                    cx: n.cx, cy: n.cy, hw: HW, hh: HH, body: BODY,
                    tone: n.tone, state: state, rise: rise
                });
                var lit = state !== 'idle';
                k.icon(svg, {
                    x: n.cx, y: n.cy - rise - k.u(10), kind: n.icon, size: 13, op: lit ? 0.85 : 0.3
                });
                k.text(svg, {
                    x: n.cx, y: n.cy - rise + k.u(10), text: n.name, size: 10, bold: true, dim: !lit
                });
                notes.push({ x: n.cx, y: n.cy + HH + BODY + 28, text: n.note, dim: !lit });
            });

            var lo = NODES.LOCAL;
            var res = step.res, was = prev ? prev.res : step.res;
            var cw = k.textW('example', 10) + 24, ch = 28, cy = lo.cy + HH + BODY + 60;
            CHIPS.forEach(function (label, i) {
                var state = i < res ? (i === res - 1 && res > was ? 'now' : 'done') : 'idle';
                k.cell(svg, {
                    x: lo.cx - cw / 2, y: cy + i * (ch + 5) - ch / 2, w: cw, h: ch, r: 4,
                    tone: i < res ? 'ok' : 'calm', state: state
                });
                k.mark(k.text(svg, {
                    x: lo.cx, y: cy + i * (ch + 5), text: label, size: 10,
                    bold: state === 'now', dim: i >= res
                }), 'label');
            });
            if (step.cache) {
                var ca = prev && prev.cache ? 1 : k.ez(k.seg(t, 0.3, 0.9));
                k.text(svg, {
                    x: lo.cx, y: cy + CHIPS.length * (ch + 5) + 2, text: 'TTL 3600 초 캐시',
                    size: 9.5, bold: true, tone: 'ok', op: ca
                });
            }

            if (step.fx === 'store') {
                k.fx(svg, { cx: lo.cx, cy: lo.cy + 10, r: 26, kind: 'pop', tone: 'ok' });
            } else if (step.fx === 'hit') {
                k.fx(svg, { cx: lo.cx, cy: lo.cy + 10, r: 26, kind: 'spot', tone: 'ok' });
            }

            var live = -1;
            step.flow.forEach(function (f, i) {
                if (t >= f[4]) live = i;
            });
            step.flow.forEach(function (f, i) {
                if (t < f[4]) return;
                var b = NODES[f[1]];
                var r = route(NODES[f[0]], b, 6);
                k.link(svg, {
                    x1: r.x1, y1: r.y1, x2: r.x2, y2: r.y2, tone: f[3], w: i === live ? 2.8 : 2,
                    op: i === live ? 0.92 : 0.3, head: 9, arrow: i === live ? 'end' : 'none'
                });
                if (i !== live) return;
                var e = k.ez(k.seg(t, f[4], f[5]));
                var px = k.lerp(r.x1, r.x2, e), py = k.lerp(r.y1, r.y2, e);
                k.circle(svg, { cx: px, cy: py, r: 7.5, tone: f[3], w: 2 });
                k.circle(svg, { cx: px - 2, cy: py - 2.4, r: 2, fill: 'var(--lift)', op: 0.55 });
                notes.push({
                    x: b.cx - (f[1] === 'LOCAL' ? 40 : 0), y: b.cy - HH - 30,
                    text: f[2], tone: f[3], bold: true, size: 10
                });
            });

            notes.forEach(function (nt) {
                var noteText = k.text(svg, {
                    x: nt.x, y: nt.y, text: nt.text, size: nt.size || 9.5, bold: nt.bold,
                    tone: nt.tone, dim: nt.dim, plate: true
                });
                if (nt.bold) k.mark(noteText, 'label');
            });
        }
    });
})();