/**
 * SIMD 벡터화 — 2.5D 시각화
 *
 * 같은 덧셈을 한 번에 몇 개씩 하느냐의 이야기다. 스칼라는 한 쌍씩,
 * SIMD 는 레인 수만큼 한꺼번에 처리한다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var N = 8;
    var LANES = 4;
    var VECS = N / LANES;
    var A = [3, 7, 2, 9, 4, 1, 8, 5];
    var B = [1, 2, 5, 3, 6, 9, 2, 4];
    var CELL = 56, GAP = 10;
    var ROW_A = -170, ROW_B = -90, ROW_C = 130;

    var GOALS = [
        '같은 연산을 많은 원소에 되풀이하는 일이 어떤 모양인지',
        '스칼라 명령 하나가 다루는 데이터의 양',
        '벡터 레지스터의 레인이 무엇인지',
        '명령 수가 줄어도 시간이 같은 비율로 줄지 않는 이유'
    ];

    var STEPS = [
        {
            key: 'task', name: '할 일', kind: '원리', goal: 0,
            title: '같은 덧셈을 여덟 번',
            body: '배열 <code>A</code> 와 <code>B</code> 의 같은 자리 원소끼리 더해 <code>C</code> 를 만듭니다. '
                + '원소 <code>8</code> 개에 똑같은 덧셈을 적용하는 일입니다.',
            sc: 0, vc: 0,
            hud: [
                ['방식', '—', ''],
                ['덧셈 명령 수', '0 개', ''],
                ['끝난 원소', '0 / 8', '']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: '하는 일이 전부 같고 서로 영향을 주지 않습니다. 이런 모양일 때만 한꺼번에 처리할 수 있습니다.'
            },
            value: 0
        },
        {
            key: 'scalar1', name: '스칼라 1', kind: '원리', goal: 1,
            title: '스칼라 — 한 번에 한 쌍',
            body: '덧셈 명령 한 번이 원소 한 쌍만 처리합니다. <code>A[0] + B[0] = ' + (A[0] + B[0]) + '</code>. '
                + '명령 하나가 다루는 데이터는 언제나 하나입니다.',
            sc: 1, vc: 0,
            hud: [
                ['방식', '스칼라', ''],
                ['덧셈 명령 수', '1 개', ''],
                ['끝난 원소', '1 / 8', '']
            ],
            deltas: [
                ['~', '끝난 원소: 0 → 1']
            ],
            value: 1
        },
        {
            key: 'scalar8', name: '스칼라 8', kind: '함정', goal: 1,
            title: '여덟 번 되풀이해야 끝납니다',
            body: '원소가 8 개이므로 덧셈 명령도 <code>8</code> 개 필요합니다. 하는 일은 똑같은데 '
                + '명령어만 여덟 번 반복됩니다.',
            sc: N, vc: 0,
            hud: [
                ['방식', '스칼라', 'warn'],
                ['덧셈 명령 수', '8 개', 'warn'],
                ['끝난 원소', '8 / 8', 'good']
            ],
            deltas: [
                ['~', '덧셈 명령 수: 1 → 8'],
                ['-', '똑같은 일을 여덟 번 적는다']
            ],
            value: N
        },
        {
            key: 'simd1', name: 'SIMD 1', kind: '원리', goal: 2,
            title: 'SIMD — 레인 넷을 한꺼번에',
            body: '벡터 레지스터 하나에 원소 <code>4</code> 개를 담고 벡터 덧셈을 한 번 돌리면 '
                + '<code>A[0..3] + B[0..3]</code> 이 함께 계산됩니다. 이 칸 하나하나를 <code>레인</code> 이라고 합니다.',
            sc: N, vc: 1,
            hud: [
                ['방식', 'SIMD', 'good'],
                ['덧셈 명령 수', '1 개', 'good'],
                ['끝난 원소', '4 / 8', 'good']
            ],
            deltas: [
                ['~', '방식: 스칼라 → SIMD'],
                ['+', '명령 한 번에 원소 4 개']
            ],
            value: 1
        },
        {
            key: 'simd2', name: 'SIMD 2', kind: '원리', goal: 2,
            title: '두 번이면 끝납니다',
            body: '벡터 덧셈 <code>2</code> 번이면 원소 8 개가 모두 끝납니다. 같은 일을 하는 덧셈 명령이 '
                + '<code>8</code> 개에서 <code>2</code> 개로 줄었습니다. 레인 수만큼 줄어듭니다.',
            sc: N, vc: VECS,
            hud: [
                ['방식', 'SIMD', 'good'],
                ['덧셈 명령 수', '2 개', 'good'],
                ['끝난 원소', '8 / 8', 'good']
            ],
            deltas: [
                ['~', '덧셈 명령 수: 8 → 2'],
                ['+', '레인 수 4 만큼 줄었다']
            ],
            callout: {
                kind: 'tip',
                title: '알아두면 좋아요',
                body: '레인 수 = 레지스터 폭 ÷ 원소 크기입니다. 512비트에 32비트 float 이면 16 레인이 됩니다.'
            },
            value: VECS
        },
        {
            key: 'limit', name: '정리', kind: '트레이드오프', goal: 3,
            title: '명령이 줄어도 시간은 그만큼 안 줍니다',
            body: '덧셈 명령 수는 레인 수만큼 줄지만 실행 시간이 같은 비율로 줄지는 않습니다. '
                + '메모리에서 읽고 쓰는 시간이 그대로 남기 때문입니다. 원소가 메모리에 이어져 있지 않으면 '
                + '모으는 데 더 걸리기도 합니다.',
            sc: N, vc: VECS, warn: true,
            hud: [
                ['방식', 'SIMD', 'good'],
                ['덧셈 명령 수', '2 개', 'good'],
                ['실제 시간', '4 배는 아님', 'warn']
            ],
            deltas: [
                ['+', '명령 수는 레인 수만큼 줄어든다'],
                ['-', '메모리 읽고 쓰는 시간은 그대로'],
                ['-', '원소가 흩어져 있으면 모으는 비용이 든다']
            ],
            value: VECS
        }
    ];

    /**
     * i 번째 칸의 가운데 x.
     *
     * @param i 칸 번호
     * @returns 가운데 x
     */
    function colX(i) {
        var total = N * CELL + (N - 1) * GAP;
        return -total / 2 + CELL / 2 + i * (CELL + GAP);
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: 'SIMD 벡터화',
        pad: 16,
        aspect: 1.62,
        goals: GOALS,
        steps: STEPS,
        countIndex: 1,
        countUnit: '개',
        legend: [
            { tone: 'accent', text: '아직 안 더한 원소' },
            { tone: 'calm', text: '이미 더한 원소' },
            { tone: 'ok', text: '이번 명령이 한꺼번에 처리' },
            { tone: 'warn', text: '다 더한 결과' }
        ],

        /**
         * 배열 A · B 를 더해 C 를 채우는 과정을 그린다.
         * 스칼라는 한 쌍씩, SIMD 는 레인 묶음씩 밝힌다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            var done = step.vc > 0 ? step.vc * LANES : step.sc;
            var gi0 = -1, gi1 = -1;
            if (step.vc > 0) {
                gi0 = (step.vc - 1) * LANES;
                gi1 = gi0 + LANES - 1;
            } else if (step.sc > 0 && step.sc < N) {
                gi0 = gi1 = step.sc - 1;
            }

            /**
             * 값 한 줄을 그린다. 묶음 안의 칸은 밝힌다.
             *
             * @param y 줄의 y
             * @param arr 칸에 쓸 값 목록
             * @param label 줄 이름
             * @param tone 묶음 밖 칸의 톤
             */
            function row(y, arr, label, tone) {
                k.text(svg, {
                    x: colX(0) - CELL / 2 - k.u(16), y: y, anchor: 'end',
                    text: label, size: 10, bold: true
                });
                for (var i = 0; i < N; i++) {
                    var inGroup = i >= gi0 && i <= gi1;
                    k.cell(svg, {
                        x: colX(i) - CELL / 2, y: y - k.u(17), w: CELL, h: k.u(34), r: 4,
                        tone: inGroup ? 'ok' : (i < done ? 'calm' : tone),
                        state: inGroup ? 'now' : (i < done ? 'done' : 'idle')
                    });
                    k.text(svg, { x: colX(i), y: y, text: String(arr[i]), size: 10, bold: true });
                }
            }

            row(ROW_A, A, 'A', 'accent');
            row(ROW_B, B, 'B', 'accent');

            var ex = step.vc > 0 ? (colX(gi0) + colX(gi1)) / 2 : (gi0 >= 0 ? colX(gi0) : 0);
            var ew = step.vc > 0
                ? Math.max((colX(gi1) - colX(gi0)) / 2 + CELL / 2 + k.u(10),
                    k.textW('벡터 덧셈 — 레인 ' + LANES + ' 개', 10) / 2 + k.u(34))
                : Math.max(CELL / 2 + k.u(10), k.textW('덧셈 — 한 쌍', 10) / 2 + k.u(34));
            var active = gi0 >= 0;
            k.box(svg, {
                cx: active ? ex : 0, cy: 10, hw: active ? ew : k.u(90), hh: 24, body: 30,
                tone: step.vc > 0 ? 'ok' : 'accent', state: active ? 'now' : 'idle'
            });
            k.text(svg, {
                x: active ? ex : 0, y: 10 + k.u(2),
                text: step.vc > 0 ? '벡터 덧셈 — 레인 ' + LANES + ' 개' : (active ? '덧셈 — 한 쌍' : '덧셈 장치'),
                size: 10, bold: true, dim: !active
            });

            if (active) {
                for (var j = gi0; j <= gi1; j++) {
                    k.link(svg, {
                        x1: colX(j), y1: ROW_B + k.u(19), x2: colX(j), y2: 10 - 24 - k.u(4),
                        arrow: 'end', head: 7, tone: 'ok', w: 1.8, op: 0.55
                    });
                    k.link(svg, {
                        x1: colX(j), y1: 10 + 24 + 30 + k.u(6), x2: colX(j), y2: ROW_C - k.u(19),
                        arrow: 'end', head: 7, tone: 'warn', w: 1.8, op: 0.55
                    });
                }
            }

            k.text(svg, {
                x: colX(0) - CELL / 2 - k.u(16), y: ROW_C, anchor: 'end',
                text: 'C', size: 10, bold: true
            });
            for (var m = 0; m < N; m++) {
                var filled = m < done;
                k.cell(svg, {
                    x: colX(m) - CELL / 2, y: ROW_C - k.u(17), w: CELL, h: k.u(34), r: 4,
                    tone: 'warn', state: filled ? 'done' : 'idle'
                });
                if (filled) {
                    k.text(svg, {
                        x: colX(m), y: ROW_C, text: String(A[m] + B[m]), size: 10, bold: true
                    });
                }
            }

            k.text(svg, {
                x: 0, y: ROW_C + k.u(44),
                text: step.vc > 0 ? '벡터 덧셈 ' + step.vc + ' 번 · 원소 ' + done + ' 개 끝'
                    : (step.sc > 0 ? '덧셈 명령 ' + step.sc + ' 번 · 원소 ' + done + ' 개 끝'
                        : '아직 시작 전'),
                size: 10.5, bold: true,
                tone: step.vc > 0 ? 'ok' : (step.sc >= N ? 'warn' : undefined), plate: true
            });

            if (step.warn) {
                k.text(svg, {
                    x: 0, y: ROW_C + k.u(68),
                    text: '메모리에서 읽고 쓰는 시간은 줄지 않습니다', size: 9,
                    tone: 'warn', plate: true
                });
            }
        }
    });
})();