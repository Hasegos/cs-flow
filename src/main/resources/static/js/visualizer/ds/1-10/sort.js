/**
 * 정렬 알고리즘 — 2.5D 시각화
 *
 * 값 8 3 6 1 9 4 7 2 를 높이가 다른 막대 여덟 개로 세우고, 같은 입력에 버블 · 병합 · 퀵 정렬을 차례로 건다.
 * 버블은 인접 교환으로 큰 값을 뒤로 보내고, 병합은 절반으로 나눠 합치고, 퀵은 pivot 하나를 제자리에 둔다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var BASE = 92;
    var HH = 9;
    var TALL = 125;
    var CY0 = BASE - HH - TALL;

    var GOALS = [
        '버블 정렬은 인접한 둘을 비교해 큰 값을 뒤로 보낸다는 것',
        '병합 정렬은 절반씩 나눠 정렬된 둘을 합친다는 것',
        '퀵 정렬은 pivot 을 제자리에 두고 양쪽으로 나눈다는 것',
        '세 알고리즘의 시간복잡도 차이'
    ];

    var STEPS = [
        {
            key: 'intro', name: '정렬 전', kind: '원리', goal: 0,
            title: '같은 입력, 세 가지 방법',
            body: '높이가 값인 막대 여덟 개 <code>[8, 3, 6, 1, 9, 4, 7, 2]</code> 입니다. 버블, 병합, 퀵 정렬이 '
                + '같은 입력을 어떻게 다르게 정렬하는지 차례로 봅니다.',
            arr: [8, 3, 6, 1, 9, 4, 7, 2], hot: [], sorted: [], split: false,
            hud: [
                ['원소 수', '8 개', ''],
                ['방법', '버블 · 병합 · 퀵', ''],
                ['목표', '오름차순', '']
            ],
            wide: true
        },
        {
            key: 'bubble-pass', name: '버블 한 패스', kind: '원리', goal: 0,
            title: '인접한 둘씩 비교하며 큰 값을 뒤로',
            body: '왼쪽부터 이웃한 둘을 비교해 앞이 크면 바꿉니다. 한 번 훑는 동안 9 가 계속 바뀌며 '
                + '맨 뒤까지 밀려갑니다. 한 패스가 끝나면 가장 큰 값이 제자리를 찾습니다.',
            arr: [3, 6, 1, 8, 4, 7, 2, 9], hot: [7], sorted: [7], split: false,
            tag: ['9 가 맨 뒤에 확정', '비교 7 · 교환 6'],
            hud: [
                ['알고리즘', '버블', ''],
                ['비교 / 교환', '7 / 6 회', 'warn'],
                ['확정된 값', '1 개', 'good']
            ],
            deltas: [
                ['~', '9: 인덱스 4 → 7'],
                ['+', '맨 뒤 칸 확정']
            ]
        },
        {
            key: 'bubble-done', name: '버블 끝', kind: '트레이드오프', goal: 0,
            title: '패스를 거듭하면 정렬 끝',
            body: '패스마다 뒤에서 한 칸씩 확정되어 7 번이면 끝납니다. 비교는 n(n-1)/2 번이라 '
                + '<code>O(n²)</code> 입니다. 교환이 한 번도 없는 패스가 나오면 일찍 멈출 수 있습니다.',
            arr: [1, 2, 3, 4, 6, 7, 8, 9], hot: [0], sorted: [0, 1, 2, 3, 4, 5, 6, 7], split: false,
            tag: ['패스 7 번 · 비교 28 회', '→ O(n²)'],
            hud: [
                ['알고리즘', '버블', ''],
                ['시간', 'O(n²)', 'bad'],
                ['공간', 'O(1)', 'good']
            ],
            deltas: [
                ['~', '[1, 2, 3, 4, 6, 7, 8, 9]'],
                ['-', '데이터가 늘면 제곱으로 느려짐']
            ],
            callout: {
                kind: 'warn',
                title: '주의',
                body: '버블 정렬은 이해하기 쉬울 뿐, 실무에서는 거의 쓰지 않습니다. 원소가 천 개만 돼도 100만 번 비교합니다.'
            }
        },
        {
            key: 'merge-split', name: '병합: 나누기', kind: '원리', goal: 1,
            title: '절반으로 나눈다',
            body: '병합 정렬은 입력을 가운데에서 둘로 가릅니다. 쪼갠 조각도 같은 방식으로 더 이상 나눌 수 없을 때까지 '
                + '쪼갭니다. 원소 하나짜리는 이미 정렬된 것입니다 (분할 정복).',
            arr: [8, 3, 6, 1, 9, 4, 7, 2], hot: [3, 4], sorted: [], split: true, halves: true,
            tag: ['[8 3 6 1] 과 [9 4 7 2]'],
            hud: [
                ['알고리즘', '병합', ''],
                ['조각', '4 + 4', ''],
                ['깊이', '3 층', '']
            ],
            deltas: [
                ['+', '두 조각으로 분할'],
                ['~', '다시 나눌수록 조각이 작아짐']
            ]
        },
        {
            key: 'merge-sorted', name: '병합: 절반 정렬', kind: '원리', goal: 1,
            title: '각 절반을 먼저 정렬',
            body: '두 조각을 각자 정렬합니다 (재귀). 이제 각 조각은 앞이 가장 작습니다. '
                + '합칠 때는 두 조각의 맨 앞만 비교하면 됩니다.',
            arr: [1, 3, 6, 8, 2, 4, 7, 9], hot: [0, 4], sorted: [], split: true, halves: true,
            tag: ['[1 3 6 8] 과 [2 4 7 9]'],
            hud: [
                ['알고리즘', '병합', ''],
                ['조각', '4 + 4', ''],
                ['앞 값', '1 vs 2', 'warn']
            ],
            deltas: [
                ['~', '왼쪽 [8, 3, 6, 1] → [1, 3, 6, 8]'],
                ['~', '오른쪽 [9, 4, 7, 2] → [2, 4, 7, 9]']
            ]
        },
        {
            key: 'merge-merge', name: '병합: 합치기', kind: '트레이드오프', goal: 1,
            title: '앞에서 작은 값부터 골라 합친다',
            body: '두 조각의 맨 앞(1 과 2)을 비교해 작은 값을 결과에 옮기고, 그 조각의 다음 값으로 넘어갑니다. '
                + '모든 값을 한 번씩만 옮기니 합치는 데 O(n), 층이 log n 개라 <code>O(n log n)</code> 입니다.',
            arr: [1, 2, 3, 4, 6, 7, 8, 9], hot: [0, 1], sorted: [0, 1, 2, 3, 4, 5, 6, 7],
            split: false, tag: ['비교 한 번에 한 값씩 기록'],
            hud: [
                ['알고리즘', '병합', ''],
                ['시간', 'O(n log n)', 'good'],
                ['공간', 'O(n)', 'warn']
            ],
            deltas: [
                ['~', '[1, 2, 3, 4, 6, 7, 8, 9]'],
                ['-', '합치려면 임시 배열이 필요']
            ],
            callout: {
                kind: 'tip',
                title: '알아두면 좋아요',
                body: '병합 정렬은 입력이 어떻든 O(n log n) 이고 같은 값의 순서를 지키지만(안정), 추가 메모리가 듭니다.'
            }
        },
        {
            key: 'quick-pivot', name: '퀵: pivot', kind: '원리', goal: 2,
            title: 'pivot 을 제자리에 두고 가른다',
            body: '마지막 값 2 를 pivot 으로 고르고, 2 보다 작은 값(1)을 왼쪽으로 모은 뒤 pivot 을 그 사이에 놓습니다. '
                + '이 한 번의 분할로 2 는 영원히 제자리입니다. 남은 오른쪽 조각에 같은 일을 되풀이합니다.',
            arr: [1, 2, 6, 8, 9, 4, 7, 3], hot: [1], sorted: [0, 1], pivot: 1, split: false,
            tag: ['pivot 2 확정', '작은 값은 왼쪽'],
            hud: [
                ['알고리즘', '퀵', ''],
                ['pivot', '2', 'warn'],
                ['확정된 값', '2 개', 'good']
            ],
            deltas: [
                ['+', 'pivot 2 가 인덱스 1 에 고정'],
                ['~', '오른쪽 조각: [6, 8, 9, 4, 7, 3]']
            ]
        },
        {
            key: 'summary', name: '비교', kind: '트레이드오프', goal: 3,
            title: '세 방법의 비용',
            body: '세 방법 모두 같은 결과를 냅니다. 버블은 <code>O(n²)</code>, 병합은 항상 <code>O(n log n)</code> 이지만 '
                + '메모리가 더 들고, 퀵은 평균 <code>O(n log n)</code> 에 추가 메모리가 거의 없지만 pivot 을 잘못 고르면 '
                + '<code>O(n²)</code> 이 됩니다.',
            arr: [1, 2, 3, 4, 6, 7, 8, 9], hot: [7], sorted: [0, 1, 2, 3, 4, 5, 6, 7], split: false,
            end: true,
            hud: [
                ['버블', 'O(n²)', 'bad'],
                ['병합', 'O(n log n)', 'good'],
                ['퀵', '평균 O(n log n)', 'good']
            ],
            deltas: [
                ['+', '정렬 완료: [1, 2, 3, 4, 6, 7, 8, 9]']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: '같은 정렬이라도 데이터가 커질수록 비용 차이가 벌어집니다. 실무 정렬은 대개 병합과 퀵을 섞어 씁니다.'
            }
        }
    ];

    STEPS.forEach(function (s) {
        s.focus = s.end ? '-228 -140 456 370' : '-228 -140 456 320';
    });

    /**
     * 막대 i 의 가로 자리. 간격 50 은 막대 폭 42 보다 커서 겹치지 않고, 나눈 단계는 가운데를 벌린다.
     *
     * @param i 막대 번호
     * @param split 가운데를 벌릴지
     * @returns 가로 좌표
     */
    function barX(i, split) {
        return -175 + i * 50 + (split ? (i < 4 ? -16 : 16) : 0);
    }

    /**
     * 막대 하나의 모양. 칸마다 윗면 자리를 고정하고, 두께와 내려앉은 정도(rise)로 바닥을 맞춘다.
     *
     * @param v 값
     * @returns 모양 { body(두께), rise(올림, 작은 값은 음수), top(윗면 가운데 y) }
     */
    function barOf(v) {
        var body = v * 13 + 8;
        return { body: body, rise: body - TALL, top: BASE - HH - body };
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: '정렬 알고리즘',
        pad: 16,
        aspect: 1.5,
        minW: 450,
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'accent', text: '정렬 중' },
            { tone: 'warn', text: '비교 · 교환 · pivot' },
            { tone: 'ok', text: '제자리 확정' },
            { tone: 'calm', text: '나뉜 오른쪽 조각' }
        ],

        /**
         * 값에 비례하는 높이의 막대 여덟 개를 그린다. 막대는 이전 자리에서 새 자리로 미끄러지고,
         * 비교 · 교환에 걸린 막대가 밝으며 제자리에 확정된 막대는 초록이다. 병합 단계는 가운데를 벌려 두 조각을 보인다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            var p = prev && prev !== step ? prev : null;
            var slide = k.ez(k.seg(t, 0.1, 0.8));
            var i, v, b, from, x, tone, state;
            var em = k.textW('가', 10);

            k.line(svg, {
                x1: -215, y1: BASE + 16, x2: 215, y2: BASE + 16, tone: 'calm', w: 1.4, op: 0.5
            });
            for (i = 0; i < 8; i++) {
                v = step.arr[i];
                b = barOf(v);
                from = p ? p.arr.indexOf(v) : i;
                x = k.lerp(barX(from, p ? p.split : step.split), barX(i, step.split), slide);
                var isHot = step.hot.indexOf(i) >= 0;
                var done = step.sorted.indexOf(i) >= 0;
                tone = done ? 'ok'
                    : (isHot || step.pivot === i ? 'warn' : (step.halves && i >= 4 ? 'calm'
                    : (step.pivot !== undefined && i > step.pivot ? 'calm' : 'accent')));
                state = isHot ? 'now' : 'done';
                k.box(svg, {
                    cx: x, cy: CY0, hw: 21, hh: HH, body: b.body, rise: b.rise, tone: tone,
                    state: state
                });
                k.text(svg, { x: x, y: b.top - HH - em * 0.75, text: v, size: 10, bold: true });
                k.text(svg, {
                    x: barX(i, step.split), y: BASE + 34, text: i, size: 9.5, dim: true
                });
            }

            if (step.halves) {
                k.text(svg, {
                    x: barX(1.5, true), y: BASE + 62, text: '왼쪽 절반', size: 10, bold: true,
                    tone: 'accent'
                });
                k.text(svg, {
                    x: barX(5.5, true), y: BASE + 62, text: '오른쪽 절반', size: 10, bold: true,
                    tone: 'calm'
                });
            }
            if (step.end) {
                ['버블 O(n²)', '병합 O(n log n)', '퀵 평균 O(n log n)'].forEach(function (line, li) {
                    k.text(svg, {
                        x: 0, y: BASE + 62 + li * em * 1.4, text: line, size: 10, bold: true,
                        tone: 'ok', op: k.ez(k.seg(t, 0.4, 0.9))
                    });
                });
            }
            if (step.tag) {
                step.tag.forEach(function (line, li) {
                    k.mark(k.text(svg, {
                        x: 0, y: -92 - (step.tag.length - 1 - li) * em * 1.5, text: line, size: 10,
                        bold: true,
                        tone: 'warn', plate: true, op: k.ez(k.seg(t, 0.4, 0.85))
                    }), 'label');
                });
            }
            for (i = 0; i < step.hot.length; i++) {
                if (step.hot.length > 1 || step.pivot !== undefined) {
                    b = barOf(step.arr[step.hot[i]]);
                    k.fx(svg, {
                        cx: barX(step.hot[i], step.split), cy: b.top, r: 18, kind: 'spot',
                        tone: 'warn'
                    });
                }
            }
        }
    });
})();