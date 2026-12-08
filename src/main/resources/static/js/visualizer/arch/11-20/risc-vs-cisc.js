/**
 * RISC 와 CISC — 2.5D 시각화
 *
 * 똑같은 일을 두 설계가 각각 몇 개의 명령어로 적는지 나란히 놓는다.
 * 명령어 수가 적다고 빠른 것도, 많다고 느린 것도 아니라는 것이 요점이다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var CISC_I = [
        { text: 'add [x], r1', note: '읽고 더해 쓰기까지' }
    ];

    var RISC_I = [
        { text: 'lw  t0, x', note: '메모리에서 읽어 온다' },
        { text: 'add t0, t0, a1', note: '레지스터끼리 더한다' },
        { text: 'sw  t0, x', note: '메모리에 쓴다' }
    ];

    var UOPS = ['읽기', '덧셈', '쓰기'];
    var CISC = { cx: -215, cy: -100, hh: 26, body: 32 };
    var RISC = { cx: 215, cy: -100, hh: 26, body: 32 };
    var TASK_Y = -262;

    var GOALS = [
        '같은 일을 두 설계가 어떻게 다르게 적는지',
        '메모리 접근을 어디까지 허용하느냐의 차이',
        '요즘 x86 안쪽이 어떻게 생겼는지',
        '명령어 수와 실제 속도가 왜 다른 이야기인지'
    ];

    var STEPS = [
        {
            key: 'task', name: '할 일', kind: '원리', goal: 0,
            title: '같은 일을 시킵니다',
            body: '메모리에 있는 변수 <code>x</code> 에 레지스터 값을 더해 다시 <code>x</code> 에 저장합니다. '
                + '이 한 가지 일을 x86(CISC)과 RISC-V(RISC)가 어떻게 적는지 견줍니다.',
            c: 0, r: 0, uop: false,
            hud: [
                ['CISC 명령어', '—', ''],
                ['RISC 명령어', '—', ''],
                ['하는 일', 'x = x + r1', '']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: '명령어 집합은 "CPU 에게 무엇을 한 번에 시킬 수 있는가" 의 약속입니다.'
            },
            value: 0
        },
        {
            key: 'cisc', name: 'CISC', kind: '원리', goal: 1,
            title: 'CISC — 한 줄로 끝냅니다',
            body: '<code>add [x], r1</code> 한 개로 메모리 읽기 · 덧셈 · 메모리 쓰기를 모두 합니다. '
                + '연산 명령어가 메모리를 직접 다룰 수 있는 것이 CISC 의 특징입니다.',
            c: 1, r: 0, uop: false,
            hud: [
                ['CISC 명령어', '1 개', 'good'],
                ['RISC 명령어', '—', ''],
                ['하는 일', 'x = x + r1', '']
            ],
            deltas: [
                ['+', '명령어 하나로 끝'],
                ['-', '그 하나가 하는 일이 많다']
            ],
            value: 0
        },
        {
            key: 'risc', name: 'RISC', kind: '원리', goal: 1,
            title: 'RISC — 셋으로 나눠 적습니다',
            body: 'RISC 는 메모리 접근을 <code>lw</code> · <code>sw</code> 만 하게 정해 두었습니다. '
                + '읽고, 레지스터끼리 더하고, 다시 쓰는 세 줄이 됩니다. 명령어 하나가 하는 일은 아주 단순합니다.',
            c: 1, r: 3, uop: false,
            hud: [
                ['CISC 명령어', '1 개', ''],
                ['RISC 명령어', '3 개', 'warn'],
                ['하는 일', 'x = x + r1', '']
            ],
            deltas: [
                ['~', 'RISC 명령어: — → 3 개'],
                ['+', '명령어마다 하는 일이 단순하고 균일하다']
            ],
            callout: {
                kind: 'tip',
                title: '알아두면 좋아요',
                body: '이것을 load/store 구조라고 합니다. 연산은 레지스터끼리만, 메모리는 전용 명령으로만 건드립니다.'
            },
            value: 3
        },
        {
            key: 'uop', name: '마이크로 연산', kind: '원리', goal: 2,
            title: '그런데 x86 안쪽을 열어 보면',
            body: '요즘 x86 CPU 는 복잡한 명령어를 안에서 더 단순한 <code>마이크로 연산</code> 으로 쪼개 실행합니다. '
                + '겉모습은 CISC 인데 안쪽 실행은 RISC 와 비슷해졌습니다.',
            c: 1, r: 3, uop: true,
            hud: [
                ['CISC 명령어', '1 개 → 3 연산', 'warn'],
                ['RISC 명령어', '3 개', ''],
                ['하는 일', 'x = x + r1', '']
            ],
            deltas: [
                ['+', '겉: 명령어 1 개'],
                ['~', '속: 마이크로 연산 3 개'],
                ['-', '쪼개는 일 자체가 디코더의 짐']
            ],
            value: 3
        },
        {
            key: 'blur', name: '정리', kind: '트레이드오프', goal: 3,
            title: '명령어 수로 빠르기를 재지 않습니다',
            body: 'RISC 는 단순한 명령어를 많이, CISC 는 복잡한 명령어를 적게 쓰는 설계입니다. '
                + '명령어가 적다고 빠른 것도, 많다고 느린 것도 아닙니다. '
                + '두 방식의 경계는 예전보다 많이 흐려졌습니다.',
            c: 1, r: 3, uop: true,
            hud: [
                ['CISC 명령어', '1 개 → 3 연산', ''],
                ['RISC 명령어', '3 개', ''],
                ['실제 차이', '거의 없음', 'good']
            ],
            deltas: [
                ['+', 'RISC — 디코딩이 쉽고 파이프라인에 맞다'],
                ['+', 'CISC — 코드가 짧아 명령어 캐시에 유리하다'],
                ['-', '어느 쪽이 낫다고 잘라 말할 수 없다']
            ],
            callout: {
                kind: 'warn',
                title: '함정',
                body: '"RISC 가 빠르다" 는 말은 1980년대 비교에서 온 것입니다. 지금은 구현과 공정이 훨씬 큰 영향을 줍니다.'
            },
            value: 3
        }
    ];

    /**
     * 명령어 줄 하나. 칸, 명령어 글자, 풀이를 그린다.
     *
     * @param k 그리기 도구 묶음(kit)
     * @param svg 그릴 부모 요소
     * @param x 가운데 x
     * @param y 가운데 y
     * @param w 칸 폭
     * @param item 명령어 { text, note }
     * @param tone 톤
     * @param on 이번 단계에 밝힐지
     */
    function insRow(k, svg, x, y, w, item, tone, on) {
        k.cell(svg, {
            x: x - w / 2, y: y - k.u(16), w: w, h: k.u(32), r: 4,
            tone: tone, state: on ? 'now' : 'idle'
        });
        k.text(svg, { x: x, y: y, text: item.text, size: 9.5, bold: true, dim: !on });
        k.text(svg, { x: x, y: y + k.u(32), text: item.note, size: 8.5, dim: !on, plate: true });
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: 'RISC 와 CISC',
        pad: 16,
        aspect: 1.25,
        goals: GOALS,
        steps: STEPS,
        countIndex: 1,
        countUnit: '개',
        legend: [
            { tone: 'warn', text: 'CISC — 복잡한 명령어 적게' },
            { tone: 'ok', text: 'RISC — 단순한 명령어 많이' },
            { tone: 'calm', text: '시킬 일 · 아직 안 가는 길' }
        ],

        /**
         * 같은 연산 x = x + r1 을 CISC · RISC 명령어 목록으로 나란히 그린다.
         * 마이크로 연산 단계에서는 CISC 명령이 쪼개지는 모습을 덧그린다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            var taskHw = k.textW('x = x + r1', 11) * 0.76 + 18;
            var colHw = k.textW('RISC', 10.5) * 0.76 + 60;
            var insW = 30 + Math.max.apply(null, CISC_I.concat(RISC_I).map(function (item) {
                return k.textW(item.text, 9.5);
            }));
            k.box(svg, {
                cx: 0, cy: TASK_Y, hw: taskHw, hh: 25, body: 30, tone: 'calm', state: 'now'
            });
            k.text(svg, { x: 0, y: TASK_Y + k.u(2), text: 'x = x + r1', size: 11, bold: true });
            k.text(svg, {
                x: 0, y: TASK_Y + 25 + 30 + k.u(24),
                text: '메모리 변수 하나를 고친다', size: 8.5, plate: true
            });

            [
                [CISC, 'CISC', 'x86', 'warn', CISC_I, step.c],
                [RISC, 'RISC', 'RISC-V', 'ok', RISC_I, step.r]
            ].forEach(function (one) {
                var B = one[0], name = one[1], isa = one[2], tone = one[3];
                var list = one[4], n = one[5];
                var on = n > 0;

                k.link(svg, {
                    x1: (B.cx < 0 ? -1 : 1) * (taskHw + 4), y1: TASK_Y + 15,
                    x2: B.cx, y2: B.cy - B.hh - k.u(6),
                    arrow: on ? 'end' : 'none', head: 9,
                    tone: on ? tone : 'calm', w: on ? 2.6 : 2, op: on ? 0.85 : 0.28,
                    dash: on ? null : '7 6'
                });

                k.box(svg, {
                    cx: B.cx, cy: B.cy, hw: colHw, hh: B.hh, body: B.body,
                    tone: tone, state: on ? 'now' : 'idle'
                });
                k.icon(svg, {
                    x: B.cx, y: B.cy - k.u(15), kind: 'file', size: 13, op: on ? 0.85 : 0.35
                });
                k.text(svg, {
                    x: B.cx, y: B.cy + k.u(11), text: name, size: 10.5, bold: true, dim: !on
                });

                var y0 = B.cy + B.hh + B.body + k.u(42);
                for (var i = 0; i < list.length; i++) {
                    insRow(k, svg, B.cx, y0 + i * k.u(64), insW, list[i], tone, i < n);
                }
                if (on) {
                    k.mark(k.text(svg, {
                        x: B.cx, y: y0 + list.length * k.u(64) + k.u(list.length === 1 ? 14 : 4),
                        text: isa + ' · 명령어 ' + n + ' 개', size: 10, bold: true, tone: tone,
                        plate: true
                    }), 'label');
                }
            });

            if (step.uop) {
                var uy = CISC.cy + CISC.hh + CISC.body + k.u(42) + k.u(112);
                var uw = k.textW(UOPS[0], 8.5) + 24, ugap = k.u(8);
                var tw = UOPS.length * uw + (UOPS.length - 1) * ugap;
                for (var j = 0; j < UOPS.length; j++) {
                    var ux = CISC.cx - tw / 2 + uw / 2 + j * (uw + ugap);
                    k.cell(svg, {
                        x: ux - uw / 2, y: uy - k.u(13), w: uw, h: k.u(26), r: 3,
                        tone: 'ok', state: 'now'
                    });
                    k.text(svg, { x: ux, y: uy, text: UOPS[j], size: 8.5, bold: true });
                }
                ['안에서는 마이크로 연산', '3 개로 쪼갠다'].forEach(function (line, li) {
                    k.text(svg, {
                        x: CISC.cx, y: uy + k.u(32 + li * 20), text: line, size: 8.5, tone: 'ok',
                        plate: true
                    });
                });
                k.fx(svg, { cx: CISC.cx, cy: uy, r: 30, kind: 'moved', tone: 'ok' });
            }
        }
    });
})();