/**
 * IEEE 754 부동소수점 — 2.5D 시각화
 *
 * 32비트를 부호 · 지수 · 가수 세 토막으로 끊고, 각 토막이 어떤 수로 바뀌어
 * 마지막에 하나의 값으로 합쳐지는지를 따라간다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var BITS = '01000001010001100000000000000000';
    var SIGN_N = 1, EXP_N = 8, MANT_N = 23;
    var VALUE = 12.375;
    var BW = 21, BGAP = 2.5;
    var ROW_BIT = -170;

    var PART = [
        { key: 'sign', name: '부호', cx: -255, cy: 20, hw: 56, hh: 24, body: 30, tone: 'bad' },
        { key: 'exp', name: '지수', cx: 0, cy: 20, hw: 66, hh: 24, body: 30, tone: 'accent' },
        { key: 'mant', name: '가수', cx: 255, cy: 20, hw: 72, hh: 24, body: 30, tone: 'ok' }
    ];

    var GOALS = [
        '32비트가 어떤 세 토막으로 나뉘는지',
        '지수에서 왜 127 을 빼는지',
        '가수 앞의 1 이 왜 비트에 없는지',
        '세 토막이 어떻게 하나의 값이 되는지'
    ];

    var STEPS = [
        {
            key: 'layout', name: '배치', kind: '원리', goal: 0,
            title: '32비트를 세 토막으로 끊습니다',
            body: '단정밀도(<code>float</code>)는 맨 앞 <code>1</code> 비트가 부호, 다음 <code>8</code> 비트가 지수, '
                + '나머지 <code>23</code> 비트가 가수입니다. 정수처럼 한 덩어리로 읽지 않습니다.',
            at: -1,
            hud: [
                ['부호', '—', ''],
                ['지수', '—', ''],
                ['가수', '—', '']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: '부동소수점은 수를 "부호 × 가수 × 2의 거듭제곱" 꼴로 나눠 담습니다. 과학적 표기법과 같은 생각입니다.'
            },
            value: 0
        },
        {
            key: 'sign', name: '부호', kind: '원리', goal: 0,
            title: '맨 앞 한 비트가 부호',
            body: '부호 비트 <code>s = 0</code> 이므로 양수입니다. 값에 곱해지는 부호는 '
                + '<code>(−1)<sup>0</sup> = +1</code> 입니다. 비트가 1 이면 음수가 됩니다.',
            at: 0,
            hud: [
                ['부호', '0 → +', 'good'],
                ['지수', '—', ''],
                ['가수', '—', '']
            ],
            deltas: [
                ['~', '부호: — → +1']
            ],
            value: 0
        },
        {
            key: 'exp', name: '지수', kind: '원리', goal: 1,
            title: '지수에서 127 을 뺍니다',
            body: '지수 비트 <code>10000010</code> 은 <code>130</code> 입니다. 여기서 바이어스 <code>127</code> '
                + '을 빼서 실제 지수 <code>3</code> 을 얻습니다. 음수 지수도 담으려고 이렇게 치우쳐 저장합니다.',
            at: 1,
            hud: [
                ['부호', '0 → +', 'good'],
                ['지수', '130 − 127 = 3', 'good'],
                ['가수', '—', '']
            ],
            deltas: [
                ['~', '지수: — → 2³ = 8'],
                ['+', '바이어스 덕분에 −126 까지 담을 수 있다']
            ],
            callout: {
                kind: 'tip',
                title: '알아두면 좋아요',
                body: '빼지 않고 그대로 두면 지수를 음수로 쓸 수 없습니다. 127 을 더해 저장하고 읽을 때 빼는 방식입니다.'
            },
            value: 0
        },
        {
            key: 'mant', name: '가수', kind: '원리', goal: 2,
            title: '앞의 1 은 적지 않습니다',
            body: '정규화된 수는 항상 <code>1.xxx</code> 꼴이라 맨 앞의 1 이 뻔합니다. 그래서 비트에 적지 않고 '
                + '읽을 때 되살립니다. <code>1 + f / 2²³ = 1.546875</code> 입니다.',
            at: 2,
            hud: [
                ['부호', '0 → +', 'good'],
                ['지수', '130 − 127 = 3', 'good'],
                ['가수', '1.546875', 'good']
            ],
            deltas: [
                ['~', '가수: — → 1.546875'],
                ['+', '적지 않은 1 비트만큼 정밀도를 벌었다']
            ],
            value: 0
        },
        {
            key: 'value', name: '값', kind: '원리', goal: 3,
            title: '셋을 곱하면 값이 나옵니다',
            body: '<code>+1 × 1.546875 × 2³ = 12.375</code> 입니다. 세 토막은 따로 뜻이 없고 곱해져야 수가 됩니다. '
                + '그래서 부동소수점 비트를 정수처럼 비교하면 엉뚱한 결과가 나옵니다.',
            at: 3,
            hud: [
                ['부호', '+', 'good'],
                ['지수', '2³ = 8', 'good'],
                ['가수', '1.546875', 'good']
            ],
            deltas: [
                ['+', '값: 12.375'],
                ['-', '정수처럼 읽으면 전혀 다른 수']
            ],
            callout: {
                kind: 'warn',
                title: '함정',
                body: '10진 소수 0.1 은 2진수로 무한히 반복됩니다. 유한한 비트에는 가장 가까운 값만 담기므로 오차가 생깁니다.'
            },
            value: VALUE
        }
    ];

    var FOCUS = '-400 -250 800 620';

    STEPS.forEach(function (st) {
        st.focus = FOCUS;
    });

    /**
     * i 번째 비트 칸의 가운데 x.
     *
     * @param i 비트 번호
     * @returns 가운데 x
     */
    function bitX(i) {
        var total = BITS.length * BW + (BITS.length - 1) * BGAP;
        return -total / 2 + BW / 2 + i * (BW + BGAP);
    }

    /**
     * 토막 번호에 해당하는 비트 범위.
     *
     * @param p 토막 번호(0 부호, 1 지수, 2 가수)
     * @returns [시작 비트, 개수]
     */
    function span(p) {
        if (p === 0) return [0, SIGN_N];
        if (p === 1) return [SIGN_N, EXP_N];
        return [SIGN_N + EXP_N, MANT_N];
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: 'IEEE 754 부동소수점',
        pad: 16,
        aspect: 1.25,
        goals: GOALS,
        steps: STEPS,
        countIndex: 2,
        countUnit: '',
        legend: [
            { tone: 'bad', text: '부호 1비트' },
            { tone: 'accent', text: '지수 8비트' },
            { tone: 'ok', text: '가수 23비트' }
        ],

        /**
         * 32비트를 부호 · 지수 · 가수로 끊고, 각 토막이 만드는 값을 그린다.
         * 마지막 단계에서 세 값이 곱해져 12.375 가 되는 모습을 보인다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            for (var i = 0; i < BITS.length; i++) {
                var p = i < SIGN_N ? 0 : (i < SIGN_N + EXP_N ? 1 : 2);
                var on = step.at < 0 || step.at === 3 || step.at === p;
                k.cell(svg, {
                    x: bitX(i) - BW / 2, y: ROW_BIT - k.u(16), w: BW, h: k.u(32), r: 2.5,
                    tone: PART[p].tone, state: on ? 'now' : 'idle'
                });
                k.text(svg, {
                    x: bitX(i), y: ROW_BIT, text: BITS[i], size: 10, bold: true, dim: !on
                });
            }

            PART.forEach(function (P, p) {
                var sp = span(p);
                var x0 = bitX(sp[0]) - BW / 2, x1 = bitX(sp[0] + sp[1] - 1) + BW / 2;
                var on = step.at < 0 || step.at === 3 || step.at === p;
                k.line(svg, {
                    x1: x0, y1: ROW_BIT - 30, x2: x1, y2: ROW_BIT - 30,
                    tone: P.tone, w: on ? 2.2 : 1.4, op: on ? 0.9 : 0.3
                });
                k.text(svg, {
                    x: p === 2 ? (x0 + x1) / 2 : x0 + (p === 1 ? 44 : 0), y: ROW_BIT - 52,
                    anchor: p === 2 ? 'middle' : 'start',
                    text: p === 0 ? P.name : P.name + ' ' + sp[1] + '비트', size: 10, bold: true,
                    tone: on ? P.tone : undefined, dim: !on
                });
            });

            var VAL = ['(−1)⁰ = +1', '130 − 127 = 3', '1 + f/2²³'];
            var SUB = ['양수', '2³ = 8', '= 1.546875'];
            PART.forEach(function (P, p) {
                var on = step.at === p || step.at === 3;
                var sp = span(p);
                var x0 = bitX(sp[0]) - BW / 2, x1 = bitX(sp[0] + sp[1] - 1) + BW / 2;

                k.link(svg, {
                    x1: (x0 + x1) / 2, y1: ROW_BIT + 24,
                    x2: P.cx, y2: P.cy - P.hh - 8,
                    arrow: on ? 'end' : 'none', head: 8,
                    tone: P.tone, w: on ? 2.6 : 2, op: on ? 0.85 : 0.25,
                    dash: on ? null : '7 6'
                });

                var rise = on ? 9 * k.back(k.seg(t, 0.15, 0.85)) : 0;
                k.box(svg, {
                    cx: P.cx, cy: P.cy, hw: P.hw, hh: P.hh, body: P.body,
                    tone: P.tone, state: on ? 'now' : 'idle', rise: rise
                });
                k.text(svg, {
                    x: P.cx, y: P.cy - rise + 2, text: P.name, size: 10.5, bold: true, dim: !on
                });
                k.text(svg, {
                    x: P.cx, y: P.cy + P.hh + P.body + 32,
                    text: VAL[p], size: 10, dim: !on, plate: true
                });
                k.text(svg, {
                    x: P.cx, y: P.cy + P.hh + P.body + 64,
                    text: SUB[p], size: 10, tone: on ? P.tone : undefined, dim: !on, plate: true
                });
            });

            if (step.at === 3) {
                var RY = 285;
                PART.forEach(function (P) {
                    k.link(svg, {
                        x1: P.cx, y1: P.cy + P.hh + P.body + 96,
                        x2: 0, y2: RY - 30 - 14,
                        arrow: 'end', head: 8, tone: P.tone, w: 2.2, op: 0.7
                    });
                });
                var formula = '+1 × 1.546875 × 2³';
                var fw = k.textW(formula, 10) * 0.76 + 20;
                k.box(svg, { cx: 0, cy: RY, hw: fw, hh: 30, body: 32, tone: 'warn', state: 'now' });
                k.text(svg, { x: 0, y: RY + 2, text: formula, size: 10, bold: true });
                k.text(svg, {
                    x: 0, y: RY + 30 + 32 + 32,
                    text: '= 12.375', size: 11.5, bold: true, tone: 'warn', plate: true
                });
                k.fx(svg, { cx: 0, cy: RY, r: 30, kind: 'pop', tone: 'ok' });
            }
        }
    });
})();