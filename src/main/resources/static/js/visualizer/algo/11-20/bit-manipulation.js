/**
 * 비트 조작 트릭 — 2.5D 시각화
 *
 * 8비트 정수를 등각 블록 여덟 칸으로 놓는다. 위 두 줄이 피연산자, 아래 줄이 연산 결과이고
 * 결과 줄이 매 단계 밝아진다. 연산자 → 시프트 → n & (n-1) → 비트마스크 순서로 간다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var X0 = -175, PITCH = 50;
    var ROW_Y = [-96, 0, 96];
    var HW = 23, HH = 16, BODY = 12;
    var LAB = HH + 20;
    var A = 106, B = 60;
    var N = 12;
    var M = 84;

    var GOALS = [
        '비트 연산자가 자리마다 한꺼번에 일한다는 것',
        '시프트가 2의 거듭제곱 곱셈 · 나눗셈이 되는 이유',
        'n & (n - 1) 이 가장 낮은 1 을 지우는 이유',
        '정수 하나로 집합을 다루는 비트마스크'
    ];

    var STEPS = [
        {
            key: 'start', name: '두 수', kind: '원리', goal: 0,
            title: '정수를 비트 여덟 칸으로 봅니다',
            body: '비트 연산은 정수를 이진수로 보고 각 자리를 한꺼번에 다루는 연산입니다. 8비트로 보는 두 수는 <code>a = '
                + bin8(A) + '</code> (' + A + '), <code>b = ' + bin8(B) + '</code> (' + B
                + ') 이고, 오른쪽 끝이 0번 비트, 왼쪽 끝이 7번 비트입니다.',
            rows: [rowOf('a', A), rowOf('b', B), null],
            cap: '두 수를 비트 여덟 칸으로 봅니다',
            hud: [
                ['연산', '—', ''],
                ['결과', '—', ''],
                ['켜진 비트', '—', '']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: '위 두 줄이 입력이고 아래 줄이 결과입니다. 결과 줄이 밝아지는 순간이 연산입니다.'
            },
            wide: true
        },
        {
            key: 'and', name: 'AND', kind: '원리', goal: 0,
            title: 'AND — 둘 다 1 일 때만 1',
            body: '<code>' + bin8(A) + ' & ' + bin8(B) + ' = ' + bin8(A & B) + '</code> (' + (A & B)
                + '). 같은 자리가 모두 1 일 때만 그 자리를 1 로 만듭니다. 원하는 비트만 남기는 마스킹에 씁니다.',
            rows: [rowOf('a', A), rowOf('b', B), rowOf('a & b', A & B)],
            cap: 'AND — 둘 다 1 인 자리만 1',
            hud: [
                ['연산', 'AND (&)', ''],
                ['결과', String(A & B), 'good'],
                ['켜진 비트', ones(A & B) + ' 개', '']
            ],
            deltas: [
                ['+', '결과 ' + bin8(A & B)],
                ['-', '한쪽이라도 0 이면 0']
            ]
        },
        {
            key: 'or', name: 'OR', kind: '원리', goal: 0,
            title: 'OR — 하나라도 1 이면 1',
            body: '<code>' + bin8(A) + ' | ' + bin8(B) + ' = ' + bin8(A | B) + '</code> (' + (A | B)
                + '). 같은 자리 중 하나라도 1 이면 그 자리가 1 이 됩니다. 특정 비트를 켜는 데 씁니다.',
            rows: [rowOf('a', A), rowOf('b', B), rowOf('a | b', A | B)],
            cap: 'OR — 하나라도 1 이면 1',
            hud: [
                ['연산', 'OR (|)', ''],
                ['결과', String(A | B), 'good'],
                ['켜진 비트', ones(A | B) + ' 개', '']
            ],
            deltas: [
                ['~', '결과: ' + (A & B) + ' → ' + (A | B)],
                ['+', '켜진 비트가 늘어남']
            ]
        },
        {
            key: 'xor', name: 'XOR', kind: '원리', goal: 0,
            title: 'XOR — 서로 다를 때 1',
            body: '<code>' + bin8(A) + ' ^ ' + bin8(B) + ' = ' + bin8(A ^ B) + '</code> (' + (A ^ B)
                + '). 같은 자리가 서로 다르면 1 입니다. 같은 값끼리 XOR 하면 0 이 되고 0 과 XOR 하면 그대로입니다.',
            rows: [rowOf('a', A), rowOf('b', B), rowOf('a ^ b', A ^ B)],
            cap: 'XOR — 서로 다르면 1',
            hud: [
                ['연산', 'XOR (^)', ''],
                ['결과', String(A ^ B), 'good'],
                ['켜진 비트', ones(A ^ B) + ' 개', '']
            ],
            deltas: [
                ['~', '결과: ' + (A | B) + ' → ' + (A ^ B)],
                ['+', '둘 다 1 인 자리는 0']
            ]
        },
        {
            key: 'shift', name: '시프트', kind: '원리', goal: 1,
            title: '시프트 — 비트를 통째로 옮깁니다',
            body: '<code>' + bin8(A) + ' &lt;&lt; 1 = ' + bin8((A << 1) & 255) + '</code> ('
                + ((A << 1) & 255)
                + '). 모든 비트가 왼쪽으로 한 칸 가고 오른쪽 끝은 0 으로 채워지니 값이 <code>2 배</code> 입니다. '
                + '오른쪽 시프트는 반대로 2 의 거듭제곱으로 나눈 몫입니다.',
            shift: true,
            rows: [rowOf('a', A), null, rowOf('a << 1', (A << 1) & 255)],
            cap: '왼쪽 시프트 — 모든 비트를 한 칸 왼쪽으로',
            hud: [
                ['연산', 'a << 1', ''],
                ['결과', String((A << 1) & 255), 'good'],
                ['값의 변화', '2 배', 'good']
            ],
            deltas: [
                ['~', '106 → 212'],
                ['-', '8비트를 넘는 비트는 버려짐']
            ]
        },
        {
            key: 'trick', name: 'n & (n-1)', kind: '원리', goal: 2,
            title: 'n & (n - 1) — 가장 낮은 1 을 지웁니다',
            body: 'n = <code>' + bin8(N) + '</code> (' + N
                + ') 에서 1 을 빼면 가장 낮은 1(2번 비트)이 0 이 되고 그 아래 0 들이 모두 1 이 됩니다. '
                + 'AND 하면 그 구간이 통째로 0 이 되어 <code>' + bin8(N & (N - 1)) + '</code> (' + (N & (N - 1))
                + ') 만 남습니다. 결과가 0 이면 2 의 거듭제곱이고, 0 이 될 때까지 반복한 횟수가 1 의 개수입니다.',
            rows: [
                rowOf('n', N, [2], 'bad'), rowOf('n - 1', N - 1, [0, 1, 2], 'warn'),
                rowOf('n & (n - 1)', N & (N - 1))
            ],
            cap: '가장 낮은 1 하나만 지워집니다',
            hud: [
                ['n', String(N), ''],
                ['n & (n - 1)', String(N & (N - 1)), 'good'],
                ['켜진 비트', ones(N) + ' → ' + ones(N & (N - 1)), 'good']
            ],
            deltas: [
                ['-', '2번 비트의 1 이 지워짐'],
                ['+', '1 의 개수만큼만 반복하면 끝']
            ],
            callout: {
                kind: 'tip',
                title: '알아두면 좋아요',
                body: '비트를 하나씩 모두 확인하는 대신 1 의 개수에 비례하는 만큼만 반복합니다. 커니핸의 방법이라고도 합니다.'
            }
        },
        {
            key: 'maskset', name: '집합에 추가', kind: '원리', goal: 3,
            title: '비트마스크 — 비트 하나가 원소 하나',
            body: 'A 를 0번 비트, B 를 1번 비트, … H 를 7번 비트에 대응시키면 정수 하나가 집합 하나입니다. '
                + 'mask = <code>' + bin8(M) + '</code> (' + M + ') 은 {C, E, G} 입니다. '
                + 'D 를 넣으려면 3번 비트만 1 인 <code>1 &lt;&lt; 3</code> 과 OR 합니다.',
            rows: [
                rowOf('mask', M), rowOf('1 << 3', 1 << 3, [3], 'warn'),
                rowOf('mask | (1 << 3)', M | (1 << 3), [3], 'warn')
            ],
            cap: 'D 를 집합에 넣습니다 — 3번 비트만 켭니다',
            hud: [
                ['연산', 'mask |= 1 << 3', ''],
                ['mask', M + ' → ' + (M | 8), 'good'],
                ['집합', '{C, D, E, G}', 'good']
            ],
            deltas: [
                ['+', 'D 가 집합에 들어옴'],
                ['~', 'mask: 84 → 92']
            ]
        },
        {
            key: 'maskdel', name: '정리', kind: '트레이드오프', goal: 3,
            title: '추가는 |, 삭제는 & ~, 확인은 &, 토글은 ^',
            body: 'C 를 빼려면 2번 비트만 0 이고 나머지가 1 인 <code>~(1 &lt;&lt; 2)</code> 와 AND 합니다. mask 는 '
                + '<code>' + bin8((M | 8) & (~(1 << 2)) & 255) + '</code> ('
                + ((M | 8) & (~(1 << 2)) & 255) + ') 이고 집합은 {D, E, G} 입니다. '
                + '원소가 n 개이면 부분집합이 2<sup>n</sup> 개라 0 부터 2<sup>n</sup>-1 까지의 정수가 '
                + '부분집합 하나씩에 대응합니다.',
            rows: [
                rowOf('mask', M | 8),
                rowOf('~(1 << 2)', (~(1 << 2)) & 255, [2], 'bad'),
                rowOf('mask & ~(1 << 2)', (M | 8) & (~(1 << 2)) & 255, [2], 'bad')
            ],
            cap: 'C 를 집합에서 뺍니다 — 2번 비트만 끕니다',
            hud: [
                ['연산', 'mask &= ~(1 << 2)', ''],
                ['mask', (M | 8) + ' → ' + (((M | 8) & (~(1 << 2))) & 255), 'good'],
                ['집합', '{D, E, G}', 'good']
            ],
            deltas: [
                ['-', 'C 가 집합에서 빠짐'],
                ['+', '합집합은 |, 교집합은 & 한 번']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: '정수 하나가 집합 하나입니다. 집합 연산이 모두 비트 연산 한 번으로 끝납니다.'
            },
            wide: true
        }
    ];

    var FOCUS = '-215 -150 430 380';

    STEPS.forEach(function (st) {
        if (!st.wide) st.focus = FOCUS;
    });

    /**
     * 정수를 8비트 이진 글자로 바꾼다.
     *
     * @param v 정수
     * @returns 0 과 1 여덟 글자
     */
    function bin8(v) {
        var s = (v & 255).toString(2);
        while (s.length < 8) s = '0' + s;
        return s;
    }

    /**
     * 1 인 비트 개수.
     *
     * @param v 정수
     * @returns 켜진 비트 수
     */
    function ones(v) {
        var n = 0;
        for (var i = 0; i < 8; i++) n += (v >> i) & 1;
        return n;
    }

    /**
     * 한 줄 데이터를 만든다.
     *
     * @param lab 줄 이름
     * @param v 값 (0~255)
     * @param flag 눈에 띄게 할 비트 번호 목록
     * @param ftone 눈에 띄는 비트의 톤
     * @returns { lab, v, flag, ftone }
     */
    function rowOf(lab, v, flag, ftone) {
        return { lab: lab, v: v & 255, flag: flag || [], ftone: ftone || 'warn' };
    }

    /**
     * 열 번호의 가운데 x. 0 번 열이 7번 비트다.
     *
     * @param c 열 번호 (0~7)
     * @returns 가운데 x
     */
    function colX(c) {
        return X0 + c * PITCH;
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: '비트 조작 트릭',
        pad: 16,
        aspect: 1.3,
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'accent', text: '피연산자의 1 비트' },
            { tone: 'ok', text: '결과의 1 비트' },
            { tone: 'warn', text: '바뀌거나 새로 켜지는 비트' },
            { tone: 'bad', text: '지워지는 비트' }
        ],

        /**
         * 8비트 값을 등각 블록 여덟 칸 줄로 그린다. 위 두 줄은 피연산자, 아래 줄은 결과이고
         * 결과 줄의 1 비트가 밝아진다. 눈에 띄게 할 비트는 톤을 바꾸고, 시프트에서는 1 비트가 옮겨 가는 화살표를 긋는다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            var res = step.rows[2];
            var top = step.rows[0];
            if (step.shift) {
                for (var c = 1; c < 8; c++) {
                    if (!((top.v >> (7 - c)) & 1)) continue;
                    k.link(svg, {
                        x1: colX(c), y1: ROW_Y[0] + HH + BODY + 2, x2: colX(c - 1),
                        y2: ROW_Y[2] - HH - 6,
                        tone: 'ok', w: 1.8, op: 0.6, head: 7
                    });
                }
            }

            step.rows.forEach(function (r, ri) {
                var y = ROW_Y[ri];
                var isRes = ri === 2;
                var first = step.key === 'start';
                var rest = isRes ? 'done' : (first ? 'now' : 'done');
                if (!r) {
                    if (isRes) {
                        k.text(svg, {
                            x: X0 - HW, y: y - LAB, text: '결과', size: 10, bold: true, dim: true,
                            anchor: 'start'
                        });
                        for (var q = 0; q < 8; q++) {
                            k.box(svg, {
                                cx: colX(q), cy: y, hw: HW, hh: HH, body: BODY, tone: 'ok',
                                state: 'idle'
                            });
                            k.text(svg, { x: colX(q), y: y + 1, text: '?', size: 10, dim: true });
                        }
                    }
                    return;
                }
                var label = k.text(svg, {
                    x: X0 - HW, y: y - LAB, text: r.lab + ' = ' + r.v, size: 10, bold: true,
                    anchor: 'start', tone: isRes ? 'ok' : undefined, plate: true
                });
                if (isRes) k.mark(label, 'label');
                for (var i = 0; i < 8; i++) {
                    var bit = (r.v >> (7 - i)) & 1;
                    var flagged = r.flag.indexOf(7 - i) >= 0;
                    var tone = flagged ? r.ftone : (bit ? (isRes ? 'ok' : 'accent') : 'calm');
                    k.box(svg, {
                        cx: colX(i), cy: y, hw: HW, hh: HH, body: BODY, tone: tone,
                        state: isRes && bit ? 'now' : rest
                    });
                    k.text(svg, {
                        x: colX(i), y: y + 1, text: String(bit), size: 10, bold: true,
                        dim: !bit && !flagged
                    });
                }
            });

            for (var j = 0; j < 8; j++) {
                k.text(svg, {
                    x: colX(j), y: ROW_Y[2] + HH + BODY + 22, text: String(7 - j), size: 10,
                    dim: true
                });
            }
            k.text(svg, {
                x: 0, y: ROW_Y[2] + HH + BODY + 66, text: step.cap, size: 10, bold: true, wrap: 380,
                tone: res ? 'ok' : undefined, plate: true
            });
        }
    });
})();