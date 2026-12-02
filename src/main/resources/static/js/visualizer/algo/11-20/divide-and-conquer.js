/**
 * 분할정복 — 2.5D 시각화
 *
 * 병합 정렬을 네 층 등각 블록으로 놓는다. 위에서 아래로 절반씩 나누고(분할),
 * 아래에서 위로 정렬된 조각을 합친다(결합). 합칠 때마다 한 층이 밝아진다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var ARR = [38, 27, 43, 3, 9, 82, 10, 5];
    var N = ARR.length;
    var DEPTH = 3;
    var CELL = 60;
    var ROW_Y = [-150, -60, 30, 120];
    var HH = 20, BODY = 22;
    var C2 = cmpAt(2), C1 = cmpAt(1), C0 = cmpAt(0);

    var GOALS = [
        '큰 문제를 같은 모양의 작은 문제로 나누는 것',
        '더 나눌 수 없는 기저 사례에서 멈추는 것',
        '정렬된 두 조각을 합쳐 올라오는 결합',
        '층 수 × 층마다 드는 비용으로 O(n log n) 이 나오는 이유'
    ];

    var STEPS = [
        {
            key: 'start', name: '시작', kind: '원리', goal: 0,
            title: '분할 → 정복 → 결합',
            body: '분할정복은 큰 문제를 더 작은 같은 종류의 문제로 나누고(분할), 작은 문제를 풀고(정복), 그 답을 합쳐(결합) '
                + '원래 문제의 답을 만드는 방식입니다. 병합 정렬은 배열 <code>[' + list(ARR) + ']</code> 를 절반씩 나누어 '
                + '한 개씩이 될 때까지 쪼갠 뒤, 정렬된 두 조각을 합치며 올라옵니다.',
            now: 0, split: 0, merged: 0,
            hud: [
                ['단계', '시작', ''],
                ['조각', '1 개 (크기 8)', ''],
                ['비교 횟수', '0', '']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: '위에서 아래로 내려가며 나누고, 아래에서 위로 올라오며 합칩니다.'
            },
            wide: true
        },
        {
            key: 'split1', name: '분할 1', kind: '원리', goal: 0,
            title: '절반으로 나눕니다',
            body: '배열을 절반씩 나눕니다. 조각은 <code>[' + list(piece(1, 0)) + ']</code>, <code>['
                + list(piece(1, 1))
                + ']</code> 두 개이고 크기는 4 입니다.',
            now: 1, split: 1, merged: 0,
            hud: [
                ['분할', '1 / 3', ''],
                ['조각', '2 개 (크기 4)', ''],
                ['비교 횟수', '0', '']
            ],
            deltas: [
                ['+', '조각 1 개 → 2 개'],
                ['~', '조각 크기: 8 → 4']
            ]
        },
        {
            key: 'split2', name: '분할 2', kind: '원리', goal: 0,
            title: '한 번 더 절반으로',
            body: '각 조각을 다시 반으로 나눕니다. 크기 2 인 조각이 <code>4</code> 개가 되었습니다. 같은 일을 같은 방식으로 되풀이하는 것이 '
                + '분할정복의 모양입니다.',
            now: 2, split: 2, merged: 0,
            hud: [
                ['분할', '2 / 3', ''],
                ['조각', '4 개 (크기 2)', ''],
                ['비교 횟수', '0', '']
            ],
            deltas: [
                ['+', '조각 2 개 → 4 개'],
                ['~', '조각 크기: 4 → 2']
            ]
        },
        {
            key: 'split3', name: '기저 사례', kind: '원리', goal: 1,
            title: '한 개씩이 되면 멈춥니다',
            body: '조각이 한 개씩이 되어 더 나눌 수 없습니다. 원소가 하나뿐인 조각은 이미 정렬되어 있으므로 이것이 <code>기저 사례</code> 입니다. '
                + '여기서부터 합치며 올라갑니다.',
            now: 3, split: 3, merged: 0,
            hud: [
                ['분할', '3 / 3', 'good'],
                ['조각', '8 개 (크기 1)', 'good'],
                ['비교 횟수', '0', '']
            ],
            deltas: [
                ['+', '조각 4 개 → 8 개'],
                ['+', '모든 조각이 이미 정렬됨']
            ],
            callout: {
                kind: 'tip',
                title: '알아두면 좋아요',
                body: '기저 사례가 없으면 분할이 끝나지 않습니다. 재귀는 항상 멈출 곳부터 정합니다.'
            }
        },
        {
            key: 'merge1', name: '결합 1', kind: '원리', goal: 2,
            title: '한 개짜리 둘을 합칩니다',
            body: '정렬된 두 조각을 앞에서부터 비교하며 하나로 합칩니다. <code>[' + list(piece(2, 0, true))
                + ']</code> <code>['
                + list(piece(2, 1, true)) + ']</code> <code>[' + list(piece(2, 2, true))
                    + ']</code> <code>[' + list(piece(2, 3, true))
                + ']</code> 네 조각이 만들어지고 비교는 ' + C2 + '번입니다.',
            now: 2, split: 3, merged: 1,
            hud: [
                ['결합', '1 / 3', 'good'],
                ['조각', '4 개 (크기 2)', 'good'],
                ['비교 횟수', String(C2), 'good']
            ],
            deltas: [
                ['~', '조각 8 개 → 4 개'],
                ['+', '이 단계 비교 ' + C2 + '번']
            ]
        },
        {
            key: 'merge2', name: '결합 2', kind: '원리', goal: 2,
            title: '합친 조각을 다시 합칩니다',
            body: '합쳐서 정렬된 조각도 이미 정렬된 상태이므로 같은 방식으로 합칩니다. <code>[' + list(piece(1, 0, true))
                + ']</code> 와 <code>[' + list(piece(1, 1, true)) + ']</code> 가 되었고 이 단계의 비교는 ' + C1
                    + '번입니다.',
            now: 1, split: 3, merged: 2,
            hud: [
                ['결합', '2 / 3', 'good'],
                ['조각', '2 개 (크기 4)', 'good'],
                ['비교 횟수', String(C2 + C1), 'good']
            ],
            deltas: [
                ['~', '조각 4 개 → 2 개'],
                ['+', '이 단계 비교 ' + C1 + '번']
            ]
        },
        {
            key: 'merge3', name: '결합 3', kind: '원리', goal: 2,
            title: '마지막 합치기',
            body: '두 조각을 합쳐 배열 전체가 정렬되었습니다. <code>[' + list(piece(0, 0, true))
                + ']</code>. 이 단계의 비교는 '
                + C0 + '번이고 누적 ' + (C2 + C1 + C0) + '번입니다.',
            now: 0, split: 3, merged: 3,
            hud: [
                ['결합', '3 / 3', 'good'],
                ['조각', '1 개 (크기 8)', 'good'],
                ['비교 횟수', String(C2 + C1 + C0), 'good']
            ],
            deltas: [
                ['~', '조각 2 개 → 1 개'],
                ['+', '정렬 완료']
            ]
        },
        {
            key: 'cost', name: '정리', kind: '트레이드오프', goal: 3,
            title: '층 3 개 × 층마다 n = O(n log n)',
            body: '배열을 <code>log2 8 = 3</code> 번 절반으로 나누었고, 올라오면서 각 층에서 전체 원소를 한 번씩 합쳤습니다. '
                + '합치는 비용이 층마다 n 이고 층이 log n 개라서 <code>O(n log n)</code> 입니다. '
                + '점화식으로는 T(n) = 2T(n/2) + n 입니다.',
            now: -1, split: 3, merged: 3, sum: true,
            hud: [
                ['층 수', '3 (log2 8)', ''],
                ['층마다 비용', 'n = 8', ''],
                ['전체', 'O(n log n)', 'good']
            ],
            deltas: [
                ['+', '층마다 합치기 8'],
                ['+', '기저 사례 8']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: '조각 수는 두 배가 되지만 조각 크기가 절반이라 층마다 비용 합은 n 으로 같습니다.'
            },
            wide: true
        }
    ];

    var CAPS = {
        start: [
            '큰 문제를 같은 모양의 작은 문제로 나눈다 (분할 · 정복 · 결합)', '병합 정렬: 위에서 아래로 절반씩 나누고, 아래에서 위로 정렬하며 합친다'
        ],
        split1: ['분할 1 / 3 — 8 개를 4 개씩 둘로', '위에서 아래로: 큰 조각을 절반으로 나눈다'],
        split2: ['분할 2 / 3 — 4 개를 2 개씩 넷으로', '같은 일을 같은 방식으로 되풀이한다'],
        split3: ['분할 3 / 3 — 한 개씩 8 조각 (기저 사례)', '한 개짜리는 이미 정렬돼 있어 여기서 나누기를 멈춘다'],
        merge1: [
            '결합 1 / 3 — 한 개씩 8 조각을 두 개씩 4 조각으로 (비교 ' + C2 + '번)', '아래에서 위로: 정렬된 두 조각을 앞에서부터 비교해 합친다'
        ],
        merge2: ['결합 2 / 3 — 4 조각을 2 조각으로 (비교 ' + C1 + '번)', '합쳐서 만든 조각도 정렬돼 있으니 같은 방식으로 합친다'],
        merge3: [
            '결합 3 / 3 — 8 개 전체 정렬 완료 (비교 ' + C0 + '번 · 누적 ' + (C2 + C1 + C0) + '번)',
            '마지막 합치기로 두 조각이 하나의 정렬된 배열이 된다'
        ],
        cost: [
            'log2 8 = 3 층 × 층마다 n = 8 → O(n log n)', '조각 수는 두 배가 되지만 조각 크기는 절반이라 층마다 비용은 n 으로 같다'
        ]
    };

    /**
     * 정렬된 두 조각을 합치고 비교 횟수를 센다.
     *
     * @param a 정렬된 조각
     * @param b 정렬된 조각
     * @returns { arr 합친 조각, cmp 비교 횟수 }
     */
    function mergeTwo(a, b) {
        var out = [], i = 0, j = 0, c = 0;
        while (i < a.length && j < b.length) {
            c++;
            if (a[i] <= b[j]) out.push(a[i++]);
            else out.push(b[j++]);
        }
        return { arr: out.concat(a.slice(i)).concat(b.slice(j)), cmp: c };
    }

    /**
     * 층 L 의 m 번째 조각.
     *
     * @param level 층 (0 이 맨 위)
     * @param m 조각 번호
     * @param sorted 정렬된 모습이면 true
     * @returns 조각의 값 목록
     */
    function piece(level, m, sorted) {
        var s = N / Math.pow(2, level);
        var a = ARR.slice(m * s, (m + 1) * s);
        return sorted ? a.sort(function (x, y) {
            return x - y;
        }) : a;
    }

    /**
     * 층 level 의 조각들을 합칠 때 드는 비교 횟수 합.
     *
     * @param level 합쳐서 만들어지는 층
     * @returns 비교 횟수
     */
    function cmpAt(level) {
        var sum = 0;
        for (var m = 0; m < Math.pow(2, level); m++) {
            sum += mergeTwo(piece(level + 1, m * 2, true), piece(level + 1, m * 2 + 1, true)).cmp;
        }
        return sum;
    }

    /**
     * 값 목록을 "38, 27, 43" 꼴 글자로 바꾼다.
     *
     * @param a 값 목록
     * @returns 글자
     */
    function list(a) {
        return a.join(', ');
    }

    /**
     * 층 L 의 m 번째 조각 블록 자리.
     *
     * @param level 층
     * @param m 조각 번호
     * @returns { cx, hw } 가운데 x 와 윗면 반폭
     */
    function slot(level, m) {
        var s = N / Math.pow(2, level);
        var first = -(N - 1) * CELL / 2 + m * s * CELL;
        return { cx: first + (s - 1) * CELL / 2, hw: s * CELL / 2 - 3 };
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: '분할정복',
        pad: 16,
        aspect: 1.62,
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'accent', text: '나눈 조각' },
            { tone: 'ok', text: '합쳐서 정렬된 조각' }
        ],

        /**
         * 병합 정렬의 층 네 개를 쌓아 분할 단계는 나눈 층을, 결합 단계는 합친 층을 밝히고 부모와 자식을 화살표로 잇는다.
         * 그림 아래에 이 단계가 하는 일과 읽는 법을 적는다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            var mergeStep = step.merged > 0 && !step.sum;
            for (var L = 0; L < DEPTH; L++) {
                var down = !mergeStep && !step.sum && step.now === L + 1;
                var up = mergeStep && step.now === L;
                for (var m = 0; m < Math.pow(2, L + 1); m++) {
                    var c = slot(L + 1, m), p = slot(L, m >> 1);
                    var top = ROW_Y[L] + HH + BODY + 3, bot = ROW_Y[L + 1] - HH - 3;
                    k.link(svg, {
                        x1: up ? c.cx : p.cx, y1: up ? bot : top, x2: up ? p.cx : c.cx,
                        y2: up ? top : bot,
                        tone: up ? 'ok' : (down ? 'accent' : 'calm'), w: up || down ? 2 : 1.2,
                        op: up || down ? 0.85 : (L <= step.split ? 0.4 : 0.2),
                        arrow: up || down ? 'end' : 'none', head: 7
                    });
                }
            }

            for (var lv = 0; lv <= DEPTH; lv++) {
                var sorted = lv === DEPTH || (3 - lv) <= step.merged;
                var shown = lv <= step.split;
                var state = lv === step.now ? 'now' : (shown ? 'done' : 'idle');
                var tone = sorted && lv < DEPTH ? 'ok' : 'accent';
                for (var q = 0; q < Math.pow(2, lv); q++) {
                    var g = slot(lv, q);
                    k.box(svg, {
                        cx: g.cx, cy: ROW_Y[lv], hw: g.hw, hh: HH, body: BODY, tone: tone,
                        state: state
                    });
                    k.text(svg, {
                        x: g.cx, y: ROW_Y[lv] + 1,
                        text: piece(lv, q, sorted && lv < DEPTH).join(' '),
                        size: 10, bold: true, dim: !shown
                    });
                }
                var size = N / Math.pow(2, lv);
                k.text(svg, {
                    x: N * CELL / 2 + k.u(12), y: ROW_Y[lv] + 1, anchor: 'start', size: 8.5,
                    dim: !shown && !step.sum,
                    text: step.sum ? (lv === DEPTH ? '기저 8' : '합치기 8') : '크기 ' + size,
                    tone: step.sum ? 'ok' : undefined
                });
            }
            var cap = CAPS[step.key], capY = ROW_Y[3] + HH + BODY + k.u(28);
            k.stack(svg, { x: 0, y: capY, wrap: 560, items: [
                {
                    text: cap[0], size: 10, bold: true, tone: step.sum ? 'ok' : 'accent',
                    plate: true
                },
                { text: cap[1], size: 9, dim: true, minStage: 420 }
            ] });
        }
    });
})();