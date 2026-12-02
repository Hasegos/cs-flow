/**
 * 메모리 관리 — 2.5D 시각화
 *
 * 512KB 메모리를 가로 막대 하나로 놓고 프로세스가 이어 붙는 연속 할당을 보여 준다. P2 가 끝나 구멍이 생기면
 * 여유가 충분한데도 P4 가 실패하고(외부 단편화), 마지막에 64KB 프레임으로 나눈 페이징이 이를 푼다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var X0 = -256, PX = 1;
    var BAR_Y = 30, HH = 18, BODY = 22;
    var NAME_Y = BAR_Y + HH + BODY + 26;
    var TONE = { P1: 'accent', P2: 'calm', P3: 'warn', P4: 'ok', hole: 'bad', free: 'calm' };

    var GOALS = [
        '연속 할당이 프로세스를 메모리에 통째로 이어 붙인다는 것',
        '프로세스가 끝나면 사이에 구멍이 남는 이유',
        '여유가 충분해도 연속 공간이 없으면 실패하는 외부 단편화',
        '페이징이 연속 공간 요구를 없애는 방식'
    ];

    var STEPS = [
        {
            key: 'start', name: '초기 상태', kind: '원리', goal: 0,
            title: '비어 있는 512KB',
            body: '연속 할당은 프로세스에 메모리의 <code>연속된</code> 공간을 통째로 줍니다. 구조가 단순하지만 '
                + '프로세스가 들고 나다 보면 단편화가 쌓입니다.',
            now: ['free'], segs: [['free', 512]],
            hud: [
                ['여유 메모리', '512KB', ''],
                ['연속 최대 공간', '512KB', ''],
                ['프로세스', '0 개', '']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: '연속 할당에서는 프로세스가 필요로 하는 크기만큼의 이어진 빈 공간이 있어야 합니다.'
            },
            wide: true
        },
        {
            key: 'p1', name: 'P1 할당', kind: '원리', goal: 0,
            title: 'P1(128KB) 이 앞쪽에 적재됩니다',
            body: '연속된 128KB 가 P1 에 할당되고 나머지 <code>384KB</code> 가 여유로 남습니다.',
            now: ['P1'], segs: [['P1', 128], ['free', 384]],
            hud: [
                ['여유 메모리', '384KB', ''],
                ['연속 최대 공간', '384KB', ''],
                ['프로세스', '1 개', '']
            ],
            deltas: [
                ['+', 'P1 128KB 할당'],
                ['~', '여유: 512 → 384KB']
            ]
        },
        {
            key: 'p2', name: 'P2 할당', kind: '원리', goal: 0,
            title: 'P2(256KB) 가 바로 뒤에 붙습니다',
            body: 'P1 바로 뒤에 연속된 256KB 를 할당합니다. 남은 여유는 <code>128KB</code> 이고 두 프로세스는 서로 이어져 있습니다.',
            now: ['P2'],
            segs: [['P1', 128], ['P2', 256], ['free', 128]],
            hud: [
                ['여유 메모리', '128KB', ''],
                ['연속 최대 공간', '128KB', ''],
                ['프로세스', '2 개', '']
            ],
            deltas: [
                ['+', 'P2 256KB 할당'],
                ['~', '여유: 384 → 128KB']
            ]
        },
        {
            key: 'p3', name: 'P3 할당', kind: '원리', goal: 0,
            title: 'P3(64KB) 로 메모리가 거의 찹니다',
            body: 'P1 128 + P2 256 + P3 64 로 448KB 를 쓰고 <code>64KB</code> 만 남았습니다. 프로세스들이 모두 연속해 '
                + '있습니다.',
            now: ['P3'],
            segs: [['P1', 128], ['P2', 256], ['P3', 64], ['free', 64]],
            hud: [
                ['여유 메모리', '64KB', 'warn'],
                ['연속 최대 공간', '64KB', 'warn'],
                ['프로세스', '3 개', '']
            ],
            deltas: [
                ['+', 'P3 64KB 할당'],
                ['~', '여유: 128 → 64KB']
            ]
        },
        {
            key: 'hole', name: 'P2 종료 · 구멍', kind: '함정', goal: 1,
            title: 'P2 가 끝나 한가운데 구멍이 생깁니다',
            body: 'P2 가 종료되어 256KB 가 비었습니다. P1 과 P3 사이에 <code>구멍(Hole)</code> 이 생겼고, 총 여유는 320KB '
                + '이지만 연속된 최대 공간은 256KB 입니다. 이것이 외부 단편화입니다.',
            now: ['hole'], frag: true,
            segs: [['P1', 128], ['hole', 256], ['P3', 64], ['free', 64]],
            hud: [
                ['여유 메모리', '320KB', ''],
                ['연속 최대 공간', '256KB', 'bad'],
                ['프로세스', '2 개', '']
            ],
            deltas: [
                ['-', 'P2 256KB 해제'],
                ['~', '여유는 둘로 갈라졌다']
            ],
            callout: {
                kind: 'warn',
                title: '외부 단편화',
                body: '총 여유 메모리가 충분해도 이어져 있지 않으면 쓸 수 없는 상태입니다.'
            }
        },
        {
            key: 'fail', name: 'P4 요청 실패', kind: '함정', goal: 2,
            title: 'P4(320KB) 의 요청이 실패합니다',
            body: '320KB 를 요청했는데 총 여유가 딱 320KB 입니다. 하지만 연속된 최대 공간은 <code>256KB</code> 뿐이라 할당에 '
                + '실패합니다. 프로세스를 모두 옮겨 구멍을 합치는 압축(compaction)은 비용이 매우 큽니다.',
            now: ['req'], frag: true, fail: true,
            segs: [['P1', 128], ['hole', 256], ['P3', 64], ['free', 64]],
            hud: [
                ['요청', '320KB', 'bad'],
                ['연속 최대 공간', '256KB', 'bad'],
                ['결과', '실패', 'bad']
            ],
            deltas: [
                ['-', '320KB 요청: 연속 공간 256KB 로 부족'],
                ['-', '압축은 모든 프로세스를 옮겨야 한다']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: '여유의 총량이 아니라 가장 큰 연속 공간이 할당 성공을 결정합니다.'
            }
        },
        {
            key: 'paging', name: '페이징', kind: '원리', goal: 3,
            title: '64KB 프레임으로 나눠 흩어 놓습니다',
            body: '메모리를 64KB 프레임 8 개로 나누고 P4(320KB) 도 64KB 페이지 5 개로 나눕니다. 페이지는 빈 프레임 '
                + '<code>F2~F5, F7</code> 에 이어지지 않게 놓아도 됩니다. 외부 단편화가 사라집니다.',
            now: ['P4'], paging: true, segs: [],
            hud: [
                ['프레임', '8 개', ''],
                ['P4 페이지', '5 개', 'good'],
                ['결과', '성공', 'good']
            ],
            deltas: [
                ['+', 'P4 페이지 5 개를 빈 프레임에 배치'],
                ['~', '연속 공간이 필요 없다']
            ],
            callout: {
                kind: 'tip',
                title: '알아두면 좋아요',
                body: '대신 마지막 페이지에 남는 공간(내부 단편화)과 주소 변환 비용이 생깁니다.'
            },
            wide: true
        }
    ];

    var FRAMES = [
        ['P1', 'P1-0'],
        ['P1', 'P1-1'],
        ['P4', 'P4-0'],
        ['P4', 'P4-1'],
        ['P4', 'P4-2'],
        ['P4', 'P4-3'],
        ['P3', 'P3-0'],
        ['P4', 'P4-4']
    ];

    /**
     * 막대 안 구역 이름.
     *
     * @param id 구역 아이디
     * @returns 블록에 적을 이름
     */
    function label(id) {
        return id === 'hole' ? 'HOLE' : (id === 'free' ? '여유' : id);
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: '메모리 관리',
        pad: 16,
        aspect: 1.25,
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'accent', text: 'P1' },
            { tone: 'calm', text: 'P2 · 여유' },
            { tone: 'warn', text: 'P3' },
            { tone: 'ok', text: 'P4' },
            { tone: 'bad', text: '구멍(외부 단편화)' }
        ],

        /**
         * 512KB 메모리 막대에 프로세스 · 구멍 · 여유 구역을 크기대로 놓는다. 실패 단계에서는 위에 P4 요청 블록을
         * 띄우고, 페이징 단계에서는 막대를 프레임 여덟 칸으로 나눠 P4 페이지를 흩어 놓는다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            if (!step.fail) {
                k.text(svg, {
                    x: X0, y: BAR_Y - HH - 48, text: '물리 메모리 512KB', size: 11, bold: true,
                    anchor: 'start'
                });
            }

            if (step.paging) {
                FRAMES.forEach(function (f, i) {
                    var cx = -177 + (i % 4) * 118;
                    var cy = BAR_Y + (i < 4 ? -20 : 95);
                    var now = f[0] === 'P4';
                    var rise = now ? 8 * k.back(k.seg(t, 0.15 + i * 0.05, 0.6 + i * 0.05)) : 0;
                    k.box(svg, {
                        cx: cx, cy: cy, hw: 52, hh: HH, body: BODY, tone: TONE[f[0]],
                        state: now ? 'now' : 'done', rise: rise
                    });
                    k.text(svg, { x: cx, y: cy - rise, text: 'F' + i, size: 11, bold: true });
                    k.text(svg, {
                        x: cx, y: cy + HH + BODY + 26, text: f[1], size: 11, bold: now,
                        tone: now ? 'ok' : undefined
                    });
                });
                k.text(svg, {
                    x: 0, y: BAR_Y + 95 + HH + BODY + 84, text: 'P4 페이지 → F2 · F3 · F4 · F5 · F7',
                    size: 11.5, bold: true, tone: 'ok', plate: true, wrap: 520
                });
                return;
            }

            var acc = 0;
            step.segs.forEach(function (sg) {
                var id = sg[0], size = sg[1];
                var cx = X0 + (acc + size / 2) * PX;
                var hw = size * PX / 2 - 1.5;
                acc += size;
                var now = step.now.indexOf(id) >= 0;
                var proc = id.charAt(0) === 'P';
                var state = now ? 'now' : (proc || id === 'hole' ? 'done' : 'idle');
                var rise = now ? 8 * k.back(k.seg(t, 0.1, 0.7)) : 0;
                k.box(svg, {
                    cx: cx, cy: BAR_Y, hw: hw, hh: HH, body: BODY, tone: TONE[id], state: state,
                    rise: rise
                });
                k.text(svg, {
                    x: cx, y: BAR_Y - rise, text: label(id), size: 11, bold: true,
                    dim: state === 'idle'
                });
                k.mark(k.text(svg, {
                    x: cx, y: NAME_Y, text: size + 'KB', size: 11, dim: state === 'idle'
                }), 'label');
            });

            if (step.frag) {
                k.text(svg, {
                    x: 0, y: NAME_Y + 66, text: '총 여유 320KB · 연속 최대 256KB', size: 11.5, bold: true,
                    tone: 'bad', plate: true, wrap: 520
                });
            }

            if (step.fail) {
                var rise2 = 8 * k.back(k.seg(t, 0.1, 0.7));
                k.link(svg, {
                    x1: 0, y1: -62, x2: 0, y2: BAR_Y - HH - 10, head: 9, tone: 'bad', w: 2.4,
                    op: 0.8, dash: '6 5'
                });
                k.box(svg, {
                    cx: 0, cy: -110, hw: 90, hh: HH, body: BODY, tone: 'ok', state: 'now',
                    rise: rise2
                });
                k.text(svg, { x: 0, y: -110 - rise2, text: 'P4 요청', size: 11, bold: true });
                k.text(svg, {
                    x: 16, y: -110 + HH + BODY + 36, text: '320KB 가 이어져야 한다', size: 10.5,
                    anchor: 'start',
                    wrap: 240
                });
                k.fx(svg, { kind: 'burst', cx: 0, cy: BAR_Y, r: 14, tone: 'bad' });
                k.fxCross(svg, { cx: 0, cy: BAR_Y, r: 7 });
            }
        }
    });
})();