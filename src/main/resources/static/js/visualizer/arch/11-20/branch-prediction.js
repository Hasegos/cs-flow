/**
 * 분기 예측 — 2.5D 시각화
 *
 * 분기 명령 하나에서 길이 둘로 갈린다. 예측기가 한쪽을 골라 미리 달리고,
 * 실제 결과가 나오면 맞았는지 틀렸는지가 판가름난다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var PRED = { cx: -210, cy: 0, hw: 52, hh: 24, body: 32 };
    var BEQ = { cx: -40, cy: 0, hw: 48, hh: 24, body: 32 };
    var TAKEN = { cx: 170, cy: -80, hw: 50, hh: 23, body: 30 };
    var FALL = { cx: 170, cy: 80, hw: 50, hh: 23, body: 30 };

    var GOALS = [
        '분기 결과가 정해지기 전에 왜 미리 달려야 하는지',
        '예측이 맞았을 때와 틀렸을 때 무엇이 달라지는지',
        '예측 실패로 잃는 사이클이 무엇으로 정해지는지',
        '파이프라인이 깊을수록 예측이 중요해지는 이유'
    ];

    var STEPS = [
        {
            key: 'branch', name: '분기', kind: '원리', goal: 0,
            title: '분기는 결과가 늦게 나옵니다',
            body: '<code>BEQ</code> 는 두 값이 같으면 <code>T1</code> 로 뛰고, 다르면 바로 다음 명령 <code>F1</code> '
                + '로 갑니다. 그런데 같은지 다른지는 EX 단계에 가서야 정해집니다. 그때까지 CPU 는 무엇을 가져와야 할지 모릅니다.',
            pick: null, real: null, flush: false,
            hud: [
                ['예측', '아직', ''],
                ['실제', '아직', ''],
                ['잃은 사이클', '0 사이클', '']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: '기다리면 파이프라인이 빕니다. 그래서 CPU 는 기다리지 않고 한쪽을 골라 미리 달립니다.'
            },
            value: 0
        },
        {
            key: 'hit', name: '예측 성공', kind: '원리', goal: 1,
            title: '예측기가 taken 을 고릅니다',
            body: '예측기가 지난 기록을 보고 <code>taken</code> 이라고 예측합니다. 결과가 나오기 전인 사이클 2 에 벌써 '
                + '<code>T1</code> 을 가져옵니다. 실제 결과도 taken 이었습니다.',
            pick: 'T', real: 'T', flush: false,
            hud: [
                ['예측', 'taken', 'good'],
                ['실제', 'taken', 'good'],
                ['잃은 사이클', '0 사이클', 'good']
            ],
            deltas: [
                ['~', '예측: 아직 → taken'],
                ['+', 'T1 을 사이클 2 에 미리 가져옴'],
                ['+', '빈 사이클 0']
            ],
            value: 0
        },
        {
            key: 'guess', name: '잘못 예측', kind: '함정', goal: 1,
            title: '이번에는 not-taken 으로 예측합니다',
            body: '예측기가 <code>not-taken</code> 이라고 보고 바로 다음 명령 <code>F1</code>, <code>F2</code> 를 '
                + '가져옵니다. 아직은 맞는지 틀린지 모릅니다. 분기는 사이클 3 의 EX 에서 정해집니다.',
            pick: 'F', real: null, flush: false,
            hud: [
                ['예측', 'not-taken', 'warn'],
                ['실제', '아직', ''],
                ['잃은 사이클', '0 사이클', '']
            ],
            deltas: [
                ['~', '예측: taken → not-taken'],
                ['+', 'F1 · F2 를 미리 가져옴']
            ],
            value: 0
        },
        {
            key: 'miss', name: '실패', kind: '함정', goal: 2,
            title: '사이클 3 — 예측이 틀렸습니다',
            body: '실제 결과는 <code>taken</code> 이었습니다. 미리 가져온 <code>F1</code>, <code>F2</code> 는 '
                + '잘못된 길의 명령이라 쓸 수 없습니다. 전부 버립니다. 이것을 플러시라고 합니다.',
            pick: 'F', real: 'T', flush: true,
            hud: [
                ['예측', 'not-taken', 'bad'],
                ['실제', 'taken', 'bad'],
                ['잃은 사이클', '0 사이클', '']
            ],
            deltas: [
                ['~', '실제: 아직 → taken'],
                ['-', 'F1 · F2 버림(flush)']
            ],
            callout: {
                kind: 'warn',
                title: '주의',
                body: '버리는 것은 결과만이 아닙니다. 그 명령들이 쓴 사이클도 같이 사라집니다.'
            },
            value: 0
        },
        {
            key: 'cost', name: '손해', kind: '트레이드오프', goal: 2,
            title: '다시 시작하면 2 사이클이 비었습니다',
            body: '사이클 4 에 와서야 올바른 <code>T1</code> 을 가져옵니다. 예측이 맞았다면 사이클 2 에 시작했을 일입니다. '
                + '한 번 틀릴 때마다 <code>2 사이클</code> 을 잃습니다.',
            pick: 'F', real: 'T', flush: true, refetch: true,
            hud: [
                ['예측', 'not-taken', 'bad'],
                ['실제', 'taken', 'bad'],
                ['잃은 사이클', '2 사이클', 'bad']
            ],
            deltas: [
                ['~', 'T1 시작: 사이클 2 → 사이클 4'],
                ['-', '잃은 사이클: 0 → 2']
            ],
            value: 2
        },
        {
            key: 'depth', name: '정리', kind: '트레이드오프', goal: 3,
            title: '잃는 사이클은 깊이가 정합니다',
            body: '잃는 사이클 수는 분기가 확정되는 단계가 얼마나 뒤에 있는지로 정해집니다. 파이프라인이 깊을수록 '
                + '확정이 늦어지고 손해도 커집니다. 그래서 깊은 파이프라인일수록 예측기의 적중률이 중요합니다.',
            pick: 'T', real: 'T', flush: false,
            hud: [
                ['예측', 'taken', 'good'],
                ['실제', 'taken', 'good'],
                ['잃은 사이클', '0 사이클', 'good']
            ],
            deltas: [
                ['+', '적중률이 높을수록 빈 사이클이 줄어든다'],
                ['-', '파이프라인이 깊을수록 한 번의 실패가 비싸다']
            ],
            callout: {
                kind: 'tip',
                title: '알아두면 좋아요',
                body: '요즘 CPU 의 분기 예측 적중률은 대체로 95% 를 넘습니다. 그만큼 틀렸을 때의 손해가 큽니다.'
            },
            value: 0
        }
    ];

    STEPS.forEach(function (s) {
        s.focus = '-290 -150 560 340';
    });

    /**
     * 블록 옆구리에서 선이 나가고 들어오는 자리.
     *
     * @param b 블록
     * @param dir -1 은 들어오는 쪽, 1 은 나가는 쪽
     * @returns 점 { x, y }
     */
    function port(b, dir) {
        return { x: b.cx + dir * b.hw * 0.92, y: b.cy + b.hh * 0.45 * dir + b.body * 0.3 };
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: '분기 예측',
        pad: 16,
        aspect: 1.62,
        goals: GOALS,
        steps: STEPS,
        countIndex: 2,
        countUnit: '사이클',
        legend: [
            { tone: 'ok', text: '예측해서 달린 길' },
            { tone: 'bad', text: '버린 길' },
            { tone: 'calm', text: '가지 않은 길' }
        ],

        /**
         * 분기 예측기가 고른 길(taken · not-taken)과 BEQ 의 실제 결과를 그린다.
         * 예측이 틀리면 고른 길을 붉게 버리고 X 와 효과를 낸다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            var picked = step.pick;
            TAKEN.hw = FALL.hw = Math.max(50, k.textW('T1 · T2 · T3', 10) / 2 + 26);
            var wrong = step.flush && step.pick !== step.real;

            var p0 = port(PRED, 1), p1 = port(BEQ, -1);
            k.link(svg, {
                x1: p0.x, y1: p0.y, x2: p1.x, y2: p1.y, arrow: 'end', head: 9,
                tone: picked ? 'accent' : 'calm', w: picked ? 2.6 : 2, op: picked ? 0.85 : 0.3,
                dash: picked ? null : '7 6'
            });

            [['T', TAKEN], ['F', FALL]].forEach(function (pair) {
                var key = pair[0], b = pair[1];
                var on = picked === key || (step.refetch && key === 'T');
                var dead = wrong && key === step.pick;
                var a = port(BEQ, 1);
                k.link(svg, {
                    x1: a.x, y1: a.y, x2: b.cx - b.hw * 0.9, y2: b.cy + b.hh * 0.4,
                    arrow: on ? 'end' : 'none', head: 9,
                    tone: dead ? 'bad' : (on ? 'ok' : 'calm'),
                    w: on ? 2.8 : 2, op: on ? 0.9 : 0.28,
                    dash: on ? null : '7 6'
                });
            });

            k.box(svg, {
                cx: PRED.cx, cy: PRED.cy, hw: PRED.hw, hh: PRED.hh, body: PRED.body,
                tone: 'calm', state: picked ? 'now' : 'idle'
            });
            k.icon(svg, {
                x: PRED.cx, y: PRED.cy - k.u(12), kind: 'chip', size: 13, op: picked ? 0.85 : 0.4
            });
            k.text(svg, {
                x: PRED.cx, y: PRED.cy + k.u(11), text: '예측기', size: 10.5, bold: true, dim: !picked
            });
            k.text(svg, {
                x: PRED.cx, y: PRED.cy + PRED.hh + PRED.body + k.u(26),
                text: picked ? (picked === 'T' ? 'taken 으로 예측' : 'not-taken 으로 예측') : '지난 기록을 본다',
                size: 8.5, dim: !picked, plate: true, wrap: 140
            });

            k.box(svg, {
                cx: BEQ.cx, cy: BEQ.cy, hw: BEQ.hw, hh: BEQ.hh, body: BEQ.body,
                tone: wrong ? 'bad' : 'warn', state: 'now'
            });
            k.text(svg, { x: BEQ.cx, y: BEQ.cy + k.u(2), text: 'BEQ', size: 11, bold: true });
            k.text(svg, {
                x: BEQ.cx, y: BEQ.cy + BEQ.hh + BEQ.body + k.u(26),
                text: step.real ? 'EX 에서 ' + (step.real === 'T' ? 'taken' : 'not-taken') + ' 으로 확정'
                    : 'EX 에서야 정해진다',
                size: 8.5, tone: step.real ? 'bad' : undefined, dim: !step.real, plate: true,
                wrap: 140
            });

            [
                ['T', TAKEN, 'T1 · T2 · T3', '뛰어가는 길'],
                ['F', FALL, 'F1 · F2', '그냥 다음 명령']
            ].forEach(function (one) {
                var key = one[0], b = one[1];
                var again = !!step.refetch && key === 'T';
                var on = picked === key || again;
                var dead = wrong && key === step.pick;
                k.box(svg, {
                    cx: b.cx, cy: b.cy, hw: b.hw, hh: b.hh, body: b.body,
                    tone: dead ? 'bad' : (on ? 'ok' : 'calm'),
                    state: on ? 'now' : 'idle'
                });
                k.text(svg, {
                    x: b.cx, y: b.cy + k.u(2), text: one[2], size: 10, bold: true, dim: !on
                });
                k.text(svg, {
                    x: b.cx, y: b.cy + b.hh + b.body + k.u(26),
                    text: dead ? '버립니다' : (again ? '사이클 4 에 가져옴' : one[3]),
                    size: 8.5, tone: dead ? 'bad' : (again ? 'ok' : undefined), dim: !on,
                    plate: true
                });
                if (dead) k.fxCross(svg, { cx: b.cx, cy: b.cy, r: 22, tone: 'bad' });
            });

            if (wrong) k.fx(svg, { cx: BEQ.cx, cy: BEQ.cy, r: 26, kind: 'burst', tone: 'bad' });
            if (step.value > 0) {
                k.fx(svg, { cx: TAKEN.cx, cy: TAKEN.cy, r: 24, kind: 'spot', tone: 'warn' });
            }
        }
    });
})();