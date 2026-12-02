/**
 * NUMA — 2.5D 시각화
 *
 * 메모리 하나를 모두가 나눠 쓰는 그림(UMA)에서, 메모리를 쪼개 CPU 옆에 붙인
 * 그림(NUMA)으로 옮겨 간다. 같은 읽기라도 어느 메모리냐에 따라 거리가 달라진다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var LOCAL = 10, REMOTE = 21;

    var CPU = [
        { cx: -185, cy: -80, hw: 62, hh: 25, body: 32, name: 'CPU 0' },
        { cx: 185, cy: -80, hw: 62, hh: 25, body: 32, name: 'CPU 1' }
    ];

    var MEM = [
        { cx: -185, cy: 105, hw: 62, hh: 24, body: 30, name: '메모리 0' },
        { cx: 185, cy: 105, hw: 62, hh: 24, body: 30, name: '메모리 1' }
    ];

    var SHARED = { cx: 0, cy: 105, hw: 96, hh: 26, body: 32 };

    var GOALS = [
        'UMA 가 CPU 를 늘릴 때 무엇에 막히는지',
        'NUMA 가 메모리를 어떻게 나눠 붙이는지',
        '로컬 접근과 원격 접근의 차이',
        '왜 "불균일"이라는 이름이 붙었는지'
    ];

    var STEPS = [
        {
            key: 'uma', name: 'UMA', kind: '원리', goal: 0,
            title: '메모리 하나를 모두가 나눠 씁니다',
            body: '<code>UMA</code> 는 모든 CPU 가 하나의 메모리를 같은 경로로 씁니다. 어느 CPU 가 어느 주소를 읽든 '
                + '걸리는 시간이 같습니다. 그래서 균일(Uniform) 접근입니다.',
            mode: 'uma', hit: -1, busy: false,
            hud: [
                ['구조', 'UMA', ''],
                ['접근 거리', '모두 같음', ''],
                ['메모리', '1 개 공용', '']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: '모두가 같은 길을 쓴다는 것은 공평하다는 뜻이자, 그 길이 좁으면 다 같이 막힌다는 뜻입니다.'
            },
            value: 0, wide: true
        },
        {
            key: 'bottleneck', name: '병목', kind: '함정', goal: 0,
            title: 'CPU 를 늘리면 길에서 막힙니다',
            body: 'CPU 가 늘어나도 버스와 메모리 컨트롤러는 그대로입니다. 모두 같은 길을 나눠 쓰니 경쟁이 심해지고, '
                + '여기가 UMA 를 더 키우지 못하게 막는 병목이 됩니다.',
            mode: 'uma', hit: -1, busy: true,
            hud: [
                ['구조', 'UMA', 'bad'],
                ['접근 거리', '경쟁으로 늘어남', 'bad'],
                ['메모리', '1 개 공용', 'bad']
            ],
            deltas: [
                ['-', 'CPU 가 늘수록 버스 경쟁이 심해진다'],
                ['-', '대역폭은 그대로']
            ],
            value: 0
        },
        {
            key: 'numa', name: 'NUMA', kind: '원리', goal: 1,
            title: '메모리를 쪼개 CPU 옆에 붙입니다',
            body: '메모리를 여러 개로 나눠 각 CPU 에 직접 붙입니다. CPU 와 거기 붙은 메모리를 묶어 <code>노드</code> 라고 합니다. '
                + '노드끼리는 인터커넥트로 이어집니다.',
            mode: 'numa', hit: -1, busy: false,
            hud: [
                ['구조', 'NUMA', 'good'],
                ['접근 거리', '어디냐에 따라 다름', ''],
                ['메모리', '노드마다 1 개', 'good']
            ],
            deltas: [
                ['~', '구조: UMA → NUMA'],
                ['+', '길이 노드 수만큼 늘어난다']
            ],
            value: 0, wide: true
        },
        {
            key: 'local', name: '로컬', kind: '원리', goal: 2,
            title: '로컬 접근 — 바로 옆 메모리',
            body: '노드 0 의 CPU 가 노드 0 의 메모리를 읽습니다. 자기 옆에 붙어 있어 길이 짧습니다. '
                + '거리 <code>' + LOCAL + '</code> 로 가장 빠릅니다.',
            mode: 'numa', hit: 0, busy: false,
            hud: [
                ['구조', 'NUMA', 'good'],
                ['접근 거리', String(LOCAL), 'good'],
                ['메모리', '노드 0 (로컬)', 'good']
            ],
            deltas: [
                ['~', '읽는 곳: — → 노드 0 메모리'],
                ['+', '인터커넥트를 지나지 않는다']
            ],
            value: LOCAL
        },
        {
            key: 'remote', name: '원격', kind: '트레이드오프', goal: 2,
            title: '원격 접근 — 남의 노드까지',
            body: '노드 0 의 CPU 가 노드 1 의 메모리를 읽으면 인터커넥트를 건너 상대 노드까지 가야 합니다. '
                + '거리 <code>' + REMOTE + '</code> — 로컬의 두 배가 넘습니다.',
            mode: 'numa', hit: 1, busy: false,
            hud: [
                ['구조', 'NUMA', 'warn'],
                ['접근 거리', String(REMOTE), 'bad'],
                ['메모리', '노드 1 (원격)', 'bad']
            ],
            deltas: [
                ['~', '읽는 곳: 노드 0 → 노드 1 메모리'],
                ['~', '거리: ' + LOCAL + ' → ' + REMOTE],
                ['-', '인터커넥트를 한 번 건넌다']
            ],
            callout: {
                kind: 'warn',
                title: '주의',
                body: '스레드가 다른 노드로 옮겨 가면 쓰던 데이터는 그대로 남아 모든 접근이 원격이 됩니다. 스레드를 노드에 고정하거나 '
                    + '페이지를 옮겨야 합니다.'
            },
            value: REMOTE
        },
        {
            key: 'name', name: '정리', kind: '트레이드오프', goal: 3,
            title: '그래서 "불균일"입니다',
            body: '어느 메모리를 읽느냐에 따라 걸리는 시간이 달라서 <code>Non-Uniform</code> 입니다. '
                + '대신 CPU 마다 자기 메모리를 가지므로, 접근이 고루 흩어지면 대역폭이 노드 수만큼 늘어납니다.',
            mode: 'numa', hit: -1, busy: false,
            hud: [
                ['구조', 'NUMA', 'good'],
                ['접근 거리', LOCAL + ' 또는 ' + REMOTE, ''],
                ['메모리', '노드마다 1 개', 'good']
            ],
            deltas: [
                ['+', '접근이 흩어지면 대역폭이 노드 수만큼'],
                ['-', '쏠리면 원격 접근이 늘어 느려진다']
            ],
            value: 0, wide: true
        }
    ];

    window.CsFlow.viz25.stage({
        mount: mount,
        title: 'NUMA',
        pad: 16,
        aspect: 1.62,
        goals: GOALS,
        steps: STEPS,
        countIndex: 1,
        countUnit: '',
        legend: [
            { tone: 'ok', text: '로컬 — 바로 옆 메모리' },
            { tone: 'bad', text: '원격 — 인터커넥트 건너' },
            { tone: 'calm', text: '쓰지 않는 길' }
        ],

        /**
         * UMA 단계는 공용 메모리 하나를, NUMA 단계는 노드별 메모리와 인터커넥트를 그린다.
         * 로컬 · 원격 읽기는 경로와 거리를 강조하고, UMA 병목은 붉게 칠한다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            var uma = step.mode === 'uma';

            CPU.forEach(function (c, i) {
                var live = step.hit >= 0 && i === 0;
                var rise = live ? 9 * k.back(k.seg(t, 0.15, 0.85)) : 0;
                k.box(svg, {
                    cx: c.cx, cy: c.cy, hw: c.hw, hh: c.hh, body: c.body,
                    tone: 'accent', state: live ? 'now' : 'done', rise: rise
                });
                k.icon(svg, {
                    x: c.cx, y: c.cy - rise - k.u(12), kind: 'chip', size: 13, op: 0.85
                });
                k.text(svg, {
                    x: c.cx, y: c.cy - rise + k.u(11), text: c.name, size: 10.5, bold: true
                });
            });

            if (uma) {
                CPU.forEach(function (c) {
                    k.link(svg, {
                        x1: c.cx, y1: c.cy + c.hh + c.body + k.u(8),
                        x2: SHARED.cx + (c.cx < 0 ? -30 : 30), y2: SHARED.cy - SHARED.hh - k.u(6),
                        arrow: 'end', head: 9,
                        tone: step.busy ? 'bad' : 'calm',
                        w: step.busy ? 3.2 : 2.4, op: step.busy ? 0.9 : 0.55
                    });
                });
                k.box(svg, {
                    cx: SHARED.cx, cy: SHARED.cy, hw: SHARED.hw, hh: SHARED.hh, body: SHARED.body,
                    tone: step.busy ? 'bad' : 'calm', state: 'now'
                });
                k.icon(svg, {
                    x: SHARED.cx, y: SHARED.cy - k.u(16), kind: 'stack', size: 13, op: 0.85
                });
                k.text(svg, {
                    x: SHARED.cx, y: SHARED.cy + k.u(11), text: '공용 메모리', size: 10.5, bold: true
                });
                k.text(svg, {
                    x: SHARED.cx, y: SHARED.cy + SHARED.hh + SHARED.body + k.u(26),
                    text: step.busy ? '버스 하나를 모두가 나눠 씁니다 — 여기가 병목' : '누가 읽든 같은 시간',
                    size: 8.5, tone: step.busy ? 'bad' : undefined, plate: true
                });
                if (step.busy) {
                    k.fx(svg, { cx: SHARED.cx, cy: SHARED.cy - SHARED.hh - k.u(20), r: 26,
                        kind: 'burst', tone: 'bad' });
                }
                return;
            }

            var inter = step.hit === 1;
            k.link(svg, {
                x1: CPU[0].cx + CPU[0].hw + k.u(8), y1: CPU[0].cy + k.u(6),
                x2: CPU[1].cx - CPU[1].hw - k.u(8), y2: CPU[1].cy + k.u(6),
                arrow: inter ? 'end' : 'none', head: 9,
                tone: inter ? 'bad' : 'calm', w: inter ? 3 : 2.2, op: inter ? 0.9 : 0.35,
                dash: inter ? null : '7 6', t: inter ? t : undefined, ring: inter
            });
            k.text(svg, {
                x: 0, y: CPU[0].cy + k.u(26),
                text: '인터커넥트', size: 9, bold: true,
                tone: inter ? 'bad' : undefined, dim: !inter, plate: true
            });

            MEM.forEach(function (m, i) {
                var hit = step.hit === i;
                var tone = step.hit < 0 ? 'calm' : (i === 0 ? 'ok' : 'bad');
                k.link(svg, {
                    x1: CPU[i].cx, y1: CPU[i].cy + CPU[i].hh + CPU[i].body + k.u(8),
                    x2: m.cx, y2: m.cy - m.hh - k.u(6),
                    arrow: (hit && i === 0) || (step.hit === 1 && i === 1) ? 'end' : 'none',
                    head: 9,
                    tone: hit ? tone : 'calm',
                    w: hit ? 3 : 2.2, op: hit ? 0.9 : 0.4,
                    dash: hit ? null : '7 6'
                });
                k.box(svg, {
                    cx: m.cx, cy: m.cy, hw: m.hw, hh: m.hh, body: m.body,
                    tone: hit ? tone : 'calm', state: hit ? 'now' : 'done'
                });
                k.icon(svg, {
                    x: m.cx, y: m.cy - k.u(16), kind: 'stack', size: 13, op: hit ? 0.9 : 0.6
                });
                k.text(svg, { x: m.cx, y: m.cy + k.u(11), text: m.name, size: 10.5, bold: true });
                if (hit) {
                    k.text(svg, {
                        x: m.cx, y: m.cy + m.hh + m.body + k.u(30),
                        text: i === 0 ? '로컬 · 거리 ' + LOCAL : '원격 · 거리 ' + REMOTE,
                        size: 9.5, bold: true, tone: tone, plate: true
                    });
                    k.fx(svg, {
                        cx: m.cx, cy: m.cy, r: 24, kind: i === 0 ? 'pop' : 'spot', tone: tone
                    });
                }
            });

            [0, 1].forEach(function (i) {
                k.text(svg, {
                    x: CPU[i].cx, y: CPU[i].cy - CPU[i].hh - k.u(28),
                    text: '노드 ' + i, size: 9.5, bold: true, dim: true
                });
            });
        }
    });
})();