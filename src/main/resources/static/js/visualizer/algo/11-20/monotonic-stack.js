/**
 * 모노토닉 스택 — 2.5D 시각화
 *
 * 배열 [2, 7, 3, 5, 4, 6, 8] 에서 각 원소의 오른쪽 첫 번째 더 큰 값을 구한다. 아직 답이 없는 원소를
 * 스택에 쌓고, 더 큰 값이 오면 꺼내며 답을 정하는 과정을 보여준다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var GOALS = [
        '아직 답을 못 찾은 원소를 스택에 넣는다',
        '더 큰 값이 오면 pop하며 답을 결정한다',
        '각 원소를 한 번씩 넣고 빼는 선형 비용을 이해한다'
    ];

    var STEPS = [
        {
            key: 'intro', name: '입력 배열', kind: '원리', goal: 0,
            title: '다음 큰 원소 찾기',
            body: '각 원소의 오른쪽에서 처음 나오는 더 큰 값(Next Greater Element)을 구합니다. 원소마다 오른쪽을 끝까지 훑으면 '
                + 'O(n²)입니다. 모노토닉 스택은 아직 답을 찾지 못한 원소의 인덱스를 스택에 쌓아 두고, 새 원소가 오면 스택 맨 위(top)의 값과 '
                + '비교합니다. 스택의 값은 아래에서 위로 갈수록 줄어드는 단조 감소 상태로 유지됩니다.',
            vals: [2, 7, 3, 5, 4, 6, 8], i: -1, stack: [],
            ans: [null, null, null, null, null, null, null],
            hud: [
                ['보는 원소', '—', ''],
                ['스택 값 (아래 → 위)', '비어 있음', ''],
                ['답을 정한 원소', '0 / 7', '']
            ],
            wide: true
        },
        {
            key: 'step-1', name: '7로 답 결정', kind: '원리', goal: 0,
            title: '꺼냄: 인덱스 0의 답 = 7',
            body: 'arr[0] = 2보다 작은 top이 더 없으므로 인덱스 0을 스택에 넣습니다. 스택: 0, 값은 아래에서 위로 줄어드는 '
                + '순서입니다.<br>새 원소 arr[1] = 7, top 인덱스 0의 값 arr[0] = 2. 새 원소가 더 큽니다. 인덱스 0의 다음 큰 '
                + '원소는 7로 확정되므로 스택에서 꺼냅니다. 스택: (비어 있음).',
            vals: [2, 7, 3, 5, 4, 6, 8], i: 1, stack: [],
            ans: [7, null, null, null, null, null, null],
            hud: [
                ['보는 원소', 'arr[1] = 7', ''],
                ['스택 값 (아래 → 위)', '비어 있음', ''],
                ['답을 정한 원소', '1 / 7', '']
            ],
            deltas: [
                ['+', '2 를 넣었다가 7 이 오자 꺼냄'],
                ['+', 'arr[0] 의 답 = 7']
            ],
            wide: false
        },
        {
            key: 'step-2', name: '7·3 넣기', kind: '원리', goal: 0,
            title: '넣음: 인덱스 2 (값 3)',
            body: 'arr[1] = 7보다 작은 top이 더 없으므로 인덱스 1을 스택에 넣습니다. 스택: 1, 값은 아래에서 위로 줄어드는 '
                + '순서입니다.<br>arr[2] = 3보다 작은 top이 더 없으므로 인덱스 2를 스택에 넣습니다. 스택: 1, 2, 값은 아래에서 위로 '
                + '줄어드는 순서입니다.',
            vals: [2, 7, 3, 5, 4, 6, 8], i: 2, stack: [1, 2],
            ans: [7, null, null, null, null, null, null],
            hud: [
                ['보는 원소', 'arr[2] = 3', ''],
                ['스택 값 (아래 → 위)', '7, 3', ''],
                ['답을 정한 원소', '1 / 7', '']
            ],
            deltas: [
                ['+', '7, 3 을 넣음']
            ],
            wide: false
        },
        {
            key: 'step-3', name: '3·5 처리', kind: '원리', goal: 1,
            title: '넣음: 인덱스 3 (값 5)',
            body: '새 원소 arr[3] = 5, top 인덱스 2의 값 arr[2] = 3. 새 원소가 더 큽니다. 인덱스 2의 다음 큰 원소는 5로 '
                + '확정되므로 스택에서 꺼냅니다. 스택: 1.<br>arr[3] = 5보다 작은 top이 더 없으므로 인덱스 3을 스택에 넣습니다. 스택: 1, '
                + '3, 값은 아래에서 위로 줄어드는 순서입니다.',
            vals: [2, 7, 3, 5, 4, 6, 8], i: 3, stack: [1, 3],
            ans: [7, null, 5, null, null, null, null],
            hud: [
                ['보는 원소', 'arr[3] = 5', ''],
                ['스택 값 (아래 → 위)', '7, 5', ''],
                ['답을 정한 원소', '2 / 7', '']
            ],
            deltas: [
                ['-', '3 을 꺼냄: arr[2] 의 답 = 5'],
                ['+', '5 를 넣음']
            ],
            wide: false
        },
        {
            key: 'step-4', name: '4·6 처리', kind: '원리', goal: 1,
            title: '꺼냄: 인덱스 3의 답 = 6',
            body: 'arr[4] = 4보다 작은 top이 더 없으므로 인덱스 4를 스택에 넣습니다. 스택: 1, 3, 4, 값은 아래에서 위로 줄어드는 '
                + '순서입니다.<br>새 원소 arr[5] = 6, top 인덱스 4의 값 arr[4] = 4. 새 원소가 더 큽니다. 인덱스 4의 다음 큰 '
                + '원소는 6으로 확정되므로 스택에서 꺼냅니다. 스택: 1, 3.<br>새 원소 arr[5] = 6, top 인덱스 3의 값 arr[3] = '
                + '5. 새 원소가 더 큽니다. 인덱스 3의 다음 큰 원소는 6으로 확정되므로 스택에서 꺼냅니다. 스택: 1.',
            vals: [2, 7, 3, 5, 4, 6, 8], i: 5, stack: [1], ans: [7, null, 5, 6, 6, null, null],
            hud: [
                ['보는 원소', 'arr[5] = 6', ''],
                ['스택 값 (아래 → 위)', '7', ''],
                ['답을 정한 원소', '4 / 7', '']
            ],
            deltas: [
                ['+', '4 를 넣음'],
                ['-', '4, 5 를 꺼냄: arr[4] · arr[3] 의 답 = 6']
            ],
            wide: false
        },
        {
            key: 'step-5', name: '8로 답 결정', kind: '원리', goal: 1,
            title: '꺼냄: 인덱스 5의 답 = 8',
            body: 'arr[5] = 6보다 작은 top이 더 없으므로 인덱스 5를 스택에 넣습니다. 스택: 1, 5, 값은 아래에서 위로 줄어드는 '
                + '순서입니다.<br>새 원소 arr[6] = 8, top 인덱스 5의 값 arr[5] = 6. 새 원소가 더 큽니다. 인덱스 5의 다음 큰 '
                + '원소는 8로 확정되므로 스택에서 꺼냅니다. 스택: 1.',
            vals: [2, 7, 3, 5, 4, 6, 8], i: 6, stack: [1], ans: [7, null, 5, 6, 6, 8, null],
            hud: [
                ['보는 원소', 'arr[6] = 8', ''],
                ['스택 값 (아래 → 위)', '7', ''],
                ['답을 정한 원소', '5 / 7', '']
            ],
            deltas: [
                ['+', '6 을 넣음'],
                ['-', '6 을 꺼냄: arr[5] 의 답 = 8']
            ],
            wide: false
        },
        {
            key: 'step-6', name: '남은 값 처리', kind: '원리', goal: 2,
            title: '넣음: 인덱스 6 (값 8)',
            body: '새 원소 arr[6] = 8, top 인덱스 1의 값 arr[1] = 7. 새 원소가 더 큽니다. 인덱스 1의 다음 큰 원소는 8로 '
                + '확정되므로 스택에서 꺼냅니다. 스택: (비어 있음).<br>arr[6] = 8보다 작은 top이 더 없으므로 인덱스 6을 스택에 넣습니다. '
                + '스택: 6, 값은 아래에서 위로 줄어드는 순서입니다.',
            vals: [2, 7, 3, 5, 4, 6, 8], i: 6, stack: [6], ans: [7, 8, 5, 6, 6, 8, null],
            hud: [
                ['보는 원소', 'arr[6] = 8', ''],
                ['스택 값 (아래 → 위)', '8', ''],
                ['답을 정한 원소', '6 / 7', '']
            ],
            deltas: [
                ['-', '7 을 꺼냄: arr[1] 의 답 = 8'],
                ['+', '8 을 넣음']
            ],
            wide: false
        },
        {
            key: 'done', name: '결과·선형 비용', kind: '정리', goal: 2,
            title: '정리',
            body: '배열 끝까지 봤습니다. 스택에 남은 인덱스 6 — 오른쪽에 더 큰 값이 없어 답이 -1입니다.<br>정리 — 다음 큰 원소는 [7, 8, '
                + '5, 6, 6, 8, -1]입니다. 반복문 안에 while이 있어도 각 원소는 한 번 넣고(7번) 최대 한 번 꺼내므로(6번) 전체 연산이 '
                + '2n 이하이고 시간은 O(n)입니다.',
            vals: [2, 7, 3, 5, 4, 6, 8], i: 7, stack: [6], ans: [7, 8, 5, 6, 6, 8, -1],
            hud: [
                ['보는 원소', '끝', ''],
                ['스택 값 (아래 → 위)', '8', ''],
                ['답을 정한 원소', '7 / 7', 'good']
            ],
            deltas: [
                ['~', '남은 8 의 답 = -1'],
                ['+', '넣기 7 번 · 꺼내기 6 번']
            ],
            wide: true
        }
    ];

    window.CsFlow.viz25.stage({
        mount: mount,
        title: '모노토닉 스택',
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'accent', text: '아직 답이 없는 원소 · 스택' },
            { tone: 'ok', text: '답이 정해진 원소' }
        ],

        /**
         * 윗줄에 입력 값 일곱 개와 값마다의 답(→ 값, 미정이면 ?)을, 왼쪽에 스택을 아래에서 위로 쌓아 그린다.
         * 새로 들어가는 원소는 윗줄에서 스택으로 내려오고, 꺼내지는 원소는 스택에서 답 자리로 올라간다.
         *
         * @param svg 그릴 SVG 루트
         * @param s 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, s, prev, t, k) {

            /**
             * 값을 적은 입체 블록 하나를 그린다. 현재 원소와 스택 맨 위는 떠오르고 답이 정해진 원소는 색이 바뀐다.
             *
             * @param p 중심 좌표 [x, y]
             * @param value 블록에 적을 값
             * @param hot 현재 원소이거나 스택 맨 위인지 여부
             * @param done 답이 정해진 원소인지 여부
             */
            function node(p, value, hot, done) {
                var hw = Math.max(32, k.textW(String(value), 13) / 2 + 14);
                k.box(svg, {
                    cx: p[0], cy: p[1], hw: hw, hh: 22, body: 24, tone: done ? 'ok' : 'accent',
                    state: hot ? 'now' : done ? 'done' : 'idle', rise: hot ? 5 * k.ez(t) : 0
                });
                k.text(svg, { x: p[0], y: p[1], text: String(value), size: 13, bold: true });
            }

            /**
             * 받침을 깐 글자를 적는다. 원소별 답과 스택 인덱스 표시에 쓴다.
             *
             * @param x 중심 x
             * @param y 중심 y
             * @param value 적을 글자
             */
            function label(x, y, value) {
                k.text(svg, { x: x, y: y, text: value, size: 10, plate: true });
            }

            var i, index, p;
            for (i = 0; i < s.vals.length; i++) {
                node([(i - 3) * 100, -170], String(s.vals[i]), i === s.i, s.ans[i] !== null);
                label((i - 3) * 100, -88, '→ ' + (s.ans[i] === null ? '?' : s.ans[i]));
            }
            for (i = 0; i < s.stack.length; i++) {
                index = s.stack[i];
                p = [-220, 180 - i * 75];
                if (prev && prev.stack.indexOf(index) < 0) {
                    p = [k.lerp((index - 3) * 100, p[0], k.ez(t)), k.lerp(-170, p[1], k.ez(t))];
                }
                node(p, String(s.vals[index]), i === s.stack.length - 1, false);
            }
            if (prev) {
                for (i = 0; i < prev.stack.length; i++) {
                    index = prev.stack[i];
                    if (s.stack.indexOf(index) < 0 && t < 1) {
                        node(
                            [
                                k.lerp(-220, (index - 3) * 100, k.ez(t)),
                                k.lerp(180 - i * 75, -88, k.ez(t))
                            ],
                            String(s.ans[index]),
                            true,
                            true
                        );
                    }
                }
            }
            label(100, 130, '스택 인덱스: ' + (s.stack.join(', ') || '비어 있음'));
        }
    });
})();