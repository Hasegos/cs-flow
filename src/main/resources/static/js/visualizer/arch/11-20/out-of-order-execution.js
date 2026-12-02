/**
 * 비순차 실행 — 2.5D 시각화
 *
 * 명령어 다섯 개를 사이클 눈금 위에 막대로 놓는다. 순차로 놓을 때와
 * 비순차로 놓을 때 막대가 어디에 자리 잡는지가 그대로 걸린 시간이 된다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var INS = [
        { name: 'I1 LOAD r1', dur: 6, dep: -1, tone: 'bad' },
        { name: 'I2 ADD  r1', dur: 1, dep: 0, tone: 'warn' },
        { name: 'I3 MUL  r5', dur: 3, dep: -1, tone: 'ok' },
        { name: 'I4 SUB  r4', dur: 1, dep: 2, tone: 'accent' },
        { name: 'I5 ADD  r7', dur: 1, dep: -1, tone: 'ok' }
    ];

    var IO_START = [1, 7, 8, 11, 12];
    var OO_START = [1, 7, 3, 6, 5];
    var IO_TOTAL = 12, OO_TOTAL = 7;
    var CYC = 13;
    var CW = 46;
    var LANE = 56;
    var TOP = -150;

    var GOALS = [
        '순차 실행에서 한 명령이 막히면 무슨 일이 생기는지',
        '비순차 실행이 그 빈 시간을 어떻게 메우는지',
        '먼저 실행해도 되는 명령을 무엇으로 가리는지',
        '비순차 실행으로도 앞당길 수 없는 것'
    ];

    var STEPS = [
        {
            key: 'stall', name: '막힘', kind: '원리', goal: 0,
            title: 'I1 이 메모리를 기다립니다',
            body: '<code>I1 LOAD</code> 가 캐시 미스로 <code>6</code> 사이클을 기다립니다. 뒤의 명령어들은 '
                + '이미 도착해 있지만 순차 실행에서는 앞이 끝날 때까지 줄을 섭니다.',
            sched: 'io', show: [0],
            hud: [
                ['방식', '순차', ''],
                ['끝난 사이클', '0', ''],
                ['기다리는 명령', '4 개', 'bad']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: 'I3 · I5 는 r1 과 아무 상관이 없습니다. 기다릴 이유가 없는데 기다리고 있습니다.'
            },
            value: 0
        },
        {
            key: 'io', name: '순차', kind: '함정', goal: 0,
            title: '순차 실행 — 12 사이클',
            body: '다섯 명령을 적힌 순서 그대로 실행하면 <code>12</code> 사이클이 걸립니다. '
                + 'I1 이 기다리는 동안 연산 장치는 아무 일도 하지 않습니다.',
            sched: 'io', show: [0, 1, 2, 3, 4],
            hud: [
                ['방식', '순차', 'bad'],
                ['끝난 사이클', '12', 'bad'],
                ['노는 사이클', '5 개', 'bad']
            ],
            deltas: [
                ['-', '총 12 사이클'],
                ['-', 'I1 이 막는 동안 전부 정지']
            ],
            value: IO_TOTAL
        },
        {
            key: 'start', name: '끼어듦', kind: '원리', goal: 1,
            title: '비순차 — 상관없는 명령을 먼저',
            body: '<code>I3 MUL</code> 은 피연산자 <code>r5 · r6</code> 이 이미 준비돼 있습니다. I1 과 아무 관계가 없으니 '
                + '사이클 <code>3</code> 에 먼저 시작합니다. 순서를 어긴 것이 아니라 <strong>결과 순서만 지키면 됩니다</strong>.',
            sched: 'oo', show: [0, 2],
            hud: [
                ['방식', '비순차', 'good'],
                ['끝난 사이클', '0', ''],
                ['먼저 실행', 'I3', 'good']
            ],
            deltas: [
                ['~', '방식: 순차 → 비순차'],
                ['+', 'I3 를 사이클 3 에 끼워 넣음']
            ],
            value: 0
        },
        {
            key: 'fill', name: '채움', kind: '원리', goal: 2,
            title: '빈 자리를 계속 채웁니다',
            body: '<code>I5</code> 는 도착하자마자 실행합니다. <code>I4</code> 는 I3 의 결과 <code>r4</code> 가 나온 '
                + '뒤인 사이클 <code>6</code> 에 실행합니다. 모두 I1 이 메모리를 기다리는 동안 끝난 일입니다.',
            sched: 'oo', show: [0, 2, 4, 3],
            hud: [
                ['방식', '비순차', 'good'],
                ['끝난 사이클', '0', ''],
                ['먼저 실행', 'I3 · I4 · I5', 'good']
            ],
            deltas: [
                ['+', 'I5 는 도착 즉시'],
                ['+', 'I4 는 r4 가 준비된 뒤'],
                ['~', '노는 사이클이 줄어든다']
            ],
            callout: {
                kind: 'tip',
                title: '알아두면 좋아요',
                body: '무엇을 먼저 할 수 있는지는 피연산자가 준비됐는지로 가립니다. 준비된 것부터 내보냅니다.'
            },
            value: 0
        },
        {
            key: 'oo', name: '비순차', kind: '원리', goal: 2,
            title: '비순차 실행 — 7 사이클',
            body: 'I1 이 끝나자 기다리던 <code>I2</code> 가 사이클 <code>7</code> 에 실행되고 전부 끝납니다. '
                + '<code>12</code> 사이클이 <code>7</code> 사이클로 줄었습니다.',
            sched: 'oo', show: [0, 1, 2, 3, 4],
            hud: [
                ['방식', '비순차', 'good'],
                ['끝난 사이클', '7', 'good'],
                ['줄어든 사이클', '5 개', 'good']
            ],
            deltas: [
                ['~', '총 사이클: 12 → 7'],
                ['+', '기다리는 시간을 다른 일로 채웠다']
            ],
            value: OO_TOTAL
        },
        {
            key: 'dep', name: '정리', kind: '함정', goal: 3,
            title: '진짜 의존은 앞당길 수 없습니다',
            body: '<code>I2</code> 는 I1 이 만든 <code>r1</code> 이 있어야 합니다. 이런 의존은 비순차 실행으로도 '
                + '앞당기지 못합니다. 비순차 실행은 <strong>기다리는 시간을 다른 독립 명령으로 채우는</strong> 방식이지, '
                + '의존을 없애는 방식이 아닙니다.',
            sched: 'oo', show: [0, 1, 2, 3, 4], mark: true,
            hud: [
                ['방식', '비순차', 'good'],
                ['끝난 사이클', '7', 'good'],
                ['앞당길 수 없는 명령', 'I2', 'warn']
            ],
            deltas: [
                ['-', 'I2 는 끝까지 사이클 7'],
                ['+', '독립 명령이 많을수록 이득이 크다']
            ],
            value: OO_TOTAL
        }
    ];

    var FOCUS = '-440 -250 760 480';

    STEPS.forEach(function (s) {
        s.focus = FOCUS;
    });

    /**
     * 사이클 c 의 왼쪽 끝 x.
     *
     * @param c 사이클 번호(1 부터)
     * @returns 왼쪽 끝 x
     */
    function cx(c) {
        return -CYC * CW / 2 + (c - 1) * CW;
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: '비순차 실행',
        pad: 16,
        aspect: 1.62,
        goals: GOALS,
        steps: STEPS,
        countIndex: 1,
        countUnit: '사이클',
        legend: [
            { tone: 'bad', text: '메모리를 기다리는 명령' },
            { tone: 'ok', text: '먼저 실행할 수 있는 명령' },
            { tone: 'warn', text: '앞 결과를 기다리는 명령' }
        ],

        /**
         * 명령어 다섯 개를 사이클 눈금 위의 막대로 그린다. 순차 · 비순차 배치, 의존 화살표,
         * 총 사이클을 보인다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            var start = step.sched === 'io' ? IO_START : OO_START;
            var total = step.sched === 'io' ? IO_TOTAL : OO_TOTAL;

            for (var c = 1; c <= CYC; c++) {
                k.line(svg, {
                    x1: cx(c), y1: TOP - 24, x2: cx(c), y2: TOP + LANE * INS.length + 10,
                    w: 1, dash: '2 6', op: 0.28
                });
                k.text(svg, {
                    x: cx(c) + CW / 2, y: TOP - 38, text: String(c), size: 8.5, dim: true
                });
            }
            var modeText = k.text(svg, {
                x: cx(1), y: TOP - 74, anchor: 'start',
                text: step.sched === 'io' ? '순차 실행 — 적힌 순서 그대로' : '비순차 실행 — 준비된 것부터',
                size: 10.5, bold: true, tone: step.sched === 'io' ? 'bad' : 'ok'
            });
            if (prev && prev.sched !== step.sched) k.mark(modeText, 'label');

            INS.forEach(function (ins, i) {
                var on = step.show.indexOf(i) >= 0;
                var y = TOP + LANE * i + LANE / 2;
                var s0 = start[i], w = ins.dur * CW;

                k.text(svg, {
                    x: cx(1) - 14, y: y, anchor: 'end',
                    text: ins.name, size: 9, bold: true, dim: !on
                });

                if (!on) {
                    k.cell(svg, {
                        x: cx(1), y: y - 17, w: CW * ins.dur, h: 34, r: 3,
                        tone: 'calm', state: 'idle'
                    });
                    if (ins.dur > 1) k.text(svg, {
                        x: cx(1) + w / 2, y: y, text: '대기', size: 8.5, dim: true
                    });
                    return;
                }

                k.box(svg, {
                    cx: cx(s0) + w / 2, cy: y, hw: w / 2, hh: 17, body: 14,
                    tone: ins.tone, state: 'now'
                });
                k.text(svg, {
                    x: cx(s0) + w / 2, y: y + 1,
                    text: ins.dur > 1 ? ins.dur + '사이클' : '1', size: 8.5, bold: true
                });

                if (ins.dep >= 0 && step.show.indexOf(ins.dep) >= 0) {
                    var d = INS[ins.dep], ds = start[ins.dep];
                    k.link(svg, {
                        x1: cx(ds) + d.dur * CW, y1: TOP + LANE * ins.dep + LANE / 2 + 22,
                        x2: cx(s0), y2: y - 22,
                        arrow: 'end', head: 7, tone: 'warn', w: 1.8, op: 0.6, dash: '5 4'
                    });
                }
            });

            if (step.value > 0) {
                var yb = TOP + LANE * INS.length + 36;
                k.link(svg, {
                    x1: cx(1), y1: yb, x2: cx(total + 1), y2: yb,
                    arrow: 'end', head: 9,
                    tone: step.sched === 'io' ? 'bad' : 'ok', w: 2.8, op: 0.9
                });
                k.text(svg, {
                    x: cx(1) + (total * CW) / 2, y: yb + 30,
                    text: '총 ' + total + ' 사이클', size: 11, bold: true,
                    tone: step.sched === 'io' ? 'bad' : 'ok', plate: true
                });
            }

            if (step.mark) {
                k.fx(svg, {
                    cx: cx(OO_START[1]) + CW / 2, cy: TOP + LANE * 1 + LANE / 2,
                    r: 26, kind: 'spot', tone: 'warn'
                });
            }
        }
    });
})();