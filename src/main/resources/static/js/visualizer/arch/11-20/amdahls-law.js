/**
 * 암달의 법칙 — 2.5D 시각화
 *
 * 실행 시간을 등각 막대 두 칸으로 놓는다. 병렬 칸은 코어 수만큼 짧아지고
 * 직렬 칸은 그대로 남는다. 그 남는 칸이 곧 속도 향상의 천장이다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var SER = 20, PAR = 80;

    var GOALS = [
        '직렬 구간은 코어를 늘려도 줄지 않는다는 것',
        '코어를 두 배로 늘려도 이득이 반씩 줄어드는 이유',
        '속도 향상의 천장을 정하는 것이 코어 수가 아니라는 것',
        '코어를 늘리기 전에 무엇을 먼저 해야 하는지'
    ];

    var STEPS = [
        {
            key: 'base', name: '코어 1', kind: '원리', goal: 0,
            title: '기준은 코어 한 개입니다',
            body: '어떤 작업의 실행 시간이 <code>100</code> 이라고 합시다. 그중 <code>80</code> 은 여러 코어로 나눠 할 수 있고, '
                + '나머지 <code>20</code> 은 순서대로만 할 수 있습니다. 이 20 을 직렬 구간이라고 합니다.',
            cores: 1,
            hud: [
                ['코어 수', '1 개', ''],
                ['총 실행 시간', '100', ''],
                ['속도 향상', '1.00 배', '']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: '나눌 수 있는 일과 나눌 수 없는 일이 섞여 있습니다. 코어는 앞의 것만 줄입니다.'
            },
            value: 100, wide: true
        },
        {
            key: 'core2', name: '코어 2', kind: '원리', goal: 0,
            title: '코어를 두 개로 늘리면',
            body: '병렬 구간 80 이 40 으로 반 줄었습니다. 직렬 20 은 그대로입니다. '
                + '총 60 이 되어 <code>1.67 배</code> 빨라졌습니다.',
            cores: 2,
            hud: [
                ['코어 수', '2 개', 'good'],
                ['총 실행 시간', '60', 'good'],
                ['속도 향상', '1.67 배', 'good']
            ],
            deltas: [
                ['~', '병렬 구간: 80 → 40'],
                ['~', '총 시간: 100 → 60'],
                ['-', '직렬 20 은 그대로']
            ],
            value: 60
        },
        {
            key: 'core4', name: '코어 4', kind: '원리', goal: 1,
            title: '네 개로 늘리면',
            body: '병렬 구간이 20 이 되어 직렬 구간과 같아졌습니다. 총 40 — <code>2.50 배</code> 입니다. '
                + '코어를 두 배 늘렸는데 시간은 60 에서 40 으로만 줄었습니다.',
            cores: 4,
            hud: [
                ['코어 수', '4 개', 'good'],
                ['총 실행 시간', '40', 'good'],
                ['속도 향상', '2.50 배', 'good']
            ],
            deltas: [
                ['~', '병렬 구간: 40 → 20'],
                ['~', '총 시간: 60 → 40'],
                ['-', '줄어든 폭: 40 → 20 으로 반토막']
            ],
            callout: {
                kind: 'tip',
                title: '알아두면 좋아요',
                body: '코어를 두 배 늘릴 때마다 줄어드는 시간도 반씩 작아집니다. 수확 체감입니다.'
            },
            value: 40
        },
        {
            key: 'core8', name: '코어 8', kind: '트레이드오프', goal: 1,
            title: '여덟 개 — 직렬 구간이 더 큽니다',
            body: '병렬 구간은 10 까지 내려왔지만 직렬 20 이 전체의 3 분의 2 를 차지합니다. '
                + '총 30 — <code>3.33 배</code> 입니다. 이제 코어를 늘려도 줄일 수 있는 몫이 얼마 없습니다.',
            cores: 8,
            hud: [
                ['코어 수', '8 개', 'warn'],
                ['총 실행 시간', '30', 'warn'],
                ['속도 향상', '3.33 배', 'warn']
            ],
            deltas: [
                ['~', '병렬 구간: 20 → 10'],
                ['~', '총 시간: 40 → 30'],
                ['-', '직렬 구간이 전체의 67%']
            ],
            value: 30
        },
        {
            key: 'core16', name: '코어 16', kind: '트레이드오프', goal: 2,
            title: '열여섯 개를 써도',
            body: '병렬 구간은 5 밖에 안 남았습니다. 총 25 — <code>4.00 배</code> 입니다. '
                + '코어를 1 개에서 16 개로 열여섯 배 늘렸는데 네 배밖에 빨라지지 않았습니다.',
            cores: 16,
            hud: [
                ['코어 수', '16 개', 'warn'],
                ['총 실행 시간', '25', 'warn'],
                ['속도 향상', '4.00 배', 'warn']
            ],
            deltas: [
                ['~', '병렬 구간: 10 → 5'],
                ['~', '총 시간: 30 → 25'],
                ['-', '코어 16 배 → 속도 4 배']
            ],
            value: 25
        },
        {
            key: 'limit', name: '한계', kind: '함정', goal: 3,
            title: '코어를 무한히 늘려도',
            body: '병렬 구간은 0 에 가까워지지만 직렬 20 은 끝까지 남습니다. 총 시간은 20 아래로 내려갈 수 없고, '
                + '속도 향상은 <code>5 배</code> 가 천장입니다. 천장을 정하는 것은 코어 수가 아니라 직렬 비율입니다.',
            cores: 0,
            hud: [
                ['코어 수', '무한', 'bad'],
                ['총 실행 시간', '20', 'bad'],
                ['속도 향상', '5.00 배', 'bad']
            ],
            deltas: [
                ['~', '병렬 구간: 5 → 0'],
                ['-', '직렬 20 은 끝까지 남음'],
                ['+', '코어를 늘리기 전에 직렬 구간부터 줄인다']
            ],
            callout: {
                kind: 'warn',
                title: '함정',
                body: '직렬 구간이 5% 만 있어도 천장은 20 배입니다. 코어를 1000 개 꽂아도 넘지 못합니다.'
            },
            value: 20, wide: true
        }
    ];

    /**
     * 코어 n 개일 때 병렬 구간에 남는 시간. 0 은 무한을 뜻한다.
     *
     * @param n 코어 수
     * @returns 병렬 구간 시간
     */
    function parAt(n) {
        return n > 0 ? PAR / n : 0;
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: '암달의 법칙',
        pad: 16,
        aspect: 1.62,
        readable: true,
        view: '-320 -300 640 600',
        goals: GOALS,
        steps: STEPS,
        countIndex: 1,
        countUnit: '',
        legend: [
            { tone: 'bad', text: '직렬 — 나눌 수 없는 일' },
            { tone: 'accent', text: '병렬 — 코어로 나누는 일' },
            { tone: 'calm', text: '코어 한 개일 때의 길이' }
        ],

        /**
         * 코어 수에 따라 줄어드는 병렬 칸과 그대로인 직렬 칸을 한 줄 막대로 그린다.
         * 기준 시간, 각 구간의 값, 총합을 별도 줄에 적어 막대와 글자의 겹침을 피한다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            var par = k.lerp(
                parAt(prev ? prev.cores : step.cores), parAt(step.cores), k.ez(t)
            );
            var x0 = -260, unit = 5.2, serialW = SER * unit, parallelW = par * unit;
            k.text(svg, { x: 0, y: -245, text: '코어 1개 기준: 총 100', size: 10, bold: true });
            k.line(svg, {
                x1: x0, y1: -185, x2: 260, y2: -185, tone: 'calm', w: 2, dash: '7 6', op: 0.7
            });
            k.text(svg, {
                x: x0 + serialW / 2, y: -100, text: '직렬 20', size: 10, bold: true, tone: 'bad'
            });
            k.text(svg, {
                x: x0 + serialW + Math.max(parallelW / 2, 108), y: -100,
                text: '병렬 ' + Math.round(par), size: 10, bold: true, tone: 'accent'
            });
            k.box(svg, {
                cx: x0 + serialW / 2, cy: -20, hw: serialW / 2, hh: 27, body: 32,
                tone: 'bad', state: 'done'
            });
            if (parallelW > 1) {
                k.box(svg, {
                    cx: x0 + serialW + parallelW / 2, cy: -20, hw: parallelW / 2, hh: 27, body: 32,
                    tone: 'accent', state: 'done'
                });
            }
            k.text(svg, {
                x: 0, y: 90, text: '총 ' + Math.round(SER + par) + ' = 20 + ' + Math.round(par),
                size: 12, bold: true, tone: 'ok'
            });
            k.text(svg, {
                x: 0, y: 174, text: '직렬 20은 줄지 않습니다',
                size: 10, bold: true, tone: 'bad', wrap: 550
            });
            k.text(svg, {
                x: 0, y: 254,
                text: step.cores ? '병렬 구간 ÷ 코어 ' + step.cores + '개' : '최대 속도 향상 5배',
                size: 9.5, wrap: 550
            });
        }
    });
})();