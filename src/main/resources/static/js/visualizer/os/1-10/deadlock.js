/**
 * 교착 상태 — 2.5D 시각화
 *
 * 프로세스 둘과 자원 둘을 네모 모서리에 놓고 할당 · 요청 화살표를 하나씩 더한다.
 * 화살표가 고리를 이루면 교착이고, 아래 네 칸이 성립한 교착 조건을 센다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var HW = 54, HH = 24, BODY = 26;

    var NODES = {
        P1: { x: -170, y: -90, tone: 'accent', up: true },
        R2: { x: 170, y: -90, tone: 'ok', up: true },
        P2: { x: 170, y: 60, tone: 'calm', up: false },
        R1: { x: -170, y: 60, tone: 'warn', up: false }
    };

    var EDGES = [
        ['R1', 'P1'],
        ['R2', 'P2'],
        ['P1', 'R2'],
        ['P2', 'R1']
    ];

    var CHIPS = ['① 상호 배제', '② 점유와 대기', '③ 비선점', '④ 순환 대기'];

    var GOALS = [
        '교착이 되려면 네 조건이 모두 성립해야 한다는 것',
        '자원 할당 그래프에서 고리가 교착을 뜻하는 이유',
        '조건 하나만 깨도 교착을 막을 수 있다는 것'
    ];

    var STEPS = [
        {
            key: 'init', name: '초기 상태', kind: '원리', goal: 0,
            title: '프로세스 둘과 자원 둘',
            body: 'P1 · P2 두 프로세스와 R1 · R2 두 자원이 있습니다. 아직 아무 자원도 나눠 주지 않았고, 자원 할당 그래프(RAG)에는 '
                + '간선이 없습니다. 화살표를 하나씩 더하면서 교착이 만들어지는 과정을 봅니다.',
            now: ['P1', 'P2', 'R1', 'R2'], mask: [0, 0, 0, 0], fresh: -1, chips: 0,
            hud: [
                ['성립한 조건', '0 / 4', ''],
                ['할당 간선', '0 개', ''],
                ['요청 간선', '0 개', '']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: '자원 → 프로세스 화살표는 할당, 프로세스 → 자원 화살표는 요청입니다.'
            },
            wide: true
        },
        {
            key: 'p1-r1', name: 'P1: R1 획득', kind: '원리', goal: 0,
            title: 'P1 이 R1 을 가져갑니다',
            body: 'R1 → P1 할당 간선이 생깁니다. R1 은 한 번에 한 프로세스만 쓸 수 있으니 이것이 첫째 조건, <code>상호 배제</code> '
                + '입니다.',
            now: ['P1', 'R1'], mask: [1, 0, 0, 0], fresh: 0, chips: 1,
            hud: [
                ['성립한 조건', '1 / 4', ''],
                ['할당 간선', '1 개', ''],
                ['요청 간선', '0 개', '']
            ],
            deltas: [
                ['+', 'R1 → P1 할당'],
                ['+', '조건 ① 상호 배제']
            ]
        },
        {
            key: 'p2-r2', name: 'P2: R2 획득', kind: '원리', goal: 0,
            title: 'P2 가 R2 를 가져갑니다',
            body: 'R2 → P2 할당 간선이 더해집니다. 두 프로세스가 각자 자원을 쥔 채 다른 자원을 더 요청할 수 있는 상태가 되었습니다. '
                + '이것이 둘째 조건, <code>점유와 대기</code> 입니다.',
            now: ['P2', 'R2'], mask: [1, 1, 0, 0], fresh: 1, chips: 2,
            hud: [
                ['성립한 조건', '2 / 4', ''],
                ['할당 간선', '2 개', ''],
                ['요청 간선', '0 개', '']
            ],
            deltas: [
                ['+', 'R2 → P2 할당'],
                ['+', '조건 ② 점유와 대기']
            ]
        },
        {
            key: 'p1-wait', name: 'P1: R2 요청', kind: '원리', goal: 1,
            title: 'P1 이 R2 를 요청하고 기다립니다',
            body: 'P1 → R2 요청 간선이 생깁니다. R2 는 P2 가 쥐고 있고, P2 가 스스로 내놓기 전에는 빼앗을 수 없습니다. '
                + '이것이 셋째 조건, <code>비선점</code> 입니다.',
            now: ['P1', 'R2'], mask: [1, 1, 1, 0], fresh: 2, chips: 3,
            hud: [
                ['성립한 조건', '3 / 4', 'warn'],
                ['할당 간선', '2 개', ''],
                ['요청 간선', '1 개', 'warn']
            ],
            deltas: [
                ['+', 'P1 → R2 요청 (대기)'],
                ['+', '조건 ③ 비선점']
            ]
        },
        {
            key: 'p2-wait', name: 'P2: R1 요청', kind: '함정', goal: 1,
            title: 'P2 도 R1 을 요청합니다',
            body: 'P2 → R1 요청 간선이 더해지면 <code>P1 → R2 → P2 → R1 → P1</code> 으로 한 바퀴 도는 고리가 닫힙니다. '
                + '이것이 넷째 조건, <code>순환 대기</code> 입니다.',
            now: ['P2', 'R1'], mask: [1, 1, 1, 1], fresh: 3, chips: 4,
            hud: [
                ['성립한 조건', '4 / 4', 'bad'],
                ['할당 간선', '2 개', ''],
                ['요청 간선', '2 개', 'bad']
            ],
            deltas: [
                ['+', 'P2 → R1 요청 (대기)'],
                ['+', '조건 ④ 순환 대기']
            ],
            callout: {
                kind: 'warn',
                title: '주의',
                body: '네 조건 중 하나라도 빠지면 교착은 생기지 않습니다.'
            }
        },
        {
            key: 'deadlock', name: '교착 발생', kind: '함정', goal: 1,
            title: '아무도 진행하지 못합니다',
            body: 'P1 은 R2 를, P2 는 R1 을 기다립니다. 둘 다 상대가 내놓기를 기다리므로 영원히 풀리지 않습니다. '
                + '그래프에 고리가 있고 각 자원이 하나뿐이면 교착입니다.',
            now: ['P1', 'P2', 'R1', 'R2'], mask: [1, 1, 1, 1], fresh: -1, chips: 4, dead: true,
            hud: [
                ['상태', '교착', 'bad'],
                ['성립한 조건', '4 / 4', 'bad'],
                ['진행 가능한 프로세스', '0 개', 'bad']
            ],
            deltas: [
                ['-', 'P1 · P2 모두 영원히 대기'],
                ['~', '고리가 닫힘']
            ],
            callout: {
                kind: 'warn',
                title: '함정',
                body: '교착은 CPU 가 놀고 있는데도 일이 하나도 끝나지 않는 상태입니다.'
            }
        },
        {
            key: 'resolve', name: '락 순서 통일', kind: '원리', goal: 2,
            title: '자원을 항상 R1 → R2 순서로 요청합니다',
            body: '순환 대기 조건을 없앱니다. 모든 프로세스가 오름차순으로만 요청하면 P2 는 R1 부터 요청해야 해서 R2 만 쥔 채 기다리는 일이 없습니다. '
                + 'P1 이 R2 까지 쓰고 반납하면 P2 가 이어서 진행합니다.',
            now: ['P1', 'R2'], mask: [1, 0, 1, 1], fresh: -1, chips: 3, fixed: true,
            hud: [
                ['상태', '예방', 'good'],
                ['성립한 조건', '3 / 4', 'good'],
                ['고리', '없음', 'good']
            ],
            deltas: [
                ['-', '조건 ④ 순환 대기 제거'],
                ['+', 'P1 완료 후 P2 진행']
            ],
            callout: {
                kind: 'tip',
                title: '알아두면 좋아요',
                body: '락을 잡는 순서를 코드 전체에서 하나로 통일하는 것이 가장 흔한 예방법입니다.'
            },
            wide: true
        }
    ];

    /**
     * 블록 a 에서 b 쪽으로 선이 나가는 자리. 아래로 나가는 선은 옆면 두께만큼 더 내린다.
     *
     * @param a 선이 나가는 노드
     * @param b 선이 향하는 노드
     * @returns 접점 { x, y }
     */
    function port(a, b) {
        var dx = b.x - a.x, dy = b.y - a.y;
        var s = 1.14 / (Math.abs(dx) / HW + Math.abs(dy) / HH);
        return { x: a.x + dx * s, y: a.y + dy * s + (dy > 0 ? BODY : 0) };
    }

    /**
     * 노드 아래(위쪽 노드는 위)에 적을 보유 · 대기 설명을 만든다.
     *
     * @param key 노드 이름
     * @param mask 단계에서 켜진 간선 4개
     * @returns 설명 글
     */
    function info(key, mask) {
        if (key === 'R1') return mask[0] ? '보유: P1' : '비어 있음';
        if (key === 'R2') return mask[1] ? '보유: P2' : '비어 있음';
        var held = key === 'P1' ? (mask[0] ? 'R1' : '-') : (mask[1] ? 'R2' : '-');
        var wait = key === 'P1' ? (mask[2] ? 'R2' : '-') : (mask[3] ? 'R1' : '-');
        return '보유 ' + held + ' · 대기 ' + wait;
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: '교착 상태',
        pad: 16,
        aspect: 1.35,
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'accent', text: '프로세스 P1' },
            { tone: 'calm', text: '프로세스 P2' },
            { tone: 'warn', text: '자원 R1' },
            { tone: 'ok', text: '자원 R2' }
        ],

        /**
         * 네모 모서리의 프로세스 · 자원 블록과 할당 · 요청 화살표를 그리고, 아래에 교착 조건 네 칸을 센다.
         * 새 간선은 고리가 달려 나가고, 교착 단계에서는 닫힌 고리를 따라 신호가 한 바퀴 돈다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            var at = STEPS.indexOf(step);
            var segs = EDGES.map(function (e) {
                var a = NODES[e[0]], b = NODES[e[1]];
                var p = port(a, b), q = port(b, a);
                return { x1: p.x, y1: p.y, x2: q.x, y2: q.y };
            });

            EDGES.forEach(function (e, i) {
                if (!step.mask[i]) return;
                var s = segs[i];
                var isNew = step.fresh === i;
                var prog = isNew ? k.ez(k.seg(t, 0.25, 0.95)) : null;
                var tone = step.dead ? 'bad' : NODES[e[0]].tone;
                k.link(svg, {
                    x1: s.x1, y1: s.y1, x2: s.x2, y2: s.y2, head: 9, tone: tone,
                    w: isNew ? 2.8 : 2.2,
                    op: isNew ? 0.92 : 0.7, dash: i >= 2 ? '7 5' : null,
                    t: isNew ? prog : undefined, ring: tone, ringR: 7
                });
                var vertical = i < 2;
                k.text(svg, {
                    x: vertical ? (s.x1 + s.x2) / 2 + (i === 0 ? -k.u(26) : k.u(26))
                        : (s.x1 + s.x2) / 2,
                    y: vertical ? (s.y1 + s.y2) / 2 : (s.y1 + s.y2) / 2 - k.u(14),
                    text: vertical ? '할당' : '요청', size: 10, bold: true, tone: tone, plate: true
                });
            });

            if (step.dead) {
                var seq = k.seg(t, 0.2, 1) * 4;
                var order = [2, 1, 3, 0];
                var ix = Math.min(3, Math.floor(seq));
                var sg = segs[order[ix]];
                var u = seq - ix;
                if (t > 0.2 && t < 1) {
                    k.circle(svg, {
                        cx: sg.x1 + (sg.x2 - sg.x1) * u, cy: sg.y1 + (sg.y2 - sg.y1) * u, r: 6,
                        fill: 'var(--s-warn)', op: 0.95
                    });
                }
            }

            Object.keys(NODES).forEach(function (key) {
                var n = NODES[key];
                var now = step.now.indexOf(key) >= 0;
                var lit = at === 0 || (key.charAt(1) === '1' ? at >= 1 : at >= 2);
                var state = now ? 'now' : (lit ? 'done' : 'idle');
                var rise = now ? 8 * k.back(k.seg(t, 0.1, 0.7)) : 0;
                k.box(svg, {
                    cx: n.x, cy: n.y, hw: HW, hh: HH, body: BODY, tone: step.dead ? 'bad' : n.tone,
                    state: state, rise: rise
                });
                k.text(svg, { x: n.x, y: n.y - rise, text: key, size: 12, bold: true });
                var ty = n.up ? n.y - HH - 24 : n.y + HH + BODY + 30;
                k.text(svg, {
                    x: n.x, y: ty - (n.up ? rise : 0), text: info(key, step.mask), size: 10,
                    dim: state === 'idle', tone: step.dead ? 'bad' : undefined
                });
                if (step.dead) k.fx(svg, { kind: 'burst', cx: n.x, cy: n.y, r: 12, tone: 'bad' });
            });

            if (step.dead) {
                k.text(svg, {
                    x: 0, y: -15, text: '고리 완성 — 교착', size: 11, bold: true, tone: 'bad', plate: true
                });
            }
            if (step.fixed) {
                k.text(svg, {
                    x: 0, y: -15, text: 'R1 → R2 순서로만 요청', size: 10, bold: true, tone: 'ok',
                    plate: true
                });
            }

            var cw = 36 + Math.max.apply(null, CHIPS.map(function (name) {
                return k.textW(name, 10.5);
            }));
            CHIPS.forEach(function (name, i) {
                var cx = i % 2 ? 6 : -cw - 6;
                var cy = 170 + Math.floor(i / 2) * 40;
                var on = i < step.chips;
                var tone = step.dead ? 'bad' : 'accent';
                k.cell(svg, {
                    x: cx, y: cy, w: cw, h: 32, r: 6, tone: tone,
                    state: on ? (i === step.chips - 1 && !step.dead && !step.fixed ? 'now' : 'done')
                        : 'idle'
                });
                var label = k.text(svg, {
                    x: cx + cw / 2, y: cy + 16, text: name, size: 10.5, bold: on, dim: !on
                });
                if (on && i === step.chips - 1 && !step.dead && !step.fixed) k.mark(label, 'label');
            });
        }
    });
})();