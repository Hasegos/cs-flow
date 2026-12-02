/**
 * 로드 밸런서 — 2.5D 시각화
 *
 * 클라이언트 요청이 로드 밸런서를 지나 서버 풀 세 대로 갈라진다. Round Robin · Least Connection ·
 * IP Hash 가 어느 서버를 고르는지 서버 옆 연결 칸으로 견주고, 헬스 체크로 죽은 서버를 빼는 것까지 본다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var HH = 26, BODY = 38;
    var LINK_DY = 19;
    var SLOTS = 6;

    var NODES = {
        CLIENT: {
            name: 'CLIENT', note: 'Browser', tone: 'accent', icon: 'chip', cx: -280, cy: 30, hw: 58
        },
        LB:     {
            name: 'LB', note: '로드 밸런서', tone: 'warn', icon: 'bolt', cx: -90, cy: 30, hw: 50
        },
        S1:     {
            name: 'S1', note: 'App Server 1', tone: 'ok', icon: 'disk', cx: 130, cy: -160, hw: 50
        },
        S2:     {
            name: 'S2', note: 'App Server 2', tone: 'ok', icon: 'disk', cx: 130, cy: 30, hw: 50
        },
        S3:     {
            name: 'S3', note: 'App Server 3', tone: 'ok', icon: 'disk', cx: 130, cy: 220, hw: 50
        }
    };

    var SERVERS = ['S1', 'S2', 'S3'];

    var ALGOS = [
        { key: 'rr', label: 'Round Robin', y: 174 },
        { key: 'lc', label: 'Least Connection', y: 212 },
        { key: 'ih', label: 'IP Hash', y: 250 }
    ];

    var CLIENT_IP = '10.0.0.5';
    var PICK = ipHash(CLIENT_IP);
    var NEXT = (PICK + 1) % 3;

    var GOALS = [
        '로드 밸런서가 서버 앞에서 요청을 나눠 주는 구조',
        'Round Robin · Least Connection · IP Hash 가 서버를 고르는 기준의 차이',
        '헬스 체크가 죽은 서버를 풀에서 빼고 요청을 우회시키는 것'
    ];

    var STEPS = [
        {
            key: 'intro', name: '구조', kind: '원리', goal: 0,
            title: '서버 앞에 로드 밸런서 하나를 둡니다',
            body: '클라이언트는 로드 밸런서 하나만 알고 요청을 보냅니다. 로드 밸런서가 뒤에 있는 서버 풀 중 '
                + '하나를 골라 전달합니다. 서버 한 대가 죽어도 서비스가 이어지고, 대수를 늘려 수평 확장도 합니다.',
            now: ['CLIENT', 'LB'], legs: [], conns: [0, 0, 0], alive: [1, 1, 1], algo: null,
            hud: [
                ['알고리즘', '—', ''],
                ['서버 연결 수', '0 · 0 · 0', ''],
                ['풀 상태', '3 / 3 정상', 'good']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: '어느 서버로 보낼지 정하는 규칙이 곧 로드 밸런싱 알고리즘입니다.'
            },
            wide: true
        },
        {
            key: 'forward', name: '첫 요청', kind: '원리', goal: 0,
            title: '로드 밸런서가 서버 하나를 골라 전달합니다',
            body: '첫 요청 <code>req 1</code> 이 들어오면 풀의 첫 서버 <code>S1</code> 로 보냅니다. '
                + '서버 옆 칸은 그 서버가 지금 붙들고 있는 연결 수입니다.',
            now: ['LB', 'S1'],
            legs: [[0, 'req 1', 'accent', 0.25, 0.85, 'req']],
            conns: [1, 0, 0], alive: [1, 1, 1], algo: 'rr',
            hud: [
                ['알고리즘', 'Round Robin', ''],
                ['서버 연결 수', '1 · 0 · 0', ''],
                ['풀 상태', '3 / 3 정상', 'good']
            ],
            deltas: [
                ['+', 'S1 연결: 0 → 1']
            ]
        },
        {
            key: 'round_robin', name: 'Round Robin', kind: '원리', goal: 1,
            title: 'Round Robin — 순서대로 돌아가며 보냅니다',
            body: '다음 요청은 <code>S2</code>, 그다음은 <code>S3</code> 로 가고, 끝까지 가면 다시 <code>S1</code> '
                + '입니다. 구현이 단순하고 서버 성능이 같고 요청이 비슷할 때 잘 맞습니다.',
            now: ['S2', 'S3'],
            legs: [
                [1, 'req 2', 'accent', 0.25, 0.55, 'req'],
                [2, 'req 3', 'accent', 0.6, 0.9, 'req']
            ],
            conns: [1, 1, 1], alive: [1, 1, 1], algo: 'rr',
            hud: [
                ['알고리즘', 'Round Robin', ''],
                ['서버 연결 수', '1 · 1 · 1', 'good'],
                ['풀 상태', '3 / 3 정상', 'good']
            ],
            deltas: [
                ['+', '순서: S1 → S2 → S3'],
                ['+', '세 서버가 고르게 받음']
            ]
        },
        {
            key: 'rr_limit', name: 'RR 의 한계', kind: '함정', goal: 1,
            title: 'Round Robin 은 서버가 바쁜지 모릅니다',
            body: 'S1 이 아직 긴 요청을 처리하고 있어도 순서가 오면 <code>req 4</code> 를 또 보냅니다. '
                + '요청마다 처리 시간이 다르면 한 서버에 연결이 쌓입니다.',
            now: ['S1'],
            legs: [[0, 'req 4 · S1 은 아직 처리 중', 'bad', 0.25, 0.85, 'req']],
            conns: [2, 1, 1], alive: [1, 1, 1], algo: 'rr', fx: 'busy',
            hud: [
                ['알고리즘', 'Round Robin', ''],
                ['서버 연결 수', '2 · 1 · 1', 'warn'],
                ['풀 상태', '3 / 3 정상', 'good']
            ],
            deltas: [
                ['~', 'S1 연결: 1 → 2 (끝나지 않은 채)'],
                ['-', '부하를 보지 않음']
            ],
            callout: {
                kind: 'warn',
                title: '함정',
                body: '서버 성능이 다르면 Weighted Round Robin 으로 가중치를 줍니다.'
            }
        },
        {
            key: 'least_conn', name: 'Least Connection', kind: '트레이드오프', goal: 1,
            title: 'Least Connection — 연결이 가장 적은 서버로',
            body: '로드 밸런서가 서버별 활성 연결 수를 보고 가장 적은 서버를 고릅니다. S2 와 S3 이 1 로 같아 '
                + '앞선 <code>S2</code> 로 보냅니다. 처리 시간이 들쭉날쭉한 요청에 잘 맞습니다.',
            now: ['LB', 'S2'],
            legs: [[1, 'req 5 · 연결이 가장 적은 서버', 'ok', 0.25, 0.85, 'req']],
            conns: [2, 2, 1], alive: [1, 1, 1], algo: 'lc',
            hud: [
                ['알고리즘', 'Least Connection', 'good'],
                ['서버 연결 수', '2 · 2 · 1', ''],
                ['풀 상태', '3 / 3 정상', 'good']
            ],
            deltas: [
                ['+', '바쁜 S1 을 피해서 보냄'],
                ['-', '연결 수를 계속 세야 함']
            ]
        },
        {
            key: 'ip_hash', name: 'IP Hash', kind: '트레이드오프', goal: 1,
            title: 'IP Hash — 같은 클라이언트는 같은 서버로',
            body: '클라이언트 IP 를 해시해 서버를 정하므로 같은 사용자는 항상 같은 서버로 갑니다. 세션 상태를 서버에 두는 '
                + '경우에 쓰지만, 부하는 보지 않아 특정 서버로 몰릴 수 있습니다.',
            now: [SERVERS[PICK]],
            legs: [[
                PICK, 'req 6 · hash(' + CLIENT_IP + ') % 3 = ' + PICK, 'warn', 0.25, 0.55, 'req'
            ],
                   [PICK, 'req 7 · 같은 IP 는 같은 서버', 'warn', 0.6, 0.9, 'req']],
            conns: [2, 4, 1], alive: [1, 1, 1], algo: 'ih',
            hud: [
                ['알고리즘', 'IP Hash', ''],
                ['서버 연결 수', '2 · 4 · 1', 'warn'],
                ['풀 상태', '3 / 3 정상', 'good']
            ],
            deltas: [
                ['+', '세션 유지(스티키)'],
                ['-', '연결이 S2 로 쏠림']
            ]
        },
        {
            key: 'health_check', name: '헬스 체크', kind: '원리', goal: 2,
            title: '헬스 체크가 죽은 서버를 풀에서 뺍니다',
            body: '로드 밸런서는 주기적으로 <code>GET /health</code> 를 보냅니다. S2 가 응답하지 않아 풀에서 제외되고, '
                + '해시가 가리키던 요청도 살아 있는 <code>S3</code> 로 우회됩니다. 이 서버의 세션은 잃습니다.',
            now: [SERVERS[PICK], SERVERS[NEXT]],
            legs: [[PICK, 'GET /health 응답 없음', 'bad', 0.05, 0.4, 'health'],
                   [NEXT, 'req 8 · 살아 있는 서버로', 'ok', 0.5, 0.9, 'req']],
            conns: [2, 0, 2], alive: [1, 0, 1], algo: null, fx: 'down',
            hud: [
                ['알고리즘', '헬스 체크', 'warn'],
                ['서버 연결 수', '2 · 0 · 2', ''],
                ['풀 상태', '2 / 3 정상', 'bad']
            ],
            deltas: [
                ['-', 'S2 가 풀에서 제외됨'],
                ['+', '요청이 S3 로 우회']
            ],
            callout: {
                kind: 'tip',
                title: '알아두면 좋아요',
                body: '스티키 세션은 서버가 죽으면 세션이 사라지니 Redis 같은 외부 세션 저장소를 함께 씁니다.'
            }
        },
        {
            key: 'summary', name: '정리', kind: '트레이드오프', goal: 2,
            title: '기준이 다르고 헬스 체크가 받쳐 줍니다',
            body: '서버가 복구되면 헬스 체크가 통과해 풀에 자동으로 돌아옵니다. 순서(Round Robin), 부하(Least Connection), '
                + '고정(IP Hash) 중 서비스 성격에 맞는 기준을 고르고, 어느 쪽이든 헬스 체크가 바탕입니다.',
            now: ['LB'], legs: [], conns: [2, 0, 2], alive: [1, 1, 1], algo: 'all',
            hud: [
                ['알고리즘', '세 가지 비교', ''],
                ['서버 연결 수', '2 · 0 · 2', ''],
                ['풀 상태', '3 / 3 정상', 'good']
            ],
            deltas: [
                ['+', 'S2 복구, 풀에 복귀']
            ]
        }
    ];

    /**
     * 클라이언트 IP 를 해시해 서버 번호(0~2)로 바꾼다.
     *
     * @param ip 클라이언트 IP
     * @returns 서버 번호
     */
    function ipHash(ip) {
        var h = 0;
        for (var i = 0; i < ip.length; i++) h = (h * 31 + ip.charCodeAt(i)) & 0xffff;
        return h % 3;
    }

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
     * 두 블록 옆면을 잇는 선.
     *
     * @param a 출발 블록
     * @param b 도착 블록
     * @returns { x1, y1, x2, y2 }
     */
    function route(a, b) {
        var dir = b.cx > a.cx ? 1 : -1;
        return {
            x1: a.cx + dir * (a.hw + 6), y1: a.cy + LINK_DY,
            x2: b.cx - dir * (b.hw + 6), y2: b.cy + LINK_DY
        };
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: '로드 밸런서',
        pad: 16,
        aspect: 1.3,
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'accent', text: '클라이언트 요청' },
            { tone: 'warn', text: '로드 밸런서의 선택' },
            { tone: 'ok', text: '정상 서버' }
        ],

        /**
         * 클라이언트 · 로드 밸런서 · 서버 세 대를 놓고, 서버 옆 연결 칸으로 부하를 보인다.
         * 요청 고리가 서버로 갈라지고, 로드 밸런서 아래 알고리즘 칩이 지금 쓰는 기준을 밝힌다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            var r0 = route(NODES.CLIENT, NODES.LB);
            k.line(svg, {
                x1: r0.x1, y1: r0.y1, x2: r0.x2, y2: r0.y2, tone: 'calm', w: 1.4, dash: '5 5',
                op: 0.34
            });
            SERVERS.forEach(function (id) {
                var r = route(NODES.LB, NODES[id]);
                k.line(svg, {
                    x1: r.x1, y1: r.y1, x2: r.x2, y2: r.y2, tone: 'calm', w: 1.4, dash: '5 5',
                    op: 0.34
                });
            });

            var notes = [];
            Object.keys(NODES).forEach(function (id) {
                var n = NODES[id];
                var si = SERVERS.indexOf(id);
                var downNow = si >= 0 && step.alive[si] === 0 && (!prev || prev.alive[
                    si
                ] === 0 || t > 0.3);
                var state = stateOf(id, step, prev);
                var rise = riseOf(id, step, prev, t, k);
                k.box(svg, {
                    cx: n.cx, cy: n.cy, hw: n.hw, hh: HH, body: BODY,
                    tone: downNow ? 'bad' : n.tone, state: state, rise: rise
                });
                var lit = state !== 'idle';
                k.icon(svg, {
                    x: n.cx, y: n.cy - rise - k.u(10), kind: n.icon, size: 13, op: lit ? 0.85 : 0.3
                });
                k.text(svg, {
                    x: n.cx, y: n.cy - rise + k.u(10), text: n.name, size: 10, bold: true, dim: !lit
                });
                notes.push({
                    x: n.cx, y: n.cy + HH + BODY + 30, text: downNow ? 'DOWN' : n.note,
                    tone: downNow ? 'bad' : undefined, bold: downNow, dim: !lit && !downNow
                });
            });

            SERVERS.forEach(function (id, i) {
                var n = NODES[id];
                var from = prev ? prev.conns[i] : step.conns[i];
                var shown = Math.round(k.lerp(from, step.conns[i], k.ez(k.seg(t, 0.5, 0.95))));
                var busy = shown >= 2 && step.fx === 'busy' && i === 0;
                for (var c = 0; c < SLOTS; c++) {
                    k.cell(svg, {
                        x: n.cx + n.hw + 16 + c * 13, y: n.cy + 8, w: 10, h: 10, r: 3,
                        tone: busy ? 'bad' : 'ok', state: c < shown ? 'now' : 'idle'
                    });
                }
                k.mark(k.text(svg, {
                    x: n.cx + n.hw + 16 + SLOTS * 13 + 6, y: n.cy + 13, anchor: 'start',
                    text: shown + ' 연결', size: 9.5, bold: true, dim: shown === 0
                }), 'label');
            });

            ALGOS.forEach(function (a) {
                var on = step.algo === a.key;
                var all = step.algo === 'all';
                var cx = NODES.LB.cx - 70;
                var cw = k.textW('Least Connection', 9.5) * 1.12 + 36;
                k.cell(svg, {
                    x: cx - cw / 2, y: a.y - 16, w: cw, h: 32, r: 5, tone: 'warn',
                    state: on ? 'now' : (all ? 'done' : 'idle')
                });
                k.text(svg, {
                    x: cx, y: a.y, text: a.label, size: 9.5, bold: on, dim: !on && !all
                });
            });

            if (step.fx === 'down') {
                var dn = NODES[SERVERS[PICK]];
                k.fx(svg, { cx: dn.cx, cy: dn.cy + 8, r: 22, kind: 'burst', tone: 'bad' });
                k.fxCross(svg, { cx: dn.cx, cy: dn.cy + 8, r: 7 });
            }

            var firstReq = null;
            step.legs.forEach(function (f) {
                if (!firstReq && f[5] === 'req') firstReq = f;
            });
            if (firstReq) {
                var cStart = Math.max(0, firstReq[3] - 0.22);
                if (t >= cStart) {
                    var ce = k.ez(k.seg(t, cStart, firstReq[3]));
                    k.link(svg, {
                        x1: r0.x1, y1: r0.y1, x2: r0.x2, y2: r0.y2, tone: 'accent', w: 2.2, op: 0.4,
                        arrow: 'none'
                    });
                    if (ce < 1) {
                        k.circle(svg, {
                            cx: k.lerp(r0.x1, r0.x2, ce), cy: k.lerp(r0.y1, r0.y2, ce), r: 6.5,
                            tone: 'accent', w: 2
                        });
                    }
                }
            }

            var live = -1;
            step.legs.forEach(function (f, i) {
                if (t >= f[3]) live = i;
            });
            step.legs.forEach(function (f, i) {
                if (t < f[3]) return;
                var b = NODES[SERVERS[f[0]]];
                var r = route(NODES.LB, b);
                k.link(svg, {
                    x1: r.x1, y1: r.y1, x2: r.x2, y2: r.y2, tone: f[2], w: i === live ? 2.8 : 2,
                    op: i === live ? 0.92 : 0.3, head: 9, arrow: i === live ? 'end' : 'none',
                    dash: f[5] === 'health' ? '4 4' : undefined
                });
                if (i !== live) return;
                var e = k.ez(k.seg(t, f[3], f[4]));
                var px = k.lerp(r.x1, r.x2, e), py = k.lerp(r.y1, r.y2, e);
                k.circle(svg, { cx: px, cy: py, r: 7.5, tone: f[2], w: 2 });
                k.circle(svg, { cx: px - 2, cy: py - 2.4, r: 2, fill: 'var(--lift)', op: 0.55 });
                notes.push({
                    x: b.cx + (f[0] === 2 ? 56 : 0), y: b.cy - HH - 22, text: f[1], tone: f[2],
                    bold: true, size: 10
                });
            });

            notes.forEach(function (nt) {
                k.text(svg, {
                    x: nt.x, y: nt.y, text: nt.text, size: nt.size || 9.5, bold: nt.bold,
                    tone: nt.tone, dim: nt.dim, plate: true
                });
            });
        }
    });
})();