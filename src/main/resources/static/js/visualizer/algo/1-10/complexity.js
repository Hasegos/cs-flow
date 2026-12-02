/**
 * 시간/공간 복잡도(Big-O) — 2.5D 시각화
 *
 * 복잡도 다섯 개를 등각 기둥으로 나란히 세운다. 기둥 높이가 입력 n 일 때의 연산 횟수이고,
 * 하나씩 솟아올라 어떤 것이 급하게 자라는지 보인다. 마지막에 n 을 1000 으로 키워 눈금 밖을 본다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var BASE = 100;
    var HH = 14;
    var FLAT = 8;
    var CAP = 210;
    var LABELS = ['O(1)', 'O(log n)', 'O(n)', 'O(n²)', 'O(2ⁿ)'];
    var TONES = ['calm', 'ok', 'accent', 'warn', 'bad'];

    var GOALS = [
        '입력이 커질 때 연산 횟수가 자라는 속도가 복잡도마다 다르다는 것',
        'O(n²) 과 O(2ⁿ) 이 O(n) 과 갈라지는 지점',
        'n 이 커질수록 차이가 눈금 밖으로 벌어져 빅오가 필요한 이유'
    ];

    var STEPS = [
        {
            key: 'intro', name: '시작', kind: '원리', goal: 0,
            title: '입력이 커질 때 얼마나 느려지나',
            body: '입력 크기 <code>n</code> 이 커질 때 연산 횟수가 어떻게 자라는지를 나타내는 것이 빅오입니다. '
                + 'n = 12 일 때 다섯 복잡도의 연산 횟수를 기둥 높이로 비교합니다.',
            show: 0, n: 12, now: [], cap: '입력 크기 n = 12 — 다섯 복잡도의 기둥을 세운다',
            hud: [
                ['입력 크기 n', '12', ''],
                ['보는 복잡도', '—', ''],
                ['연산 횟수', '—', '']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: '빅오는 정확한 시간이 아니라 n 이 커질 때의 증가 속도를 말합니다.'
            },
            wide: true
        },
        {
            key: 'o1', name: 'O(1)', kind: '원리', goal: 0,
            title: 'O(1) — 상수 시간',
            body: '배열의 i 번째 값을 읽는 일은 n 이 12 든 100 만이든 <code>1 번</code> 입니다. '
                + '기둥이 바닥에 붙어 있습니다.',
            show: 1, n: 12, now: [0], cap: 'n 이 얼마든 1 번 — 기둥이 자라지 않는다',
            hud: [
                ['입력 크기 n', '12', ''],
                ['보는 복잡도', 'O(1)', 'good'],
                ['연산 횟수', '1', 'good']
            ],
            deltas: [
                ['+', 'O(1): 1 번']
            ]
        },
        {
            key: 'olog', name: 'O(log n)', kind: '원리', goal: 0,
            title: 'O(log n) — 로그 시간',
            body: '범위를 매번 절반으로 줄이면 <code>log₂ n</code> 번이면 끝납니다. n = 12 일 때 약 3.6 번, '
                + '이진 탐색이 대표적입니다.',
            show: 2, n: 12, now: [1],
            cap: 'n = 12 → 약 3.6 번 — 절반씩 줄이는 이진 탐색이 이 속도',
            hud: [
                ['입력 크기 n', '12', ''],
                ['보는 복잡도', 'O(log n)', 'good'],
                ['연산 횟수', '≈ 3.6', 'good']
            ],
            deltas: [
                ['+', 'O(log n): 3.6 번']
            ]
        },
        {
            key: 'on', name: 'O(n)', kind: '원리', goal: 0,
            title: 'O(n) — 선형 시간',
            body: '배열을 처음부터 끝까지 한 번 훑으면 <code>n 번</code>입니다. 입력이 두 배가 되면 시간도 두 배가 됩니다.',
            show: 3, n: 12, now: [2], cap: 'n = 12 → 12 번 — 입력에 정비례',
            hud: [
                ['입력 크기 n', '12', ''],
                ['보는 복잡도', 'O(n)', ''],
                ['연산 횟수', '12', '']
            ],
            deltas: [
                ['+', 'O(n): 12 번']
            ]
        },
        {
            key: 'on2', name: 'O(n²)', kind: '트레이드오프', goal: 1,
            title: 'O(n²) — 이차 시간',
            body: '이중 반복문은 <code>n × n</code> 번입니다. 같은 n = 12 인데 선형(12)의 열두 배인 144 번으로 '
                + '기둥이 확 솟습니다. 버블 정렬이 이 속도입니다.',
            show: 4, n: 12, now: [3], cap: 'n = 12 → 144 번 — 선형의 열두 배로 솟았다',
            hud: [
                ['입력 크기 n', '12', ''],
                ['보는 복잡도', 'O(n²)', 'warn'],
                ['연산 횟수', '144', 'warn']
            ],
            deltas: [
                ['+', 'O(n²): 144 번'],
                ['~', 'O(n) 의 12 배']
            ]
        },
        {
            key: 'o2n', name: 'O(2ⁿ)', kind: '함정', goal: 1,
            title: 'O(2ⁿ) — 지수 시간',
            body: '원소마다 넣을지 말지를 고르는 부분집합은 <code>2ⁿ</code> 개입니다. n = 12 인데 벌써 4,096 번이라 '
                + '기둥이 눈금 위로 솟아올랐습니다. n 이 몇 개만 늘어도 못 씁니다.',
            show: 5, n: 12, now: [4], cap: 'n = 12 → 4,096 번 — 눈금을 뚫고 올라간다',
            hud: [
                ['입력 크기 n', '12', ''],
                ['보는 복잡도', 'O(2ⁿ)', 'bad'],
                ['연산 횟수', '4,096', 'bad']
            ],
            deltas: [
                ['+', 'O(2ⁿ): 4,096 번'],
                ['-', '눈금을 넘어섬']
            ],
            callout: {
                kind: 'warn',
                title: '함정',
                body: '작은 n 에서는 차이가 안 보여서 느린 알고리즘을 골라도 테스트가 통과합니다.'
            }
        },
        {
            key: 'big', name: 'n = 1000', kind: '트레이드오프', goal: 2,
            title: 'n 이 천이면',
            body: 'n 을 1000 으로 키우면 O(n²) 은 <code>1,000,000</code> 번, O(2ⁿ) 은 상상하기 어려운 '
                + '<code>1.07×10^301</code> 번입니다. O(1) 과 O(log n)(약 10 번)만 눈금 안에 남습니다.',
            show: 5, n: 1000, now: [0, 1, 2, 3, 4],
            cap: 'n = 1000 — O(1)·O(log n) 만 눈금 안에 남는다',
            hud: [
                ['입력 크기 n', '1,000', ''],
                ['O(n²)', '1,000,000', 'bad'],
                ['O(log n)', '≈ 10', 'good']
            ],
            deltas: [
                ['~', 'O(n²): 144 → 1,000,000'],
                ['~', 'O(log n): 3.6 → 10']
            ],
            callout: {
                kind: 'tip',
                title: '정리',
                body: '데이터가 커질수록 상수 배가 아니라 증가 속도(복잡도)가 성능을 가릅니다.'
            },
            wide: true
        }
    ];

    STEPS[5].focus = '-250 -205 520 394';

    /**
     * 복잡도 i 의 n 일 때 연산 횟수.
     *
     * @param i 복잡도 번호 (0 O(1) · 1 O(log n) · 2 O(n) · 3 O(n²) · 4 O(2ⁿ))
     * @param n 입력 크기
     * @returns 연산 횟수
     */
    function ops(i, n) {
        if (i === 0) return 1;
        if (i === 1) return Math.log(n) / Math.LN2;
        if (i === 2) return n;
        if (i === 3) return n * n;
        return Math.pow(2, n);
    }

    /**
     * 연산 횟수를 읽기 좋은 글자로 바꾼다. 매우 큰 수는 지수로 적는다.
     *
     * @param i 복잡도 번호
     * @param n 입력 크기
     * @returns 글자
     */
    function fmt(i, n) {
        var v = ops(i, n);
        if (i === 1) return '≈ ' + (Math.round(v * 10) / 10);
        if (v < 1e12) return Math.round(v).toLocaleString('en-US');
        var e = Math.floor(Math.log(v) / Math.LN10);
        return (v / Math.pow(10, e)).toFixed(2) + '×10^' + e;
    }

    /**
     * 기둥 두께(높이). 눈금 한계를 넘으면 한계에서 자른다.
     *
     * @param i 복잡도 번호
     * @param n 입력 크기
     * @returns 기둥 높이
     */
    function tall(i, n) {
        return Math.min(CAP, FLAT + ops(i, n) * 0.9);
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: '시간 복잡도 빅오',
        pad: 16,
        aspect: 1.62,
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'calm', text: 'O(1)' },
            { tone: 'ok', text: 'O(log n)' },
            { tone: 'accent', text: 'O(n)' },
            { tone: 'warn', text: 'O(n²)' },
            { tone: 'bad', text: 'O(2ⁿ)' }
        ],

        /**
         * 복잡도 다섯 개를 등각 기둥으로 세운다. 기둥 높이는 연산 횟수에 맞추고 눈금(210)을 넘으면 잘라 꼭대기에 횟수를 적는다.
         * 안 본 복잡도는 바닥에 깔고 지금 기둥은 솟아오르며, 마지막 단계는 n 을 1000 으로 바꿔 모두 눈금 끝에 닿는다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            var before = prev || step;
            var e = k.ez(k.seg(t, 0.15, 0.8));
            for (var i = 0; i < LABELS.length; i++) {
                var x = (i - 2) * 125;
                var from = i < before.show ? tall(i, before.n) : FLAT;
                var to = i < step.show ? tall(i, step.n) : FLAT;
                var body = k.lerp(from, to, e);
                var lit = step.now.indexOf(i) >= 0;
                var shown = i < step.show;
                var curCy = BASE - HH - body;
                k.box(svg, {
                    cx: x, cy: curCy, hw: 28, hh: HH, body: body, tone: TONES[i],
                    state: lit ? 'now' : (shown ? 'done' : 'idle')
                });
                k.text(svg, {
                    x: x, y: BASE + 24, text: LABELS[i], size: 10, bold: true, dim: !shown && !lit
                });
                if (shown) {
                    var over = ops(i, step.n) * 0.9 + FLAT > CAP;
                    var lift = step.n > 100 && i % 2 === 1 ? k.textW('가', 9.5) * 1.7 : 0;
                    var tag = k.text(svg, {
                        x: x, y: curCy - HH - 18 - lift, text: fmt(i, step.n) + (over ? ' ▲' : ''),
                        size: 9.5, bold: true,
                        tone: TONES[i] === 'calm' ? undefined : TONES[i], plate: true,
                        op: lit ? k.ez(k.seg(t, 0.5, 0.9)) : 1
                    });
                    if (lit && step.n === 12) k.mark(tag, 'label');
                    if (over && lit && t >= 0.7) {
                        k.fx(svg, {
                            cx: x, cy: curCy - HH - 18, r: 24, kind: 'burst', tone: TONES[i]
                        });
                    }
                }
            }
            var em = k.textW('가', 10);
            step.cap.split(' — ').forEach(function (line, li) {
                k.mark(k.text(svg, {
                    x: 0, y: BASE + 24 + em * (1.9 + 1.5 * li), text: line, size: 10, bold: true,
                    plate: true
                }), 'label');
            });
        }
    });
})();