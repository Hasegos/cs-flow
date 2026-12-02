/**
 * 펜윅 트리 — 2.5D 시각화
 *
 * 배열 8칸 위에 BIT[i] 막대를 lowbit 길이만큼 걸쳐 층층이 쌓는다. 막대가 맡은 구간 → 누적 합을 구할 때
 * lowbit 를 빼며 내려가는 길 → 값을 바꿀 때 lowbit 를 더하며 올라가는 길 순으로 따라간다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var A = [3, 2, 5, 1, 4, 2, 6, 3];
    var A2 = [3, 2, 5, 1, 7, 2, 6, 3];
    var N = A.length;
    var X0 = -210, DX = 60;
    var BAR_H = 38, GAP = 8;
    var ARR_Y = 122, LEVEL_Y = 44, LEVEL_DY = 64;
    var CAP_Y = 206;

    var GOALS = [
        'BIT[i] 가 lowbit(i) 개 구간의 합을 맡는다는 것',
        'i 에서 lowbit 를 빼며 내려가 누적 합을 구하는 길',
        'i 에 lowbit 를 더하며 올라가 값을 바꾸는 길',
        '두 연산이 모두 O(log n) 인 이유'
    ];

    var STEPS = [
        {
            key: 'intro', name: '구조', kind: '원리', goal: 0,
            title: '막대 길이가 곧 lowbit 입니다',
            body: '펜윅 트리(BIT)는 누적 합을 O(log n) 에 구하고 값도 O(log n) 에 바꾸는 자료구조입니다. 칸 '
                + '<code>BIT[i]</code> 는 배열에서 <code>i</code> 로 끝나는 길이 <code>lowbit(i)</code> 구간의 '
                + '합을 저장합니다. 인덱스는 1 부터입니다.',
            arr: A, cur: 0, hops: [], cover: null, cap: 'BIT[i] = lowbit(i) 칸의 합',
            cap2: '위 숫자 i · 안 숫자 합',
            hud: [
                ['배열 크기', '8', ''],
                ['막대 수', '8 개', ''],
                ['추가 메모리', '배열 하나', '']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: '포인터 없이 배열 하나로, 구간 길이를 2 진수의 가장 낮은 1 비트로 정합니다.'
            }
        },
        {
            key: 'cover-6', name: 'BIT[6]', kind: '원리', goal: 0,
            title: '6 은 110 — 두 칸을 맡습니다',
            body: '6 의 2 진수는 <code>110</code>, 가장 낮은 1 비트 lowbit 는 <code>2</code> 입니다. '
                + '<code>BIT[6]</code> 은 <code>A[5]</code> 부터 <code>A[6]</code> 까지 두 칸의 합 '
                + '<code>6</code> 을 저장합니다.',
            arr: A, cur: 6, hops: [], cover: [5, 6], cap: '6 = 110(2진수), lowbit = 2',
            cap2: 'BIT[6] = A[5~6] = 4+2 = 6',
            hud: [
                ['i', '6 (110)', ''],
                ['lowbit', '2', ''],
                ['BIT[6]', '6', '']
            ],
            deltas: [
                ['+', '맡은 구간: A[5 ~ 6]']
            ]
        },
        {
            key: 'cover-8', name: 'BIT[8]', kind: '원리', goal: 0,
            title: '8 은 1000 — 앞쪽 여덟 칸 전부',
            body: '8 의 lowbit 는 <code>8</code> 이라 <code>BIT[8]</code> 은 <code>A[1]</code> ~ '
                + '<code>A[8]</code> 전체의 합 <code>26</code> 을 저장합니다. 2 의 거듭제곱 칸일수록 긴 구간을 맡습니다.',
            arr: A, cur: 8, hops: [], cover: [1, 8], cap: '8 = 1000, lowbit = 8',
            cap2: 'BIT[8] = A[1~8] = 26',
            hud: [
                ['i', '8 (1000)', ''],
                ['lowbit', '8', 'good'],
                ['BIT[8]', '26', '']
            ],
            deltas: [
                ['+', '맡은 구간: A[1 ~ 8]']
            ]
        },
        {
            key: 'q-7', name: '합 · 7', kind: '원리', goal: 1,
            title: '1 ~ 7 의 합 — 7 에서 시작',
            body: '<code>A[1]</code> 부터 <code>A[7]</code> 까지의 합을 구합니다. <code>i = 7</code> 에서 시작해 '
                + '막대 값을 더하고 <code>i - lowbit(i)</code> 로 내려갑니다. <code>BIT[7]</code> 은 '
                + '<code>A[7]</code> 하나뿐이라 6 입니다.',
            arr: A, cur: 7, hops: [], cover: [7, 7], sum: [6], cap: 'i = 7 → BIT[7] = 6 더함',
            cap2: '합 6 · 다음 i = 7-1 = 6',
            hud: [
                ['읽은 칸', '1 개', ''],
                ['지금까지의 합', '6', ''],
                ['다음 i', '6', '']
            ],
            deltas: [
                ['+', 'BIT[7] = 6 을 더함']
            ]
        },
        {
            key: 'q-6', name: '합 · 6', kind: '원리', goal: 1,
            title: '6 으로 내려갑니다',
            body: '<code>7 - lowbit(7) = 6</code> 입니다. <code>BIT[6]</code> 은 <code>A[5]</code> ~ '
                + '<code>A[6]</code> 두 칸의 합 <code>6</code> 을 한 번에 줍니다. 더한 값은 모두 12 가 되었고 다음은 '
                + '<code>6 - 2 = 4</code> 입니다.',
            arr: A, cur: 6, hops: [7], cover: [5, 6], sum: [6, 6], cap: 'i = 6 → BIT[6] = 6 더함',
            cap2: '합 6+6 = 12 · 다음 i = 4',
            hud: [
                ['읽은 칸', '2 개', ''],
                ['지금까지의 합', '12', ''],
                ['다음 i', '4', '']
            ],
            deltas: [
                ['+', 'BIT[6] = 6 을 더함'],
                ['~', '합: 6 → 12']
            ]
        },
        {
            key: 'q-4', name: '합 · 4', kind: '트레이드오프', goal: 1,
            title: '4 에서 앞쪽을 한 번에',
            body: '<code>BIT[4]</code> 가 <code>A[1 ~ 4]</code> 의 합 <code>11</code> 을 한꺼번에 줍니다. '
                + '<code>4 - 4 = 0</code> 이라 끝납니다. 합은 <code>6 + 6 + 11 = 23</code>, 읽은 칸은 3 개뿐입니다.',
            arr: A, cur: 4, hops: [7, 6], cover: [1, 4], sum: [6, 6, 11],
            cap: 'i = 4 → BIT[4] = 11 더함', cap2: '합 6+6+11 = 23 · 3 칸만',
            hud: [
                ['읽은 칸', '3 개', 'good'],
                ['1 ~ 7 의 합', '23', 'good'],
                ['직접 더했다면', '7 개', 'warn']
            ],
            deltas: [
                ['+', 'BIT[4] = 11 을 더함'],
                ['~', '합: 12 → 23'],
                ['+', '읽은 칸 수 = 7 의 2진수에서 1 의 개수']
            ],
            callout: {
                kind: 'tip',
                title: '알아두면 좋아요',
                body: '구간 [l, r] 의 합은 누적 합 두 개의 차 prefix(r) - prefix(l - 1) 로 구합니다.'
            }
        },
        {
            key: 'update', name: '값 갱신', kind: '원리', goal: 2,
            title: 'A[5] 를 3 키우면 위로 올라갑니다',
            body: 'A[5] 를 포함하는 구간을 맡은 막대가 모두 바뀝니다. <code>i = 5</code> 에서 시작해 <code>i + '
                + 'lowbit(i)</code> 로 올라가며 3 을 더합니다. <code>5 → 6 → 8</code>, 다음은 16 으로 8 을 넘어 '
                + '끝납니다.',
            arr: A2, cur: 0, hops: [5, 6, 8], cover: [5, 5], upd: true, cap: 'A[5] += 3 → 칸 3 개 수정',
            cap2: '5 → 6 → 8 → 16 (끝)',
            hud: [
                ['고친 칸', '3 개', ''],
                ['BIT[5]', '4 → 7', 'warn'],
                ['BIT[8]', '26 → 29', 'warn']
            ],
            deltas: [
                ['~', 'BIT[5]: 4 → 7'],
                ['~', 'BIT[6]: 6 → 9'],
                ['~', 'BIT[8]: 26 → 29']
            ]
        },
        {
            key: 'summary', name: '정리', kind: '트레이드오프', goal: 3,
            title: '둘 다 O(log n)',
            body: '누적 합은 <code>i</code> 에서 lowbit 를 빼며 내려가고, 갱신은 lowbit 를 더하며 올라갑니다. 어느 쪽이든 칸을 '
                + '최대 <code>log2(n) + 1</code> 개만 건드립니다. 세그먼트 트리보다 코드가 짧고 메모리도 배열 하나입니다.',
            arr: A2, cur: 0, hops: [], cover: null, cap: '합·갱신 모두 몇 칸만', cap2: '최대 log2(n) + 1 번',
            hud: [
                ['누적 합', 'O(log n)', 'good'],
                ['값 갱신', 'O(log n)', 'good'],
                ['메모리', 'O(n)', 'good']
            ],
            deltas: [
                ['+', '읽는 칸 수 = i 의 2진수에서 1 의 개수'],
                ['-', '구간 합 · 갱신 외의 연산은 지원 안 함']
            ]
        }
    ];

    STEPS.forEach(function (S) {
        S.wide = true;
    });

    /**
     * i 의 가장 낮은 1 비트.
     *
     * @param i 정수
     * @returns lowbit 값
     */
    function lowbit(i) {
        return i & -i;
    }

    /**
     * 배열로 펜윅 트리를 만든다.
     *
     * @param arr 배열 (1번 칸이 arr[0])
     * @returns BIT 배열 (0번은 쓰지 않음)
     */
    function makeBit(arr) {
        var t = [0], i, j;
        for (i = 1; i <= arr.length; i++) t.push(0);
        for (j = 1; j <= arr.length; j++) {
            for (i = j; i <= arr.length; i += lowbit(i)) t[i] += arr[j - 1];
        }
        return t;
    }

    /**
     * 칸 i 의 가로 좌표.
     *
     * @param i 칸 번호 (1부터)
     * @returns x 좌표
     */
    function cellX(i) {
        return X0 + (i - 1) * DX;
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: '펜윅 트리',
        pad: 10,
        aspect: 1.15,
        minW: 470,
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'accent', text: 'BIT 막대' },
            { tone: 'ok', text: '지금 읽는 막대 · 구간' },
            { tone: 'warn', text: '갱신하는 막대' },
            { tone: 'calm', text: '원래 배열' }
        ],

        /**
         * 배열 8칸과 그 위에 층층이 걸린 BIT 막대를 그린다. 막대 길이는 lowbit 개 칸이고,
         * 지금 읽거나 고치는 막대와 그 막대가 맡은 배열 칸을 밝힌다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            var bit = makeBit(step.arr);
            var old = makeBit(prev ? prev.arr : step.arr);
            var late = t >= 0.5;
            var pop = k.back(k.seg(t, 0.2, 0.9));
            var i;

            for (var lv = 3; lv >= 0; lv--) {
                for (i = 1; i <= N; i++) {
                    if (lowbit(i) !== (1 << lv)) continue;
                    var lb = lowbit(i);
                    var x = (cellX(i - lb + 1) + cellX(i)) / 2;
                    var y = LEVEL_Y - lv * LEVEL_DY;
                    var w = lb * DX - GAP;
                    var isCur = step.cur === i;
                    var isUpd = step.hops.indexOf(i) >= 0 && step.upd;
                    var isHop = step.hops.indexOf(i) >= 0 && !step.upd;
                    var tone = isUpd ? 'warn' : (isCur || isHop ? 'ok' : 'accent');
                    var rise = isUpd ? 8 * pop : 0;
                    k.cell(svg, {
                        x: x - w / 2, y: y - rise - BAR_H / 2, w: w, h: BAR_H, r: 6, tone: tone,
                        state: isCur || isUpd ? 'now'
                            : (isHop ? 'done' : (step.cur === 0 && !step.upd ? 'done' : 'idle'))
                    });
                    k.text(svg, {
                        x: x, y: y - rise + 1, text: String(isUpd && !late ? old[i] : bit[i]),
                        size: 12.5, bold: true
                    });
                    k.text(svg, {
                        x: x, y: y - rise - BAR_H / 2 - 13, text: String(i), size: 9,
                        op: isCur || isUpd || isHop ? 1 : 0.65
                    });
                }
            }

            for (i = 1; i <= N; i++) {
                var inRange = step.cover && i >= step.cover[0] && i <= step.cover[1];
                var changed = step.upd && i === 5;
                var r = changed ? 8 * pop : 0;
                k.cell(svg, {
                    x: cellX(i) - (DX - GAP) / 2, y: ARR_Y - r - BAR_H / 2, w: DX - GAP, h: BAR_H,
                    r: 6,
                    tone: changed ? 'warn' : (inRange ? 'ok' : 'calm'),
                    state: inRange || changed ? 'now' : 'done'
                });
                k.text(svg, {
                    x: cellX(i), y: ARR_Y - r + 1,
                    text: String(changed && !late ? A[i - 1] : step.arr[i - 1]),
                    size: 12.5, bold: true
                });
                k.text(svg, {
                    x: cellX(i), y: ARR_Y + BAR_H / 2 + 16, text: String(i), size: 9, op: 0.65
                });
            }

            k.text(svg, {
                x: 0, y: CAP_Y, text: step.cap, size: 12.5, bold: true,
                tone: step.upd ? 'warn' : 'accent'
            });
            k.text(svg, { x: 0, y: CAP_Y + 32, text: step.cap2, size: 11.5 });
        }
    });
})();