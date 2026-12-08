/**
 * P vs NP — 2.5D 시각화
 *
 * 집합 {3, 34, 4, 12, 5, 2} 에서 합이 9 인 부분집합을 찾는 문제로 탐색과 검증의 비용 차이를 보인다.
 * 원소를 골라 내리며 선택 합과 확인한 후보 수(전체 64개)를 적는다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var GOALS = [
        '부분집합 합 문제의 후보를 만든다',
        '고른 원소의 합으로 정답 후보를 검사한다',
        '후보를 찾는 비용과 검증하는 비용을 구분한다'
    ];

    var STEPS = [
        {
            key: 'intro', name: '부분집합 문제', kind: '원리', goal: 0,
            title: '부분집합 합: 합이 9인 부분집합이 있을까?',
            body: '집합 {3, 34, 4, 12, 5, 2}에서 원소를 골라 합이 9가 되게 만들 수 있는지 묻는 부분집합 합 문제입니다. 답을 찾으려면 '
                + '가능한 부분집합을 하나씩 확인해야 하고, 원소가 6개이면 부분집합은 64개입니다. 반대로 누군가 답(인증서)을 내밀면 합만 더해 보면 '
                + '확인됩니다.',
            sel: [], checked: 0, add: 0,
            hud: [
                ['지금 후보', '—', ''],
                ['합', '—', ''],
                ['확인한 후보', '0 / 64', '']
            ],
            wide: true
        },
        {
            key: 'step-1', name: '공집합 검사', kind: '원리', goal: 0,
            title: '부분집합 #1: { } (공집합)',
            body: '부분집합 { } (공집합)의 합은 0입니다. 목표 9와 다르므로 다음 부분집합으로 넘어갑니다.',
            sel: [], checked: 1, add: 0,
            hud: [
                ['지금 후보', '{ }', ''],
                ['합', '0 ≠ 9', 'bad'],
                ['확인한 후보', '1 / 64', '']
            ],
            deltas: [
                ['-', '합 0 ≠ 9']
            ],
            wide: false
        },
        {
            key: 'step-2', name: '후보 탐색', kind: '원리', goal: 0,
            title: '부분집합 #3: {34}',
            body: '부분집합 {3}의 합은 3입니다. 목표 9와 다르므로 다음 부분집합으로 넘어갑니다.<br>부분집합 {34}의 합은 34입니다. 목표 9와 '
                + '다르므로 다음 부분집합으로 넘어갑니다.',
            sel: [1], checked: 3, add: 0,
            hud: [
                ['지금 후보', '{34}', ''],
                ['합', '34 ≠ 9', 'bad'],
                ['확인한 후보', '3 / 64', '']
            ],
            deltas: [
                ['-', '{3} 합 3, {34} 합 34 ≠ 9']
            ],
            wide: false
        },
        {
            key: 'step-3', name: '다른 후보', kind: '원리', goal: 1,
            title: '부분집합 #4: {3, 34}',
            body: '부분집합 {3, 34}의 합은 37입니다. 목표 9와 다르므로 다음 부분집합으로 넘어갑니다.',
            sel: [0, 1], checked: 4, add: 0,
            hud: [
                ['지금 후보', '{3, 34}', ''],
                ['합', '37 ≠ 9', 'bad'],
                ['확인한 후보', '4 / 64', '']
            ],
            deltas: [
                ['-', '합 37 ≠ 9']
            ],
            wide: false
        },
        {
            key: 'step-4', name: '추가 탐색', kind: '원리', goal: 1,
            title: '부분집합 #5: {4}',
            body: '부분집합 {4}의 합은 4입니다. 목표 9와 다르므로 다음 부분집합으로 넘어갑니다.',
            sel: [2], checked: 5, add: 0,
            hud: [
                ['지금 후보', '{4}', ''],
                ['합', '4 ≠ 9', 'bad'],
                ['확인한 후보', '5 / 64', '']
            ],
            deltas: [
                ['-', '합 4 ≠ 9']
            ],
            wide: false
        },
        {
            key: 'step-5', name: '계속 탐색', kind: '원리', goal: 1,
            title: '#6 ~ #20: 15개를 더 확인',
            body: '이어서 15개 부분집합을 같은 방식으로 더해 봅니다. 이 중에 합이 9인 것은 없습니다.',
            sel: [], checked: 20, add: 0,
            hud: [
                ['지금 후보', '#6 ~ #20', ''],
                ['합', '9 인 것 없음', 'bad'],
                ['확인한 후보', '20 / 64', 'warn']
            ],
            deltas: [
                ['~', '확인한 후보: 5 → 20'],
                ['-', '합이 9 인 후보 없음']
            ],
            wide: false
        },
        {
            key: 'step-6', name: '발견과 검증', kind: '원리', goal: 2,
            title: '검증: 4 + 5 = 9?',
            body: '부분집합 {4, 5}의 합이 9로 목표와 같습니다. 이 순서로 찾으면 21번째에서 발견했지만, 합이 9인 부분집합이 없으면 64개를 모두 '
                + '확인해야 "없다"는 결론이 나옵니다.<br>누군가 {4, 5}를 답으로 내밀면 4 + 5의 합을 계산해 9와 비교하면 됩니다. 덧셈 1번이면 '
                + '끝나고 원소 수 n에 비례하는 다항 시간이면 충분합니다. 이렇게 답이 주어졌을 때 다항 시간에 확인할 수 있는 결정 문제의 집합이 NP입니다.',
            sel: [2, 4], checked: 21, add: 1,
            hud: [
                ['지금 후보', '{4, 5}', 'good'],
                ['합', '9 = 9', 'good'],
                ['확인한 후보', '21 / 64', 'warn']
            ],
            deltas: [
                ['+', '{4, 5} 합 9 발견'],
                ['+', '검증은 덧셈 1 번']
            ],
            wide: false
        },
        {
            key: 'done', name: '탐색 대 검증', kind: '정리', goal: 2,
            title: '원소가 n개이면 부분집합은 2^n개입니다',
            body: '원소가 n개이면 부분집합은 2^n개입니다. n = 20이면 1,048,576개, n = 40이면 1,099,511,627,776개로 순식간에 '
                + '늘어납니다. 모든 부분집합을 확인하는 방법은 이렇게 지수적이지만, 인증서를 검증하는 일은 여전히 n개 이하의 덧셈입니다. 다항 시간에 푸는 '
                + '알고리즘이 있는지는 알려져 있지 않습니다.',
            sel: [], checked: 0, add: 0,
            hud: [
                ['찾기', '최악 2^n 개', 'bad'],
                ['검증', '덧셈 n 번 이하', 'good'],
                ['확인한 후보', '21 / 64', '']
            ],
            deltas: [
                ['-', '찾기: 최악 2^n 개 확인'],
                ['+', '검증: 덧셈 n 번 이하']
            ],
            wide: true
        }
    ];

    window.CsFlow.viz25.stage({
        mount: mount,
        title: 'NP 완전 — 부분집합 합 예시',
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'accent', text: '집합의 원소 · 고른 원소는 아래로' },
            { tone: 'ok', text: '검증 결과' }
        ],

        /**
         * 원소 여섯 개를 한 줄로 놓고 고른 원소는 아래로 내린다. 고른 원소의 합과 목표 9,
         * 지금까지 확인한 후보 수(64개 중)를 적는다. 마지막 단계에는 n 에 따른 부분집합 수를 적는다.
         *
         * @param svg 그릴 SVG 루트
         * @param s 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, s, prev, t, k) {

            /**
             * 원소 값을 적은 입체 블록 하나를 그린다. 고른 원소는 떠오른다.
             *
             * @param p 중심 좌표 [x, y]
             * @param value 블록에 적을 값
             * @param hot 고른 원소인지 여부
             * @param done 처리를 마친 블록인지 여부 (이 토픽에서는 항상 false)
             */
            function node(p, value, hot, done) {
                var hw = Math.max(32, k.textW(String(value), 13) / 2 + 16),
                    rise = hot ? 5 * k.ez(t) : 0;
                k.box(svg, {
                    cx: p[0], cy: p[1], hw: hw, hh: 22, body: 24, tone: done ? 'ok' : 'accent',
                    state: hot ? 'now' : done ? 'done' : 'idle', rise: rise
                });
                k.mark(
                    k.text(svg, {
                        x: p[0], y: p[1] - rise, text: String(value), size: 13, bold: true
                    }),
                    'label'
                );
            }

            /**
             * 받침을 깐 글자를 적고 라벨로 표시한다. 선택 합과 후보 확인 수 표시에 쓴다.
             *
             * @param y 중심 y
             * @param value 적을 글자
             * @param tone 색 (없으면 본문색)
             */
            function label(y, value, tone) {
                k.mark(
                    k.text(svg, {
                        x: 0, y: y, text: value, size: 11, bold: true, plate: true, tone: tone
                    }),
                    'label'
                );
            }

            var a = [3, 34, 4, 12, 5, 2],
                sum = 0,
                over = s.kind === '정리';
            for (var i = 0; i < a.length; i++) {
                var on = s.sel.indexOf(i) >= 0,
                    was = prev && prev.sel.indexOf(i) >= 0;
                var y = k.lerp(was ? 45 : -60, on ? 45 : -60, k.ez(t));
                node([(i - 2.5) * 82, y], String(a[i]), on, false);
                if (on) sum += a[i];
            }
            if (over) {
                label(-135, '원소 n개 → 부분집합 2^n개');
                label(30, 'n = 6  →  64개');
                label(75, 'n = 20  →  1,048,576개');
                label(120, 'n = 40  →  약 1.1조 개');
                label(170, '검증은 덧셈 n번 이하', 'ok');
                return;
            }
            label(-135, '후보 확인 ' + s.checked + ' / 64');
            if (s.add) {
                label(135, '4 + 5 = 9  (목표 9)', 'ok');
                label(180, '덧셈 1번으로 검증 끝', 'ok');
            } else if (s.checked === 20) {
                label(135, '#6 ~ #20 확인');
                label(180, '합이 9인 것은 없음');
            } else {
                label(135, '선택 합 ' + sum + '  ·  목표 9');
            }
        }
    });
})();