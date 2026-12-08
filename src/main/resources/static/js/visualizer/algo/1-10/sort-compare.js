/**
 * 정렬 비교 — 2.5D 시각화
 *
 * 여덟 원소를 병합 정렬하는 과정을 막대로 보여준다. 막대 높이가 값이고,
 * 구간 폭을 1, 2, 4 로 늘려 가며 합칠 때마다 쌓이는 비교 횟수를 위쪽에 적는다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var GOALS = [
        '작은 구간부터 병합을 시작한다',
        '정렬된 두 구간을 비교해 차례로 합친다',
        '구간 폭을 늘려 전체 배열을 정렬한다'
    ];

    var STEPS = [
        {
            key: 'intro', name: '분할된 입력', kind: '원리', goal: 0,
            title: '분할된 입력',
            body: '병합 정렬이 배열을 절반씩 나눈 뒤 다시 합치는 과정을 따라갑니다. 너비 1 → 2 → 4 순으로 병합합니다.',
            type: 'intro', arr: [8, 3, 5, 4, 7, 6, 1, 2], comparisons: 0,
            hud: [
                ['병합하는 구간', '—', ''],
                ['구간 길이', '1', ''],
                ['비교 횟수', '0 회', '']
            ],
            wide: true
        },
        {
            key: 'place', name: '작은 쌍 병합', kind: '원리', goal: 0,
            title: '[0~1] · [2~3] 병합',
            body: '[0~1] 병합 중 → 오른쪽 3 < 왼쪽 8 → 위치 0에 3 배치<br>[0~1] 왼쪽에 남은 8 → 위치 1에 배치<br>[2~3] '
                + '병합 중 → 오른쪽 4 < 왼쪽 5 → 위치 2에 4 배치<br>[2~3] 왼쪽에 남은 5 → 위치 3에 배치',
            type: 'place', arr: [3, 8, 4, 5, 7, 6, 1, 2], k: 3, comparisons: 2,
            hud: [
                ['병합하는 구간', '[0~1] · [2~3]', ''],
                ['구간 길이', '2', ''],
                ['비교 횟수', '2 회', '']
            ],
            deltas: [
                ['~', '[3, 8] · [4, 5] 로 정렬'],
                ['+', '비교 2 회']
            ],
            wide: false
        },
        {
            key: 'place', name: '길이 2 정렬', kind: '원리', goal: 0,
            title: '[4~5] · [6~7] 병합',
            body: '[4~5] 병합 중 → 오른쪽 6 < 왼쪽 7 → 위치 4에 6 배치<br>[4~5] 왼쪽에 남은 7 → 위치 5에 배치<br>[6~7] '
                + '병합 중 → 왼쪽 1 ≤ 오른쪽 2 → 위치 6에 1 배치',
            type: 'place', arr: [3, 8, 4, 5, 6, 7, 1, 2], k: 6, comparisons: 4,
            hud: [
                ['병합하는 구간', '[4~5] · [6~7]', ''],
                ['구간 길이', '2', ''],
                ['비교 횟수', '4 회', '']
            ],
            deltas: [
                ['~', '[6, 7] 로 정렬, [6~7] 에서 1 을 놓음'],
                ['+', '비교 +2 회 (누적 4)']
            ],
            wide: false
        },
        {
            key: 'place', name: '왼쪽 병합', kind: '원리', goal: 1,
            title: '[0~3] 병합 시작',
            body: '[6~7] 오른쪽에 남은 2 → 위치 7에 배치<br>[0~3] 병합 중 → 왼쪽 3 ≤ 오른쪽 4 → 위치 0에 3 배치<br>[0~3] '
                + '병합 중 → 오른쪽 4 < 왼쪽 8 → 위치 1에 4 배치<br>[0~3] 병합 중 → 오른쪽 5 < 왼쪽 8 → 위치 2에 5 배치',
            type: 'place', arr: [3, 4, 5, 5, 6, 7, 1, 2], k: 2, comparisons: 7,
            hud: [
                ['병합하는 구간', '[0~3]', ''],
                ['구간 길이', '4', ''],
                ['비교 횟수', '7 회', '']
            ],
            deltas: [
                ['~', '[0~3]: 3, 4, 5 를 놓음'],
                ['+', '비교 +3 회 (누적 7)']
            ],
            wide: false
        },
        {
            key: 'place', name: '오른쪽 병합', kind: '원리', goal: 1,
            title: '[4~7] 병합',
            body: '[0~3] 왼쪽에 남은 8 → 위치 3에 배치<br>[4~7] 병합 중 → 오른쪽 1 < 왼쪽 6 → 위치 4에 1 배치<br>[4~7] '
                + '병합 중 → 오른쪽 2 < 왼쪽 6 → 위치 5에 2 배치',
            type: 'place', arr: [3, 4, 5, 8, 1, 2, 1, 2], k: 5, comparisons: 9,
            hud: [
                ['병합하는 구간', '[4~7]', ''],
                ['구간 길이', '4', ''],
                ['비교 횟수', '9 회', '']
            ],
            deltas: [
                ['~', '[0~3] = [3, 4, 5, 8], [4~7]: 1, 2 를 놓음'],
                ['+', '비교 +2 회 (누적 9)']
            ],
            wide: false
        },
        {
            key: 'place', name: '두 절반 비교', kind: '원리', goal: 1,
            title: '[0~7] 병합 시작',
            body: '[4~7] 왼쪽에 남은 6 → 위치 6에 배치<br>[4~7] 왼쪽에 남은 7 → 위치 7에 배치<br>[0~7] 병합 중 → 오른쪽 1 < '
                + '왼쪽 3 → 위치 0에 1 배치<br>[0~7] 병합 중 → 오른쪽 2 < 왼쪽 3 → 위치 1에 2 배치',
            type: 'place', arr: [1, 2, 5, 8, 1, 2, 6, 7], k: 1, comparisons: 11,
            hud: [
                ['병합하는 구간', '[0~7]', ''],
                ['구간 길이', '8', ''],
                ['비교 횟수', '11 회', '']
            ],
            deltas: [
                ['~', '[4~7] = [1, 2, 6, 7], [0~7]: 1, 2 를 놓음'],
                ['+', '비교 +2 회 (누적 11)']
            ],
            wide: false
        },
        {
            key: 'place', name: '최종 병합', kind: '원리', goal: 2,
            title: '[0~7] 앞쪽 채우기',
            body: '[0~7] 병합 중 → 왼쪽 3 ≤ 오른쪽 6 → 위치 2에 3 배치<br>[0~7] 병합 중 → 왼쪽 4 ≤ 오른쪽 6 → 위치 3에 4 '
                + '배치<br>[0~7] 병합 중 → 왼쪽 5 ≤ 오른쪽 6 → 위치 4에 5 배치',
            type: 'place', arr: [1, 2, 3, 4, 5, 2, 6, 7], k: 4, comparisons: 14,
            hud: [
                ['병합하는 구간', '[0~7]', ''],
                ['구간 길이', '8', ''],
                ['비교 횟수', '14 회', '']
            ],
            deltas: [
                ['~', '[0~7]: 3, 4, 5 를 놓음'],
                ['+', '비교 +3 회 (누적 14)']
            ],
            wide: false
        },
        {
            key: 'done', name: '정렬 완료', kind: '정리', goal: 2,
            title: '병합 정렬 완료',
            body: '[0~7] 병합 중 → 오른쪽 6 < 왼쪽 8 → 위치 5에 6 배치<br>[0~7] 병합 중 → 오른쪽 7 < 왼쪽 8 → 위치 6에 7 '
                + '배치<br>[0~7] 왼쪽에 남은 8 → 위치 7에 배치<br>병합 정렬 완료. 총 비교 16회. 분할은 항상 절반씩(log n단계) '
                + '이루어지고, 각 단계에서 전체 원소를 한 번씩 병합(n)하므로 O(n log n)입니다.',
            type: 'done', arr: [1, 2, 3, 4, 5, 6, 7, 8], comparisons: 16,
            hud: [
                ['병합하는 구간', '끝', 'good'],
                ['구간 길이', '8', ''],
                ['비교 횟수', '16 회', 'good']
            ],
            deltas: [
                ['~', '[0~7]: 6, 7, 8 을 놓음'],
                ['+', '비교 +2 회 (누적 16)']
            ],
            wide: true
        }
    ];

    window.CsFlow.viz25.stage({
        mount: mount,
        title: '정렬 비교 — 병합 정렬 예시',
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'accent', text: '배열 칸 (높이 = 값) · 방금 놓은 칸은 떠오름' }
        ],

        /**
         * 배열 여덟 칸을 값에 비례한 높이의 막대로 세운다. 값이 바뀐 칸은 이전 높이에서 새 높이로
         * 움직이고, 방금 놓은 칸은 떠오른다. 막대 밑에 인덱스, 위쪽에 누적 비교 횟수를 적는다.
         *
         * @param svg 그릴 SVG 루트
         * @param s 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, s, prev, t, k) {

            /**
             * 받침을 깐 글자를 적는다. 막대 값, 인덱스, 비교 횟수 표시에 쓴다.
             *
             * @param x 중심 x
             * @param y 중심 y
             * @param value 적을 글자
             * @returns 만든 글자 요소
             */
            function label(x, y, value) {
                return k.text(svg, { x: x, y: y, text: value, size: 10, plate: true, wrap: 210 });
            }

            for (var i = 0; i < s.arr.length; i++) {
                var x = (i - 3.5) * 90,
                    h = k.lerp(prev ? prev.arr[i] : s.arr[i], s.arr[i], k.ez(t));
                k.box(svg, {
                    cx: x, cy: 110 - h * 24, hw: 32, hh: 16, body: h * 24 + 20, tone: 'accent',
                    state: i === s.k ? 'now' : 'idle'
                });
                var valueLabel = label(x, 75 - h * 24, String(s.arr[i]));
                if (!prev || prev.arr[i] !== s.arr[i] || i === s.k) k.mark(valueLabel, 'label');
                label(x, 170, '[' + i + ']');
            }
            k.mark(label(0, -170, '비교 ' + s.comparisons + '회'), 'label');
        }
    });
})();