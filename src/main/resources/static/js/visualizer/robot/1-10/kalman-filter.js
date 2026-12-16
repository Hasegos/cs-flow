/**
 * 칼만 필터 — 2.5D 시각화
 *
 * 일정한 속도로 달리는 로봇의 위치를 잡음 섞인 센서로 재면서, 예측과 갱신을 거칠 때 추정 위치(원의 중심)와 불확실성(원의 크기)이
 * 어떻게 움직이는지 따라간다. 아래 그래프는 측정값 · 추정값 · 실제 위치를 시간에 따라 겹쳐 보인다. 필터 계산은 파이썬 예제와 같은 식이다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var START = 4;
    var VELOCITY = 2;
    var Q = 0.1;
    var R = 4;
    var X0 = 0;
    var P0 = 25;

    var MEASUREMENTS = [
        1.6, 6.8, 10, 9, 9.3, 13.9, 17, 20.2, 17.6, 19.4,
        25.4, 26.9, 31.1, 32, 31.8, 33.5, 41.1, 37.4, 38.4, 39.7
    ];

    var TRACK_X = -185,
        TRACK_Y = -72,
        METER = 8.2,
        STATUS_DY = 96,
        GRAPH_X = -170,
        GRAPH_W = 340,
        BASE = 220,
        YS = 2.5,
        TITLE_Y = 60;

    var GOALS = [
        '잡음 섞인 측정과 추정의 차이',
        '예측과 갱신이 하는 일',
        '칼만 이득과 반복의 효과'
    ];

    var STEPS = [
        {
            key: 'noisy', name: '흔들리는 측정', kind: '함정', goal: 0,
            title: '흔들리는 측정',
            body: '센서는 같은 자리에서도 값이 흔들립니다. 이 센서의 잡음은 표준편차 2 m쯤이라 '
                + '실제 위치 18.0 m에서 20.2 m를 보고합니다. 측정값 하나만 믿으면 이만큼 틀립니다.',
            stage: 'none', k: 7, showZ: true, upto: 9, pred: false,
            status: '실제 18.0 m · 측정 20.2 m (오차 +2.2 m)',
            note: '측정값은 실제 위치 주변에서 흩어진다',
            hud: [
                ['센서 잡음', 'σ 2 m', ''],
                ['측정', '20.2 m', 'warn'],
                ['실제', '18.0 m', '']
            ]
        },
        {
            key: 'belief', name: '추정과 불확실성', kind: '원리', goal: 1,
            title: '추정과 불확실성',
            body: '필터는 위치를 숫자 하나가 아니라 <code>추정값 x와 불확실성 P</code>로 들고 있습니다. '
                + '시작할 때는 0 m로 짐작하지만 P가 25(표준편차 5 m)로 커서 크게 믿지 않습니다. 실제는 4.0 m입니다.',
            stage: 'init', k: 0, showZ: false, upto: -1, pred: false,
            status: '추정 0 m · 불확실성 σ 5 m · 실제 4.0 m',
            note: '원이 클수록 추정을 덜 믿는다',
            hud: [
                ['추정 위치', '0 m', ''],
                ['불확실성 P', '25', 'warn'],
                ['표준편차 σ', '5 m', '']
            ]
        },
        {
            key: 'first', name: '첫 갱신', kind: '원리', goal: 1,
            title: '첫 갱신',
            body: '첫 측정 1.6 m이 들어옵니다. P가 커서 <code>K = P / (P + R) = 0.862</code>, 측정과 추정의 차이를 '
                + '86%나 따라가 추정이 0 m에서 1.38 m로 크게 움직이고 P는 3.45로 줄어듭니다. R은 측정 잡음의 분산 4입니다.',
            stage: 'post', k: 0, showZ: true, upto: 0, pred: false,
            status: '추정 1.38 m · 불확실성 σ 1.86 m · 측정 1.6 m',
            note: '불확실할 때는 측정을 많이 믿는다',
            hud: [
                ['칼만 이득 K', '0.862', ''],
                ['추정', '0 → 1.38 m', 'good'],
                ['P', '25 → 3.45', 'good']
            ]
        },
        {
            key: 'predict', name: '예측', kind: '원리', goal: 1,
            title: '예측',
            body: '다음 측정을 받기 전에 모델로 <code>예측</code>합니다. 속도 2 m/s로 1초가 지났다고 보고 추정을 '
                + '2 m 옮기면 3.38 m입니다. 모델이 완벽하지 않아 불확실성이 Q = 0.1만큼 늘어 P가 3.55가 됩니다.',
            stage: 'prior', k: 1, showZ: false, upto: 0, pred: true,
            status: '예측 3.38 m · 불확실성 σ 1.88 m · 실제 6.0 m',
            note: '예측은 모델로 앞서 가고 불확실성을 키운다',
            hud: [
                ['이동', '+2 m', ''],
                ['추정', '1.38 → 3.38 m', ''],
                ['P', '3.45 → 3.55', 'warn']
            ]
        },
        {
            key: 'update', name: '갱신', kind: '원리', goal: 1,
            title: '갱신',
            body: '두 번째 측정 6.8 m이 들어옵니다. P가 줄었으니 <code>K = 0.470</code>으로 아까보다 측정을 덜 믿고, '
                + '예측 3.38 m와 측정 6.8 m 사이 4.99 m로 갑니다. 실제는 6.0 m입니다.',
            stage: 'post', k: 1, showZ: true, upto: 1, pred: false,
            status: '추정 4.99 m · 불확실성 σ 1.37 m · 측정 6.8 m',
            note: '갱신은 예측과 측정을 K만큼 섞는다',
            hud: [
                ['칼만 이득 K', '0.470', ''],
                ['추정', '4.99 m', 'good'],
                ['P', '3.55 → 1.88', 'good']
            ]
        },
        {
            key: 'loop', name: '반복', kind: '원리', goal: 2,
            title: '반복',
            body: '예측과 갱신을 20번 반복하면 이득 K는 0.147로 안정되고, 추정 오차(RMS 0.79 m)가 '
                + '측정 오차(2.10 m)보다 작아집니다. 점선은 실제 위치이고 점은 측정값입니다.',
            stage: 'post', k: 19, showZ: true, upto: 19, pred: false,
            status: '추정 42.03 m · 불확실성 σ 0.77 m · 측정 39.7 m',
            note: '추정선이 측정점보다 실제 위치에 가깝다',
            hud: [
                ['칼만 이득 K', '0.147', ''],
                ['측정 오차 RMS', '2.10 m', 'warn'],
                ['추정 오차 RMS', '0.79 m', 'good']
            ]
        },
        {
            key: 'summary', name: '정리', kind: '정리', goal: 2,
            title: '정리',
            body: '<code>예측</code>은 모델로 앞서 가며 불확실성을 늘리고, <code>갱신</code>은 측정을 K만큼 섞어 '
                + '불확실성을 줄입니다. K는 모델과 센서 중 누구를 더 믿을지의 비율입니다.',
            stage: 'post', k: 19, showZ: false, upto: 19, pred: false,
            status: '추정 42.03 m · 불확실성 σ 0.77 m · 실제 42.0 m',
            note: 'K = P / (P + R)',
            hud: [
                ['예측', 'x + v·dt', ''],
                ['갱신', 'x + K(z − x)', ''],
                ['이득', 'P / (P + R)', '']
            ]
        }
    ];

    var FILTER = run();

    /**
     * 파이썬 예제와 같은 식으로 측정값마다 예측 · 갱신을 돌린다.
     *
     * @returns { prior, post, gain } 단계별 예측 { x, p }, 갱신 { x, p }, 칼만 이득
     */
    function run() {
        var x = X0, p = P0, prior = [], post = [], gain = [], k, g;
        for (k = 0; k < MEASUREMENTS.length; k++) {
            if (k > 0) {
                x += VELOCITY;
                p += Q;
            }
            prior.push({ x: x, p: p });
            g = p / (p + R);
            x += g * (MEASUREMENTS[k] - x);
            p *= 1 - g;
            gain.push(g);
            post.push({ x: x, p: p });
        }
        return { prior: prior, post: post, gain: gain };
    }

    /**
     * 단계가 보여 줄 추정 위치와 표준편차.
     *
     * @param step 단계
     * @returns { x, sigma }, 추정을 그리지 않는 단계는 null
     */
    function beliefOf(step) {
        var b;
        if (step.stage === 'none') return null;
        if (step.stage === 'init') return { x: X0, sigma: Math.sqrt(P0) };
        b = step.stage === 'prior' ? FILTER.prior[step.k] : FILTER.post[step.k];
        return { x: b.x, sigma: Math.sqrt(b.p) };
    }

    /**
     * 실제 위치(m).
     *
     * @param k 시간 번호
     * @returns 실제 위치
     */
    function truthAt(k) {
        return START + VELOCITY * k;
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: '칼만 필터',
        aspect: 1.3,
        minW: 500,
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'accent', text: '추정 (원은 ±2σ 범위)' },
            { tone: 'ok', text: '실제 위치' },
            { tone: 'warn', text: '측정값' }
        ],

        /**
         * 위에는 0~45 m 길 위에 추정 원(중심은 추정 위치, 크기는 불확실성)과 실제 위치, 측정값을 놓고 단계가 바뀔 때 원이 움직이고 커지고 줄어든다.
         * 아래에는 시간에 따른 측정 점, 추정선, 실제 위치 점선을 그린다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            var i, e, cur, was, x, sigma, fresh, op, a, b, prevUpto;

            /**
             * 미터를 길 위의 가로 좌표로 바꾼다.
             *
             * @param m 위치(m)
             * @returns 가로 좌표
             */
            function tx(m) {
                return TRACK_X + m * METER;
            }

            /**
             * 시간 번호를 그래프의 가로 좌표로 바꾼다.
             *
             * @param n 시간 번호
             * @returns 가로 좌표
             */
            function gx(n) {
                return GRAPH_X + (n / (MEASUREMENTS.length - 1)) * GRAPH_W;
            }

            /**
             * 위치를 그래프의 세로 좌표로 바꾼다.
             *
             * @param m 위치(m)
             * @returns 세로 좌표
             */
            function gy(m) {
                return BASE - m * YS;
            }

            k.line(svg, {
                x1: tx(0), y1: TRACK_Y, x2: tx(45), y2: TRACK_Y, w: 1.5, op: 0.5
            });
            for (i = 0; i <= 40; i += 10) {
                k.line(svg, {
                    x1: tx(i), y1: TRACK_Y - 4, x2: tx(i), y2: TRACK_Y + 4, w: 1.5, op: 0.5
                });
                k.text(svg, { x: tx(i), y: TRACK_Y + 14, text: i + ' m', size: 9, dim: true });
            }

            k.circle(svg, {
                cx: tx(truthAt(step.k)), cy: TRACK_Y, r: 9, tone: 'ok', fill: 'none', w: 2.5
            });
            if (step.showZ) {
                k.circle(svg, {
                    cx: tx(MEASUREMENTS[step.k]), cy: TRACK_Y, r: 5, tone: 'warn', w: 1.5
                });
            }

            cur = beliefOf(step);
            was = prev ? beliefOf(prev) : null;
            if (cur) {
                fresh = was ? k.ez(t) : 1;
                x = was ? k.lerp(was.x, cur.x, fresh) : cur.x;
                sigma = was ? k.lerp(was.sigma, cur.sigma, fresh) : cur.sigma;
                op = was ? 1 : k.ez(t);
                if (step.pred && was) {
                    k.link(svg, {
                        x1: tx(was.x), y1: TRACK_Y - 30, x2: tx(cur.x), y2: TRACK_Y - 30,
                        tone: 'accent', t: k.ez(k.seg(t, 0.08, 0.92)), op: 0.8, arrow: 'end'
                    });
                    k.text(svg, {
                        x: (tx(was.x) + tx(cur.x)) / 2, y: TRACK_Y - 42, text: '+2 m', size: 9,
                        bold: true, tone: 'accent', plate: true
                    });
                }
                k.circle(svg, {
                    cx: tx(x), cy: TRACK_Y, r: 2 * sigma * METER, tone: 'accent', stroke: 'none',
                    op: 0.16 * op
                });
                k.circle(svg, {
                    cx: tx(x), cy: TRACK_Y, r: 2 * sigma * METER, tone: 'accent', fill: 'none',
                    w: 2, op: 0.7 * op
                });
                k.circle(svg, { cx: tx(x), cy: TRACK_Y, r: 7, tone: 'accent', w: 1.5, op: op });
            }
            k.text(svg, {
                x: 0, y: TRACK_Y + STATUS_DY, text: step.status, size: 10, bold: true, plate: true
            });

            k.text(svg, {
                x: 0, y: TITLE_Y, text: '위치 (m) · 가로는 시간 0~19초', size: 10, bold: true
            });
            k.line(svg, {
                x1: GRAPH_X, y1: BASE + 2, x2: GRAPH_X + GRAPH_W, y2: BASE + 2, w: 1.5, op: 0.6
            });
            k.text(svg, { x: GRAPH_X, y: BASE + 14, text: '0초', size: 9, dim: true });
            k.text(svg, { x: GRAPH_X + GRAPH_W, y: BASE + 14, text: '19초', size: 9, dim: true });
            k.text(svg, {
                x: GRAPH_X - 8, y: gy(40), text: '40', size: 9, anchor: 'end', dim: true
            });
            k.text(svg, {
                x: GRAPH_X - 8, y: gy(0), text: '0', size: 9, anchor: 'end', dim: true
            });
            for (i = 1; i < MEASUREMENTS.length; i++) {
                k.line(svg, {
                    x1: gx(i - 1), y1: gy(truthAt(i - 1)), x2: gx(i), y2: gy(truthAt(i)),
                    tone: 'ok', w: 1.4, dash: '5 4'
                });
            }

            prevUpto = prev ? prev.upto : -1;
            for (i = 0; i <= step.upto; i++) {
                e = i > prevUpto ? k.ez(t) : 1;
                k.circle(svg, {
                    cx: gx(i), cy: gy(MEASUREMENTS[i]), r: 2.6, tone: 'warn', w: 1, op: e
                });
                if (i > 0 && step.stage !== 'none') {
                    a = FILTER.post[i - 1];
                    b = FILTER.post[i];
                    k.line(svg, {
                        x1: gx(i - 1), y1: gy(a.x), x2: gx(i), y2: gy(b.x), tone: 'accent', w: 2,
                        op: e
                    });
                }
            }
            if (step.upto >= 0 && step.stage !== 'none') {
                b = FILTER.post[step.upto];
                k.circle(svg, {
                    cx: gx(step.upto), cy: gy(b.x), r: 3.4, tone: 'accent', w: 1.5,
                    op: step.upto > prevUpto ? k.ez(t) : 1
                });
            }
            if (step.pred) {
                b = FILTER.prior[step.k];
                k.circle(svg, {
                    cx: gx(step.k), cy: gy(b.x), r: 3.6, tone: 'accent', fill: 'none', w: 1.8,
                    op: k.ez(k.seg(t, 0.3, 0.9))
                });
            }
            k.text(svg, {
                x: 0, y: BASE + 34, text: step.note, size: 10, bold: true, tone: 'accent',
                op: prev && prev.note === step.note ? 1 : k.ez(k.seg(t, 0.4, 0.9))
            });
        }
    });
})();