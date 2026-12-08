/**
 * 우선순위 역전 — 2.5D 시각화
 *
 * 낮은 우선순위 L 이 lock 을 쥔 채 H 가 기다리고 M 이 L 을 선점해, 중간 우선순위가 높은 우선순위를 막는 역전을 간트 줄 셋(H · M · L)으로 따라간다.
 * 우선순위 상속으로 역전이 풀려 H 의 대기가 줄어드는 것까지 본다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var X0 = -170, UNIT = 68, SLOTS = 6;
    var HH = 17, BODY = 15;
    var ROW_Y = [-80, 10, 100];
    var NAMES = ['H 높음', 'M 중간', 'L 낮음'];
    var TONES = ['accent', 'warn', 'calm'];
    var LETTERS = ['H', 'M', 'L'];

    var CHARTS = {
        A: {
            unlock: 5,
            parts: [
                [2, 0, 2, 'run'],
                [0, 1, 5, 'wait'],
                [1, 2, 4, 'run'],
                [2, 4, 5, 'run'],
                [0, 5, 6, 'run']
            ]
        },
        B: {
            unlock: 3,
            parts: [
                [2, 0, 3, 'run'],
                [0, 1, 3, 'wait'],
                [0, 3, 4, 'run'],
                [1, 4, 6, 'run']
            ]
        }
    };

    var GOALS = [
        'H 가 lock 을 얻지 못해 기다리게 되는 과정',
        '중간 우선순위 M 이 H 를 막는 우선순위 역전',
        '우선순위 상속으로 H 의 대기가 줄어드는 이유'
    ];

    var STEPS = [
        {
            key: 'step-0', name: 'L 획득', kind: '원리', goal: 0,
            title: 'L 이 lock 을 잡습니다',
            body: '단일 CPU 에서 낮은 우선순위 <code>L</code> 이 공유 lock 을 획득하고 임계 구역에 들어갑니다.',
            chart: 'A', upto: 1, fresh: 0, note: 'L 이 lock 을 잡고 실행합니다',
            hud: [
                ['lock 소유자', 'L', ''],
                ['H 대기', '0 칸', ''],
                ['실행 중', 'L', '']
            ]
        },
        {
            key: 'step-1', name: 'H 대기', kind: '원리', goal: 0,
            title: 'H 가 lock 앞에서 기다립니다',
            body: '높은 <code>H</code> 가 도착해 선점하지만 같은 lock 을 얻지 못하고 블록됩니다. lock 을 쥔 L 이 다시 실행되어야 '
                + '합니다.',
            chart: 'A', upto: 2, fresh: 1, note: 'H 가 도착했지만 lock 을 못 얻습니다',
            hud: [
                ['lock 소유자', 'L', ''],
                ['H 대기', '1 칸', 'warn'],
                ['실행 중', 'L', '']
            ],
            deltas: [
                ['+', 'H 도착 → lock 대기'],
                ['~', 'H 의 진행이 L 에게 달렸다']
            ]
        },
        {
            key: 'step-2', name: 'M 선점', kind: '원리', goal: 1,
            title: 'M 이 L 을 선점합니다',
            body: 'lock 이 필요 없는 중간 <code>M</code> 이 도착해 L 보다 우선순위가 높다는 이유로 L 을 선점합니다. '
                + 'L 은 lock 을 쥔 채 멈추고 H 는 계속 기다립니다.',
            chart: 'A', upto: 4, fresh: 2, note: 'lock 이 필요 없는 M 이 L 을 밀어냅니다',
            hud: [
                ['lock 소유자', 'L (정지)', 'warn'],
                ['H 대기', '3 칸', 'warn'],
                ['실행 중', 'M', '']
            ],
            deltas: [
                ['~', 'M 이 2 칸 동안 CPU 사용'],
                ['-', 'L 이 lock 을 풀지 못한다']
            ],
            callout: {
                kind: 'warn',
                title: '함정',
                body: 'M 은 H 와 아무 관계가 없는데도 H 의 실행을 늦추고 있습니다.'
            }
        },
        {
            key: 'step-3', name: '역전', kind: '함정', goal: 1,
            title: '우선순위가 뒤집힙니다',
            body: 'M 이 끝나야 L 이 실행해 lock 을 풀 수 있어 H 의 대기가 길어집니다. 우선순위가 가장 높은 H 가 '
                + '가장 낮은 L 과 M 뒤에서 가장 늦게 끝납니다.',
            chart: 'A', upto: 6, fresh: 4, note: 'H 가 4 칸 대기: M 때문에 순서가 뒤집힘', tone: 'bad',
            hud: [
                ['lock 소유자', 'L', ''],
                ['H 대기', '4 칸', 'bad'],
                ['실행 중', 'H', '']
            ],
            deltas: [
                ['-', 'H 대기 4 칸 (M 의 2 칸 포함)'],
                ['+', 'L 이 unlock 한 뒤에야 H 실행']
            ]
        },
        {
            key: 'step-4', name: '상속 적용', kind: '원리', goal: 2,
            title: '우선순위 상속을 적용합니다',
            body: '같은 상황에서 H 가 블록되면 lock 소유자 <code>L</code> 이 H 의 우선순위를 임시로 물려받습니다. '
                + '이제 M 이 도착해도 L 을 선점하지 못합니다.',
            chart: 'B', upto: 3, fresh: 0, note: 'L 이 H 의 우선순위를 상속해 계속 실행',
            hud: [
                ['lock 소유자', 'L (우선순위 높음)', 'good'],
                ['H 대기', '2 칸', 'warn'],
                ['실행 중', 'L', '']
            ],
            deltas: [
                ['+', 'L 의 우선순위 임시 상승'],
                ['+', 'M 이 L 을 선점하지 못함']
            ]
        },
        {
            key: 'step-5', name: '빠른 해제', kind: '원리', goal: 2,
            title: 'L 이 빨리 lock 을 풉니다',
            body: 'L 이 M 에게 밀리지 않고 lock 을 풉니다. H 가 lock 을 얻어 실행되고, L 은 원래 우선순위로 돌아갑니다. '
                + 'M 은 H 가 끝난 뒤에 실행됩니다.',
            chart: 'B', upto: 6, fresh: 3, note: 'unlock 뒤 H 가 바로 실행: 대기 2 칸', tone: 'ok',
            hud: [
                ['lock 소유자', 'H', 'good'],
                ['H 대기', '2 칸', 'good'],
                ['실행 중', 'H → M', '']
            ],
            deltas: [
                ['~', 'H 대기: 4 칸 → 2 칸'],
                ['+', 'H 가 M 보다 먼저 끝난다']
            ]
        },
        {
            key: 'summary', name: '정리', kind: '트레이드오프', goal: 2,
            title: '상속은 M 의 간섭을 줄입니다',
            body: '상속은 임계 구역을 없애지 않고 불필요한 M 의 간섭을 줄입니다. 우선순위 상한(priority ceiling)도 같은 문제를 푸는 '
                + '대안입니다.',
            chart: 'B', upto: 6, fresh: 6, note: '상속으로 H 대기 4 칸 → 2 칸', tone: 'ok',
            hud: [
                ['상속 없음', 'H 대기 4 칸', 'bad'],
                ['상속 있음', 'H 대기 2 칸', 'good'],
                ['남는 대기', 'L 의 임계 구역', '']
            ],
            deltas: [
                ['~', '대기: 4 칸 → 2 칸'],
                ['-', 'lock 을 쥔 L 이 끝날 때까지는 기다려야 한다']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: '역전 자체는 lock 때문에 생기고, 상속은 그 시간을 임계 구역 길이로 묶어 줍니다.'
            },
            wide: true
        }
    ];

    STEPS.forEach(function (s) {
        s.focus = '-300 -170 540 400';
    });

    /**
     * 시각 t 의 가로 좌표.
     *
     * @param t 시각(칸 수)
     * @returns x 좌표
     */
    function timeX(t) {
        return X0 + t * UNIT;
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: '우선순위 역전',
        pad: 16,
        aspect: 1.6,
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'accent', text: 'H 실행' },
            { tone: 'warn', text: 'M 실행' },
            { tone: 'calm', text: 'L 실행' },
            { tone: 'bad', text: 'lock 대기' }
        ],

        /**
         * H · M · L 세 줄의 간트 조각을 단계가 보여 줄 시각(upto)까지 그린다. 이번 단계에서 새로 생기는
         * 조각은 떠오르고, lock 대기는 붉은 띠로, L 의 lock 보유 구간은 아래 줄로 나타낸다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            var chart = CHARTS[step.chart];

            k.text(svg, {
                x: 0, y: -140, text: step.note, size: 10, bold: true, tone: step.tone || 'accent',
                plate: true, wrap: 440
            });

            ROW_Y.forEach(function (cy, r) {
                k.line(svg, {
                    x1: X0, y1: cy + HH + BODY + 3, x2: timeX(SLOTS), y2: cy + HH + BODY + 3,
                    w: 1, dash: '4 5', op: 0.35
                });
                k.text(svg, {
                    x: X0 - 16, y: cy, text: NAMES[r], size: 10, bold: true, anchor: 'end',
                    tone: TONES[r]
                });
            });

            chart.parts.forEach(function (p, i) {
                var end = Math.min(p[2], step.upto);
                if (end <= p[1]) return;
                var cy = ROW_Y[p[0]];
                var fresh = end > step.fresh;
                var rise = fresh ? 8 * k.back(k.seg(t, 0.05 + i * 0.07, 0.55 + i * 0.07)) : 0;
                var w = (end - p[1]) * UNIT - 3;
                var cx = timeX((p[1] + end) / 2);
                if (p[3] === 'wait') {
                    k.cell(svg, {
                        x: cx - w / 2, y: cy - 14, w: w, h: 28, r: 5, tone: 'bad',
                        state: fresh ? 'now' : 'idle'
                    });
                    k.text(svg, { x: cx, y: cy, text: '대기', size: 9, bold: true, tone: 'bad' });
                    return;
                }
                var boosted = step.chart === 'B' && p[0] === 2 && p[1] === 0
                    && step.upto > 2 && end > 2;
                k.box(svg, {
                    cx: cx, cy: cy, hw: w / 2, hh: HH, body: BODY,
                    tone: boosted ? 'accent' : TONES[p[0]], state: fresh ? 'now' : 'done',
                    rise: rise
                });
                k.text(svg, { x: cx, y: cy - rise, text: LETTERS[p[0]], size: 12, bold: true });
            });

            var ly = ROW_Y[2] + HH + BODY + 24;
            var lockEnd = Math.min(chart.unlock, step.upto);
            k.line(svg, {
                x1: timeX(0), y1: ly, x2: timeX(lockEnd), y2: ly, tone: 'ok', w: 3, op: 0.9
            });
            k.text(svg, {
                x: timeX(lockEnd / 2), y: ly + 16, text: 'L 이 lock 보유', size: 9, tone: 'ok',
                plate: true
            });
            if (step.chart === 'B' && step.upto > 2) {
                k.text(svg, {
                    x: timeX(2.5), y: ROW_Y[2] - HH - 18, text: '상속', size: 9, bold: true,
                    tone: 'accent', plate: true
                });
            }

            k.link(svg, {
                x1: X0, y1: ly + 46, x2: timeX(SLOTS), y2: ly + 46, arrow: 'end', head: 8,
                tone: 'calm', w: 1.6, op: 0.5
            });
            k.text(svg, { x: timeX(SLOTS / 2), y: ly + 62, text: '시간', size: 8.5, dim: true });
        }
    });
})();